/**
 * Tracker de Retrabajo · conexión entre la página web y el Google Sheet.
 *
 * Cómo instalarlo (una sola vez):
 * 1. Abre el Google Sheet del TRACKER RW.
 * 2. Menú Extensiones > Apps Script. Borra lo que haya y pega este archivo completo.
 * 3. Cambia el PIN de abajo por uno tuyo y guarda. Si quieres compartir el tracker
 *    sin permiso de edición, pon también un PIN_VISTA distinto: con ese PIN la
 *    página solo muestra los datos y el servidor rechaza cualquier cambio.
 * 4. Implementar > Nueva implementación > tipo "Aplicación web".
 *      Ejecutar como: Yo.   Quién tiene acceso: Cualquier persona.
 * 5. Autoriza los permisos y copia la URL que termina en /exec.
 * 6. En la página web, botón "Conexión": pega la URL y el PIN.
 *
 * Si después cambias este código: Implementar > Administrar implementaciones >
 * editar (lápiz) > Versión: "Nueva versión". Así la URL no cambia.
 */

const PIN = 'CAMBIA-ESTE-PIN';          // PIN de edición (registrar, actualizar, reportes, metas)
const PIN_VISTA = '';                    // PIN de solo vista (déjalo vacío si no lo usas)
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
    const rol = rolDe_(e.parameter.pin);
    const action = e.parameter.action || 'data';
    if (action === 'data') return Object.assign(readAll_(), { rol: rol });
    if (action === 'prod') return Object.assign(readProd_(), { rol: rol });
    throw new Error('Acción no válida');
  });
}

