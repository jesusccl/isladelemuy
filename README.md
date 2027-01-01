# Isla de Lemuy · Mapa turístico (`isladelemuy.cl`)

Mapa interactivo de **Isla de Lemuy** (comuna de Puqueldón, Chiloé, Chile). Incluye un mapa cartográfico propio, lugares turísticos y servicios, horario programado de la barcaza Huicha – Chulchuy, rutas recomendadas, recorrido propio, pasaporte turístico y páginas de contenido indexables por Google.

Es un sitio estático: no tiene servidor ni base de datos y no necesita compilación para publicarse. Las preferencias de cada visitante se guardan solo en su navegador (`localStorage`).

## Estructura

| Ruta | Qué es |
|---|---|
| `index.html` | Mapa de escritorio (lienzo 3600 × 3288). Redirige los teléfonos a `mobile.html`; `?desktop=1` fuerza escritorio. |
| `mobile.html` | Mapa para celular (lienzo 1800 × 1644): navegación inferior, ficha deslizable y menú de capas. |
| `assets/data/*.js` | **Datos centralizados**: lugares, categorías y sectores, fotos y créditos, barcazas (horarios, tarifas, naves, avisos), sinónimos del buscador, rutas, insignias, calendario de actividades y contacto del sitio. |
| `assets/js/*.js` | Módulos compartidos por ambos mapas: `core` (utilidades, almacenamiento, vista inicial), `search` y `search-ui` (buscador), `explore` (accesos rápidos, rutas, recorrido, pasaporte, emergencias, correcciones), `cards` (ficha de lugar), `ferry-ui` (panel de barcazas), `illustrations` (dibujos de los lugares), `map-fx` (agrupación, luz, mar y vuelos), `passport` (libreta de sellos). |
| `assets/app.css` | Estilos de los componentes compartidos. `assets/pages.css`: estilos de las páginas de contenido. |
| `como-llegar/`, `barcazas/`, `lugares/…`, etc. | Páginas de contenido **generadas** por `tools/build_pages.py`. No se editan a mano. |
| `tools/` | Validación de datos y generadores (SEO, páginas). |
| `tests/` | Pruebas del buscador (`node`) y de punta a punta (Playwright). |
| `docs/` | Documentación de datos, mantenimiento, SEO, datos pendientes e informe de la mejora integral. |
| `ais-worker/` | Worker opcional para conectar una señal AIS real de las barcazas (no está activo). |

## Uso rápido

```bash
python3 tools/validate_data.py
```

```bash
node tools/export_illustrations.js && python3 tools/build_seo.py && python3 tools/build_pages.py && python3 tools/check_pages.py
```

```bash
npm run seo:audit
```

```bash
node tests/search.test.js
```

```bash
node tests/e2e.test.js
```

```bash
node tests/eclipse.test.js
```

- `validate_data.py --pendientes` lista los datos que faltan verificar.
- `e2e.test.js` y `eclipse.test.js` necesitan el paquete `playwright` con Chromium. Prueban siete tamaños de pantalla, de 360 × 800 a 2560 × 1440. Con `SIZE=390x844` corren solo uno.

Para ver el sitio en local, sirve la carpeta (por ejemplo `python3 -m http.server`) y abre `http://localhost:8000/`.

## Documentación

- [`docs/DATOS.md`](docs/DATOS.md): cómo agregar o corregir lugares, fotos, horarios, tarifas, avisos, rutas e insignias.
- [`docs/MANTENIMIENTO.md`](docs/MANTENIMIENTO.md): flujo de trabajo, versiones de caché, publicación y correcciones de usuarios.
- [`docs/ECLIPSE.md`](docs/ECLIPSE.md): configuración del eclipse 2027, etapas, horarios y lugares de observación.
- [`docs/SEO.md`](docs/SEO.md): páginas indexables, criterio de páginas delgadas, sitemap y Search Console.
- [`docs/PENDIENTES.md`](docs/PENDIENTES.md): información real que falta reunir.
- [`docs/INFORME.md`](docs/INFORME.md): resumen de la mejora integral, pruebas y comparación antes/después.

## Reglas de contenido

- No se inventan establecimientos, precios, teléfonos, horarios ni coordenadas. Si un dato no está confirmado, el campo queda vacío y la ficha no lo muestra.
- Las fotos deben tener licencia compatible y conservar su atribución. Las fotos del entorno se rotulan como tales. Sin foto, se usa la ilustración del lugar y se avisa que es una ilustración.
- La barcaza muestra el **horario programado**. La posición de las naves en el mapa es una **estimación** según ese horario, no un seguimiento GPS. Solo se publican avisos de suspensión con fuente oficial verificable.

## Créditos y licencias

- Datos de lugares:
  - Registro de Turismo de la Municipalidad de Puqueldón.
  - OpenStreetMap (© colaboradores de OSM, licencia ODbL).
  - Recopilación propia de isladelemuy.cl.
- Fotografías propias: «Foto: isladelemuy.cl». Las demás: Wikimedia Commons (CC BY-SA y dominio público), con autor y licencia en cada ficha.
- Tipografías: Outfit y Sanchez, de la fundición chilena Latinotype (SIL Open Font License, `assets/fonts/OFL-Outfit.txt` y `OFL-Sanchez.txt`).
- Capa satelital: Sentinel-2 cloudless 2024 de EOX, uso no comercial con atribución.
- Clima: Open-Meteo.

## Estilos (Tailwind)

`index.html` usa el archivo local `assets/tailwind.css`, una compilación purgada. Si agregas clases de Tailwind en `index.html`, regenera el archivo y sube el número `?v=` de su enlace:

```bash
npx tailwindcss@3.4.17 -i ./assets/tailwind.input.css --content ./index.html -o ./assets/tailwind.css --minify
```

## Capas en vivo (`assets/live.js`)

- **Vista satelital:** Sentinel-2 cloudless 2024 (EOX). Se descarga solo al activarla.
  - El uso es no comercial y lleva atribución.
  - Si el sitio pasa a tener fines comerciales, hay que pedir una licencia a EOX.
- **Clima actual:** Open-Meteo, un servicio gratuito sin clave que se actualiza cada 15 minutos.
