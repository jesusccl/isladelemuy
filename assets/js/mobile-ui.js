// =============================================================================
// INTERFAZ MÓVIL (solo mobile.html)
// - Vista «Explorar» (portada turística dentro del panel compartido).
// - Carrusel de resultados sincronizado con el mapa.
// - Tarjetas con foto (licencia y autor visibles) o recurso neutro por categoría.
// La lógica del mapa vive en mobile.html; aquí se usa la interfaz LEMUY.app.
// =============================================================================
(function () {
  'use strict';
  const L = window.LEMUY = window.LEMUY || {};
  const esc = L.util.esc;
  const app = () => L.app;

  // Miniatura de 330 px (tamaño estándar de Wikimedia) para no gastar datos.
  function thumb(url) {
    if (/\/thumb\//.test(url)) return url.replace(/\/\d+px-/, '/330px-');
    const m = url.match(/^https:\/\/upload\.wikimedia\.org\/wikipedia\/commons\/(\w\/\w\w)\/([^/]+)$/);
    return m ? `https://thumb.wikimedia.org/wikipedia/commons/thumb/${m[1]}/${m[2]}/330px-${m[2]}` : url;
  }
  function photoOf(p) {
    const x = L.photos.byPlace[p.id];
    if (!x || !L.photos.pool[x[0]]) return null;
    const c = L.photos.credits[x[0]];
    const pd = c && /public domain|dominio p/i.test(c[1]);
    return { url: thumb(L.photos.pool[x[0]]), around: !!x[2], credit: c ? (pd ? 'Dominio público' : `© ${c[0]} · ${c[1]}`) : '' };
  }
  const km = p => app().distance ? app().distance(p) : null;
  function kmText(p) {
    const d = km(p);
    return d === null ? '' : d < 1 ? `a ${Math.max(10, Math.round(d * 100) * 10)} m` : `a ${L.explore.fmtKm(d)} km`;
  }
  function media(p) {
    const c = L.catMap[p.cat] || { color: '#64748b', svg: '' };
    const ph = photoOf(p);
    return `<span class="mc-media" style="--c:${esc(c.color)}"><svg class="mc-ico" width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${c.svg}</svg>
      ${ph ? `<img src="${esc(ph.url)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="this.parentNode.classList.add('no-img')"><span class="mc-credit">${ph.around ? 'Entorno · ' : ''}${esc(ph.credit)}</span>` : ''}
      ${L.isUnesco(p) ? '<span class="mc-tag">UNESCO</span>' : ''}</span>`;
  }
  function card(p) {
    const c = L.catMap[p.cat] || {};
    return `<li><button type="button" class="mc" data-place="${esc(p.id)}">${media(p)}
      <span class="mc-txt"><b>${esc(p.name.replace(/\s*\(UNESCO\)\s*$/, ''))}</b><small>${esc([kmText(p), p.sector, c.short].filter(Boolean).join(' · '))}</small></span></button></li>`;
  }
  // Con ubicación: más cercanos primero. Sin ella: UNESCO, con foto propia y luego por nombre.
  function sortPlaces(list) {
    const score = p => (L.isUnesco(p) ? 0 : photoOf(p) && !photoOf(p).around ? 1 : photoOf(p) ? 2 : 3);
    return list.slice().sort((a, b) => (km(a) !== null ? km(a) - km(b) : score(a) - score(b)) || a.name.localeCompare(b.name, 'es'));
  }

  // ------------------------------------------------------- vista «Explorar»
  L.explore.views.explorar = function () {
    const pois = app().pois();
    const top = pois.filter(p => { const ph = photoOf(p); return ph && !ph.around && L.isPassportPlace(p); });
    const min = app().clock().minFloat, s = L.ferryUI.summary(min), F = L.ferryUI;
    const dep = (d, t) => d ? `<span><small>${t}</small><b>${F.hm(d.t)}</b><em>${F.wait(d.wait)}</em></span>` : '';
    const located = km(pois[0]) !== null;
    const near = located ? sortPlaces(pois.filter(p => L.isTourism(p) && !p.sensitive)).slice(0, 5) : [];
    const tours = (L.tours || []).filter(t => t.featured);
    const events = L.eventsUI.html(null, 6, true);
    const html = `
      <button type="button" class="mx-ferry" data-go="ferry"><span class="mx-ferry-h">${L.explore.svg('ferry', 17)} Próximas barcazas <i>horario programado</i></span>
        <span class="mx-ferry-t">${dep(s.lemuy, 'Hacia Lemuy')}${dep(s.chiloe, 'Hacia Chiloé')}</span></button>
      ${events ? `<h3 class="mx-h">Próximas actividades</h3>${events}` : ''}
      <h3 class="mx-h">Imperdibles</h3><ul class="mc-row">${sortPlaces(top).map(card).join('')}</ul>
      <h3 class="mx-h">¿Qué buscas?</h3><div class="mx-grid">${L.explore.QUICK.filter(q => q.id !== 'barcazas' && q.id !== 'rutas').map(q =>
        `<button type="button" data-quick="${q.id}"><span style="--c:${q.color}">${L.explore.svg(q.icon, 19, 2)}</span>${esc(q.label)}</button>`).join('')}</div>
      <h3 class="mx-h">Cerca de ti</h3>
      ${located ? `<ul class="mx-list">${near.map(p => { const c = L.catMap[p.cat] || {}; return `<li><button type="button" data-place="${esc(p.id)}"><i style="background:${esc(c.color)}"></i><span><b>${esc(p.name)}</b><small>${esc(p.sector)} · ${esc(c.short || '')}</small></span><em>${kmText(p)}</em></button></li>`; }).join('')}</ul><p class="lm-fine">Distancia en línea recta.</p>`
        : `<button type="button" class="mx-loc" data-go="locate">${L.explore.svg('visit', 19)}<span><b>Usar mi ubicación</b><small>Se usa solo en tu teléfono, no se guarda ni se envía.</small></span></button>`}
      <div class="mx-hrow"><h3 class="mx-h">Rutas recomendadas</h3><button type="button" data-open="rutas">Ver las ${(L.tours || []).length}</button></div>
      <ul class="lm-cards">${tours.map(t => `<li><button type="button" class="lm-card" data-open="ruta" data-arg="${esc(t.id)}"><span class="lm-card-ico" style="--c:${esc(t.color)}">${L.explore.svg(t.icon, 18)}</span><span><b>${esc(t.name)}</b><small>${esc(t.duration)} · ${t.stops.length} paradas</small></span></button></li>`).join('')}</ul>
      <h3 class="mx-h">Sectores de la isla</h3><div class="mx-sectors">${(L.sectors || []).map(x => `<button type="button" data-sector="${esc(x.id)}">${esc(x.id)}</button>`).join('')}</div>
      <h3 class="mx-h">Planifica tu viaje</h3>
      <nav class="mx-links" aria-label="Guías"><a href="/como-llegar/">Cómo llegar</a><a href="/horarios-barcaza-lemuy/">Horario completo de la barcaza</a><a href="/alojamientos/">Dónde alojar</a><a href="/iglesias-unesco/">Iglesias UNESCO</a></nav>`;
    return {
      title: 'Explorar Lemuy', html,
      bind(body) {
        body.querySelectorAll('[data-quick]').forEach(b => b.addEventListener('click', () => { L.explore.close(); L.explore.runQuick(b.dataset.quick); }));
        body.querySelectorAll('[data-sector]').forEach(b => b.addEventListener('click', () => { L.explore.close(); app().sector(b.dataset.sector); }));
        body.querySelector('[data-go=ferry]').addEventListener('click', () => app().openFerry());
        const loc = body.querySelector('[data-go=locate]');
        if (loc) loc.addEventListener('click', () => app().locate(false));
      }
    };
  };

  // ------------------------------------------------ carrusel de resultados
  let railKey = '', timer = 0;
  const rail = () => document.getElementById('rail');
  // opts: { title, list, onFocus(poi) , onClose() }. Sin title se oculta.
  function setRail(opts) {
    const el = rail();
    const on = !!(opts && opts.title);
    el.hidden = !on;
    document.body.classList.toggle('has-rail', on);
    if (!on) { railKey = ''; el.innerHTML = ''; return; }
    const list = sortPlaces(opts.list);
    const key = opts.title + '|' + list.map(p => p.id + kmText(p)).join();
    if (key === railKey) return;
    railKey = key;
    el.innerHTML = `<div class="rail-h"><b>${esc(opts.title)}</b><span>${list.length === 1 ? '1 lugar' : list.length + ' lugares'}</span><button type="button" class="rail-x" aria-label="Quitar filtro ${esc(opts.title)}">${L.explore.svg('close', 17, 2.4)}</button></div>
      ${list.length ? `<ul class="mc-row">${list.map(card).join('')}</ul>` : '<p class="rail-0">No hay lugares registrados con este filtro.</p>'}`;
    el.querySelector('.rail-x').addEventListener('click', opts.onClose);
    el.querySelectorAll('[data-place]').forEach(b => b.addEventListener('click', () => app().select(b.dataset.place)));
    const row = el.querySelector('.mc-row');
    if (row) row.addEventListener('scroll', () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        const x = row.getBoundingClientRect().left;
        const atEnd = row.scrollLeft + row.clientWidth >= row.scrollWidth - 4;
        const cards = [...row.children];
        const li = atEnd ? cards[cards.length - 1] : cards.find(c => c.getBoundingClientRect().left >= x - 20);
        const b = li && li.querySelector('[data-place]');
        if (b) opts.onFocus(app().byId(b.dataset.place));
      }, 140);
    }, { passive: true });
  }

  L.mobileUI = { setRail, thumb, sortPlaces };
})();
