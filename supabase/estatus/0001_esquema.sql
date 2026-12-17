-- =====================================================================
-- Tracker por estatus · Retrabajo VMC  ·  0001 esquema
-- Ejecutar completo, una sola vez, en Supabase > SQL Editor (proyecto nuevo).
-- Crea: perfiles de usuario, órdenes de trabajo (OT), historial de estatus,
-- reglas de acceso (RLS) y las funciones que usa la página estatus.html.
-- =====================================================================

-- ---------- Tipos ----------
create type rw_rol as enum ('admin', 'editor', 'cliente');
-- Los 6 estatus del flujo, en orden, más "cancelada".
create type rw_paso as enum (
  'recibida',           -- Orden de retrabajo recibida (correo)
  'material_surtido',   -- Material surtido por almacén
  'insumo_surtido',     -- Insumo surtido por almacén
  'en_proceso',         -- Material en proceso de retrabajo
  'pendiente_calidad',  -- Material pendiente por validación de calidad
  'entregada',          -- Material entregado a almacén
  'cancelada'
);
create type rw_surtido as enum ('completo', 'parcial', 'incompleto');

-- ---------- Perfiles ----------
-- Un renglón por usuario de Authentication. Sin rol = sin acceso hasta que el Administrador lo asigne.
create table perfiles (
  id uuid primary key references auth.users (id) on delete cascade,
  nombre text not null default '',
  rol rw_rol,
  marcas text[] not null default '{}',   -- solo para clientes: marcas que puede consultar (en MAYÚSCULAS)
  activo boolean not null default true,
  creado timestamptz not null default now()
);

create or replace function crear_perfil() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into perfiles (id, nombre) values (new.id, coalesce(new.raw_user_meta_data->>'nombre', split_part(new.email, '@', 1)))
  on conflict (id) do nothing;
  return new;
end $$;
create trigger al_crear_usuario after insert on auth.users for each row execute function crear_perfil();

create or replace function mi_rol() returns rw_rol
language sql stable security definer set search_path = public as $$
  select rol from perfiles where id = auth.uid() and activo
$$;
create or replace function mis_marcas() returns text[]
language sql stable security definer set search_path = public as $$
  select coalesce((select marcas from perfiles where id = auth.uid() and activo), '{}')
$$;
create or replace function marca_norm(t text) returns text
language sql immutable as $$ select upper(btrim(coalesce(t, ''))) $$;

-- ---------- Órdenes de trabajo ----------
create sequence folio_ot;
create table ordenes (
  id uuid primary key default gen_random_uuid(),
  folio text not null unique default ('RW-' || lpad(nextval('folio_ot')::text, 4, '0')),
  formato text,                                  -- código del formato (ej. VMC-ASRE-F01-01)
  fecha date not null default current_date,      -- fecha de la orden
  marca text not null,
  modelo text not null default '',
  color text not null default '',
  upc text not null default '',
  carrier text not null default '',
  tipo text not null default '',                 -- tipo de retrabajo
  cantidad int not null default 0 check (cantidad >= 0),
  retrabajadas int not null default 0 check (retrabajadas >= 0),
  responsable text not null default '',
  fecha_compromiso date,
  tienda text not null default '',               -- tienda / cliente destino
  factura text not null default '',
  correo text not null default '',               -- asunto o referencia del correo con el que llegó la OT
  paso rw_paso not null default 'recibida',
  surtido rw_surtido,                            -- cómo se surtió el material
  piezas_surtidas int not null default 0 check (piezas_surtidas >= 0),
  nota text not null default '',
  sheet_fila int,                                -- fila de origen en el Google Sheet (OT migradas)
  creado timestamptz not null default now(),
  creado_por uuid references auth.users (id),
  actualizado timestamptz not null default now()
);
create index ordenes_marca on ordenes (marca_norm(marca));
create index ordenes_paso on ordenes (paso);

-- ---------- Historial de estatus ----------
create table eventos (
  id bigserial primary key,
  orden_id uuid not null references ordenes (id) on delete cascade,
  paso rw_paso not null,
  surtido rw_surtido,
  piezas int,              -- piezas surtidas en esta entrega o piezas retrabajadas, según el paso
  nota text not null default '',
  usuario uuid references auth.users (id),
  usuario_nombre text not null default '',
  creado timestamptz not null default now()
);
create index eventos_orden on eventos (orden_id, creado);

-- Al registrar una OT queda su primer evento (o el estatus con el que se migró).
create or replace function evento_inicial() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into eventos (orden_id, paso, surtido, piezas, nota, usuario, usuario_nombre, creado)
  values (new.id, new.paso, new.surtido, nullif(new.piezas_surtidas, 0),
          case when new.sheet_fila is not null then 'Migrada del tracker (Google Sheet)' else 'Orden recibida' end,
          auth.uid(), coalesce((select nombre from perfiles where id = auth.uid()), ''),
          case when new.sheet_fila is not null then new.fecha::timestamptz + interval '9 hours' else now() end);
  return new;
end $$;
create trigger al_crear_orden after insert on ordenes for each row execute function evento_inicial();

create or replace function tocar_actualizado() returns trigger language plpgsql as $$
begin new.actualizado = now(); return new; end $$;
create trigger al_editar_orden before update on ordenes for each row execute function tocar_actualizado();

