// =============================================================================
// ECLIPSE · NÚCLEO (mapa, calendario y páginas del eclipse)
//   LEMUY.ecl.stage()      antes | dia | despues | archivo, según la fecha de Chile
//   LEMUY.ecl.countdown()  la única cuenta regresiva del sitio: al máximo en Puqueldón
//   LEMUY.ecl.at(ms)       Sol y Luna en un instante: posición, % cubierto, fase
//   LEMUY.ecl.on(fn)       avisa cada minuto (cada segundo en las últimas 24 horas)
// Los datos vienen de assets/data/eclipse.js (configuración) y eclipse-astro.js (cálculo).
// En cualquier página: [data-ecl-cd] se llena con la cuenta y [data-ecl-when="antes dia"]
// solo se muestra en esas etapas. <template data-ecl-tpl="dia"> se inserta al llegar la suya. ?fecha=2027-02-06T11:50 simula otro momento.
// =============================================================================
(function () {
  'use strict';
  const L = window.LEMUY = window.LEMUY || {}, C = L.eclipse, A = L.eclipseAstro;
  if (!C || !A) return;
  const EN = /^en/i.test(document.documentElement.lang || '');
  const T = {}; ['c1', 'c2', 'max', 'c3', 'c4'].forEach(k => { T[k] = Date.parse(A[k]); });
  const BASE = Date.parse(C.date + 'T10:00:00-03:00'), DAY = 864e5;
  const DAY0 = Date.parse(C.date + 'T00:00:00-03:00');

  // Reloj, con la opción de revisar otra fecha
  let shift = 0;
  try {
    const q = /^(\d{4}-\d\d-\d\d)(?:T(\d\d:\d\d(?::\d\d)?))?$/.exec(new URLSearchParams(location.search).get('fecha') || '');
    if (q) shift = Date.parse(`${q[1]}T${q[2] || '12:00'}${(q[2] || '').length === 8 ? '' : ':00'}-03:00`) - Date.now();
  } catch (_) {}
  const now = () => Date.now() + shift;

  const stage = (t = now()) => t < DAY0 ? 'antes' : t < DAY0 + DAY ? 'dia' : t < DAY0 + C.archiveDays * DAY ? 'despues' : 'archivo';

  const TX = EN
    ? { d: ['day', 'days'], h: ['hour', 'hours'], m: ['minute', 'minutes'], s: ['second', 'seconds'], left: 'to maximum eclipse', pre: 'Before the eclipse', part1: 'Partial phase', ring: 'Ring of fire', max: 'Maximum eclipse', part2: 'Partial phase', post: 'Eclipse over', cov: '% of the Sun covered', est: 'Astronomical estimate for Puqueldón', done: 'The eclipse of 6 February 2027 is over', dir: ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'] }
    : { d: ['día', 'días'], h: ['hora', 'horas'], m: ['minuto', 'minutos'], s: ['segundo', 'segundos'], left: 'para el máximo del eclipse', pre: 'Antes del eclipse', part1: 'Fase parcial', ring: 'Anillo de fuego', max: 'Máximo del eclipse', part2: 'Fase parcial', post: 'Eclipse terminado', cov: ' % del Sol cubierto', est: 'Estimación astronómica para Puqueldón', done: 'El eclipse del 6 de febrero de 2027 ya terminó', dir: ['norte', 'noreste', 'este', 'sureste', 'sur', 'suroeste', 'oeste', 'noroeste'] };

  // Fracción del disco solar tapada: área común de dos círculos. d en radios solares.
  function covered(d) {
    const r = A.ratio;
    if (d >= 1 + r) return 0;
    if (d <= 1 - r) return r * r;
    const a = Math.acos((d * d + 1 - r * r) / (2 * d)), b = Math.acos((d * d + r * r - 1) / (2 * d * r));
    return (a + r * r * b - .5 * Math.sqrt((1 + r - d) * (d + 1 - r) * (d - 1 + r) * (d + 1 + r))) / Math.PI;
  }
  // Interpolación cúbica entre las filas de la tabla (cada 5 minutos)
  function at(ms) {
    const P = A.path, m = Math.max(P[0][0], Math.min(P[P.length - 1][0], (ms - BASE) / 6e4));
    let i = 0; while (i < P.length - 2 && P[i + 1][0] <= m) i++;
    const p0 = P[Math.max(0, i - 1)], p1 = P[i], p2 = P[i + 1], p3 = P[Math.min(P.length - 1, i + 2)], t = (m - p1[0]) / (p2[0] - p1[0]);
    const f = k => .5 * (2 * p1[k] + (p2[k] - p0[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t * t + (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * t * t * t);
    const x = f(1), y = f(2), ring = ms >= T.c2 && ms <= T.c3, out = ms <= T.c1 || ms >= T.c4;
    let cov = out ? 0 : ring ? A.ratio * A.ratio : covered(Math.hypot(x, y));
    const key = ms < T.c1 ? 'pre' : ms < T.c2 ? 'part1' : ms <= T.c3 ? (Math.abs(ms - T.max) < 9e3 ? 'max' : 'ring') : ms < T.c4 ? 'part2' : 'post';
    return { x, y, alt: f(3), az: f(4), cov, ring, key, phase: TX[key] };
  }
  const clock = new Intl.DateTimeFormat('en-GB', { timeZone: 'America/Santiago', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' });
  const hms = ms => clock.format(ms), hm = ms => hms(ms).slice(0, 5);
  const dir = az => TX.dir[Math.round(az / 45) % 8];
  const pct = c => c > 0 && c < .01 ? 1 : Math.round(c * 100);
  const len = s => `${Math.floor(s / 60)} min ${String(s % 60).padStart(2, '0')} s`;

  // Cuenta regresiva. Siempre se redondea hacia abajo, igual en todo el sitio.
  function countdown(t = now()) {
    const ms = T.max - t;
    if (t >= T.c4) return { mode: 'fin' };
    if (t >= T.c1) return { mode: 'fase', at: at(t) };
    const s = Math.floor(ms / 1000), secs = ms < DAY;
    return { mode: 'cuenta', secs, d: Math.floor(s / 86400), h: Math.floor(s / 3600) % 24, m: Math.floor(s / 60) % 60, s: s % 60 };
  }
  const unit = (n, k) => `<span class="ec-u"><b>${n}</b><i>${TX[k][n === 1 ? 0 : 1]}</i></span>`;
  function html(c) {
    if (c.mode === 'cuenta') return (c.secs ? '' : unit(c.d, 'd')) + unit(c.h, 'h') + unit(c.m, 'm') + (c.secs ? unit(c.s, 's') : '');
    if (c.mode === 'fase') return `<span class="ec-f"><b>${c.at.phase}</b><i>${pct(c.at.cov)}${TX.cov}</i><small>${TX.est}</small></span>`;
    return `<span class="ec-f"><small>${TX.done}</small></span>`;
  }
  function text(c) {
    const u = (n, k) => `${n} ${TX[k][n === 1 ? 0 : 1]}`;
    if (c.mode === 'cuenta') return `${(c.secs ? [u(c.h, 'h'), u(c.m, 'm')] : [u(c.d, 'd'), u(c.h, 'h'), u(c.m, 'm')]).join(', ')} ${TX.left}`;
    return c.mode === 'fase' ? `${c.at.phase}, ${pct(c.at.cov)}${TX.cov}. ${TX.est}` : TX.done;
  }

  // Un solo reloj para todo: despierta justo cuando cambia el número que se muestra
  const subs = []; let timer = 0, last = '';
  function tick() {
    clearTimeout(timer);
    const t = now(), c = countdown(t), st = stage(t), left = T.max - t;
    if (st !== last) { last = st; applyStage(st); }
    document.querySelectorAll('[data-ecl-cd]').forEach(el => {
      const h = html(c); if (el.innerHTML !== h) el.innerHTML = h;
      el.setAttribute('role', 'timer'); el.setAttribute('aria-label', text(c)); el.hidden = false; el.dataset.mode = c.mode;
    });
    subs.forEach(fn => fn(c, st));
    const unitMs = c.mode === 'cuenta' ? (c.secs ? 1000 : 60000) : c.mode === 'fase' ? 5000 : 60000;
    const wait = c.mode === 'cuenta' ? ((left % unitMs) + unitMs) % unitMs : unitMs;
    timer = setTimeout(tick, Math.max(30, wait + 15));
  }
  function applyStage(st) {
    document.documentElement.dataset.eclipse = st;
    // Avisos de una sola etapa (<template data-ecl-tpl="dia">): entran a la página cuando les toca
    document.querySelectorAll('template[data-ecl-tpl]').forEach(t => {
      if (!t.dataset.eclTpl.split(' ').includes(st)) return;
      const n = t.content.firstElementChild.cloneNode(true); n.dataset.eclWhen = t.dataset.eclTpl; t.replaceWith(n);
    });
    document.querySelectorAll('[data-ecl-when]').forEach(el => { el.hidden = !el.dataset.eclWhen.split(' ').includes(st); });
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) tick(); });

  L.ecl = {
    cfg: C, astro: A, T, EN, TX, now, stage, at, covered, countdown, html, text, hm, hms, dir, pct, len, tick,
    simulated: shift !== 0,
    // ¿Siguen encendidos los destacados temporales?
    live: (t) => C.enabled && stage(t) !== 'archivo',
    on(fn) { subs.push(fn); fn(countdown(), stage()); }
  };
  tick();
})();
