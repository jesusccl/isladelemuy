// =============================================================================
// NÚCLEO COMPARTIDO DE ISLA LEMUY
// - Utilidades de datos (barcazas, categorías, lugares) a partir de assets/data.
// - Almacenamiento local (localStorage) con las MISMAS claves históricas, para
//   no perder visitados ni pines guardados por los usuarios.
// - Interfaz mínima "LEMUY.app" que cada mapa (escritorio / celular) registra
//   para que los módulos compartidos (rutas, pasaporte, fichas) funcionen igual.
// =============================================================================
(function () {
  'use strict';
  const L = window.LEMUY = window.LEMUY || {};

  // ---------------------------------------------------------------- utilidades
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmtCLP = n => '$' + Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const toMin = hhmm => { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m; };
  const slugify = t => String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  L.util = { esc, fmtCLP, toMin, slugify };

  // Hay canal para recibir sugerencias (correo o WhatsApp en assets/data/site.js)?
  // Si no, se ocultan los botones marcados con data-suggest.
  L.canSuggest = !!(L.site && (L.site.contactEmail || L.site.contactWhatsapp));
  if (!L.canSuggest && typeof document !== 'undefined') document.documentElement.classList.add('lm-no-suggest');

  // ------------------------------------------------------------------ categorías
  L.categories = (L.categoryGroups || []).flatMap(g => g.items);
  L.catMap = Object.fromEntries(L.categories.map(c => [c.id, c]));
  L.isTourism = poi => !!(poi && L.catMap[poi.cat] && L.catMap[poi.cat].kind === 'turismo');
  // Lugares que cuentan para el pasaporte: turísticos y no sensibles (no se exige
  // visitar cementerios, animitas, servicios públicos, escuelas ni emergencias).
  L.isPassportPlace = poi => L.isTourism(poi) && !poi.sensitive && !poi.custom && !poi.isCustom;

  // Iglesias destacadas en el mapa: las tres UNESCO más grandes, con halo dorado y
  // etiqueta; las demás iglesias y capillas, algo más grandes que el resto.
  L.isUnesco = poi => !!(poi && poi.cat === 'iglesias' && /UNESCO/.test((poi.type || '') + ' ' + (poi.name || '')));

  // ------------------------------------------------------------------- lugares
  // Convierte LEMUY.places al formato que usan los mapas (x/y desde lat/lon).
  L.buildPois = function (latLonToPx) {
    return (L.places || []).map(p => {
      const px = latLonToPx(p.lat, p.lon);
      return Object.assign({}, p, {
        x: Math.round(px.x * 10) / 10, y: Math.round(px.y * 10) / 10,
        region: p.sector, subType: p.type,
        desc: p.desc || '', phone: p.phone || '', address: p.address || '', gmap: p.gmap || '',
        slug: p.slug || slugify(p.name)
      });
    });
  };

  // ------------------------------------------------------------------- barcazas
  const F = L.ferry;
  L.ferryUtil = {
    // [[{dep, dir}]] por nave; dir 1 = hacia Lemuy (Huicha → Chulchuy), -1 = hacia Chiloé.
    naveSchedules() {
      return F.naves.map(n => {
        const out = [];
        n.rules.forEach(r => {
          const dir = r.dir === 'lemuy' ? 1 : -1;
          if (r.at) r.at.forEach(t => out.push({ dep: toMin(t), dir }));
          else for (let t = toMin(r.from); t <= toMin(r.to); t += r.every) out.push({ dep: t, dir });
        });
        return out.sort((a, b) => a.dep - b.dep);
      });
    },
    tariffRows() {
      return F.tariffs.items.map(t => ({
        label: t.unit ? `${t.label} (${t.unit})` : t.label,
        price: t.price === 0 ? 'Gratis' : fmtCLP(t.price),
        highlight: !!t.highlight
      }));
    },
    priceOf(id) { const t = F.tariffs.items.find(x => x.id === id); return t ? t.price : null; },
    // Próximas salidas programadas desde "minNow" (minutos desde 00:00 hora de Chile).
    nextDepartures(dirKey, minNow, count) {
      const dir = dirKey === 'lemuy' ? 1 : -1;
      const all = [];
      L.ferryUtil.naveSchedules().forEach((legs, i) => legs.forEach(l => { if (l.dir === dir) all.push({ dep: l.dep, nave: F.naves[i] }); }));
      all.sort((a, b) => a.dep - b.dep);
      const out = [];
      for (let day = 0; day < 2 && out.length < count; day++) {
        for (const d of all) {
          const t = d.dep + day * 1440;
          if (t >= minNow - 0.01 && out.length < count) {
            if (!out.length || out[out.length - 1].t !== t) out.push({ t, wait: t - minNow, nave: d.nave });
          }
        }
      }
      return out;
    }
  };

  // ------------------------------------------------------------ almacenamiento
  const KEYS = {
    visited: 'isladelemuy_visited_v1',   // histórica (no cambiar)
    custom: 'isladelemuy_custom_v1',     // histórica (no cambiar)
    favs: 'isladelemuy_favs_v1',
    trip: 'isladelemuy_trip_v1',
    tours: 'isladelemuy_tours_v1',
    stamps: 'isladelemuy_stamps_v1',
    view: 'isladelemuy_view_v1'
  };
  function load(k, fb) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : fb; } catch (_) { return fb; } }
  function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) {} }

  const listeners = {};
  const store = {
    KEYS, load, save,
    on(ev, fn) { (listeners[ev] = listeners[ev] || []).push(fn); },
    emit(ev, data) { (listeners[ev] || []).forEach(fn => { try { fn(data); } catch (e) { console.error(e); } }); },

    // Favoritos
    favs: new Set(load(KEYS.favs, [])),
    isFav(id) { return store.favs.has(id); },
    toggleFav(id) {
      store.favs.has(id) ? store.favs.delete(id) : store.favs.add(id);
      save(KEYS.favs, [...store.favs]); store.emit('change', { type: 'fav', id });
      return store.favs.has(id);
    },

    // Fecha de cada sello del pasaporte (se registra al marcar "visitado").
    stamps: load(KEYS.stamps, {}),
    stamp(id, on) {
      if (on) { if (!store.stamps[id]) store.stamps[id] = new Date().toISOString().slice(0, 10); }
      else delete store.stamps[id];
      save(KEYS.stamps, store.stamps);
    },

    // Recorrido propio: lista ordenada de ids de lugares.
    trip: load(KEYS.trip, { stops: [] }),
    saveTrip() { save(KEYS.trip, store.trip); store.emit('change', { type: 'trip' }); },

    // Rutas turísticas completadas: { idRuta: 'AAAA-MM-DD' }
    toursDone: load(KEYS.tours, {}),
    markTourDone(id) { store.toursDone[id] = new Date().toISOString().slice(0, 10); save(KEYS.tours, store.toursDone); store.emit('change', { type: 'tour', id }); }
  };
  L.store = store;

  // ----------------------------------------------------------- vista inicial
  // Prioridad: parámetros en la URL > última vista guardada > isla completa.
  L.initialView = {
    fromUrl() {
      try {
        const q = new URLSearchParams(location.search);
        const out = {};
        if (q.get('lugar')) out.place = q.get('lugar');
        if (q.get('ruta')) out.tour = q.get('ruta');
        if (q.get('recorrido')) out.trip = q.get('recorrido').split(',').filter(Boolean);
        if (q.get('sector')) out.sector = q.get('sector');
        if (q.get('ver')) out.panel = q.get('ver');
        return out;
      } catch (_) { return {}; }
    },
    // La última vista solo se recupera al volver atrás desde una página del sitio o al
    // recargar; al entrar de nuevo siempre se ve la isla completa.
    returning() {
      try { const n = performance.getEntriesByType('navigation')[0]; return n.type === 'back_forward' || (!!document.referrer && new URL(document.referrer).origin === location.origin); }
      catch (_) { return false; }
    },
    saved() { const v = load(KEYS.view, null); return v && Number.isFinite(v.x) && Number.isFinite(v.y) && Number.isFinite(v.z) ? v : null; },
    remember(x, y, z) { save(KEYS.view, { x: Math.round(x), y: Math.round(y), z: Math.round(z * 1000) / 1000 }); }
  };

  // Interfaz que registra cada mapa (ver index.html / mobile.html).
  L.app = L.app || null;
  L.registerApp = function (app) { L.app = app; store.emit('app', app); };
})();
