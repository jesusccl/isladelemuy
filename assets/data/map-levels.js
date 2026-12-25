// =============================================================================
// QUÉ SE VE EN EL MAPA SEGÚN EL ACERCAMIENTO (modo «Explorar Lemuy»)
//   emblems:    ids con ilustración isométrica grande. Se ven siempre.
//   highlights: pocos lugares de naturaleza que también se ven con la isla completa.
//   towns:      nombres de localidades que sirven de entrada. text = rótulo del mapa,
//               sector = id de categories.js que se abre al tocarlo.
// El resto de los niveles se decide por tipo de lugar en assets/js/markers.js.
// =============================================================================
var LEMUY = window.LEMUY = window.LEMUY || {};
LEMUY.mapLevels = /*JSON*/{
 "emblems": ["c_igl1", "c_igl2", "c_igl3", "c_par8"],
 "highlights": ["c_par4", "osm_w1355909261", "osm_n5330009021", "muni_16", "c_zoi8"],
 "towns": [
  { "text": "PUQUELDÓN", "sector": "Puqueldón" },
  { "text": "ALDACHILDO", "sector": "Aldachildo" },
  { "text": "ICHUAC", "sector": "Ichuac" },
  { "text": "DETIF", "sector": "Detif" },
  { "text": "CHULCHUY", "sector": "Chulchuy" },
  { "text": "HUICHA", "sector": "Huicha (Chiloé)" },
  { "text": "LIUCURA", "sector": "Liucura" },
  { "text": "LINCAY", "sector": "Lincay" },
  { "text": "SAN AGUSTÍN", "sector": "San Agustín" },
  { "text": "PUCHILCO", "sector": "Puchilco / Marico" },
  { "text": "HUEÑOCO", "sector": "Hueñoco / Pindal", "level": 1 }
 ]
}/*FIN*/;