function doPost(e) {
  return handle_(() => {
    const body = JSON.parse(e.postData.contents || '{}');
    if (body.action === 'incid') return incidRoute_(body);   // ver Incidencias.gs
    // Lecturas por POST (la página ya no manda el PIN en la URL): aceptan PIN de edición o de solo vista.
    if (body.action === 'data' || body.action === 'prod') {
      const rol = rolDe_(body.pin);
      return Object.assign(body.action === 'data' ? readAll_() : readProd_(), { rol: rol });
    }
    if (body.action === 'catalogo') return Object.assign(readCatalogo_(), { rol: rolDe_(body.pin) });   // ver Catalogo.gs
    checkPin_(body.pin);
    if (body.action === 'add') return addOrden_(body.datos || {});
    if (body.action === 'update') return updateOrden_(body.datos || {});
    if (body.action === 'edit') return editOrden_(body.datos || {});
    if (body.action === 'delete') return deleteOrden_(body.datos || {});
    if (body.action === 'saveTurno') return saveTurno_(body.datos || {});
    if (body.action === 'saveMetas') return saveMetas_(body.datos || {});
    if (body.action === 'savePrecios') return savePrecios_(body.datos || {});   // ver Catalogo.gs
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
    revisarDuplicado_(sh, hr, d, cantidad);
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

// Evita órdenes repetidas. Bloquea si coinciden marca, modelo, color, tipo, cantidad y tienda
// y comparten una factura; si además es la misma fecha y alguna no tiene factura, pide confirmar (d.forzar).
function revisarDuplicado_(sh, hr, d, cantidad, omitir) {
  const N = v => String(v == null ? '' : v).toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim();
  const F = v => String(v || '').split(/[\/,;]+/).map(N).filter(f => f && ['N/A','NA','N','A','N7A','-','0','SIN FACTURA'].indexOf(f) < 0);
  const last = sh.getLastRow(); if (last <= hr) return;
  const vals = sh.getRange(hr + 1, 1, last - hr, NCOLS).getValues();
  const key = [d.marca, d.modelo, d.color, d.tipo, cantidad, d.cliente].map(N).join('|');
  const fd = F(d.facturas), dia = String(d.fecha || '');
  for (let i = 0; i < vals.length; i++) {
    const r = vals[i];
    if (omitir && hr + 1 + i === omitir) continue;
    const k = [r[C.marca-1], r[C.modelo-1], r[C.color-1], r[C.tipo-1], num_(r[C.cantidad-1]), r[C.cliente-1]].map(N).join('|');
    if (k !== key) continue;
    const fr = F(r[C.facturas-1]), comun = fr.filter(f => fd.indexOf(f) >= 0);
    if (comun.length) throw new Error('Orden repetida: ya existe en la fila ' + (hr + 1 + i) + ' con la factura ' + comun.join(' / '));
    const iso = iso_(r[C.fecha-1]);
    if (!d.forzar && iso === dia && (!fd.length || !fr.length)) throw new Error('Posible orden repetida: igual a la fila ' + (hr + 1 + i) + ' del mismo día. Agrega la factura para distinguirla.');
  }
}

// Comprueba que la fila siga siendo la orden que ve la página (marca y modelo).
function filaOrden_(sh, hr, d) {
  const row = Number(d.fila);
  if (!(row > hr)) throw new Error('Fila no válida');
  const cur = sh.getRange(row, 1, 1, NCOLS).getValues()[0];
  if (str_(cur[C.marca - 1]) !== String(d.marcaAntes || '').trim() || str_(cur[C.modelo - 1]) !== String(d.modeloAntes || '').trim()) {
    throw new Error('La fila cambió en el Sheet. Pulsa Actualizar y vuelve a intentar.');
  }
  return row;
}

// Edita todos los datos de una orden (no toca las columnas con fórmula).
function editOrden_(d) {
  const cantidad = Number(d.cantidad);
  if (!d.fecha || !d.marca || !d.modelo || !d.tipo || !(cantidad > 0)) throw new Error('Faltan fecha, marca, modelo, tipo de retrabajo o cantidad');
  const retr = d.retrabajadas === '' || d.retrabajadas == null ? '' : Number(d.retrabajadas);
  if (retr !== '' && (isNaN(retr) || retr < 0 || retr > cantidad)) throw new Error('Piezas retrabajadas no válidas');
  const sh = sheet_();
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const hr = headerRow_(sh);
    const row = filaOrden_(sh, hr, d);
    revisarDuplicado_(sh, hr, Object.assign({}, d, { forzar: 1 }), cantidad, row);
    sh.getRange(row, C.orden, 1, 2).setValues([[clean_(d.orden) || ORDEN_DEFAULT, date_(d.fecha)]]);
    sh.getRange(row, C.marca, 1, 6).setValues([[clean_(d.marca), clean_(d.modelo), clean_(d.color), clean_(d.upc), clean_(d.carrier), clean_(d.tipo)]]);
    sh.getRange(row, C.cantidad, 1, 2).setValues([[cantidad, retr]]);
    sh.getRange(row, C.estatusManual).setValue(clean_(d.estatusManual));
    sh.getRange(row, C.responsable, 1, 5).setValues([[clean_(d.responsable), d.compromiso ? date_(d.compromiso) : '',
      clean_(d.cliente), clean_(d.facturas), clean_(d.observaciones)]]);
    return { fila: row };
  } finally {
    lock.releaseLock();
  }
}

// Elimina una orden: borra su fila del TRACKER y ajusta las filas que guardan los reportes de Productividad.
function deleteOrden_(d) {
  const sh = sheet_();
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const hr = headerRow_(sh);
    const row = filaOrden_(sh, hr, d);
    sh.deleteRow(row);
    const shR = prodSheet_('registros'), last = shR.getLastRow();
    if (last >= 2) {
      const col = shR.getRange(2, 7, last - 1, 1), vals = col.getValues();
      let cambio = false;
      vals.forEach(v => {
        const f = v[0] === '' ? '' : num_(v[0]);
        if (f === row) { v[0] = ''; cambio = true; }
        else if (f !== '' && f > row) { v[0] = f - 1; cambio = true; }
      });
      if (cambio) col.setValues(vals);
    }
    return { fila: row, eliminada: true };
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

// Escritura: solo el PIN de edición.
function checkPin_(pin) {
  const p = String(pin || '');
  if (p !== PIN) throw new Error(PIN_VISTA && p === PIN_VISTA ? 'Este PIN es de solo vista: no permite hacer cambios' : 'PIN incorrecto');
}

// Lectura: PIN de edición o de solo vista. Devuelve el rol para que la página se ajuste.
function rolDe_(pin) {
  const p = String(pin || '');
  if (p === PIN) return 'editor';
  if (PIN_VISTA && p === PIN_VISTA) return 'vista';
  throw new Error('PIN incorrecto');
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


/* =====================================================================
 * PRODUCTIVIDAD
 * Hojas nuevas, separadas del TRACKER (se crean solas la primera vez):
 *   PROD_JORNADAS  una fila por fecha + turno + bloque (Mesa 1–6, Almacén, Otra área): personal y costo
 *   PROD_REGISTROS una fila por orden o actividad trabajada en ese bloque: piezas
 *   PROD_TURNOS    horario, horas y sueldo diario de referencia por turno (editable)
 *   PROD_METAS     meta de piezas por hora-hombre por tipo de retrabajo (editable)
 * El TRACKER solo se toca si en el reporte se marca "Sumar piezas al avance de las órdenes".
 * ===================================================================== */

const PROD = {
  jornadas: { name: 'PROD_JORNADAS', head: ['ID turno','Fecha','Turno','Bloque','WH','Headcount','Horas turno','Horas-hombre','Costo por hora por persona','Costo','Observaciones','Capturó','Registrado'] },
  registros: { name: 'PROD_REGISTROS', head: ['ID turno','Fecha','Turno','Bloque','WH','Actividad','Fila orden','Marca','Modelo','Color','Tipo de retrabajo','Piezas','Descripción','Sumado al tracker','Registrado'] },
  turnos: { name: 'PROD_TURNOS', head: ['Turno','Inicio','Fin','Horas','Sueldo diario por persona (referencia)','Nota'] },
  metas: { name: 'PROD_METAS', head: ['Tipo de retrabajo','Meta piezas por hora-hombre','Nota'] }
};
const TURNOS_BASE = [
  ['1RO', '06:00', '14:00', 8, 400, ''],
  ['2DO', '13:00', '21:00', 8, 350, ''],
  ['3ER', '21:00', '06:00', 9, '', 'Horario por confirmar'],
  ['MIXTO', '09:30', '18:30', 9, '', '']
];
const BLOQUES = ['Mesa 1','Mesa 2','Mesa 3','Mesa 4','Mesa 5','Mesa 6','Almacén','Otra área'];

function prodSheet_(key) {
  const ss = SpreadsheetApp.openById(SHEET_ID);
  const def = PROD[key];
  let sh = ss.getSheetByName(def.name);
  if (!sh) {
    sh = ss.insertSheet(def.name);
    sh.getRange(1, 1, 1, def.head.length).setValues([def.head]).setFontWeight('bold').setBackground('#354F52').setFontColor('#ffffff');
    sh.setFrozenRows(1);
    if (key === 'turnos') sh.getRange(2, 1, TURNOS_BASE.length, TURNOS_BASE[0].length).setValues(TURNOS_BASE);
    if (key === 'metas') {
      const tipos = readListas_(sheet_(), headerRow_(sheet_())).tipos;
      if (tipos.length) sh.getRange(2, 1, tipos.length, 3).setValues(tipos.map(t => [t, '', '']));
    }
  }
  return sh;
}

function rows_(sh, n) {
  const last = sh.getLastRow();
  return last < 2 ? [] : sh.getRange(2, 1, last - 1, n).getValues();
}

function readProd_() {
  const jor = rows_(prodSheet_('jornadas'), PROD.jornadas.head.length).filter(r => r[0] !== '').map(r => ({
    id: str_(r[0]), fecha: iso_(r[1]), turno: str_(r[2]), bloque: str_(r[3]), wh: str_(r[4]),
    headcount: num_(r[5]), horas: num_(r[6]), hh: num_(r[7]), sueldo: num_(r[8]), costo: num_(r[9]), obs: str_(r[10]), capturo: str_(r[11])
  }));
  const reg = rows_(prodSheet_('registros'), PROD.registros.head.length).filter(r => r[0] !== '').map(r => ({
    id: str_(r[0]), fecha: iso_(r[1]), turno: str_(r[2]), bloque: str_(r[3]), wh: str_(r[4]), actividad: str_(r[5]),
    fila: r[6] === '' ? '' : num_(r[6]), marca: str_(r[7]), modelo: str_(r[8]), color: str_(r[9]), tipo: str_(r[10]),
    piezas: num_(r[11]), desc: str_(r[12]), sumado: /^s/i.test(str_(r[13]))
  }));
  const shT = prodSheet_('turnos');
  const disp = shT.getLastRow() < 2 ? [] : shT.getRange(2, 2, shT.getLastRow() - 1, 2).getDisplayValues();
  const turnos = rows_(shT, PROD.turnos.head.length).map((r, i) => [r, disp[i] || ['', '']]).filter(x => x[0][0] !== '').map(([r, d]) => ({
    turno: str_(r[0]), inicio: String(d[0]).trim(), fin: String(d[1]).trim(), horas: num_(r[3]), sueldo: num_(r[4]), nota: str_(r[5])
  }));
  const metas = rows_(prodSheet_('metas'), PROD.metas.head.length).filter(r => r[0] !== '').map(r => ({
    tipo: str_(r[0]), meta: r[1] === '' ? '' : num_(r[1]), nota: str_(r[2])
  }));
  return { jornadas: jor, registros: reg, turnos: turnos, metas: metas };
}

function hora_(v) {
  if (v instanceof Date) return Utilities.formatDate(v, TZ, 'HH:mm');
  return str_(v);
}

// Costo de personal: personas × horas del turno × tarifa por hora ($50; domingo $62).
const TARIFA_HORA = 50, TARIFA_DOMINGO = 62;
function tarifaDe_(fecha) {
  const p = String(fecha).split('-').map(Number);
  return new Date(p[0], p[1] - 1, p[2]).getDay() === 0 ? TARIFA_DOMINGO : TARIFA_HORA;
}

// Borra las filas de un turno, solo de los almacenes indicados (cada almacén se guarda por separado).
function deleteByIdWh_(sh, id, whs) {
  const last = sh.getLastRow();
  if (last < 2) return;
  const v = sh.getRange(2, 1, last - 1, 5).getValues();
  for (let i = v.length - 1; i >= 0; i--) {
    if (str_(v[i][0]) === id && whs.indexOf((str_(v[i][4]) || 'C4').toUpperCase()) >= 0) sh.deleteRow(i + 2);
  }
}

// Guarda (o reemplaza) el reporte de un turno: fecha + turno + almacén (C4 o C5).
function saveTurno_(d) {
  const fecha = String(d.fecha || ''), turno = String(d.turno || '').toUpperCase();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) throw new Error('Fecha no válida');
  const shT = prodSheet_('turnos');
  const tInfo = rows_(shT, PROD.turnos.head.length).find(r => str_(r[0]).toUpperCase() === turno);
  if (!tInfo) throw new Error('Turno no válido: ' + turno);
  const horas = num_(tInfo[3]);
  const tarifa = tarifaDe_(fecha);
  const whDef = String(d.wh || 'C4').toUpperCase();
  const whs = (d.whs && d.whs.length ? d.whs : [whDef]).map(w => String(w).toUpperCase());
  const bloques = (d.bloques || []).filter(b => BLOQUES.indexOf(b.bloque) >= 0);
  const id = fecha + '|' + turno;

  const tr = sheet_();
  const hr = headerRow_(tr);
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const shJ = prodSheet_('jornadas'), shR = prodSheet_('registros');
    // piezas que ya se habían sumado al tracker con este mismo reporte (para sumar solo la diferencia)
    const prev = {};
    rows_(shR, PROD.registros.head.length).forEach(r => {
      if (str_(r[0]) === id && whs.indexOf((str_(r[4]) || 'C4').toUpperCase()) >= 0 && /^s/i.test(str_(r[13])) && r[6] !== '') prev[num_(r[6])] = (prev[num_(r[6])] || 0) + num_(r[11]);
    });
    const now = new Date(), f = date_(fecha);
    const jRows = [], rRows = [], nuevo = {};
    bloques.forEach(b => {
      const hc = Number(b.headcount) || 0;
      const lineas = (b.lineas || []).filter(l => (Number(l.piezas) || 0) > 0 || l.descripcion);
      if (!hc && !lineas.length) return;
      let wh = String(b.wh || whDef).toUpperCase();
      lineas.forEach(l => {
        let marca = '', modelo = '', color = '', tipo = '', fila = '';
        if (l.fila) {
          fila = Number(l.fila);
          if (!(fila > hr)) throw new Error('Orden no válida en ' + b.bloque);
          const o = tr.getRange(fila, 1, 1, NCOLS).getValues()[0];
          marca = str_(o[C.marca - 1]); modelo = str_(o[C.modelo - 1]); color = str_(o[C.color - 1]); tipo = str_(o[C.tipo - 1]);
          if (!marca) throw new Error('La orden de la fila ' + fila + ' ya no existe');
          // Xiaomi se trabaja en C5, excepto el encelofanado, que solo se hace en C4 (de cualquier marca).
          const celofan = /celof/i.test(tipo), xiaomi = /xiaomi/i.test(marca);
          if (celofan && wh !== 'C4') throw new Error(b.bloque + ': el encelofanado solo se hace en C4');
          if (xiaomi && !celofan && wh !== 'C5') throw new Error(b.bloque + ': Xiaomi se trabaja en C5 (solo el encelofanado va en C4)');
          if (!xiaomi && wh === 'C5') throw new Error(b.bloque + ': en C5 solo se trabajan órdenes de Xiaomi');
        }
        const pz = Number(l.piezas) || 0;
        const act = l.fila ? 'Retrabajo' : (b.bloque === 'Almacén' ? 'Tareas de almacén' : b.bloque === 'Otra área' ? 'Apoyo a otra área' : 'Sin orden');
        rRows.push([id, f, turno, b.bloque, wh, act, fila, marca, modelo, color, tipo || clean_(l.tipo), pz, clean_(l.descripcion), (d.sumarTracker && fila) ? 'Sí' : 'No', now]);
        if (d.sumarTracker && fila) nuevo[fila] = (nuevo[fila] || 0) + pz;
      });
      jRows.push([id, f, turno, b.bloque, wh, hc, horas, hc * horas, tarifa, hc * horas * tarifa, clean_(b.obs), clean_(d.capturo), now]);
    });

    // Avance del tracker: suma solo la diferencia contra lo ya sumado por este reporte.
    const avisos = [];
    if (d.sumarTracker) {
      const filas = Object.keys(Object.assign({}, prev, nuevo));
      filas.forEach(k => {
        const fila = Number(k), delta = (nuevo[k] || 0) - (prev[k] || 0);
        if (!delta) return;
        const cell = tr.getRange(fila, C.retrabajadas);
        const cant = num_(tr.getRange(fila, C.cantidad).getValue());
        let v = num_(cell.getValue()) + delta;
        if (v < 0) v = 0;
        if (cant && v > cant) { avisos.push('Fila ' + fila + ': se topó en la cantidad total (' + cant + ')'); v = cant; }
        cell.setValue(v);
      });
    }

    deleteByIdWh_(shJ, id, whs); deleteByIdWh_(shR, id, whs);
    if (jRows.length) shJ.getRange(shJ.getLastRow() + 1, 1, jRows.length, jRows[0].length).setValues(jRows);
    if (rRows.length) shR.getRange(shR.getLastRow() + 1, 1, rRows.length, rRows[0].length).setValues(rRows);
    return { id: id, jornadas: jRows.length, registros: rRows.length, avisos: avisos };
  } finally {
    lock.releaseLock();
  }
}

function deleteById_(sh, id) {
  const last = sh.getLastRow();
  if (last < 2) return;
  const ids = sh.getRange(2, 1, last - 1, 1).getValues();
  for (let i = ids.length - 1; i >= 0; i--) if (str_(ids[i][0]) === id) sh.deleteRow(i + 2);
}

// Guarda las metas de piezas por hora-hombre por tipo de retrabajo.
function saveMetas_(d) {
  const sh = prodSheet_('metas');
  const cur = rows_(sh, 3);
  (d.metas || []).forEach(m => {
    const tipo = String(m.tipo || '').trim();
    if (!tipo) return;
    const v = m.meta === '' || m.meta == null ? '' : Number(m.meta);
    if (v !== '' && !(v >= 0)) throw new Error('Meta no válida para ' + tipo);
    const i = cur.findIndex(r => str_(r[0]) === tipo);
    if (i >= 0) sh.getRange(i + 2, 2, 1, 2).setValues([[v, clean_(m.nota || cur[i][2])]]);
    else { sh.appendRow([tipo, v, clean_(m.nota)]); cur.push([tipo, v, m.nota]); }
  });
  return { ok: true };
}
