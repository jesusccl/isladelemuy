// =============================================================================
// ILUSTRACIONES DEL MAPA (SVG semiisométrico, dibujado por código)
// Un solo motor de proyección y de luz para que todas compartan perspectiva,
// materiales y sombra. Se usan en el mapa, las fichas, las rutas y el pasaporte.
//
//   LEMUY.illus.keyOf(lugar)      -> clave de la ilustración que le corresponde
//   LEMUY.illus.svg(clave, px)    -> texto SVG
//   LEMUY.illus.sprite(clave, px) -> <canvas> listo para el mapa (o null si aún carga)
//   LEMUY.illus.stamp(clave, px, tinta, papel) -> versión a una tinta para los sellos
//
// Iglesias UNESCO: siguen la arquitectura documentada de cada una.
//   Ichuac      pórtico blanco, arcos rebajados y ojivales, frontón de tejuelas con
//               un reloj pintado a las tres; torre de un cuerpo cuadrado y otro octogonal.
//   Aldachildo  arcos ojivales angostos entre arcos de medio punto; torre de dos
//               cuerpos octogonales sobre base cuadrada; muros claros y techo gris.
//   Detif       cinco arcos abiertos, tejuela de alerce; torre baja de base cuadrada
//               y cuerpo octogonal.
//   Fuentes: Universidad de Chile, Manual para guías (Los Lagos), Interpatagonia
//   y la foto aérea propia de Aldachildo.
// =============================================================================
(function () {
  'use strict';
  const L = window.LEMUY = window.LEMUY || {};

  const C = {
    alerce: '#9c7650', tejuela: '#857767', gris: '#8d8a83', cal: '#efe8d6', crema: '#e8d9b4', ocre: '#cf9a45', rojo: '#a9472f',
    verde: '#5b7d5c', bosque: '#3f5d45', azul: '#4f7c8c', noche: '#2d4450', hueco: '#33291f', agua: '#7fb3b5', piedra: '#a39d8e', pasto: '#8fa164', arena: '#dccba0'
  };
  const INK = '#2a241c';

  // ---------------------------------------------------------------- motor
  const f1 = n => Math.round(n * 10) / 10;
  function mix(hex, k) { // k>0 aclara, k<0 oscurece
    const n = parseInt(hex.slice(1), 16), to = k > 0 ? [255, 246, 224] : [22, 26, 34], a = Math.abs(k);
    return '#' + [n >> 16, n >> 8 & 255, n & 255].map((v, i) => Math.round(v + (to[i] - v) * a).toString(16).padStart(2, '0')).join('');
  }
  function pen() {
    const out = [];
    const bb = [Infinity, Infinity, -Infinity, -Infinity]; // límites reales del dibujo
    const see = (x, y) => { bb[0] = Math.min(bb[0], x); bb[1] = Math.min(bb[1], y); bb[2] = Math.max(bb[2], x); bb[3] = Math.max(bb[3], y); };
    const P = (x, y, z) => { const a = 50 + (x - y) * .866, b = 84 + (x + y) * .5 - (z || 0); see(a, b); return [a, b]; };
    const path = pts => 'M' + pts.map(p => f1(p[0]) + ' ' + f1(p[1])).join('L') + 'Z';
    const g = {
      out, P, bb,
      raw(s) { out.push(s); return g; },
      face(pts, fill, line) { out.push(`<path d="${path(pts.map(p => P(...p)))}" fill="${fill}"${line === 0 ? '' : ` stroke="${INK}" stroke-opacity=".5" stroke-width=".7" stroke-linejoin="round"`}/>`); return g; },
      line(pts, col, w, o) { out.push(`<path d="M${pts.map(p => P(...p).map(f1).join(' ')).join('L')}" fill="none" stroke="${col || INK}" stroke-width="${w || .5}" stroke-opacity="${o || .35}" stroke-linecap="round"/>`); return g; },
      // Sombra en el suelo: cae hacia la derecha y adelante
      shadow(rx, ry, dx, dy) { rx *= .86; see(50 + (dx || 5) - rx, 84); see(50 + (dx || 5) + rx, 84 + (dy || 3) + ry); out.push(`<ellipse cx="${50 + (dx || 5)}" cy="${84 + (dy || 3)}" rx="${rx}" ry="${ry}" fill="#14201c" opacity=".2"/><ellipse cx="${50 + (dx || 5) * .7}" cy="${84 + (dy || 3) * .7}" rx="${rx * .8}" ry="${ry * .78}" fill="#14201c" opacity=".2"/>`); return g; },
      box(x0, y0, z0, x1, y1, z1, col, top) {
        g.face([[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], mix(col, .12));
        g.face([[x1, y1, z0], [x1, y0, z0], [x1, y0, z1], [x1, y1, z1]], mix(col, -.24));
        return g.face([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], top || mix(col, .34));
      },
      // Techo a dos aguas con la cumbrera hacia el fondo (frontón a la izquierda del dibujo)
      gable(x0, y0, x1, y1, z, h, roof, front, o) {
        const m = (x0 + x1) / 2, e = o == null ? 1.6 : o;
        g.face([[x0 - e, y1 + e, z - e * .6], [m, y1 + e, z + h], [m, y0, z + h], [x0 - e, y0, z - e * .6]], mix(roof, .22));
        g.face([[x0, y1, z], [x1, y1, z], [m, y1, z + h]], mix(front, .12));
        g.face([[x1 + e, y1 + e, z - e * .6], [x1 + e, y0, z - e * .6], [m, y0, z + h], [m, y1 + e, z + h]], mix(roof, -.12));
        for (let i = 1; i < 5; i++) { const t = i / 5; g.line([[x1 + e + (m - x1 - e) * t, y1 + e, z + h * t - e * .6 * (1 - t)], [x1 + e + (m - x1 - e) * t, y0, z + h * t - e * .6 * (1 - t)]], INK, .45, .28); }
        return g;
      },
      // Techo a dos aguas con la cumbrera de izquierda a derecha
      gableX(x0, y0, x1, y1, z, h, roof, side, o) {
        const m = (y0 + y1) / 2, e = o == null ? 1.6 : o;
        g.face([[x0, y0 - e, z], [x1 + e, y0 - e, z], [x1 + e, m, z + h], [x0, m, z + h]], mix(roof, .1));
        g.face([[x1, y0, z], [x1, y1, z], [x1, m, z + h]], mix(side, -.24));
        g.face([[x0 - e, y1 + e, z - e * .6], [x1 + e, y1 + e, z - e * .6], [x1 + e, m, z + h], [x0 - e, m, z + h]], mix(roof, .16));
        for (let i = 1; i < 4; i++) { const t = i / 4; g.line([[x0 - e, y1 + e + (m - y1 - e) * t, z + h * t - e * .6 * (1 - t)], [x1 + e, y1 + e + (m - y1 - e) * t, z + h * t - e * .6 * (1 - t)]], INK, .45, .26); }
        return g;
      },
      // Prisma o aguja octogonal
      octo(cx, cy, r, z0, z1, col, r2) {
        const v = i => { const a = (i + .5) * Math.PI / 4; return [Math.cos(a), Math.sin(a)]; }, top = r2 == null ? r : r2;
        for (const i of [6, 2, 7, 1, 0]) { // caras visibles (normales hacia +x / +y), de atrás hacia adelante
          const a = v(i), b = v(i + 1), n = (i + 1) * Math.PI / 4, lit = Math.cos(n - Math.PI * .62);
          if (Math.cos(n - Math.PI / 4) < -.05) continue;
          g.face([[cx + a[0] * r, cy + a[1] * r, z0], [cx + b[0] * r, cy + b[1] * r, z0], [cx + b[0] * top, cy + b[1] * top, z1], [cx + a[0] * top, cy + a[1] * top, z1]], mix(col, lit > 0 ? lit * .26 : lit * .34));
        }
        if (top > .3 && r2 == null) g.face([...Array(8)].map((_, i) => [cx + v(i)[0] * r, cy + v(i)[1] * r, z1]), mix(col, .3));
        return g;
      },
      // Tablas o tejuelas sobre el frente (y1) y el costado (x1)
      boards(x0, y0, x1, y1, z0, z1, step, o) {
        for (let z = z0 + step; z < z1 - .4; z += step) g.line([[x0, y1, z], [x1, y1, z], [x1, y0, z]], INK, .4, o || .2);
        return g;
      },
      arch(u0, u1, y, zs, zt, kind, fill) {
        const pts = [[u0, y, 0], [u0, y, zs]], m = (u0 + u1) / 2, w = (u1 - u0) / 2;
        for (let i = 1; i < 12; i++) { const t = -1 + i / 6; pts.push([m + t * w, y, zs + (zt - zs) * (kind === 'ojival' ? Math.pow(1 - Math.abs(t), .62) : Math.sqrt(1 - t * t))]); }
        pts.push([u1, y, zs], [u1, y, 0]);
        return g.face(pts, fill || C.hueco);
      },
      win(u0, u1, z0, z1, y, col) { return g.face([[u0, y, z0], [u1, y, z0], [u1, y, z1], [u0, y, z1]], col || C.noche); },
      winR(v0, v1, z0, z1, x, col) { return g.face([[x, v0, z0], [x, v1, z0], [x, v1, z1], [x, v0, z1]], col || C.noche); },
      cross(x, y, z, h, col) { return g.line([[x, y, z], [x, y, z + h]], col || INK, 1, .95).line([[x - h * .28, y, z + h * .66], [x + h * .28, y, z + h * .66]], col || INK, 1, .95); },
      tree(x, y, h, kind) {
        const [a, b] = P(x, y, 0), c = kind === 'alerce' ? '#486a4d' : '#5f7f4b';
        see(a - h * .4, b - h * 1.02); see(a + h * .4, b + h * .1);
        out.push(`<ellipse cx="${f1(a + h * .16)}" cy="${f1(b + .6)}" rx="${f1(h * .32)}" ry="${f1(h * .12)}" fill="#14201c" opacity=".26"/><path d="M${f1(a)} ${f1(b)}v${f1(-h * .4)}" stroke="#5d4631" stroke-width="${f1(h * .09)}"/>`);
        if (kind === 'alerce') out.push(`<path d="M${f1(a)} ${f1(b - h)}L${f1(a + h * .3)} ${f1(b - h * .22)}Q${f1(a)} ${f1(b - h * .1)} ${f1(a - h * .3)} ${f1(b - h * .22)}Z" fill="${c}" stroke="${INK}" stroke-opacity=".4" stroke-width=".6"/><path d="M${f1(a)} ${f1(b - h)}L${f1(a + h * .3)} ${f1(b - h * .22)}Q${f1(a + h * .14)} ${f1(b - h * .14)} ${f1(a + h * .02)} ${f1(b - h * .15)}Z" fill="#1c2f28" opacity=".34"/>`);
        else out.push(`<path d="M${f1(a - h * .34)} ${f1(b - h * .42)}q${f1(-h * .06)} ${f1(-h * .28)} ${f1(h * .2)} ${f1(-h * .34)}q${f1(h * .16)} ${f1(-h * .24)} ${f1(h * .34)} ${f1(-h * .02)}q${f1(h * .24)} ${f1(h * .1)} ${f1(h * .15)} ${f1(h * .36)}q${f1(-h * .34)} ${f1(h * .2)} ${f1(-h * .69)} 0z" fill="${c}" stroke="${INK}" stroke-opacity=".4" stroke-width=".6"/><path d="M${f1(a + h * .2)} ${f1(b - h * .78)}q${f1(h * .24)} ${f1(h * .1)} ${f1(h * .15)} ${f1(h * .36)}q${f1(-h * .2)} ${f1(h * .12)} ${f1(-h * .4)} ${f1(h * .09)}q${f1(h * .3)} ${f1(-h * .1)} ${f1(h * .25)} ${f1(-h * .45)}z" fill="#1c2f28" opacity=".3"/>`);
        return g;
      },
      water(rx, ry, cy, col) {
        see(50 - rx, cy - ry); see(50 + rx, cy + ry);
        out.push(`<ellipse cx="50" cy="${cy}" rx="${rx}" ry="${ry}" fill="${col || C.agua}" stroke="#fff8e6" stroke-opacity=".7" stroke-width=".9"/>`);
        [[-.45, -.2], [.1, .3], [-.2, .55], [.38, -.1]].forEach(([a, b]) => out.push(`<path d="M${f1(50 + rx * a)} ${f1(cy + ry * b)}q3 -2 6 0t6 0" fill="none" stroke="#fff8e6" stroke-opacity=".75" stroke-width=".9" stroke-linecap="round"/>`));
        return g;
      },
      smoke(x, y, z) { const [a, b] = P(x, y, z); see(a, b - 31); out.push(`<path d="M${f1(a)} ${f1(b)}c-4 -4 3 -6 0 -10s3 -6 1 -10" fill="none" stroke="#f6efdf" stroke-width="2.4" stroke-opacity=".85" stroke-linecap="round"/>`); return g; },
      island(col) { see(8, 64); see(92, 98); out.push(`<path d="M8 82Q20 66 50 66T92 82Q82 97 50 98T8 82Z" fill="${mix(col || C.pasto, -.35)}"/><path d="M8 80Q20 64 50 64T92 80Q82 94 50 95T8 80Z" fill="${col || C.pasto}" stroke="${INK}" stroke-opacity=".3" stroke-width=".6"/>`); return g; }
    };
    return g;
  }

  // ------------------------------------------------------------- iglesias
  function church(o) {
    const g = pen(), w = o.w, len = o.len, x0 = -w / 2, x1 = w / 2, y1 = len / 2, y0 = -len / 2, wall = o.wall, h = o.h;
    g.shadow(40, 15, 9, 1);
    g.box(x0, y0, 0, x1, y1, h, wall).boards(x0, y0, x1, y1, 0, h, 2.4, .16);
    for (let i = 0; i < 4; i++) { const v = y0 + len * (.16 + i * .21); g.winR(v, v + 2.6, h * .34, h * .82, x1, C.noche); }
    g.gable(x0, y0, x1, y1, h, o.roofH, o.roof, o.pediment);
    // Pórtico: frente claro con los arcos de cada iglesia
    g.face([[x0, y1, 0], [x1, y1, 0], [x1, y1, h], [x0, y1, h]], o.portico);
    const tot = o.arches.reduce((s, a) => s + a[1], 0), gap = .9, unit = (w - gap * (o.arches.length + 1)) / tot;
    let u = x0 + gap;
    o.arches.forEach(([kind, k]) => { g.arch(u, u + unit * k, y1, h * (kind === 'ojival' ? .46 : .52), h * (kind === 'ojival' ? .9 : kind === 'rebajado' ? .74 : .84), kind); u += unit * k + gap; });
    if (o.stars) for (let i = 0; i < 4; i++) { const [a, b] = g.P(x0 + w * (i + 1) / 5, y1, h * .93); g.raw(`<circle cx="${f1(a)}" cy="${f1(b)}" r=".7" fill="${C.ocre}"/>`); }
    for (let i = 1; i < 4; i++) { const t = i / 4; g.line([[x0 + w / 2 * t, y1, h + o.roofH * t], [x1 - w / 2 * t, y1, h + o.roofH * t]], INK, .4, .25); }
    if (o.trim) g.line([[x0 - 1.6, y1 + 1.6, h - 1], [0, y1 + 1.6, h + o.roofH], [x1 + 1.6, y1 + 1.6, h - 1]], o.trim, 1.2, .9).line([[0, y1 + 1.6, h + o.roofH], [0, y0, h + o.roofH]], o.trim, 1, .8);
    // Torre sobre el pórtico
    const cy = y1 - o.tw, t = o.tw;
    let z = h + o.roofH * .34;
    g.box(-t, cy - t, z, t, cy + t, z + o.base, o.tower).boards(-t, cy - t, t, cy + t, z, z + o.base, 2, .16);
    if (o.clock) {
      const [a, b] = g.P(0, cy + t, z + o.base * .5);
      g.raw(`<g transform="matrix(.866 .5 0 1 ${f1(a)} ${f1(b)})"><circle r="3.1" fill="#fbf4e2" stroke="${INK}" stroke-width=".8"/><path d="M0 -2.2V0H1.7" fill="none" stroke="${INK}" stroke-width=".8" stroke-linecap="round"/></g>`);
    }
    z += o.base;
    o.tiers.forEach(([r, hh], i) => {
      g.octo(0, cy, r + .9, z, z + .9, o.tower); z += .9;
      g.octo(0, cy, r, z, z + hh, o.tower);
      if (hh > 6) { const [a, b] = g.P(r * .38, cy + r * .92, z + hh * .32); g.raw(`<path d="M${f1(a - 1.1)} ${f1(b)}v${f1(-hh * .4)}q1.1 -1.6 2.2 0v${f1(hh * .4 + .7)}z" fill="${C.hueco}" opacity=".85"/>`); }
      z += hh;
    });
    const last = o.tiers[o.tiers.length - 1][0];
    g.octo(0, cy, last + .7, z, z + o.spire, o.spireCol, .2);
    return g.cross(0, cy, z + o.spire - .6, 6);
  }

  const A = {
    ichuac: () => church({ w: 27, len: 36, h: 13, roofH: 11, wall: C.alerce, roof: '#75695c', pediment: C.tejuela, portico: '#f4eedf', tower: '#a9845c', spireCol: '#6d6256',
      arches: [['rebajado', 1.5], ['ojival', 1], ['rebajado', 1.7], ['ojival', 1], ['rebajado', 1.5]], stars: true, clock: true, tw: 5.4, base: 11, tiers: [[4.6, 9]], spire: 11 }),
    aldachildo: () => church({ w: 24, len: 42, h: 12, roofH: 11, wall: '#ddd6c8', roof: '#8a847b', pediment: '#d6cfc0', portico: '#f1ebdd', tower: '#d5cec0', spireCol: '#a9907c', trim: C.rojo,
      arches: [['ojival', .7], ['medio', 1.6], ['ojival', .7], ['medio', 1.6], ['ojival', .7]], tw: 5, base: 6.5, tiers: [[4.4, 10.5], [3.4, 9]], spire: 10 }),
    detif: () => church({ w: 25, len: 30, h: 11, roofH: 10, wall: '#8f8576', roof: '#6b6860', pediment: '#8f8576', portico: '#e6dcc3', tower: '#978c7b', spireCol: '#56646a',
      arches: [['medio', 1], ['medio', 1], ['medio', 1.2], ['medio', 1], ['medio', 1]], tw: 5.4, base: 8, tiers: [[4.4, 6.5]], spire: 7.5 }),
    puqueldon: () => church({ w: 24, len: 34, h: 13, roofH: 9, wall: '#e9dfc4', roof: '#8f4a35', pediment: '#e9dfc4', portico: '#efe6cf', tower: '#e6dbbd', spireCol: '#8f4a35',
      arches: [['medio', 1], ['medio', 1.4], ['medio', 1]], tw: 5, base: 10, tiers: [[4, 6]], spire: 10 }),
    capilla: () => {
      const g = pen().shadow(28, 11, 7, 1);
      g.box(-9, -13, 0, 9, 13, 11, C.crema).boards(-9, -13, 9, 13, 0, 11, 2.4, .16);
      [-9, -2, 5].forEach(v => g.winR(v, v + 2.6, 4, 9, 9));
      g.gable(-9, -13, 9, 13, 11, 10, C.azul, C.crema).arch(-3, 3, 13, 5, 8.4, 'ojival');
      g.box(-3.6, 5.4, 16, 3.6, 12.6, 26, C.crema);
      return g.octo(0, 9, 5.4, 26, 37, C.azul, .2).cross(0, 9, 36, 6);
    },
    // ------------------------------------------------- mar y embarcaderos
    rampa: () => {
      const g = pen().water(43, 17, 82);
      g.face([[-24, 34, 0], [-12, 34, 0], [-12, 14, 3], [-24, 14, 3]], C.piedra);
      g.face([[-17, -15, 1], [17, -15, 1], [17, 9, 1], [-17, 9, 1]], '#14303a', 0);
      g.box(-20, -12, 2, 20, 8, 8, '#b03a2b', '#d9d3c4').box(-20, -12, 8, 20, -9.5, 11, '#efe8d6').box(-20, 5.5, 8, 20, 8, 11, '#efe8d6');
      g.box(-13, -6, 8, -4, 0, 12.5, C.ocre).box(1, -6, 8, 11, 0, 13, C.azul);
      g.box(12, -11, 11, 19, -1, 23, '#f2ecdd').winR(-10, -2, 17, 21, 19).win(13, 18, 17, 21, -1);
      return g.line([[15, -6, 23], [15, -6, 31]], INK, 1, .9);
    },
    muelle: () => {
      const g = pen().water(41, 16, 82);
      for (const y of [22, 12, 2, -8]) g.line([[-5, y, -2], [-5, y, 8]], '#4d3a29', 2, 1).line([[6, y, -2], [6, y, 8]], '#4d3a29', 2, 1);
      g.box(-6, -22, 7, 7, 25, 9, C.alerce);
      for (let y = -18; y < 24; y += 4) g.line([[-6, y, 9], [7, y, 9]], INK, .5, .4);
      const [a, b] = g.P(22, 2, 0);
      return g.raw(`<path d="M${f1(a - 12)} ${f1(b - 5)}l24 9q-1 7 -7 7q-12 -2 -17 -16z" fill="${C.ocre}" stroke="${INK}" stroke-opacity=".6" stroke-width=".8"/><path d="M${f1(a - 12)} ${f1(b - 5)}l24 9l-5 1.4q-11 -2 -19 -10.4z" fill="#6d4c2c"/>`);
    },
    brujos: () => {
      const g = pen().island('#8d9c5f');
      g.box(-4, -6, 3, 4, 28, 5, C.alerce);
      for (let y = -4; y < 27; y += 4) g.line([[-4, y, 5], [4, y, 5]], INK, .5, .4);
      g.box(-8, -8, 0, -5, -5, 27, '#6d5138').box(5, -8, 0, 8, -5, 27, '#6d5138').box(-11, -8.5, 27, 11, -4.5, 30, '#7d5d3f');
      const [a, b] = g.P(0, -6, 38);
      return g.raw(`<path d="M${f1(a - 13)} ${f1(b + 3)}q6 -7 13 -1q7 -6 13 1q-6 -1 -9 3l-4 5l-4 -5q-3 -4 -9 -3z" fill="#2f3f46" stroke="${INK}" stroke-width=".6"/>`).tree(-26, 0, 20, 'alerce').tree(20, -14, 22, 'coihue');
    },
    // -------------------------------------------------- paisaje y miradores
    punta: () => pen().water(44, 16, 84)
      .raw(`<path d="M14 80Q18 56 34 48Q52 38 66 46Q80 54 84 72Q72 84 50 84Q26 88 14 80Z" fill="#7a6a52" stroke="${INK}" stroke-opacity=".5" stroke-width=".7"/><path d="M58 80Q66 62 82 62L84 72Q72 84 58 83Z" fill="#241f1a" opacity=".3"/><path d="M26 82q2 -14 8 -20M42 84q0 -14 5 -22M56 83q2 -12 6 -18" fill="none" stroke="${INK}" stroke-opacity=".35" stroke-width=".9"/><path d="M18 64Q24 50 36 45Q54 36 68 44Q82 52 83 64Q66 58 50 64Q32 70 18 64Z" fill="#8fa35e" stroke="${INK}" stroke-opacity=".45" stroke-width=".7"/><path d="M10 84q8 -5 14 0t14 1t14 0t14 0t14 -3t10 -6" fill="none" stroke="#fff8e6" stroke-width="2" stroke-linecap="round" stroke-opacity=".9"/>`)
      .tree(-14, -26, 17, 'coihue').tree(-2, -40, 19, 'alerce').tree(9, -30, 13, 'coihue'),
    playa: () => pen().water(44, 16, 82)
      .raw(`<path d="M10 74Q30 56 56 58Q84 60 90 74Q70 66 48 76Q28 86 10 74Z" fill="${C.arena}" stroke="${INK}" stroke-opacity=".35" stroke-width=".6"/><path d="M16 68Q34 52 58 53Q80 55 88 67Q66 59 46 67Q28 74 16 68Z" fill="#8fa35e" stroke="${INK}" stroke-opacity=".35" stroke-width=".6"/><path d="M13 80Q30 90 50 80T90 78" fill="none" stroke="#fff8e6" stroke-width="2.2" stroke-linecap="round"/>`)
      .tree(-6, -34, 19, 'coihue').tree(10, -40, 14, 'coihue').tree(-22, -28, 15, 'alerce'),
    mirador: () => {
      const g = pen().island();
      g.tree(-28, -8, 24, 'coihue');
      for (const [x, y] of [[-12, 12], [12, 12], [12, -10], [-12, -10]]) g.line([[x, y, 0], [x, y, 14]], '#4d3a29', 2.4, 1);
      g.box(-14, -13, 13, 14, 14, 16, C.alerce);
      for (let x = -10; x < 14; x += 4) g.line([[x, -13, 16], [x, 14, 16]], INK, .5, .35);
      for (const [a, b] of [[[-14, 14], [14, 14]], [[14, 14], [14, -13]]]) {
        for (let i = 0; i <= 4; i++) { const x = a[0] + (b[0] - a[0]) * i / 4, y = a[1] + (b[1] - a[1]) * i / 4; g.line([[x, y, 16], [x, y, 25]], '#5d432b', 1.4, 1); }
        g.line([[...a, 25], [...b, 25]], '#7b5a3a', 2, 1).line([[...a, 20.5], [...b, 20.5]], '#7b5a3a', 1.1, 1);
      }
      return g;
    },
    bosque: () => pen().island('#7f955a').tree(-14, -22, 38, 'alerce').tree(12, -20, 32, 'coihue').tree(-26, 8, 26, 'coihue').tree(4, 6, 40, 'alerce').tree(24, 0, 24, 'coihue').tree(6, 26, 20, 'alerce'),
    laguna: () => pen().island('#8a9d60').raw(`<path d="M22 80Q26 70 44 71T76 76Q80 86 58 89T22 80Z" fill="${C.agua}" stroke="#fff8e6" stroke-width="1"/><path d="M36 78q4 -2 8 0M52 83q4 -2 8 0" stroke="#fff8e6" stroke-width="1" fill="none" stroke-linecap="round"/>`).tree(-22, -24, 26, 'alerce').tree(2, -34, 30, 'coihue').tree(20, -22, 22, 'alerce'),
    plaza: () => {
      const g = pen().island('#95a867');
      g.face([[-20, -3, 0], [20, -3, 0], [20, 3, 0], [-20, 3, 0]], '#d9c9a3', 0).face([[-3, -20, 0], [3, -20, 0], [3, 20, 0], [-3, 20, 0]], '#d9c9a3', 0);
      g.tree(-20, -14, 24, 'coihue').tree(12, -16, 24, 'coihue').octo(0, 0, 8, 0, 3, C.piedra);
      for (let i = 0; i < 8; i++) { const a = (i + .5) * Math.PI / 4; g.line([[Math.cos(a) * 7, Math.sin(a) * 7, 3], [Math.cos(a) * 7, Math.sin(a) * 7, 15]], '#efe8d6', 1.3, 1); }
      return g.octo(0, 0, 10, 15, 25, C.rojo, .3).tree(-18, 20, 17, 'coihue');
    },
    // ----------------------------------------------------- casas y servicios
    cabana: () => {
      const g = pen().shadow(30, 11, 7, 1);
      g.box(-13, -9, 0, 13, 9, 13, C.ocre).boards(-13, -9, 13, 9, 0, 13, 2.1, .24).win(-9, -4, 5, 10, 9).face([[1, 9, 0], [6, 9, 0], [6, 9, 9.5], [1, 9, 9.5]], '#6d3a26').winR(-4, 3, 5, 10, 13);
      g.gableX(-13, -9, 13, 9, 13, 11, '#64594d', C.ocre);
      return g.box(5, -4, 19, 8.5, -.5, 30, '#8a5a44').smoke(7, -2, 31);
    },
    carpa: () => {
      const g = pen().island();
      g.tree(-20, -18, 30, 'coihue').tree(8, -28, 26, 'alerce');
      g.face([[-12, 10, 0], [0, 10, 21], [0, -14, 21], [-12, -14, 0]], mix(C.ocre, .2)).face([[12, 10, 0], [12, -14, 0], [0, -14, 21], [0, 10, 21]], mix(C.rojo, -.05));
      return g.face([[-12, 10, 0], [12, 10, 0], [0, 10, 21]], mix(C.ocre, .1)).face([[-4, 10, 0], [4, 10, 0], [0, 10, 16]], C.hueco);
    },
    fogon: () => { // fogón chilote: planta circular, techo de paja o tejuela con salida de humo
      const g = pen().shadow(30, 12, 6, 1);
      g.octo(0, 0, 16, 0, 9, C.alerce);
      g.face([[-3, 15, 0], [4, 15, 0], [4, 15, 8], [-3, 15, 8]], C.hueco).winR(-4, 2, 3, 7, 15.2, '#e0a24a');
      return g.octo(0, 0, 20, 9, 27, '#8a7455', 4).octo(0, 0, 4, 28, 30, '#5d4a35').smoke(0, 0, 32);
    },
    foodtruck: () => {
      const g = pen().shadow(30, 10, 6, 1);
      g.box(-17, -7, 4, 15, 8, 22, C.crema).face([[-17, 8, 4], [15, 8, 4], [15, 8, 9], [-17, 8, 9]], C.azul);
      g.win(-12, 7, 11, 18, 8, '#4b3423').face([[-13, 8, 18.5], [8, 8, 18.5], [8, 15, 16], [-13, 15, 16]], C.rojo);
      for (let x = -9; x < 8; x += 6) g.face([[x, 8, 18.5], [x + 3, 8, 18.5], [x + 3, 15, 16], [x, 15, 16]], C.cal, 0);
      [[-10, 8], [9, 8]].forEach(([x, y]) => { const [a, b] = g.P(x, y, 3.4); g.raw(`<ellipse cx="${f1(a)}" cy="${f1(b)}" rx="3.4" ry="4" fill="#2c2a28" stroke="#d8d0bf" stroke-width="1"/>`); });
      return g;
    },
    flotante: () => {
      const g = pen().water(43, 17, 82);
      g.box(-20, -13, 0, 20, 13, 3, C.alerce).box(-13, -9, 3, 13, 7, 15, C.rojo).boards(-13, -9, 13, 7, 3, 15, 2.2, .25).win(-10, -4, 7, 12, 7, '#f0c877').win(-1, 5, 7, 12, 7, '#f0c877').winR(-5, 2, 7, 12, 13, '#e0a24a');
      return g.gableX(-13, -9, 13, 7, 15, 9, '#64594d', C.rojo).smoke(6, -4, 26);
    },
    municipal: () => {
      const g = pen().shadow(34, 12, 7, 1);
      g.box(-19, -9, 0, 19, 9, 16, C.cal).boards(-19, -9, 19, 9, 0, 16, 2.6, .12);
      [-16, -9, 5, 12].forEach(x => g.win(x, x + 4, 5, 12, 9, C.azul)); g.arch(-3, 3, 9, 7, 11, 'medio', '#6d3a26').winR(-4, 3, 5, 12, 19);
      g.gableX(-19, -9, 19, 9, 16, 9, C.azul, C.cal).line([[0, 0, 24], [0, 0, 44]], INK, 1.1, .9);
      const [a, b] = g.P(0, 0, 44);
      return g.raw(`<path d="M${f1(a)} ${f1(b)}l11 3v3.6l-11 -3z" fill="#f7f1e3"/><path d="M${f1(a)} ${f1(b)}l4 1.1v3.6l-4 -1.1z" fill="#2f5f86"/><path d="M${f1(a)} ${f1(b + 3.6)}l11 3v3.6l-11 -3z" fill="${C.rojo}"/>`);
    },
    posta: () => house(C.cal, '#4f7c6c', g => cruz(g, '#b23a2e')),
    reten: () => house('#e8e2cf', '#3f6b4c', g => { g.face([[-14, 9, 0], [14, 9, 0], [14, 9, 4], [-14, 9, 4]], '#3f6b4c'); const [a, b] = g.P(-8, 9, 11); g.raw(`<path d="M${f1(a - 3)} ${f1(b - 4)}l6 3.4v4q-2 3 -3 2.6q-3 -2 -3 -6z" fill="#3f6b4c" stroke="#e0b152" stroke-width=".9"/>`); }),
    bomberos: () => {
      const g = pen().shadow(32, 12, 7, 1);
      g.box(-14, -9, 0, 14, 9, 14, C.rojo).face([[-11, 9, 0], [0, 9, 0], [0, 9, 10.5], [-11, 9, 10.5]], C.cal);
      [2.6, 5.2, 7.8].forEach(z => g.line([[-11, 9, z], [0, 9, z]], INK, .6, .4)); g.win(4, 10, 4, 10, 9).winR(-3, 4, 4, 10, 14);
      return g.gableX(-14, -9, 14, 9, 14, 7, '#6b6860', C.rojo).box(-14, -9, 14, -6, -2, 33, '#b9543c').octo(-10, -5.5, 6.6, 33, 40, '#6b6860', .3);
    },
    escuela: () => {
      const g = pen().shadow(36, 12, 7, 1);
      g.box(-20, -8, 0, 20, 8, 12, '#d9b765').boards(-20, -8, 20, 8, 0, 12, 2.4, .16);
      [-17, -10, 6, 13].forEach(x => g.win(x, x + 4.6, 4, 9, 8)); g.face([[-2.5, 8, 0], [2.5, 8, 0], [2.5, 8, 9], [-2.5, 8, 9]], C.rojo).winR(-4, 3, 4, 9, 20);
      g.gableX(-20, -8, 20, 8, 12, 9, '#8f4a35', '#d9b765').box(-3, -3, 19, 3, 3, 27, C.cal).octo(0, 0, 5, 27, 33, '#8f4a35', .3);
      return g;
    },
    bencina: () => {
      const g = pen().shadow(30, 12, 6, 1);
      g.face([[-20, -13, 0], [20, -13, 0], [20, 13, 0], [-20, 13, 0]], '#b9b2a2');
      g.line([[-14, -9, 0], [-14, -9, 24]], '#efe8d6', 2.4, 1).line([[14, -9, 0], [14, -9, 24]], '#efe8d6', 2.4, 1);
      g.box(-5, -4, 0, 4, 3, 15, C.rojo).win(-3.4, 2.4, 8, 13, 3, C.cal).line([[4, 0, 11], [9, 2, 7], [7, 3, 2]], INK, 1.2, .9);
      return g.line([[14, 9, 0], [14, 9, 24]], '#efe8d6', 2.4, 1).line([[-14, 9, 0], [-14, 9, 24]], '#efe8d6', 2.4, 1).box(-18, -12, 24, 18, 12, 28, C.ocre);
    },
    almacen: () => {
      const g = pen().shadow(30, 12, 6, 1);
      g.box(-15, -10, 0, 15, 10, 16, C.verde).boards(-15, -10, 15, 10, 0, 16, 2.3, .2).win(-12, -3, 4, 10, 10, '#f0d9a0').face([[3, 10, 0], [9, 10, 0], [9, 10, 10], [3, 10, 10]], '#6d3a26').winR(-5, 4, 4, 10, 15);
      g.gableX(-15, -10, 15, 10, 16, 8, '#6f6459', C.verde).face([[-14, 10, 12.5], [12, 10, 12.5], [12, 17, 10], [-14, 17, 10]], C.ocre);
      for (let x = -10; x < 12; x += 7) g.face([[x, 10, 12.5], [x + 3.4, 10, 12.5], [x + 3.4, 17, 10], [x, 17, 10]], C.cal, 0);
      return g;
    },
    cajero: () => {
      const g = pen().shadow(20, 9, 5, 1);
      g.box(-9, -8, 0, 9, 8, 26, C.crema).face([[-9, 8, 19], [9, 8, 19], [9, 8, 24.5], [-9, 8, 24.5]], C.ocre).win(-6, 6, 10, 17, 8).face([[-6, 8, 4], [6, 8, 4], [6, 8, 7], [-6, 8, 7]], C.hueco);
      return g.box(-10.5, -9.5, 26, 10.5, 9.5, 28.5, C.verde);
    },
    taller: () => house('#9aa5a0', '#59666a', g => g.face([[-12, 9, 0], [2, 9, 0], [2, 9, 10.5], [-12, 9, 10.5]], '#3c4648').line([[-12, 9, 3.5], [2, 9, 3.5]], '#c9d0cc', .7, .8).line([[-12, 9, 7], [2, 9, 7]], '#c9d0cc', .7, .8)),
    cancha: () => {
      const g = pen().shadow(32, 13, 3, 2);
      g.face([[-24, -15, 0], [24, -15, 0], [24, 15, 0], [-24, 15, 0]], '#7f9b57').line([[-21, -12, 0], [21, -12, 0], [21, 12, 0], [-21, 12, 0], [-21, -12, 0]], '#fff8e6', 1.1, .95).line([[0, -12, 0], [0, 12, 0]], '#fff8e6', 1.1, .95);
      for (const x of [-21, 21]) g.line([[x, -5, 0], [x, -5, 9], [x, 5, 9], [x, 5, 0]], '#fff8e6', 1.8, 1);
      return g;
    },
    galpon: () => house('#a9472f', '#6b6860', g => g.face([[-7, 9, 0], [4, 9, 0], [4, 9, 10], [-7, 9, 10]], '#5a2f20').line([[-7, 9, 0], [4, 9, 10]], C.crema, .9, .8).line([[4, 9, 0], [-7, 9, 10]], C.crema, .9, .8)),
    // Tiradura de casa: la casa completa sobre troncos, con la cuerda hacia adelante
    minga: () => {
      const g = pen().shadow(36, 14, 5, 3), z = 6;
      for (const x of [-15, -5, 5, 15]) g.box(x - 2, -13, 0, x + 2, 15, 3.4, '#6d5138');
      g.box(-19, 7, 3.4, 21, 10, z, '#7d5d3f').box(-15, -9, z, 15, 9, z + 15, C.ocre).boards(-15, -9, 15, 9, z, z + 15, 2.4, .24);
      g.win(-11, -5, z + 5, z + 11, 9, '#f3e6c4').win(6, 12, z + 5, z + 11, 9, '#f3e6c4').face([[-2, 9, z], [3, 9, z], [3, 9, z + 10], [-2, 9, z + 10]], C.azul).winR(-4, 3, z + 5, z + 11, 15, '#d9c9a3');
      g.gableX(-15, -9, 15, 9, z + 15, 10, '#54636c', C.ocre);
      return g.line([[21, 8.5, 4.6], [30, 8.5, 2], [40, 8.5, 2.4]], '#5d432b', 1.6, 1);
    },
    casona: () => {
      const g = pen().shadow(30, 12, 7, 1);
      g.box(-14, -10, 0, 14, 10, 19, C.azul).boards(-14, -10, 14, 10, 0, 19, 1.9, .26);
      [-11, 6].forEach(x => g.win(x, x + 5, 11, 16, 10, '#f3e6c4')); g.win(-11, -6, 3, 8, 10, '#f3e6c4').face([[4, 10, 0], [10, 10, 0], [10, 10, 9], [4, 10, 9]], C.rojo).winR(-5, 1, 11, 16, 14, '#d9c9a3').winR(-5, 1, 3, 8, 14, '#d9c9a3');
      return g.gable(-14, -10, 14, 10, 19, 12, '#6f6459', C.azul);
    },
    // Cementerio chilote: casitas de tejuela. Dibujo sobrio, sin adornos.
    cementerio: () => {
      const g = pen().island('#94a26c');
      [[-16, -14, C.cal], [4, -16, '#9fb1ad'], [-18, 10, '#c9b98f'], [6, 8, C.cal]].forEach(([x, y, c]) => g.box(x, y, 0, x + 9, y + 9, 8, c).gable(x, y, x + 9, y + 9, 8, 7, '#7b7266', c, .8).cross(x + 4.5, y + 9, 14.6, 5));
      return g;
    },
    animita: () => pen().island('#94a26c').box(-6, -5, 0, 6, 5, 9, C.cal).arch(-2.6, 2.6, 5, 4, 7, 'medio').gable(-6, -5, 6, 5, 9, 8, C.azul, C.cal, 1).cross(0, 5, 16.6, 7),
    caserio: () => { // agrupación de lugares: un pequeño poblado
      const g = pen().shadow(38, 14, 5, 1);
      const h = (x, y, w, d, z, c, r) => g.box(x, y, 0, x + w, y + d, z, c).win(x + 2, x + 5, 3, 6.4, y + d, '#f3e6c4').gableX(x, y, x + w, y + d, z, 7, r, c, 1);
      h(-4, -30, 15, 11, 10, C.verde, '#6f6459'); h(-27, -10, 15, 11, 9, C.ocre, '#64594d'); h(3, -8, 17, 12, 12, C.rojo, '#6b6860'); h(-16, 14, 17, 12, 9, C.cal, C.azul);
      return g;
    },
    pin: () => pen().shadow(12, 5, 4, 0).raw(`<path d="M50 84Q30 60 30 44A20 20 0 0 1 70 44Q70 60 50 84Z" fill="${C.rojo}" stroke="${INK}" stroke-opacity=".6" stroke-width="1"/><path d="M50 84Q64 62 62 40Q60 28 52 24A20 20 0 0 1 70 44Q70 60 50 84Z" fill="#1c1a18" opacity=".2"/><circle cx="50" cy="44" r="8.5" fill="#fbf4e2"/>`)
  };
  function house(wall, roof, detail) {
    const g = pen().shadow(31, 12, 7, 1);
    g.box(-14, -9, 0, 14, 9, 14, wall).boards(-14, -9, 14, 9, 0, 14, 2.4, .14);
    g.win(5, 11, 5, 10, 9).winR(-4, 3, 5, 10, 14);
    detail(g);
    return g.gableX(-14, -9, 14, 9, 14, 9, roof, wall);
  }
  function cruz(g, col) {
    const y = 9; g.face([[-11, y, 0], [-6, y, 0], [-6, y, 9], [-11, y, 9]], '#6d8b86');
    g.face([[-2.6, y, 6], [2.6, y, 6], [2.6, y, 8.4], [-2.6, y, 8.4]], col, 0).face([[-1.2, y, 4.4], [1.2, y, 4.4], [1.2, y, 10], [-1.2, y, 10]], col, 0);
  }

  // ------------------------------------------------------ lugar -> dibujo
  const BY_ID = { c_igl1: 'ichuac', c_igl2: 'aldachildo', c_igl3: 'detif', c_igl4: 'puqueldon' };
  const RULES = {
    iglesias: [[/./, 'capilla']],
    ferry_muelles: [[/rampa/i, 'rampa'], [/./, 'muelle']],
    cultura: [[/minga|tiradura/i, 'minga'], [/brujos/i, 'brujos'], [/cementerio/i, 'cementerio'], [/animita/i, 'animita'], [/eventos|recinto/i, 'galpon'], [/./, 'casona']],
    parques_miradores: [[/^punta/i, 'punta'], [/playa/i, 'playa'], [/laguna/i, 'laguna'], [/plaza/i, 'plaza'], [/mirador|costanera/i, 'mirador'], [/./, 'bosque']],
    restaurantes: [[/truck/i, 'foodtruck'], [/flotante/i, 'flotante'], [/./, 'fogon']],
    municipalidad: [[/iglesia/i, 'casona'], [/./, 'municipal']],
    salud_emergencias: [[/bombero/i, 'bomberos'], [/carabinero|ret[eé]n/i, 'reten'], [/./, 'posta']],
    cabanas: [[/./, 'cabana']], campings: [[/./, 'carpa']], educacion: [[/./, 'escuela']], bencineras: [[/./, 'bencina']], negocios: [[/./, 'almacen']],
    bancos_atm: [[/./, 'cajero']], talleres: [[/./, 'taller']], deporte: [[/./, 'cancha']]
  };
  function keyOf(p) {
    if (!p || p.isCustom || p.custom) return 'pin';
    return BY_ID[p.id] || ((RULES[p.cat] || []).find(r => r[0].test(p.name)) || [0, 'casona'])[1];
  }

  const cacheArt = {};
  // {body, vb:[x, y, lado, alto], foot:[fx, fy]}: el punto de apoyo es el centro del suelo
  function art(key) {
    if (cacheArt[key]) return cacheArt[key];
    const g = (A[key] || A.casona)();
    if (key === 'pin') g.bb.splice(0, 4, 28, 22, 72, 88);
    const [x0, y0, x1, y1] = g.bb, w = Math.max(x1 - x0, 60) + 3, h = Math.max(y1 - y0, 50) + 3;
    const side = Math.max(w, h), x = (x0 + x1) / 2 - side / 2, y = y1 + 1.5 - side;
    return cacheArt[key] = { body: g.out.join(''), vb: [x, y, side, side].map(f1).join(' '), foot: [(50 - x) / side, (84 - y) / side] };
  }
  const wrap = (key, inner, px, cls) => `<svg xmlns="http://www.w3.org/2000/svg" class="${cls}" width="${px || 64}" height="${px || 64}" viewBox="${art(key).vb}" aria-hidden="true">${inner}</svg>`;
  const svg = (key, px, cls) => wrap(key, art(key).body, px, cls || 'il');
  // A una tinta, como un timbre: los rellenos pasan a tramas entre el papel y la tinta
  function stamp(key, px, ink, paper) {
    const I = parseInt((ink || '#7a2f22').slice(1), 16), Q = parseInt((paper || '#f6eedb').slice(1), 16);
    const tone = t => '#' + [16, 8, 0].map(k => Math.round((Q >> k & 255) + ((I >> k & 255) - (Q >> k & 255)) * t).toString(16).padStart(2, '0')).join('');
    const mono = art(key).body.replace(/<ellipse[^>]*opacity="[^"]*"\/>/g, '')
      .replace(/(fill|stroke)="(#[0-9a-f]{6})"/g, (_, a, hex) => {
        const n = parseInt(hex.slice(1), 16), lum = ((n >> 16) * .3 + (n >> 8 & 255) * .59 + (n & 255) * .11) / 255;
        return `${a}="${tone(a === 'stroke' ? (lum > .8 ? .12 : 1) : Math.max(0, Math.min(1, Math.round((.92 - lum) * 7) / 6)))}"`;
      }).replace(/stroke-opacity="[^"]*"/g, 'stroke-opacity=".85"');
    return wrap(key, mono, px, 'il-stamp');
  }

  // ------------------------------------------------- mapas de bits del mapa
  // Cada dibujo se convierte una sola vez por tamaño, con un filo claro que lo
  // separa del terreno. Mientras carga devuelve null y el mapa vuelve a dibujar.
  const cache = new Map();
  let onReady = () => {};
  function sprite(key, px) {
    const size = px <= 64 ? 64 : px <= 112 ? 112 : 192, id = key + size, hit = cache.get(id);
    if (hit !== undefined) return hit;
    cache.set(id, null);
    const img = new Image(), h = size, foot = art(key).foot;
    img.onload = () => {
      const pad = Math.max(2, Math.round(size * .04)), c = document.createElement('canvas'), s = document.createElement('canvas');
      c.width = s.width = size + pad * 2; c.height = s.height = h + pad * 2;
      const a = s.getContext('2d'); a.drawImage(img, pad, pad, size, h);
      const g = c.getContext('2d'), edge = Math.max(1, size * .018);
      a.globalCompositeOperation = 'source-in'; a.fillStyle = '#fbf3df'; a.fillRect(0, 0, s.width, s.height);
      for (let i = 0; i < 12; i++) g.drawImage(s, Math.cos(i * Math.PI / 6) * edge, Math.sin(i * Math.PI / 6) * edge);
      g.drawImage(img, pad, pad, size, h);
      c.unit = c.width / size; c.fx = (pad + size * foot[0]) / c.width; c.fy = (pad + size * foot[1]) / c.height;
      cache.set(id, c); onReady();
    };
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg(key, size));
    return null;
  }
  // Dibuja con el suelo de la figura en (x, y). Devuelve false si aún no está lista.
  function draw(ctx, key, x, y, w, dpr) {
    const c = sprite(key, w * (dpr || 1)) || cache.get(key + 64);
    if (!c) return false;
    const W = w * c.unit, H = W * c.height / c.width;
    ctx.drawImage(c, x - W * c.fx, y - H * c.fy, W, H);
    return true;
  }

  L.illus = { keyOf, svg, stamp, sprite, draw, keys: Object.keys(A), set onReady(f) { onReady = f; } };
})();
