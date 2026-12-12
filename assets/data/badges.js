// =============================================================================
// INSIGNIAS DEL PASAPORTE LEMUY (se guardan solo en el navegador del usuario)
// Solo cuentan lugares turísticos no sensibles (ver kind en categories.js y
// "sensitive" en places.js): nunca se exige visitar servicios públicos,
// escuelas, emergencias, cementerios ni animitas.
// rule.type:
//   count    -> visitar "count" lugares del pasaporte
//   cats     -> visitar "count" lugares de las categorías "cats"
//   places   -> visitar "count" de los lugares "places" (sin count = todos)
//   sector   -> visitar "count" lugares del sector "sector"
//   sectors  -> visitar lugares en "count" sectores distintos
//   tour     -> completar la ruta "tour" (routes.js)
//   badges   -> obtener "count" insignias
// =============================================================================
var LEMUY = window.LEMUY = window.LEMUY || {};
LEMUY.badges = /*JSON*/[
 { "id": "primer-desembarco", "name": "Primer desembarco", "icon": "anchor", "color": "#0369a1",
   "how": "Marca como visitado tu primer lugar turístico de Lemuy.", "rule": { "type": "count", "count": 1 } },
 { "id": "explorador", "name": "Explorador de Lemuy", "icon": "compass", "color": "#2563eb",
   "how": "Visita 10 lugares turísticos de la isla.", "rule": { "type": "count", "count": 10 } },
 { "id": "guardian-patrimonio", "name": "Guardián del Patrimonio", "icon": "church", "color": "#0f766e",
   "how": "Visita 5 iglesias, capillas o lugares de cultura.", "rule": { "type": "cats", "cats": ["iglesias", "cultura"], "count": 5 } },
 { "id": "tres-iglesias", "name": "Ruta de las tres iglesias", "icon": "unesco", "color": "#115e59",
   "how": "Visita las tres iglesias UNESCO: Ichuac, Aldachildo y Detif.", "rule": { "type": "places", "places": ["c_igl1", "c_igl2", "c_igl3"] } },
 { "id": "miradores", "name": "Descubridor de miradores", "icon": "view", "color": "#0891b2",
   "how": "Visita 5 miradores, puntas, playas o parques.", "rule": { "type": "cats", "cats": ["parques_miradores"], "count": 5 } },
 { "id": "sabores", "name": "Sabores de Lemuy", "icon": "food", "color": "#d97706",
   "how": "Visita 3 restaurantes, fogones o food trucks.", "rule": { "type": "cats", "cats": ["restaurantes"], "count": 3 } },
 { "id": "bosque", "name": "Aventurero del bosque", "icon": "forest", "color": "#15803d",
   "how": "Visita 2 de estos lugares: Parque Aventura El Caleuche, Reserva Pindal o Lagunas de Puchilco.", "rule": { "type": "places", "places": ["muni_14", "muni_16", "c_par4"], "count": 2 } },
 { "id": "detif", "name": "Explorador de Detif", "icon": "peninsula", "color": "#f59e0b",
   "how": "Visita 3 lugares turísticos de la península de Detif.", "rule": { "type": "sector", "sector": "Detif", "count": 3 } },
 { "id": "fotografo", "name": "Fotógrafo insular", "icon": "camera", "color": "#475569",
   "how": "Completa la Ruta fotográfica.", "rule": { "type": "tour", "tour": "fotografica" } },
 { "id": "conocedor", "name": "Conocedor de Lemuy", "icon": "star", "color": "#9a5b2b",
   "how": "Visita lugares turísticos en 7 sectores distintos.", "rule": { "type": "sectors", "count": 7 } }
]/*FIN*/;
