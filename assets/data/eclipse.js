// =============================================================================
// ECLIPSE 2027 · CONFIGURACIÓN ÚNICA DEL EVENTO
// Todo lo que se puede encender, apagar o cambiar del eclipse está aquí.
// Las horas NO se escriben a mano: salen de assets/data/eclipse-astro.js, que genera
// tools/calc_eclipse.py. Guía completa en docs/ECLIPSE.md.
//
//   enabled      false apaga todo lo temporal (mapa, panel y bienvenida). La página queda.
//   date         día del evento en Chile. Las etapas se calculan solas a partir de aquí:
//                antes → día → después → archivo (archiveDays días después del evento).
//   map          eclipse animado sobre el mar. size: diámetro mínimo y máximo en px.
//                cycle: segundos que dura la animación completa.
//   panel        destacado bajo la foto principal del panel lateral.
//   welcome      presentación de bienvenida: enabled, primer y último día en que aparece.
//                Se ve una vez por dispositivo. Para revisarla: /?intro=1
//   after        material real del evento. Al agregar fotos en gallery aparece
//                «Así fue el eclipse de 2027». Cada una: {"img": "/assets/fotos/x.webp",
//                "alt": "…", "credit": "Foto: …"}.
//   localities   [nombre, id de places.js] para la tabla de diferencias dentro de la isla.
//   cities       [nombre, latitud, longitud] del centro de otras ciudades de Chiloé, para comparar.
//   spots        lugares SUGERIDOS. id de places.js; access: publico | confirmar | recinto.
//                Solo hechos comprobables. Si no se sabe algo, se dice.
//   official     puntos habilitados por la autoridad: {"id", "source"}. Vacío = ninguno anunciado.
//                Al agregar uno, el mapa y la página lo muestran como oficial.
// Para revisar una etapa sin esperar: ?fecha=2027-02-06T11:50 (hora de Chile).
// =============================================================================
var LEMUY = window.LEMUY = window.LEMUY || {};
LEMUY.eclipse = /*JSON*/{
 "enabled": true,
 "date": "2027-02-06",
 "archiveDays": 7,
 "reference": "c_plz1",
 "path": "/eclipse-2027/",
 "map": { "show": true, "size": { "desktop": [100, 140], "tablet": [90, 115], "phone": [80, 105] }, "cycle": 36 },
 "panel": { "show": true, "img": "/assets/fotos/eclipse-panorama.webp" },
 "welcome": { "enabled": true, "from": "2027-01-23", "to": "2027-02-06" },
 "after": { "title": "Así fue el eclipse de 2027", "gallery": [] },
 "localities": [["Chulchuy", "c_fer1"], ["Ichuac", "c_igl1"], ["Puqueldón", "c_plz1"], ["Lincay", "osm_n13526163660"], ["San Agustín", "osm_n5294752922"], ["Aldachildo", "c_igl2"], ["Puchilco", "c_fer3"], ["Liucura", "osm_n5294752921"], ["Detif", "c_igl3"]],
 "cities": [["Quellón", -43.1167, -73.6167], ["Chonchi", -42.6228, -73.7747], ["Castro", -42.4801, -73.7624], ["Dalcahue", -42.3796, -73.6475], ["Quemchi", -42.1433, -73.4750], ["Ancud", -41.8697, -73.8203]],
 "spots": [
  { "id": "c_cos1", "access": "publico",
    "text": "Paseo junto a la bahía, en el pueblo con más servicios de la isla. El borde costero es abierto hacia el norte y el Sol estará alto, al noreste.",
    "note": "Es la zona con más servicios a pie. No hay información publicada sobre estacionamiento para ese día.",
    "en": { "name": "Puqueldón waterfront", "text": "Seafront walk along the bay, in the village with the most services on the island. The shore is open to the north and the Sun will be high in the north-east.", "note": "The area with the most services within walking distance. No parking information has been published for the day." } },
  { "id": "c_plz1", "access": "publico",
    "text": "Plaza principal de Puqueldón, junto a la municipalidad, la iglesia, el CESFAM y el cajero.",
    "note": "Busca un costado sin árboles ni edificios hacia el noreste.",
    "en": { "name": "Puqueldón main square", "text": "The island's main square, next to the town hall, the church, the health centre and the cash machine.", "note": "Pick a side with no trees or buildings towards the north-east." } },
  { "id": "c_fer3", "access": "publico",
    "text": "Rampa marítima en la costa este, con el mar interior al frente.",
    "note": "La usan embarcaciones locales: no la bloquees con el auto ni te instales sobre ella.",
    "en": { "name": "Puchilco ramp", "text": "Boat ramp on the east coast, facing the inland sea.", "note": "Local boats use it: do not block it with your car or set up on the ramp itself." } },
  { "id": "c_act1", "access": "confirmar",
    "text": "Ese mismo día, Liucura celebra su minga de tiradura de casa: puedes ver el eclipse y quedarte a la fiesta.",
    "note": "El punto del mapa es referencial. Confirma el lugar exacto y la hora con la organización.",
    "en": { "name": "Liucura house-moving minga", "text": "Liucura holds its traditional house-moving minga that same day: watch the eclipse and stay for the festivities.", "note": "The map point is approximate. Check the exact place and time with the organisers." } },
  { "id": "osm_n5330009021", "access": "confirmar",
    "text": "Playa en la costa sur de la península de Detif, la zona de la isla donde el anillo dura más.",
    "note": "Confirma en Detif por dónde se baja. No hay servicios registrados en la playa misma.",
    "en": { "name": "Hueñay beach", "text": "Beach on the south coast of the Detif peninsula, the part of the island where the ring lasts longest.", "note": "Ask in Detif for the way down. There are no services registered on the beach itself." } },
  { "id": "c_par7", "access": "confirmar",
    "text": "Mirador natural en el extremo sur de la península de Detif, frente al mar interior.",
    "note": "El último tramo puede cruzar terrenos particulares: pregunta antes de entrar.",
    "en": { "name": "Punta Detif", "text": "Natural viewpoint at the southern tip of the Detif peninsula, facing the inland sea.", "note": "The last stretch may cross private land: ask before going in." } },
  { "id": "c_par2", "access": "recinto",
    "text": "Recinto municipal de las fiestas costumbristas, amplio y en el centro de la isla.",
    "note": "No hay una apertura anunciada para el eclipse. Confírmala con la municipalidad.",
    "en": { "name": "Hueñoco municipal park", "text": "The municipal grounds used for the island's traditional festivals, spacious and central.", "note": "No opening has been announced for the eclipse. Check with the town hall." } },
  { "id": "c_par8", "access": "recinto",
    "text": "Parador turístico en el cerro Yelqui, con pasarela de madera y vista a la bahía y la cordillera.",
    "note": "Es un recinto atendido por sus dueños: llama antes para saber si abre y sus condiciones.",
    "en": { "name": "Muelle de los Brujos", "text": "Tourist stop on Yelqui hill, with a wooden walkway and views of the bay and the Andes.", "note": "Run by its owners: call ahead to check opening and conditions." } }
 ],
 "official": [],
 "sources": {
  "nasa": "https://eclipse.gsfc.nasa.gov/SEpath/SEpath2001/SE2027Feb06Apath.html",
  "chonchi": "https://municipalidadchonchi.cl/web/eclipse-anular-2027/",
  "safety": "https://science.nasa.gov/eclipses/safety/"
 },
 "verifiedAt": "2026-12-31"
}/*FIN*/;
