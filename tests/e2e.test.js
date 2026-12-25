// Pruebas de punta a punta del mapa (escritorio y celular).
// Uso:  node tests/e2e.test.js            (requiere el paquete "playwright" y Chromium)
//       SHOTS=dir node tests/e2e.test.js  (guarda capturas por tamaño de pantalla)
//       SIZE=390x844 node tests/e2e.test.js  (solo ese tamaño de pantalla)
//       PAGES=1 node tests/e2e.test.js  (solo enlaces compartidos, calendario y eclipse)
// Levanta un servidor estático propio; no necesita otras dependencias.
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.json': 'application/json', '.xml': 'application/xml', '.txt': 'text/plain' };
function serve() {
  return new Promise(res => {
    const srv = http.createServer((req, rsp) => {
      let f = decodeURIComponent(req.url.split('?')[0]);
      if (f.endsWith('/')) f += 'index.html';
      let fp = path.join(ROOT, f);
      if (!fp.startsWith(ROOT)) { rsp.writeHead(403); return rsp.end(); }
      if (!fs.existsSync(fp) && fs.existsSync(fp + '.html')) fp += '.html';
      if (!fs.existsSync(fp) || fs.statSync(fp).isDirectory()) {
        const nf = path.join(ROOT, '404.html');
        rsp.writeHead(404, { 'content-type': TYPES['.html'] });
        return rsp.end(fs.existsSync(nf) ? fs.readFileSync(nf) : 'no encontrado');
      }
      rsp.writeHead(200, { 'content-type': TYPES[path.extname(fp)] || 'application/octet-stream' });
      fs.createReadStream(fp).pipe(rsp);
    }).listen(0, () => res(srv));
  });
}

// El ícono del eclipse solo existe hasta el 6 de febrero de 2027 (hora de Chile).
const ECLIPSE_PAST = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Santiago' }).format(new Date()) > '2027-02-06';

let fails = 0, passes = 0;
function ok(cond, msg) { if (cond) { passes++; } else { fails++; console.log('  ✗ ' + msg); } }

const SIZES = [
  { name: '360x800', w: 360, h: 800, mobile: true },
  { name: '390x844', w: 390, h: 844, mobile: true },
  { name: '412x915', w: 412, h: 915, mobile: true },
  { name: '768x1024', w: 768, h: 1024, mobile: true },
  { name: '1366x768', w: 1366, h: 768, mobile: false },
  { name: '1920x1080', w: 1920, h: 1080, mobile: false }
];

// Datos que un usuario ya tenía guardados antes de esta versión: deben conservarse.
const LEGACY = {
  isladelemuy_visited_v1: JSON.stringify(['c_igl1', 'c_igl2']),
  isladelemuy_custom_v1: JSON.stringify([{ id: 'custom_1700000000000', cat: 'parques_miradores', name: 'Mi mirador secreto', x: 1500, y: 1500, lat: -42.62, lon: -73.64, region: 'Puqueldón', subType: 'Pin Personalizado', desc: 'Pin de prueba', phone: '', address: '', gmap: '', isCustom: true }])
};

async function page(browser, base, size, file, q) {
  const ctx = await browser.newContext({ viewport: { width: size.w, height: size.h }, isMobile: size.mobile, hasTouch: size.mobile, deviceScaleFactor: 1 });
  await ctx.addInitScript(legacy => { if (!sessionStorage.getItem('seeded')) { for (const k in legacy) localStorage.setItem(k, legacy[k]); sessionStorage.setItem('seeded', '1'); } }, LEGACY);
  const p = await ctx.newPage();
  await p.route(/wikimedia|wikipedia|open-meteo|eox\.at|googleapis|gstatic|tailwindcss/, r => r.abort());
  const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  p.on('console', m => { if (m.type() === 'error' && !/net::|Failed to load|ERR_/.test(m.text())) errs.push(m.text()); });
  await p.goto(`${base}/${file}${q || ''}`);
  if (/\.html$/.test(file)) await p.waitForFunction(() => window.LEMUY && LEMUY.app, null, { timeout: 15000 });
  await p.waitForTimeout(600);
  return { p, ctx, errs };
}

