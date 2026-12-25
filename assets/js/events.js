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

  // Misma prioridad que el calendario: foto propia, foto del lugar o ilustración.
  function media(x) {
    if (x.img) return `<img src="${esc(x.img)}" alt="" loading="lazy" decoding="async"><span class="mc-credit">${esc([x.caption, x.imgCredit].filter(Boolean).join(' · '))}</span>`;
    if (x.photo && L.photos.pool[x.photo]) {
      const c = L.photos.credits[x.photo], url = L.photos.pool[x.photo];
      return `<img src="${esc(L.mobileUI ? L.mobileUI.thumb(url) : url)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="this.remove()"><span class="mc-credit">${esc(x.caption)} · ${esc(c[0])} · ${esc(c[1])}</span>`;
    }
    return `<img src="/assets/ilustraciones/${esc(x.art)}.svg" alt="" loading="lazy" decoding="async">`;
  }

  // cards: carrusel con imágenes (celular). Sin cards: lista compacta (computador).
  function html(now, n, cards) {
    const day = today(now), list = upcoming(day);
    if (!list.length) return '';
    const ecl = L.eclipse && L.eclipse.date >= day;
    const li = x => {
      const pic = cards ? `<span class="ev-m">${media(x)}</span>` : '';
      const d = new Date(x.start + 'T12:00:00Z');
      const live = x.start <= day;
      return `<li><a href="/calendario-verano/#${esc(x.id)}">${pic}<span class="ev-d"><b>${d.getUTCDate()}</b>${MES[d.getUTCMonth()]}</span><span class="ev-t"><b>${esc(x.name)}</b><small>${live ? 'Hoy' : DOW[d.getUTCDay()]} · ${esc(x.place || 'Lugar por confirmar')}</small></span></a></li>`;
    };
    return `${ecl ? `<a class="ev-ecl" href="/eclipse-2027/"><i aria-hidden="true"></i><span><b>Eclipse anillo de fuego</b><small>6 de febrero, ${esc(L.eclipse.max)} h · visible desde toda la isla</small></span></a>` : ''}
      <ul class="${cards ? 'ev-cards' : 'ev-list'}">${list.slice(0, n || 3).map(li).join('')}</ul>
      <a class="ev-all" href="/calendario-verano/">Ver calendario ${esc(L.events.season.toLowerCase())}</a>`;
  }

  // Ícono del eclipse en el mapa. Va sobre el mar porque el eclipse se ve desde
  // toda la isla, no desde un punto. x, y: coordenadas del lienzo de cada mapa.
  // Devuelve la función que lo reubica en cada dibujo; pasada la fecha no lo crea.
  function eclipsePin(canvas, x, y) {
    const day = today(), e = L.eclipse;
    if (!e || e.date < day) return () => {};
    const d = new Date(e.date + 'T12:00:00Z');
    const left = Math.round((d - new Date(day + 'T12:00:00Z')) / 864e5);
    const when = left === 0 ? `Hoy, ${e.max} h` : left === 1 ? 'Es mañana' : `Faltan ${left} días`;
    const a = document.createElement('a');
    a.id = 'eclipsePin';
    a.href = '/eclipse-2027/';
    a.draggable = false;
    a.innerHTML = `<i aria-hidden="true"></i><span><b>Eclipse ${d.getUTCDate()} ${MES[d.getUTCMonth()]}</b><small>${esc(when)}</small></span>`;
    // La rueda del mouse sobre el ícono sigue acercando el mapa.
    a.addEventListener('wheel', ev => { ev.preventDefault(); canvas.dispatchEvent(new WheelEvent('wheel', ev)); }, { passive: false });
    canvas.after(a);
    return toScreen => {
      const p = toScreen(x, y);
      const off = p.x < -80 || p.y < -40 || p.x > canvas.clientWidth + 80 || p.y > canvas.clientHeight + 40;
      a.style.visibility = off ? 'hidden' : 'visible';
      if (!off) a.style.transform = `translate(${Math.round(p.x)}px, ${Math.round(p.y)}px) translate(-50%, -50%)`;
    };
  }
  L.eventsUI = { html, today, upcoming, eclipsePin };

  // Computador: bloque fijo en la pestaña Inicio.
  const box = document.getElementById('sbEvents');
  if (box) {
    const h = html();
    if (h) box.querySelector('.ev-body').innerHTML = h; else box.remove();
  }
})();
