// Calendario y eclipse: cuenta regresiva, filtros por tipo, actividades pasadas
// y fotos de portada que se alternan. Sin JavaScript la página se lee completa.
(function () {
  'use strict';
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Santiago', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  const cards = [...document.querySelectorAll('.evc')];
  cards.forEach(c => c.classList.toggle('past', c.dataset.end < today));

  // --- cuenta regresiva: data-to = hora exacta (eclipse); si no, la próxima actividad
  const cd = document.getElementById('cd');
  const plural = (n, a, b) => `<b>${n}</b> ${n === 1 ? a : b}`;
  function tick() {
    if (cd.dataset.to) {
      const ms = new Date(cd.dataset.to) - Date.now();
      if (ms <= 0) { cd.hidden = true; return; }
      const m = Math.floor(ms / 60000);
      cd.innerHTML = `Faltan ${plural(Math.floor(m / 1440), 'día', 'días')} ${plural(Math.floor(m / 60) % 24, 'hora', 'horas')} ${plural(m % 60, 'minuto', 'minutos')} para el anillo`;
      setTimeout(tick, 15000);
    } else {
      const next = cards.find(c => c.dataset.end >= today);
      if (!next) return;
      const days = Math.round((new Date(next.dataset.start) - new Date(today)) / 864e5);
      const a = document.createElement('a');
      a.href = '#' + next.id; a.style.color = 'inherit';
      a.textContent = next.querySelector('h3').textContent;
      cd.innerHTML = days > 0 ? `${days === 1 ? 'Falta' : 'Faltan'} ${plural(days, 'día', 'días')} para la próxima: ` : '<b>Hoy:</b> ';
      cd.append(a);
    }
    cd.hidden = false;
  }
  if (cd) tick();

  // --- filtros
  const bar = document.querySelector('.fil');
  if (bar) {
    bar.hidden = false;
    bar.addEventListener('click', ev => {
      const b = ev.target.closest('button');
      if (!b) return;
      bar.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b));
      cards.forEach(c => { c.hidden = !!b.dataset.f && c.dataset.type !== b.dataset.f; });
      document.querySelectorAll('.mes').forEach(m => { m.hidden = !m.querySelector('.evc:not([hidden])'); });
    });
    // Un enlace a una actividad filtrada vuelve a mostrar todas.
    addEventListener('hashchange', () => {
      const t = document.getElementById(location.hash.slice(1));
      if (t && t.hidden) { bar.querySelector('[data-f=""]').click(); t.scrollIntoView(); }
    });
  }

  // --- portada: las demás fotos se descargan después de cargar la página
  const hx = document.querySelector('.hx');
  if (hx && !matchMedia('(prefers-reduced-motion: reduce)').matches && !(navigator.connection && navigator.connection.saveData)) {
    addEventListener('load', () => setInterval(() => {
      if (document.hidden) return;
      const all = [...hx.querySelectorAll(':scope > img')];
      if (all.length < 2) return;
      const i = all.findIndex(x => x.classList.contains('on'));
      const n = all[(i + 1) % all.length];
      const show = () => { all.forEach(x => x.classList.toggle('on', x === n)); };
      if (n.dataset.src) { n.addEventListener('load', show, { once: true }); n.src = n.dataset.src; delete n.dataset.src; } else if (n.complete && n.naturalWidth) show();
    }, 6000));
  }
})();
