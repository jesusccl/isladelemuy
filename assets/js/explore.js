// =============================================================================
// EXPLORACIÓN: accesos rápidos, rutas turísticas, mi recorrido, pasaporte e
// insignias, sugerencias de corrección. Compartido por escritorio y celular.
//
// Cada mapa registra LEMUY.registerApp({...}) con:
//   mobile, pois(), byId(id), isVisited(id), setVisited(id, on), select(id),
//   fit(pois), route(a, b) -> {points,start,end,km,driveMin}, redraw(),
//   openFerry(), applyIntent(intentId)
// El mapa llama LEMUY.tourLayer.draw(ctx, w2s, zoom) en su ciclo de dibujo.
// Todo se guarda en localStorage (sin registro). Las claves históricas de
// visitados y pines personales no se modifican.
// =============================================================================
(function () {
  'use strict';
  const L = window.LEMUY = window.LEMUY || {};
  const S = L.store;
  const { esc } = L.util;
  const app = () => L.app;

  // ------------------------------------------------------------------ íconos
  const I = {
    food: '<path d="M7 3v8a2 2 0 0 0 2 2v8M11 3v8M7 7h4M17 3c-1.7 0-3 2.2-3 5s1.3 4 3 4v9"/>',
    bed: '<path d="M3 18V7M3 14h18v4M21 14v-2a3 3 0 0 0-3-3h-7v5"/><circle cx="7" cy="11" r="1.6"/>',
    visit: '<path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
    church: '<path d="M12 2v5M9.5 4.5h5M5 21V11l7-4 7 4v10M9 21v-5h6v5"/>',
    unesco: '<path d="M12 2v5M9.5 4.5h5M5 21V11l7-4 7 4v10M9 21v-5h6v5"/><path d="M3 21h18"/>',
    view: '<path d="M2 18l6-8 4 5 3-4 7 7"/><circle cx="16" cy="6" r="2"/>',
    ferry: '<path d="M2 20c2 1 4 1 6 0s4-1 6 0 4 1 6 0"/><path d="M4 17l-1-5h18l-1 5"/><path d="M7 12V7h10v5M12 7V4"/>',
    services: '<path d="M3 21h18M4 10h16M5 6l7-3 7 3M6 10v8M10 10v8M14 10v8M18 10v8"/>',
    sos: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="M12 8v8M8 12h8"/>',
    route: '<circle cx="6" cy="19" r="2"/><circle cx="18" cy="5" r="2"/><path d="M8 19h8.5a3.5 3.5 0 0 0 0-7h-9a3.5 3.5 0 0 1 0-7H16"/>',
    forest: '<path d="M12 3l5 7h-3l4 6H6l4-6H7z"/><path d="M12 16v5"/>',
    myth: '<path d="M12 3c-4 0-7 3-7 7 0 3 2 5 2 8h10c0-3 2-5 2-8 0-4-3-7-7-7z"/><circle cx="9.5" cy="10" r="1"/><circle cx="14.5" cy="10" r="1"/>',
    family: '<circle cx="8" cy="6" r="2.5"/><circle cx="16.5" cy="8" r="2"/><path d="M4 21v-6a4 4 0 0 1 8 0v6M13 21v-4a3.5 3.5 0 0 1 7 0v4"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    camera: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
    anchor: '<circle cx="12" cy="5" r="2"/><path d="M12 7v14M5 12H3a9 9 0 0 0 18 0h-2M8 10h8"/>',
    compass: '<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>',
    peninsula: '<path d="M3 12c3-1 4-5 8-5s5 4 8 3M5 17c2 0 3-2 6-2s4 2 8 2"/>',
    star: '<path d="M12 3l2.8 5.8 6.2.9-4.5 4.4 1 6.2L12 17.4l-5.5 2.9 1-6.2L3 9.7l6.2-.9z"/>',
    passport: '<rect x="5" y="3" width="14" height="18" rx="2"/><circle cx="12" cy="11" r="3"/><path d="M9 17h6"/>',
    heart: '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',
    close: '<path d="M18 6L6 18M6 6l12 12"/>',
    up: '<path d="M6 15l6-6 6 6"/>', down: '<path d="M6 9l6 6 6-6"/>', trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
    share: '<circle cx="18" cy="5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="19" r="2.5"/><path d="M8.2 10.8l7.6-4.3M8.2 13.2l7.6 4.3"/>',
    map: '<path d="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2z"/><path d="M9 4v14M15 6v14"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/>',
    phone: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/>',
    chat: '<path d="M4 20l1.5-4A8 8 0 1 1 9 19z"/>',
    tools: '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.8-3.8a6 6 0 0 1-7.9 7.9l-6.9 6.9a2.1 2.1 0 0 1-3-3l6.9-6.9a6 6 0 0 1 7.9-7.9z"/>',
    layers: '<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 13l9 5 9-5"/>'
  };
  const svg = (name, size = 16, sw = 2) => `<svg class="lm-ico" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[name] || I.visit}</svg>`;

  // ------------------------------------------------------------ accesos rápidos
  const QUICK = [
    { id: 'comer', label: 'Dónde comer', icon: 'food', intent: 'comer', color: '#b65c38' },
    { id: 'dormir', label: 'Dónde dormir', icon: 'bed', intent: 'dormir', color: '#285b70' },
    { id: 'visitar', label: 'Qué visitar', icon: 'visit', intent: 'visitar', color: '#346b46' },
    { id: 'iglesias', label: 'Iglesias UNESCO', icon: 'church', intent: 'iglesias', color: '#a77b35' },
    { id: 'miradores', label: 'Playas y miradores', icon: 'view', intent: 'miradores', color: '#346b46' },
    { id: 'barcazas', label: 'Barcazas', icon: 'ferry', action: 'ferry', color: '#246e88' },
    { id: 'servicios', label: 'Servicios', icon: 'services', intent: 'servicios', color: '#536571' },
    { id: 'emergencias', label: 'Emergencias', icon: 'sos', action: 'sos', color: '#b33a3a' },
    { id: 'rutas', label: 'Rutas turísticas', icon: 'route', action: 'tours', color: '#856344' }
  ];
  function quickChipsHtml(cls) {
    return QUICK.map(q => `<button type="button" class="lm-chip ${cls || ''}" data-quick="${q.id}" title="${esc(q.label)}"><span class="lm-chip-ico" style="--c:${q.color}">${svg(q.icon, 15, 2.2)}</span><span>${esc(q.label)}</span></button>`).join('');
  }
  // Portada del panel: cuatro entradas ilustradas y el resto como enlaces de texto
  const MAIN = [['iglesias', 'ichuac'], ['miradores', 'mirador'], ['comer', 'fogon'], ['dormir', 'cabana']];
  function quickHomeHtml() {
    const by = id => QUICK.find(q => q.id === id), main = MAIN.map(m => m[0]);
    return `<div class="qh">${MAIN.map(([id, art]) => `<button type="button" class="qh-c" data-quick="${id}">${L.illus.svg(art, 62)}<span>${esc(by(id).label)}</span></button>`).join('')}</div>
      <p class="qh-l">${QUICK.filter(q => !main.includes(q.id)).map(q => `<button type="button" data-quick="${q.id}">${esc(q.label)}</button>`).join('')}</p>`;
  }
  function runQuick(id) {
    const q = QUICK.find(x => x.id === id);
    if (!q || !app()) return;
    if (q.action === 'ferry') return app().openFerry();
    if (q.action === 'tours') return open('rutas');
    if (q.action === 'sos') { app().applyIntent('emergencias'); open('emergencias'); return app().fit(app().pois().filter(p => p.cat === 'salud_emergencias')); } // con el panel ya abierto, para que no tape ninguno
    app().applyIntent(q.intent);
  }
  function bindQuick(root) {
    root.querySelectorAll('[data-quick]').forEach(b => b.addEventListener('click', () => runQuick(b.dataset.quick)));
  }

  // ------------------------------------------------------------ capa de ruta
  const tourLayer = {
    active: null, // {kind:'tour'|'trip', id, name, color, stops:[poi], legs:[route|null], km, min}
    draw(c, w2s, zoom) {
      const a = this.active;
      if (!a || !a.stops.length) return;
      c.save();
      c.lineJoin = 'round'; c.lineCap = 'round';
      const wOut = zoom > 1.2 ? 9 : 7, wIn = zoom > 1.2 ? 5 : 4;
      a.legs.forEach((leg, i) => {
        const A = a.stops[i], B = a.stops[i + 1];
        if (!B) return;
        c.beginPath();
        if (leg && leg.points && leg.points.length) {
          const s = w2s(leg.start[0], leg.start[1]); c.moveTo(s.x, s.y);
          leg.points.forEach(([x, y]) => { const p = w2s(x, y); c.lineTo(p.x, p.y); });
          const e = w2s(leg.end[0], leg.end[1]); c.lineTo(e.x, e.y);
          c.setLineDash([]);
        } else {
          // Sin camino conocido: se marca discontinuo (no es un trazado real)
          const s = w2s(A.x, A.y), e = w2s(B.x, B.y); c.moveTo(s.x, s.y); c.lineTo(e.x, e.y);
          c.setLineDash([6, 8]);
        }
        c.strokeStyle = '#fbf3df'; c.lineWidth = wOut; c.stroke();
        c.strokeStyle = a.color || '#7c3aed'; c.lineWidth = wIn; c.stroke();
      });
      c.restore();
    },
    // Números de parada: se dibujan después de los íconos para que nada los tape
    drawStops(c, w2s, zoom) {
      const a = this.active;
      if (!a) return;
      c.save();
      const r = zoom > 1.2 ? 13 : 11;
      a.stops.forEach((p, i) => {
        const s = w2s(p.x, p.y);
        s.x -= 26; s.y += r + 14; // a un costado, a los pies de la ilustración
        c.beginPath(); c.arc(s.x, s.y - r - 12, r, 0, Math.PI * 2);
        c.fillStyle = a.color || '#9a5b2b'; c.fill();
        c.lineWidth = 2; c.strokeStyle = '#fbf3df'; c.stroke();
        c.fillStyle = '#fffaf0'; c.font = `700 ${r}px Outfit, system-ui, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillText(String(i + 1), s.x, s.y - r - 11.5);
      });
      c.restore();
    }
  };

  // Foto panorámica de cada ruta (assets/data/routes.js): propia (img) o del catálogo (photo)
  function tourPhoto(t, small) {
    if (t.img) return { url: t.img, credit: t.imgCredit || '', cap: t.caption || '' };
    const u = L.photos.pool[t.photo], c = L.photos.credits[t.photo];
    if (!u) return null;
    const pd = c && /public domain|dominio p/i.test(c[1]);
    return { url: small ? u.replace(/\/\d+px-/, '/330px-') : u, credit: c ? (pd ? 'Dominio público' : `${c[0]} · ${c[1]}`) : '', page: c && c[2], cap: t.caption || '' };
  }
  function tourImg(t, cls, small) {
    const ph = tourPhoto(t, small), p = app() && app().byId(t.stops[0]);
    return `<span class="rt-ph ${cls || ''}"><span class="rt-alt">${p ? L.illus.svg(L.illus.keyOf(p), 84) : ''}</span>${ph ? `<img src="${esc(ph.url)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="this.remove()">${small ? '' : `<span class="rt-cr">${esc([ph.cap, ph.credit].filter(Boolean).join(' · '))}</span>`}` : ''}</span>`;
  }
  const _facts = {};
  function tourFacts(t) {
    if (!_facts[t.id]) { const st = t.stops.map(id => app().byId(id)).filter(Boolean), r = computeLegs(st); _facts[t.id] = { n: st.length, km: r.km, min: r.min }; }
    return _facts[t.id];
  }
  // Tarjeta con panorámica, duración, distancia y paradas
  function tourCardHtml(t, small) {
    const f = tourFacts(t);
    return `<button type="button" class="rt ${small ? 'rt-s' : ''}" data-open="ruta" data-arg="${esc(t.id)}">${tourImg(t, '', small)}
      <span class="rt-t"><b>${esc(t.name)}</b><small>${esc(t.duration)} · ${fmtKm(f.km)} km · ${f.n} paradas${S.toursDone[t.id] ? ' · <span class="lm-ok">Completada</span>' : ''}</small>${small ? '' : `<span class="rt-x">${esc(t.summary)}</span>`}</span></button>`;
  }

  function computeLegs(stops) {
    const legs = []; let km = 0, min = 0;
    for (let i = 0; i < stops.length - 1; i++) {
      let r = null;
      try { r = app().route(stops[i], stops[i + 1]); } catch (_) { r = null; }
      legs.push(r);
      if (r) { km += r.km; min += r.driveMin; }
    }
    return { legs, km, min };
  }

  function showOnMap(kind, id, name, color, ids) {
    const stops = ids.map(x => app().byId(x)).filter(Boolean);
    if (stops.length < 1) { tourLayer.active = null; app().redraw(); return null; }
    const { legs, km, min } = computeLegs(stops);
    tourLayer.active = { kind, id, name, color, stops, legs, km, min };
    app().fit(stops);
    app().redraw();
    return tourLayer.active;
  }
  function clearMap() { tourLayer.active = null; app() && app().redraw(); }

  const fmtKm = km => km < 10 ? km.toFixed(1).replace('.', ',') : Math.round(km);
  const fmtMin = m => { m = Math.round(m); return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60 ? (m % 60) + ' min' : ''}`.trim(); };

  // ---------------------------------------------------------------- pasaporte
  const BADGES_SEEN = 'isladelemuy_badges_v1';
  function passportPlaces() { return app().pois().filter(L.isPassportPlace); }
  function visitedPassport() { return passportPlaces().filter(p => app().isVisited(p.id)); }
  function badgeProgress(b) {
    const r = b.rule || {};
    const vis = visitedPassport();
    let have = 0, need = r.count || 1;
    if (r.type === 'count') have = vis.length;
    else if (r.type === 'cats') have = vis.filter(p => r.cats.includes(p.cat)).length;
    else if (r.type === 'places') { need = r.count || r.places.length; have = r.places.filter(id => app().isVisited(id)).length; }
    else if (r.type === 'sector') have = vis.filter(p => p.sector === r.sector).length;
    else if (r.type === 'sectors') have = new Set(vis.map(p => p.sector)).size;
    else if (r.type === 'tour') { need = 1; have = S.toursDone[r.tour] ? 1 : 0; }
    else if (r.type === 'badges') have = (L.badges || []).filter(x => x !== b && x.rule.type !== 'badges' && badgeProgress(x).done).length;
    return { have: Math.min(have, need), need, done: have >= need };
  }
  function unlockedBadges() { return (L.badges || []).filter(b => badgeProgress(b).done); }
  // Avisa insignias nuevas (comparando con las ya mostradas)
  function checkBadges(silent) {
    if (!app()) return;
    const seen = new Set(S.load(BADGES_SEEN, []));
    const now = unlockedBadges();
    const fresh = now.filter(b => !seen.has(b.id));
    S.save(BADGES_SEEN, now.map(b => b.id));
    if (!silent) fresh.forEach((b, i) => setTimeout(() => toast(`Insignia desbloqueada: ${b.name}`, b.icon, b.color), 400 + i * 1600));
  }

  // ------------------------------------------------------------------ avisos
  function toast(msg, icon, color) {
    let host = document.getElementById('lmToasts');
    if (!host) { host = document.createElement('div'); host.id = 'lmToasts'; host.className = 'lm-toasts'; host.setAttribute('aria-live', 'polite'); document.body.appendChild(host); }
    const t = document.createElement('div');
    t.className = 'lm-toast';
    t.innerHTML = `${icon ? `<span class="lm-toast-ico" style="background:${color || 'var(--lm-accent)'}">${svg(icon, 15, 2.2)}</span>` : ''}<span>${esc(msg)}</span>`;
    host.appendChild(t);
    setTimeout(() => t.classList.add('out'), 3200);
    setTimeout(() => t.remove(), 3700);
  }

  async function shareLink(url, title, text) {
    try {
      if (navigator.share) { await navigator.share({ url, title, text }); return; }
    } catch (e) { if (e && e.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(url); toast('Enlace copiado'); }
    catch (_) { window.prompt('Copia este enlace:', url); }
  }
  const siteUrl = () => (location.origin && location.origin.startsWith('http') ? location.origin : 'https://isladelemuy.cl') + '/';

  // ------------------------------------------------------------------- panel
  let panel = null, current = null, lastFocus = null;
  function ensurePanel() {
    if (panel) return panel;
    panel = document.createElement('section');
    panel.className = 'lm-panel';
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-modal', 'false');
    panel.setAttribute('aria-labelledby', 'lmPanelTitle');
    panel.hidden = true;
    panel.innerHTML = `<div class="lm-panel-grab" aria-hidden="true"></div>
      <header class="lm-panel-head"><button type="button" class="lm-icon-btn lm-back" aria-label="Volver" hidden>${svg('up', 18)}</button>
      <h2 id="lmPanelTitle" class="lm-panel-title"></h2>
      <button type="button" class="lm-icon-btn lm-min" aria-label="Minimizar panel" title="Minimizar">${svg('down', 18)}</button>
      <button type="button" class="lm-icon-btn lm-close" aria-label="Cerrar panel" title="Cerrar (Esc)">${svg('close', 18)}</button></header>
      <div class="lm-panel-body"></div>`;
    document.body.appendChild(panel);
    panel.querySelector('.lm-close').addEventListener('click', close);
    panel.querySelector('.lm-back').addEventListener('click', () => current && current.back && open(current.back));
    const minBtn = panel.querySelector('.lm-min');
    minBtn.addEventListener('click', () => setMin(!panel.classList.contains('is-min')));
    panel.querySelector('.lm-panel-grab').addEventListener('click', () => setMin(!panel.classList.contains('is-min')));
    panel.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); close(); } });
    // Gesto: deslizar el asa hacia abajo minimiza, hacia arriba expande (solo celular)
    let y0 = null;
    const head = panel.querySelector('.lm-panel-head');
    [head, panel.querySelector('.lm-panel-grab')].forEach(el => {
      el.addEventListener('touchstart', e => { y0 = e.touches[0].clientY; }, { passive: true });
      el.addEventListener('touchend', e => {
        if (y0 === null) return;
        const dy = e.changedTouches[0].clientY - y0; y0 = null;
        if (dy > 40) setMin(true); else if (dy < -40) setMin(false);
      }, { passive: true });
    });
    return panel;
  }
  function setMin(on) {
    panel.classList.toggle('is-min', on);
    const b = panel.querySelector('.lm-min');
    b.setAttribute('aria-label', on ? 'Expandir panel' : 'Minimizar panel');
    b.innerHTML = svg(on ? 'up' : 'down', 18);
  }
  function close() {
    if (!panel || panel.hidden) return;
    panel.hidden = true; current = null;
    document.body.classList.remove('lm-panel-open');
    S.emit('panel', null);
    if (lastFocus && lastFocus.focus) try { lastFocus.focus(); } catch (_) {}
  }
  function isOpen(view) { return !!(panel && !panel.hidden && current && (!view || current.view === view)); }

  function open(view, arg) {
    if (!app()) return;
    if (guide) endGuide(false);
    ensurePanel();
    if (panel.hidden) lastFocus = document.activeElement;
    const v = VIEWS[view];
    if (!v) return;
    // El panel se muestra antes de armar la vista: el encuadre del mapa descuenta su ancho
    panel.dataset.view = view;
    panel.hidden = false;
    const res = v(arg) || {};
    current = { view, arg, back: res.back || null };
    panel.querySelector('#lmPanelTitle').textContent = res.title || '';
    panel.querySelector('.lm-back').hidden = !res.back;
    const body = panel.querySelector('.lm-panel-body');
    body.innerHTML = res.html || '';
    body.scrollTop = 0;
    setMin(false);
    document.body.classList.add('lm-panel-open');
    if (res.bind) res.bind(body);
    body.querySelectorAll('[data-open]').forEach(b => b.addEventListener('click', () => open(b.dataset.open, b.dataset.arg)));
    body.querySelectorAll('[data-place]').forEach(b => b.addEventListener('click', () => { app().select(b.dataset.place); if (app().mobile) setMin(true); }));
    S.emit('panel', view);
    setTimeout(() => { const t = panel.querySelector('.lm-panel-title'); t.setAttribute('tabindex', '-1'); t.focus({ preventScroll: true }); }, 30);
  }
  function refresh() { if (isOpen()) { const b = panel.querySelector('.lm-panel-body'); const st = b.scrollTop; open(current.view, current.arg); b.scrollTop = st; } }

  // ------------------------------------------------------------------- vistas
  function stopRow(p, i, extra) {
    const c = L.catMap[p.cat] || {}, x = extra || {};
    const vis = app().isVisited(p.id);
    const go = x.leg !== undefined ? `<li class="lm-leg">${x.leg ? `${fmtKm(x.leg.km)} km · ${fmtMin(x.leg.driveMin)} en auto` : 'Tramo sin camino registrado'}</li>` : '';
    return `<li class="lm-stop"><button type="button" class="lm-stop-main" data-place="${esc(p.id)}"><span class="lm-stop-art" style="--c:${esc(x.color || c.color)}">${L.picto.svg(p, 54)}<i>${i + 1}</i></span>
      <span><span class="lm-stop-name">${esc(p.name)}</span><span class="lm-stop-sub">${esc(p.sector)} · ${esc(c.short || '')}${vis ? ' · <b class="lm-ok">Visitado</b>' : ''}</span></span></button>
      ${x.controls || ''}</li>${go}`;
  }
  const legOf = (a, i) => i < a.stops.length - 1 ? a.legs[i] || null : undefined;

  // --------------------------------------------- guía parada a parada
  // Barra breve que lleva la cámara de una parada a la siguiente.
  let guide = null;
  function startGuide(back) {
    const a = tourLayer.active;
    if (!a || !a.stops.length) return;
    close();
    guide = { a, back, i: 0, el: document.createElement('div') };
    guide.el.className = 'gd'; guide.el.setAttribute('role', 'region'); guide.el.setAttribute('aria-label', `Recorrido: ${a.name}`);
    document.body.appendChild(guide.el); document.body.classList.add('has-guide');
    step(0);
  }
  function step(i) {
    const { a, el } = guide, n = a.stops.length, p = a.stops[i], leg = legOf(a, i);
    guide.i = i; tourLayer.active = a;
    el.innerHTML = `<button type="button" class="lm-icon-btn" data-g="-1" aria-label="Parada anterior" ${i ? '' : 'disabled'}>${svg('up', 20)}</button>
      <div aria-live="polite"><small>Parada ${i + 1} de ${n}</small><b>${esc(p.name.replace(/\s*\([^)]*\)$/, ''))}</b><small>${i === n - 1 ? 'Última parada' : leg ? `Siguiente: ${fmtKm(leg.km)} km · ${fmtMin(leg.driveMin)} en auto` : 'Siguiente parada sin camino registrado'}</small></div>
      <button type="button" class="lm-icon-btn" data-g="1" aria-label="Parada siguiente" ${i < n - 1 ? '' : 'disabled'}>${svg('up', 20)}</button>
      <button type="button" class="lm-icon-btn gd-x" data-g="x" aria-label="Salir del recorrido">${svg('close', 18)}</button>`;
    el.querySelectorAll('[data-g]').forEach(b => b.addEventListener('click', () => b.dataset.g === 'x' ? endGuide(true) : step(i + +b.dataset.g)));
    app().select(p.id);
  }
  function endGuide(reopen) {
    if (!guide) return;
    const g = guide; guide = null; g.el.remove(); document.body.classList.remove('has-guide');
    if (app().deselect) app().deselect();
    if (reopen) open(...g.back);
  }

  const VIEWS = {
    rutas() {
      const tours = L.tours || [];
      const html = `<p class="lm-lead">Recorridos armados con lugares reales del mapa. Las distancias se calculan por los caminos de la isla.</p>
        ${S.trip.stops.length ? `<button type="button" class="lm-card lm-card-trip" data-open="recorrido"><span class="lm-card-ico" style="--c:#9a5b2b">${svg('edit', 18)}</span><span><b>Mi recorrido</b><small>${S.trip.stops.length} parada${S.trip.stops.length === 1 ? '' : 's'} guardada${S.trip.stops.length === 1 ? '' : 's'}</small></span></button>` : ''}
        <ul class="rt-list">${tours.map(t => `<li>${tourCardHtml(t)}</li>`).join('')}</ul>
        <p class="lm-fine">¿Quieres tu propio itinerario? Abre un lugar y toca <b>Agregar a mi recorrido</b>.</p>`;
      return { title: 'Rutas turísticas', html };
    },

    ruta(id) {
      const t = (L.tours || []).find(x => x.id === id || x.slug === id);
      if (!t) return VIEWS.rutas();
      const a = showOnMap('tour', t.id, t.name, t.color, t.stops);
      const stops = a ? a.stops : [];
      const dayStart = new Set(t.days || []);
      const items = stops.map((p, i) => (dayStart.has(i) || (i === 0 && t.days) ? `<li class="lm-day">Día ${[0, ...(t.days || [])].indexOf(i) + 1}</li>` : '') + stopRow(p, i, { color: t.color, leg: legOf(a, i) })).join('');
      const allVisited = stops.length && stops.filter(p => L.isPassportPlace(p) || p.cat === 'iglesias').every(p => app().isVisited(p.id));
      const done = S.toursDone[t.id];
      const ph = tourPhoto(t);
      const html = `<figure class="rt-hero">${tourImg(t)}${ph && ph.page ? `<a href="${esc(ph.page)}" target="_blank" rel="noopener">Ver foto original</a>` : ''}</figure>
        <p class="lm-lead">${esc(t.summary)}</p>
        <dl class="lm-facts"><div><dt>Duración</dt><dd>${esc(t.duration)}</dd></div>
        <div><dt>En auto</dt><dd>${a ? `${fmtKm(a.km)} km · ${fmtMin(a.min)}` : '—'}</dd></div>
        <div><dt>Paradas</dt><dd>${stops.length}</dd></div></dl>
        ${stops.length ? `<button type="button" class="lm-btn lm-btn-primary rt-go" data-act="go">Empezar recorrido</button>` : ''}
        <p class="lm-fine">Tiempo de manejo estimado sin contar las visitas. Distancias aproximadas sobre la red de caminos del mapa.</p>
        <ol class="lm-stops">${items}</ol>
        ${t.tips && t.tips.length ? `<h3 class="lm-h3">Antes de salir</h3><ul class="lm-tips">${t.tips.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
        <div class="lm-actions">
          <button type="button" class="lm-btn" data-act="copy">${svg('plus', 16)} Usar como mi recorrido</button>
          <button type="button" class="lm-btn" data-act="share">${svg('share', 16)} Compartir</button>
          <button type="button" class="lm-btn" data-act="done" ${done ? 'disabled' : ''}>${svg('check', 16)} ${done ? 'Completada el ' + esc(done) : (allVisited ? 'Marcar como completada' : 'Terminar ruta')}</button>
          <button type="button" class="lm-btn lm-btn-ghost" data-act="clear">${svg('close', 16)} Quitar del mapa</button>
        </div>`;
      return {
        title: t.name, back: 'rutas', html,
        bind(body) {
          const g = body.querySelector('[data-act=go]'); if (g) g.addEventListener('click', () => startGuide(['ruta', t.id]));
          body.querySelector('[data-act=copy]').addEventListener('click', () => { S.trip = { stops: t.stops.slice(), from: t.id }; S.saveTrip(); open('recorrido'); toast('Ruta copiada a Mi recorrido: puedes editarla'); });
          body.querySelector('[data-act=share]').addEventListener('click', () => shareLink(`${siteUrl()}?ruta=${encodeURIComponent(t.slug)}`, t.name, t.summary));
          const d = body.querySelector('[data-act=done]');
          if (d && !done) d.addEventListener('click', () => {
            if (!allVisited && !confirm('¿Terminar esta ruta? Se marcará como completada en tu pasaporte.')) return;
            S.markTourDone(t.id); checkBadges(); refresh(); toast('Ruta completada', 'check', t.color);
          });
          body.querySelector('[data-act=clear]').addEventListener('click', () => { clearMap(); close(); });
        }
      };
    },

    recorrido() {
      const ids = S.trip.stops.filter(id => app().byId(id));
      const a = ids.length ? showOnMap('trip', 'mi-recorrido', 'Mi recorrido', '#9a5b2b', ids) : (clearMap(), null);
      const ctrls = i => `<span class="lm-stop-ctrl">
        <button type="button" class="lm-icon-btn" data-mv="${i}" data-d="-1" aria-label="Subir parada" ${i === 0 ? 'disabled' : ''}>${svg('up', 16)}</button>
        <button type="button" class="lm-icon-btn" data-mv="${i}" data-d="1" aria-label="Bajar parada" ${i === ids.length - 1 ? 'disabled' : ''}>${svg('down', 16)}</button>
        <button type="button" class="lm-icon-btn" data-rm="${i}" aria-label="Quitar parada">${svg('trash', 16)}</button></span>`;
      const html = ids.length ? `
        <dl class="lm-facts"><div><dt>Paradas</dt><dd>${ids.length}</dd></div><div><dt>Recorrido en auto</dt><dd>${a && ids.length > 1 ? `${fmtKm(a.km)} km · ~${fmtMin(a.min)}` : '—'}</dd></div></dl>
        <ol class="lm-stops">${a.stops.map((p, i) => stopRow(p, i, { color: '#9a5b2b', leg: legOf(a, i), controls: ctrls(i) })).join('')}</ol>
        <p class="lm-fine">Se guarda solo en este navegador. Para agregar paradas, abre un lugar y toca <b>Agregar a mi recorrido</b>.</p>
        <div class="lm-actions">
          <button type="button" class="lm-btn lm-btn-primary" data-act="go">${svg('route', 16)} Empezar recorrido</button>
          <button type="button" class="lm-btn" data-act="map">${svg('map', 16)} Ver en el mapa</button>
          <button type="button" class="lm-btn" data-act="share">${svg('share', 16)} Compartir</button>
          <button type="button" class="lm-btn lm-btn-ghost" data-act="empty">${svg('trash', 16)} Vaciar recorrido</button>
        </div>` : `<div class="lm-empty">${svg('route', 28, 1.6)}<p><b>Tu recorrido está vacío.</b></p><p>Abre cualquier lugar del mapa y toca <b>Agregar a mi recorrido</b>, o parte desde una ruta turística.</p><button type="button" class="lm-btn lm-btn-primary" data-open="rutas">Ver rutas turísticas</button></div>`;
      return {
        title: 'Mi recorrido', back: 'rutas', html,
        bind(body) {
          body.querySelectorAll('[data-mv]').forEach(b => b.addEventListener('click', () => {
            const i = +b.dataset.mv, j = i + +b.dataset.d;
            const s = S.trip.stops;[s[i], s[j]] = [s[j], s[i]]; S.saveTrip(); refresh();
          }));
          body.querySelectorAll('[data-rm]').forEach(b => b.addEventListener('click', () => { S.trip.stops.splice(+b.dataset.rm, 1); S.saveTrip(); refresh(); }));
          const g = body.querySelector('[data-act=go]'); if (g) g.addEventListener('click', () => startGuide(['recorrido']));
          const m = body.querySelector('[data-act=map]'); if (m) m.addEventListener('click', () => { showOnMap('trip', 'mi-recorrido', 'Mi recorrido', '#9a5b2b', ids); if (app().mobile) setMin(true); });
          const sh = body.querySelector('[data-act=share]'); if (sh) sh.addEventListener('click', () => shareLink(`${siteUrl()}?recorrido=${ids.map(encodeURIComponent).join(',')}`, 'Mi recorrido por Isla Lemuy', `${ids.length} paradas en Isla Lemuy`));
          const e = body.querySelector('[data-act=empty]'); if (e) e.addEventListener('click', () => { if (confirm('¿Vaciar tu recorrido?')) { S.trip = { stops: [] }; S.saveTrip(); clearMap(); refresh(); } });
        }
      };
    },

    emergencias() {
      const pois = app().pois().filter(p => p.cat === 'salud_emergencias');
      const html = `<div class="lm-sos">
          <a class="lm-sos-btn" href="tel:131"><b>131</b><span>Ambulancia (SAMU)</span></a>
          <a class="lm-sos-btn" href="tel:132"><b>132</b><span>Bomberos</span></a>
          <a class="lm-sos-btn" href="tel:133"><b>133</b><span>Carabineros</span></a>
          <a class="lm-sos-btn" href="tel:137"><b>137</b><span>Emergencias marítimas (Armada)</span></a></div>
        <h3 class="lm-h3">Centros en la isla</h3>
        <ul class="lm-stamps">${pois.map(p => `<li><button type="button" data-place="${esc(p.id)}"><span class="lm-stamp" style="--c:#e11d48">${svg('sos', 12, 2.4)}</span><span>${esc(p.name)}<small>${esc(p.sector)}${p.phone ? ' · ' + esc(p.phone) : ''}</small></span></button></li>`).join('')}</ul>`;
      return { title: 'Emergencias', html };
    },

    corregir(placeId) {
      const p = placeId ? app().byId(placeId) : null;
      const site = L.site || {};
      if (!L.canSuggest) return { title: p ? 'Sugerir corrección' : 'Sugerir un lugar', back: null,
        html: '<p class="lm-lead">Por ahora no tenemos un canal habilitado para recibir sugerencias. Pronto podrás enviarlas desde aquí.</p>' };
      const html = `<p class="lm-lead">${p ? `¿Algo no está bien en <b>${esc(p.name)}</b>? Cuéntanos qué corregir.` : '¿Tienes un negocio turístico en Lemuy o encontraste un error? Envíanos los datos.'}</p>
        <form class="lm-form" novalidate>
          <label>Tipo<select name="tipo"><option${p ? ' selected' : ''}>Corrección de un lugar</option><option${p ? '' : ' selected'}>Nuevo negocio o atractivo</option><option>Lugar cerrado o que ya no existe</option><option>Foto con licencia libre</option></select></label>
          <label>Lugar<input name="lugar" value="${esc(p ? p.name : '')}" placeholder="Nombre del lugar" autocomplete="off"></label>
          <label>Qué hay que cambiar o agregar<textarea name="msg" rows="4" required placeholder="Ej.: el teléfono correcto es…, abre de … a …, la ubicación está …"></textarea></label>
          <label>Tu contacto (opcional)<input name="contacto" placeholder="Correo o teléfono, por si necesitamos confirmar" autocomplete="email"></label>
          <p class="lm-fine">No publicamos datos sin verificarlos. Tus datos de contacto solo se usan para confirmar la información.</p>
          <div class="lm-actions">
            ${site.contactEmail ? `<button type="submit" class="lm-btn lm-btn-primary">${svg('share', 16)} Enviar por correo</button>` : ''}
            ${site.contactWhatsapp ? `<button type="button" class="lm-btn ${site.contactEmail ? '' : 'lm-btn-primary'}" data-act="wa">Enviar por WhatsApp</button>` : ''}
            <button type="button" class="lm-btn ${site.contactEmail || site.contactWhatsapp ? '' : 'lm-btn-primary'}" data-act="copy">Copiar mensaje</button>
          </div>
          ${site.contactNote ? `<p class="lm-fine">${site.contactNote}</p>` : ''}
        </form>`;
      return {
        title: p ? 'Sugerir corrección' : 'Sugerir un lugar', back: null, html,
        bind(body) {
          const f = body.querySelector('form');
          const text = () => {
            const d = new FormData(f);
            return `${d.get('tipo')}\nLugar: ${d.get('lugar') || '-'}${p ? ` (id ${p.id})` : ''}\n\n${d.get('msg')}\n\nContacto: ${d.get('contacto') || '-'}\nEnviado desde isladelemuy.cl`;
          };
          const ok = () => { if (!f.msg.value.trim()) { f.msg.focus(); toast('Escribe qué hay que cambiar'); return false; } return true; };
          f.addEventListener('submit', e => { e.preventDefault(); if (!ok()) return; location.href = `mailto:${site.contactEmail}?subject=${encodeURIComponent('isladelemuy.cl: ' + f.tipo.value)}&body=${encodeURIComponent(text())}`; });
          const wa = body.querySelector('[data-act=wa]'); if (wa) wa.addEventListener('click', () => { if (ok()) window.open(`https://wa.me/${site.contactWhatsapp}?text=${encodeURIComponent(text())}`, '_blank', 'noopener'); });
          body.querySelector('[data-act=copy]').addEventListener('click', async () => { if (!ok()) return; try { await navigator.clipboard.writeText(text()); toast('Mensaje copiado'); } catch (_) { window.prompt('Copia el mensaje:', text()); } });
        }
      };
    }
  };

  // Tarjeta para compartir el pasaporte (imagen PNG generada en el navegador)
  async function shareCard(d) {
    const c = document.createElement('canvas'); c.width = 1080; c.height = 1080;
    const g = c.getContext('2d');
    const ink = '#26302a', wood = '#8f3526', F = (px, f) => { g.font = `${px}px ${f || 'Outfit, system-ui, sans-serif'}`; }, SE = 'Sanchez, Georgia, serif';
    g.fillStyle = '#27443a'; g.fillRect(0, 0, 1080, 1080);
    g.fillStyle = '#f7f0df'; g.fillRect(48, 48, 984, 984);
    g.strokeStyle = '#d9c9a4'; g.lineWidth = 2; for (let y = 90; y < 1000; y += 22) { g.beginPath(); for (let x = 48; x <= 1032; x += 8) g.lineTo(x, y + Math.sin(x / 46 + y / 60) * 6); g.globalAlpha = .4; g.stroke(); } g.globalAlpha = 1;
    g.strokeStyle = '#8c7a55'; g.strokeRect(70, 70, 940, 940);
    g.fillStyle = ink; F(44, SE); g.fillText('Mi pasaporte', 120, 190); F(96, SE); g.fillText('Isla de Lemuy', 116, 296);
    g.fillStyle = wood; F(190, SE); g.fillText(String(d.vis), 116, 520); const nw = g.measureText(String(d.vis)).width;
    g.fillStyle = ink; F(44); g.fillText(`de ${d.all} lugares`, 140 + nw, 460); F(44); g.fillText('turísticos', 140 + nw, 514);
    F(40); [`${d.sectors} sectores descubiertos`, `${d.tours} rutas completadas`].forEach((s, i) => g.fillText(s, 120, 620 + i * 58));
    F(34); g.fillStyle = '#5d6258'; wrap(g, d.badges.length ? 'Insignias: ' + d.badges.slice(0, 4).join(' · ') + (d.badges.length > 4 ? '…' : '') : 'Primeros pasos en la isla', 120, 770, 560, 46);
    F(32); g.fillText('isladelemuy.cl · Puqueldón, Chiloé', 120, 960);
    const art = new Image(); await new Promise(r => { art.onload = art.onerror = r; art.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(L.illus.stamp('aldachildo', 300, wood, '#f7f0df')); });
    g.save(); g.translate(830, 800); g.rotate(-.12); g.strokeStyle = wood; g.lineWidth = 7; g.beginPath(); g.arc(0, 0, 160, 0, Math.PI * 2); g.stroke(); g.lineWidth = 2; g.beginPath(); g.arc(0, 0, 146, 0, Math.PI * 2); g.stroke();
    if (art.naturalWidth) g.drawImage(art, -120, -130, 240, 240); g.restore();
    c.toBlob(async blob => {
      const file = new File([blob], 'pasaporte-lemuy.png', { type: 'image/png' });
      try { if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: 'Mi pasaporte Lemuy', text: `Llevo ${d.vis} lugares de Isla Lemuy · isladelemuy.cl` }); return; } }
      catch (e) { if (e && e.name === 'AbortError') return; }
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'pasaporte-lemuy.png'; document.body.appendChild(a); a.click(); a.remove();
      toast('Imagen descargada');
    }, 'image/png');
  }
  function wrap(g, text, x, y, w, lh) {
    let line = '';
    text.split(' ').forEach(word => { const t = line ? line + ' ' + word : word; if (g.measureText(t).width > w) { g.fillText(line, x, y); y += lh; line = word; } else line = t; });
    if (line) g.fillText(line, x, y);
  }

  // ----------------------------------------------------- acciones desde fichas
  function inTrip(id) { return S.trip.stops.includes(id); }
  function toggleTrip(id) {
    if (inTrip(id)) { S.trip.stops = S.trip.stops.filter(x => x !== id); S.saveTrip(); toast('Quitado de Mi recorrido'); }
    else { S.trip.stops.push(id); S.saveTrip(); toast(`Agregado a Mi recorrido (${S.trip.stops.length})`, 'route', '#9a5b2b'); }
    if (tourLayer.active && tourLayer.active.kind === 'trip') showOnMap('trip', 'mi-recorrido', 'Mi recorrido', '#9a5b2b', S.trip.stops);
    if (isOpen('recorrido')) refresh();
    return inTrip(id);
  }
  // Llamar cuando el mapa marca o desmarca un visitado
  function onVisitedChange(id, on) {
    S.stamp(id, on);
    const p = app().byId(id);
    if (on && p && L.passport && L.isPassportPlace(p)) { L.passport.stamped(id); toast('Sello agregado a tu pasaporte', 'passport', '#8f3526'); }
    checkBadges();
    if (isOpen('pasaporte') || isOpen('ruta') || isOpen('recorrido')) refresh();
  }

  // ------------------------------------------- enlaces (?ruta=, ?recorrido=)
  function applyUrl(v) {
    if (v.tour) { const t = (L.tours || []).find(x => x.slug === v.tour || x.id === v.tour); if (t) { open('ruta', t.id); return true; } }
    if (v.trip && v.trip.length) {
      const ids = v.trip.filter(id => app().byId(id));
      if (ids.length) {
        const same = ids.join() === S.trip.stops.join();
        if (!same && (!S.trip.stops.length || confirm('Abriste un recorrido compartido. ¿Reemplazar tu recorrido guardado con este?'))) { S.trip = { stops: ids }; S.saveTrip(); }
        else if (!same) { showOnMap('trip', 'compartido', 'Recorrido compartido', '#9a5b2b', ids); return true; }
        open('recorrido'); return true;
      }
    }
    if (v.panel && L.eclipseMap.applyUrl(v.panel)) return true;
    if (v.panel && VIEWS[v.panel]) { open(v.panel); return true; }
    // ?ver=barcazas | comer | dormir | ... (accesos rápidos) o ?ver=<intención del buscador>
    if (v.panel && QUICK.some(q => q.id === v.panel)) { runQuick(v.panel); return true; }
    if (v.panel && (L.searchIntents || []).some(i => i.id === v.panel)) { app().applyIntent(v.panel); return true; }
    return false;
  }

  S.on('app', () => setTimeout(() => checkBadges(true), 0));

  L.explore = { views: VIEWS, QUICK, quickChipsHtml, quickHomeHtml, tourCardHtml, tourPhoto, checkBadges, shareCard, startGuide, bindQuick, runQuick, open, close, isOpen, refresh, toast, svg, toggleTrip, inTrip, onVisitedChange, applyUrl, shareLink, badgeProgress, passportPlaces, clearMap, fmtKm, fmtMin };
  L.tourLayer = tourLayer;
})();
