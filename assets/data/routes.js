// =============================================================================
// RUTAS TURÍSTICAS (solo lugares reales de places.js)
//   id / slug:  identificador estable (se usa en el enlace ?ruta=slug y en /rutas/slug/)
//   stops:      ids de places.js en orden de visita
//   days:       (opcional) índice de la parada donde empieza cada día extra
//   duration:   duración sugerida (texto). Las distancias y tiempos de manejo
//               se calculan sobre la red de caminos del mapa.
//   img + imgCredit / photo: panorámica de la ruta: foto propia (ruta local) o clave de
//               photos.js. caption: qué muestra.
//   tips:       recomendaciones prácticas generales (sin inventar horarios/precios)
// Para crear una ruta: ver docs/DATOS.md. Valida con tools/validate_data.py.
// =============================================================================
var LEMUY = window.LEMUY = window.LEMUY || {};
LEMUY.tours = /*JSON*/[
 { "id": "tres-iglesias", "slug": "tres-iglesias-unesco", "name": "Ruta de las tres iglesias UNESCO",
   "icon": "church", "color": "#0f766e", "duration": "Medio día", "featured": true,
   "img": "/assets/fotos/aldachildo-iglesia.webp", "imgCredit": "Foto: isladelemuy.cl", "caption": "Iglesia de Aldachildo",
   "summary": "Las tres iglesias de madera de Lemuy declaradas Patrimonio de la Humanidad: Ichuac, Aldachildo y Detif.",
   "stops": ["c_igl1", "c_igl2", "c_igl3"],
   "tips": ["Las iglesias suelen abrir en fiestas patronales o con visitas guiadas: consulta antes en la Municipalidad.", "Detif está al final de la península: calcula el regreso a la barcaza."] },
 { "id": "miradores-playas", "slug": "miradores-y-playas", "name": "Miradores y playas",
   "icon": "view", "color": "#0891b2", "duration": "Medio día a un día", "featured": true,
   "img": "/assets/fotos/detif-playa.webp", "imgCredit": "Foto: isladelemuy.cl", "caption": "Costa cerca de Detif",
   "summary": "Bahía de Puqueldón, el parador del Muelle de los Brujos, el mirador de Liucura y las puntas y playas de la península de Detif.",
   "stops": ["c_par8", "c_cos1", "osm_w1355909261", "osm_n5330009021", "c_par6", "c_par7"],
   "tips": ["Lleva cortaviento: en las puntas el viento es fuerte.", "Algunos caminos a las puntas son de ripio o huella."] },
 { "id": "gastronomica", "slug": "ruta-gastronomica", "name": "Ruta gastronómica",
   "icon": "food", "color": "#d97706", "duration": "Un día",
   "photo": "curanto_lemuy1", "caption": "Curanto en hoyo, Chiloé",
   "summary": "Fogones, comedores y food trucks registrados en Turismo de la Municipalidad, de Chulchuy a Detif.",
   "stops": ["muni_13", "muni_1", "muni_0", "muni_19", "osm_n7038634187"],
   "tips": ["Los horarios cambian según temporada: llama antes de ir.", "Lleva efectivo: hay un solo cajero automático en la isla (Plaza de Puqueldón)."] },
 { "id": "naturaleza", "slug": "naturaleza-y-aventura", "name": "Naturaleza y aventura",
   "icon": "forest", "color": "#15803d", "duration": "Un día",
   "img": "/assets/fotos/puqueldon-campos.webp", "imgCredit": "Foto: isladelemuy.cl", "caption": "Campos y bosque de Puqueldón",
   "summary": "Parque Aventura El Caleuche, la Reserva Pindal, las lagunas de altura de Puchilco y Punta Lima.",
   "stops": ["muni_14", "muni_16", "c_par4", "c_par6"],
   "tips": ["Coordina por teléfono la visita a parques y reservas privadas.", "Usa calzado para barro: el clima de Chiloé cambia rápido."] },
 { "id": "mitologia", "slug": "mitologia-y-patrimonio-chilote", "name": "Mitología y patrimonio chilote",
   "icon": "myth", "color": "#ca8a04", "duration": "Medio día",
   "photo": "muelle_brujos", "caption": "Mirador del Muelle de los Brujos",
   "summary": "El parador dedicado a la mitología chilota, la iglesia de Ichuac, el recinto de la Fiesta Costumbrista y Punta Lima (Punta Bruja).",
   "stops": ["c_par8", "c_igl1", "c_par2", "c_par6"],
   "tips": ["En verano se realizan fiestas costumbristas: revisa el calendario municipal."] },
 { "id": "familia", "slug": "en-familia", "name": "En familia",
   "icon": "family", "color": "#db2777", "duration": "Medio día",
   "photo": "plaza_puqueldon", "caption": "Plaza de Armas de Puqueldón",
   "summary": "Paseos tranquilos y espacios abiertos: Plaza de Armas, costanera, el parador con pasarela y columpios y los parques de Hueñoco.",
   "stops": ["c_plz1", "c_cos1", "c_par8", "c_par2", "muni_14"],
   "tips": ["En la Plaza de Puqueldón hay servicios: CESFAM, cajero y comercio cercano."] },
 { "id": "medio-dia", "slug": "lemuy-en-medio-dia", "name": "Lemuy en medio día",
   "icon": "clock", "color": "#2563eb", "duration": "Medio día", "featured": true,
   "img": "/assets/fotos/puqueldon-bahia.webp", "imgCredit": "Foto: isladelemuy.cl", "caption": "Puqueldón y su bahía",
   "summary": "Lo esencial si vienes por pocas horas: Ichuac, el Muelle de los Brujos y el centro de Puqueldón, volviendo por la misma barcaza.",
   "stops": ["c_fer1", "c_igl1", "c_par8", "c_plz1", "c_cos1"],
   "tips": ["Revisa la próxima salida de barcaza antes de volver."] },
 { "id": "un-dia", "slug": "lemuy-en-un-dia", "name": "Lemuy en un día",
   "icon": "sun", "color": "#ea580c", "duration": "Un día",
   "img": "/assets/fotos/aldachildo-costa.webp", "imgCredit": "Foto: isladelemuy.cl", "caption": "Bahía de Aldachildo",
   "summary": "Las tres iglesias UNESCO, Puqueldón, Hueñoco, las lagunas de Puchilco y Punta Lima en un día completo.",
   "stops": ["c_fer1", "c_igl1", "c_par8", "c_plz1", "c_par2", "c_igl2", "c_par4", "c_igl3", "c_par6"],
   "tips": ["Carga combustible en la única bencinera de la isla (Hueñoco).", "Lleva efectivo y algo para comer en ruta."] },
 { "id": "dos-dias", "slug": "lemuy-en-dos-dias", "name": "Lemuy en dos días",
   "icon": "calendar", "color": "#7c3aed", "duration": "Dos días", "days": [8],
   "img": "/assets/fotos/puqueldon-costa.webp", "imgCredit": "Foto: isladelemuy.cl", "caption": "Costa de Puqueldón",
   "summary": "Día 1: oeste y norte (Ichuac, Puqueldón, Hueñoco, Aldachildo, Punta Chalihue). Día 2: costa este y península de Detif.",
   "stops": ["c_fer1", "c_igl1", "c_par8", "c_plz1", "c_cos1", "c_par2", "c_igl2", "c_zoi8", "c_par4", "osm_w1355909261", "c_igl3", "osm_n5330009021", "c_par7", "c_zoi10"],
   "tips": ["Reserva alojamiento con anticipación: la oferta en la isla es pequeña.", "Revisa el pronóstico: las puntas son expuestas al viento."] },
 { "id": "fotografica", "slug": "ruta-fotografica", "name": "Ruta fotográfica",
   "icon": "camera", "color": "#475569", "duration": "Un día",
   "photo": "punta_detif", "caption": "Punta Detif",
   "summary": "Puntos con buena vista para fotografiar iglesias, la bahía de Puqueldón y los cabos de Detif.",
   "stops": ["c_zoi9", "c_igl1", "c_par8", "c_igl4", "c_cos1", "c_igl2", "c_igl3", "c_par6", "c_zoi10"],
   "tips": ["La luz de la tarde favorece las fachadas que miran al poniente.", "Pide permiso antes de fotografiar a personas o propiedades privadas."] }
]/*FIN*/;
