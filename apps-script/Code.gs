/**
 * Tracker de Retrabajo · conexión entre la página web y el Google Sheet.
 *
 * Cómo instalarlo (una sola vez):
 * 1. Abre el Google Sheet del TRACKER RW.
 * 2. Menú Extensiones > Apps Script. Borra lo que haya y pega este archivo completo.
 * 3. Cambia el PIN de abajo por uno tuyo y guarda.
 * 4. Implementar > Nueva implementación > tipo "Aplicación web".
 *      Ejecutar como: Yo.   Quién tiene acceso: Cualquier persona.
 * 5. Autoriza los permisos y copia la URL que termina en /exec.
 * 6. En la página web, botón "Conexión": pega la URL y el PIN.
 *
 * Si después cambias este código: Implementar > Administrar implementaciones >
 * editar (lápiz) > Versión: "Nueva versión". Así la URL no cambia.
 */

const PIN = 'CAMBIA-ESTE-PIN';
const SHEET_ID = '155l4W3e9fQ7HxY9pmGF4uWUq0BffD-DyrDwXQ06AeOU';
const SHEET_NAME = 'TRACKER';
const ORDEN_DEFAULT = 'VMC-ASRE-F01-01';
const TZ = 'America/Mexico_City';

// Columnas de la tabla de órdenes (1 = A)
const C = {
  orden: 1, fecha: 2, marca: 3, modelo: 4, color: 5, upc: 6, carrier: 7, tipo: 8,
  cantidad: 9, retrabajadas: 10, pendientes: 11, avance: 12, estatusManual: 13, estatus: 14,
  responsable: 15, compromiso: 16, cliente: 17, facturas: 18, observaciones: 19
};
const NCOLS = 19;
const FORMULA_COLS = [C.pendientes, C.avance, C.estatus];

function doGet(e) {
  return handle_(() => {
    checkPin_(e.parameter.pin);
    if ((e.parameter.action || 'data') !== 'data') throw new Error('Acción no válida');
    return readAll_();
  });
}

function doPost(e) {
  return handle_(() => {
    const body = JSON.parse(e.postData.contents || '{}');
    checkPin_(body.pin);
    if (body.action === 'add') return addOrden_(body.datos || {});
    if (body.action === 'update') return updateOrden_(body.datos || {});
    throw new Error('Acción no válida');
  });
}

/* ---------- estructura de la hoja ---------- */

function sheet_() {
  const sh = SpreadsheetApp.openById(SHEET_ID).getSheetByName(SHEET_NAME);
  if (!sh) throw new Error('No existe la hoja ' + SHEET_NAME);
  return sh;
}

// Busca la fila de encabezados ("Orden de trabajo" en la columna A), en cualquier fila de las primeras 300.
function headerRow_(sh) {
  const n = Math.min(Math.max(sh.getLastRow(), 1), 300);
  const vals = sh.getRange(1, 1, n, 1).getDisplayValues();
  for (let i = 0; i < vals.length; i++) {
    if (norm_(vals[i][0]) === 'orden de trabajo') return i + 1;
  }
  throw new Error('No encontré el encabezado "Orden de trabajo" en la columna A');
}

// Minúsculas, sin acentos y sin espacios de más.
function norm_(v) {
  return String(v == null ? '' : v).normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ').trim().toLowerCase();
}

/* ---------- lectura ---------- */

function readAll_() {
  const sh = sheet_();
  const hr = headerRow_(sh);
  const first = hr + 1;
  const last = sh.getLastRow();
  const ordenes = [];
  if (last >= first) {
    const vals = sh.getRange(first, 1, last - first + 1, NCOLS).getValues();
    vals.forEach((r, k) => {
      if (!String(r[C.marca - 1]).trim()) return; // fila sin capturar
      ordenes.push({
        fila: first + k,
        orden: str_(r[C.orden - 1]), fecha: iso_(r[C.fecha - 1]), marca: str_(r[C.marca - 1]),
        modelo: str_(r[C.modelo - 1]), color: str_(r[C.color - 1]), upc: str_(r[C.upc - 1]),
        carrier: str_(r[C.carrier - 1]), tipo: str_(r[C.tipo - 1]),
        cantidad: num_(r[C.cantidad - 1]), retrabajadas: num_(r[C.retrabajadas - 1]),
        estatusManual: str_(r[C.estatusManual - 1]), estatus: str_(r[C.estatus - 1]),
        responsable: str_(r[C.responsable - 1]), compromiso: iso_(r[C.compromiso - 1]),
        cliente: str_(r[C.cliente - 1]), facturas: str_(r[C.facturas - 1]).replace(/\s*\n\s*/g, ' '),
        observaciones: str_(r[C.observaciones - 1])
      });
    });
  }
  return { ordenes: ordenes, listas: readListas_(sh, hr), dashC4: readDashC4_() };
}

