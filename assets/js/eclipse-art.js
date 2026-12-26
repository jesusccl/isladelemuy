// =============================================================================
// ECLIPSE · DIBUJO DEL SOL Y LA LUNA (Canvas 2D, sin dependencias)
//   LEMUY.eclArt.sun(n, hot)     textura del Sol. hot: luminosa, para las ilustraciones;
//                                sin hot: como se ve con filtro solar (simulador)
//   LEMUY.eclArt.paint(g, o)     dibuja un instante
//   LEMUY.eclArt.loop(canvas, o) secuencia ambiental artística: la Luna entra, el anillo
//                                queda a la vista más de la mitad del ciclo y la Luna sale.
// La secuencia es una representación artística; el simulador (eclipse-sim.js) usa las
// posiciones calculadas. Un eclipse anular no muestra la corona, así que no se dibuja.
// Se detiene fuera de pantalla, con la pestaña oculta y con «reducir movimiento».
// =============================================================================
(function () {
  'use strict';
  const L = window.LEMUY = window.LEMUY || {}, TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const layer = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h || w)); return c; };
  const cache = new Map();

  // Superficie granulada, borde irregular y manchas de ejemplo. Semilla fija: siempre igual.
  function sun(n, hot) {
    n = Math.round(clamp(n, 24, 900));
    const key = n + (hot ? 'h' : ''); if (cache.has(key)) return cache.get(key);
    const c = layer(n), q = c.getContext('2d'), im = q.createImageData(n, n), px = im.data;
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const noise = m => {
      const v = Array.from({ length: (m + 1) * (m + 1) }, rnd);
      return (x, y) => {
        const X = x * m, Y = y * m, i = Math.floor(X), j = Math.floor(Y), s = X - i, u = Y - j;
        const a = v[j * (m + 1) + i], b = v[j * (m + 1) + Math.min(m, i + 1)], o = Math.min(m, j + 1) * (m + 1);
        return (a + (b - a) * s) * (1 - u) + (v[o + i] + (v[o + Math.min(m, i + 1)] - v[o + i]) * s) * u;
      };
    };
    const n1 = noise(90), n2 = noise(34), n3 = noise(9), limb = Array.from({ length: 73 }, rnd); limb[72] = limb[0];
    const spots = [[-.34, .3, .03], [-.27, .27, .017], [-.4, .33, .011], [.42, -.24, .024], [.48, -.21, .012], [.1, .5, .012]];
    for (let y = 0, i = 0; y < n; y++) for (let x = 0; x < n; x++, i += 4) {
      const u = (x + .5) / n * 2 - 1, v = (y + .5) / n * 2 - 1, r2 = u * u + v * v;
      if (r2 >= 1) continue;
      const mu = Math.sqrt(1 - r2), a = x / n, b = y / n, r = Math.sqrt(r2);
      const grain = 1 + (n1(a, b) - .5) * .1 + (n2(a, b) - .5) * .08 + (n3(a, b) - .5) * .05;
      let dark = 1;
      for (const [sx, sy, sr] of spots) {
        const d = Math.hypot((u - sx) / Math.max(.4, Math.sqrt(1 - sx * sx)), v - sy) / sr + (n1(b, a) - .5) * .5;
        if (d < 2.2) dark *= d < 1 ? .3 : .3 + .7 * Math.min(1, (d - 1) / 1.2 * .5 + (d > 1.9 ? .5 : .15));
      }
      let edge = (1 - r) * n / 2;
      if (hot) {
        const k = (Math.atan2(v, u) / TAU + 1) % 1 * 72, j = Math.floor(k), w = limb[j] + (limb[j + 1] - limb[j]) * (k - j);
        const l = grain * (.93 + .07 * mu) * (dark < 1 ? .72 + .28 * dark : 1) * (.95 + .09 * w);
        px[i] = 255; px[i + 1] = Math.min(255, 232 * Math.pow(l, 1.25) + 10 * mu); px[i + 2] = Math.min(255, 172 * Math.pow(l, 2.2) + 14 * mu);
        edge -= w * .012 * n / 2 * .5;
      } else {
        const l = (.46 + .54 * Math.pow(mu, .62)) * grain * dark;
        px[i] = Math.min(255, 262 * Math.pow(l, .55)); px[i + 1] = 186 * Math.pow(l, 1.15); px[i + 2] = 74 * Math.pow(l, 2.1);
      }
      px[i + 3] = 255 * clamp(edge, 0, 1);
    }
    q.putImageData(im, 0, 0); cache.set(key, c);
    return c;
  }

  // Resplandor atmosférico: ámbar cerca del borde y casi nada lejos
  const glows = new Map();
  function glow(n) {
    n = Math.min(256, Math.round(n)); if (glows.has(n)) return glows.get(n);
    const c = layer(n), q = c.getContext('2d'), g = q.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2);
    // El borde del Sol cae en .339 del degradado (R / (5.9 R / 2))
    [[0, 'rgba(255,176,84,.95)'], [.325, 'rgba(255,184,92,.95)'], [.36, 'rgba(255,158,58,.62)'], [.42, 'rgba(252,134,38,.36)'], [.52, 'rgba(242,112,26,.18)'], [.68, 'rgba(226,92,18,.07)'], [.85, 'rgba(210,80,14,.02)'], [1, 'rgba(200,70,10,0)']].forEach(([s, k]) => g.addColorStop(s, k));
    q.fillStyle = g; q.fillRect(0, 0, n, n); glows.set(n, c); return c;
  }

  // o: {w, h, cx, cy, R, x, y (Luna, en radios solares), ratio, t (s), rich, moon (opacidad fuera del Sol)}
  const bufs = new WeakMap();
  function paint(g, o) {
    const { w, h, cx, cy, R, ratio } = o, k = o.k || 1, mx = cx + o.x * R, my = cy - o.y * R, mr = R * ratio, t = o.t || 0;
    let b = bufs.get(g);
    if (!b || b.w !== w || b.h !== h || b.k !== k) { b = { w, h, k, vis: layer(w * k, h * k), a: layer(w / 5, h / 5), b: layer(w / 14, h / 14) }; b.v = b.vis.getContext('2d'); b.v.scale(k, k); bufs.set(g, b); }
    const v = b.v, open = 1 - L.eclArt.covered(Math.hypot(o.x, o.y), ratio);
    v.globalCompositeOperation = 'source-over'; v.clearRect(0, 0, w, h);
    v.drawImage(sun(2 * R * k, true), cx - R, cy - R, 2 * R, 2 * R);
    if (v.createConicGradient && o.rich !== false) { // el brillo del borde respira y gira muy despacio
      const q = v.createConicGradient(t / 38 * TAU, cx, cy);
      [[0, 0], [.16, .2], [.31, .04], [.5, .24], [.68, .02], [.85, .16], [1, 0]].forEach(([s, a]) => q.addColorStop(s, `rgba(214,96,14,${a})`));
      v.globalCompositeOperation = 'source-atop'; v.strokeStyle = q; v.lineWidth = R * .16; v.beginPath(); v.arc(cx, cy, R * .95, 0, TAU); v.stroke();
    }
    v.globalCompositeOperation = 'destination-out'; v.fillStyle = '#000'; v.beginPath(); v.arc(mx, my, mr, 0, TAU); v.fill();

    g.save(); g.clearRect(0, 0, w, h);
    const breath = 1 + .06 * Math.sin(t / 9 * TAU), G = R * 5.9;
    g.globalAlpha = clamp((.62 + .38 * open) * breath * (o.glow === undefined ? 1 : o.glow), 0, 1); g.drawImage(glow(G * k), cx - G / 2, cy - G / 2, G, G);
    // Luna: disco oscuro. Fuera del Sol apenas se insinúa
    if (o.moon) { g.globalAlpha = o.moon; g.fillStyle = '#090b10'; g.beginPath(); g.arc(mx, my, mr, 0, TAU); g.fill(); }
    g.save(); g.beginPath(); g.arc(cx, cy, R, 0, TAU); g.clip(); g.globalAlpha = 1; g.fillStyle = '#090b10'; g.beginPath(); g.arc(mx, my, mr + .4, 0, TAU); g.fill(); g.restore();
    // Destello suave a partir de la parte visible del Sol
    g.globalCompositeOperation = 'lighter'; g.imageSmoothingQuality = 'high';
    (o.rich === false ? [[b.b, .55]] : [[b.a, .5], [b.b, .6]]).forEach(([c, a]) => {
      const q = c.getContext('2d'); q.clearRect(0, 0, c.width, c.height); q.imageSmoothingQuality = 'high'; q.drawImage(b.vis, 0, 0, c.width, c.height);
      g.globalAlpha = a * breath; g.drawImage(c, 0, 0, w, h);
    });
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.drawImage(b.vis, 0, 0, w, h);
    g.restore();
  }

  // Recorrido artístico: entra por arriba a la izquierda y sale por abajo a la derecha,
  // el mismo sentido en que cruzará vista desde Lemuy. p: 0 a 1 dentro del ciclo.
  const IN = .22, OUT = .8;
  function track(p) {
    const ease = q => 1 - Math.pow(1 - q, 2.2);
    const s = p < IN ? -1.98 + 1.94 * ease(p / IN) : p < OUT ? -.04 + .08 * (p - IN) / (OUT - IN) : .04 + 1.94 * (1 - ease(1 - (p - OUT) / (1 - OUT)));
    return { x: .32 * s + .02, y: -.947 * s + .012, ring: p >= IN && p <= OUT };
  }

  const still = window.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  const lean = () => { const n = navigator.connection || {}; return !!n.saveData || /(^|-)2g/.test(n.effectiveType || ''); };
  const level = () => L.motion ? L.motion.level : still.matches ? 0 : lean() ? 1 : 2;

  // o: {R: fracción del ancho que ocupa el radio, cx, cy, cycle, fps, moon, start, once}
  function loop(cv, o) {
    const g = cv.getContext('2d'); let W = 0, H = 0, k = 1, raf = 0, prev = 0, seen = true, paused = false, clock = (o.start === undefined ? .13 : o.start) * o.cycle, drawn = false, cost = 0, timer = 0;
    const ratio = o.ratio || .92;
    function size() {
      const w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return false;
      const q = Math.min(o.maxDpr || 2, window.devicePixelRatio || 1);
      if (w !== W || h !== H || q !== k) { W = w; H = h; k = q; cv.width = Math.round(w * k); cv.height = Math.round(h * k); g.setTransform(k, 0, 0, k, 0, 0); drawn = false; }
      return true;
    }
    function draw(still0) {
      if (!size()) return;
      const p = still0 ? { x: .02, y: .012 } : track(o.once ? Math.min(.5, clock / o.cycle) : clock / o.cycle % 1);
      paint(g, { w: W, h: H, k, cx: W * (o.cx || .5), cy: H * (o.cy || .5), R: W * o.R, x: p.x, y: p.y, ratio, t: still0 ? 0 : clock, rich: level() !== 1, moon: o.moon, glow: o.glow });
      drawn = true;
    }
    function frame(now) {
      raf = 0; const lv = level();
      if (!seen || paused || document.hidden) { prev = 0; return; }
      if (!lv) { draw(true); prev = 0; return; }
      if (prev) clock += Math.min(1500, now - prev) / 1000;
      prev = now;
      const t0 = performance.now(); draw(false); cost += (performance.now() - t0 - cost) * .2;
      // Con el anillo formado casi no hay movimiento: bastan 3 cuadros por segundo.
      // En equipos lentos los cuadros se espacian según lo que cuesta dibujarlos.
      const ring = track(clock / o.cycle % 1).ring, fps = ring ? 3 : (o.fps || 16) * (lv === 1 ? .5 : 1);
      raf = -1; timer = setTimeout(() => { raf = requestAnimationFrame(frame); }, Math.max(1000 / fps - 8, Math.min(700, cost * 8)));
    }
    const wake = () => { if (!raf) raf = requestAnimationFrame(frame); };
    if ('IntersectionObserver' in window) new IntersectionObserver(es => { seen = es[es.length - 1].isIntersecting; if (seen) wake(); }).observe(cv);
    if ('ResizeObserver' in window) new ResizeObserver(() => { if (!paused || !drawn) { draw(!level() || paused); wake(); } }).observe(cv);
    document.addEventListener('visibilitychange', wake); if (still.addEventListener) still.addEventListener('change', wake);
    wake();
    return { pause(v) { paused = v; if (v) draw(true); else wake(); }, wake, get running() { return !!raf; }, get paused() { return paused; } };
  }
  L.eclArt = {
    sun, paint, loop, track, layer,
    covered(d, r) {
      if (d >= 1 + r) return 0; if (d <= 1 - r) return r * r;
      const a = Math.acos((d * d + 1 - r * r) / (2 * d)), b = Math.acos((d * d + r * r - 1) / (2 * d * r));
      return (a + r * r * b - .5 * Math.sqrt((1 + r - d) * (d + 1 - r) * (d - 1 + r) * (d + 1 + r))) / Math.PI;
    }
  };
})();
