# Tracker de Retrabajo

Página web para el **TRACKER RW**: dashboard con gráficas que se filtran, registro de órdenes y actualización de avance. Los datos se leen y se guardan en el Google Sheet (hoja **TRACKER**).

## Qué hace la página

- **Dashboard:** indicadores (órdenes, piezas, retrabajadas, pendientes, % avance, terminadas, vencidas) y gráficas por día/semana, estatus, marca, tipo de retrabajo, carrier, cliente, responsable y modelo.
  - Filtros por fechas (Hoy, 7 días, 30 días, Este mes o rango libre), marca, tipo, carrier, modelo, cliente, responsable, estatus y búsqueda libre.
  - **Clic en cualquier barra** para filtrar por esa categoría; otro clic lo quita. En la gráfica por día, clic en una barra filtra ese día o esa semana.
  - Botón **Piezas / Órdenes** para cambiar lo que miden las gráficas.
  - Tabla de detalle ordenable y botón **Descargar CSV** con lo filtrado.
- **Dashboard C4:** la hoja DASHBOARD C4 del Sheet en la página: filtros de fecha, marca, tipo y modelo, indicadores, barra de progreso y sus 6 gráficas (avance global, por marca, % por tipo, órdenes por estatus, top 10 modelos y últimos 15 días). El botón **Usar filtros del Sheet** toma los filtros que tenga puestos esa hoja.
- **Barra de progreso** de piezas retrabajadas en los dos dashboards.
- **Registrar orden:** captura una orden nueva en la primera fila libre de la tabla (la columna A puede venir prellenada). Calcula pendientes, % de avance y estatus mientras escribes.
- **Órdenes:** todas las órdenes con búsqueda, filtro de marca/estatus y "Solo abiertas". Botón **Actualizar** al inicio de cada fila (o clic en cualquier fila de cualquier tabla) para cambiar cantidad, piezas retrabajadas (o sumar las hechas), estatus y observaciones.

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
