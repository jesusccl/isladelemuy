// =============================================================================
// SUGERENCIAS DEL BUSCADOR (lista desplegable accesible, compartida)
// Uso:
//   LEMUY.searchUI.attach({
//     input, box,                 // <input> y contenedor de la lista
//     engine,                     // LEMUY.search.create(...)
//     getPois: () => [...],
//     isHidden: poi => bool,      // ¿el filtro activo lo oculta del mapa?
//     onPick: poi => {}, onIntent: intent => {}, onFerry: () => {},
//     onResetFilters: () => {}, onQuery: (q, res) => {}
//   })
// Teclado: ↓/↑ recorren, Enter abre, Esc cierra. ARIA combobox/listbox.
// =============================================================================
(function () {
  'use strict';
  const L = window.LEMUY = window.LEMUY || {};
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  let uid = 0;

  function icon(cat, size) {
    const c = L.catMap[cat] || { color: '#64748b', svg: '<circle cx="12" cy="12" r="4"/>' };
    return `<span class="lm-sr-dot" style="background:${c.color}"><svg width="${size || 14}" height="${size || 14}" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${c.svg}</svg></span>`;
  }

  function attach(o) {
    const { input, box } = o;
    const id = box.id || ('lmsr' + (++uid));
    const max = o.max || 8;
    let items = [];       // [{type, el, run}]
    let active = -1;
    let last = null;

    input.setAttribute('role', 'combobox');
    input.setAttribute('aria-autocomplete', 'list');
    input.setAttribute('aria-expanded', 'false');
    input.setAttribute('aria-controls', id);
    box.id = id;
    box.hidden = true;
    box.setAttribute('role', 'listbox');
    box.setAttribute('aria-label', 'Sugerencias de búsqueda');
    box.classList.add('lm-sr');

    function close() {
      box.classList.remove('show'); box.hidden = true; input.setAttribute('aria-expanded', 'false');
      input.removeAttribute('aria-activedescendant'); active = -1;
    }
    function open() { box.hidden = false; box.classList.add('show'); input.setAttribute('aria-expanded', 'true'); }

    function setActive(i) {
      items.forEach(it => it.el.classList.remove('is-active'));
      active = i;
      if (i >= 0 && items[i]) {
        items[i].el.classList.add('is-active');
        input.setAttribute('aria-activedescendant', items[i].el.id);
        items[i].el.scrollIntoView({ block: 'nearest' });
      } else input.removeAttribute('aria-activedescendant');
    }

    function render() {
      const q = input.value;
      if (!q.trim()) { close(); last = null; o.onQuery && o.onQuery('', null); return; }
      const res = o.engine.search(q, o.getPois());
      last = res;
      o.onQuery && o.onQuery(q, res);
      const parts = [];
      const acts = [];
      res.intents.forEach(it => {
        if (it.action === 'ferry') acts.push({ html: `<span class="lm-sr-act-ico" aria-hidden="true">⛴</span><span><b>Ver horarios de barcazas</b><small>Huicha ⇄ Chulchuy · próximas salidas</small></span>`, run: () => o.onFerry && o.onFerry() });
        else if (it.cats && it.cats.length) {
          const n = res.results.filter(r => it.cats.includes(r.poi.cat)).length;
          if (n > 1) acts.push({ html: `<span class="lm-sr-act-ico" aria-hidden="true">◎</span><span><b>Ver en el mapa: ${esc(it.label)}</b><small>${n} lugares${res.sector ? ' · ' + esc(res.sector.name) : ''}</small></span>`, run: () => o.onIntent && o.onIntent(it, res) });
        }
      });
      acts.slice(0, 2).forEach((a, i) => parts.push({ type: 'act', html: `<div class="lm-sr-item lm-sr-act" role="option" id="${id}-a${i}" aria-selected="false">${a.html}</div>`, run: a.run }));
      res.results.slice(0, max).forEach((r, i) => {
        const p = r.poi;
        const hidden = o.isHidden && o.isHidden(p);
        parts.push({
          type: 'poi',
          html: `<div class="lm-sr-item" role="option" id="${id}-p${i}" aria-selected="false">${icon(p.cat)}<span class="lm-sr-txt"><span class="lm-sr-title">${esc(p.name)}</span><span class="lm-sr-sub">${esc(p.region || p.sector)} · ${esc(p.subType || p.type || '')}${hidden ? ' · <em>oculto por filtros</em>' : ''}</span></span></div>`,
          run: () => o.onPick && o.onPick(p)
        });
      });
      let html = parts.map(p => p.html).join('');
      const hiddenN = o.isHidden ? res.results.filter(r => o.isHidden(r.poi)).length : 0;
      if (!res.results.length) {
        html += `<div class="lm-sr-empty">No encontramos “${esc(q.trim())}”. Prueba con <button type="button" data-q="dónde comer">dónde comer</button>, <button type="button" data-q="alojamiento">alojamiento</button>, <button type="button" data-q="iglesias">iglesias</button> o <button type="button" data-q="barcaza">barcaza</button>.</div>`;
      } else if (res.results.length > max) {
        html += `<div class="lm-sr-more">${res.results.length - max} resultados más en la lista</div>`;
      }
      if (hiddenN && o.onResetFilters) {
        html += `<div class="lm-sr-note">${hiddenN === 1 ? '1 resultado está oculto' : hiddenN + ' resultados están ocultos'} por los filtros activos. <button type="button" class="lm-sr-reset">Mostrar todo</button></div>`;
      }
      box.innerHTML = html;
      items = [];
      box.querySelectorAll('[role=option]').forEach((el, i) => {
        items.push({ el, run: parts[i].run });
        el.addEventListener('mousedown', e => e.preventDefault());
        el.addEventListener('click', () => { parts[i].run(); close(); });
      });
      box.querySelectorAll('[data-q]').forEach(b => {
        b.addEventListener('mousedown', e => e.preventDefault());
        b.addEventListener('click', () => { input.value = b.dataset.q; input.dispatchEvent(new Event('input', { bubbles: true })); input.focus(); });
      });
      const rb = box.querySelector('.lm-sr-reset');
      if (rb) { rb.addEventListener('mousedown', e => e.preventDefault()); rb.addEventListener('click', () => { o.onResetFilters(); render(); }); }
      setActive(-1);
      open();
    }

    input.addEventListener('input', render);
    input.addEventListener('focus', () => { if (input.value.trim()) render(); });
    input.addEventListener('blur', () => setTimeout(close, 120));
    input.addEventListener('keydown', e => {
      if (e.key === 'ArrowDown') { e.preventDefault(); if (box.hidden) render(); setActive(Math.min(items.length - 1, active + 1)); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(Math.max(-1, active - 1)); }
      else if (e.key === 'Enter') {
        e.preventDefault();
        if (active >= 0 && items[active]) { items[active].run(); close(); return; }
        if (!last) return;
        const fer = last.intents.find(i => i.action === 'ferry');
        if (fer && o.onFerry) { o.onFerry(); close(); return; }
        const it = last.intents.find(i => i.cats && i.cats.length);
        if (it && o.onIntent && last.results.length > 1) { o.onIntent(it, last); close(); return; }
        if (last.results[0]) { o.onPick(last.results[0].poi); close(); }
      } else if (e.key === 'Escape') {
        if (!box.hidden) { close(); e.stopPropagation(); }
        else if (input.value) { input.value = ''; render(); }
      }
    });
    return { render, close, last: () => last };
  }

  L.searchUI = { attach };
})();
