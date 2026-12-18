-- 0004 · Estatus automático desde el tracker y avisos al comercial (ya aplicado en Supabase: tracker_05 y tracker_06)
--  Alta de OT            -> Orden recibida
--  Primeras piezas       -> Material surtido + Insumo surtido (queda En retrabajo)
--  OT terminada          -> Validación de calidad + Entregado a almacén, y aviso a los comerciales de la marca
-- Los cambios hechos a mano en la pestaña Estatus siguen mandando sobre lo automático.

CREATE OR REPLACE FUNCTION public.avisar_entrega()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if new.paso = 'entregada' and new.sheet_fila is null and (tg_op = 'INSERT' or old.paso is distinct from 'entregada') then
    insert into notificaciones (usuario, orden_id, titulo, cuerpo)
    select p.id, new.id,
      'OT terminada · ' || new.marca || ' · ' || coalesce(nullif(new.tienda,''),'Sin tienda'),
      new.folio || ' · OT ' || new.fila || ' · ' || coalesce(new.modelo,'') || coalesce(' · ' || nullif(new.color,''),'') ||
        ' · ' || new.cantidad || ' pz entregadas a almacén'
    from perfiles p
    where p.rol = 'cliente' and coalesce(p.activo, true)
      and exists (select 1 from unnest(p.marcas) m where marca_norm(m) = marca_norm(new.marca));
  end if;
  return new;
end $function$
;

CREATE OR REPLACE FUNCTION public.evento_inicial()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if new.sheet_fila is not null then
    insert into eventos (orden_id, paso, surtido, piezas, nota, usuario, usuario_nombre, creado)
    values (new.id, new.paso, new.surtido, nullif(new.piezas_surtidas, 0), 'Migrada del tracker (Google Sheet)', auth.uid(), quien(), new.fecha::timestamptz + interval '9 hours');
  else
    insert into eventos (orden_id, paso, nota, usuario, usuario_nombre)
    values (new.id, case when new.paso = 'cancelada' then 'cancelada'::rw_paso else 'recibida'::rw_paso end, 'Orden recibida', auth.uid(), quien());
    if new.paso not in ('recibida','cancelada') then perform eventos_intermedios(new.id, 'recibida', new.paso, new.retrabajadas); end if;
  end if;
  return new;
end $function$
;

CREATE OR REPLACE FUNCTION public.eventos_intermedios(p_orden uuid, p_de rw_paso, p_a rw_paso, p_ret integer)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare pasos rw_paso[] := array['recibida','material_surtido','insumo_surtido','en_proceso','pendiente_calidad','entregada']::rw_paso[];
  i int; d int; a int;
begin
  d := coalesce(array_position(pasos, p_de), 0); a := array_position(pasos, p_a);
  if a is null or a <= d then return; end if;
  for i in (d+1)..a loop
    insert into eventos (orden_id, paso, piezas, nota, usuario, usuario_nombre)
    values (p_orden, pasos[i], case when pasos[i] in ('en_proceso','pendiente_calidad','entregada') then p_ret end,
      case pasos[i]
        when 'material_surtido'  then 'Automático: se registraron las primeras piezas procesadas'
        when 'insumo_surtido'    then 'Automático: se registraron las primeras piezas procesadas'
        when 'en_proceso'        then 'Automático: piezas en proceso de retrabajo'
        when 'pendiente_calidad' then 'Automático: OT terminada en el tracker'
        when 'entregada'         then 'Automático: OT terminada en el tracker'
        else 'Automático: cambio en el tracker' end,
      auth.uid(), quien());
  end loop;
end $function$
;

CREATE OR REPLACE FUNCTION public.orden_antes_alta()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
begin
  if new.sheet_fila is null then
    if new.estatus_manual ~* 'cancel' then new.paso := 'cancelada';
    elsif new.paso = 'recibida' then new.paso := paso_por_avance(new.paso, new.cantidad, new.retrabajadas, new.estatus_manual); end if;
  end if;
  return new;
end $function$
;