-- ---------- Cambiar de estatus (lo usa la página) ----------
-- p_piezas: en "material_surtido" son las piezas que llegaron en esta entrega (se suman);
--           en "en_proceso" o "pendiente_calidad" son las piezas retrabajadas acumuladas.
-- "entregada" deja el avance en 100 %.
create or replace function cambiar_paso(p_orden uuid, p_paso rw_paso, p_surtido rw_surtido default null,
                                        p_piezas int default null, p_nota text default '')
returns ordenes language plpgsql security definer set search_path = public as $$
declare o ordenes; quien text;
begin
  if mi_rol() not in ('admin', 'editor') then raise exception 'Tu usuario solo puede consultar'; end if;
  if p_piezas is not null and p_piezas < 0 then raise exception 'Las piezas no pueden ser negativas'; end if;
  select * into o from ordenes where id = p_orden for update;
  if not found then raise exception 'No existe la orden'; end if;
  if p_paso = 'material_surtido' and p_surtido is null then raise exception 'Indica si el material se surtió completo, con una parcialidad pendiente o incompleto'; end if;

  -- (en un UPDATE las columnas a la derecha son los valores anteriores)
  update ordenes set
    paso = p_paso,
    surtido = case when p_paso <> 'material_surtido' then surtido
                   when p_piezas is not null and cantidad > 0 and piezas_surtidas + p_piezas >= cantidad then 'completo'::rw_surtido
                   else p_surtido end,
    piezas_surtidas = case when p_paso = 'material_surtido' and p_piezas is not null then least(cantidad, piezas_surtidas + p_piezas)
                           when p_paso = 'material_surtido' and p_surtido = 'completo' then cantidad
                           else piezas_surtidas end,
    retrabajadas = case when p_paso in ('en_proceso', 'pendiente_calidad') and p_piezas is not null then least(p_piezas, cantidad)
                        when p_paso = 'entregada' then cantidad
                        else retrabajadas end
  where id = p_orden returning * into o;

  select nombre into quien from perfiles where id = auth.uid();
  insert into eventos (orden_id, paso, surtido, piezas, nota, usuario, usuario_nombre)
  values (p_orden, p_paso, case when p_paso = 'material_surtido' then p_surtido end, p_piezas, coalesce(p_nota, ''), auth.uid(), coalesce(quien, ''));
  return o;
end $$;

-- ---------- Usuarios (solo Administrador) ----------
-- El usuario se crea primero en Authentication > Users > Add user; luego aquí se le da rol y marcas.
create or replace function asignar_perfil(p_email text, p_nombre text, p_rol rw_rol, p_marcas text[] default '{}', p_activo boolean default true)
returns void language plpgsql security definer set search_path = public, auth as $$
declare uid uuid;
begin
  if mi_rol() is distinct from 'admin' then raise exception 'Solo el Administrador asigna perfiles'; end if;
  select id into uid from auth.users where lower(email) = lower(btrim(p_email));
  if uid is null then raise exception 'No existe el usuario %: créalo primero en Authentication > Users', p_email; end if;
  if p_rol = 'cliente' and coalesce(array_length(p_marcas, 1), 0) = 0 then raise exception 'Un cliente necesita al menos una marca'; end if;
  insert into perfiles (id, nombre, rol, marcas, activo)
  values (uid, p_nombre, p_rol, (select coalesce(array_agg(distinct marca_norm(m)), '{}') from unnest(p_marcas) m where btrim(m) <> ''), p_activo)
  on conflict (id) do update set nombre = excluded.nombre, rol = excluded.rol, marcas = excluded.marcas, activo = excluded.activo;
end $$;

create or replace function lista_perfiles()
returns table (id uuid, email text, nombre text, rol rw_rol, marcas text[], activo boolean, ultimo_acceso timestamptz)
language plpgsql security definer set search_path = public, auth as $$
begin
  if mi_rol() is distinct from 'admin' then raise exception 'Solo el Administrador ve los usuarios'; end if;
  return query select p.id, u.email::text, p.nombre, p.rol, p.marcas, p.activo, u.last_sign_in_at
    from perfiles p join auth.users u on u.id = p.id order by p.rol nulls first, p.nombre;
end $$;

-- ---------- Reglas de acceso (RLS) ----------
alter table perfiles enable row level security;
alter table ordenes enable row level security;
alter table eventos enable row level security;

create policy perfil_propio on perfiles for select using (id = auth.uid() or mi_rol() = 'admin');

create policy ordenes_ver on ordenes for select using (
  mi_rol() in ('admin', 'editor') or (mi_rol() = 'cliente' and marca_norm(marca) = any (mis_marcas()))
);
create policy ordenes_alta on ordenes for insert with check (mi_rol() in ('admin', 'editor'));
create policy ordenes_editar on ordenes for update using (mi_rol() in ('admin', 'editor')) with check (mi_rol() in ('admin', 'editor'));
create policy ordenes_borrar on ordenes for delete using (mi_rol() = 'admin');

create policy eventos_ver on eventos for select using (
  exists (select 1 from ordenes o where o.id = eventos.orden_id)   -- hereda la regla de ordenes
);
-- Los eventos solo se escriben con cambiar_paso() y el trigger de alta (no hay política de insert directo).

-- ---------- Avisos en vivo ----------
alter publication supabase_realtime add table ordenes, eventos;
