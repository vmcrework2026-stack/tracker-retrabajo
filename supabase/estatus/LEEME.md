# Tracker de Retrabajo en Supabase

Con Supabase conectado, el tracker (`index.html`, con su pestaña Estatus) lee y guardan en la misma base, con usuario y contraseña. El Apps Script del Google Sheet ya no se usa (solo, si quieres, para ver las incidencias de la app de AppSheet).

| Perfil | Qué puede hacer |
|---|---|
| Administrador | Todo, da perfil a los usuarios y hace la importación inicial del Sheet |
| Edición | Registra y actualiza OT, reportes de turno, metas, precios y estatus |
| Consulta (cliente / comercial) | Solo la pestaña Estatus del tracker, con las OT de sus marcas, sin editar |

## Puesta en marcha (una vez)

1. **Proyecto**: supabase.com → New project. Sin repositorio de GitHub. Genera y guarda la contraseña de la base. Deja marcadas las 3 casillas de *Acceso a datos*.
2. **Base**: `0001_esquema.sql` ya está aplicado en el proyecto (tres migraciones *tracker_01..03*).
3. **Authentication → Sign In / Providers**: apaga *Allow new users to sign up*.
4. **Authentication → Users → Add user**: crea a cada persona (correo + contraseña, *Auto Confirm User*).
5. **SQL Editor**: corre `0003_usuarios.sql` con los correos reales (se entrega aparte; no va a GitHub).
6. **Conexión**: `estatus-config.js` ya trae la URL y la llave *publishable* del proyecto TRACKER REWORK.
7. **Authentication → URL Configuration**: *Site URL* = `https://vmcrework2026-stack.github.io/tracker-retrabajo/` y agrégala en *Redirect URLs* (para “¿Olvidaste tu contraseña?”).
8. **Día del cambio**: el Administrador abre el tracker con `?supabase=1` al final de la dirección, entra con su usuario → *Opciones* → **Usuario y conexión** → **Traer datos del Google Sheet** (URL y PIN del Apps Script) → **Importar**. Copia OT, productividad, metas, turnos, listas y precios (solo funciona con la base vacía). Luego en `estatus-config.js` se cambia `tracker: false` a `tracker: true` y desde ese momento todos usan Supabase y ya no se captura en el Sheet.

## Cómo se conectan tracker y estatus

- Registrar o editar una OT en el tracker la deja en *Orden recibida*; al capturar avance pasa sola a *En proceso*; al completar las piezas, a *Pendiente por validación de calidad*; marcar *Cancelado* la cancela. Cada cambio automático queda en el historial.
- En la pestaña Estatus, *Entregado a almacén* deja la OT al 100 % y *Cancelar* la marca *Cancelado* en el tracker.

## Liga por marca

`?vista=estatus&marca=OPPO` abre el login con la marca. La base solo entrega a cada cliente las OT de sus marcas (reglas RLS), aunque cambie la liga.

> El plan Free pausa el proyecto tras 7 días sin uso y no tiene respaldos automáticos.
