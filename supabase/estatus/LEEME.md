# Tracker por estatus (Supabase)

Página: `estatus.html` (misma dirección de GitHub Pages que el tracker). Login con usuario y contraseña.

| Perfil | Qué puede hacer |
|---|---|
| Administrador | Todo, y da perfil a los usuarios (botón **Usuarios**) |
| Edición | Registra OT y actualiza estatus de todas las marcas |
| Consulta (cliente / comercial) | Solo ve las OT de sus marcas, sin editar |

Estatus: Orden recibida (correo) → Material surtido por almacén (completo / pendiente una parcialidad / incompleto, con piezas por entrega) → Insumo surtido → En proceso de retrabajo → Pendiente por validación de calidad → Entregado a almacén. También se puede cancelar. Cada cambio queda en el historial con fecha, hora, quién y nota.

## Puesta en marcha

1. **Proyecto nuevo**: supabase.com → New project (plan Free). Guarda la contraseña de la base.
2. **SQL Editor** → pega y ejecuta `0001_esquema.sql` (completo, una vez).
3. **SQL Editor** → ejecuta `0002_ordenes_del_sheet.sql` (las OT actuales del Sheet; ese archivo no está en GitHub porque el repositorio es público, se entrega aparte).
4. **Authentication → Sign In / Providers**: apaga *Allow new users to sign up* (solo el Administrador da de alta).
5. **Authentication → Users → Add user**: crea a cada persona con correo y contraseña (*Auto Confirm User*).
6. **SQL Editor** → ejecuta `0003_usuarios.sql` con los correos reales (también se entrega aparte). Después el Administrador puede ajustar perfiles desde la página.
7. **Project Settings → API**: copia *Project URL* y la llave *publishable* / *anon public* en `estatus-config.js` (nunca la *secret* / *service_role*).
8. **Authentication → URL Configuration**: *Site URL* = `https://vmcrework2026-stack.github.io/tracker-retrabajo/estatus.html` (y agrégala en *Redirect URLs*) para que funcione “¿Olvidaste tu contraseña?”.

## Liga por marca

`estatus.html?marca=OPPO` abre el login con la marca y, al entrar, muestra esa marca. Desde la página, Edición y Administrador tienen **Copiar liga del cliente**. Aunque alguien cambie la marca de la liga, la base solo le entrega las OT de las marcas de su perfil (reglas RLS).

> El plan Free pausa el proyecto tras 7 días sin uso y no tiene respaldos automáticos.
