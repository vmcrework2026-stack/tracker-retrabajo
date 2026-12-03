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
- **Dock lateral fijo** (izquierda): íconos de DASHBOARD, CONSULTA, PRODUCTIVIDAD, REGISTRAR ORDEN y ACTUALIZAR AVANCE; al pasar el mouse muestra el nombre. En celular pasa abajo. El **logo de VMC** regresa al DASHBOARD.
- **Menú Opciones** (arriba a la derecha): panel lateral con el estado de la conexión, el tema claro / oscuro, mostrar u ocultar el calendario, Actualizar datos y Conexión con el Sheet. El punto del botón es verde si está conectado, ámbar en modo demostración y rojo si falla la conexión.
- **Tema claro / oscuro, estilo y paleta:** dentro del menú Opciones. Estilo de interfaz **Estándar**, **Liquid Glass** (paneles translúcidos con desenfoque, estilo iOS; combinable con cualquier paleta y modo), **Cristal blanco** (vidrio blanco sobre fondo cósmico, solo blancos, siempre oscuro), **Esmerilado azul** (vidrio blanco sobre fondo azul, siempre claro), **Neumórfico** (relieve suave con degradado rojo-naranja, claro u oscuro), **Vision crema / naranja / azul** (vidrio humo tipo visionOS), **Grafito** (carbón mate con relieve, acento rojo-naranja, Montserrat), **Mono** (bento plano, JetBrains Mono, colores editables) o **Celeste** (carbón con acento azul cielo, Inter Tight, números grandes en negrita). En Apariencia también se activan o quitan los **detalles decorativos** (dibujos de fondo e íconos en las tarjetas). Todo esto queda en la sección desplegable **Apariencia** del menú Opciones. Los estilos de vidrio tienen animaciones al interactuar (rebote al presionar, entrada de tarjetas, brillo que sigue al puntero). Paletas: **Verde VMC** (original), **Embers** (#41436A, #984063, #F64668, #FE9677), **260 · Azul y rosa** (#3883D7, #F2EAE3, #FFB2AE, #AE5183, #3C3D5D), **Coral y turquesa** (#C14364, #FF916B, #EEE2D1, #2CA18C) y **Atardecer** (#581845, #900C3F, #C70039, #FF5733, #FFC300). Cada navegador recuerda su elección. Para agregar otra paleta se añade su tabla de equivalencias en `PALETAS` dentro de `index.html`. La página recuerda el tema elegido en cada navegador.
- **Botón flotante +** (abajo a la derecha): lleva directo a Registrar orden.
- **PRODUCTIVIDAD:** productividad por día, con tres vistas. Se filtra solo por **día** (calendario) y **turno** (línea de tiempo con el avance de cada turno); al abrir muestra el último día con reportes.
  - **Reporte de turno:** una captura por fecha + turno (1RO 06:00–14:00, 2DO 13:00–21:00, 3ER, MIXTO 09:30–18:30). Por cada mesa (1 a 6): almacén (WH), personas y las órdenes trabajadas con sus piezas; también trabajo sin orden, **Tareas de almacén** y **Apoyo a otras áreas**. Sueldo diario por persona del turno. Lo de **Xiaomi se registra siempre en C5**. Volver a guardar la misma fecha y turno reemplaza el reporte. Opción para sumar las piezas al avance de las órdenes (solo suma la diferencia si el reporte se corrige).
  - **Indicadores:** piezas, **piezas por hora-hombre** (KPI principal), costo por pieza, headcount por turno, eficiencia contra la meta, piezas por día y turno, uso de las horas-hombre, tarjetas por mesa, mapa mesa × turno, C4 vs C5 y tabla por tipo de retrabajo.
  - **Estudio de metas:** mediana y percentil 75 de piezas por hora-hombre por tipo de retrabajo (solo turnos de mesa con un solo tipo) para fijar la meta inicial; se guarda en la hoja PROD_METAS.
- **Evidencias para WhatsApp (imágenes PNG, no se guardan):**
  - **Evidencia de OT concluida:** al guardar una orden al 100 % (en Actualizar avance o en el Reporte de turno) se abre sola la tarjeta con los datos del tracker de esa orden. También con el botón **Evidencia** junto a cada orden terminada, en el cuadro de avance y en CONSULTA. Si en un reporte de turno se concluyen varias, se muestran una tras otra (**Siguiente OT**).
  - **Reporte del día:** botón flotante de **descarga** (arriba del +) en PRODUCTIVIDAD, del día elegido en el calendario: indicadores, por turno, por mesa, órdenes trabajadas y uso de horas, con costos.
  - Opciones: **Compartir** (celular, abre WhatsApp), **Descargar imagen**, **Copiar imagen** (para pegar en WhatsApp Web) y **Copiar texto**.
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

## Productividad: hojas nuevas

Al usar la pestaña PRODUCTIVIDAD por primera vez con el Code.gs nuevo, el script crea estas hojas en el mismo Sheet (no modifica TRACKER ni las demás):

| Hoja | Contenido |
|---|---|
| PROD_JORNADAS | Una fila por fecha + turno + mesa/área: WH, personas, horas, horas-hombre, sueldo diario por persona y costo |
| PROD_REGISTROS | Una fila por orden o actividad: piezas, marca, modelo, tipo de retrabajo y si se sumó al tracker |
| PROD_TURNOS | Horario y horas de cada turno, y sueldo de referencia (se propone al capturar). **Confirma el horario del 3ER turno.** |
| PROD_METAS | Meta de piezas por hora-hombre por tipo de retrabajo |

Cálculos: horas-hombre = personas × horas del turno; costo = personas × sueldo diario; si una mesa trabajó varias órdenes en el turno, sus horas y costo se reparten según las piezas de cada orden. Eficiencia = (piezas ÷ meta) ÷ horas-hombre reales.

## Publicar en GitHub Pages

1. Crea un repositorio (por ejemplo `tracker-retrabajo`) y sube `index.html`, `README.md` y la carpeta `apps-script`.
2. **Settings > Pages > Build and deployment:** Source **Deploy from a branch**, rama `main`, carpeta `/ (root)`.
3. En un minuto queda en `https://<tu-usuario>.github.io/tracker-retrabajo/`.


### Estilos Halo (Ocaso, Obsidiana, Azur, Brasa)
Cuatro estilos oscuros en **Opciones → Apariencia**: tarjetas con centro negro y halo de color en el borde, números grandes en tipografía Unbounded, arcos y líneas punteadas decorativas y un haz de luz diagonal en el fondo. Cada uno fija su propia paleta (Ocaso: bronce/pizarra; Obsidiana: azul pizarra/alabastro; Azur: azul oscuro/azul claro; Brasa: rojo/naranja).

### Estilo Nocturno y logotipos de marca
Estilo oscuro azul eléctrico con brillos (gráficas con resplandor, barras en degradado azul) en **Opciones → Apariencia**. Las tarjetas por marca muestran un degradado de color propio de cada marca, la cifra de piezas grande y el logotipo de la marca difuminado como tarjeta de fondo.
Para los logotipos: **Opciones → Apariencia → Logotipos de marcas** (se guardan en ese navegador) o súbelos al repositorio en `assets/marcas/<marca>.png` para que los vean todos. Sin logotipo se usa la inicial de la marca.

### Estilo Brisa
Estilo claro inspirado en paneles financieros modernos (**Opciones → Apariencia → Brisa**):
- Fondo azul profundo arriba que se difumina a blanco azulado, tarjetas de vidrio blanco y tarjetas de acento con difuminado azul (primer indicador, panel del calendario y tarjetas por marca con su logotipo).
- Dock arriba al centro como pastillas de vidrio con ícono y nombre.
- Gráficas propias: matriz de puntos para series por día, barras redondeadas con trama diagonal en la mayor, barras segmentadas para avances y líneas con punto final.
- Tipografías Manrope (texto) y Outfit (títulos y cifras); logotipo VMC en tonos azules y blancos (`assets/logo-vmc-azul.png`).

### Estilos Nothing y Nothing claro
Inspirados en Nothing Phone: monocromo con acento rojo, tipografía de matriz de puntos (Doto) y monoespaciada (Space Mono), tarjetas numeradas 01, 02…, anillos de puntos, barras de puntos, gráficas de matriz de puntos y líneas punteadas con punto rojo al final. Están en **Opciones → Apariencia**.

### Perfil de solo vista
- **Seguro (recomendado):** en `apps-script/Code.gs` pon un `PIN_VISTA` distinto al `PIN`, guarda y publica una **Nueva versión**. Quien se conecte con el PIN de solo vista ve todos los datos, pero la página oculta registrar/actualizar/reporte de turno/metas y el servidor rechaza cualquier cambio.
- **Rápido:** en Opciones → Perfil → **Modo solo vista**, o abre la página con `?vista=1` (`?vista=0` lo quita). Esto solo oculta la edición en ese navegador; para impedir cambios de verdad usa el PIN de solo vista.

### Consulta: interruptor Por OT / Totales
Junto al selector de orden. **Por OT** (encendido) muestra una orden a la vez; **Totales** (apagado) suma todas las órdenes que dejan pasar los filtros: piezas, avance, órdenes abiertas/terminadas/vencidas, marcas, tipos y modelos principales.

### Mesas de trabajo: personas asignadas
Cada tarjeta de mesa muestra las personas asignadas en el día y turno elegidos (con desglose por turno cuando hay más de uno).

### Panel de análisis bajo el calendario
Dos tarjetas debajo de "Progreso del mes" que siguen el mes o el día elegido en el calendario:
- **Resumen:** anillos de piezas que entraron y retrabajadas (con órdenes y terminadas), avance del periodo, onda de piezas que entraron por día y piezas pendientes.
- **Desglose:** barras por marca, tipo de retrabajo o turno (retrabajadas y pendientes) y compromisos: vencidas, vencen en 7 días y a tiempo.

El panel toma la tarjeta y los dos colores principales de cada estilo y paleta (en Nothing con anillos y barras de puntos).

### Estilo Ecosistema (dashboard reorganizado)
En **Opciones → Apariencia → Ecosistema** el Dashboard cambia a una distribución más limpia, inspirada en paneles claros (crema, gris, amarillo, menta y lila), con marco de doble borde y botones laterales:
- **Cabecera:** saludo, órdenes abiertas / que vencen en 7 días / terminadas y barra de progreso en píldoras (retrabajadas, pendientes a tiempo, vencidas, sin iniciar).
- **Resumen:** órdenes, piezas totales, retrabajadas y pendientes en tarjetas menta, lila y negras con mini gráficas.
- **Agenda:** semana con las órdenes que entran o vencen. Al hacer clic en un día (o en ↗) se abre el **histórico**: calendario y listas a la izquierda, los días del mes en números grandes con sus órdenes (registro y compromiso, tipo, cliente y piezas) y un resumen del mes a la derecha.
- **Avance por día:** bloques apilados (pendientes con trama), periodos 7d / 14d / 1 mes / 3 meses y vista de barras o línea.
- **Estatus de órdenes:** líneas por mes (registradas y terminadas) + dona de composición con filtros por estatus.
- **Incidencias Rework:** de la app de incidencias de AppSheet (ver abajo).
- **Avance por marca:** tarjetas negras con banda de color; al hacer clic se abre el análisis de la marca (piezas por mes, a tiempo, modelos y avance por tipo).
- **Detalle de órdenes:** panel oscuro con pestañas Todas / Abiertas / Vencidas / Terminadas, lista de órdenes a la izquierda y el detalle de la orden elegida a la derecha, con la **tienda destino** destacada, piezas, fechas y el botón para actualizar el avance.

#### Incidencias de Rework en el tracker
1. En tu Apps Script crea un archivo nuevo **Incidencias** y pega `apps-script/Incidencias.gs`.
2. En `doPost`, debajo de `const body = JSON.parse(...)`, agrega: `if (body.action === 'incid') return incidRoute_(body);`
3. Guarda y publica una **Nueva versión**. Solo se leen las incidencias del área **Rework**; sin conexión se muestran incidencias ficticias de ejemplo.
4. El recuadro **Incidencias Rework** aparece en el Dashboard de todos los estilos (en Ecosistema, junto a la tendencia). Se vuelve a leer en cada carga y con el botón **↻ Actualizar**; si falla, el recuadro dice el motivo (falta la línea en doPost, falta Incidencias.gs o falta el permiso).

### Ecosistema v3 (blanco + verde esmeralda, efecto vidrio)
- Paleta #0F5A46 · #2F7C67 · #A3A3A3 · #E5E5E5 · #FAFAFA; tarjetas blancas de vidrio con acento esmeralda.
- Cabecera con saludo, aviso de órdenes abiertas/vencidas y dos medidores (piezas retrabajadas y órdenes terminadas).
- Cifras: órdenes, piezas totales, retrabajadas y pendientes (con cambio vs. periodo anterior).
- Tendencia de avance (7d/14d/1 mes/3 meses), Estatus de órdenes (pastel con agujas), Órdenes a tiempo (índice 0–100), Desglose por día, Reporte de piezas mensual (flujo) e Incidencias.
- Avance por marca: tarjeta con anillo de avance y barras por pasos; clic despliega las OT de la marca (Abiertas, Vencidas, Terminadas, Todas); clic en una OT abre Actualizar avance.
- En todos los estilos: Registrar orden usa el formato "Tickets" y el Dashboard muestra la tarjeta de Incidencias Rework.
