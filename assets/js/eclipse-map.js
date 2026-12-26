// =============================================================================
// ECLIPSE EN EL MAPA (escritorio y celular)
//   LEMUY.eclipseMap.init(m)     lo llama cada mapa con sus funciones de cámara
//   LEMUY.eclipseMap.place()     en cada cuadro: ubica el eclipse animado y los lugares
//   LEMUY.eclipseMap.open(tab)   modo «Eclipse 2027»: 'sim' o 'lugares'
//   LEMUY.eclipseMap.spots(on)   capa opcional de lugares para observar
//   LEMUY.eclipseMap.cardHtml()  destacado del panel (computador y Explorar del celular)
//
// El eclipse va sobre el mar: no es un punto geográfico, se ve desde toda la isla.
// Con la isla completa busca un espacio libre de tierra, rótulos, controles y paneles;
// al acercarse o explorar se achica hasta quedar como un acceso compacto.
// Todo se enciende y apaga en assets/data/eclipse.js.
// =============================================================================
(function () {
  'use strict';
  const L = window.LEMUY = window.LEMUY || {}, E = L.ecl;
  const noop = { init() {}, place() {}, open() {}, close() {}, spots() {}, cardHtml: () => '', covers: () => false, applyUrl: () => false, active: false };
  if (!E || !L.eclArt) { L.eclipseMap = noop; return; }
  const C = E.cfg, A = E.astro, esc = L.util.esc, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const arrow = '<svg width="16" height="10" viewBox="0 0 16 10" aria-hidden="true"><path d="M1 5h13M10 1l4 4-4 4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  let M = null, el = null, art = null, mask = null, now = null, settleT = 0, boxNow = null, lastKey = '';

  // ------------------------------------------------------------ tierra y mar
  // Rejilla de tierra (1 celda = 10 unidades del mapa de 3600) con sumas acumuladas:
  // saber si un rectángulo toca tierra cuesta cuatro lecturas.
  function buildMask() {
    const W = 360, H = 329, c = L.eclArt.layer(W, H), g = c.getContext('2d', { willReadFrequently: true });
    g.fillStyle = '#000'; g.beginPath(); for (let i = 0; i < M.coast.length; i += 2) g.lineTo(M.coast[i] / 10, M.coast[i + 1] / 10); g.fill();
    // Costa de Chiloé junto a Huicha, hasta donde se desvanece en el mapa
    g.save(); g.beginPath(); [-200, 1560, 120, 1700, 316, 1870, 600, 2110, 900, 2160, 1250, 2120, 1600, 2150, 1700, 3500, -200, 3500].forEach((v, i, a) => { if (i % 2) g.lineTo(a[i - 1] / 10, v / 10); }); g.clip();
    g.beginPath(); g.arc(42, 198, 72, 0, 7); g.fill(); g.restore();
    const d = g.getImageData(0, 0, W, H).data, S = new Uint32Array((W + 1) * (H + 1));
    for (let y = 0; y < H; y++) for (let x = 0, r = 0; x < W; x++) { r += d[(y * W + x) * 4 + 3] > 60 ? 1 : 0; S[(y + 1) * (W + 1) + x + 1] = S[y * (W + 1) + x + 1] + r; }
    return (a, b) => { // esquinas en unidades de 3600
      const x0 = clamp(Math.floor(a.x / 10), 0, W), y0 = clamp(Math.floor(a.y / 10), 0, H), x1 = clamp(Math.ceil(b.x / 10), 0, W), y1 = clamp(Math.ceil(b.y / 10), 0, H);
      return x1 > x0 && y1 > y0 && S[y1 * (W + 1) + x1] - S[y0 * (W + 1) + x1] - S[y1 * (W + 1) + x0] + S[y0 * (W + 1) + x0] > 0;
    };
  }
  const land = (r, pad) => { const a = M.s2w(r[0] - pad, r[1] - pad), b = M.s2w(r[2] + pad, r[3] + pad), k = 1 / M.K; return mask({ x: a.x * k, y: a.y * k }, { x: b.x * k, y: b.y * k }); };
  const cross = (a, b, p) => a[0] < b[2] + p && a[2] > b[0] - p && a[1] < b[3] + p && a[3] > b[1] - p;
  function controls() {
    const cv = M.canvas.getBoundingClientRect(), out = [];
    document.querySelectorAll(M.controls).forEach(n => { const r = n.getBoundingClientRect(); if (r.width && r.height && getComputedStyle(n).visibility !== 'hidden') out.push([r.left - cv.left, r.top - cv.top, r.right - cv.left, r.bottom - cv.top]); });
    return out;
  }

  // ------------------------------------------------------ composición celestial
  function build() {
    el = document.createElement('a');
    el.id = 'eclipseSky'; el.href = C.path; el.draggable = false; el.className = 'is-off';
    el.innerHTML = `<span class="ek-d"><canvas aria-hidden="true"></canvas></span>
      <span class="ek-t"><span class="ek-k"></span><span class="ek-w"></span><span class="ec" data-ecl-cd></span><span class="ek-p">Isla Lemuy · Chiloé · Chile</span><span class="ek-c"></span></span>
      <span class="ek-s"><b>Eclipse 2027</b><small></small></span>`;
    M.canvas.after(el);
    // La rueda del mouse sobre el eclipse sigue acercando el mapa
    el.addEventListener('wheel', ev => { ev.preventDefault(); M.canvas.dispatchEvent(new WheelEvent('wheel', ev)); }, { passive: false });
    el.addEventListener('click', ev => { if (ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.button) return; ev.preventDefault(); open('sim'); });
    art = L.eclArt.loop(el.querySelector('canvas'), { R: 1 / 6, cycle: C.map.cycle, moon: .34, fps: 15 });
    E.tick(); // llena la cuenta antes de medir
    E.on((c, st) => {
      const day = st === 'dia', past = st === 'despues' || c.mode === 'fin';
      el.querySelector('.ek-k').textContent = past && C.after.gallery.length ? C.after.title : 'Eclipse solar anular';
      el.querySelector('.ek-w').textContent = day ? 'Hoy, 6 de febrero' : '6 de febrero de 2027';
      el.querySelector('.ek-c').innerHTML = (past ? 'Revive el anillo de fuego' : day ? 'Horarios y seguridad' : 'Descubre el anillo de fuego') + arrow;
      el.querySelector('.ek-s small').textContent = c.mode === 'cuenta' ? (c.secs ? `En ${c.h} h ${String(c.m).padStart(2, '0')} min` : `${c.d === 1 ? 'Falta' : 'Faltan'} ${c.d} ${c.d === 1 ? 'día' : 'días'}`) : c.mode === 'fase' ? c.at.phase : 'Revívelo aquí';
      el.setAttribute('aria-label', `Eclipse solar anular del 6 de febrero de 2027. ${E.text(c)}. Abrir la experiencia del eclipse`);
      if (!E.live()) { el.remove(); art.pause(true); el = null; }
    });
    if (document.fonts) document.fonts.ready.then(() => { now = null; settle(); });
  }

  const sizeOf = cw => cw < 600 ? 'phone' : cw < 1000 ? 'tablet' : 'desktop';
  const sizes = {};
  function textSize(kind, lay) {
    const k = kind + lay; if (sizes[k]) return sizes[k];
    const cls = el.className; el.className = `is-full is-${lay} is-${kind} is-measure`;
    const t = el.querySelector('.ek-t'), r = [Math.ceil(t.offsetWidth), Math.ceil(t.offsetHeight)]; el.className = cls;
    if (document.fonts && document.fonts.status !== 'loaded') return r;
    return sizes[k] = r;
  }
  // Rectángulos que ocupa: [disco, texto], en pantalla
  function rects(x, y, D, lay, t) {
    if (lay === 'col') { const w = Math.max(D, t[0]); return { w, h: D + 14 + t[1], r: [[x + (w - D) / 2, y, x + (w + D) / 2, y + D], [x + (w - t[0]) / 2, y + D + 14, x + (w + t[0]) / 2, y + D + 14 + t[1]]] }; }
    const h = Math.max(D, t[1]); return { w: D + 18 + t[0], h, r: [[x, y + (h - D) / 2, x + D, y + (h + D) / 2], [x + D + 18, y + (h - t[1]) / 2, x + D + 18 + t[0], y + (h + t[1]) / 2]] };
  }
  const labels = r => L.markers && L.markers.free(M.w2s, r) === false;
  function clear(q, boxes, pad, soft) { return !q.r.some(r => boxes.some(b => cross(r, b, pad)) || land(r, pad + 2) || (!soft && labels(r))); }

  function search(cw, ch) {
    const kind = sizeOf(cw), [min, max] = C.map.size[kind], boxes = controls(), top = clamp(cw / { phone: 4.2, tablet: 7, desktop: 10.5 }[kind], min, max);
    const edge = kind === 'phone' ? 12 : 22, step = kind === 'phone' ? 8 : 14, best = { s: -1e9 };
    for (let D = Math.round(top); D >= min - .5 && best.s === -1e9; D -= 5) for (const lay of ['col', 'row']) {
      const t = textSize(kind, lay), z = rects(0, 0, D, lay, t);
      for (let y = edge; y + z.h <= ch - edge; y += step) for (let x = edge; x + z.w <= cw - edge; x += step) {
        const q = rects(x, y, D, lay, t); if (!clear(q, boxes, kind === 'phone' ? 6 : 12)) continue;
        let air = 0; while (air < 48 && clear(q, boxes, 14 + air, true)) air += 12;
        const mx = (x + z.w / 2) / cw, my = (y + z.h / 2) / ch;
        // Teléfono: arriba y centrado si cabe. Computador: mar abierto, abajo al centro o a la derecha
        const s = kind === 'desktop' ? air * 1.2 - Math.hypot((mx - .56) * 110, (my - .78) * 90) : air * 1.6 - Math.abs(mx - .5) * 60 - (my > .5 ? 20 : 0);
        if (s > best.s) Object.assign(best, { s, x, y, D, lay, kind, w: z.w, h: z.h });
      }
    }
    return best.s > -1e9 ? best : null;
  }
  // Acceso compacto: primer rincón libre junto a los controles
  function slot(cw, ch) {
    const w = 168, h = 46, boxes = controls(), rect = id => { const n = document.querySelector(id); if (!n) return null; const r = n.getBoundingClientRect(), c = M.canvas.getBoundingClientRect(); return r.height ? { l: r.left - c.left, t: r.top - c.top, r: r.right - c.left, b: r.bottom - c.top } : null; };
    const tele = rect('#telemetry'), live = rect('#liveStrip'), rail = rect('#rail:not([hidden])'), chips = rect('#quickBar'), gps = rect('#gpsBanner.show');
    const list = M.phone
      ? [rail ? [10, rail.t - h - 10] : live ? [10, live.t - h - 10] : null, [10, (gps || chips || { b: 110 }).b + 4]]
      : [tele ? [tele.r + 12, tele.b - h + (h - (tele.b - tele.t)) / 2] : null, tele ? [tele.l, tele.t - h - 12] : null, [14, ch - h - 14], [14, 74]];
    const p = list.find(q => q && q[1] > 0 && !boxes.some(b => cross([q[0], q[1], q[0] + w, q[1] + h], b, 2)));
    return p ? { chip: true, x: p[0], y: p[1], w, h } : null;
  }
  const calm = () => !M.busy() && !active && !document.querySelector('.lm-panel:not([hidden])');
  function settle() {
    if (!el || !M) return;
    const cw = M.canvas.clientWidth, ch = M.canvas.clientHeight, v = M.view(); if (cw < 40) return;
    if (active) { el.className = 'is-off'; now = null; art.pause(true); return; }
    const full = v.z <= M.isle().z * 1.14 && calm();
    // Si donde está sigue libre, no se mueve
    if (full && now && !now.chip && now.cw === cw && now.ch === ch) {
      const p = M.w2s(now.wx, now.wy), q = rects(p.x, p.y, now.D, now.lay, textSize(now.kind, now.lay));
      if (p.x > 8 && p.y > 8 && p.x + now.w < cw - 8 && p.y + now.h < ch - 8 && clear(q, controls(), 4)) return show({ ...now, x: p.x, y: p.y }, cw, ch);
    }
    show((full && search(cw, ch)) || slot(cw, ch), cw, ch);
  }
  function show(p, cw, ch) {
    if (!p) { now = null; boxNow = null; el.className = 'is-off'; art.pause(true); return; }
    const w = M.s2w(p.x, p.y);
    now = { ...p, cw, ch, wx: w.x, wy: w.y, z: M.view().z };
    el.className = p.chip ? 'is-chip' : `is-full is-${p.lay} is-${p.kind}`;
    if (p.chip) el.style.removeProperty('--d'); else el.style.setProperty('--d', p.D + 'px');
    el.style.setProperty('--k', 1); el.style.setProperty('--ta', 1);
    el.style.transform = `translate(${Math.round(p.x)}px, ${Math.round(p.y)}px)`;
    const was = String(boxNow);
    boxNow = p.chip ? null : [p.x, p.y, p.x + p.w, p.y + p.h];
    if (String(boxNow) !== was) M.redraw(); // los nombres de las aguas le hacen espacio
    art.pause(!!p.chip); // el acceso compacto queda quieto: no gasta batería
  }
  function place() {
    if (!M) return;
    placeSpots();
    if (!el) return;
    const v = M.view(), key = [v.x.toFixed(1), v.y.toFixed(1), v.z.toFixed(4), M.canvas.clientWidth, M.canvas.clientHeight, M.busy() ? 1 : 0].join();
    if (key === lastKey) return;
    lastKey = key; clearTimeout(settleT); settleT = setTimeout(settle, 190);
    if (!now || now.chip || active) return;
    // Mientras la cámara se mueve sigue pegado al mar y se achica con el acercamiento
    const p = M.w2s(now.wx, now.wy), r = v.z / M.isle().z, t = clamp((r - 1.02) / .55, 0, 1);
    if (t >= 1 || M.busy()) return settle();
    el.classList.add('is-moving');
    el.style.setProperty('--k', (1 - .55 * t).toFixed(3)); el.style.setProperty('--ta', clamp(1 - t * 1.9, 0, 1).toFixed(2));
    el.style.transform = `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px)`;
    boxNow = [p.x, p.y, p.x + now.w, p.y + now.h];
  }

  // ------------------------------------------------- lugares para observar
  let layer = null, spotsOn = false, spotSel = '';
  const official = id => C.official.find(o => o.id === id);
  const spotList = () => [...C.official.filter(o => !C.spots.some(s => s.id === o.id)).map(o => ({ id: o.id, access: 'oficial', text: o.text || '', note: '' })), ...C.spots].map((s, i) => ({ ...s, n: i + 1, p: L.app && L.app.byId(s.id), off: official(s.id) })).filter(s => s.p);
  const ACCESS = { oficial: 'Punto oficial', publico: 'Espacio público', confirmar: 'Acceso por confirmar', recinto: 'Recinto: confirmar apertura' };
  function spots(on) {
    spotsOn = on === undefined ? !spotsOn : !!on;
    if (spotsOn && !layer) {
      layer = document.createElement('div'); layer.id = 'eclSpots'; layer.setAttribute('role', 'group'); layer.setAttribute('aria-label', 'Lugares sugeridos para ver el eclipse');
      M.canvas.after(layer);
      layer.addEventListener('click', e => { const b = e.target.closest('[data-id]'); if (b) { open('lugares'); pick(b.dataset.id); } });
    }
    if (layer) {
      layer.hidden = !spotsOn;
      if (spotsOn) layer.innerHTML = spotList().map(s => `<button type="button" class="ecl-spot${s.off ? ' is-official' : ''}" data-id="${esc(s.id)}" aria-label="${esc(`${s.n}. ${s.p.name}. ${s.off ? ACCESS.oficial : ACCESS[s.access]}`)}">${s.n}</button>`).join('');
    }
    document.querySelectorAll('[data-ecl-layer]').forEach(b => b.setAttribute('aria-checked', String(spotsOn)));
    placeSpots();
  }
  function placeSpots() {
    if (!layer || !spotsOn) return;
    const put = [], cw = M.canvas.clientWidth, ch = M.canvas.clientHeight, by = new Map(spotList().map(s => [s.id, s.p]));
    [...layer.children].forEach(b => {
      const p = by.get(b.dataset.id), s = M.w2s(p.x, p.y); let x = s.x, y = s.y;
      while (put.some(q => Math.hypot(q[0] - x, q[1] - y) < 29)) x += 30; // vecinos muy juntos: uno al lado del otro
      put.push([x, y]); b.style.visibility = x < -20 || y < -20 || x > cw + 20 || y > ch + 20 ? 'hidden' : 'visible';
      b.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -50%)`;
      if ((b.dataset.id === spotSel) !== (b.getAttribute('aria-current') === 'true')) b.setAttribute('aria-current', String(b.dataset.id === spotSel));
    });
  }
  const dist = (a, b) => { const r = Math.PI / 180, x = (b.lon - a.lon) * r * Math.cos((a.lat + b.lat) / 2 * r), y = (b.lat - a.lat) * r; return Math.hypot(x, y) * 6371; };
  const kmTxt = d => d < 1 ? `${Math.max(50, Math.round(d * 20) * 50)} m` : `${d.toFixed(1).replace('.', ',')} km`;
  function nearby(p) {
    return [['restaurantes', 'comida'], ['salud_emergencias', 'salud o emergencia'], ['cabanas', 'alojamiento'], ['campings', 'camping'], ['bencineras', 'bencina']].map(([cat, t]) => {
      const q = L.app.pois().filter(x => x.cat === cat && !x.isCustom && x.id !== p.id).map(x => [dist(p, x), x]).sort((a, b) => a[0] - b[0])[0];
      return q && q[0] < 6 ? `<li><span>${esc(q[1].name)}</span><small>${t}, a ${kmTxt(q[0])}</small></li>` : '';
    }).join('');
  }
  function spotHtml(s) {
    const a = A.spots[s.id], x = L.photos.byPlace[s.id], url = x && L.photos.pool[x[0]], cr = url && L.photos.credits[x[0]], th = L.mobileUI ? L.mobileUI.thumb(url || '') : url, on = s.id === spotSel;
    return `<li class="es-spot${on ? ' is-on' : ''}"><button type="button" data-spot="${esc(s.id)}" aria-expanded="${on}"><i>${s.n}</i><span><b>${esc(s.p.name)}</b><small>${esc(s.p.sector)} · <em class="ac-${s.off ? 'oficial' : s.access}">${s.off ? ACCESS.oficial : ACCESS[s.access]}</em></small></span></button>
      ${on ? `<div class="es-more">${url ? `<figure><img src="${esc(th)}" alt="${esc(x[1])}" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="this.parentNode.remove()"><figcaption>${esc(x[1])}${x[2] ? ' (entorno)' : ''} · ${esc(cr[0])} · ${esc(cr[1])}</figcaption></figure>` : ''}
        <p>${esc(s.text)}</p>${s.note ? `<p class="es-note">${esc(s.note)}</p>` : ''}
        ${a ? `<p>Aquí el anillo dura unos <b>${E.len(a.ring)}</b>, desde las ${E.hms(Date.parse(a.c2))}.</p>` : ''}
        ${nearby(s.p) ? `<h4>Servicios más cercanos</h4><ul class="es-near">${nearby(s.p)}</ul><p class="es-note">Distancias en línea recta. Confirma si abren ese día.</p>` : ''}
        <div class="es-go"><button type="button" data-route="${esc(s.id)}">Ruta desde Chulchuy</button><a href="/lugares/${esc(s.p.slug || L.util.slugify(s.p.name))}/">Ver ficha</a></div></div>` : ''}</li>`;
  }
  function renderSpots() {
    const b = box.querySelector('#eclLugares');
    b.innerHTML = `<p class="es-intro">El anillo se verá desde toda la isla si el cielo está despejado. Busca un lugar abierto hacia el <b>noreste</b>: el Sol estará a unos ${Math.round(A.alt)}° de altura.</p>
      <p class="es-note">${C.official.length ? 'Los puntos oficiales están marcados. El resto son sugerencias de isladelemuy.cl.' : 'Son sugerencias de isladelemuy.cl. A la fecha no hay puntos oficiales de observación anunciados en la isla.'}</p>
      <ol class="es-spots">${spotList().map(spotHtml).join('')}</ol>`;
  }
  function pick(id) {
    spotSel = spotSel === id ? '' : id; renderSpots(); placeSpots();
    const s = spotSel && L.app.byId(spotSel); if (!s) return;
    const li = box.querySelector('.es-spot.is-on'); if (li) li.scrollIntoView({ block: 'nearest', behavior: L.motion.level ? 'smooth' : 'auto' });
    const pad = padding(), cw = M.canvas.clientWidth, ch = M.canvas.clientHeight, z = Math.max(M.isle().z * 2.4, M.view().z);
    M.fly(s.x + (pad.right - pad.left) / 2 / z, s.y + (pad.bottom - pad.top) / 2 / z, z);
  }

  // --------------------------------------------------- modo «Eclipse 2027»
  let active = false, box = null, tint = null, sim = null, before = null, focusBack = null, pushed = false, hadSpots = false, fade = 0;
  // Zona del mapa que deja libre el panel del modo
  function padding() {
    const cv = M.canvas.getBoundingClientRect(), r = box.getBoundingClientRect(), wide = r.height > innerHeight * .8;
    return wide ? { left: Math.max(24, r.right - cv.left + 24), right: 70, top: 40, bottom: 40 } : { left: 12, right: 14, top: 22, bottom: Math.max(60, cv.bottom - (innerHeight - r.height) + 14) };
  }
  function ensure() {
    if (box) return;
    tint = document.createElement('div'); tint.id = 'eclTint'; tint.setAttribute('aria-hidden', 'true'); M.canvas.after(tint);
    box = document.createElement('section'); box.id = 'eclMode'; box.hidden = true; box.setAttribute('aria-label', 'Eclipse 2027');
    box.innerHTML = `<header><p>Eclipse solar anular · 6 de febrero de 2027</p><h2 tabindex="-1">El anillo de fuego</h2><button type="button" class="em-x" data-close>Volver al mapa</button></header>
      <div class="em-tabs" role="tablist"><button type="button" role="tab" id="eclTabSim" aria-controls="eclSimPane" data-tab="sim">Simulador</button><button type="button" role="tab" id="eclTabLug" aria-controls="eclLugares" data-tab="lugares">Dónde verlo</button></div><button type="button" class="em-min" data-min aria-label="Achicar o agrandar el panel"></button>
      <div class="em-b"><div id="eclSimPane" role="tabpanel" aria-labelledby="eclTabSim"><div id="eclModeSim"></div>
        ${E.stage() === 'dia' ? `<p class="es-note">Hoy: anillo de ${A.labels.c2} a ${A.labels.c3}, hora de Chile.</p><p class="em-links"><a href="/horarios-barcaza-lemuy/">Horario de la barcaza</a><a href="/servicios/">Servicios</a><a href="/emergencias/">Emergencias</a></p>` : ''}
        <p class="em-warn"><b>Nunca mires al Sol sin lentes ISO 12312-2</b>, tampoco durante el anillo.</p>
        <p class="es-note">Vista con filtro solar desde Puqueldón. Horas, posición y porcentaje están calculados. Las manchas del Sol y la luz del mapa son una recreación visual: no se hará de noche.</p>
        <p class="em-links"><a href="${C.path}">Todo sobre el eclipse</a><a href="${C.path}#viaje">Planificar el viaje</a></p></div>
      <div id="eclLugares" role="tabpanel" aria-labelledby="eclTabLug" hidden></div></div>`;
    document.body.appendChild(box);
    box.addEventListener('click', e => {
      const t = e.target.closest('[data-tab],[data-close],[data-spot],[data-route],[data-min]'); if (!t) return;
      if (t.dataset.tab) tab(t.dataset.tab);
      else if (t.dataset.spot) pick(t.dataset.spot);
      else if (t.dataset.route) { M.route(t.dataset.route); if (M.phone) box.classList.add('is-min'); setTimeout(frame, 60); }
      else if ('min' in t.dataset) { box.classList.toggle('is-min'); frame(); }
      else close();
    });
    box.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); close(); } });
    const wide = innerWidth >= 769;
    sim = L.eclSim.mount(box.querySelector('#eclModeSim'), { size: wide ? [360, 224, 76] : [240, 240, 88], cy: wide ? 112 : 120, onTime: q => { if (active) shade(q.cov); } });
  }
  function tab(t) {
    ['sim', 'lugares'].forEach(k => { box.querySelector(`[data-tab=${k}]`).setAttribute('aria-selected', String(k === t)); });
    box.querySelector('#eclSimPane').hidden = t !== 'sim'; box.querySelector('#eclLugares').hidden = t !== 'lugares'; box.dataset.tab = t;
    if (t === 'lugares') { sim.stop(); if (!spotSel) shade(0); renderSpots(); spots(true); } else { shade(sim.state().cov); spots(hadSpots); }
  }
  // Luz sobre el mapa: baja y se enfría un poco. Es una capa que multiplica, sin volver a pintar el relieve
  function shade(c) {
    const m = L.eclSim.light(c), v = [m * (1 - .035 * c), m * (1 - .012 * c), Math.min(1, m * (1 + .045 * c))].map(x => Math.round(x * 255));
    tint.style.backgroundColor = `rgb(${v})`; L.ambient.eclipse = c;
  }
  function frame() {
    const f = L.isleFit(M.coast, M.ferry, M.canvas.clientWidth, M.canvas.clientHeight, padding());
    self.minZoom = f.z / M.K; M.fly(f.x * M.K, f.y * M.K, f.z / M.K);
  }
  function open(t) {
    if (!M) return;
    ensure();
    if (!active) {
      L.explore.close(); if (L.app.deselect) L.app.deselect();
      focusBack = document.activeElement; before = M.view(); hadSpots = spotsOn; active = self.active = true;
      clearTimeout(fade); box.classList.remove('is-min'); box.hidden = false; void box.offsetWidth;
      document.body.classList.add('ecl-on'); L.ambient.force = true; settle();
      tab(t === 'lugares' ? 'lugares' : 'sim'); frame(); M.redraw();
      if (t !== 'lugares') { if (L.motion.level) setTimeout(() => { if (active && !sim.playing && box.dataset.tab === 'sim') sim.play(E.T.c1); }, 850); else sim.set(E.T.max); }
      try { history.pushState({ eclipse: 1 }, '', '?ver=eclipse'); pushed = true; } catch (_) { pushed = false; }
      setTimeout(() => { const h = box.querySelector('h2'); if (active) h.focus({ preventScroll: true }); }, 60);
    } else if (t) tab(t === 'lugares' ? 'lugares' : 'sim');
  }
  function close(fromPop) {
    if (!active) return;
    active = self.active = false; sim.stop(); spotSel = ''; spots(hadSpots); self.minZoom = 0;
    document.body.classList.remove('ecl-on'); shade(0); L.ambient.force = false; L.ambient.eclipse = 0;
    fade = setTimeout(() => { box.hidden = true; }, L.motion.level ? 820 : 0);
    if (before) M.fly(before.x, before.y, before.z);
    if (pushed && fromPop !== true) { pushed = false; try { history.back(); } catch (_) {} }
    lastKey = ''; now = null; settleT = setTimeout(settle, 900); M.redraw();
    if (focusBack && focusBack.isConnected && focusBack.focus) focusBack.focus({ preventScroll: true });
  }
  addEventListener('popstate', () => { if (active) { pushed = false; close(true); } });

  // --------------------------------------------------- destacado del panel
  function cardHtml() {
    if (!E.live() || !C.panel.show) return '';
    const st = E.stage(), past = st === 'despues';
    return `<a class="ecl-card" href="${C.path}"><img src="${C.panel.img}" alt="" width="720" height="260" decoding="async"><span class="ecl-card-t"><b>${past && C.after.gallery.length ? esc(C.after.title) : 'El anillo de fuego'}</b><strong>${st === 'dia' ? `Hoy, de ${A.labels.c2} a ${A.labels.c3}` : '6 de febrero de 2027'}</strong><span>${past ? 'Revive el eclipse en Isla Lemuy' : 'Vive el eclipse desde Isla Lemuy'}</span><em>${past ? 'Ver el evento' : 'Explorar el evento'}${arrow}</em></span><small>Representación artística</small></a>`;
  }

  // -------------------------------------------------- bienvenida (una vez)
  const SEEN = 'isladelemuy_eclipse_intro_v1';
  function intro() {
    const q = new URLSearchParams(location.search), forced = q.get('intro') === '1', W = C.welcome;
    const day = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Santiago' }).format(E.now());
    let seen = false; try { seen = !!localStorage.getItem(SEEN); } catch (_) { seen = true; }
    if (!forced) {
      if (!C.enabled || !W.enabled || seen || day < W.from || day > W.to || E.countdown().mode === 'fin') return;
      if (location.hash || ['lugar', 'ruta', 'recorrido', 'sector', 'ver', 'hora'].some(k => q.has(k)) || L.initialView.returning()) return;
    }
    const b = document.createElement('div'), pts = M.coast; b.id = 'eclIntro'; b.setAttribute('role', 'dialog'); b.setAttribute('aria-modal', 'true'); b.setAttribute('aria-label', 'Eclipse solar anular en Isla Lemuy, 6 de febrero de 2027');
    let d = ''; for (let i = 0; i < pts.length; i += 2) d += (i ? 'L' : 'M') + pts[i] + ' ' + pts[i + 1];
    b.innerHTML = `<button type="button" class="ei-skip" data-x>Omitir</button><canvas aria-hidden="true"></canvas>
      <svg class="ei-isle" viewBox="380 150 2900 2720" aria-hidden="true"><defs><linearGradient id="eiG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffb347" stop-opacity=".9"/><stop offset=".5" stop-color="#f58a22" stop-opacity=".25"/><stop offset="1" stop-color="#102b40" stop-opacity=".2"/></linearGradient></defs><path d="${d}Z" fill="#0b1a28" stroke="url(#eiG)" stroke-width="9"/></svg>
      <div class="ei-t"><p class="ei-a">Isla Lemuy<span>Chiloé · Chile</span></p><p class="ei-b">El día en que el cielo dibujará un anillo de fuego sobre Chiloé.</p><p class="ei-c">06 · 02 · 2027</p>
      <div class="ei-g"><button type="button" data-go>Descubrir el eclipse</button><button type="button" data-x>Explorar la isla</button></div><small>Representación artística</small></div>`;
    document.body.appendChild(b); try { localStorage.setItem(SEEN, day); } catch (_) {}
    const cv = b.querySelector('canvas'), g = cv.getContext('2d'), S = cv.clientWidth, k = Math.min(2, devicePixelRatio || 1); cv.width = cv.height = Math.round(S * k); g.scale(k, k);
    const t0 = performance.now(), quiet = !L.motion.level; let raf = 0;
    const step = t => { // la Luna entra y forma el anillo en 3,2 s; después queda quieta
      const p = quiet ? 1 : clamp((t - t0) / 3200, 0, 1), s = -1.9 * Math.pow(1 - p, 2.1);
      L.eclArt.paint(g, { w: S, h: S, k, cx: S / 2, cy: S / 2, R: S / 6, x: .32 * s + .02, y: -.947 * s + .012, ratio: .92, t: p * 3.2, moon: 0 });
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step); if (quiet) b.classList.add('is-still');
    const prev = document.activeElement, out = go => { cancelAnimationFrame(raf); b.classList.add('is-out'); setTimeout(() => b.remove(), quiet ? 0 : 420); document.removeEventListener('keydown', keys, true); if (go) open('sim'); else if (prev && prev.focus) prev.focus({ preventScroll: true }); };
    const keys = e => {
      if (e.key === 'Escape') { e.stopPropagation(); out(false); }
      if (e.key === 'Tab') { const f = [...b.querySelectorAll('button')], i = f.indexOf(document.activeElement); e.preventDefault(); f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus(); }
    };
    document.addEventListener('keydown', keys, true);
    b.addEventListener('click', e => { const t = e.target.closest('button'); if (t) out('go' in t.dataset); });
    b.tabIndex = -1; b.focus({ preventScroll: true });
  }

  const self = L.eclipseMap = {
    active: false, minZoom: 0,
    // m: {canvas, K, coast, ferry, phone, controls, w2s, s2w, view, isle, fly, busy, redraw, route}
    init(m) {
      M = m; mask = buildMask();
      if (E.live() && C.map.show) build();
      const c = document.getElementById('sbEclipse'); if (c) { const h = cardHtml(); if (h) { if (E.stage() !== 'antes') c.innerHTML = h; } else c.remove(); }
      document.querySelectorAll('[data-ecl-layer]').forEach(b => { b.hidden = !E.live() || E.stage() === 'despues'; b.addEventListener('click', () => spots()); });
      addEventListener('resize', () => { now = null; Object.keys(sizes).forEach(k => delete sizes[k]); lastKey = ''; if (active) setTimeout(frame, 80); });
      L.store.on('panel', () => setTimeout(() => { lastKey = ''; place(); }, 30));
      setTimeout(intro, 0);
    },
    place, open, close, spots, cardHtml, settle,
    // ¿El eclipse tapa este rectángulo? Los nombres de las aguas se corren si es así
    covers: r => !!boxNow && !active && cross(r, [boxNow[0] - 34, boxNow[1] - 14, boxNow[2] + 34, boxNow[3] + 10], 0),
    box: () => boxNow,
    applyUrl(v) { if (v !== 'eclipse' && v !== 'eclipse-lugares') return false; setTimeout(() => open(v === 'eclipse' ? 'sim' : 'lugares'), 0); return true; }
  };
})();
