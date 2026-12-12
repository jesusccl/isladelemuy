// =============================================================================
// FOTOGRAFÍAS · solo imágenes con licencia compatible y su atribución.
// pool:     clave -> URL de la miniatura (Wikimedia Commons u otra fuente libre)
// credits:  clave -> [autor, licencia, URL de la ficha original]
// byPlace:  id del lugar -> [clave de foto, pie de foto, delEntorno]
//           delEntorno=true: la foto es del entorno y se rotula "Foto del entorno".
// ferryBoats: [clave, pie] para las barcazas.
// Sin foto, la ficha usa un recurso neutro según la categoría (no se inventan).
// =============================================================================
var LEMUY = window.LEMUY = window.LEMUY || {};
LEMUY.photos = /*JSON*/{
 "pool": {
  "plaza_puqueldon": "https://thumb.wikimedia.org/wikipedia/commons/thumb/6/68/Plaza_de_armas_de_Puqueld%C3%B3n_A74082720240106.jpg/960px-Plaza_de_armas_de_Puqueld%C3%B3n_A74082720240106.jpg",
  "iglesia_puqueldon2": "https://upload.wikimedia.org/wikipedia/commons/7/77/Iglesia_Puqueld%C3%B3n.jpg",
  "puqueldon_pan": "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/53/Puqueld%C3%B3n_en_Lemuy_01.JPG/960px-Puqueld%C3%B3n_en_Lemuy_01.JPG",
  "puqueldon_cl3": "https://upload.wikimedia.org/wikipedia/commons/d/d2/CL_Puqueldon_1002_%283%29_%2817203218576%29.jpg",
  "puqueldon_cl4": "https://upload.wikimedia.org/wikipedia/commons/2/28/CL_Puqueldon_1002_%284%29_%2817203218326%29.jpg",
  "puqueldon_cl5": "https://upload.wikimedia.org/wikipedia/commons/8/84/CL_Puqueldon_1002_%285%29_%2817203217886%29.jpg",
  "carabineros_busto": "https://thumb.wikimedia.org/wikipedia/commons/thumb/d/de/Busto_Hern%C3%A1n_Merino_Correa_A74082420240106.jpg/960px-Busto_Hern%C3%A1n_Merino_Correa_A74082420240106.jpg",
  "ferry_1": "https://thumb.wikimedia.org/wikipedia/commons/thumb/2/2e/Transbordador_de_Huicha_a_Chulchuy_01.JPG/960px-Transbordador_de_Huicha_a_Chulchuy_01.JPG",
  "ichuac_igl": "https://upload.wikimedia.org/wikipedia/commons/4/48/Iglesia_de_Ichuac.jpg",
  "ichuac_cl15": "https://upload.wikimedia.org/wikipedia/commons/1/13/CL_Ichuac_1002_%2815%29_%2817202996756%29.jpg",
  "aldachildo_igl": "https://thumb.wikimedia.org/wikipedia/commons/thumb/d/de/Aldachildo1.jpg/960px-Aldachildo1.jpg",
  "sur_lemuy": "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/50/Sur_de_Lemuy.JPG/960px-Sur_de_Lemuy.JPG",
  "iglesia_puqueldon": "https://thumb.wikimedia.org/wikipedia/commons/thumb/c/cb/Iglesia_de_Puqueld%C3%B3n%2C_Isla_Lemuy%2C_Chilo%C3%A9_A74081820240106.jpg/960px-Iglesia_de_Puqueld%C3%B3n%2C_Isla_Lemuy%2C_Chilo%C3%A9_A74081820240106.jpg",
  "ferry_2": "https://thumb.wikimedia.org/wikipedia/commons/thumb/c/cc/Transbordador_de_Huicha_a_Chulchuy_02.JPG/960px-Transbordador_de_Huicha_a_Chulchuy_02.JPG",
  "huicha_mar2": "https://thumb.wikimedia.org/wikipedia/commons/thumb/2/2d/Huicha_desde_el_mar_02.JPG/960px-Huicha_desde_el_mar_02.JPG",
  "chulchuy": "https://thumb.wikimedia.org/wikipedia/commons/thumb/1/1a/Chulchuy.jpg/960px-Chulchuy.jpg",
  "detif_igl": "https://thumb.wikimedia.org/wikipedia/commons/thumb/4/4f/Iglesia_de_detif_%2835620261294%29.jpg/960px-Iglesia_de_detif_%2835620261294%29.jpg",
  "detif_view": "https://thumb.wikimedia.org/wikipedia/commons/thumb/c/cf/Detif.jpg/960px-Detif.jpg",
  "liucura_igl": "https://thumb.wikimedia.org/wikipedia/commons/thumb/4/41/Iglesia_liucura.jpg/960px-Iglesia_liucura.jpg",
  "lincay_igl": "https://thumb.wikimedia.org/wikipedia/commons/thumb/1/11/Iglesia_de_lincay.jpg/960px-Iglesia_de_lincay.jpg",
  "san_agustin_igl": "https://thumb.wikimedia.org/wikipedia/commons/thumb/7/74/Iglesia_san_agust%C3%ADn_puqueld%C3%B3n.jpg/960px-Iglesia_san_agust%C3%ADn_puqueld%C3%B3n.jpg",
  "muelle_brujos": "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/ad/Mirador_Muelle_de_los_Brujos%2C_cerro_Yelqui%2C_isla_Lemuy_A740799-Pano20240106.jpg/960px-Mirador_Muelle_de_los_Brujos%2C_cerro_Yelqui%2C_isla_Lemuy_A740799-Pano20240106.jpg",
  "paisaje_lemuy": "https://thumb.wikimedia.org/wikipedia/commons/thumb/0/0b/Paisaje%2C_isla_Lemuy_A74077520240106.jpg/960px-Paisaje%2C_isla_Lemuy_A74077520240106.jpg",
  "canal_quehui": "https://thumb.wikimedia.org/wikipedia/commons/thumb/0/01/Canal_quehui_%2836435372145%29.jpg/960px-Canal_quehui_%2836435372145%29.jpg",
  "aldachildo_escuela": "https://upload.wikimedia.org/wikipedia/commons/d/de/AldachildoEscuela.jpg",
  "aldachildo_vista": "https://thumb.wikimedia.org/wikipedia/commons/thumb/1/1c/AldachildoVistaGeneral.jpg/960px-AldachildoVistaGeneral.jpg",
  "bahia_detif": "https://upload.wikimedia.org/wikipedia/commons/6/6d/Bah%C3%ADa_en_Detif.jpg",
  "punta_detif": "https://thumb.wikimedia.org/wikipedia/commons/thumb/2/23/Punta_Detif_03.JPG/960px-Punta_Detif_03.JPG",
  "apahuen_campos": "https://thumb.wikimedia.org/wikipedia/commons/thumb/6/6a/Campos_en_la_punta_Apahu%C3%A9n.JPG/960px-Campos_en_la_punta_Apahu%C3%A9n.JPG",
  "apahuen_punta": "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/ae/Punta_Apahu%C3%A9n_04.JPG/960px-Punta_Apahu%C3%A9n_04.JPG",
  "linlinao_puqueldon": "https://thumb.wikimedia.org/wikipedia/commons/thumb/b/bf/Linlinao_y_Puqueld%C3%B3n_2013-11.jpg/960px-Linlinao_y_Puqueld%C3%B3n_2013-11.jpg",
  "ferry_rampa": "https://upload.wikimedia.org/wikipedia/commons/7/73/CL_Isla_Lemuy_1002_%283%29_%2817202994856%29.jpg",
  "ferry_puelche": "https://upload.wikimedia.org/wikipedia/commons/0/01/CL_Isla_Lemuy_1002_%281%29_%2817228941525%29.jpg",
  "curanto_lemuy1": "https://thumb.wikimedia.org/wikipedia/commons/thumb/7/70/Preparaci%C3%B3n_del_Curanto_en_hoyo_A74090820240107.jpg/960px-Preparaci%C3%B3n_del_Curanto_en_hoyo_A74090820240107.jpg",
  "curanto_lemuy2": "https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b3/Preparaci%C3%B3n_del_Curanto_en_hoyo_A74091020240107.jpg/960px-Preparaci%C3%B3n_del_Curanto_en_hoyo_A74091020240107.jpg",
  "san_agustin_pueblo": "https://upload.wikimedia.org/wikipedia/commons/1/10/SanAgust%C3%ADn1.jpg",
  "entrada_ichuac2": "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/8a/Entrada_de_Ichuac_02.JPG/960px-Entrada_de_Ichuac_02.JPG",
  "entrada_ichuac3": "https://thumb.wikimedia.org/wikipedia/commons/thumb/e/ed/Entrada_de_Ichuac_03.JPG/960px-Entrada_de_Ichuac_03.JPG"
 },
 "credits": {
  "plaza_puqueldon": [
   "Rjcastillo",
   "CC BY-SA 4.0",
   "https://commons.wikimedia.org/wiki/File:Plaza_de_armas_de_Puqueld%C3%B3n_A74082720240106.jpg"
  ],
  "iglesia_puqueldon2": [
   "Manxuc",
   "CC BY-SA 4.0",
   "https://commons.wikimedia.org/wiki/File:Iglesia_Puqueld%C3%B3n.jpg"
  ],
  "puqueldon_pan": [
   "Lin linao",
   "CC BY-SA 4.0",
   "https://commons.wikimedia.org/wiki/File:Puqueld%C3%B3n_en_Lemuy_01.JPG"
  ],
  "puqueldon_cl3": [
   "Diego Tirira from Quito, Ecuador",
   "CC BY-SA 2.0",
   "https://commons.wikimedia.org/wiki/File:CL_Puqueldon_1002_(3)_(17203218576).jpg"
  ],
  "puqueldon_cl4": [
   "Diego Tirira from Quito, Ecuador",
   "CC BY-SA 2.0",
   "https://commons.wikimedia.org/wiki/File:CL_Puqueldon_1002_(4)_(17203218326).jpg"
  ],
  "puqueldon_cl5": [
   "Diego Tirira from Quito, Ecuador",
   "CC BY-SA 2.0",
   "https://commons.wikimedia.org/wiki/File:CL_Puqueldon_1002_(5)_(17203217886).jpg"
  ],
  "carabineros_busto": [
   "Rjcastillo",
   "CC BY-SA 4.0",
   "https://commons.wikimedia.org/wiki/File:Busto_Hern%C3%A1n_Merino_Correa_A74082420240106.jpg"
  ],
  "ferry_1": [
   "Lin linao",
   "CC BY-SA 4.0",
   "https://commons.wikimedia.org/wiki/File:Transbordador_de_Huicha_a_Chulchuy_01.JPG"
  ],
  "ichuac_igl": [
   "Autor desconocido",
   "Public domain",
   "https://commons.wikimedia.org/wiki/File:Iglesia_de_Ichuac.jpg"
  ],
  "ichuac_cl15": [
   "Diego Tirira from Quito, Ecuador",
   "CC BY-SA 2.0",
   "https://commons.wikimedia.org/wiki/File:CL_Ichuac_1002_(15)_(17202996756).jpg"
  ],
  "aldachildo_igl": [
   "Torbenbrinker",
   "CC BY-SA 3.0",
   "https://commons.wikimedia.org/wiki/File:Aldachildo1.jpg"
  ],
  "sur_lemuy": [
   "Lin linao",
   "CC BY-SA 4.0",
   "https://commons.wikimedia.org/wiki/File:Sur_de_Lemuy.JPG"
  ],
  "iglesia_puqueldon": [
   "Rjcastillo",
   "CC BY-SA 4.0",
   "https://commons.wikimedia.org/wiki/File:Iglesia_de_Puqueld%C3%B3n,_Isla_Lemuy,_Chilo%C3%A9_A74081820240106.jpg"
  ],
  "ferry_2": [
   "Lin linao",
   "CC BY-SA 4.0",
   "https://commons.wikimedia.org/wiki/File:Transbordador_de_Huicha_a_Chulchuy_02.JPG"
  ],
  "huicha_mar2": [
   "Lin linao",
   "CC BY-SA 4.0",
   "https://commons.wikimedia.org/wiki/File:Huicha_desde_el_mar_02.JPG"
  ],
  "chulchuy": [
   "Lin linao",
   "CC BY-SA 3.0",
   "https://commons.wikimedia.org/wiki/File:Chulchuy.jpg"
  ],
  "detif_igl": [
   "Nicolás from seno de reloncaví, Chile",
   "CC BY-SA 2.0",
   "https://commons.wikimedia.org/wiki/File:Iglesia_de_detif_(35620261294).jpg"
  ],
  "detif_view": [
   "Jackripper11",
   "CC BY-SA 4.0",
   "https://commons.wikimedia.org/wiki/File:Detif.jpg"
  ],
  "liucura_igl": [
   "Jackripper11",
   "CC BY-SA 4.0",
   "https://commons.wikimedia.org/wiki/File:Iglesia_liucura.jpg"
  ],
  "lincay_igl": [
   "Jackripper11",
   "CC BY-SA 4.0",
   "https://commons.wikimedia.org/wiki/File:Iglesia_de_lincay.jpg"
  ],
  "san_agustin_igl": [
   "Jackripper11",
   "CC BY-SA 4.0",
   "https://commons.wikimedia.org/wiki/File:Iglesia_san_agust%C3%ADn_puqueld%C3%B3n.jpg"
  ],
  "muelle_brujos": [
   "Rjcastillo",
   "CC BY-SA 4.0",
   "https://commons.wikimedia.org/wiki/File:Mirador_Muelle_de_los_Brujos,_cerro_Yelqui,_isla_Lemuy_A740799-Pano20240106.jpg"
  ],
  "paisaje_lemuy": [
   "Rjcastillo",
   "CC BY-SA 4.0",
   "https://commons.wikimedia.org/wiki/File:Paisaje,_isla_Lemuy_A74077520240106.jpg"
  ],
  "canal_quehui": [
   "Nicolás from seno de reloncaví, Chile",
   "CC BY-SA 2.0",
   "https://commons.wikimedia.org/wiki/File:Canal_quehui_(36435372145).jpg"
  ],
  "aldachildo_escuela": [
   "Torbenbrinker",
   "CC BY-SA 3.0",
   "https://commons.wikimedia.org/wiki/File:AldachildoEscuela.jpg"
  ],
  "aldachildo_vista": [
   "Torbenbrinker",
   "CC BY-SA 3.0",
   "https://commons.wikimedia.org/wiki/File:AldachildoVistaGeneral.jpg"
  ],
  "bahia_detif": [
   "Manxuc",
   "CC BY-SA 4.0",
   "https://commons.wikimedia.org/wiki/File:Bah%C3%ADa_en_Detif.jpg"
  ],
  "punta_detif": [
   "Lin linao",
   "CC BY-SA 4.0",
   "https://commons.wikimedia.org/wiki/File:Punta_Detif_03.JPG"
  ],
  "apahuen_campos": [
   "Lin linao",
   "CC BY-SA 4.0",
   "https://commons.wikimedia.org/wiki/File:Campos_en_la_punta_Apahu%C3%A9n.JPG"
  ],
  "apahuen_punta": [
   "Lin linao",
   "CC BY-SA 4.0",
   "https://commons.wikimedia.org/wiki/File:Punta_Apahu%C3%A9n_04.JPG"
  ],
  "linlinao_puqueldon": [
   "Lin linao",
   "CC BY-SA 4.0",
   "https://commons.wikimedia.org/wiki/File:Linlinao_y_Puqueld%C3%B3n_2013-11.jpg"
  ],
  "ferry_rampa": [
   "Diego Tirira from Quito, Ecuador",
   "CC BY-SA 2.0",
   "https://commons.wikimedia.org/wiki/File:CL_Isla_Lemuy_1002_(3)_(17202994856).jpg"
  ],
  "ferry_puelche": [
   "Diego Tirira from Quito, Ecuador",
   "CC BY-SA 2.0",
   "https://commons.wikimedia.org/wiki/File:CL_Isla_Lemuy_1002_(1)_(17228941525).jpg"
  ],
  "curanto_lemuy1": [
   "Rjcastillo",
   "CC BY-SA 4.0",
   "https://commons.wikimedia.org/wiki/File:Preparaci%C3%B3n_del_Curanto_en_hoyo_A74090820240107.jpg"
  ],
  "curanto_lemuy2": [
   "Rjcastillo",
   "CC BY-SA 4.0",
   "https://commons.wikimedia.org/wiki/File:Preparaci%C3%B3n_del_Curanto_en_hoyo_A74091020240107.jpg"
  ],
  "san_agustin_pueblo": [
   "Torbenbrinker",
   "CC BY-SA 3.0",
   "https://commons.wikimedia.org/wiki/File:SanAgust%C3%ADn1.jpg"
  ],
  "entrada_ichuac2": [
   "Lin linao",
   "CC BY-SA 4.0",
   "https://commons.wikimedia.org/wiki/File:Entrada_de_Ichuac_02.JPG"
  ],
  "entrada_ichuac3": [
   "Lin linao",
   "CC BY-SA 4.0",
   "https://commons.wikimedia.org/wiki/File:Entrada_de_Ichuac_03.JPG"
  ]
 },
 "byPlace": {
  "c_muni1": [
   "plaza_puqueldon",
   "Plaza de Armas de Puqueldón, frente a la Municipalidad",
   true
  ],
  "c_pub1": [
   "iglesia_puqueldon2",
   "Iglesia de Puqueldón, frente al Registro Civil",
   true
  ],
  "c_pub2": [
   "puqueldon_cl5",
   "Plaza de Puqueldón, frente a la Biblioteca",
   true
  ],
  "c_plz1": [
   "plaza_puqueldon",
   "Plaza de Armas de Puqueldón"
  ],
  "c_atm1": [
   "puqueldon_cl4",
   "Plaza de Armas de Puqueldón",
   true
  ],
  "c_sal1": [
   "puqueldon_cl3",
   "Iglesia de Puqueldón, frente al CESFAM",
   true
  ],
  "c_sal2": [
   "carabineros_busto",
   "Busto del Tte. Hernán Merino, Puqueldón",
   true
  ],
  "c_cos1": [
   "puqueldon_pan",
   "Puqueldón y su bahía desde el mar"
  ],
  "c_igl4": [
   "iglesia_puqueldon",
   "Iglesia San Pedro Nolasco de Puqueldón"
  ],
  "c_fer1": [
   "ferry_rampa",
   "Barcaza de Transportes Puelche en la rampa"
  ],
  "c_fer_huicha": [
   "huicha_mar2",
   "Rampa de Huicha desde el mar"
  ],
  "c_igl1": [
   "ichuac_igl",
   "Iglesia de Ichuac (UNESCO)"
  ],
  "c_igl2": [
   "aldachildo_igl",
   "Iglesia de Aldachildo (UNESCO)"
  ],
  "c_igl3": [
   "detif_igl",
   "Iglesia de Detif (UNESCO)"
  ],
  "osm_n5294752921": [
   "liucura_igl",
   "Capilla de Liucura"
  ],
  "osm_n5294752922": [
   "san_agustin_igl",
   "Iglesia de San Agustín"
  ],
  "osm_n13526163660": [
   "lincay_igl",
   "Iglesia de Lincay"
  ],
  "osm_n12717046162": [
   "ichuac_cl15",
   "Interior de la Iglesia de Ichuac (UNESCO)"
  ],
  "c_par8": [
   "muelle_brujos",
   "Mirador Muelle de los Brujos, cerro Yelqui"
  ],
  "c_zoi9": [
   "linlinao_puqueldon",
   "Isla Linlinao vista desde Lemuy, frente a Punta Yelqui",
   true
  ],
  "c_par7": [
   "punta_detif",
   "Punta Detif desde el mar"
  ],
  "c_par6": [
   "detif_view",
   "Península de Detif",
   true
  ],
  "c_zoi10": [
   "apahuen_punta",
   "Punta Apahuén, vecina a Punta Apabón",
   true
  ],
  "osm_n4029279031": [
   "apahuen_campos",
   "Campos en la punta Apahuén",
   true
  ],
  "muni_14": [
   "paisaje_lemuy",
   "Paisaje del sector Yelqui",
   true
  ],
  "muni_4": [
   "canal_quehui",
   "Canal Quehui, frente al sector Marico",
   true
  ],
  "osm_w1355909261": [
   "sur_lemuy",
   "Costa sur de Lemuy",
   true
  ],
  "c_cem2": [
   "aldachildo_vista",
   "Aldachildo y su cementerio"
  ],
  "osm_n5294752923": [
   "aldachildo_escuela",
   "Escuela de Aldachildo"
  ],
  "osm_w1175999708": [
   "san_agustin_pueblo",
   "Sector San Agustín",
   true
  ],
  "osm_w673619440": [
   "san_agustin_pueblo",
   "Sector San Agustín",
   true
  ],
  "muni_24": [
   "chulchuy",
   "Sector Chulchuy",
   true
  ],
  "muni_13": [
   "curanto_lemuy1",
   "Curanto en hoyo, Chiloé",
   true
  ],
  "osm_n7038634187": [
   "curanto_lemuy2",
   "Curanto en hoyo, Chiloé",
   true
  ],
  "osm_w137776218": [
   "bahia_detif",
   "Bahía de Detif",
   true
  ],
  "osm_w560778751": [
   "entrada_ichuac2",
   "Entrada a la bahía de Ichuac",
   true
  ],
  "osm_w1373504412": [
   "entrada_ichuac3",
   "Bahía de Ichuac",
   true
  ]
 },
 "ferryBoats": [
  [
   "ferry_2",
   "Barcaza de Transportes Puelche en el Canal de Yal"
  ],
  [
   "ferry_puelche",
   "Barcaza de Transportes Puelche"
  ],
  [
   "ferry_1",
   "Cruce Huicha – Chulchuy"
  ]
 ]
}/*FIN*/;
