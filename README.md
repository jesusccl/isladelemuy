# Isla de Lemuy · Mapa Interactivo (`isladelemuy.cl`)

Mapa interactivo 4K vectorial de **Isla de Lemuy** (Comuna de Puqueldón, Chiloé, Chile) con estética inspirada en GTA VI y 87 ubicaciones reales verificadas.

## Versiones incluidas
- **[`index.html`](./index.html)** (~590 KB) — Versión completa de escritorio (4K vectorial + caché GPU para arrastre fluido y render bajo demanda). Detecta teléfonos automáticamente y redirige al instante a `mobile.html` (se puede forzar escritorio con `?desktop=1`).
- **[`mobile.html`](./mobile.html)** (~285 KB) — Versión **Móvil Ultra-Lite** diseñada para una sola mano y 60 FPS en iOS/Android: **cero scripts externos** (sin Tailwind CDN, funciona incluso con señal móvil débil), caché GPU pre-horneado, inercia táctil, carrusel inferior de filtros rápidos y ficha inferior (*bottom sheet*) con botón directo a Google Maps.

## Características
- **Mapa 4K vectorial**: relieve 3D DEM, curvas de nivel, batimetría oceánica y capa vectorial nítida (carreteras, calles urbanas, 398 edificios, lagunas, muelles, escudos de rutas y nombres de calles).
- **87 ubicaciones verificadas**: Ilustre Municipalidad de Puqueldón, Estación de Servicio SAMM Hueñoco, Supermercado JS, Iglesias Patrimonio UNESCO (Ichuac, Aldachildo, Detif), CESFAM, Postas Rurales, Carabineros, Bomberos, cajero Banco Estado, restaurantes, cabañas, campings, Parque Municipal Hueñoco, miradores, playas y transbordador Chulchuy.

## Estilos (Tailwind)
`index.html` usa el archivo local `assets/tailwind.css` (antes se cargaba desde un CDN externo no oficial).
Si agregas o cambias clases de Tailwind en `index.html`, regenera el CSS:
```bash
npx tailwindcss@3.4.17 -i ./assets/tailwind.input.css --content ./index.html -o ./assets/tailwind.css --minify
```

## Fotografías
Las fotos provienen de Wikimedia Commons (licencias CC BY-SA y dominio público). Cada foto muestra su autor y licencia, con un enlace a su página en Commons. Las fotos que no son del lugar exacto se marcan como "Foto referencial".

## Tipografía
El título usa la fuente **Outfit** (licencia SIL Open Font License, ver `assets/fonts/OFL-Outfit.txt`), alojada en `assets/fonts/` para no depender de servicios externos.

> Si cambias `assets/tailwind.css`, sube el número `?v=` en el enlace de `index.html` para que los navegadores no usen la versión guardada.

## Despliegue
Sube la rama `main` a GitHub Pages, Cloudflare Pages, Vercel o Netlify — todo está autocontenido sin paso de compilación.

## SEO (Google)

El mapa se dibuja en `<canvas>`, así que Google no puede leer los nombres de los lugares.
`tools/build_seo.py` toma `RAW_POIS` de `index.html` y genera, en `index.html` y `mobile.html`:

- una lista de todos los lugares como texto (visualmente oculta, legible por buscadores y lectores de pantalla);
- datos estructurados schema.org (JSON-LD) con nombre, coordenadas, dirección y teléfono de cada lugar.

**Cada vez que agregues, quites o muevas un lugar**, corre:

```bash
python3 tools/build_seo.py
```

`robots.txt` y `sitemap.xml` están en la raíz; envía el sitemap en Google Search Console.

## Capas en vivo (`assets/live.js`)

- **Vista satelital:** botón "Satélite" en escritorio, botón de globo en celular. Usa [Sentinel-2 cloudless 2024](https://s2maps.eu) de EOX, con resolución de unos 10 m por píxel. Se descarga solo cuando se activa: 132 teselas en escritorio y 42 en celular.
  - La licencia de EOX permite el uso **no comercial** con atribución, y la atribución se muestra mientras el modo está activo.
  - Si el sitio pasa a tener fines comerciales (publicidad, cobros), hay que pedir una licencia comercial a EOX.
- **Clima actual:** se toma de [Open-Meteo](https://open-meteo.com), un servicio gratuito sin clave, y se actualiza cada 15 minutos.
  - Muestra la temperatura y el viento. Las ráfagas desde 50 km/h se destacan en amarillo.
  - Al pasar el mouse por encima aparece el detalle con la fuente.
- Si cambias `assets/live.js`, sube el número `?v=` del `<script>` en `index.html` y `mobile.html`.
