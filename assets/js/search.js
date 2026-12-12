// =============================================================================
// BUSCADOR INTELIGENTE DE ISLA LEMUY (compartido por escritorio y celular)
// - Ignora tildes, mayúsculas y la ñ (ñ = n), singular/plural.
// - Entiende intenciones ("comer", "dónde dormir", "barcaza") con el
//   diccionario editable assets/data/search-synonyms.js.
// - Coincidencias por palabra completa o prefijo del nombre; nunca por trozos
//   internos ("comer" no encuentra "comercio").
// - Tolera un error de tipeo en palabras de 5+ letras (2 en palabras de 9+).
// Prioridad: nombre exacto > intención/categoría > nombre parcial > sector >
//            tipo y dirección > descripción.
// =============================================================================
(function () {
  'use strict';
  const L = window.LEMUY = window.LEMUY || {};

  const STOP = new Set(('de del la las el los en donde que para un una unos unas y a al cerca hay ver ir por con mi me ' +
    'quiero busco buscar algo lugar lugares isla lemuy puedo se o lo le su sus mas muy').split(' '));

  function normalize(s) {
    return String(s || '')
      .toLowerCase()
      .normalize('NFD').replace(/[̀-ͯ]/g, '')
      .replace(/[^a-z0-9]+/g, ' ')
      .trim();
  }

  // Singular aproximado en español: "cabanas" -> "cabana", "restaurantes" -> "restaurant",
  // "lugares" -> "lugar", "iglesias" -> "iglesia".
  function stem(t) {
    if (t.length > 4 && /[^aeiou]es$/.test(t) && !/(ques|gues)$/.test(t)) return t.slice(0, -2);
    if (t.length > 3 && t.endsWith('s') && !t.endsWith('ss')) return t.slice(0, -1);
    return t;
  }

  function tokens(s) {
    return normalize(s).split(' ').filter(Boolean);
  }

  // Distancia de edición con transposiciones (Damerau-OSA), cortada en "max".
  function lev(a, b, max) {
    if (Math.abs(a.length - b.length) > max) return max + 1;
    const d = [];
    for (let i = 0; i <= a.length; i++) { d.push([i]); }
    for (let j = 1; j <= b.length; j++) d[0][j] = j;
    for (let i = 1; i <= a.length; i++) {
      let rowMin = Infinity;
      for (let j = 1; j <= b.length; j++) {
        const c = a[i - 1] === b[j - 1] ? 0 : 1;
        let v = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + c);
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, d[i - 2][j - 2] + 1);
        d[i][j] = v;
        if (v < rowMin) rowMin = v;
      }
      if (rowMin > max) return max + 1;
    }
    return d[a.length][b.length];
  }

  function typoBudget(t) { return t.length >= 9 ? 2 : t.length >= 5 ? 1 : 0; }

  // ¿El token de la consulta coincide con una palabra del índice?
  // 3 = exacto, 2 = prefijo (si es la última palabra que se está escribiendo), 1 = error de tipeo.
  function tokenMatch(q, w, allowPrefix) {
    if (q === w) return 3;
    const qs = stem(q), ws = stem(w);
    if (qs === ws) return 3;
    if (allowPrefix && q.length >= 3 && w.startsWith(q)) return 2;
    const b = typoBudget(q);
    if (b && Math.abs(q.length - w.length) <= b && lev(qs, ws, b) <= b) return 1;
    return 0;
  }

  function create(opts) {
    const intents = (opts.intents || L.searchIntents || []).map(it => {
      const single = [], phrases = [];
      it.terms.forEach(t => { const n = normalize(t); (n.includes(' ') ? phrases : single).push(n); });
      return Object.assign({}, it, { single, phrases });
    });
    const catLabel = opts.catLabel || (() => '');
    const sectors = (opts.sectors || []).map(s => ({ id: s.id, name: s.name, toks: tokens(s.id + ' ' + s.name).filter(t => !STOP.has(t) && t !== 'ferry') }));

    let indexCache = new WeakMap();
    function indexOf(p) {
      let ix = indexCache.get(p);
      if (ix) return ix;
      ix = {
        nameN: normalize(p.name),
        name: tokens(p.name),
        sector: tokens(p.region || p.sector),
        type: tokens((p.subType || p.type || '') + ' ' + catLabel(p.cat)),
        addr: tokens(p.address),
        desc: new Set(tokens(p.desc).filter(t => t.length >= 4).map(stem))
      };
      indexCache.set(p, ix);
      return ix;
    }

    function detectIntents(qn, qt) {
      const used = new Set();
      const hits = new Map(); // intent -> true
      intents.forEach(it => {
        it.phrases.forEach(ph => {
          if ((' ' + qn + ' ').includes(' ' + ph + ' ')) { hits.set(it, true); ph.split(' ').forEach(w => used.add(w)); }
        });
      });
      // Pasada 1: palabra exacta (o singular/plural) y prefijo de la palabra que se está escribiendo.
      qt.forEach((t, i) => {
        if (STOP.has(t) || used.has(t)) return;
        const last = i === qt.length - 1;
        let any = false;
        intents.forEach(it => {
          for (const w of it.single) {
            const m = tokenMatch(t, w, false);
            if (m === 3 || (last && t.length >= 4 && w.startsWith(t) && w.length - t.length <= 6)) { hits.set(it, true); any = true; break; }
          }
        });
        if (any) used.add(t);
      });
      // Pasada 2: errores de tipeo, solo para palabras sin coincidencia exacta y de 5+ letras.
      qt.forEach(t => {
        if (STOP.has(t) || used.has(t) || t.length < 5) return;
        let bestD = 9, best = [];
        intents.forEach(it => it.single.forEach(w => {
          if (w.length < 5) return;
          const d = lev(stem(t), stem(w), typoBudget(t));
          if (d <= typoBudget(t)) { if (d < bestD) { bestD = d; best = [it]; } else if (d === bestD && !best.includes(it)) best.push(it); }
        }));
        if (best.length) { best.forEach(it => hits.set(it, true)); used.add(t); }
      });
      return { found: intents.filter(it => hits.has(it)), used };
    }

    function bestIn(list, t, allowPrefix) {
      let best = 0;
      for (const w of list) { const m = tokenMatch(t, w, allowPrefix); if (m > best) best = m; if (best === 3) break; }
      return best;
    }

    // Devuelve { results: [{poi, score, why}], intents: [...], sector, query }
    function search(query, pois) {
      const qn = normalize(query);
      if (!qn) return { results: [], intents: [], sector: null, query: qn };
      const qtAll = qn.split(' ');
      const qt = qtAll.filter(t => !STOP.has(t));
      const { found, used } = detectIntents(qn, qtAll);
      const intentCats = new Set(found.flatMap(i => i.cats));
      const intentPlaces = new Set(found.flatMap(i => i.places || []));
      // Sector mencionado ("iglesia detif", "comer en puqueldon")
      let sector = null;
      for (const s of sectors) {
        if (qt.some(t => !used.has(t) && s.toks.some(w => tokenMatch(t, w, false) >= 1 && t.length >= 4))) { sector = s; break; }
      }
      const sectorToks = sector ? new Set(qt.filter(t => sector.toks.some(w => tokenMatch(t, w, false) >= 1))) : new Set();
      const free = qt.filter(t => !used.has(t) && !sectorToks.has(t));

      // Palabra que coincide con el nombre de la categoría (p. ej. "cabañas") pesa más dentro de la intención.
      const catTok = new Map();
      function catBoost(cat) {
        if (!catTok.has(cat)) catTok.set(cat, tokens(catLabel(cat)).filter(t => t.length >= 4));
        const ct = catTok.get(cat);
        return qt.some(t => ct.some(w => tokenMatch(t, w, false) >= 3)) ? 40 : 0;
      }

      const out = [];
      for (const p of pois) {
        const ix = indexOf(p);
        const region = p.region || p.sector;
        let score = 0;
        let why = '';
        if (ix.nameN === qn) { score = 1000; why = 'nombre'; }
        else if (qn.length >= 3 && ix.nameN.startsWith(qn)) { score = 820; why = 'nombre'; }

        const byIntent = intentCats.has(p.cat) || intentPlaces.has(p.id);
        if (byIntent) { score = Math.max(score, 600 + (intentPlaces.has(p.id) ? 60 : 0) + catBoost(p.cat) + (found.some(i => i.cats[0] === p.cat) ? 10 : 0)); why = why || 'categoría'; }

        // Cuántas palabras de la consulta están en el nombre (exacto o prefijo).
        const nameAll = qt.filter((t, i) => !sectorToks.has(t) && bestIn(ix.name, t, i === qt.length - 1) >= 2).length;
        const inSector = sector && (region === sector.id || [...sectorToks].every(t => bestIn(ix.name, t, false) >= 1));
        if (sector && !inSector && !(score >= 820)) {
          // Se pidió un sector: fuera de él solo valen coincidencias del nombre con las palabras libres.
          if (found.length || !free.length) continue;
        } else if (inSector) {
          score += found.length ? 120 : 300;
          if (!why) why = 'sector';
        }

        // Palabras libres (no son intención ni sector): todas deben coincidir en algún campo.
        let ok = true;
        let freeScore = 0;
        free.forEach((t, i) => {
          const last = i === free.length - 1 && qtAll[qtAll.length - 1] === t;
          const n = bestIn(ix.name, t, last || t.length >= 4);
          if (n) { freeScore += n === 3 ? 520 : n === 2 ? 480 : 380; if (!why) why = 'nombre'; return; }
          const s = bestIn(ix.sector, t, last);
          if (s) { freeScore += 300; if (!why) why = 'sector'; return; }
          const ty = bestIn(ix.type, t, last);
          if (ty) { freeScore += 250; if (!why) why = 'tipo'; return; }
          const ad = bestIn(ix.addr, t, false);
          if (ad >= 3) { freeScore += 150; if (!why) why = 'dirección'; return; }
          if (t.length >= 4 && ix.desc.has(stem(t))) { freeScore += 100; if (!why) why = 'descripción'; return; }
          ok = false;
        });
        if (free.length) {
          if (!ok) { if (score < 820 && !(byIntent && found.length)) continue; }
          else score += found.length && byIntent ? freeScore / free.length / 3 : freeScore / free.length;
        }
        if (found.length && !byIntent && score < 820 && !(free.length && ok)) {
          // Fuera de la intención solo entra si TODAS las palabras están en su nombre ("trauco", "caleuche").
          if (nameAll && nameAll >= qt.length - sectorToks.size && (!sector || inSector)) { score = Math.max(score, 640 + nameAll * 30); why = 'nombre'; }
          else continue;
        }
        if (!score) continue;
        // Bonus si alguna palabra de la intención también está en el nombre ("trauco", "camping", "muelle").
        if (byIntent && nameAll) { score += 150 + (nameAll >= qt.length - sectorToks.size ? 150 : 0); why = 'nombre'; }
        if (p.sensitive) score -= 8;
        if (p.desc && p.desc.length > 80) score += 3;
        out.push({ poi: p, score, why });
      }
      out.sort((a, b) => b.score - a.score || a.poi.name.localeCompare(b.poi.name, 'es'));
      return { results: out, intents: found, sector, query: qn };
    }

    return { search, normalize, intents };
  }

  L.search = { create, normalize, stem, lev };
})();
