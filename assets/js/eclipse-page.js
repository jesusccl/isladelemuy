// Portada de la página del eclipse: cambia la imagen fija del anillo por la secuencia
// animada (assets/js/eclipse-art.js). Sin JavaScript o con «reducir movimiento» queda fija.
(function () {
  'use strict';
  const A = window.LEMUY && LEMUY.eclArt, box = document.querySelector('.eh-s');
  if (!A || !box) return;
  const cv = box.querySelector('canvas');
  const start = () => {
    A.loop(cv, { R: 1 / 6, cycle: LEMUY.eclipse.map.cycle, start: .3, fps: 16 });
    requestAnimationFrame(() => requestAnimationFrame(() => box.classList.add('is-live')));
  };
  // Primero se ve la portada fija; la animación parte con la página cargada y el equipo libre
  const idle = () => window.requestIdleCallback ? requestIdleCallback(start, { timeout: 1500 }) : setTimeout(start, 300);
  if (document.readyState === 'complete') idle(); else addEventListener('load', idle, { once: true });
})();
