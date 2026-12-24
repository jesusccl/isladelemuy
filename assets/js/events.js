// =============================================================================
// PRÓXIMAS ACTIVIDADES en la portada (index.html y mobile.html)
// Lee assets/data/events.js y muestra lo que viene según la fecha de Chile.
// Al terminar la temporada devuelve '' y el bloque desaparece solo.
// =============================================================================
(function () {
  'use strict';
  const L = window.LEMUY = window.LEMUY || {};
  const esc = L.util.esc;
  const DOW = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
  const MES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
  // AAAA-MM-DD en hora de Chile, sin importar la zona horaria del visitante.
  const today = now => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Santiago', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now || new Date());
  const upcoming = day => ((L.events || {}).items || []).filter(x => (x.end || x.start) >= day);

  function html(now, n) {
    const day = today(now), list = upcoming(day);
    if (!list.length) return '';
    const ecl = L.eclipse && L.eclipse.date >= day;
    const li = x => {
      const d = new Date(x.start + 'T12:00:00Z');
      const live = x.start <= day;
      return `<li><a href="/calendario-verano/#${esc(x.id)}"><span class="ev-d"><b>${d.getUTCDate()}</b>${MES[d.getUTCMonth()]}</span><span class="ev-t"><b>${esc(x.name)}</b><small>${live ? 'Hoy' : DOW[d.getUTCDay()]} · ${esc(x.place || 'Lugar por confirmar')}</small></span></a></li>`;
    };
    return `${ecl ? `<a class="ev-ecl" href="/eclipse-2027/"><i aria-hidden="true"></i><span><b>Eclipse anillo de fuego</b><small>6 de febrero, ${esc(L.eclipse.max)} h · visible desde toda la isla</small></span></a>` : ''}
      <ul class="ev-list">${list.slice(0, n || 3).map(li).join('')}</ul>
      <a class="ev-all" href="/calendario-verano/">Ver calendario ${esc(L.events.season.toLowerCase())}</a>`;
  }
  L.eventsUI = { html, today, upcoming };

  // Computador: bloque fijo en la pestaña Inicio.
  const box = document.getElementById('sbEvents');
  if (box) {
    const h = html();
    if (h) box.querySelector('.ev-body').innerHTML = h; else box.remove();
  }
})();
