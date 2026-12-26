// Pruebas del eclipse 2027: ubicación sobre el mapa, cuenta única, etapas, modo especial,
// lugares, bienvenida, simulador, página en dos idiomas y archivo de calendario.
// Uso:  node tests/eclipse.test.js              (requiere "playwright" y Chromium)
//       SIZE=390x844 node tests/eclipse.test.js (solo ese tamaño)
//       SIZE=paginas node tests/eclipse.test.js (solo las páginas y las etapas)
// Las fechas se simulan con ?fecha=, así que no dependen del día en que se corran.
'use strict';
const { chromium } = require('playwright');
const { serve } = require('./server');

let fails = 0, passes = 0;
const ok = (c, m) => { if (c) passes++; else { fails++; console.log('  ✗ ' + m); } };
const ONLY = process.env.SIZE;
const SIZES = [[360, 800], [390, 844], [412, 915], [768, 1024], [1366, 768], [1920, 1080], [2560, 1440]].map(([w, h]) => ({ name: `${w}x${h}`, w, h, phone: w <= 768 }));
const BEFORE = 'fecha=2026-12-26T12:00';

(async () => {
  const srv = await serve(), base = `http://localhost:${srv.address().port}`, browser = await chromium.launch();
  async function open(size, url, opt = {}) {
    const ctx = await browser.newContext({ viewport: { width: size.w, height: size.h }, isMobile: size.phone, hasTouch: size.phone, reducedMotion: opt.reduced ? 'reduce' : 'no-preference' });
    const p = await ctx.newPage(), errs = [];
    await p.route(/^https?:\/\/(?!localhost)/, r => r.abort());
    p.on('pageerror', e => errs.push(e.message));
    p.on('console', m => { if (m.type() === 'error' && !/net::|Failed to load/.test(m.text())) errs.push(m.text()); });
    await p.goto(`${base}/${url}`); await p.waitForTimeout(opt.wait || 1300);
    return { p, ctx, errs };
  }
  // Lo que toca el eclipse: tierra, rótulos y marcadores, controles
  const clash = m => {
    const el = document.getElementById('eclipseSky'), c = document.getElementById('mapCanvas').getBoundingClientRect(), k = m ? .5 : 1;
    const inv = m ? s2w : screenToWorld, out = [], co = m ? LEMUY_COAST_FULL : VEC.coast;
    const land = (x, y) => { let r = false; for (let i = 0, j = co.length - 2; i < co.length; j = i, i += 2) if ((co[i + 1] > y) !== (co[j + 1] > y) && x < (co[j] - co[i]) * (y - co[i + 1]) / (co[j + 1] - co[i + 1]) + co[i]) r = !r; return r; };
    const parts = [el.querySelector('.ek-d'), el.querySelector('.ek-t')].map(n => n.getBoundingClientRect());
    parts.forEach((r, i) => {
      if (r.left < c.left || r.top < c.top || r.right > c.right || r.bottom > Math.min(c.bottom, innerHeight)) out.push('fuera de pantalla');
      for (let x = r.left; x <= r.right; x += 6) for (let y = r.top; y <= r.bottom; y += 6) { const w = inv(x - c.left, y - c.top); if (land(w.x / k, w.y / k)) { out.push('tierra ' + i); x = 1e9; break; } }
      for (let x = r.left + 3; x < r.right; x += 14) for (let y = r.top + 3; y < r.bottom; y += 14) { const h = document.elementFromPoint(x, y); if (h && !el.contains(h) && h !== el) { out.push('tapado por ' + (h.id || h.className)); x = 1e9; break; } }
      if (!LEMUY.markers.free(m ? w2s : worldToScreen, [r.left - c.left, r.top - c.top, r.right - c.left, r.bottom - c.top])) out.push('rótulo o marcador');
    });
    return { cls: el.className, D: parts[0].width, out, href: el.getAttribute('href'), cx: (parts[0].left + parts[0].width / 2 - c.left) / c.width };
  };

  for (const size of SIZES) {
    if (ONLY && ONLY !== size.name) continue;
    console.log(`· ${size.name}`);
    const file = size.phone ? 'mobile.html' : 'index.html', kind = size.w < 600 ? 'phone' : size.phone ? 'tablet' : 'desktop';
    for (const hora of ['13:00', '23:00']) {
      const a = await open(size, `${file}?${BEFORE}&hora=${hora}`), r = await a.p.evaluate(clash, size.phone), [min, max] = await a.p.evaluate(k => LEMUY.eclipse.map.size[k], kind);
      ok(/is-full/.test(r.cls) && !r.out.length && r.href === '/eclipse-2027/', `${size.name} ${hora}: el eclipse está libre de tierra, rótulos y controles (${JSON.stringify(r)})`);
      ok(r.D >= min - .5 && r.D <= max + .5, `${size.name} ${hora}: diámetro entre ${min} y ${max} (${r.D})`);
      if (hora === '13:00') {
        // Se mueve con el mapa, se achica al acercarse y vuelve
        const z = await a.p.evaluate(async m => {
          const el = document.getElementById('eclipseSky'), wait = t => new Promise(f => setTimeout(f, t)), v = isleView(), out = {};
          const x0 = el.getBoundingClientRect().x; state.camX += m ? 40 : 80; drawMap(); out.moved = el.getBoundingClientRect().x < x0; state.camX -= m ? 40 : 80; drawMap(); await wait(300);
          flyTo(v.x, v.y, v.z * 3); await wait(2200); out.near = el.className; out.h = el.getBoundingClientRect().height;
          flyTo(v.x, v.y, v.z); await wait(2200); out.back = el.className; return out;
        }, size.phone);
        ok(z.moved && z.near === 'is-chip' && z.h >= 44 && /is-full/.test(z.back), `${size.name}: se achica al explorar y vuelve en la vista completa (${JSON.stringify(z)})`);
        // Con un filtro queda compacto
        const g = await open(size, `${file}?${BEFORE}&ver=comer`, { wait: 1800 }), f = await g.p.evaluate(() => document.getElementById('eclipseSky').className); await g.ctx.close();
        ok(/is-chip|is-off/.test(f), `${size.name}: con un filtro cede el espacio (${f})`);
      }
      ok(a.errs.length === 0, `${size.name}: sin errores ${a.errs.join(' | ')}`); await a.ctx.close();
    }
    // Modo especial
    const b = await open(size, `${file}?${BEFORE}`);
    const mode = await b.p.evaluate(async () => {
      const wait = t => new Promise(f => setTimeout(f, t)), q = s => document.querySelector(s), out = {}, v0 = { x: state.camX, z: state.zoom };
      q('#eclipseSky').click(); await wait(1500); const r = q('#eclMode').getBoundingClientRect();
      out.open = LEMUY.eclipseMap.active && !q('#eclMode').hidden && r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight + 1; out.url = location.search; out.play = /Pausar/.test(q('#eclMode .es-p').textContent);
      q('#eclMode [data-act=max]').click(); await wait(1000); out.max = q('#eclMode [data-k=hm]').textContent + ' ' + q('#eclMode [data-k=cov]').textContent;
      const lum = +/\d+/.exec(q('#eclTint').style.backgroundColor)[0]; out.lum = lum; q('#eclMode [data-act=fwd]').click(); out.fwd = q('#eclMode [data-k=hm]').textContent;
      q('[data-tab=lugares]').click(); await wait(100); out.spots = document.querySelectorAll('#eclSpots button').length; q('[data-spot=c_par7]').click(); await wait(900);
      out.more = /Chulchuy/.test(q('.es-spot.is-on').textContent); out.over = document.documentElement.scrollWidth - innerWidth;
      q('[data-route=c_par7]').click(); await wait(500); out.route = state.gpsDestId === 'c_par7';
      q('[data-close]').click(); await wait(1700); out.closed = q('#eclMode').hidden && !LEMUY.eclipseMap.active && Math.abs(state.zoom - v0.z) < .01 && Math.abs(state.camX - v0.x) < 3; out.url2 = location.search;
      return out;
    });
    ok(mode.open && mode.play && /ver=eclipse/.test(mode.url) && !/ver=/.test(mode.url2) && mode.closed, `${size.name}: el modo abre, reproduce y vuelve a la vista anterior (${JSON.stringify(mode)})`);
    ok(mode.max === '11:52 86 %' && mode.fwd === '11:57' && mode.lum > 110 && mode.lum < 190, `${size.name}: el simulador marca el máximo y baja la luz sin hacer noche`);
    ok(mode.spots === 8 && mode.more && mode.route && mode.over <= 1, `${size.name}: lugares con ficha y ruta desde Chulchuy`);
    ok(b.errs.length === 0, `${size.name}: modo sin errores ${b.errs.join(' | ')}`); await b.ctx.close();
    // Bienvenida: una vez, en su periodo, nunca con enlaces directos
    const c = await open(size, `${file}?fecha=2027-01-30T12:00`), seen = () => c.p.evaluate(() => !!document.getElementById('eclIntro'));
    const first = await seen(); await c.p.keyboard.press('Escape'); await c.p.waitForTimeout(600); const gone = !(await seen()); await c.p.reload(); await c.p.waitForTimeout(1000);
    ok(first && gone && !(await seen()), `${size.name}: la bienvenida aparece una vez y se omite con Escape`); await c.ctx.close();
    const d = await open(size, `${file}?fecha=2027-01-30T12:00&ver=comer`); ok(!(await d.p.evaluate(() => !!document.getElementById('eclIntro'))), `${size.name}: la bienvenida no interrumpe enlaces directos`); await d.ctx.close();
  }

  if (!ONLY || ONLY === 'paginas') {
    console.log('· páginas y etapas');
    const S = SIZES[1], W = SIZES[4];
    // La misma cuenta en el mapa y en la página, también a segundos de cambiar de minuto
    const txt = p => p.evaluate(() => [...document.querySelectorAll('[data-ecl-cd]')].map(x => x.getAttribute('aria-label')).join('|'));
    for (const f of ['2026-12-26T12:00:31', '2027-02-05T11:52:08', '2027-02-05T11:52:19']) {
      const r = []; for (const u of ['index.html', 'mobile.html', 'eclipse-2027/']) { const a = await open(u === 'index.html' ? W : S, `${u}?fecha=${f}`, { wait: 700 }); r.push((await txt(a.p)).replace(/, \d+ segundos?/, '')); await a.ctx.close(); }
      ok(r[0] && r.every(x => x === r[0]), `cuenta igual en todo el sitio con ${f} (${JSON.stringify(r)})`);
    }
    // Etapas
    const st = async (u, f) => { const a = await open(u === 'index.html' ? W : S, `${u}?fecha=${f}`); const r = await a.p.evaluate(() => ({ st: document.documentElement.dataset.eclipse, sky: !!document.getElementById('eclipseSky'), card: !!document.querySelector('#sbEclipse'), cd: (document.querySelector('[data-ecl-cd]') || {}).innerText || '', on: [...document.querySelectorAll('[data-ecl-when]')].filter(x => !x.hidden).map(x => x.className) })); ok(!a.errs.length, `${u} ${f}: sin errores ${a.errs.join(' | ')}`); await a.ctx.close(); return r; };
    let r = await st('index.html', '2027-02-05T20:00'); ok(r.st === 'antes' && /segundos/i.test(r.cd) && !/días/i.test(r.cd), `últimas 24 horas con segundos (${JSON.stringify(r)})`);
    r = await st('index.html', '2027-02-06T11:51'); ok(r.st === 'dia' && /Anillo de fuego/.test(r.cd) && /86 %/.test(r.cd) && /Estimación/.test(r.cd), `durante el eclipse muestra la fase (${JSON.stringify(r)})`);
    r = await st('index.html', '2027-02-10T12:00'); ok(r.st === 'despues' && r.sky && r.card && !/\d+\s+días/i.test(r.cd), `después ya no hay cuenta (${JSON.stringify(r)})`);
    r = await st('index.html', '2027-02-14T12:00'); ok(r.st === 'archivo' && !r.sky && !r.card, `a los 7 días se retiran los destacados (${JSON.stringify(r)})`);
    r = await st('mobile.html', '2027-02-14T12:00'); ok(r.st === 'archivo' && !r.sky, 'a los 7 días el celular vuelve a lo habitual');
    r = await st('eclipse-2027/', '2027-02-06T09:00'); ok(r.on.includes('ep-day') && !r.on.includes('ep-after'), `la página destaca el día (${r.on})`);
    r = await st('eclipse-2027/', '2027-03-01T09:00'); ok(r.on.includes('ep-after') && !r.on.includes('ep-day'), `la página queda como archivo (${r.on})`);
    // Página en ambos idiomas
    for (const size of SIZES) for (const u of ['eclipse-2027/', 'en/eclipse-2027/']) {
      const a = await open(size, `${u}?${BEFORE}`, { wait: 700 });
      const q = await a.p.evaluate(() => {
        const S = LEMUY.eclSim.page, T = LEMUY.ecl.T, out = {}; for (const [k, t] of [['a', T.c2 - 5e3], ['b', T.c2 + 5e3], ['c', T.c3 - 5e3], ['d', T.c3 + 5e3]]) { S.set(t); out[k] = S.state().ring; }
        const h = document.querySelector('.eh').getBoundingClientRect(), t = (() => { const r = document.createRange(); r.selectNodeContents(document.querySelector('.eh h1')); return r.getBoundingClientRect(); })(), s = document.querySelector('.eh-s').getBoundingClientRect(), g = document.querySelector('.eh-g').getBoundingClientRect(), R = s.width / 6, cx = s.x + s.width / 2, cy = s.y + s.height / 2;
        return { out, over: document.documentElement.scrollWidth - innerWidth, disc: cx - R > 0 && cx + R < innerWidth && cy - R > h.top, free: t.top > cy + R || t.right < cx - R, fit: g.bottom <= h.bottom && t.top > h.top, h1: document.querySelectorAll('h1').length, lang: document.documentElement.lang, alt: document.querySelectorAll('link[hreflang]').length };
      });
      ok(!q.out.a && q.out.b && q.out.c && !q.out.d, `${size.name} ${u}: el anillo solo se ve entre c2 y c3`);
      ok(q.over <= 1 && q.disc && q.free && q.fit && q.h1 === 1 && q.alt === 3, `${size.name} ${u}: portada completa y sin superposiciones (${JSON.stringify(q)})`);
      ok(a.errs.length === 0, `${size.name} ${u}: sin errores ${a.errs.join(' | ')}`); await a.ctx.close();
    }
    // Movimiento reducido: todo quieto y completo
    const m = await open(S, `mobile.html?${BEFORE}`, { reduced: true }); const same = await m.p.evaluate(async () => { const c = document.querySelector('#eclipseSky canvas'), a = c.toDataURL(); await new Promise(f => setTimeout(f, 900)); return a === c.toDataURL(); }); ok(same, 'con movimiento reducido el eclipse queda quieto'); await m.ctx.close();
    // Archivos de calendario
    const get = u => fetch(`${base}/${u}`).then(x => x.text());
    for (const u of ['eclipse-2027/eclipse-isla-lemuy-2027.ics', 'en/eclipse-2027/eclipse-isla-lemuy-2027.ics']) {
      const t = await get(u); ok(/DTSTART:20270206T132017Z\r\n/.test(t) && /DTEND:20270206T163154Z\r\n/.test(t) && /END:VCALENDAR\r\n$/.test(t) && t.split('\r\n').every(l => Buffer.byteLength(l) <= 75), `${u}: horario y formato`);
    }
  }
  await browser.close(); srv.close();
  console.log(`\n${passes} pruebas OK, ${fails} fallidas`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
