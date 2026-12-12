// =============================================================================
// FICHAS DE LUGAR: campos opcionales, acciones y lugares cercanos (compartido)
// Solo se muestran los campos que tienen datos reales en places.js.
//   LEMUY.cards.extraHtml(poi)        -> HTML (información + acciones + cercanos)
//   LEMUY.cards.bind(el, poi, onSelect)
//   LEMUY.cards.placeholderHtml(poi)  -> recurso visual neutro si no hay foto
// =============================================================================
(function () {
  'use strict';
  const L = window.LEMUY = window.LEMUY || {};
  const { esc } = L.util;
  const svg = (n, s, w) => L.explore.svg(n, s, w);

  // Teléfonos chilenos: "56983193540" -> "+56 9 8319 3540"; tel: "+56983193540"
  function phone(raw) {
    const d = String(raw || '').replace(/[^\d+]/g, '');
    if (!d) return null;
    if (/^\d{3}$/.test(d)) return { label: d, tel: d };            // 131, 132, 133
    if (/^600\d{7}$/.test(d)) return { label: `600 ${d.slice(3, 6)} ${d.slice(6)}`, tel: d };
    let n = d.replace(/^\+/, '');
    if (n.length === 9) n = '56' + n;
    if (/^569\d{8}$/.test(n)) return { label: `+56 9 ${n.slice(3, 7)} ${n.slice(7)}`, tel: '+' + n, mobile: true };
    if (/^56\d{9}$/.test(n)) return { label: `+56 ${n.slice(2, 4)} ${n.slice(4, 7)} ${n.slice(7)}`, tel: '+' + n };
    return { label: raw, tel: d };
  }

  function haversine(a, b) {
    const R = 6371, t = Math.PI / 180;
    const dLat = (b.lat - a.lat) * t, dLon = (b.lon - a.lon) * t;
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * t) * Math.cos(b.lat * t) * Math.sin(dLon / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(h));
  }

  function nearby(poi, n) {
    const app = L.app;
    return app.pois()
      .filter(p => p.id !== poi.id && !p.isCustom && (L.isTourism(p) || ['bencineras', 'negocios', 'bancos_atm', 'salud_emergencias'].includes(p.cat)) && !p.sensitive)
      .map(p => ({ p, km: haversine(poi, p) }))
      .filter(x => x.km < 6)
      .sort((a, b) => (a.km + (L.isTourism(a.p) ? 0 : 0.4)) - (b.km + (L.isTourism(b.p) ? 0 : 0.4)))
      .slice(0, n || 4);
  }
  const fmtDist = km => km < 1 ? `${Math.round(km * 100) * 10} m` : `${km.toFixed(1).replace('.', ',')} km`;

  const FIELDS = [
    ['hours', 'Horario'], ['prices', 'Precios'], ['duration', 'Duración de la visita'], ['difficulty', 'Acceso'],
    ['parking', 'Estacionamiento'], ['accessibility', 'Accesibilidad']
  ];

  function extraHtml(poi) {
    if (!poi || !L.app) return '';
    const rows = [];
    FIELDS.forEach(([k, label]) => { if (poi[k]) rows.push(`<div><dt>${label}</dt><dd>${esc(poi[k])}</dd></div>`); });
    if (poi.services && poi.services.length) rows.push(`<div><dt>Servicios</dt><dd>${poi.services.map(esc).join(' · ')}</dd></div>`);
    const ph = phone(poi.phone);
    const wa = poi.whatsapp ? phone(poi.whatsapp) : null;
    const links = [];
    if (poi.web) links.push(`<a href="${esc(poi.web)}" target="_blank" rel="noopener">Sitio web</a>`);
    (poi.social || []).forEach(s => { const url = typeof s === 'string' ? s : s.url; const name = typeof s === 'string' ? 'Redes sociales' : (s.name || 'Redes sociales'); links.push(`<a href="${esc(url)}" target="_blank" rel="noopener">${esc(name)}</a>`); });
    if (links.length) rows.push(`<div><dt>Enlaces</dt><dd>${links.join(' · ')}</dd></div>`);

    const fav = L.store.isFav(poi.id);
    const inTrip = L.explore.inTrip(poi.id);
    const acts = [];
    if (ph) acts.push(`<a class="lm-act" href="tel:${esc(ph.tel)}">${svg('phone', 17)}<span>Llamar</span></a>`);
    if (wa) acts.push(`<a class="lm-act" href="https://wa.me/${esc(wa.tel.replace('+', ''))}" target="_blank" rel="noopener">${svg('chat', 17)}<span>WhatsApp</span></a>`);
    if (!poi.isCustom) {
      acts.push(`<button type="button" class="lm-act ${fav ? 'is-on' : ''}" data-card="fav" aria-pressed="${fav}">${svg('heart', 17)}<span>${fav ? 'Favorito' : 'Guardar'}</span></button>`);
      acts.push(`<button type="button" class="lm-act ${inTrip ? 'is-on' : ''}" data-card="trip" aria-pressed="${inTrip}">${svg('route', 17)}<span>${inTrip ? 'En recorrido' : 'Recorrido'}</span></button>`);
      acts.push(`<button type="button" class="lm-act" data-card="share">${svg('share', 17)}<span>Compartir</span></button>`);
    }
    const near = poi.isCustom ? [] : nearby(poi, 4);
    const verified = poi.verifiedAt ? `Verificado: ${esc(poi.verifiedAt)}` : '';
    const source = poi.source ? `Fuente: ${esc(poi.source)}` : '';
    return `<div class="lm-cardx">
      ${ph ? `<p class="lm-cardx-phone">${svg('phone', 14)} <a href="tel:${esc(ph.tel)}">${esc(ph.label)}</a></p>` : ''}
      ${poi.history ? `<details class="lm-cardx-hist"><summary>Historia</summary><p>${esc(poi.history)}</p></details>` : ''}
      ${rows.length ? `<dl class="lm-cardx-facts">${rows.join('')}</dl>` : ''}
      <div class="lm-acts">${acts.join('')}</div>
      ${near.length ? `<div class="lm-near"><h3 class="lm-h3">Cerca de aquí</h3><ul>${near.map(({ p, km }) => {
        const c = L.catMap[p.cat] || {};
        return `<li><button type="button" data-near="${esc(p.id)}"><span class="lm-sr-dot" style="background:${c.color};width:24px;height:24px;border-radius:7px"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">${c.svg}</svg></span><span class="lm-near-name">${esc(p.name)}</span><span class="lm-near-d">${fmtDist(km)}</span></button></li>`;
      }).join('')}</ul><p class="lm-fine">Distancia en línea recta.</p></div>` : ''}
      ${!poi.isCustom ? `<p class="lm-cardx-src">${[source, verified].filter(Boolean).join(' · ')}${source || verified ? ' · ' : ''}<button type="button" data-card="fix">Sugerir corrección</button> · <a href="/lugares/${esc(poi.slug || L.util.slugify(poi.name))}/">Ficha completa</a></p>` : ''}
    </div>`;
  }

  function bind(el, poi, onSelect) {
    if (!el || !poi) return;
    const rerender = () => { el.innerHTML = extraHtml(poi); bind(el, poi, onSelect); };
    el.querySelectorAll('[data-card]').forEach(b => b.addEventListener('click', () => {
      const a = b.dataset.card;
      if (a === 'fav') { const on = L.store.toggleFav(poi.id); L.explore.toast(on ? 'Guardado en favoritos' : 'Quitado de favoritos', on ? 'heart' : null, '#e11d48'); rerender(); if (L.explore.isOpen('pasaporte')) L.explore.refresh(); }
      else if (a === 'trip') { L.explore.toggleTrip(poi.id); rerender(); }
      else if (a === 'share') {
        const base = (location.origin && location.origin.startsWith('http') ? location.origin : 'https://isladelemuy.cl') + '/';
        L.explore.shareLink(`${base}?lugar=${encodeURIComponent(poi.id)}`, poi.name, `${poi.name} · Isla de Lemuy`);
      }
      else if (a === 'fix') L.explore.open('corregir', poi.id);
    }));
    el.querySelectorAll('[data-near]').forEach(b => b.addEventListener('click', () => onSelect ? onSelect(b.dataset.near) : L.app.select(b.dataset.near)));
  }

  // Recurso visual neutro por categoría (no es una foto del lugar).
  function placeholderHtml(poi) {
    const c = L.catMap[poi.cat] || { color: '#64748b', svg: '' };
    return `<div class="lm-ph" style="--c:${c.color}" role="img" aria-label="Sin fotografía disponible de ${esc(poi.name)}">
      <svg width="46" height="46" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${c.svg}</svg>
      <span>Sin fotografía disponible</span></div>`;
  }

  L.cards = { extraHtml, bind, placeholderHtml, phone, nearby, haversine };
})();
