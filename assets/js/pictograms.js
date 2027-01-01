// =============================================================================
// PICTOGRAMAS Y VIÑETAS DEL MAPA
//   Servicios y establecimientos: siluetas a un color (cuadrícula de 24).
//   Atractivos secundarios: viñetas planas de pocos tonos (cuadrícula de 32).
//   Las iglesias UNESCO y los demás emblemas siguen usando illustrations.js.
//
//   LEMUY.picto.of(lugar)            -> tipo: {key, tier, level, family}
//   LEMUY.picto.svg(lugar, px)       -> SVG del lugar tal como se ve en el mapa
//   LEMUY.picto.cat(idCategoria, px) -> silueta de la categoría (usa currentColor)
//   LEMUY.picto.sprite(clave, px)    -> <canvas> con halo claro, listo para el mapa
// tier:  1 emblema, 2 atractivo secundario, 3 servicio o establecimiento
// level: desde qué acercamiento se ve (0 isla, 1 territorio, 2 local, 3 pueblo)
// =============================================================================
(function () {
  'use strict';
  const L = window.LEMUY = window.LEMUY || {};
  const COLOR = {
    gastronomia: '#b65c38', alojamiento: '#285b70', naturaleza: '#346b46', patrimonio: '#a77b35',
    servicios: '#536571', emergencias: '#b33a3a', comercio: '#856344', transporte: '#246e88'
  };
  const HALO = '#fdf7e8';
  const f = d => `<path fill-rule="evenodd" d="${d}"/>`;
  const s = (d, w) => `<path d="${d}" fill="none" stroke="currentColor" stroke-width="${w || 2}" stroke-linecap="round" stroke-linejoin="round"/>`;

  // ------------------------------------------------- siluetas (24 × 24)
  const P = {
    comida: f('M5.4 2h1.7v6h1.3V2h1.7v6h1.3V2h1.7v7.1a3.4 3.4 0 0 1-2.3 3.2V22H7.7v-9.7a3.4 3.4 0 0 1-2.3-3.2zM15.6 2c2.9.9 4 4.9 3.6 10.7h-1.4V22h-2.2z'),
    cafe: f('M3.5 9H17v1.4h1.2a3.4 3.4 0 0 1 0 6.8h-1.5A5.4 5.4 0 0 1 12 20H8.7a5.2 5.2 0 0 1-5.2-5.2zM17 12.4v2.8h1a1.4 1.4 0 0 0 0-2.8z') + s('M7.6 3v3M12.4 3v3') + f('M3 21h15v1.6H3z'),
    cama: f('M1.8 5h2.5v8.2H21a1.2 1.2 0 0 1 1.2 1.2V20h-2.5v-2.8H4.3V20H1.8zM11 7.6h7.2a4 4 0 0 1 4 4v.4H11z') + '<circle cx="7.6" cy="9.8" r="2.2"/>',
    carpa: f('M12 4.6L22.6 21.4h-6.9L12 14.6l-3.7 6.8H1.4z') + s('M10.4 2.2L12 4.9l1.6-2.7', 1.8),
    cesta: f('M1.8 9.6h20.4v2.6h-1.1L19.2 21H4.8l-1.9-8.8H1.8zM7.4 13.4v5h1.7v-5zm3.75 0v5h1.7v-5zm3.75 0v5h1.7v-5z') + s('M7 9.6L10.4 3M17 9.6L13.6 3'),
    surtidor: f('M3.6 4a1.6 1.6 0 0 1 1.6-1.6h7.6A1.6 1.6 0 0 1 14.4 4v16h1.4v2H2.2v-2h1.4zM6 5v5.2h6V5z') + s('M14.4 12.4h1.8v4.8a1.8 1.8 0 0 0 3.6 0V8.8L16.8 6'),
    cruz: f('M8.8 2.8h6.4v6h6v6.4h-6v6H8.8v-6h-6V8.8h6z'),
    fuego: f('M13.2 1.4c.5 4.5 6.5 7 6.5 13.2a7.7 7.7 0 0 1-15.4 0c0-3.3 1.8-5.4 3.3-7 .2 1.7.8 2.8 1.8 3.4-.1-3.8 1.4-7.4 3.8-9.6zM12.2 13.2c-.9 1.9-2.9 2.8-2.9 4.8a2.8 2.8 0 0 0 5.6 0c0-2.1-2.4-3-2.7-4.8z'),
    escudo: f('M12 1.8l8.8 3.1v6.7c0 5.5-3.7 9.1-8.8 10.8-5.1-1.7-8.8-5.3-8.8-10.8V4.9zM12 6.6l-1.6 3.3-3.6.5 2.6 2.5-.6 3.6L12 14.8l3.2 1.7-.6-3.6 2.6-2.5-3.6-.5z'),
    dinero: s('M12 1.8v20.4M17.4 7C16.4 5.3 14.6 4.5 12 4.5c-3 0-5 1.4-5 3.7 0 5.3 10.4 2.5 10.4 7.9 0 2.4-2.2 3.8-5.4 3.8-2.8 0-4.8-1-5.7-2.9', 2.7),
    civico: f('M12 1.8l10.2 5.4v2H1.8v-2zM4 10.6h2.8v7.2H4zm4.4 0h2.8v7.2H8.4zm4.4 0h2.8v7.2h-2.8zm4.4 0H20v7.2h-2.8zM1.8 19.2h20.4V22H1.8z'),
    libro: f('M11.1 5.6C8.5 4 5.4 3.6 1.8 4v14.8c3.6-.4 6.7.1 9.3 1.7zM12.9 5.6C15.5 4 18.6 3.6 22.2 4v14.8c-3.6-.4-6.7.1-9.3 1.7z'),
    parking: f('M5.6 2.4h8a6.2 6.2 0 0 1 0 12.4H9.4v7H5.6zM9.4 5.8v5.6h3.9a2.8 2.8 0 0 0 0-5.6z'),
    info: '<circle cx="11.8" cy="4.6" r="2.5"/>' + f('M7.8 9.2h6v9.4h2.4v2.8H7.6v-2.8H10V12H7.8z'),
    llave: f('M21.4 6.6a5.8 5.8 0 0 1-7.7 5.5l-6.6 6.7a2.7 2.7 0 1 1-3.8-3.8L10 8.4a5.8 5.8 0 0 1 7.4-7.6l-3.1 3.1.6 3.5 3.5.6z'),
    balon: f('M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 5.4l4.4 3.2-1.7 5.1H9.3l-1.7-5.1z') + `<path d="M12 2.4v5M7.6 10.6L2.8 9M9.3 15.7l-3 4.1M14.7 15.7l3 4.1M16.4 10.6L21.2 9" stroke="${HALO}" stroke-width="1.5" fill="none"/>`,
    telar: f('M12 1.2L22.8 12 12 22.8 1.2 12zm0 5L6.2 12l5.8 5.8 5.8-5.8zm0 3l2.8 2.8-2.8 2.8L9.2 12z'),
    fiesta: s('M1.8 4.4c6 3.6 14.4 3.6 20.4 0', 1.8) + f('M3.4 7.4l5 1.6-1.4 7zM9.7 9.3h4.6L12 17zM15.6 9l5-1.6-3.6 8.6z'),
    transbordador: f('M2 12.6h20L19.2 18.8H4.8zM4.6 7.8h9.6v3.6H4.6zM15.8 3.6h3.6v7.8h-3.6z') + s('M2 21.6c1.7 1 3.3 1 5 0s3.3-1 5 0 3.3 1 5 0 3.3-1 5 0', 1.6)
  };

  // -------------------------------------------------- viñetas (32 × 32)
  const p = (d, c) => `<path d="${d}" fill="${c}"/>`;
  const l = (d, c, w) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w || 1.8}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const WOOD = '#7a5233', DARK = '#3f3024', SEA = '#3f7f94', LEAF = '#3d6a49', LIGHT = '#6f9156', SAND = '#dfc892', WALL = '#f0e3c4';
  const chapel = roof => p('M7 17.5L16 12l9 5.5V28.5H7z', WALL) + p('M5 18.6L16 11.4l11 7.2-1.3 1.9L16 14.2 6.3 20.5z', roof) + p('M12.7 9h6.6v7h-6.6z', '#e2d0a6') + p('M11.5 10L16 3.8 20.5 10z', roof) + l('M16 4.2V.9M14.5 2.2h3', DARK, 1.2) + p('M13.3 28.5v-5.3a2.7 2.7 0 0 1 5.4 0v5.3z', DARK);
  const V = {
    capilla: chapel('#4d6e7c'), parroquia: chapel('#9a4a34'),
    mirador: p('M2 29q14-8 28 0z', LIGHT) + l('M10.5 26.5L12.5 14M21.5 26.5L19.5 14M11.5 21h9', WOOD, 2.2) + p('M6.5 12h19v2.8h-19z', WOOD) + l('M7.5 12V6.5M16 12V6.5M24.5 12V6.5M7 6.5h18', WOOD, 1.9),
    playa: p('M2.5 24.5Q15 15.5 29.5 23q-5 6-14 6-9 0-13-4.5z', SAND) + l('M3 28.2q3.2-2 6.4 0t6.4 0 6.4 0 6.4 0', SEA, 2) + l('M14.5 7l3.2 15.5', DARK, 1.7) + p('M4.6 12.6A10.4 10.4 0 0 1 24 8.4Q14 7.6 4.6 12.6z', '#b65c38'),
    bosque: p('M11.5 2.5L18 12h-3l4.5 7h-3l3 5h-16l3-5h-3L8 12H5z', LEAF) + l('M11.5 24v4.5', WOOD, 2.6) + '<circle cx="23.5" cy="17.5" r="6" fill="' + LIGHT + '"/>' + l('M23.5 22v6.5', WOOD, 2.2),
    laguna: '<ellipse cx="16.5" cy="21.5" rx="13.5" ry="7" fill="' + SEA + '"/>' + l('M12 20.5q2.5-1.6 5 0t5 0M9.5 24.3q2.5-1.6 5 0', '#cfe3e2', 1.4) + l('M6.5 21V8.5M10 19V11.5M3.8 19.5V12.5', LEAF, 1.9) + l('M6.5 7.5v4M10 10.5v3', WOOD, 3),
    muelle: l('M7 16v10M14.5 16v10M22 16v10', WOOD, 2.5) + p('M2.5 12h24v4h-24z', '#94683f') + l('M24.5 12V6.5', WOOD, 2.5) + l('M2.5 28q3.3-2.3 6.7 0t6.7 0 6.7 0 6.7 0', SEA, 2.2),
    punta: p('M2 27V13.5q5-6.5 11.5-4.5 7.5 2.5 9.5 10.5l2.5 7.5z', '#86704f') + p('M2 13.5q5-6.5 11.5-4.5 5.5 1.8 8 6.5-6.5-2.3-11 .5-4.5 2.5-8.5 1z', LIGHT) + l('M2 28.2q3.3-2.3 6.7 0t6.7 0 6.7 0 6.7 0', SEA, 2.2),
    plaza: '<circle cx="11.5" cy="10.5" r="8" fill="' + LEAF + '"/>' + l('M11.5 15v13', WOOD, 2.6) + p('M17 17h12.5v2.4H17zM17 21h12.5v2.6H17z', '#94683f') + l('M19 23.5V28M27.5 23.5V28', WOOD, 2),
    cementerio: p('M4 28.5q12-7 24 0z', LIGHT) + p('M14 5h4v5h5v3.8h-5V26h-4V13.8H9V10h5z', '#7d786c'),
    animita: p('M7.5 17L16 10l8.5 7v11.5h-17z', WALL) + p('M5.3 18.2L16 9l10.7 9.2-1.6 1.7L16 12.3 6.9 19.9z', '#4d6e7c') + l('M16 9V3.5M13.8 5.3h4.4', DARK, 1.6) + p('M12.8 28.5v-5a3.2 3.2 0 0 1 6.4 0v5z', DARK) + l('M16 27.5v-2', '#e0a24a', 2),
    minga: p('M6.5 13h17v9.5h-17z', '#d9a441') + p('M3.8 13.8L8.8 5h12.4l5 8.8z', '#4a5a63') + p('M13 16h4.2v6.5H13z', '#3f7f94') + p('M3.5 22.5h23v2.4h-23z', WOOD) + l('M26 23.7l4.5 2.6', DARK, 1.7) + [7, 15, 23].map(x => `<circle cx="${x}" cy="27" r="2.3" fill="${WOOD}"/>`).join(''),
    pin: p('M16 2.5a9.5 9.5 0 0 1 9.5 9.5c0 6.5-9.5 17-9.5 17S6.5 18.5 6.5 12A9.5 9.5 0 0 1 16 2.5z', '#b65c38') + '<circle cx="16" cy="12" r="3.6" fill="' + HALO + '"/>'
  };

  // -------------------------------------------------- lugar -> tipo
  const k = (key, tier, level, family) => ({ key, tier, level, family });
  const RULES = {
    iglesias: [[/puqueld[oó]n/i, k('parroquia', 2, 1, 'patrimonio')], [/./, k('capilla', 2, 1, 'patrimonio')]],
    ferry_muelles: [[/transbordador/i, k('transbordador', 3, 0, 'transporte')], [/rampa/i, k('transbordador', 3, 1, 'transporte')], [/#\d/, k('muelle', 2, 2, 'transporte')], [/./, k('muelle', 2, 1, 'transporte')]],
    cultura: [[/minga|tiradura/i, k('minga', 2, 1, 'patrimonio')], [/cementerio/i, k('cementerio', 2, 2, 'patrimonio')], [/animita/i, k('animita', 2, 2, 'patrimonio')], [/eventos/i, k('fiesta', 3, 2, 'patrimonio')], [/./, k('telar', 3, 2, 'patrimonio')]],
    parques_miradores: [[/^punta/i, k('punta', 2, 1, 'naturaleza')], [/playa/i, k('playa', 2, 1, 'naturaleza')], [/laguna/i, k('laguna', 2, 1, 'naturaleza')], [/plaza/i, k('plaza', 2, 1, 'naturaleza')], [/mirador|costanera/i, k('mirador', 2, 1, 'naturaleza')], [/./, k('bosque', 2, 1, 'naturaleza')]],
    restaurantes: [[/caf[eé]/i, k('cafe', 3, 2, 'gastronomia')], [/./, k('comida', 3, 2, 'gastronomia')]],
    cabanas: [[/./, k('cama', 3, 2, 'alojamiento')]], campings: [[/./, k('carpa', 3, 2, 'alojamiento')]],
    negocios: [[/./, k('cesta', 3, 2, 'comercio')]], bencineras: [[/./, k('surtidor', 3, 2, 'servicios')]], bancos_atm: [[/./, k('dinero', 3, 2, 'servicios')]],
    salud_emergencias: [[/bombero/i, k('fuego', 3, 2, 'emergencias')], [/carabinero|ret[eé]n/i, k('escudo', 3, 2, 'emergencias')], [/./, k('cruz', 3, 2, 'emergencias')]],
    municipalidad: [[/iglesia|informaci/i, k('info', 3, 3, 'servicios')], [/./, k('civico', 3, 3, 'servicios')]],
    educacion: [[/./, k('libro', 3, 3, 'servicios')]], talleres: [[/./, k('llave', 3, 3, 'servicios')]], deporte: [[/./, k('balon', 3, 3, 'servicios')]]
  };
  const OTHER = k('telar', 3, 3, 'servicios'), PIN = k('pin', 2, 0, 'patrimonio');
  const known = new Map();
  function of(poi) {
    if (poi.isCustom || poi.custom) return PIN;
    let t = known.get(poi.id);
    if (!t) {
      const cfg = L.mapLevels || { emblems: [], highlights: [] };
      t = cfg.emblems.includes(poi.id) || L.isUnesco(poi) ? { key: L.illus.keyOf(poi), tier: 1, level: 0, family: 'patrimonio', art: true }
        : Object.assign({}, ((RULES[poi.cat] || []).find(r => r[0].test(poi.name)) || [0, OTHER])[1]);
      if (cfg.highlights.includes(poi.id)) { t.level = 0; t.highlight = true; }
      t.color = COLOR[t.family]; known.set(poi.id, t);
    }
    return t;
  }
  const MAIN = { restaurantes: 'comida', iglesias: 'capilla', parques_miradores: 'bosque', cultura: 'telar', ferry_muelles: 'transbordador', salud_emergencias: 'cruz' };
  const keyCat = id => MAIN[id] || ((RULES[id] || [])[0] || [0, OTHER])[1].key;
  const colorCat = id => COLOR[((RULES[id] || [])[0] || [0, OTHER])[1].family];
  const draw = (key, color, px) => `<svg xmlns="http://www.w3.org/2000/svg" class="pic" width="${px}" height="${px}" viewBox="${P[key] ? '0 0 24 24' : '0 0 32 32'}" color="${color || 'currentColor'}" fill="currentColor" aria-hidden="true">${P[key] || V[key]}</svg>`;
  // En listados: emblemas con su ilustración, el resto con el mismo símbolo que en el mapa
  function svg(poi, px) {
    const t = of(poi);
    if (t.art) return L.illus.svg(t.key, px);
    const inner = Math.round(px * (t.tier === 3 || poi.isCustom ? .56 : .74));
    return `<span class="pic-w" style="width:${px}px;height:${px}px">${draw(t.key, t.color || COLOR.gastronomia, inner)}</span>`;
  }
  const CAT = { capilla: f('M12 1l1 1.5h1.4v1.4H13V5.6l3.2 3.6V12L22 15.5V22h-7.8v-3.6a2.2 2.2 0 0 0-4.4 0V22H2v-6.5L7.8 12V9.2L11 5.6V3.9H9.6V2.5H11z'), bosque: f('M8.5 2L14 10h-2.4l4 6h-5.8v5.8H7.2V16H1.4l4-6H3zM17.5 8.5a5 5 0 0 1 1.1 9.9v3.4h-2.2v-3.6l1-2.2-3-5.3a5 5 0 0 1 3.1-2.2z') };
  const cat = (id, px) => { const key = keyCat(id); return `<svg class="pic" width="${px}" height="${px}" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${CAT[key] || P[key] || CAT.bosque}</svg>`; };

  // -------------------------------------------------- mapas de bits con halo
  const cache = new Map();
  function sprite(key, color, px) { // px: tamaño físico (con densidad de pantalla)
    const size = Math.max(12, Math.round(px / 3) * 3), id = key + color + size, hit = cache.get(id);
    if (hit !== undefined) return hit;
    cache.set(id, null);
    const img = new Image();
    img.onload = () => {
      const edge = Math.max(1.4, size * (P[key] ? .1 : .055)), pad = Math.ceil(edge) + 1, a = document.createElement('canvas'), c = document.createElement('canvas');
      a.width = a.height = c.width = c.height = size + pad * 2;
      const x = a.getContext('2d'), g = c.getContext('2d');
      x.drawImage(img, pad, pad, size, size); x.globalCompositeOperation = 'source-in'; x.fillStyle = HALO; x.fillRect(0, 0, a.width, a.height);
      // Tres pasadas: borde parejo y sin huecos dentro de la figura
      [1, .66, .33].forEach(r => { for (let i = 0; i < 20; i++) g.drawImage(a, Math.cos(i * Math.PI / 10) * edge * r, Math.sin(i * Math.PI / 10) * edge * r); });
      g.drawImage(img, pad, pad, size, size);
      c.k = c.width / size; cache.set(id, c); if (L.markers) L.markers.wake();
    };
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(draw(key, color, size));
    return null;
  }
  L.picto = { of, svg, cat, colorCat, draw, sprite, COLOR, HALO, keys: Object.keys(P).concat(Object.keys(V)) };
})();
