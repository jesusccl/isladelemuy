// =============================================================================
// PASAPORTE: libreta coleccionable con un sello ilustrado por cada atractivo.
// Se abre dentro del panel compartido: LEMUY.explore.open('pasaporte').
// Los datos son los de siempre (visitados, sellos, rutas, favoritos en este
// navegador): aquí solo cambia cómo se muestran.
// =============================================================================
(function () {
  'use strict';
  const L = window.LEMUY = window.LEMUY || {};
  const X = L.explore, S = L.store, esc = L.util.esc, app = () => L.app;
  const INK = ['#8f3526', '#1f5266', '#35543a', '#5a3b26'];
  const hash = s => { let h = 7; for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h; };
  const MES = ['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC'];
  const date = iso => { const m = /^(\d{4})-(\d\d)-(\d\d)/.exec(iso || ''); return m ? `${m[3]} ${MES[m[2] - 1]} ${m[1]}` : ''; };
  const short = p => p.name.replace(/\s*\([^)]*\)/g, '').replace(/^Iglesia (Natividad de María|Jesús Nazareno|Santiago Apóstol) de /, 'Iglesia de ');
  let page = null, fresh = '';

  function stampSlot(p) {
    const h = hash(p.id), on = app().isVisited(p.id), key = L.illus.keyOf(p);
    const shape = p.cat === 'iglesias' ? 'c' : ['r', 'c', 'o'][h % 3];
    return `<li><button type="button" class="st ${on ? 'on' : ''} ${on && p.id === fresh ? 'is-new' : ''}" data-place="${esc(p.id)}" aria-label="${esc(p.name)}: ${on ? 'sellado ' + date(S.stamps[p.id]).toLowerCase() : 'sin sello'}">
      <span class="st-i st-${shape}" style="--ink:${INK[h % 4]};--r:${(h >> 3) % 15 - 7}deg" data-k="${key}" data-ink="${INK[h % 4]}"></span>
      <b>${esc(short(p))}</b><small>${on ? date(S.stamps[p.id]) || 'Visitado' : '&nbsp;'}</small></button></li>`;
  }

  function build() {
    X.checkBadges(true);
    const all = X.passportPlaces(), vis = all.filter(p => app().isVisited(p.id));
    const pct = all.length ? Math.round(vis.length / all.length * 100) : 0;
    const sectors = (L.sectors || []).filter(s => s.onIsland && all.some(p => p.sector === s.id));
    const found = new Set(vis.map(p => p.sector)), tours = L.tours || [], done = tours.filter(t => S.toursDone[t.id]);
    const badges = (L.badges || []).map(b => ({ b, pr: X.badgeProgress(b) }));
    const favs = [...S.favs].map(id => app().byId(id)).filter(Boolean);
    const first = vis.map(p => S.stamps[p.id]).filter(Boolean).sort()[0];
    const H = Math.max(380, Math.min(600, innerHeight - (app().mobile ? 330 : 300)));
    const pages = [];

    pages.push({ cls: 'pb-cover', name: 'Tapa', html: `<div class="pb-seal">${L.illus.stamp('ichuac', 150, '#e2c48d', '#27443a')}</div><p>Archipiélago de Chiloé</p><h3>Isla de Lemuy</h3><b>Pasaporte</b>` });

    const mrz = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/[^A-Z0-9]+/g, '<');
    const line = (a, n) => (mrz(a) + '<'.repeat(40)).slice(0, n);
    pages.push({ name: 'Registro', html: `<h3>Registro de viaje</h3>
      <div class="pb-id"><div class="pb-photo">${L.illus.svg('caserio', 104)}</div><dl>
        <div><dt>Destino</dt><dd>Isla de Lemuy, comuna de Puqueldón</dd></div>
        <div><dt>Primer sello</dt><dd>${first ? date(first) : 'Aún sin sellos'}</dd></div>
        <div><dt>Guardado en</dt><dd>Este navegador, sin registro</dd></div></dl></div>
      <div class="pb-sum"><div class="pb-big"><b>${vis.length}</b><span>de ${all.length} lugares turísticos<br>${pct}% de la isla</span></div>
        <dl><div><dt>Sectores</dt><dd>${found.size}/${sectors.length}</dd></div><div><dt>Rutas</dt><dd>${done.length}/${tours.length}</dd></div><div><dt>Insignias</dt><dd>${badges.filter(x => x.pr.done).length}/${badges.length}</dd></div></dl></div>
      ${vis.length ? '' : '<p class="pb-tip">Abre un lugar turístico y toca <b>Marcar visitado</b> para ganar tu primer sello.</p>'}
      <p class="pb-mrz" aria-hidden="true">${esc(line('LEMUY PUQUELDON CHILOE', 30))}<br>${esc(line(`CL${String(vis.length).padStart(3, '0')}<${String(all.length).padStart(3, '0')}<${(first || '').replace(/-/g, '')}`, 30))}</p>` });

    // Páginas de sellos: los sectores chicos comparten hoja; los grandes ocupan varias
    const ROW = 122, HEAD = 40, room = H - 56;
    let cur = null, used = 0;
    sectors.forEach(s => {
      const list = all.filter(p => p.sector === s.id), name = s.name.replace(/ \(.*\)/, '');
      for (let i = 0; i < list.length;) {
        const free = cur ? Math.floor((room - used - HEAD) / ROW) : 0, left = Math.ceil((list.length - i) / 3);
        if (!cur || free < Math.min(left, 2)) { cur = { name, html: '', first: s.id }; pages.push(cur); used = 0; }
        const rows = Math.max(1, Math.min(Math.floor((room - used - HEAD) / ROW), left)), part = list.slice(i, i + rows * 3);
        const got = list.filter(p => app().isVisited(p.id)).length;
        cur.html += `<h3>${esc(name)}${i ? ' <small>continúa</small>' : `<small>${got} de ${list.length} sellos</small>`}</h3><ul class="pb-st">${part.map(stampSlot).join('')}</ul>`;
        used += HEAD + rows * ROW; i += part.length;
      }
    });

    const per = Math.max(3, Math.floor((H - 100) / 78));
    for (let i = 0; i < badges.length; i += per) {
      pages.push({ name: 'Insignias', html: `<h3>Insignias${i ? ' <small>continúa</small>' : `<small>${badges.filter(x => x.pr.done).length} de ${badges.length}</small>`}</h3><ul class="pb-bd">${badges.slice(i, i + per).map(({ b, pr }) =>
        `<li class="${pr.done ? 'on' : ''}"><span style="--c:${esc(b.color)}">${X.svg(b.icon, 22, 1.8)}</span><div><b>${esc(b.name)}</b><small>${esc(b.how)}</small>${pr.done ? '<em>Desbloqueada</em>' : `<i><u style="width:${Math.round(pr.have / pr.need * 100)}%"></u></i><em>${pr.have}/${pr.need}</em>`}</div></li>`).join('')}</ul>` });
    }
    pages.push({ name: 'Rutas y favoritos', scroll: true, html: `<h3>Rutas completadas<small>${done.length} de ${tours.length}</small></h3>
      ${done.length ? `<ul class="pb-li">${done.map(t => `<li><button type="button" data-open="ruta" data-arg="${esc(t.id)}"><b>${esc(t.name)}</b><small>${date(S.toursDone[t.id])}</small></button></li>`).join('')}</ul>` : '<p class="pb-tip">Termina una ruta turística para anotarla aquí. <button type="button" class="pb-a" data-open="rutas">Ver rutas</button></p>'}
      <h3>Favoritos<small>${favs.length}</small></h3>
      ${favs.length ? `<ul class="pb-li">${favs.map(p => `<li><button type="button" data-place="${esc(p.id)}"><b>${esc(p.name)}</b><small>${esc(p.sector)}</small></button></li>`).join('')}</ul>` : '<p class="pb-tip">Toca «Guardar» en la ficha de un lugar para encontrarlo aquí.</p>'}` });

    return { pages, H, card: { pct, vis: vis.length, all: all.length, sectors: found.size, tours: done.length, badges: badges.filter(x => x.pr.done).map(x => x.b.name) } };
  }

  X.views.pasaporte = function () {
    const { pages, H, card } = build();
    const html = `<div class="pb" style="--h:${H}px">
      <div class="pb-book" tabindex="0" role="group" aria-label="Libreta del pasaporte. Usa las flechas para pasar las hojas.">${pages.map((p, i) =>
        `<section class="pb-p ${p.cls || ''} ${p.scroll ? 'pb-scroll' : ''}" aria-label="${esc(p.name)}">${p.html}${i ? `<span class="pb-n">${i}</span>` : ''}</section>`).join('')}</div>
      <div class="pb-nav"><button type="button" class="lm-icon-btn" data-go="-1" aria-label="Hoja anterior">${X.svg('up', 18)}</button>
        <select aria-label="Ir a una hoja">${pages.map((p, i) => `<option value="${i}">${esc(p.name)}</option>`).join('')}</select>
        <button type="button" class="lm-icon-btn" data-go="1" aria-label="Hoja siguiente">${X.svg('up', 18)}</button></div>
      <button type="button" class="lm-btn pb-share" data-act="card">${X.svg('share', 16)} Compartir mi pasaporte</button></div>`;
    return {
      title: 'Mi pasaporte Lemuy', html,
      bind(body) {
        const book = body.querySelector('.pb-book'), sel = body.querySelector('select'), secs = [...book.children];
        const [prev, next] = body.querySelectorAll('[data-go]');
        // Los sellos se dibujan solo en la hoja abierta y sus vecinas
        const fill = i => [i - 1, i, i + 1].forEach(k => secs[k] && secs[k].querySelectorAll('.st-i:empty').forEach(e => { e.innerHTML = L.illus.stamp(e.dataset.k, 74, e.dataset.ink, '#f7f0df'); }));
        const mark = i => { page = i; sel.value = i; prev.disabled = i === 0; next.disabled = i === secs.length - 1; fill(i); };
        const go = (i, now) => { i = Math.max(0, Math.min(secs.length - 1, i)); mark(i); book.scrollTo({ left: i * book.clientWidth, behavior: now || !L.motion.level ? 'instant' : 'smooth' }); };
        let t = 0;
        book.addEventListener('scroll', () => { clearTimeout(t); t = setTimeout(() => { const i = Math.round(book.scrollLeft / book.clientWidth); if (i !== page) mark(i); }, 90); }, { passive: true });
        book.addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); go(page + d); } });
        prev.addEventListener('click', () => go(page - 1)); next.addEventListener('click', () => go(page + 1));
        sel.addEventListener('change', () => go(+sel.value));
        secs[0].addEventListener('click', () => go(1));
        body.querySelector('[data-act=card]').addEventListener('click', () => X.shareCard(card));
        // Tras marcar un lugar, la libreta se abre en la hoja de ese sello
        const at = fresh ? secs.findIndex(s => s.querySelector('.is-new')) : -1;
        go(at > 0 ? at : page === null ? 0 : page, true);
        if (at > 0) setTimeout(() => { fresh = ''; }, 900);
      }
    };
  };
  L.passport = { stamped(id) { fresh = id; }, date };
})();
