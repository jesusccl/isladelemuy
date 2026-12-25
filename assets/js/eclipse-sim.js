// Simulación del eclipse: posición real de la Luna frente al Sol vista desde
// Puqueldón (LEMUY.eclipse.path en assets/data/events.js), con control de hora.
(function () {
  'use strict';
  const cv = document.getElementById('sim');
  if (!cv) return;
  const D = JSON.parse(document.getElementById('simD').textContent);
  const S = document.getElementById('simS'), B = document.getElementById('simB');
  const T = document.getElementById('simT'), P = document.getElementById('simP');
  const g = cv.getContext('2d');
  const L = document.getElementById('simL');
  const W = 640, H = 400, R = 122, CX = W / 2, CY = 172;
  const k = Math.min(3, Math.max(1, window.devicePixelRatio || 1));
  cv.width = W * k; cv.height = H * k; g.scale(k, k);

  const layer = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  // Disco del Sol como se ve en una foto con filtro solar: borde más oscuro,
  // superficie granulada y algunas manchas (de ejemplo). Semilla fija.
  const sun = (() => {
    const n = Math.round(2 * R * k), c = layer(n, n), q = c.getContext('2d'), im = q.createImageData(n, n), px = im.data;
    let seed = 7;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const noise = m => {
      const v = Array.from({ length: (m + 1) * (m + 1) }, rnd);
      return (x, y) => {
        const X = x * m, Y = y * m, i = Math.floor(X), j = Math.floor(Y), s = X - i, u = Y - j;
        const a = v[j * (m + 1) + i], b = v[j * (m + 1) + Math.min(m, i + 1)], o = Math.min(m, j + 1) * (m + 1);
        return (a + (b - a) * s) * (1 - u) + (v[o + i] + (v[o + Math.min(m, i + 1)] - v[o + i]) * s) * u;
      };
    };
    const n1 = noise(90), n2 = noise(34), n3 = noise(9);
    const spots = [[-.34, .3, .03], [-.27, .27, .017], [-.4, .33, .011], [.42, -.24, .024], [.48, -.21, .012], [.1, .5, .012]];
    for (let y = 0, i = 0; y < n; y++) for (let x = 0; x < n; x++, i += 4) {
      const u = (x + .5) / n * 2 - 1, v = (y + .5) / n * 2 - 1, r2 = u * u + v * v;
      if (r2 >= 1) continue;
      const mu = Math.sqrt(1 - r2), a = x / n, b = y / n;
      let l = .46 + .54 * Math.pow(mu, .62);
      l *= 1 + (n1(a, b) - .5) * .1 + (n2(a, b) - .5) * .08 + (n3(a, b) - .5) * .05;
      for (const [sx, sy, sr] of spots) {
        const d = Math.hypot((u - sx) / Math.max(.4, Math.sqrt(1 - sx * sx)), v - sy) / sr + (n1(b, a) - .5) * .5;
        if (d < 2.2) l *= d < 1 ? .3 : .3 + .7 * Math.min(1, (d - 1) / 1.2 * .5 + (d > 1.9 ? .5 : .15));
      }
      px[i] = Math.min(255, 262 * Math.pow(l, .55)); px[i + 1] = 186 * Math.pow(l, 1.15); px[i + 2] = 74 * Math.pow(l, 2.1);
      px[i + 3] = 255 * Math.min(1, (1 - Math.sqrt(r2)) * n / 2);
    }
    q.putImageData(im, 0, 0);
    return c;
  })();
  // Capa con lo que queda visible del Sol, y copias reducidas para el resplandor.
  const vis = layer(W * k, H * k), vg = vis.getContext('2d'); vg.scale(k, k);
  const halos = [[80, 50, .5], [20, 13, .55]].map(([w, h, o]) => { const c = layer(w, h); return [c, c.getContext('2d'), o]; });

  const at = t => {
    const p = D.path;
    let i = 1;
    while (i < p.length - 1 && p[i][0] < t) i++;
    const a = p[i - 1], b = p[i], f = (t - a[0]) / (b[0] - a[0]);
    return [a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
  };
  // Fracción del disco solar tapada por la Luna (área común de dos círculos).
  const covered = d => {
    const r = D.ratio;
    if (d >= 1 + r) return 0;
    if (d <= 1 - r) return r * r;
    const a = Math.acos((d * d + 1 - r * r) / (2 * d)), b = Math.acos((d * d + r * r - 1) / (2 * d * r));
    return (a + r * r * b - .5 * Math.sqrt((1 + r - d) * (d + 1 - r) * (d - 1 + r) * (d + 1 + r))) / Math.PI;
  };

  function draw() {
    const t = +S.value, [x, y] = at(t), d = Math.hypot(x, y), c = covered(d);
    vg.globalCompositeOperation = 'source-over'; vg.clearRect(0, 0, W, H);
    vg.drawImage(sun, CX - R, CY - R, 2 * R, 2 * R);
    // La Luna solo se nota donde tapa al Sol, como en la realidad.
    vg.globalCompositeOperation = 'destination-out';
    vg.beginPath(); vg.arc(CX + x * R, CY - y * R, R * D.ratio, 0, 7); vg.fill();
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
    g.fillStyle = '#050406'; g.fillRect(0, 0, W, H);
    g.globalCompositeOperation = 'lighter'; g.imageSmoothingQuality = 'high';
    for (const [h, q, o] of halos) {
      q.clearRect(0, 0, h.width, h.height); q.imageSmoothingQuality = 'high'; q.drawImage(vis, 0, 0, h.width, h.height);
      g.globalAlpha = o; g.drawImage(h, 0, 0, W, H);
    }
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
    // El disco de la Luna tapa también el resplandor dentro del Sol.
    g.save(); g.beginPath(); g.arc(CX, CY, R, 0, 7); g.clip(); g.globalAlpha = .7; g.fillStyle = '#050406';
    g.beginPath(); g.arc(CX + x * R, CY - y * R, R * D.ratio, 0, 7); g.fill(); g.restore();
    g.drawImage(vis, 0, 0, W, H);
    // Luz del paisaje: baja con la parte tapada; la vista se adapta, por eso no es proporcional.
    if (L) L.style.filter = `brightness(${Math.pow(1 - c, .27).toFixed(3)}) saturate(${(1 - .35 * c).toFixed(3)}) contrast(${(1 + .1 * c).toFixed(3)})`;
    const m = Math.floor(t + 1e-6), hm = `${10 + Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;
    T.textContent = hm;
    const ring = d <= 1 - D.ratio;
    P.textContent = ring ? 'Anillo de fuego' : c < .002 ? (t < 112 ? 'Está por empezar' : 'Terminó') : `${Math.max(1, Math.round(c * 100))} % del Sol tapado`;
    S.setAttribute('aria-valuetext', `${hm}, ${P.textContent}`);
  }

  let raf = 0, last = 0;
  function stop() { cancelAnimationFrame(raf); raf = 0; B.textContent = 'Reproducir'; }
  function step(now) {
    const dt = Math.min(60, now - last); last = now;
    const t = +S.value;
    // Más lento cerca del anillo, para alcanzar a verlo.
    pos = Math.min(+S.max, pos + dt / 1000 * (Math.abs(t - 112) < 6 ? 2.6 : 16));
    S.value = pos; draw();
    if (pos >= +S.max) stop(); else raf = requestAnimationFrame(step);
  }
  let pos = +S.value;
  function play() {
    pos = +S.value;
    if (pos >= +S.max - .5) pos = +S.min;
    B.textContent = 'Pausar'; last = performance.now(); raf = requestAnimationFrame(step);
  }
  B.addEventListener('click', () => { if (raf) stop(); else { if (!started) { started = true; S.value = S.min; } play(); } });
  S.addEventListener('input', () => { started = true; if (raf) stop(); draw(); });
  let started = false;
  draw();
  // Parte sola una vez, cuando entra en pantalla.
  if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const io = new IntersectionObserver(es => {
      if (es[0].isIntersecting) { io.disconnect(); if (!started) B.click(); }
    }, { threshold: .6 });
    io.observe(cv);
  }
})();