// Filtros que tiene puestos la hoja DASHBOARD C4 (fila 5: B fecha desde, D fecha hasta, F marca, H tipo, K modelo).
function readDashC4_() {
  try {
    const sh = SpreadsheetApp.openById(SHEET_ID).getSheetByName('DASHBOARD C4');
    if (!sh) return null;
    const r = sh.getRange('B5:K5').getValues()[0];
    const v = x => { const s = str_(x); return /^todo/i.test(s) ? '' : s; };
    return { desde: iso_(r[0]), hasta: iso_(r[2]), marca: v(r[4]), tipo: v(r[6]), modelo: v(r[9]) };
  } catch (err) {
    return null;
  }
}

// Listas editables a la derecha de la tabla (columnas con encabezado Marca, Carrier, ...).
function readListas_(sh, hr) {
  const lastCol = sh.getLastColumn();
  const out = { marcas: [], carriers: [], tipos: [], estatus: [] };
  if (lastCol <= NCOLS) return out;
  const startCol = NCOLS + 1;
  const width = lastCol - NCOLS;
  const heads = sh.getRange(hr, startCol, 1, width).getDisplayValues()[0];
  const map = { 'marca': 'marcas', 'carrier': 'carriers', 'tipo de retrabajo': 'tipos', 'estatus manual': 'estatus' };
  const n = Math.max(sh.getLastRow() - hr, 1);
  heads.forEach((h, i) => {
    const key = map[norm_(h)];
    if (!key || out[key].length) return;
    sh.getRange(hr + 1, startCol + i, n, 1).getDisplayValues().forEach(v => {
      const s = String(v[0]).trim();
      if (s && out[key].indexOf(s) < 0) out[key].push(s);
    });
  });
  return out;
}

/* ---------- escritura ---------- */

function addOrden_(d) {
  const cantidad = Number(d.cantidad);
  if (!d.fecha || !d.marca || !d.modelo || !d.tipo || !(cantidad > 0)) {
    throw new Error('Faltan fecha, marca, modelo, tipo de retrabajo o cantidad');
  }
  const retr = d.retrabajadas === '' || d.retrabajadas == null ? '' : Number(d.retrabajadas);
  if (retr !== '' && (isNaN(retr) || retr < 0 || retr > cantidad)) throw new Error('Piezas retrabajadas no válidas');

  const sh = sheet_();
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const hr = headerRow_(sh);
    const row = nextFreeRow_(sh, hr + 1);
    const set = (col, v) => sh.getRange(row, col).setValue(v);
    set(C.orden, clean_(d.orden) || ORDEN_DEFAULT);
    set(C.fecha, date_(d.fecha));
    sh.getRange(row, C.marca, 1, 6).setValues([[clean_(d.marca), clean_(d.modelo), clean_(d.color),
      clean_(d.upc), clean_(d.carrier), clean_(d.tipo)]]);
    sh.getRange(row, C.cantidad, 1, 2).setValues([[cantidad, retr]]);
    set(C.estatusManual, clean_(d.estatusManual));
    sh.getRange(row, C.responsable, 1, 5).setValues([[clean_(d.responsable),
      d.compromiso ? date_(d.compromiso) : '', clean_(d.cliente), clean_(d.facturas), clean_(d.observaciones)]]);
    return { fila: row };
  } finally {
    lock.releaseLock();
  }
}

