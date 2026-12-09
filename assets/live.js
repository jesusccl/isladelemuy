// Capas en vivo compartidas por index.html y mobile.html:
//  - Vista satelital: Sentinel-2 cloudless 2024 (EOX), uso no comercial con atribución.
//  - Clima actual: Open-Meteo (gratuito, sin clave, atribución requerida).
// Este archivo se carga antes del script principal; solo usa globales al llamarse.
(function () {
  'use strict';

  // ---------------------------------------------------------------------------
  // Vista satelital
  // ---------------------------------------------------------------------------
  const SAT_URL = (z, x, y) =>
    `https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless-2024_3857/default/g/${z}/${y}/${x}.jpg`;

  // Color del mar en la imagen satelital: se usa fuera del mapa y para difuminar sus bordes.
  const SEA = '#060c0f';
  function fadeEdges(g, w, h) {
    const f = Math.round(Math.min(w, h) * 0.06);
    const edge = (x0, y0, x1, y1, rx, ry, rw, rh) => {
      const gr = g.createLinearGradient(x0, y0, x1, y1);
      gr.addColorStop(0, 'rgba(6,12,15,1)');
      gr.addColorStop(1, 'rgba(6,12,15,0)');
      g.fillStyle = gr;
      g.fillRect(rx, ry, rw, rh);
    };
    edge(0, 0, f, 0, 0, 0, f, h);
    edge(w, 0, w - f, 0, w - f, 0, f, h);
    edge(0, 0, 0, f, 0, 0, w, f);
    edge(0, h, 0, h - f, 0, h - f, w, f);
  }

  // Arma un canvas del tamaño del mapa (w x h) con las teselas del nivel z que cubren
  // TILE_META (definido en z14). Dibuja a medida que llegan y llama onProgress().
  function buildSatellite(meta, z, w, h, onProgress) {
    const k = Math.pow(2, z - meta.z);
    const X0 = meta.x0 * k, X1 = meta.x1 * k, Y0 = meta.y0 * k, Y1 = meta.y1 * k;
    const sx = w / (X1 - X0), sy = h / (Y1 - Y0);
    const canvas = document.createElement('canvas');
    canvas.width = w; canvas.height = h;
    const g = canvas.getContext('2d', { alpha: false });
    g.fillStyle = SEA;
    g.fillRect(0, 0, w, h);
    const state = { canvas, done: false, failed: 0 };
    let pending = 0;
    const finish = () => {
      if (--pending === 0) { fadeEdges(g, w, h); state.done = true; }
      onProgress && onProgress(state);
    };
    for (let ty = Math.floor(Y0); ty < Y1; ty++) {
      for (let tx = Math.floor(X0); tx < X1; tx++) {
        pending++;
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.decoding = 'async';
        img.onload = () => {
          g.drawImage(img, (tx - X0) * sx, (ty - Y0) * sy, Math.ceil(sx) + 1, Math.ceil(sy) + 1);
          finish();
        };
        img.onerror = () => { state.failed++; finish(); };
        img.src = SAT_URL(z, tx, ty);
      }
    }
    return state;
  }

  window.LemuySat = {
    attribution: 'Imagen satelital: Sentinel-2 cloudless 2024 por EOX IT Services GmbH (contiene datos Copernicus Sentinel modificados)',
    sea: SEA,
    build: buildSatellite
  };

  // ---------------------------------------------------------------------------
  // Clima actual en Lemuy (centro de la isla)
  // ---------------------------------------------------------------------------
  const WX_URL = 'https://api.open-meteo.com/v1/forecast?latitude=-42.62&longitude=-73.65' +
    '&current=temperature_2m,weather_code,wind_speed_10m,wind_gusts_10m,wind_direction_10m,precipitation' +
    '&wind_speed_unit=kmh&timezone=America%2FSantiago';
  const WX_REFRESH_MS = 15 * 60 * 1000;
  const GUST_WARN = 50; // km/h

  function wxLabel(code) {
    if (code === 0) return 'Despejado';
    if (code <= 2) return 'Parcial nublado';
    if (code === 3) return 'Nublado';
    if (code === 45 || code === 48) return 'Neblina';
    if (code >= 51 && code <= 57) return 'Llovizna';
    if (code >= 61 && code <= 67) return 'Lluvia';
    if (code >= 71 && code <= 77) return 'Nieve';
    if (code >= 80 && code <= 82) return 'Chubascos';
    if (code >= 85 && code <= 86) return 'Chubascos de nieve';
    if (code >= 95) return 'Tormenta';
    return 'Tiempo actual';
  }
  function wxIcon(code) {
    const a = 'width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"';
    const cloud = '<path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"/>';
    if (code === 0) return `<svg ${a}><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>`;
    if (code <= 3 || code === 45 || code === 48) return `<svg ${a}>${cloud}</svg>`;
    if (code >= 95) return `<svg ${a}><path d="M17.5 16H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"/><path d="M13 12l-3 5h4l-3 5"/></svg>`;
    return `<svg ${a}><path d="M17.5 15H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"/><path d="M8 19v2M12 19v2M16 19v2"/></svg>`;
  }
  function compass(deg) {
    const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO'];
    return dirs[Math.round(((deg % 360) + 360) % 360 / 45) % 8];
  }

  // el: botón/píldora donde se muestra. Se oculta si no hay datos.
  function startWeather(el) {
    if (!el) return;
    let timer = null;
    async function refresh() {
      try {
        const r = await fetch(WX_URL, { cache: 'no-store' });
        if (!r.ok) throw new Error('HTTP ' + r.status);
        const c = (await r.json()).current;
        const temp = Math.round(c.temperature_2m);
        const wind = Math.round(c.wind_speed_10m);
        const gust = Math.round(c.wind_gusts_10m);
        const windy = gust >= GUST_WARN;
        el.innerHTML = `${wxIcon(c.weather_code)}<span class="wx-temp">${temp}°</span>` +
          `<span class="wx-wind">${windy ? 'Ráfagas ' + gust : wind} km/h ${compass(c.wind_direction_10m)}</span>`;
        el.classList.toggle('wx-windy', windy);
        const hora = String(c.time || '').slice(11, 16);
        el.title = `${wxLabel(c.weather_code)} en Isla de Lemuy · ${temp} °C\n` +
          `Viento ${wind} km/h desde el ${compass(c.wind_direction_10m)}, ráfagas de ${gust} km/h\n` +
          `Precipitación: ${c.precipitation} mm` + (hora ? ` · actualizado ${hora}` : '') +
          `\nDatos: Open-Meteo.com`;
        el.setAttribute('aria-label', `${wxLabel(c.weather_code)}, ${temp} grados, viento ${wind} kilómetros por hora`);
        el.hidden = false;
      } catch (_) {
        // Sin conexión o servicio caído: se deja el último dato o se oculta y se reintenta en 1 min.
        if (!el.innerHTML) { el.hidden = true; setTimeout(refresh, 60 * 1000); }
      }
    }
    refresh();
    timer = setInterval(() => { if (!document.hidden) refresh(); }, WX_REFRESH_MS);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });
    return () => clearInterval(timer);
  }

  window.LemuyWeather = { start: startWeather };
})();
