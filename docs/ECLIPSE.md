# Eclipse del 6 de febrero de 2027

Todo lo que se enciende, apaga o cambia está en `assets/data/eclipse.js`. No hace falta tocar otro archivo para seguir las etapas: avanzan solas con la fecha de Chile.

## Etapas

| Etapa | Cuándo | Qué se ve |
|---|---|---|
| `antes` | hasta el 5 de febrero | Eclipse animado y cuenta regresiva en el mapa, destacado en el panel, lugares, simulador |
| `dia` | 6 de febrero | Horarios del día, fase calculada, accesos a barcaza, servicios y emergencias |
| `despues` | 7 al 12 de febrero | Sin cuenta regresiva; el destacado invita a revivirlo |
| `archivo` | desde el 13 de febrero | El mapa vuelve a su presentación habitual. `/eclipse-2027/` queda como archivo |

La duración de `despues` es `archiveDays`. Para retirar todo antes, `enabled: false`. Para revisar una etapa: `/?fecha=2027-02-06T11:50` (hora de Chile), también en la página.

La cuenta regresiva es una sola (`assets/js/eclipse-core.js`): apunta al máximo en la plaza de Puqueldón y siempre redondea hacia abajo. En las últimas 24 horas muestra segundos.

Los avisos del día y de después van en `<template data-ecl-tpl="…">` y se insertan al llegar su etapa: así el buscador no lee «el eclipse ya pasó» antes de tiempo.

## Cambios habituales

- **Punto oficial de observación:** agrega `{"id": "<id de places.js>", "source": "<enlace>"}` a `official`. El mapa y la página lo marcan como oficial. Solo con una fuente publicada por la autoridad.
- **Lugar sugerido:** agrega una entrada a `spots` con hechos comprobables, en español e inglés (`en`), y ejecuta `python3 tools/calc_eclipse.py`.
- **Fotos del evento:** agrega a `after.gallery` cada foto (`img`, `alt`, `credit`). Aparece «Así fue el eclipse de 2027» en la página, y el destacado cambia de texto.
- **Bienvenida:** `welcome.enabled`, `from` y `to`. Aparece una vez por dispositivo y nunca en enlaces directos. Para verla de nuevo: `/?intro=1`.

Después: `python3 tools/validate_data.py && python3 tools/build_pages.py && python3 tools/check_pages.py` y `node tests/eclipse.test.js`. Si cambias `eclipse.js`, sube su `?v=` en `index.html`, `mobile.html` y `tools/eclipse_pages.py`.

## Horarios

`tools/calc_eclipse.py` calcula horas, altura, dirección, porcentaje y duración con las efemérides JPL DE421 y escribe `assets/data/eclipse-astro.js`. `--check` compara con la tabla de la NASA. En la línea central, a las 14:52 UT, da 448,6 s, 49,7° de altura y 56,7° de acimut (NASA: 448,6 s, 50° y 57°). Las horas al minuto coinciden con las que publica la Municipalidad de Chonchi. No incluye el relieve de la Luna ni la altura del terreno: puede haber diferencias de unos segundos.

## Qué es cálculo y qué es arte

- **Calculado:** simulador (posición de la Luna, porcentaje, altura, dirección), fases y tablas.
- **Artístico, rotulado:** eclipse animado del mapa, portada, destacado del panel, bienvenida e imágenes para redes. El Sol real se verá mucho más pequeño.
- **Recreación:** manchas del Sol y baja de luz del mapa y de la foto.

## Archivos

| Archivo | Contenido |
|---|---|
| `assets/js/eclipse-core.js` | Etapas, cuenta única, posición del Sol y la Luna |
| `assets/js/eclipse-art.js` | Dibujo del eclipse artístico |
| `assets/js/eclipse-sim.js` | Simulador |
| `assets/js/eclipse-map.js` | Mapa: ubicación, modo «Eclipse 2027», lugares y bienvenida |
| `assets/js/eclipse-page.js` | Portada animada de la página |
| `assets/eclipse.css`, `assets/eclipse-page.css` | Estilos |
| `tools/eclipse_pages.py` | Textos de la página en español e inglés y archivos `.ics` |

El eclipse del mapa no es un punto geográfico. Con la isla completa busca un espacio de mar libre de tierra, rótulos, marcadores y controles; al acercarse, filtrar o abrir una ficha se achica a un acceso compacto. En la mayoría de los celulares sobre la isla quedan menos de 70 px, así que se ubica debajo.
