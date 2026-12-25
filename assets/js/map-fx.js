// =============================================================================
// AMBIENTE DEL MAPA (compartido por escritorio y celular)
//   LEMUY.ambient   luz según la hora de la isla (altura real del sol en Lemuy)
//   LEMUY.motion    nivel de efectos: 2 completo, 1 liviano, 0 quieto. Baja solo si
//                   el equipo no da abasto y respeta «reducir movimiento» y ahorro de datos.
//   LEMUY.flight    vuelo de cámara suave entre dos encuadres
//   LEMUY.markers   ilustraciones, agrupación por zoom y detección de toques
//   LEMUY.mapFx     mar (oleaje costero, brillos), árboles, capa base en caché y barcazas
// Cada mapa trabaja en su escala: K = MAP_W / 3600 (1 en escritorio, 0.5 en celular).
// =============================================================================
(function () {
  'use strict';
  const L = window.LEMUY = window.LEMUY || {};
  const TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
  const SERIF = '"Sanchez", Georgia, serif', SANS = 'Outfit, system-ui, sans-serif';

  // ------------------------------------------------------------- luz del día
  const LAT = -42.62, LON = -73.65;
  function sun(date) {
    const r = Math.PI / 180, d = date.getTime() / 864e5 - 10957.5;
    const g = (357.529 + .98560028 * d) * r, q = 280.459 + .98564736 * d;
    const l = (q + 1.915 * Math.sin(g) + .02 * Math.sin(2 * g)) * r, e = 23.439 * r;
    const dec = Math.asin(Math.sin(e) * Math.sin(l)), ra = Math.atan2(Math.cos(e) * Math.sin(l), Math.cos(l));
    let ha = (((18.697374558 + 24.06570982441908 * d) * 15 + LON) * r - ra) % TAU;
    if (ha > Math.PI) ha -= TAU; if (ha < -Math.PI) ha += TAU;
    return { alt: Math.asin(Math.sin(LAT * r) * Math.sin(dec) + Math.cos(LAT * r) * Math.cos(dec) * Math.cos(ha)) / r, rising: ha < 0 };
  }
  // mul: color que se multiplica sobre el mapa; glint: brillo del agua; night: 0 a 1
  const LIGHT = {
    noche:     { mul: [104, 126, 172], glint: [196, 216, 236], night: 1, path: .5 },
    alba:      { mul: [178, 172, 206], glint: [246, 214, 206], night: .45, path: .8 },
    amanecer:  { mul: [255, 230, 210], glint: [255, 226, 190], night: 0, path: 1 },
    dia:       { mul: [255, 255, 255], glint: [240, 247, 240], night: 0, path: .18 },
    atardecer: { mul: [255, 214, 172], glint: [255, 208, 146], night: 0, path: 1 },
    ocaso:     { mul: [184, 158, 184], glint: [248, 190, 160], night: .45, path: .8 }
  };
  const NAMES = { noche: 'Noche', amanecer: 'Amanecer', dia: 'Día', atardecer: 'Atardecer' };
  function blend(a, b, t) {
    const m = (x, y) => x.map((v, i) => Math.round(lerp(v, y[i], t)));
    return { mul: m(a.mul, b.mul), glint: m(a.glint, b.glint), night: lerp(a.night, b.night, t), path: lerp(a.path, b.path, t) };
  }
  function lightAt(date) {
    const { alt, rising } = sun(date), low = rising ? LIGHT.amanecer : LIGHT.atardecer, dusk = rising ? LIGHT.alba : LIGHT.ocaso;
    let c;
    if (alt <= -9) c = blend(LIGHT.noche, LIGHT.noche, 0);
    else if (alt <= -4) c = blend(LIGHT.noche, dusk, (alt + 9) / 5);
    else if (alt <= 1.5) c = blend(dusk, low, (alt + 4) / 5.5);
    else if (alt <= 6) c = blend(low, low, 0);
    else if (alt <= 15) c = blend(low, LIGHT.dia, (alt - 6) / 9);
    else c = blend(LIGHT.dia, LIGHT.dia, 0);
    c.phase = alt <= -5 ? 'noche' : alt > 11 ? 'dia' : rising ? 'amanecer' : 'atardecer';
    c.east = rising; c.alt = alt; c.label = NAMES[c.phase];
    return c;
  }
  const fixed = k => Object.assign(blend(LIGHT[k], LIGHT[k], 0), { phase: k, label: NAMES[k], east: false, alt: k === 'dia' ? 45 : -30 });
  let lit = null, litAt = 0;
  L.ambient = {
    at: lightAt, sun,
    // mode: 'auto' | 'dia' | 'noche'. ?hora=HH:MM permite revisar cualquier momento del día.
    get(mode) {
      if (mode === 'dia' || mode === 'noche') return fixed(mode);
      const now = Date.now();
      if (!lit || now - litAt > 6e4) { lit = lightAt(L.ambient.clock ? L.ambient.clock() : new Date(now)); litAt = now; document.documentElement.dataset.luz = lit.phase; }
      return lit;
    }
  };
  try {
    const q = /^(\d{1,2}):(\d{2})$/.exec(new URLSearchParams(location.search).get('hora') || '');
    if (q) L.ambient.clock = () => {
      const n = new Date(), p = new Intl.DateTimeFormat('en-GB', { timeZone: 'America/Santiago', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(n).split(':');
      return new Date(n.getTime() + ((+q[1] - +p[0]) * 60 + (+q[2] - +p[1])) * 6e4);
    };
  } catch (_) {}

  // ----------------------------------------------------- nivel de movimiento
  const FXKEY = 'isladelemuy_fx_v1';
  const still = window.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  const net = navigator.connection || {};
  const lean = !!net.saveData || /(^|-)2g/.test(net.effectiveType || '');
  let off = false; try { off = localStorage.getItem(FXKEY) === 'off'; } catch (_) {}
  let cap = lean || (navigator.deviceMemory && navigator.deviceMemory <= 2) || (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2) ? 1 : 2;
  const slow = [];
  L.motion = {
    lean,
    get level() { return off || still.matches ? 0 : cap; },
    get off() { return off; },
    toggle() { off = !off; try { off ? localStorage.setItem(FXKEY, 'off') : localStorage.removeItem(FXKEY); } catch (_) {} return !off; },
    // Tiempo entre cuadros seguidos (en vuelo de cámara o en reposo)
    frame(ms, limit) {
      if (ms > 400 || document.hidden) return;
      slow.push(ms > limit ? 1 : 0);
      if (slow.length > 30) slow.shift();
      if (slow.length === 30 && slow.reduce((a, b) => a + b) > 17 && cap > 0) { cap--; slow.length = 0; }
    },
    // En reposo: cuánto tarda el teléfono en entregar el cuadro siguiente (incluye pintar)
    rest(start) { requestAnimationFrame(t => this.frame(t - start, 45)); },
    // ¿Toca animar en este pulso? (pulso cada 66 ms; con barcazas a la vista y nivel 0, cada 5 s)
    beat(n, ferry) { const l = this.level; return l === 2 ? true : l === 1 ? n % 2 === 0 : ferry && n % 76 === 0; }
  };

  // ------------------------------------------------------- vuelo de cámara
  // Trayectoria de van Wijk y Nuij: en tramos largos se aleja un poco, viaja y se acerca.
  L.flight = function (a, b, width) {
    const w0 = width / a.z, w1 = width / b.z, dx = b.x - a.x, dy = b.y - a.y, u1 = Math.hypot(dx, dy), rho = 1.25, r2 = rho * rho;
    let S, at;
    if (u1 < 1e-3 * w0 || !(u1 > 0)) {
      S = Math.abs(Math.log(w1 / w0)) / rho;
      at = s => ({ x: lerp(a.x, b.x, S ? s / S : 1), y: lerp(a.y, b.y, S ? s / S : 1), z: width / (w0 * Math.exp((w1 < w0 ? -1 : 1) * rho * s)) });
    } else {
      const b0 = (w1 * w1 - w0 * w0 + r2 * r2 * u1 * u1) / (2 * w0 * r2 * u1), b1 = (w1 * w1 - w0 * w0 - r2 * r2 * u1 * u1) / (2 * w1 * r2 * u1);
      const r0 = Math.log(Math.sqrt(b0 * b0 + 1) - b0), r1 = Math.log(Math.sqrt(b1 * b1 + 1) - b1);
      S = (r1 - r0) / rho;
      at = s => {
        const u = w0 / r2 * (Math.cosh(r0) * Math.tanh(rho * s + r0) - Math.sinh(r0)), t = u / u1;
        return { x: a.x + dx * t, y: a.y + dy * t, z: width / (w0 * Math.cosh(r0) / Math.cosh(rho * s + r0)) };
      };
    }
    const dur = L.motion.level === 0 ? 0 : clamp(380 + S * 430, 380, 1700), t0 = performance.now();
    return now => {
      const p = dur ? clamp((now - t0) / dur, 0, 1) : 1;
      if (p >= 1) return { x: b.x, y: b.y, z: b.z, done: true };
      return at(S * (p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2));
    };
  };

  // -------------------------------------------------- marcadores ilustrados
  const M = L.markers = {
    items: [], born: new Map(), memo: null,
    width(z) { return z < .16 ? 27 : z < .24 ? 31 : z < .4 ? 36 : z < .8 ? 43 : z < 1.7 ? 52 : 64; },
    scale(p) { return L.isUnesco(p) ? 1.6 : p.cat === 'iglesias' ? 1.2 : p.isCustom ? .8 : L.isTourism(p) || p.id === 'c_fer1' || p.id === 'c_fer_huicha' ? 1 : .84; },
    rank(p, keep) {
      if (keep && keep.has(p.id)) return 0;
      if (L.isUnesco(p)) return 1;
      if (p.id === 'c_fer1' || p.id === 'c_fer_huicha' || p.isCustom) return 2;
      if (p.cat === 'iglesias') return 3;
      const own = L.photos && L.photos.byPlace[p.id];
      return L.isTourism(p) && !p.sensitive ? (own && !own[2] ? 4 : 5) : p.cat === 'salud_emergencias' ? 6 : 7;
    },
    // Agrupa los lugares que se taparían a este zoom. Se calcula por escalones de zoom y
    // en coordenadas del mapa: al arrastrar no cambia nada y al acercar se van separando.
    group(pois, z, K, keep) {
      const step = Math.round(Math.log2(z) * 3), sig = step + '|' + pois.length + '|' + (pois[0] || {}).id + '|' + [...keep].join();
      if (M.memo && M.memo.sig === sig && M.memo.pois === pois) return M.memo.out;
      const zq = Math.pow(2, step / 3), w = M.width(z), free = z > 5.5, out = [];
      const ref = pois[0] ? pois.reduce((s, p) => ({ x: s.x + p.x, y: s.y + p.y }), { x: 0, y: 0 }) : null;
      pois.map(p => ({ p, r: M.rank(p, keep) })).sort((a, b) => a.r - b.r || (ref ? a.p.y - b.p.y : 0)).forEach(({ p, r }) => {
        let best = null, bd = Infinity;
        if (!free && r > 1) for (const g of out) {
          const reach = w * (L.isUnesco(g.p) ? .98 : .8) / zq * K, d = Math.hypot((p.x - g.p.x), (p.y - g.p.y) * 1.15);
          if (d < reach && d < bd) { bd = d; best = g; }
        }
        if (best) best.all.push(p); else out.push({ p, all: [p] });
      });
      out.forEach(g => {
        g.n = g.all.length; g.unesco = L.isUnesco(g.p); g.solo = g.n === 1 || keep.has(g.p.id);
        g.key = g.unesco || g.n < 3 || keep.has(g.p.id) || g.all.every(q => q.cat === g.p.cat) ? L.illus.keyOf(g.p) : 'caserio';
      });
      out.sort((a, b) => a.p.y - b.p.y);
      M.memo = { sig, pois, out };
      return out;
    },
    // o: {pois, w2s, z, K, cw, ch, dpr, selected, hovered, focus, visited, now}
    draw(c, o) {
      const keep = new Set([o.selected, o.focus].filter(Boolean));
      const tour = L.tourLayer && L.tourLayer.active; if (tour) tour.stops.forEach(p => keep.add(p.id));
      const groups = M.group(o.pois, o.z, o.K, keep), base = M.width(o.z), seen = new Set(), live = L.motion.level > 0;
      M.items = []; M.busy = false;
      const paint = (g, big) => {
        const s = o.w2s(g.p.x, g.p.y);
        seen.add(g.p.id + g.n);
        if (s.x < -90 || s.x > o.cw + 90 || s.y < -40 || s.y > o.ch + 110) return;
        let w = base * M.scale(g.p) * (g.key === 'caserio' ? 1.35 : 1) * (big || 1);
        let t = 1;
        if (live) { const id = g.p.id + g.n; if (!M.born.has(id)) M.born.set(id, o.now); t = clamp((o.now - M.born.get(id)) / 260, 0, 1); if (t < 1) M.busy = true; t = 1 - (1 - t) * (1 - t); }
        c.save();
        c.globalAlpha = t;
        if (g.p.id === o.selected || g.p.id === o.focus) ring(c, s, w * .62, '#fbf3df', '#a9472f');
        else if (g.unesco) ring(c, s, w * .52, null, '#d9a441');
        if (!L.illus.draw(c, g.key, s.x, s.y + (1 - t) * 5, w, o.dpr)) { c.beginPath(); c.arc(s.x, s.y - 4, 4, 0, TAU); c.fillStyle = '#fbf3df'; c.fill(); }
        const item = { g, x: s.x, y: s.y, w };
        if (!g.solo) item.badge = badge(c, s.x + w * .36, s.y + 3, g.n);
        else if (o.visited.has(g.p.id)) seal(c, s.x + w * .36, s.y + 1, Math.max(6, w * .15));
        c.restore();
        M.items.push(item);
      };
      let sel = null, hov = null;
      groups.forEach(g => { if (g.p.id === o.selected) sel = g; else if (g.p.id === o.hovered) hov = g; else paint(g); });
      if (hov) paint(hov, 1.14);
      if (sel) paint(sel, 1.28);
      for (const id of M.born.keys()) if (!seen.has(id)) M.born.delete(id);
    },
    // Devuelve {poi, group, expand}: expand = el toque pide abrir la agrupación
    hit(x, y, finger) {
      let best = null, bd = Infinity;
      for (let i = M.items.length - 1; i >= 0; i--) {
        const it = M.items[i], min = finger ? 22 : 13;
        if (it.badge && Math.hypot(x - it.badge.x, y - it.badge.y) < (finger ? 18 : 12)) return { poi: it.g.p, group: it.g, expand: true };
        const rx = Math.max(min, it.w * .44), d = Math.hypot((x - it.x) / rx, (y - it.y + it.w * .3) / Math.max(min, it.w * .48));
        if (d <= 1 && d < bd) { bd = d; best = it; }
      }
      return best && { poi: best.g.p, group: best.g, expand: !best.g.solo && !best.g.unesco };
    },
    label(g) { return g.n + ' lugares · acercar'; }
  };
  function ring(c, s, r, fill, line) {
    c.beginPath(); c.ellipse(s.x, s.y, r, r * .5, 0, 0, TAU);
    if (fill) { c.fillStyle = fill; c.globalAlpha *= .8; c.fill(); c.globalAlpha /= .8; }
    c.lineWidth = 2.2; c.strokeStyle = line; c.stroke();
  }
  function badge(c, x, y, n) { // plaquita de madera con la cantidad
    c.font = '600 11px ' + SANS; c.textAlign = 'center'; c.textBaseline = 'middle';
    const w = c.measureText(n).width + 10, h = 16;
    c.fillStyle = '#4b3524'; c.strokeStyle = '#fbf3df'; c.lineWidth = 1.4;
    c.beginPath(); c.roundRect ? c.roundRect(x - w / 2, y - h / 2, w, h, 4) : c.rect(x - w / 2, y - h / 2, w, h); c.fill(); c.stroke();
    c.fillStyle = '#fbf3df'; c.fillText(n, x, y + .8);
    return { x, y };
  }
  function seal(c, x, y, r) { // timbre de visitado
    c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = '#a9472f'; c.fill(); c.lineWidth = 1.3; c.strokeStyle = '#fbf3df'; c.stroke();
    c.beginPath(); c.moveTo(x - r * .42, y + r * .02); c.lineTo(x - r * .08, y + r * .36); c.lineTo(x + r * .46, y - r * .32); c.lineWidth = Math.max(1.4, r * .24); c.lineCap = 'round'; c.stroke();
  }

  // ------------------------------------------------------------------- rótulos
  // Nombres de pueblos bajo la figura; aguas en cursiva espaciada, como en una carta.
  L.mapLabels = function (c, labels, w2s, o) {
    c.save(); c.textAlign = 'center'; c.lineJoin = 'round';
    const spaced = 'letterSpacing' in c;
    // Un nombre cuyo punto está a la vista no se corta en el borde
    const inside = (x, txt) => { const h = c.measureText(txt).width / 2 + 6; return x > 0 && x < o.cw && h * 2 < o.cw ? clamp(x, h, o.cw - h) : x; };
    labels.forEach(lb => {
      if (o.z < lb.minZoom) return;
      const s = w2s(lb.x, lb.y);
      if (s.x < -140 || s.x > o.cw + 140 || s.y < -50 || s.y > o.ch + 50) return;
      if (lb.kind === 'water') {
        if (o.only === 'land') return;
        c.font = `italic 400 ${o.small ? 11.5 : 13}px ${SERIF}`; c.fillStyle = 'rgba(226,240,236,.72)'; c.textBaseline = 'middle';
        if (spaced) c.letterSpacing = o.small ? '1.5px' : '3px';
        const nx = inside(s.x, cap1(lb.text));
        if (Math.abs(nx - s.x) < o.cw * .07) c.fillText(cap1(lb.text), nx, s.y); if (spaced) c.letterSpacing = '0px';
        return;
      }
      if (o.only === 'water') return;
      const town = lb.kind === 'town', sz = town ? clamp((o.small ? 12.5 : 13) + o.z * 2.2, 12, 18) : 11.5; let y = s.y + (o.dy || 0);
      c.font = `400 ${sz}px ${SERIF}`; c.textBaseline = 'top';
      // Si una ilustración grande cae sobre el nombre, el nombre va a sus pies
      let host = null; M.items.forEach(it => { if ((it.g.unesco || !it.g.solo) && Math.abs(it.x - s.x) < it.w * .8 && s.y > it.y - it.w && s.y < it.y + 14 && (!host || it.w > host.w)) host = it; });
      if (host) { s.x = host.x; y = host.y + host.w * .16 + 5; }
      s.x = inside(s.x, cap1(lb.text));
      c.lineWidth = 3.4; c.strokeStyle = 'rgba(28,38,32,.82)'; c.fillStyle = town ? '#fffaf0' : '#efe8d6';
      c.strokeText(cap1(lb.text), s.x, y); c.fillText(cap1(lb.text), s.x, y);
    });
    c.restore();
  };
  const MINOR = /^(De|Del|La|El|Y)$/;
  const cap1 = t => t.toLowerCase().replace(/(^|\s)(\S)/g, (m, a, b) => a + b.toUpperCase()).split(' ').map((w, i) => i && MINOR.test(w) ? w.toLowerCase() : w).join(' ');

  // ---------------------------------------------------- mar, árboles y barcazas
  L.mapFx = function ({ K, coast }) {
    const art = L.mapArt || { trees: [], waves: [] };
    // --- Capa base: con la cámara quieta se dibuja una vez y se reutiliza en cada cuadro
    const cache = document.createElement('canvas'); let cacheKey = '', cam0 = null;
    // cam: {x, y, z}; reuse: en movimiento, desplaza el último cuadro nítido sobre la imagen rápida
    function base(ctx, cw, ch, dpr, key, moving, cam, reuse, paint) {
      if (moving) {
        paint(ctx);
        const s = cam0 && cam.z / cam0.z;
        if (reuse && cacheKey && cam0.cw === cw && cam0.ch === ch && s > .5 && s < 2) {
          ctx.drawImage(cache, (cam0.x - cw / 2 / cam0.z - cam.x) * cam.z + cw / 2, (cam0.y - ch / 2 / cam0.z - cam.y) * cam.z + ch / 2, cw * s, ch * s);
        }
        return;
      }
      if (key !== cacheKey) {
        const W = Math.floor(cw * dpr), H = Math.floor(ch * dpr);
        if (cache.width !== W || cache.height !== H) { cache.width = W; cache.height = H; }
        const g = cache.getContext('2d', { alpha: false });
        g.setTransform(dpr, 0, 0, dpr, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
        paint(g); cacheKey = key; cam0 = { x: cam.x, y: cam.y, z: cam.z, cw, ch };
      }
      ctx.drawImage(cache, 0, 0, cache.width / dpr, cache.height / dpr);
    }
    function tint(c, light, cw, ch) {
      if (light.mul.every(v => v > 253)) return;
      c.save(); c.globalCompositeOperation = 'multiply'; c.fillStyle = `rgb(${light.mul})`; c.fillRect(0, 0, cw, ch); c.restore();
    }
    // --- Árboles nativos (posición fija en zonas de bosque, lejos de caminos y casas)
    const treeArt = [0, 1, 2].map(k => {
      const t = document.createElement('canvas'); t.width = t.height = 96;
      const g = t.getContext('2d'), col = ['#41624a', '#567a48', '#6a8650'][k];
      g.fillStyle = 'rgba(18,30,24,.3)'; g.beginPath(); g.ellipse(58, 86, 26, 7, 0, 0, TAU); g.fill();
      g.fillStyle = '#544029'; g.fillRect(44, 62, 7, 24);
      const crown = (fill, clip) => { g.fillStyle = fill; g.beginPath();
        if (k === 0) { g.moveTo(48, 6); g.lineTo(72, 70); g.quadraticCurveTo(48, 80, 24, 70); } else { g.ellipse(48, 44, 27, 30, 0, 0, TAU); g.ellipse(34, 54, 17, 16, 0, 0, TAU); g.ellipse(62, 54, 17, 16, 0, 0, TAU); }
        g.fill('nonzero'); };
      crown(col); g.globalCompositeOperation = 'source-atop';
      g.fillStyle = 'rgba(20,34,28,.32)'; g.beginPath(); g.ellipse(74, 60, 26, 44, .2, 0, TAU); g.fill();
      g.fillStyle = 'rgba(240,236,190,.2)'; g.beginPath(); g.ellipse(36, 32, 13, 20, .5, 0, TAU); g.fill();
      return t;
    });
    // toPx convierte coordenadas de 3600 px a las del contexto; px = pantalla por unidad de 3600
    function trees(c, toPx, px, cw, ch) {
      const h = Math.min(44, 34 * px); if (h < 4.5) return;
      const T = art.trees;
      for (let i = 0; i < T.length; i += 3) {
        const s = toPx(T[i] * K, T[i + 1] * K);
        if (s.x < -30 || s.x > cw + 30 || s.y < -10 || s.y > ch + 50) continue;
        c.drawImage(treeArt[T[i + 2]], s.x - h * .5, s.y - h * .9, h, h);
      }
    }
    // --- Oleaje: anillos de espuma paralelos a la costa que avanzan hacia la orilla
    const rings = []; let ringKey = '', ringAt = 0;
    function buildRings(cam, cw, ch, n) {
      const z = cam.z * K, scale = Math.min(1.5, cam.dpr), grow = 1 + clamp(Math.log2(z / .3), 0, 3) * .45;
      for (let i = 0; i < n; i++) {
        const r = rings[i] || (rings[i] = document.createElement('canvas')), W = Math.round(cw * scale), H = Math.round(ch * scale);
        if (r.width !== W || r.height !== H) { r.width = W; r.height = H; }
        const g = r.getContext('2d');
        g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, W, H);
        g.setTransform(scale * z, 0, 0, scale * z, scale * (cw / 2 - cam.x * cam.z), scale * (ch / 2 - cam.y * cam.z));
        const d = (2.6 + i * 5.2) * grow / z, w = (1.7 - i * .22) * Math.sqrt(grow) / z, u = 1 / z;
        g.lineJoin = 'round'; g.lineCap = 'butt'; g.strokeStyle = '#fff'; g.lineWidth = 2 * (d + w);
        g.setLineDash([[1e5, 0], [46, 7, 24, 9], [30, 16, 52, 22, 14, 18], [20, 34, 38, 42]][i].map(v => v * u * grow)); g.lineDashOffset = i * 37 * u; g.stroke(coast);
        g.setLineDash([]); g.globalCompositeOperation = 'destination-out'; g.lineWidth = 2 * d; g.stroke(coast); g.fill(coast);
      }
      rings.length = n;
    }
    // Se omite mientras la cámara se mueve; al detenerse aparece de a poco.
    function sea(c, cam, cw, ch, light, moving, now) {
      const lv = L.motion.level;
      if (moving) { ringKey = ''; return; }
      const key = [cam.x.toFixed(1), cam.y.toFixed(1), cam.z.toFixed(4), cw, ch, lv].join();
      if (key !== ringKey) { if (!ringAt || ringKey) ringAt = now; else ringAt = now; buildRings(cam, cw, ch, lv === 2 ? 4 : 2); ringKey = key; }
      const inn = lv ? clamp((now - ringAt) / 600, 0, 1) : 1, foam = light.night ? .5 : .85;
      c.save();
      rings.forEach((r, i) => {
        const wave = lv ? Math.pow(.5 + .5 * Math.cos(TAU * (now / 6200 + i / 4)), 1.6) : .5;
        c.globalAlpha = inn * foam * (i === 0 ? .3 + .45 * wave : (.8 - i * .14) * wave + .05);
        c.drawImage(r, 0, 0, cw, ch);
      });
      // Trazos de mar abierto y reflejo del sol (o de la luna) sobre el agua
      const W = art.waves, z = cam.z * K, wide = z < .5, lim = wide ? 260 * 2 : W.length, len = wide ? 7 : 10;
      const col = cw * (light.phase === 'dia' ? .7 : light.east ? .82 : light.night > .9 ? .62 : .16), span = cw * .13;
      const bins = [[], [], [], []];
      for (let i = 0; i < lim; i += 2) {
        const x = (W[i] * K - cam.x) * cam.z + cw / 2, y = (W[i + 1] * K - cam.y) * cam.z + ch / 2;
        if (x < -12 || x > cw + 12 || y < -6 || y > ch + 6) continue;
        const ph = (i * 0.618) % 1, a = lv ? Math.max(0, Math.sin(TAU * (now / 9000 + ph))) : .55, sun = Math.exp(-Math.pow((x - col) / span, 2)) * light.path;
        const v = a * (.34 + sun * .9); if (v < .06) continue;
        bins[Math.min(3, Math.floor(v * 4))].push(x + (lv ? Math.sin(TAU * (now / 9000 + ph)) * 2.5 : 0), y, sun);
      }
      c.strokeStyle = `rgb(${light.glint})`; c.lineCap = 'round'; c.lineWidth = 1.3;
      bins.forEach((b, k) => {
        if (!b.length) return;
        c.globalAlpha = inn * (.2 + k * .2); c.beginPath();
        for (let i = 0; i < b.length; i += 3) {
          const x = b[i], y = b[i + 1], l = len * (1 + b[i + 2] * .7);
          c.moveTo(x - l, y); c.quadraticCurveTo(x - l / 2, y - l * .32, x, y); c.quadraticCurveTo(x + l / 2, y - l * .32, x + l, y);
          if (b[i + 2] > .45) { c.moveTo(x - l * .6, y + 4); c.lineTo(x + l * .5, y + 4); }
        }
        c.stroke();
      });
      c.restore();
    }
    // Luces cálidas en los poblados al oscurecer
    function lamps(c, labels, w2s, light) {
      if (light.night < .2) return;
      c.save(); c.globalCompositeOperation = 'lighter';
      labels.forEach(lb => {
        if (lb.kind === 'water' || lb.minZoom > .33) return;
        const s = w2s(lb.x, lb.y), r = lb.kind === 'town' ? 40 : 26, g = c.createRadialGradient(s.x, s.y, 0, s.x, s.y, r);
        g.addColorStop(0, `rgba(255,190,96,${.42 * light.night})`); g.addColorStop(1, 'rgba(255,170,80,0)');
        c.fillStyle = g; c.fillRect(s.x - r, s.y - r, r * 2, r * 2);
      });
      c.restore();
    }

    // --- Barcazas: casco con volumen, estela y cabeceo. La posición la calcula cada mapa
    // con el horario programado (o la señal AIS, si algún día existe).
    function boat(c, s, st, len, night, now, i) {
      const B = len * .42, hgt = Math.max(2, len * .13), lv = L.motion.level, go = st.speed > .08;
      const hull = () => { c.beginPath(); c.moveTo(-len * .5, -B * .42); c.lineTo(-len * .42, -B * .5); c.lineTo(len * .42, -B * .5); c.lineTo(len * .5, -B * .42); c.lineTo(len * .5, B * .42); c.lineTo(len * .42, B * .5); c.lineTo(-len * .42, B * .5); c.lineTo(-len * .5, B * .42); c.closePath(); };
      c.save(); if (st.resting) c.globalAlpha = .75;
      if (go) wake(c, s, st, len, B, night, lv ? now : 0, i);
      else if (lv && !st.resting) { // ondas suaves alrededor de la nave atracada
        const t = (now / 3400 + i * .3) % 1; c.beginPath(); c.ellipse(s.x, s.y + hgt * .5, len * (.5 + t * .22), len * (.32 + t * .16), 0, 0, TAU);
        c.strokeStyle = `rgba(240,248,244,${.4 * (1 - t)})`; c.lineWidth = 1.1; c.stroke();
      }
      const at = (dy, f) => { c.save(); c.translate(s.x, s.y + dy); c.rotate(st.angle); f(); c.restore(); };
      at(hgt * 1.5, () => { c.translate(2, 0); hull(); c.fillStyle = 'rgba(12,32,40,.32)'; c.fill(); });
      for (let k = hgt; k > 0; k -= 1) at(k, () => { hull(); c.fillStyle = k > hgt * .72 ? '#3b2320' : '#96301f'; c.fill(); });
      at(0, () => {
        hull(); c.fillStyle = '#c4452f'; c.fill(); c.strokeStyle = '#fbf3df'; c.lineWidth = Math.max(.9, len * .028); c.stroke();
        c.fillStyle = '#d9d2c0'; c.fillRect(-len * .4, -B * .33, len * .8, B * .66);
        c.fillStyle = '#a39d8e'; c.fillRect(-len * .5, -B * .28, len * .08, B * .56); c.fillRect(len * .42, -B * .28, len * .08, B * .56);
        if (len >= 26) [['#4f7c8c', -.3, -.24], ['#cf9a45', -.08, -.24], ['#efe8d6', -.3, .04], ['#5b7d5c', -.06, .04]].forEach(([f, x, y]) => { c.fillStyle = f; c.fillRect(len * x, B * y, len * .17, B * .2); });
      });
      // Puente de mando elevado
      const bx = s.x + Math.cos(st.angle) * len * .22, by = s.y + Math.sin(st.angle) * len * .22, up = hgt * 1.5;
      const deck = (dy, f) => { c.save(); c.translate(bx, by - dy); c.rotate(st.angle); c.fillStyle = f; c.fillRect(-len * .075, -B * .46, len * .15, B * .92); c.restore(); };
      for (let k = 0; k < up; k += 1) deck(k, k > up * .4 && k < up * .8 ? '#2d4450' : '#d8d0bd');
      deck(up, '#fbf6ea');
      if (night) { c.globalCompositeOperation = 'lighter'; const g = c.createRadialGradient(bx, by - up, 0, bx, by - up, len * .7); g.addColorStop(0, 'rgba(255,214,130,.75)'); g.addColorStop(1, 'rgba(255,190,100,0)'); c.fillStyle = g; c.fillRect(bx - len, by - up - len, len * 2, len * 2); }
      c.restore();
    }
    function wake(c, s, st, len, B, night, now, i) {
      c.save(); c.translate(s.x, s.y + 1); c.rotate(st.angle); c.lineCap = 'round';
      const a = (night ? .45 : .8) * clamp(st.speed + .25, .4, 1), L2 = len * 1.9;
      for (let k = 0; k < 7; k++) { // olas en V que se abren y se apagan hacia atrás
        const t = ((now / 2600 + k / 7 + i * .2) % 1), x = -len * .4 - t * L2, y = B * (.36 + t * .95);
        c.strokeStyle = `rgba(243,249,244,${a * (1 - t) * .85})`; c.lineWidth = Math.max(1, len * .045 * (1 - t * .5)); c.beginPath();
        for (const m of [-1, 1]) { c.moveTo(x, y * m); c.quadraticCurveTo(x - len * .12, (y + B * .1) * m, x - len * .2, (y + B * .28) * m); }
        c.stroke();
      }
      c.strokeStyle = `rgba(243,249,244,${a * .45})`; c.lineWidth = Math.max(1, B * .16); c.setLineDash([len * .16, len * .12]); c.lineDashOffset = now / 90 % (len * .28);
      c.beginPath(); c.moveTo(-len * .52, 0); c.lineTo(-len * 1.25, 0); c.stroke();
      c.restore();
    }
    // Rótulo junto al canal: la posición es una estimación
    function ferryNote(c, s, live) {
      if (live) return;
      c.save(); c.textAlign = 'left'; c.textBaseline = 'top'; c.lineJoin = 'round'; c.strokeStyle = 'rgba(24,48,56,.7)'; c.lineWidth = 3;
      [['Barcazas: posición estimada', '600 11px ' + SANS, '#fffaf0'], ['según horario, no es GPS', '600 10.5px ' + SANS, '#d6e4de']].forEach(([t, f, col], k) => { c.font = f; c.fillStyle = col; c.strokeText(t, s.x, s.y + k * 14); c.fillText(t, s.x, s.y + k * 14); });
      c.restore();
    }
    return { base, tint, trees, sea, lamps, boat, ferryNote, invalidate() { cacheKey = ''; } };
  };
  L.SEA = '#2d6377';
  // Los rótulos del mapa se redibujan cuando llega su tipografía
  if (document.fonts) Promise.all(['400 14px Sanchez', 'italic 400 14px Sanchez'].map(f => document.fonts.load(f))).then(() => L.app && L.app.redraw(), () => {});
})();
