// =============================================================================
// DICCIONARIO DEL BUSCADOR (editable)
// Cada "intención" agrupa palabras que la gente escribe y las categorías o
// lugares que deben aparecer. Las palabras se comparan sin tildes ni
// mayúsculas, en singular o plural y tolerando un error de tipeo menor.
//   label:   texto que se muestra ("Ver todos: Dónde comer")
//   terms:   palabras o frases (frases = varias palabras, se buscan completas)
//   cats:    categorías de places.js que cumplen la intención
//   places:  ids de lugares que siempre se incluyen (opcional)
//   action:  acción especial de la interfaz (opcional): "ferry" abre horarios
// Las palabras se comparan como palabras completas: "comer" NO coincide con
// "comercio" ni "comercializadora".
// =============================================================================
var LEMUY = window.LEMUY = window.LEMUY || {};
LEMUY.searchIntents = /*JSON*/[
 { "id": "comer", "label": "Dónde comer", "cats": ["restaurantes"],
   "terms": ["comer", "comida", "almorzar", "almuerzo", "cenar", "cena", "desayuno", "once", "restaurante", "restaurant", "restoran", "resto", "fogon", "cafe", "cafeteria", "picada", "gastronomia", "food truck", "foodtruck", "curanto", "mariscos", "comedor", "hambre"] },
 { "id": "dormir", "label": "Dónde dormir", "cats": ["cabanas", "campings"],
   "terms": ["dormir", "alojamiento", "alojar", "alojarse", "hospedaje", "hospedarse", "hostal", "hostel", "cabana", "lodge", "hotel", "pernoctar", "donde quedarse", "residencial", "arriendo"] },
 { "id": "camping", "label": "Campings y agroturismo", "cats": ["campings"],
   "terms": ["camping", "acampar", "carpa", "agroturismo", "camp"] },
 { "id": "barcaza", "label": "Barcazas Huicha – Chulchuy", "cats": [], "places": ["c_fer1", "c_fer_huicha"], "action": "ferry",
   "terms": ["barcaza", "ferry", "transbordador", "cruce", "cruzar", "rampa", "canal de yal", "puelche", "horario barcaza", "horarios", "como llegar", "llegar a lemuy"] },
 { "id": "muelle", "label": "Muelles y rampas", "cats": ["ferry_muelles"],
   "terms": ["muelle", "embarcadero", "caleta", "bote", "lancha"] },
 { "id": "iglesias", "label": "Iglesias UNESCO y capillas", "cats": ["iglesias"],
   "terms": ["iglesia", "capilla", "templo", "unesco", "patrimonio", "patrimonial", "parroquia", "misa"] },
 { "id": "visitar", "label": "Qué visitar", "cats": ["iglesias", "parques_miradores", "cultura"],
   "terms": ["visitar", "que visitar", "que hacer", "turismo", "atractivo", "atractivos", "pasear", "paseo", "conocer", "panorama", "excursion"] },
 { "id": "miradores", "label": "Playas y miradores", "cats": ["parques_miradores"],
   "terms": ["mirador", "vista", "playa", "punta", "cabo", "parque", "reserva", "laguna", "naturaleza", "sendero", "trekking", "paisaje", "costanera", "plaza", "atardecer", "bosque"] },
 { "id": "cultura", "label": "Mitología y cultura", "cats": ["cultura"],
   "terms": ["cultura", "mitologia", "mito", "leyenda", "brujo", "brujos", "trauco", "caleuche", "artesania", "tradicion", "cementerio"] },
 { "id": "bencina", "label": "Bencinera", "cats": ["bencineras"],
   "terms": ["bencina", "bencinera", "combustible", "gasolina", "diesel", "petroleo", "servicentro", "estacion de servicio", "cargar bencina"] },
 { "id": "almacen", "label": "Almacenes y supermercados", "cats": ["negocios"],
   "terms": ["almacen", "supermercado", "super", "minimarket", "compras", "abarrotes", "negocio", "provisiones"] },
 { "id": "cajero", "label": "Cajero automático", "cats": ["bancos_atm"],
   "terms": ["cajero", "atm", "banco", "plata", "efectivo", "dinero", "redbanc", "bancoestado"] },
 { "id": "salud", "label": "Salud", "cats": ["salud_emergencias"],
   "terms": ["salud", "cesfam", "posta", "hospital", "medico", "doctor", "urgencia", "consultorio", "enfermo"] },
 { "id": "emergencias", "label": "Emergencias", "cats": ["salud_emergencias"],
   "terms": ["emergencia", "carabineros", "policia", "reten", "bomberos", "accidente", "133", "132", "131"] },
 { "id": "servicios", "label": "Servicios", "cats": ["municipalidad", "bencineras", "negocios", "bancos_atm", "salud_emergencias"],
   "terms": ["servicios", "servicio publico", "tramite", "oficina"] },
 { "id": "municipalidad", "label": "Municipalidad y servicios públicos", "cats": ["municipalidad"],
   "terms": ["municipalidad", "muni", "municipio", "alcaldia", "registro civil", "biblioteca", "informacion turistica", "oficina de turismo"] },
 { "id": "transporte", "label": "Paraderos", "cats": ["buses_taxis"],
   "terms": ["bus", "buses", "micro", "paradero", "transporte", "taxi", "colectivo", "locomocion"] },
 { "id": "educacion", "label": "Escuelas y jardines", "cats": ["educacion"],
   "terms": ["escuela", "colegio", "jardin infantil", "liceo", "educacion"] },
 { "id": "deporte", "label": "Deporte", "cats": ["deporte"],
   "terms": ["deporte", "cancha", "gimnasio", "futbol"] }
]/*FIN*/;
