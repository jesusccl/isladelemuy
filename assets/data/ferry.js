// =============================================================================
// BARCAZAS DEL CANAL DE YAL (Huicha, Chiloé <-> Chulchuy, Isla Lemuy)
// Fuente única de horarios, tarifas y naves para el mapa y las páginas SEO.
//
// IMPORTANTE
// - Los horarios son PROGRAMADOS (itinerario publicado por el operador). No hay
//   confirmación en tiempo real: la interfaz los rotula como "programado" y la
//   posición de las barcazas en el mapa como "posición estimada".
// - Solo agrega un aviso de suspensión (notices) si proviene de una fuente
//   oficial verificable (operador, Armada / Capitanía de Puerto, Municipalidad,
//   MTT), con su enlace y fecha. Si no hay aviso, deja notices: [].
// - Tarifas: confirmar con Transportes Puelche antes de cambiar "status".
//
// Horarios por nave: lista de reglas. Cada regla tiene dir ("lemuy" = Huicha ->
// Chulchuy, "chiloe" = Chulchuy -> Huicha) y, o bien "at" (horas sueltas), o
// bien "from"/"to"/"every" (salida cada N minutos entre dos horas, inclusive).
// Hora oficial: America/Santiago.
// =============================================================================
var LEMUY = window.LEMUY = window.LEMUY || {};
LEMUY.ferry = /*JSON*/{
 "route": "Canal de Yal",
 "timezone": "America/Santiago",
 "terminals": {
  "huicha":   { "placeId": "c_fer_huicha", "name": "Huicha", "side": "Chiloé", "lat": -42.649881, "lon": -73.73501 },
  "chulchuy": { "placeId": "c_fer1", "name": "Chulchuy", "side": "Isla Lemuy", "lat": -42.638232, "lon": -73.721522 }
 },
 "directions": {
  "lemuy":  { "title": "Huicha → Chulchuy", "subtitle": "Hacia Lemuy", "short": "A Lemuy" },
  "chiloe": { "title": "Chulchuy → Huicha", "subtitle": "Hacia Chiloé", "short": "A Chiloé" }
 },
 "crossingMin": 10,
 "crossingNote": "Navegación de 7 a 10 minutos (0,9 millas náuticas), más el tiempo de embarque.",
 "service": "Servicio las 24 horas, con mayor frecuencia de día.",
 "operator": {
  "name": "Transportes Puelche",
  "phone": "600 401 9000",
  "web": "https://transportespuelche.cl/chulchuy-huicha/"
 },
 "schedule": {
  "status": "programado",
  "label": "Itinerario programado 2026 de Transportes Puelche",
  "source": "https://transportespuelche.cl/chulchuy-huicha/",
  "verifiedAt": "2026-01",
  "note": "Horario programado: puede variar por clima, mantención o demanda. Confirma con el operador antes de viajar."
 },
 "naves": [
  { "id": "nave1", "label": "Nave 1", "boatId": "puelche_1", "hours": "Turno 24 horas", "rules": [
    { "dir": "chiloe", "at": ["00:00","00:30","01:00","03:00","05:00","05:30","06:00"] },
    { "dir": "lemuy",  "at": ["00:15","00:45","02:00","04:00","05:15","05:45","06:15"] },
    { "dir": "chiloe", "from": "07:00", "to": "23:30", "every": 30 },
    { "dir": "lemuy",  "from": "07:15", "to": "23:45", "every": 30 }
  ]},
  { "id": "nave2", "label": "Nave 2", "boatId": "puelche_2", "hours": "06:30 a 22:30", "rules": [
    { "dir": "chiloe", "at": ["06:30"] },
    { "dir": "lemuy",  "at": ["07:00"] },
    { "dir": "chiloe", "from": "07:15", "to": "22:15", "every": 30 },
    { "dir": "lemuy",  "from": "07:30", "to": "22:30", "every": 30 }
  ]},
  { "id": "nave3", "label": "Nave 3", "boatId": "puelche_3", "hours": "07:20 a 23:35 (pausa 21:05–22:20)", "rules": [
    { "dir": "chiloe", "from": "07:20", "to": "20:50", "every": 30 },
    { "dir": "lemuy",  "from": "07:35", "to": "21:05", "every": 30 },
    { "dir": "chiloe", "from": "22:20", "to": "23:20", "every": 30 },
    { "dir": "lemuy",  "from": "22:35", "to": "23:35", "every": 30 }
  ]}
 ],
 "boats": [
  { "id": "puelche_1", "name": "Barcaza Trauco", "fleet": "Transportes Puelche", "phase": 0.00, "mat": "VALP-2177", "capacity": "Transbordador doble rampa · 100 pasajeros · 68 ML" },
  { "id": "puelche_2", "name": "Barcaza Canal Lemuy II", "fleet": "Transportes Puelche", "phase": 0.333, "mat": "Canal Yal", "capacity": "Transbordador vehículos y pasajeros · 50 ton (~13 autos)" },
  { "id": "puelche_3", "name": "Barcaza Alonso de Ercilla", "fleet": "Transportes Puelche", "phase": 0.667, "mat": "Canal Yal", "capacity": "Transbordador doble rampa · Vehículos y pasajeros · 150 ML" }
 ],
 "tariffs": {
  "status": "referencial",
  "label": "Tarifas referenciales por tramo",
  "note": "Valores referenciales por cada cruce. Confírmalos con Transportes Puelche antes de viajar.",
  "verifiedAt": "2026-01",
  "source": "https://transportespuelche.cl/chulchuy-huicha/",
  "items": [
   { "id": "pasajero",   "label": "Pasajeros (peatones)", "price": 0, "highlight": true },
   { "id": "auto",       "label": "Auto, camioneta o furgón (≤5,5 m)", "price": 2950, "highlight": true },
   { "id": "moto",       "label": "Motos y motonetas", "price": 800 },
   { "id": "bicicleta",  "label": "Bicicleta", "price": 650 },
   { "id": "bus",        "label": "Bus público / transporte escolar", "price": 4450 },
   { "id": "camion",     "label": "Camiones", "price": 1250, "unit": "por metro lineal" },
   { "id": "otros",      "label": "Otros vehículos", "price": 800, "unit": "por metro lineal" },
   { "id": "emergencia", "label": "Emergencias (salud, bomberos, etc.)", "price": 0 }
  ]
 },
 "notices": []
}/*FIN*/;