(async () => {
  const srv = await serve();
  const base = `http://localhost:${srv.address().port}`;
  const browser = await chromium.launch();
  const shots = process.env.SHOTS;

  for (const size of SIZES) {
    if (process.env.PAGES || (process.env.SIZE && process.env.SIZE !== size.name)) continue;
    // index.html redirige a mobile.html en pantallas chicas; probamos la página que corresponde.
    const file = size.mobile ? 'mobile.html' : 'index.html';
    console.log(`· ${size.name} (${file})`);
    const { p, ctx, errs } = await page(browser, base, size, file);

    // Datos históricos conservados
    const legacy = await p.evaluate(() => ({ visited: LEMUY.app.isVisited('c_igl1') && LEMUY.app.isVisited('c_igl2'), pin: !!LEMUY.app.byId('custom_1700000000000') }));
    ok(legacy.visited, `${size.name}: conserva lugares visitados guardados`);
    ok(legacy.pin, `${size.name}: conserva pines personalizados guardados`);

    // Sin desbordes horizontales
    const overflow = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    ok(overflow <= 1, `${size.name}: sin desborde horizontal (${overflow}px)`);

    // Próximas actividades: avanza con la fecha y desaparece al terminar la temporada
    const ev = await p.evaluate(() => {
      const t = s => { const d = document.createElement('div'); d.innerHTML = LEMUY.eventsUI.html(new Date(s), 3); return { txt: d.textContent, n: d.querySelectorAll('.ev-list li').length, ecl: !!d.querySelector('.ev-ecl') }; };
      return { a: t('2027-01-10T15:00:00Z'), b: t('2027-02-21T15:00:00Z'), last: t('2027-03-15T02:00:00Z'), end: t('2027-03-15T04:00:00Z') };
    });
    ok(ev.a.n === 3 && ev.a.ecl && /Chulchuy/.test(ev.a.txt), `${size.name}: portada muestra las próximas actividades y el eclipse`);
    ok(!ev.b.ecl && /Aldachildo.*Hoy/.test(ev.b.txt), `${size.name}: las actividades en curso dicen «Hoy» y el eclipse pasado no aparece`);
    ok(ev.last.n === 1 && ev.end.txt === '', `${size.name}: el bloque desaparece al terminar la temporada (hora de Chile)`);

    // Ícono del eclipse: a la vista, sin tapar lugares, y se mueve con el mapa
    const pin = await p.evaluate(m => {
      const el = document.getElementById('eclipsePin'); if (!el) return null;
      const r = el.getBoundingClientRect(), c = document.getElementById('mapCanvas').getBoundingClientRect(), f = m ? w2s : worldToScreen;
      const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
      const over = LEMUY.app.pois().filter(q => { const s = f(q.x, q.y), x = s.x + c.x, y = s.y + c.y; return x > r.left && x < r.right && y > r.top && y < r.bottom; }).length;
      const x0 = r.x; state.camX += 200; drawMap(); const moved = el.getBoundingClientRect().x < x0; state.camX -= 200; drawMap();
      return { href: el.getAttribute('href'), top: el.contains(hit), over, moved, h: r.height };
    }, size.mobile);
    if (ECLIPSE_PAST) ok(!pin, `${size.name}: el ícono del eclipse desaparece pasada la fecha`);
    else ok(pin && pin.href === '/eclipse-2027/' && pin.top && !pin.over && pin.moved && pin.h >= 44, `${size.name}: ícono del eclipse en el mapa (${JSON.stringify(pin)})`);

    // Buscador: casos críticos
    const res = await p.evaluate(() => {
      const eng = LEMUY.search.create({ sectors: LEMUY.sectors });
      const pois = LEMUY.app.pois();
      const top = q => (eng.search(q, pois).results[0] || {}).poi;
      return {
        cabanas: (top('cabanas') || {}).cat,
        comer: (top('comer') || {}).cat,
        barcaza: eng.search('barcaza', pois).intents.map(i => i.id),
        igl: (top('igelsia ichuac') || {}).id
      };
    });
    ok(res.cabanas === 'cabanas', `${size.name}: "cabanas" encuentra alojamiento`);
    ok(/restaurantes|gastronomia|comida/.test(res.comer || ''), `${size.name}: "comer" encuentra comida (${res.comer})`);
    ok(res.barcaza.includes('barcaza'), `${size.name}: "barcaza" detecta la intención`);
    ok(res.igl === 'c_igl1', `${size.name}: tolera errores de tipeo`);

    // Panel de barcazas
    await p.evaluate(m => m ? openYalMobModal(true) : toggleYalPanel(true), size.mobile);
    await p.waitForTimeout(300);
    const fy = await p.evaluate(() => { const b = document.querySelector('.fy'); return b ? b.innerText : ''; });
    ok(/Horario programado/.test(fy), `${size.name}: panel rotula el horario como programado`);
    ok(/Hacia Lemuy/.test(fy) && /Hacia Chiloé/.test(fy), `${size.name}: direcciones Hacia Lemuy / Hacia Chiloé`);
    ok(/posición estimada/i.test(fy), `${size.name}: naves rotuladas como posición estimada`);
    ok(!/en vivo|operando|tiempo real confirmado/i.test(fy), `${size.name}: el panel no afirma operación en vivo`);
    if (shots) await p.screenshot({ path: path.join(shots, `${size.name}-barcazas.png`) });
    await p.evaluate(m => m ? openYalMobModal(false) : toggleYalPanel(false), size.mobile);

    // Ruta recomendada
    await p.evaluate(() => LEMUY.explore.open('ruta', 'tres-iglesias'));
    await p.waitForTimeout(700);
    const tour = await p.evaluate(() => ({ open: LEMUY.explore.isOpen('ruta'), layer: !!(LEMUY.tourLayer.active && LEMUY.tourLayer.active.legs && LEMUY.tourLayer.active.legs.length) }));
    ok(tour.open, `${size.name}: abre la ruta`);
    ok(tour.layer, `${size.name}: dibuja la ruta en el mapa`);
    if (shots) await p.screenshot({ path: path.join(shots, `${size.name}-ruta.png`) });

    // Mi recorrido: copiar, reordenar y quitar
    await p.click('.lm-panel [data-act=copy]');
    await p.waitForTimeout(300);
    let trip = await p.evaluate(() => JSON.parse(localStorage.getItem('isladelemuy_trip_v1')).stops);
    ok(trip.length === 3, `${size.name}: copia la ruta a Mi recorrido`);
    const down = await p.$('.lm-panel [data-mv="0"][data-d="1"]');
    if (down) { await down.click(); await p.waitForTimeout(200); }
    const trip2 = await p.evaluate(() => JSON.parse(localStorage.getItem('isladelemuy_trip_v1')).stops);
    ok(down && trip2[0] === trip[1] && trip2[1] === trip[0], `${size.name}: reordena paradas`);
    await p.evaluate(() => LEMUY.explore.toggleTrip('c_igl3'));
    trip = await p.evaluate(() => JSON.parse(localStorage.getItem('isladelemuy_trip_v1')).stops);
    ok(trip.length === 2 && !trip.includes('c_igl3'), `${size.name}: quita una parada`);

    // Pasaporte: marcar visitado crea sello e insignia, sin borrar lo previo
    await p.evaluate(() => LEMUY.explore.close());
    await p.evaluate(() => LEMUY.app.select('c_igl3'));
    await p.waitForTimeout(500);
    await p.evaluate(m => m ? toggleVisited() : toggleSelectedVisited(), size.mobile);
    await p.waitForTimeout(300);
    const pp = await p.evaluate(() => ({
      visited: JSON.parse(localStorage.getItem('isladelemuy_visited_v1')),
      stamps: Object.keys(JSON.parse(localStorage.getItem('isladelemuy_stamps_v1') || '{}')),
      badge: LEMUY.explore.badgeProgress(LEMUY.badges.find(b => b.id === 'tres-iglesias')).done
    }));
    ok(pp.visited.includes('c_igl1') && pp.visited.includes('c_igl3'), `${size.name}: agrega visitado sin perder los anteriores`);
    ok(pp.stamps.includes('c_igl3'), `${size.name}: registra el sello con fecha`);
    ok(pp.badge, `${size.name}: desbloquea la insignia de las tres iglesias`);
    await p.evaluate(() => LEMUY.explore.open('pasaporte'));
    await p.waitForTimeout(300);
    const ptxt = await p.evaluate(() => document.querySelector('.lm-panel').innerText);
    ok(!/Cementerio|Animita/i.test(ptxt), `${size.name}: el pasaporte no exige lugares sensibles`);
    if (shots) await p.screenshot({ path: path.join(shots, `${size.name}-pasaporte.png`) });
    await p.evaluate(() => LEMUY.explore.close());

    // Ficha de lugar con acciones y lugares cercanos
    await p.evaluate(() => LEMUY.app.select('muni_13'));
    await p.waitForTimeout(500);
    const card = await p.evaluate(() => { const x = document.querySelector('.lm-cardx'); return x ? x.innerText : ''; });
    ok(/Cerca de aquí/i.test(card), `${size.name}: la ficha muestra lugares cercanos`);
    ok(/Compartir/.test(card), `${size.name}: la ficha tiene acción de compartir`);
    if (shots) await p.screenshot({ path: path.join(shots, `${size.name}-ficha.png`) });

    if (size.mobile) {
      // Barcaza y luego un lugar: los botones de la ficha vuelven a ser los del lugar
      const btn = await p.evaluate(() => {
        closeSheet(); openBoatSheet(getActiveFerryStates(performance.now())[0]);
        LEMUY.app.select('c_plz1'); document.getElementById('sheetVisBtn').click();
        return { vis: LEMUY.app.isVisited('c_plz1'), ferry: yalMobOpen, gmap: document.getElementById('sheetGmap').textContent };
      });
      ok(btn.vis && !btn.ferry && /Cómo llegar/.test(btn.gmap), `${size.name}: «Marcar visitado» funciona después de ver una barcaza`);

      // Explorar -> tema -> carrusel de resultados -> quitar filtro
      await p.evaluate(() => closeSheet());
      await p.click('#bottomNav [data-nav=explorar]');
      await p.waitForTimeout(300);
      const ex = await p.evaluate(() => document.querySelector('.lm-panel').innerText);
      ok(/Imperdibles/.test(ex) && /horario programado/i.test(ex), `${size.name}: Explorar muestra imperdibles y barcazas programadas`);
      if (shots) await p.screenshot({ path: path.join(shots, `${size.name}-explorar.png`) });
      await p.click('.lm-panel [data-quick=comer]');
      await p.waitForTimeout(400);
      const rail = await p.evaluate(() => ({ n: document.querySelectorAll('#rail [data-place]').length, m: LEMUY.app.pois().filter(x => x.cat === 'restaurantes').length }));
      ok(rail.n > 0 && rail.n === rail.m, `${size.name}: el carrusel lista los resultados del mapa (${rail.n}/${rail.m})`);
      if (shots) await p.screenshot({ path: path.join(shots, `${size.name}-carrusel.png`) });
      await p.click('#rail .rail-x');
      ok(await p.evaluate(() => document.getElementById('rail').hidden && !filtersActive()), `${size.name}: cerrar el carrusel quita el filtro`);

      // Ubicación: con permiso ordena por cercanía
      await ctx.grantPermissions(['geolocation']);
      await ctx.setGeolocation({ latitude: -42.6, longitude: -73.67 });
      await p.click('#locateBtn');
      await p.waitForTimeout(700);
      const me = await p.evaluate(() => { LEMUY.explore.open('explorar'); return { on: !!me && me.onIsland, near: document.querySelectorAll('.mx-list li').length }; });
      ok(me.on && me.near === 5, `${size.name}: «Cerca de ti» usa la ubicación`);
      await p.evaluate(() => LEMUY.explore.close());

      // Barcaza y clima no se pisan
      const strip = await p.evaluate(() => { const w = document.getElementById('wxMobPill'); w.innerHTML = '<span class="wx-temp">12°</span><span class="wx-wind">Ráfagas 88 km/h NO</span>'; w.hidden = false; const a = document.getElementById('yalMobSummary').getBoundingClientRect(), b = w.getBoundingClientRect(); return a.right <= b.left + 1; });
      ok(strip, `${size.name}: el clima no tapa la barcaza`);
    }

    ok(errs.length === 0, `${size.name}: sin errores de JavaScript ${errs.join(' | ')}`);
    await ctx.close();
  }

  // Enlaces compartidos
  if (!process.env.SIZE) {
    const size = SIZES[4];
    const a = await page(browser, base, size, 'index.html', '?ruta=miradores-playas');
    ok(await a.p.evaluate(() => LEMUY.explore.isOpen('ruta')), 'enlace ?ruta= abre la ruta');
    await a.ctx.close();
    const b = await page(browser, base, size, 'index.html', '?lugar=c_igl2');
    await b.p.waitForTimeout(400);
    ok(await b.p.evaluate(() => /Aldachildo/.test(document.getElementById('detailTitle').textContent)), 'enlace ?lugar= abre la ficha');
    await b.ctx.close();
    const c = await page(browser, base, SIZES[1], 'mobile.html', '?recorrido=c_igl1,c_igl2');
    await c.p.waitForTimeout(300);
    ok(await c.p.evaluate(() => LEMUY.explore.isOpen('recorrido') || (LEMUY.tourLayer.active && LEMUY.tourLayer.active.kind === 'trip')), 'enlace ?recorrido= carga el recorrido');
    await c.ctx.close();
  }

  // Calendario y eclipse
  for (const size of process.env.SIZE ? [] : [SIZES[1], SIZES[4]]) {
    const a = await page(browser, base, size, 'calendario-verano/', '');
    const n = await a.p.evaluate(() => ({ all: document.querySelectorAll('.evc').length, over: document.documentElement.scrollWidth - innerWidth }));
    await a.p.click('.fil [data-f=deporte]');
    const f = await a.p.evaluate(() => [...document.querySelectorAll('.evc')].filter(x => x.offsetParent).map(x => x.dataset.type));
    ok(n.all === 16 && n.over <= 1 && f.length === 1 && f[0] === 'deporte', `${size.name}: el calendario muestra 16 actividades y filtra por tipo`);
    ok(a.errs.length === 0, `${size.name}: calendario sin errores ${a.errs.join(' | ')}`);
    await a.ctx.close();
    const b = await page(browser, base, size, 'eclipse-2027/', '');
    const sim = await b.p.evaluate(() => {
      const s = document.getElementById('simS'), out = {};
      for (const t of [20, 60, 108.5, 112, 115.5, 211.9]) { s.value = t; s.dispatchEvent(new Event('input')); out[t] = document.getElementById('simP').textContent; }
      return { out, over: document.documentElement.scrollWidth - innerWidth };
    });
    ok(sim.out[112] === 'Anillo de fuego' && /%/.test(sim.out[60]) && /%/.test(sim.out[108.5]) && /%/.test(sim.out[115.5]) && sim.out[211.9] === 'Terminó' && sim.over <= 1,
      `${size.name}: la simulación muestra el anillo solo entre 11:49 y 11:55 (${JSON.stringify(sim.out)})`);
    ok(b.errs.length === 0, `${size.name}: eclipse sin errores ${b.errs.join(' | ')}`);
    await b.ctx.close();
  }

  await browser.close();
  srv.close();
  console.log(`\n${passes} pruebas OK, ${fails} fallidas`);
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