CREATE OR REPLACE FUNCTION public.orden_antes_cambio()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
begin
  new.actualizado := now();
  if coalesce(current_setting('rw.manual', true), '') = '1' then return new; end if;
  if new.estatus_manual ~* 'cancel' and old.estatus_manual !~* 'cancel' then
    new.paso := 'cancelada';
  elsif old.paso = 'cancelada' and old.estatus_manual ~* 'cancel' and new.estatus_manual !~* 'cancel' then
    new.paso := paso_por_avance('recibida', new.cantidad, new.retrabajadas, new.estatus_manual);
  elsif new.retrabajadas <> old.retrabajadas or new.cantidad <> old.cantidad or coalesce(new.estatus_manual,'') <> coalesce(old.estatus_manual,'') then
    new.paso := paso_por_avance(new.paso, new.cantidad, new.retrabajadas, new.estatus_manual);
  end if;
  return new;
end $function$
;

CREATE OR REPLACE FUNCTION public.orden_despues_cambio()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if new.paso <> old.paso and coalesce(current_setting('rw.manual', true), '') <> '1' then
    if new.paso = 'cancelada' or old.paso = 'cancelada' then
      insert into eventos (orden_id, paso, nota, usuario, usuario_nombre)
      values (new.id, new.paso, case when old.paso = 'cancelada' then 'Automático: se reactivó la orden en el tracker' else 'Automático: se marcó Cancelado en el tracker' end, auth.uid(), quien());
      if old.paso = 'cancelada' and new.paso <> 'recibida' then perform eventos_intermedios(new.id, 'recibida', new.paso, new.retrabajadas); end if;
    else
      perform eventos_intermedios(new.id, old.paso, new.paso, new.retrabajadas);
    end if;
  end if;
  return new;
end $function$
;

CREATE OR REPLACE FUNCTION public.paso_por_avance(p_actual rw_paso, cant integer, ret integer)
 RETURNS rw_paso
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO 'public'
AS $function$
  select case
    when p_actual not in ('recibida', 'material_surtido', 'insumo_surtido', 'en_proceso') then p_actual
    when cant > 0 and ret >= cant then 'pendiente_calidad'::rw_paso
    when ret > 0 then 'en_proceso'::rw_paso
    else p_actual end
$function$
;

CREATE OR REPLACE FUNCTION public.paso_por_avance(p_actual rw_paso, cant integer, ret integer, p_manual text DEFAULT ''::text)
 RETURNS rw_paso
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO 'public'
AS $function$
  select case
    when p_actual = 'cancelada' then p_actual
    when (cant > 0 and ret >= cant) or coalesce(p_manual,'') ~* 'termin' then 'entregada'::rw_paso
    when ret > 0 and p_actual in ('recibida','material_surtido','insumo_surtido') then 'en_proceso'::rw_paso
    else p_actual end
$function$

;

revoke execute on function eventos_intermedios(uuid, rw_paso, rw_paso, int), avisar_entrega(),
  orden_antes_alta(), orden_antes_cambio(), orden_despues_cambio(), evento_inicial() from public, anon, authenticated;

create table if not exists notificaciones (
  id bigint generated always as identity primary key,
  usuario uuid not null references auth.users(id) on delete cascade,
  orden_id uuid references ordenes(id) on delete cascade,
  titulo text not null, cuerpo text not null default '',
  leida boolean not null default false,
  creado timestamptz not null default now());
create index if not exists notificaciones_usuario on notificaciones (usuario, leida, creado desc);
alter table notificaciones enable row level security;
create policy notif_leer on notificaciones for select to authenticated using (usuario = auth.uid());
create policy notif_marcar on notificaciones for update to authenticated using (usuario = auth.uid()) with check (usuario = auth.uid());
revoke insert, delete on notificaciones from anon, authenticated;
grant select, update (leida) on notificaciones to authenticated;
drop trigger if exists aviso_entrega on ordenes;
create trigger aviso_entrega after insert or update on ordenes for each row execute function avisar_entrega();
alter publication supabase_realtime add table notificaciones;
