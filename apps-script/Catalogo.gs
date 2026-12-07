/**
 * Catálogo de insumos · precios de los insumos que usa cada retrabajo.
 *
 * Cómo instalarlo:
 * 1. En el editor de Apps Script del TRACKER RW: botón "+" > Secuencia de comandos,
 *    nómbrala "Catalogo" y pega este archivo completo.
 * 2. En Code.gs, dentro de doPost, agrega estas dos líneas:
 *      - ANTES de "checkPin_(body.pin);":
 *          if (body.action === 'catalogo') return Object.assign(readCatalogo_(), { rol: rolDe_(body.pin) });
 *      - DESPUÉS de la línea de 'saveMetas':
 *          if (body.action === 'savePrecios') return savePrecios_(body.datos || {});
 * 3. Implementar > Administrar implementaciones > editar (lápiz) > Versión: "Nueva versión".
 *
 * La primera vez que la página pida los precios se crea la pestaña "INSUMOS PRECIOS"
 * con la lista de insumos. Los precios se pueden capturar ahí mismo o desde la página.
 */

const CAT_TAB = 'INSUMOS PRECIOS';
const CAT_HEAD = ['Insumo', 'Unidad', 'Costo unitario (MXN)', 'Notas'];
const CAT_BASE = [
  ['Etiqueta UPC', 'pieza', '', 'Estándar: se imprime según el carrier destino'],
  ['Etiqueta UPC master', 'pieza', '', 'Una por caja master (1 por cada 10 equipos), se imprime'],
  ['Etiqueta de leyenda', 'pieza', '', 'Estándar: se imprime según el carrier destino'],
  ['Etiqueta candado / blanca', 'pieza', '', 'Impresa = candado cerrado; sin imprimir = tapa candados / leyenda'],
  ['Fajilla TELCEL', 'pieza', '', 'Cambios de carrier a TC'],
  ['Sello blanco de seguridad', 'pieza', '', 'Cierre de cada caja master'],
  ['Cinta transparente', 'rollo', '', '1 rollo alcanza para 80 cajas master (800 pz)'],
  ['Etiqueta master con QR', 'pieza', '', 'Solo bundles Telcel o ATT: liga todos los IMEI de la caja'],
  ['Caja master corrugada', 'pieza', '', 'Corrugado según la medida del bundle'],
  ['Caja individual de bundle', 'pieza', '', 'Bundle Vivo (IN-07)'],
  ['Inserto de cartón (tacón)', 'pieza', '', 'Solo Oppo y Xiaomi'],
  ['Sello plata', 'pieza', '', 'Bundles Oppo y Xiaomi: 2 por kit'],
  ['Sello de seguridad Vivo', 'pieza', '', 'Sello propio de Vivo: 2 por kit'],
  ['Bolsa de celofán genérica', 'pieza', '', 'Encelofanado de todas las marcas menos DJI'],
  ['Bolsa de celofán DJI', 'pieza', '', 'Uso exclusivo DJI'],
  ['Etiqueta NOM', 'pieza', '', 'Etiquetado NOM (1 por pieza) y encelofanado DJI'],
  ['Resistencia de cortadora', 'pieza', '', 'Se cambia cada 300 pz encelofanadas'],
  ['Empaque de cortadora', 'pieza', '', 'Se cambia cada 800 pz encelofanadas'],
  ['Ribbon de impresora', 'pieza', '', '1 ribbon rinde 5,000 etiquetas impresas'],
  ['Etiqueta EAN / UPC', 'pieza', '', 'Reetiquetado EAN cuando la imprimimos nosotros'],
  ['Inserto de garantía', 'pieza', '', 'DJI']
];

function catSheet_() {
  const ss = SpreadsheetApp.openById(SHEET_ID);
  let sh = ss.getSheetByName(CAT_TAB);
  if (!sh) {
    sh = ss.insertSheet(CAT_TAB);
    sh.getRange(1, 1, 1, CAT_HEAD.length).setValues([CAT_HEAD]).setFontWeight('bold').setBackground('#354F52').setFontColor('#ffffff');
    sh.setFrozenRows(1);
    sh.getRange(2, 1, CAT_BASE.length, CAT_HEAD.length).setValues(CAT_BASE);
    sh.getRange(2, 3, 200, 1).setNumberFormat('$#,##0.00##');
    sh.setColumnWidth(1, 230); sh.setColumnWidth(4, 380);
  }
  return sh;
}

function readCatalogo_() {
  const sh = catSheet_();
  const last = sh.getLastRow();
  const precios = {};
  if (last >= 2) {
    sh.getRange(2, 1, last - 1, 3).getValues().forEach(r => {
      const n = String(r[0]).trim();
      if (!n) return;
      const v = r[2] === '' || r[2] == null ? null : Number(r[2]);
      precios[n] = v != null && isFinite(v) ? v : null;
    });
  }
  return { ok: true, precios: precios };
}

function savePrecios_(d) {
  const sh = catSheet_();
  const last = sh.getLastRow();
  const vals = last >= 2 ? sh.getRange(2, 1, last - 1, 1).getValues().map(r => String(r[0]).trim()) : [];
  const precios = d.precios || {};
  Object.keys(precios).forEach(n => {
    const nombre = String(n).trim();
    if (!nombre) return;
    const raw = precios[n];
    const v = raw === '' || raw == null ? '' : Number(raw);
    if (v !== '' && !(v >= 0)) throw new Error('Precio no válido para ' + nombre);
    const i = vals.indexOf(nombre);
    if (i >= 0) sh.getRange(i + 2, 3).setValue(v);
    else { sh.appendRow([nombre, 'pieza', v, '']); vals.push(nombre); }
  });
  return { ok: true };
}
