// Pruebas del buscador (sin dependencias): node tests/search.test.js
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const root = path.resolve(__dirname, '..');
const ctx = { window: {}, location: { search: '' }, localStorage: { getItem: () => null, setItem() {} }, console };
ctx.window = ctx; vm.createContext(ctx);
for (const f of ['assets/data/places.js', 'assets/data/categories.js', 'assets/data/ferry.js', 'assets/data/search-synonyms.js', 'assets/js/core.js', 'assets/js/search.js']) {
  vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), ctx, { filename: f });
}
const L = ctx.LEMUY;
const pois = L.buildPois(() => ({ x: 0, y: 0 }));
const eng = L.search.create({ sectors: L.sectors, catLabel: c => (L.catMap[c] ? L.catMap[c].name : '') });
let fail = 0, n = 0;
function check(q, fn, msg) {
  n++;
  const r = eng.search(q, pois);
  let ok = false;
  try { ok = fn(r, r.results.map(x => x.poi)); } catch (e) { ok = false; }
  if (!ok) { fail++; console.log(`✗ "${q}": ${msg}\n   → ${r.results.slice(0, 6).map(x => x.poi.name).join(' | ')}`); }
  else console.log(`✓ "${q}": ${msg}`);
}
const cats = list => list.map(p => p.cat);
check('cabanas', (r, ps) => ps.length >= 2 && ps[0].cat === 'cabanas', 'sin tilde encuentra alojamientos, cabañas primero');
check('Cabañas', (r, ps) => ps[0].cat === 'cabanas', 'con tilde y mayúscula');
check('comer', (r, ps) => ps.length >= 5 && ps.every(p => p.cat === 'restaurantes'), 'solo restaurantes (no la bencinera "Comercializadora")');
check('donde comer', (r, ps) => ps.every(p => p.cat === 'restaurantes'), 'frase con palabras vacías');
check('alojamiento', (r, ps) => ps.length >= 5 && ps.every(p => ['cabanas', 'campings'].includes(p.cat)) && ps[0].cat === 'cabanas', 'cabañas y campings, cabañas primero');
check('barcaza', (r, ps) => ps.length === 2 && ps.map(p => p.id).sort().join() === 'c_fer1,c_fer_huicha' && r.intents.some(i => i.action === 'ferry'), 'ambas rampas + abre horarios');
check('ferri', (r) => r.intents.some(i => i.action === 'ferry'), 'error de tipeo en "ferry"');
check('igelsia', (r, ps) => ps.length && ps[0].cat === 'iglesias', 'transposición de letras');
check('iglesias detif', (r, ps) => ps.length === 1 && ps[0].id === 'c_igl3', 'categoría + sector');
check('comida en puqueldon', (r, ps) => ps.length && ps.every(p => p.cat === 'restaurantes' && p.sector === 'Puqueldón'), 'intención + sector');
check('playas', (r, ps) => ps[0].name.startsWith('Playa') && !r.intents.some(i => i.id === 'cajero'), 'plural; no confunde "playa" con "plata"');
check('trauco', (r, ps) => /trauco/i.test(ps[0].name) && /trauco/i.test(ps[1].name), 'coincidencias por nombre primero');
check('Hueñoco', (r, ps) => ps.length && ps.every(p => p.sector === 'Hueñoco / Pindal' || /hueñoco/i.test(p.name)), 'ñ y sector');
check('huenoco', (r, ps) => ps.length >= 5, 'ñ escrita como n');
check('fuego y mar', (r, ps) => ps[0].name === 'Fuego y Mar', 'nombre exacto primero');
check('punta', (r, ps) => ps.slice(0, 5).every(p => p.name.startsWith('Punta')), 'nombre parcial antes que categoría');
check('bencina', (r, ps) => ps.length === 1 && ps[0].cat === 'bencineras', 'sinónimo de combustible');
check('xyzqw', (r, ps) => ps.length === 0, 'sin resultados');
console.log(`\n${n - fail}/${n} pruebas del buscador OK`);
process.exit(fail ? 1 : 0);
