# Datos pendientes

Información real que falta reunir. No se completó con supuestos: mientras falte, la ficha oculta ese campo y la página del lugar queda con `noindex`.

Para regenerar esta lista, corre:

```bash
python3 tools/validate_data.py --pendientes
```

## Prioridad alta

1. **Tarifas de la barcaza.** Hoy están marcadas como *referenciales* (auto $2.950, moto $800, bicicleta $650, bus $4.450, camión $1.250 por metro lineal, otros $800 por metro lineal). Hay que confirmarlas con Transportes Puelche (600 401 9000) y luego, en `assets/data/ferry.js`, cambiar `tariffs.status` a `"vigente"` y actualizar `verifiedAt`.
2. **Itinerario de la barcaza.** Hay que confirmar que el itinerario programado 2026 sigue vigente (`schedule.verifiedAt`). No existe una fuente oficial en tiempo real conectada: si el operador o la Capitanía de Puerto publican un canal de avisos, se puede incorporar en `notices`.
3. **Contacto para correcciones.** `assets/data/site.js` tiene `contactEmail` y `contactWhatsapp` vacíos. Hay que definir un correo o WhatsApp para recibir las sugerencias de los usuarios. Mientras tanto, los botones «Sugerir…» están ocultos.
4. **Fotos con licencia** de restaurantes, campings y alojamientos. Lo ideal es que las tome la Municipalidad o que las entreguen los mismos establecimientos con una autorización escrita de uso. Se registran en `assets/data/photos.js` con autor y licencia.

## Por lugar

 - Iglesia Natividad de María de Ichuac (UNESCO) (Ichuac): fecha de verificación
 - Iglesia Jesús Nazareno de Aldachildo (UNESCO) (Aldachildo): fecha de verificación
 - Iglesia Santiago Apóstol de Detif (UNESCO) (Detif): fecha de verificación
 - Iglesia San Pedro Nolasco de Puqueldón (Puqueldón): fecha de verificación
 - Plaza de Armas de Puqueldón (Puqueldón): fecha de verificación
 - Costanera de Puqueldón (Puqueldón): fecha de verificación
 - Parque Municipal Hueñoco (Jardín de Papas Nativas) (Hueñoco / Pindal): foto con licencia, fecha de verificación
 - Lagunas de Puchilco (Puchilco / Marico): foto con licencia, fecha de verificación
 - Punta Lima (Punta Bruja) (Detif): fecha de verificación
 - Punta Detif (Detif): fecha de verificación
 - Punta Chalihue (Aldachildo): foto con licencia, fecha de verificación
 - Punta Yelqui (Puqueldón): fecha de verificación
 - Punta Apabón (Detif): fecha de verificación
 - Muelle de los Brujos (Ichuac): fecha de verificación
 - Cementerio de Puqueldón (Puqueldón): foto con licencia, fecha de verificación
 - Cementerio de Aldachildo (Aldachildo): fecha de verificación
 - Cementerio de Liucura (Liucura): foto con licencia, fecha de verificación
 - Cementerio de Puchilco (Puchilco / Marico): foto con licencia, fecha de verificación
 - Fuego y Mar (Puqueldón): descripción, teléfono, horario, foto con licencia, fecha de verificación
 - Comedor Flotante Guarida del Trauco (Puqueldón): descripción, horario, foto con licencia, fecha de verificación
 - Hospedaje Hueñoco (Puqueldón): descripción, horario, foto con licencia, fecha de verificación
 - Los Tres Horizontes (Puchilco / Marico): descripción, fecha de verificación
 - NATUCHIANTAÑO (Hueñoco / Pindal): descripción, foto con licencia, fecha de verificación
 - Fogón La Viga (Chulchuy): descripción, horario, fecha de verificación
 - PARQUE AVENTURA EL CALEUCHE (Hueñoco / Pindal): descripción, fecha de verificación
 - Reserva PINDAL (San Agustín): descripción, foto con licencia, fecha de verificación
 - El Cahuel (Aldachildo): descripción, horario, foto con licencia, fecha de verificación
 - Foodtruck Nublar (Puqueldón): descripción, horario, foto con licencia, fecha de verificación
 - ChilCoop (Puchilco / Marico): descripción, foto con licencia, fecha de verificación
 - Camping Silva (Detif): descripción, horario, foto con licencia, fecha de verificación
 - Agroturismo el Tambito (Chulchuy): descripción, horario, fecha de verificación
 - Centro de Eventos CLOVER & ADRIM (Hueñoco / Pindal): descripción, foto con licencia, fecha de verificación
 - Food Truck El Maximo (Puchilco / Marico): descripción, horario, foto con licencia, fecha de verificación
 - Eco camping Apahuén (Detif): descripción, teléfono, horario, fecha de verificación
 - Capilla de Liucura (Liucura): descripción, fecha de verificación
 - Iglesia San Agustín (San Agustín): descripción, fecha de verificación
 - Camping La Granjita (Lincay): descripción, teléfono, horario, foto con licencia, fecha de verificación
 - Playa Hueñay (Detif): foto con licencia, fecha de verificación
 - Lemuyess (Puqueldón): descripción, teléfono, horario, foto con licencia, fecha de verificación
 - Fogón Playa Hueñay (Detif): descripción, teléfono, horario, fecha de verificación
 - Animita Manuel Mansilla (San Agustín): descripción, foto con licencia, fecha de verificación
 - Wild Camp (Detif): descripción, teléfono, horario, foto con licencia, fecha de verificación
 - Lodge la guarida del trauco (Hueñoco / Pindal): descripción, teléfono, horario, foto con licencia, fecha de verificación
 - Iglesia de Lincay (Lincay): descripción, fecha de verificación
 - Minga de Tiradura de Casa de Liucura (Liucura): foto con licencia, lugar exacto de la actividad

«Fecha de verificación» significa registrar en `verifiedAt` cuándo se confirmó el dato en terreno o con el establecimiento.

## Otros datos útiles que aún no están

- Horario de atención y precios de cada restaurante, camping y alojamiento (campos `hours` y `prices`).
- Accesibilidad y estacionamiento de los atractivos principales (campos `accessibility` y `parking`).
- Horarios de apertura de las iglesias patrimoniales fuera de las fiestas patronales.
- Transporte público dentro de la isla (recorridos y horarios de buses rurales).
