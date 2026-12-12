// =============================================================================
// CATEGORÍAS Y SECTORES (compartido por escritorio, celular y páginas SEO)
// kind: 'turismo' cuenta para el pasaporte; 'servicio' | 'emergencia' |
//       'transporte' se muestran en el mapa pero no se exigen en el pasaporte.
// short: nombre corto para chips; label: nombre en plural para listados.
// Sectores: id = valor "sector" usado en places.js. La vista de cámara de cada
// sector (centro y zoom) vive en cada mapa (REGIONS) porque depende de la escala.
// =============================================================================
var LEMUY = window.LEMUY = window.LEMUY || {};
LEMUY.categoryGroups = /*JSON*/[
 {
  "id": "gobierno_servicios",
  "title": "Servicios y emergencias",
  "items": [
   {
    "id": "municipalidad",
    "name": "Municipalidad y Servicios Públicos",
    "color": "#2563eb",
    "core": true,
    "svg": "<path d=\"M3 21h18M4 10h16M5 6l7-3 7 3M6 10v8M10 10v8M14 10v8M18 10v8\"/>",
    "short": "Municipalidad",
    "kind": "servicio",
    "label": "Servicios públicos"
   },
   {
    "id": "salud_emergencias",
    "name": "CESFAM, Postas, Carabineros y Bomberos",
    "color": "#e11d48",
    "core": true,
    "svg": "<path d=\"M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z\"/><path d=\"M12 8v8M8 12h8\"/>",
    "short": "Salud / 133",
    "kind": "emergencia",
    "label": "Salud y emergencias"
   },
   {
    "id": "educacion",
    "name": "Escuelas y Jardines",
    "color": "#475569",
    "core": false,
    "svg": "<path d=\"M22 10v6M2 10l10-5 10 5-10 5z\"/><path d=\"M6 12v5c3 3 9 3 12 0v-5\"/>",
    "short": "Escuelas",
    "kind": "servicio",
    "label": "Escuelas"
   }
  ]
 },
 {
  "id": "combustible_comercio",
  "title": "Comercio, comida y bencina",
  "items": [
   {
    "id": "bencineras",
    "name": "Bencinera / Combustible",
    "color": "#ea580c",
    "core": true,
    "svg": "<path d=\"M3 22V6a2 2 0 0 1 2-2h7a2 2 0 0 1 2 2v16\"/><path d=\"M14 10h2a2 2 0 0 1 2 2v5a1.5 1.5 0 0 0 3 0V9l-3-3\"/><rect x=\"6\" y=\"7\" width=\"5\" height=\"4\" rx=\"0.5\"/><path d=\"M2 22h13\"/>",
    "short": "Bencinera",
    "kind": "servicio",
    "label": "Bencinera"
   },
   {
    "id": "negocios",
    "name": "Supermercados y Almacenes",
    "color": "#f97316",
    "core": true,
    "svg": "<path d=\"M3 9l1-5h16l1 5M4 9v11h16V9M9 20v-6h6v6\"/>",
    "short": "Supermercados",
    "kind": "servicio",
    "label": "Almacenes"
   },
   {
    "id": "restaurantes",
    "name": "Restaurantes, Fogones y Cafés",
    "color": "#d97706",
    "core": true,
    "svg": "<path d=\"M17 8h1a4 4 0 1 1 0 8h-1M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V8z\"/>",
    "short": "Restaurantes",
    "kind": "turismo",
    "label": "Restaurantes"
   },
   {
    "id": "bancos_atm",
    "name": "Cajero ATM y Efectivo",
    "color": "#dc2626",
    "core": true,
    "svg": "<path d=\"M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6\"/>",
    "short": "Cajero ATM",
    "kind": "servicio",
    "label": "Cajero automático"
   }
  ]
 },
 {
  "id": "alojamiento",
  "title": "Dónde alojar",
  "items": [
   {
    "id": "cabanas",
    "name": "Cabañas, Hostales y Lodges",
    "color": "#16a34a",
    "core": true,
    "svg": "<path d=\"M3 10.5L12 3l9 7.5V20a1 1 0 0 1-1 1h-5.5v-6.5h-5V21H4a1 1 0 0 1-1-1v-9.5z\"/>",
    "short": "Cabañas",
    "kind": "turismo",
    "label": "Alojamientos"
   },
   {
    "id": "campings",
    "name": "Campings y Agroturismo",
    "color": "#15803d",
    "core": true,
    "svg": "<path d=\"M3 20L12 4l9 16H3z\"/><path d=\"M12 13v7\"/>",
    "short": "Campings",
    "kind": "turismo",
    "label": "Campings"
   }
  ]
 },
 {
  "id": "turismo_patrimonio",
  "title": "Iglesias, miradores y cultura",
  "items": [
   {
    "id": "iglesias",
    "name": "Iglesias Patrimonio UNESCO y Capillas",
    "color": "#0f766e",
    "core": true,
    "svg": "<path d=\"M12 2v5M9.5 4.5h5M5 21V11l7-4 7 4v10M9 21v-5h6v5\"/>",
    "short": "Iglesias UNESCO",
    "kind": "turismo",
    "label": "Iglesias"
   },
   {
    "id": "parques_miradores",
    "name": "Parques, Miradores y Playas",
    "color": "#0891b2",
    "core": true,
    "svg": "<path d=\"M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z\"/><line x1=\"4\" y1=\"22\" x2=\"4\" y2=\"15\"/>",
    "short": "Miradores",
    "kind": "turismo",
    "label": "Miradores y playas"
   },
   {
    "id": "cultura",
    "name": "Mitología, Patrimonio y Cultura",
    "color": "#ca8a04",
    "core": true,
    "svg": "<polygon points=\"12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2\"/>",
    "short": "Cultura",
    "kind": "turismo",
    "label": "Cultura y mitología"
   }
  ]
 },
 {
  "id": "transporte_deporte",
  "title": "Barcaza, muelles y deporte",
  "items": [
   {
    "id": "ferry_muelles",
    "name": "Transbordador, Rampas y Muelles",
    "color": "#0369a1",
    "core": true,
    "svg": "<path d=\"M2 20c2 1 4 1 6 0s4-1 6 0 4 1 6 0\"/><path d=\"M4 17l-1-5h18l-1 5\"/><path d=\"M7 12V7h10v5M12 7V4\"/>",
    "short": "Ferry y Muelles",
    "kind": "transporte",
    "label": "Barcazas y muelles"
   },
   {
    "id": "buses_taxis",
    "name": "Paraderos y Transporte",
    "color": "#db2777",
    "core": true,
    "svg": "<rect x=\"4\" y=\"4\" width=\"16\" height=\"14\" rx=\"2\"/><path d=\"M4 12h16M7 18v2M17 18v2\"/>",
    "short": "Buses",
    "kind": "transporte",
    "label": "Paraderos"
   },
   {
    "id": "talleres",
    "name": "Talleres y Vulcanización",
    "color": "#0284c7",
    "core": true,
    "svg": "<path d=\"M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z\"/>",
    "short": "Talleres",
    "kind": "servicio",
    "label": "Talleres"
   },
   {
    "id": "deporte",
    "name": "Gimnasio y Canchas",
    "color": "#0d9488",
    "core": false,
    "svg": "<path d=\"M6.5 6.5v11M17.5 6.5v11M3 9.5v5M21 9.5v5M6.5 12h11\"/>",
    "short": "Deporte",
    "kind": "servicio",
    "label": "Deporte"
   }
  ]
 }
]/*FIN*/;
LEMUY.sectors = /*JSON*/[
 {
  "id": "Puqueldón",
  "name": "Puqueldón",
  "slug": "puqueldon",
  "tagline": "Capital Comunal",
  "color": "#3b82f6",
  "onIsland": true
 },
 {
  "id": "Hueñoco / Pindal",
  "name": "Hueñoco / Pindal",
  "slug": "huenoco-pindal",
  "tagline": "Bencinera SAMM y Supermercado JS",
  "color": "#ea580c",
  "onIsland": true
 },
 {
  "id": "Huicha (Chiloé)",
  "name": "Huicha (Ferry)",
  "slug": "huicha",
  "tagline": "Transportes Puelche · Canal de Yal",
  "color": "#dc2626",
  "onIsland": false
 },
 {
  "id": "Chulchuy",
  "name": "Chulchuy (Ferry)",
  "slug": "chulchuy",
  "tagline": "Acceso Isla Lemuy",
  "color": "#0284c7",
  "onIsland": true
 },
 {
  "id": "Ichuac",
  "name": "Ichuac",
  "slug": "ichuac",
  "tagline": "Iglesia UNESCO",
  "color": "#0f766e",
  "onIsland": true
 },
 {
  "id": "Aldachildo",
  "name": "Aldachildo",
  "slug": "aldachildo",
  "tagline": "Iglesia UNESCO",
  "color": "#10b981",
  "onIsland": true
 },
 {
  "id": "Detif",
  "name": "Detif",
  "slug": "detif",
  "tagline": "Península & UNESCO",
  "color": "#f59e0b",
  "onIsland": true
 },
 {
  "id": "Liucura",
  "name": "Liucura",
  "slug": "liucura",
  "tagline": "Costa Sur",
  "color": "#ea580c",
  "onIsland": true
 },
 {
  "id": "Puchilco / Marico",
  "name": "Puchilco / Marico",
  "slug": "puchilco-marico",
  "tagline": "Costa Este",
  "color": "#06b6d4",
  "onIsland": true
 },
 {
  "id": "San Agustín",
  "name": "San Agustín",
  "slug": "san-agustin",
  "tagline": "Interior",
  "color": "#16a34a",
  "onIsland": true
 },
 {
  "id": "Lincay",
  "name": "Lincay",
  "slug": "lincay",
  "tagline": "Costa Sur",
  "color": "#8b5cf6",
  "onIsland": true
 }
]/*FIN*/;
