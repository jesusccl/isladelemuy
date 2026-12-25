// Exporta las ilustraciones de los lugares como archivos .svg para las páginas estáticas.
//   node tools/export_illustrations.js   (antes de tools/build_pages.py, si cambian dibujos o lugares)
// Crea assets/ilustraciones/lugares/<clave>.svg y tools/src/ilustraciones.json (lugar -> clave).
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
globalThis.window = globalThis;
for (const f of ['data/places.js', 'data/categories.js', 'data/map-art.js', 'js/illustrations.js'])
  (0, eval)(fs.readFileSync(path.join(root, 'assets', f), 'utf8'));
const L = globalThis.LEMUY, out = path.join(root, 'assets/ilustraciones/lugares');
const byPlace = Object.fromEntries(L.places.map(p => [p.id, L.illus.keyOf(p)]));
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
const keys = [...new Set(Object.values(byPlace))].sort();
for (const k of keys) fs.writeFileSync(path.join(out, k + '.svg'), L.illus.svg(k, 160).replace(' class="il"', '') + '\n');
fs.writeFileSync(path.join(root, 'tools/src/ilustraciones.json'), JSON.stringify(byPlace, null, 1) + '\n');
console.log(`${keys.length} ilustraciones, ${L.places.length} lugares`);