// Actualiza avance / estatus / observaciones de una orden ya capturada.
function updateOrden_(d) {
  const row = Number(d.fila);
  const sh = sheet_();
  const hr = headerRow_(sh);
  if (!(row > hr)) throw new Error('Fila no válida');
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const cur = sh.getRange(row, 1, 1, NCOLS).getValues()[0];
    // Comprobación: la fila debe seguir siendo la misma orden que ve la página.
    if (str_(cur[C.marca - 1]) !== String(d.marca || '').trim() || str_(cur[C.modelo - 1]) !== String(d.modelo || '').trim()) {
      throw new Error('La fila cambió en el Sheet. Pulsa Actualizar y vuelve a intentar.');
    }
    let cantidad = num_(cur[C.cantidad - 1]);
    if (d.cantidad !== undefined && d.cantidad !== '' && d.cantidad !== null) {
      const c = Number(d.cantidad);
      if (isNaN(c) || c <= 0) throw new Error('Cantidad total no válida');
      sh.getRange(row, C.cantidad).setValue(c);
      cantidad = c;
    }
    if (d.retrabajadas !== undefined) {
      const r = Number(d.retrabajadas);
      if (isNaN(r) || r < 0 || (cantidad && r > cantidad)) throw new Error('Piezas retrabajadas no válidas');
      sh.getRange(row, C.retrabajadas).setValue(r);
    }
    if (d.estatusManual !== undefined) sh.getRange(row, C.estatusManual).setValue(clean_(d.estatusManual));
    if (d.observaciones !== undefined) sh.getRange(row, C.observaciones).setValue(clean_(d.observaciones));
    return { fila: row };
  } finally {
    lock.releaseLock();
  }
}

// Primera fila sin fecha ni marca (la columna A puede venir prellenada con el número de orden).
// Si la fila no trae las fórmulas de pendientes / % avance / estatus, las copia de la fila de arriba.
function nextFreeRow_(sh, first) {
  const last = Math.max(sh.getLastRow(), first);
  const vals = sh.getRange(first, C.fecha, last - first + 1, 2).getValues();
  let row = -1;
  for (let k = 0; k < vals.length; k++) {
    if (vals[k].every(v => v === '' || v === null)) { row = first + k; break; }
  }
  if (row < 0) {
    row = last + 1;
    if (sh.getMaxRows() < row) sh.insertRowsAfter(sh.getMaxRows(), 50);
  }
  if (row > first) {
    FORMULA_COLS.forEach(col => {
      const cell = sh.getRange(row, col);
      if (!cell.getFormula()) {
        const above = sh.getRange(row - 1, col);
        if (above.getFormula()) above.copyTo(cell);
      }
    });
  }
  return row;
}

/* ---------- utilidades ---------- */

function handle_(fn) {
  let out;
  try { out = Object.assign({ ok: true }, fn()); }
  catch (err) { out = { ok: false, error: err.message }; }
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}

function checkPin_(pin) {
  if (String(pin || '') !== PIN) throw new Error('PIN incorrecto');
}

function str_(v) {
  if (v instanceof Date) return Utilities.formatDate(v, TZ, 'yyyy-MM-dd');
  return v == null ? '' : String(v).trim();
}

function num_(v) {
  if (typeof v === 'number') return v;
  const n = Number(String(v || '').replace(/,/g, ''));
  return isNaN(n) ? 0 : n;
}

// Fecha a texto yyyy-MM-dd. Acepta fechas reales y textos como 21/11/2026, 24/11/26 o 21//11/2026.
function iso_(v) {
  if (v instanceof Date) return Utilities.formatDate(v, TZ, 'yyyy-MM-dd');
  const s = String(v || '').trim();
  const m = s.match(/^(\d{1,2})\D+(\d{1,2})\D+(\d{2,4})$/);
  if (!m) return '';
  let y = Number(m[3]); if (y < 100) y += 2000;
  const mo = Number(m[2]), d = Number(m[1]);
  if (mo < 1 || mo > 12 || d < 1 || d > 31) return '';
  return y + '-' + ('0' + mo).slice(-2) + '-' + ('0' + d).slice(-2);
}

// yyyy-MM-dd → fecha a mediodía (evita que el huso horario la mueva un día).
function date_(s) {
  const p = String(s).split('-').map(Number);
  if (p.length !== 3 || p.some(isNaN)) throw new Error('Fecha no válida: ' + s);
  return new Date(p[0], p[1] - 1, p[2], 12, 0, 0);
}

// Evita que un texto empiece con = + - @ y se interprete como fórmula.
function clean_(v) {
  const s = v == null ? '' : String(v).trim();
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}
