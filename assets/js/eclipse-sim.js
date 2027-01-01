// =============================================================================
// ECLIPSE · SIMULADOR (página del eclipse y modo especial del mapa)
// Posición real de la Luna frente al Sol vista desde Puqueldón, con línea temporal.
//   LEMUY.eclSim.mount(caja, {size: [ancho, alto, radio], onTime(estado), auto})
// La línea temporal dedica más espacio al anillo: dura 5 minutos de un eclipse de tres
// horas y a escala real no se alcanzaría a ver. Las horas que muestra son las reales.
// Las manchas del Sol y la baja de luz son una recreación; el resto está calculado.
// =============================================================================
(function () {
  'use strict';
  const L = window.LEMUY = window.LEMUY || {}, K = L.ecl, Art = L.eclArt;
  if (!K || !Art) return;
  const EN = K.EN, T = K.T, MIN = 6e4;
  const TX = EN
    ? { play: 'Play', pause: 'Pause', back: 'Back 5 minutes', fwd: 'Forward 5 minutes', max: 'See maximum', time: 'Local time (Chile)', cov: 'Sun covered', alt: 'Sun altitude', dir: 'Direction', ring: 'Ring lasts', line: 'Eclipse time', view: 'Simulation of the Moon crossing the Sun, as seen through a solar filter',
        steps: ['Partial begins', 'Ring begins', 'Maximum', 'Ring ends', 'Partial ends'], up: 'above the horizon' }
    : { play: 'Reproducir', pause: 'Pausar', back: 'Retroceder 5 minutos', fwd: 'Avanzar 5 minutos', max: 'Ver momento máximo', time: 'Hora de Chile continental', cov: 'Sol cubierto', alt: 'Altura del Sol', dir: 'Dirección', ring: 'Dura el anillo', line: 'Hora del eclipse', view: 'Simulación de la Luna pasando frente al Sol, visto con filtro solar',
        steps: ['Inicio parcial', 'Inicio del anillo', 'Máximo', 'Fin del anillo', 'Fin parcial'], up: 'sobre el horizonte' };
  const KEYS = ['c1', 'c2', 'max', 'c3', 'c4'];
  // Tramos de la línea temporal: [posición 0–1000, instante]
  const SCALE = [[0, T.c1 - 5 * MIN], [50, T.c1], [290, T.c2], [500, T.max], [710, T.c3], [950, T.c4], [1000, T.c4 + 5 * MIN]];
  const conv = (v, a, b) => { let i = 1; while (i < SCALE.length - 1 && v > SCALE[i][a]) i++; const p = SCALE[i - 1], q = SCALE[i]; return p[b] + (Math.max(p[a], Math.min(q[a], v)) - p[a]) / (q[a] - p[a]) * (q[b] - p[b]); };
  const toMs = u => conv(u, 0, 1), toU = ms => conv(ms, 1, 0);
  const ico = { play: '<path d="M8 5.5v13l10.5-6.5z" fill="currentColor"/>', pause: '<path d="M7.5 5.5h3v13h-3zM13.5 5.5h3v13h-3z" fill="currentColor"/>', back: '<path d="M11 7l-5 5 5 5M18 7l-5 5 5 5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>', fwd: '<path d="M13 7l5 5-5 5M6 7l5 5-5 5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>' };
  const svg = k => `<svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">${ico[k]}</svg>`;
  let uid = 0;

  function mount(root, o = {}) {
    const [W, H, R] = o.size || [640, 400, 122], id = 'es' + (++uid), CX = W / 2, CY = o.cy || H * .45;
    root.classList.add('es');
    root.innerHTML = `
      <div class="es-v"><canvas role="img" aria-label="${TX.view}"></canvas></div>
      <div class="es-d">
        <p class="es-t"><b data-k="hm"></b><span data-k="phase"></span></p>
        <dl><div><dt>${TX.cov}</dt><dd data-k="cov"></dd></div><div><dt>${TX.alt}</dt><dd data-k="alt"></dd></div><div><dt>${TX.dir}</dt><dd><svg class="es-n" width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="9" fill="none" stroke="currentColor" opacity=".45"/><path data-k="needle" d="M10 2.5l3 8.5H7z" fill="#ffb347"/></svg><span data-k="az"></span></dd></div><div><dt>${TX.ring}</dt><dd>${K.len(K.astro.ring)}</dd></div></dl>
      </div>
      <div class="es-l">
        <label class="es-sr" for="${id}">${TX.line}</label>
        <div class="es-bar"><span class="es-ring" aria-hidden="true"></span><input type="range" id="${id}" min="0" max="1000" step="0.5" value="500"></div>
        <ol>${KEYS.map((k, i) => `<li style="left:${toU(T[k]) / 10}%"><button type="button" data-go="${k}"><b>${K.astro.labels[k]}</b><span>${TX.steps[i]}</span></button></li>`).join('')}</ol>
      </div>
      <div class="es-c">
        <button type="button" data-act="back" aria-label="${TX.back}" title="${TX.back}">${svg('back')}</button>
        <button type="button" data-act="play" class="es-p">${svg('play')}<span>${TX.play}</span></button>
        <button type="button" data-act="fwd" aria-label="${TX.fwd}" title="${TX.fwd}">${svg('fwd')}</button>
        <button type="button" data-act="max" class="es-m">${TX.max}</button>
      </div>`;
    const $ = k => root.querySelector(`[data-k=${k}]`), S = root.querySelector('input'), B = root.querySelector('.es-p'), cv = root.querySelector('canvas');
    const k = Math.min(2, Math.max(1, window.devicePixelRatio || 1)), g = cv.getContext('2d');
    cv.width = W * k; cv.height = H * k; cv.style.aspectRatio = `${W} / ${H}`; g.scale(k, k);
    const vis = Art.layer(W * k, H * k), vg = vis.getContext('2d'); vg.scale(k, k);
    const halos = [[W / 8, H / 8, .5], [W / 32, H / 32, .55]].map(([w, h, a]) => { const c = Art.layer(w, h); return [c, c.getContext('2d'), a]; });

    function picture(q) {
      const mx = CX + q.x * R, my = CY - q.y * R, mr = R * K.astro.ratio;
      vg.globalCompositeOperation = 'source-over'; vg.clearRect(0, 0, W, H); vg.drawImage(Art.sun(2 * R * k), CX - R, CY - R, 2 * R, 2 * R);
      // La Luna solo se nota donde tapa al Sol, como en la realidad
      vg.globalCompositeOperation = 'destination-out'; vg.beginPath(); vg.arc(mx, my, mr, 0, 7); vg.fill();
      g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.clearRect(0, 0, W, H); g.fillStyle = '#050608'; g.fillRect(0, 0, W, H);
      g.globalCompositeOperation = 'lighter'; g.imageSmoothingQuality = 'high';
      halos.forEach(([c, h, a]) => { h.clearRect(0, 0, c.width, c.height); h.imageSmoothingQuality = 'high'; h.drawImage(vis, 0, 0, c.width, c.height); g.globalAlpha = a; g.drawImage(c, 0, 0, W, H); });
      g.globalCompositeOperation = 'source-over'; g.save(); g.beginPath(); g.arc(CX, CY, R, 0, 7); g.clip(); g.globalAlpha = .7; g.fillStyle = '#050608'; g.beginPath(); g.arc(mx, my, mr, 0, 7); g.fill(); g.restore();
      g.globalAlpha = 1; g.drawImage(vis, 0, 0, W, H);
    }
    let ms = T.max, raf = 0, last = 0, touched = false;
    function draw() {
      const q = K.at(ms), hm = K.hm(ms), cov = `${K.pct(q.cov)} %`;
      picture(q);
      $('hm').textContent = hm; $('phase').textContent = q.phase; $('cov').textContent = cov;
      $('alt').textContent = `${Math.round(q.alt)}°`; $('az').textContent = `${K.dir(q.az)} (${Math.round(q.az)}°)`;
      $('needle').setAttribute('transform', `rotate(${q.az.toFixed(0)} 10 10)`);
      S.setAttribute('aria-valuetext', `${hm}, ${q.phase}, ${TX.cov.toLowerCase()}: ${cov}`);
      root.querySelectorAll('[data-go]').forEach(b => { if (Math.abs(ms - T[b.dataset.go]) < 4e3) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
      if (o.onTime) o.onTime(q, ms);
    }
    const label = on => { B.innerHTML = svg(on ? 'pause' : 'play') + `<span>${on ? TX.pause : TX.play}</span>`; };
    function stop() { cancelAnimationFrame(raf); raf = 0; label(false); }
    function set(t, keep) { touched = true; if (!keep) stop(); ms = Math.max(SCALE[0][1], Math.min(SCALE[6][1], t)); S.value = toU(ms); draw(); }
    function step(now) {
      const u = Math.min(1000, toU(ms) + Math.min(80, now - last) / 1000 * 28); last = now; // unos 36 s completo
      ms = toMs(u); S.value = u; draw();
      if (u >= 1000) stop(); else raf = requestAnimationFrame(step);
    }
    function play(from) { if (raf) return; touched = true; if (from !== undefined) ms = from; else if (toU(ms) >= 995) ms = toMs(0); label(true); last = performance.now(); raf = requestAnimationFrame(step); }
    // Lleva la simulación a un instante con un desplazamiento suave
    function glide(t) {
      stop(); touched = true; const a = toU(ms), b = toU(t), t0 = performance.now(), dur = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 700;
      const run = now => { const p = dur ? Math.min(1, Math.max(0, (now - t0) / dur)) : 1, e = 1 - Math.pow(1 - p, 3); ms = p >= 1 ? t : toMs(a + (b - a) * e); S.value = toU(ms); draw(); if (p < 1) raf = requestAnimationFrame(run); else raf = 0; };
      raf = requestAnimationFrame(run);
    }
    S.addEventListener('input', () => { touched = true; stop(); ms = toMs(+S.value); draw(); });
    S.addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 5, PageDown: -5 }[e.key]; if (d) { e.preventDefault(); set(ms + d * MIN); } });
    root.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.go) return glide(T[b.dataset.go]);
      const a = b.dataset.act;
      if (a === 'play') return raf ? stop() : play();
      if (a === 'max') return glide(T.max);
      if (a === 'back' || a === 'fwd') set(ms + (a === 'back' ? -5 : 5) * MIN);
    });
    draw();
    // Parte sola una vez, al quedar a la vista
    if (o.auto && 'IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const io = new IntersectionObserver(es => { if (es[0].isIntersecting) { io.disconnect(); if (!touched) play(toMs(0)); } }, { threshold: .6 });
      io.observe(cv);
    }
    return { play, stop, set, glide, get ms() { return ms; }, get playing() { return !!raf; }, state: () => K.at(ms) };
  }
  // Luz del paisaje: la vista se adapta, por eso no baja en proporción a la parte tapada
  const light = c => Math.pow(1 - c, .27);
  L.eclSim = { mount, light, toMs, toU };

  // Página del eclipse
  const box = document.getElementById('eclSim');
  if (box) {
    const land = document.getElementById('simL');
    let page = null;
    const open = () => page || (page = mount(box, { size: innerWidth < 700 ? [400, 300, 100] : [640, 400, 128], auto: true, onTime: q => {
      if (land) land.style.filter = `brightness(${light(q.cov).toFixed(3)}) saturate(${(1 - .35 * q.cov).toFixed(3)}) contrast(${(1 + .1 * q.cov).toFixed(3)})`;
    } }));
    // Se arma al acercarse a la pantalla (o si alguien lo pide): así no frena la carga de la portada
    Object.defineProperty(L.eclSim, 'page', { get: open });
    if ('IntersectionObserver' in window) { const io = new IntersectionObserver(es => { if (es.some(x => x.isIntersecting)) { io.disconnect(); open(); } }, { rootMargin: '500px' }); io.observe(box); } else open();
  }
})();
