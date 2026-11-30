# Tracker de Retrabajo

Página web para el **TRACKER RW**: dashboard con gráficas que se filtran, registro de órdenes y actualización de avance. Los datos se leen y se guardan en el Google Sheet (hoja **TRACKER**).

## Qué hace la página

- **DASHBOARD (página principal):** tema oscuro con la paleta verde. Tarjetas con tendencia de 15 días (órdenes, piezas, retrabajadas, pendientes), barra de progreso y 3 gráficas:
  1. **Avance por día/semana** (retrabajadas vs pendientes). Clic en una barra filtra ese periodo.
  2. **Estatus de órdenes**, con indicador circular de avance. Clic en un estatus para filtrar.
  3. **Avance por categoría**, con pestañas Marca / Tipo / Modelo / Carrier / Cliente / Responsable. Clic en una barra para filtrar.
  - Botón **Filtros** desplegable con periodo (Hoy, 7 días, 30 días, Este mes, Todo), Piezas / Órdenes y todos los filtros. Muestra cuántos filtros hay activos y el periodo; los filtros activos quedan como etiquetas a su lado. Tabla de detalle con CSV.
- **Calendario lateral** (botón **Calendario**): anillo de avance del mes o del día elegido y calendario donde cada día muestra su avance (verde = 100 %, ámbar = en avance, punto rojo = vencida). Al elegir un día se listan sus órdenes; clic en una para actualizarla, o **Ver en dashboard** para filtrar todo a ese día.
- **CONSULTA (estatus por orden):** botón **Filtros** desplegable (fechas, marca, tipo, modelo, estatus y búsqueda; al abrir muestra todas las órdenes) y selector de **una orden de retrabajo**. Muestra medidores segmentados (cantidad, retrabajadas, pendientes), el % de avance grande con estatus y vencimiento, barras de seguimiento (piezas, tiempo usado del plazo, avance de la marca), gráfica de área por día, barras por orden y una línea de tiempo con el avance de cada orden. Clic en cualquier orden de las gráficas para verla; **Actualizar avance de esta orden** abre el cuadro de captura. **Usar filtros del Sheet** toma los filtros de la hoja DASHBOARD C4.
- **Barra de progreso** de piezas retrabajadas en los dos dashboards.
- **Menú Opciones** (arriba a la derecha): panel lateral con el estado de la conexión, el tema claro / oscuro, mostrar u ocultar el calendario, Actualizar datos y Conexión con el Sheet. El punto del botón es verde si está conectado, ámbar en modo demostración y rojo si falla la conexión.
- **Tema claro / oscuro:** interruptor dentro del menú Opciones (luna / sol). La página recuerda el tema elegido en cada navegador.
- **Botón flotante +** (abajo a la derecha): lleva directo a Registrar orden.
- **REGISTRAR ORDEN:** captura una orden nueva en la primera fila libre de la tabla (la columna A puede venir prellenada). Calcula pendientes, % de avance y estatus mientras escribes.
- **ACTUALIZAR AVANCE:** todas las órdenes con búsqueda, filtro de marca/estatus y "Solo abiertas". Botón **Actualizar** al inicio de cada fila (o clic en cualquier fila de cualquier tabla) para cambiar cantidad, piezas retrabajadas (o sumar las hechas), estatus y observaciones.

Sin conexión, la página abre en **modo demostración**: usa `datos-demo.js` si existe (una copia de los datos) o un ejemplo mínimo. En ese modo nada se guarda.

> **Nota:** `datos-demo.js` es una copia del tracker para ver la página sin conexión. Para actualizarla o quitarla, reemplaza o borra ese archivo.

## Conectar con el Google Sheet (una sola vez)

1. Abre el Google Sheet del TRACKER RW y entra a **Extensiones > Apps Script**.
2. Borra lo que haya y pega el contenido de [`apps-script/Code.gs`](apps-script/Code.gs).
3. Cambia `CAMBIA-ESTE-PIN` por un PIN tuyo y guarda.
4. **Implementar > Nueva implementación**, tipo **Aplicación web**:
   - Ejecutar como: **Yo**
   - Quién tiene acceso: **Cualquier persona**
5. Autoriza los permisos y copia la URL que termina en `/exec`.
6. En la página, botón **Conexión**: pega la URL y el PIN.

La URL y el PIN se guardan en cada navegador. Para que la URL venga puesta para todos, escríbela en `DEFAULT_URL` dentro de `index.html` (el PIN se sigue pidiendo).

Si cambias el script después: **Implementar > Administrar implementaciones > editar > Versión: Nueva versión**, para que la URL no cambie.

## Cómo escribe en el Sheet

- Busca la fila de encabezados "Orden de trabajo" en la columna A y usa la primera fila con **Fecha** y **Marca** vacías.
- Escribe las columnas A–J, M y O–S. **No toca** Piezas pendientes, % avance ni Estatus (K, L, N): si la fila no trae esas fórmulas, las copia de la fila de arriba.
- Las listas de Marca, Carrier, Tipo de retrabajo y Estatus manual se leen de la sección **LISTAS** del mismo Sheet. Para agregar una opción, agrégala ahí y pulsa **Actualizar** en la página.

## Publicar en GitHub Pages

1. Crea un repositorio (por ejemplo `tracker-retrabajo`) y sube `index.html`, `README.md` y la carpeta `apps-script`.
2. **Settings > Pages > Build and deployment:** Source **Deploy from a branch**, rama `main`, carpeta `/ (root)`.
3. En un minuto queda en `https://<tu-usuario>.github.io/tracker-retrabajo/`.
