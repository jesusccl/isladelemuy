// =============================================================================
// CALENDARIO DE ACTIVIDADES (fuente: afiche oficial de la Municipalidad)
//   start / end:  AAAA-MM-DD. "end" solo si dura más de un día.
//   place:        lugar tal como lo informa el afiche. Vacío = el afiche no lo dice
//                 y la página muestra «Lugar por confirmar».
//   placeId:      (opcional) id de places.js, para enlazar la ficha y el mapa.
//   sector:       (opcional) id de categories.js > sectors.
//   type:         gastronomia | tradicion | musica | deporte (texto e ícono).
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
  { "id": "minga-gastronomia-chulchuy", "name": "III Minga de Gastronomía y Folclore de Chulchuy", "start": "2027-01-16", "place": "Chulchuy", "sector": "Chulchuy", "organizer": "Junta de Vecinos de Chulchuy", "type": "gastronomia" },
  { "id": "encuentro-folclorico-renacer", "name": "V Encuentro Folclórico Renacer de Liucura", "start": "2027-01-22", "place": "", "organizer": "C. Folclórico Renacer de Liucura", "type": "musica" },
  { "id": "festival-tierra-de-maquis", "name": "II Festival Tierra de Maquis", "start": "2027-01-23", "place": "Parque Municipal Hueñoco", "placeId": "c_par2", "sector": "Hueñoco / Pindal", "organizer": "Corporación Municipal de Puqueldón", "type": "gastronomia" },
  { "id": "pena-el-cabildo-detif", "name": "XIII Peña Folclórica El Cabildo de Detif", "start": "2027-01-24", "place": "Detif", "sector": "Detif", "organizer": "Conjunto Zorzalitos de Detif", "type": "musica" },
  { "id": "pena-tejiendo-redes-puchilco", "name": "XXI Peña Tejiendo Redes en Puchilco", "start": "2027-01-30", "place": "Sede del Club Deportivo Tricolor de Puchilco", "sector": "Puchilco / Marico", "organizer": "Club Deportivo Tricolor de Puchilco", "type": "musica" },
  { "id": "fiesta-del-maleo-marico", "name": "Fiesta del Maleo en Marico", "start": "2027-01-30", "end": "2027-01-31", "place": "Ruka Chiloé, Marico", "sector": "Puchilco / Marico", "organizer": "Comunidad Indígena Mapu Tripantu", "type": "tradicion" },
  { "id": "minga-tiradura-de-casa-liucura", "name": "XVI Muestra Minga Tiradura de Casa en Liucura", "start": "2027-02-06", "place": "Liucura", "sector": "Liucura", "organizer": "Junta de Vecinos 27 de Abril de Liucura", "type": "tradicion" },
  { "id": "minga-aserradura-lincay", "name": "VII Muestra Minga Aserradura a Brazos en Lincay", "start": "2027-02-07", "place": "Lincay", "sector": "Lincay", "organizer": "Junta de Vecinos Galvarino Riveros de Lincay", "type": "tradicion" },
  { "id": "trilla-a-yegua-suelta", "name": "III Versión de Trilla a Yegua Suelta", "start": "2027-02-07", "place": "Cancha Los Pinos, San Agustín", "sector": "San Agustín", "organizer": "Club Ecuestre de San Agustín", "type": "tradicion" },
  { "id": "festival-embrujo-y-encanto", "name": "II Festival Embrujo y Encanto", "start": "2027-02-13", "place": "Parque Municipal Hueñoco", "placeId": "c_par2", "sector": "Hueñoco / Pindal", "organizer": "Corporación Municipal de Puqueldón", "type": "musica" },
  { "id": "made-in-puke", "name": "Made in Puke 9", "start": "2027-02-13", "place": "Plaza de Puqueldón", "placeId": "c_plz1", "sector": "Puqueldón", "organizer": "Club de Skate de Puqueldón", "type": "deporte" },
  { "id": "festival-del-amor-ichuac", "name": "III Festival del Amor", "start": "2027-02-14", "place": "Costanera de Ichuac", "sector": "Ichuac", "organizer": "Corporación Municipal de Puqueldón", "type": "musica" },
  { "id": "maja-de-aldachildo", "name": "XXXIV Versión Maja de Aldachildo", "start": "2027-02-20", "end": "2027-02-21", "place": "Parque Municipal de Aldachildo", "sector": "Aldachildo", "organizer": "Junta de Vecinos de Aldachildo", "type": "tradicion" },
  { "id": "trilla-y-aventadura-san-agustin", "name": "XI Versión Fiesta de Trilla y Aventadura en San Agustín", "start": "2027-02-27", "place": "San Agustín", "sector": "San Agustín", "organizer": "Junta de Vecinos de San Agustín", "type": "tradicion" },
  { "id": "fiesta-criolla-club-de-huasos", "name": "XVII Fiesta Criolla Club de Huasos de Puqueldón", "start": "2027-02-28", "place": "", "organizer": "Club de Huasos de Puqueldón", "type": "tradicion" },
  { "id": "en-isla-lemuy-esta-la-papa", "name": "Fiesta En Isla Lemuy está la Papa, VII versión", "start": "2027-03-14", "place": "Parque Hueñoco", "placeId": "c_par2", "sector": "Hueñoco / Pindal", "organizer": "Municipalidad de Puqueldón", "type": "gastronomia" }
 ]
}/*FIN*/;
// Eclipse anular del 6 de febrero de 2027. Horas en hora de Chile continental
// (UTC-3), calculadas para los sectores de la isla con efemérides (PyEphem) y
// contrastadas con las publicadas por la Municipalidad de Chonchi.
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
 "source": "https://municipalidadchonchi.cl/web/eclipse-anular-2027/",
 "safetySource": "https://science.nasa.gov/eclipses/safety/",
 "verifiedAt": "2026-12-24"
}/*FIN*/;
