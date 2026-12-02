/**
 * Incidencias de Rework para el tracker (tarjeta "Incidencias Rework" del estilo Ecosistema).
 *
 * Cómo instalarlo en tu Apps Script (sin tocar el resto del código):
 *  1. En el editor de Apps Script: Archivos → "+" → Secuencia de comandos → nómbralo "Incidencias".
 *  2. Pega TODO este archivo.
 *  3. En tu función doPost, justo debajo de la línea
 *        const body = JSON.parse(e.postData.contents || '{}');
 *     agrega esta línea:
 *        if (body.action === 'incid') return incidRoute_(body);
 *  4. (Opcional) Pega el enlace de tu app de AppSheet en INCID_APP_URL para que el botón "•••" la abra.
 *  5. Guarda y publica una Nueva versión (Implementar → Administrar implementaciones → lápiz → Nueva versión).
 *     La primera vez Google puede pedir permiso para leer la hoja de incidencias: acéptalo.
 */
const INCID_SHEET_ID = '1J8lpfDwaZxic9swvku_l_3xkxWwOq2crxehlKiB95jo';  // BD de la app de incidencias
const INCID_TAB = 'LISTAS';
const INCID_AREA = /rework/i;        // solo las incidencias del área de Rework
const INCID_APP_URL = '';            // enlace de la app de AppSheet (opcional)

// Acepta el PIN de edición o el de solo vista (si existe en tu código).
function incidRoute_(body) {
  const p = String(body.pin || '');
  const vista = (typeof PIN_VISTA !== 'undefined') && PIN_VISTA && p === PIN_VISTA;
  if (p !== PIN && !vista) throw new Error('PIN incorrecto');
  return readIncid_();
}

function readIncid_() {
  const sh = SpreadsheetApp.openById(INCID_SHEET_ID).getSheetByName(INCID_TAB);
  if (!sh) throw new Error('No existe la hoja ' + INCID_TAB + ' en la BD de incidencias');
  const v = sh.getDataRange().getDisplayValues();
  if (v.length < 2) return { incidencias: [], appUrl: INCID_APP_URL };
  const h = v[0].map(x => String(x).trim().toLowerCase());
  const col = name => h.findIndex(x => x.indexOf(name) === 0);
  const c = {
    id: col('id'), marca: col('marca'), area: col('area'), fecha: col('fecha'), turno: col('turno'), modelo: col('modelo'),
    piezas: col('piezas en incidencia'), auditadas: col('totales auditadas'), desc: col('descripcion'), corr: col('correccion')
  };
  const iso = s => {   // "d/m/aaaa" → "aaaa-mm-dd"
    const m = String(s || '').match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);
    return m ? m[3] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[1]).slice(-2) : '';
  };
  const out = [];
  for (let i = 1; i < v.length; i++) {
    const r = v[i];
    if (!INCID_AREA.test(r[c.area] || '')) continue;
    out.push({
      id: r[c.id], marca: r[c.marca], fecha: iso(r[c.fecha]), turno: r[c.turno], modelo: r[c.modelo],
      piezas: Number(r[c.piezas]) || 0, auditadas: Number(r[c.auditadas]) || 0, desc: r[c.desc],
      corregida: c.corr >= 0 && String(r[c.corr] || '').trim() !== ''
    });
  }
  return { incidencias: out.slice(-400), appUrl: INCID_APP_URL };
}

// Prueba desde el editor: elige "probarIncidencias" en la lista de funciones y presiona Ejecutar.
function probarIncidencias() {
  const r = readIncid_();
  Logger.log(r.incidencias.length + ' incidencias de Rework. Última: ' + JSON.stringify(r.incidencias[r.incidencias.length - 1]));
}
