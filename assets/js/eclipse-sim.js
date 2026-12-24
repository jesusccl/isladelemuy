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
  const W = 640, H = 400, R = 92, CX = W / 2, CY = 178;
  const k = Math.min(3, Math.max(1, window.devicePixelRatio || 1));
  cv.width = W * k; cv.height = H * k; g.scale(k, k);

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
  const mix = (a, b, f) => `rgb(${a.map((x, i) => Math.round(x + (b[i] - x) * f)).join()})`;

  function draw() {
    const t = +S.value, [x, y] = at(t), d = Math.hypot(x, y), c = covered(d), f = Math.pow(c, 2.2);
    const sky = g.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, mix([70, 140, 190], [26, 44, 78], f)); sky.addColorStop(1, mix([170, 212, 228], [92, 116, 140], f));
    g.fillStyle = sky; g.fillRect(0, 0, W, H);
    const glow = g.createRadialGradient(CX, CY, R * .9, CX, CY, R * 2.1);
    glow.addColorStop(0, `rgba(255,214,130,${.75 - .3 * f})`); glow.addColorStop(1, 'rgba(255,214,130,0)');
    g.fillStyle = glow; g.fillRect(0, 0, W, H);
    // Luna recortada al disco solar: fuera del Sol no se ve, como en la realidad.
    g.save(); g.beginPath(); g.arc(CX, CY, R, 0, 7); g.clip();
    g.fillStyle = '#ffc24d'; g.fillRect(CX - R, CY - R, 2 * R, 2 * R);
    g.fillStyle = mix([52, 78, 104], [18, 26, 44], f);
    g.beginPath(); g.arc(CX + x * R, CY - y * R, R * D.ratio, 0, 7); g.fill(); g.restore();
    g.fillStyle = mix([47, 106, 84], [16, 40, 44], f);
    g.beginPath(); g.moveTo(0, 352); g.bezierCurveTo(130, 304, 230, 362, 350, 334); g.bezierCurveTo(460, 310, 560, 346, W, 322); g.lineTo(W, H); g.lineTo(0, H); g.fill();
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
