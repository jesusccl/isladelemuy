// =============================================================================
// CALENDARIO DE ACTIVIDADES (fuente: afiche oficial de la Municipalidad)
//   start / end:  AAAA-MM-DD. "end" solo si dura más de un día.
//   place:        lugar tal como lo informa el afiche. Vacío = el afiche no lo dice
//                 y la página muestra «Lugar por confirmar».
//   placeId:      (opcional) id de places.js, para enlazar la ficha y el mapa.
//   sector:       (opcional) id de categories.js > sectors.
//   type:         gastronomia | tradicion | musica | deporte (color y filtro).
//   Imagen (se usa la primera que exista):
//     img + imgCredit:  foto propia, p. ej. "/assets/fotos/minga-2026.webp" y "Foto: Nombre".
//     photo + caption:  clave de photos.js. Son fotos del lugar, no de la fiesta: el pie lo dice.
//     art:              ilustración de assets/ilustraciones/ (nombre sin .svg).
// Cada temporada: cambia season, source, verifiedAt e items, y regenera las páginas.
// La dirección /calendario-verano/ se mantiene todos los años. Ver docs/DATOS.md.
// =============================================================================
var LEMUY = window.LEMUY = window.LEMUY || {};
LEMUY.events = /*JSON*/{
 "season": "Verano 2027",
 "slug": "verano-2027",
 "source": "Calendario de Actividades Verano 2027, Municipalidad de Puqueldón",
 "verifiedAt": "2026-12-24",
 "timeNote": "Desde las 12 horas",
 "items": [
  { "id": "minga-gastronomia-chulchuy", "name": "III Minga de Gastronomía y Folclore de Chulchuy", "start": "2027-01-16", "place": "Chulchuy", "sector": "Chulchuy", "organizer": "Junta de Vecinos de Chulchuy", "type": "gastronomia", "photo": "chulchuy", "caption": "Sector Chulchuy" },
  { "id": "encuentro-folclorico-renacer", "name": "V Encuentro Folclórico Renacer de Liucura", "start": "2027-01-22", "place": "", "organizer": "C. Folclórico Renacer de Liucura", "type": "musica", "art": "pena-folclorica" },
  { "id": "festival-tierra-de-maquis", "name": "II Festival Tierra de Maquis", "start": "2027-01-23", "place": "Parque Municipal Hueñoco", "placeId": "c_par2", "sector": "Hueñoco / Pindal", "organizer": "Corporación Municipal de Puqueldón", "type": "gastronomia", "photo": "curanto_lemuy1", "caption": "Curanto en hoyo, Chiloé" },
  { "id": "pena-el-cabildo-detif", "name": "XIII Peña Folclórica El Cabildo de Detif", "start": "2027-01-24", "place": "Detif", "sector": "Detif", "organizer": "Conjunto Zorzalitos de Detif", "type": "musica", "img": "/assets/fotos/detif-playa.webp", "caption": "Costa cerca de Detif", "imgCredit": "Foto: isladelemuy.cl" },
  { "id": "pena-tejiendo-redes-puchilco", "name": "XXI Peña Tejiendo Redes en Puchilco", "start": "2027-01-30", "place": "Sede del Club Deportivo Tricolor de Puchilco", "sector": "Puchilco / Marico", "organizer": "Club Deportivo Tricolor de Puchilco", "type": "musica", "art": "pena-folclorica" },
  { "id": "fiesta-del-maleo-marico", "name": "Fiesta del Maleo en Marico", "start": "2027-01-30", "end": "2027-01-31", "place": "Ruka Chiloé, Marico", "sector": "Puchilco / Marico", "organizer": "Comunidad Indígena Mapu Tripantu", "type": "tradicion", "photo": "canal_quehui", "caption": "Canal Quehui, frente a Marico" },
  { "id": "minga-tiradura-de-casa-liucura", "name": "XVI Muestra Minga Tiradura de Casa en Liucura", "start": "2027-02-06", "place": "Liucura", "sector": "Liucura", "organizer": "Junta de Vecinos 27 de Abril de Liucura", "type": "tradicion", "art": "minga-casa" },
  { "id": "minga-aserradura-lincay", "name": "VII Muestra Minga Aserradura a Brazos en Lincay", "start": "2027-02-07", "place": "Lincay", "sector": "Lincay", "organizer": "Junta de Vecinos Galvarino Riveros de Lincay", "type": "tradicion", "photo": "lincay_igl", "caption": "Iglesia de Lincay" },
  { "id": "trilla-a-yegua-suelta", "name": "III Versión de Trilla a Yegua Suelta", "start": "2027-02-07", "place": "Cancha Los Pinos, San Agustín", "sector": "San Agustín", "organizer": "Club Ecuestre de San Agustín", "type": "tradicion", "photo": "san_agustin_pueblo", "caption": "Sector San Agustín" },
  { "id": "festival-embrujo-y-encanto", "name": "II Festival Embrujo y Encanto", "start": "2027-02-13", "place": "Parque Municipal Hueñoco", "placeId": "c_par2", "sector": "Hueñoco / Pindal", "organizer": "Corporación Municipal de Puqueldón", "type": "musica", "art": "festival-noche" },
  { "id": "made-in-puke", "name": "Made in Puke 9", "start": "2027-02-13", "place": "Plaza de Puqueldón", "placeId": "c_plz1", "sector": "Puqueldón", "organizer": "Club de Skate de Puqueldón", "type": "deporte", "photo": "plaza_puqueldon", "caption": "Plaza de Puqueldón" },
  { "id": "festival-del-amor-ichuac", "name": "III Festival del Amor", "start": "2027-02-14", "place": "Costanera de Ichuac", "sector": "Ichuac", "organizer": "Corporación Municipal de Puqueldón", "type": "musica", "photo": "entrada_ichuac3", "caption": "Bahía de Ichuac" },
  { "id": "maja-de-aldachildo", "name": "XXXIV Versión Maja de Aldachildo", "start": "2027-02-20", "end": "2027-02-21", "place": "Parque Municipal de Aldachildo", "sector": "Aldachildo", "organizer": "Junta de Vecinos de Aldachildo", "type": "tradicion", "img": "/assets/fotos/aldachildo-iglesia.webp", "caption": "Iglesia y costanera de Aldachildo", "imgCredit": "Foto: isladelemuy.cl" },
  { "id": "trilla-y-aventadura-san-agustin", "name": "XI Versión Fiesta de Trilla y Aventadura en San Agustín", "start": "2027-02-27", "place": "San Agustín", "sector": "San Agustín", "organizer": "Junta de Vecinos de San Agustín", "type": "tradicion", "photo": "san_agustin_igl", "caption": "Iglesia de San Agustín" },
  { "id": "fiesta-criolla-club-de-huasos", "name": "XVII Fiesta Criolla Club de Huasos de Puqueldón", "start": "2027-02-28", "place": "", "organizer": "Club de Huasos de Puqueldón", "type": "tradicion", "img": "/assets/fotos/puqueldon-costa.webp", "caption": "Puqueldón desde el aire", "imgCredit": "Foto: isladelemuy.cl" },
  { "id": "en-isla-lemuy-esta-la-papa", "name": "Fiesta En Isla Lemuy está la Papa, VII versión", "start": "2027-03-14", "place": "Parque Hueñoco", "placeId": "c_par2", "sector": "Hueñoco / Pindal", "organizer": "Municipalidad de Puqueldón", "type": "gastronomia", "art": "papas-nativas" }
 ]
}/*FIN*/;
// Eclipse anular del 6 de febrero de 2027. Horas en hora de Chile continental
// (UTC-3), calculadas para los sectores de la isla con efemérides (PyEphem) y
// contrastadas con las publicadas por la Municipalidad de Chonchi.
// path: posición de la Luna respecto del Sol vista desde Puqueldón, en radios
// solares: [minutos desde las 10:00, derecha, arriba]. ratio: radio Luna / radio Sol.
LEMUY.eclipse = /*JSON*/{
 "date": "2027-02-06",
 "partialStart": "10:20",
 "ringStart": "11:49",
 "max": "11:52",
 "ringEnd": "11:55",
 "partialEnd": "13:31",
 "ringDuration": "entre unos 5 minutos en Puqueldón y unos 5 minutos y medio en Detif",
 "coverage": 86,
 "altitude": 50,
 "direction": "noreste",
 "ratio": 0.929,
 "path": [[20, -0.445, 1.875], [25, -0.418, 1.768], [30, -0.392, 1.662], [35, -0.367, 1.556], [40, -0.341, 1.451], [45, -0.317, 1.347], [50, -0.292, 1.243], [55, -0.267, 1.141], [60, -0.243, 1.038], [65, -0.218, 0.937], [70, -0.193, 0.836], [75, -0.167, 0.736], [80, -0.141, 0.637], [85, -0.115, 0.538], [90, -0.087, 0.44], [95, -0.058, 0.344], [100, -0.029, 0.248], [105, 0.002, 0.153], [109, 0.028, 0.078], [110, 0.035, 0.059], [112, 0.048, 0.022], [114.5, 0.066, -0.024], [115, 0.069, -0.034], [120, 0.105, -0.125], [125, 0.144, -0.215], [130, 0.184, -0.304], [135, 0.227, -0.391], [140, 0.273, -0.477], [145, 0.322, -0.561], [150, 0.373, -0.643], [155, 0.428, -0.722], [160, 0.487, -0.799], [165, 0.549, -0.873], [170, 0.616, -0.945], [175, 0.686, -1.013], [180, 0.76, -1.077], [185, 0.839, -1.138], [190, 0.922, -1.195], [195, 1.01, -1.246], [200, 1.102, -1.293], [205, 1.198, -1.335], [210, 1.299, -1.371]],
 "source": "https://municipalidadchonchi.cl/web/eclipse-anular-2027/",
 "safetySource": "https://science.nasa.gov/eclipses/safety/",
 "verifiedAt": "2026-12-24"
}/*FIN*/;
