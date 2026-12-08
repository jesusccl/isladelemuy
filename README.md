# Isla de Lemuy · Mapa Interactivo (`isladelemuy.cl`)

Mapa interactivo 4K vectorial de **Isla de Lemuy** (Comuna de Puqueldón, Chiloé, Chile) con estética inspirada en GTA VI y 88 ubicaciones reales verificadas.

## Versiones incluidas
- **[`index.html`](./index.html)** (459 KB) — Versión completa de escritorio (4K vectorial + caché GPU para arrastre fluido y render bajo demanda). Detecta teléfonos automáticamente y redirige al instante a `mobile.html` (se puede forzar escritorio con `?desktop=1`).
- **[`mobile.html`](./mobile.html)** (179 KB) — Versión **Móvil Ultra-Lite** diseñada para una sola mano y 60 FPS en iOS/Android: **cero scripts externos** (sin Tailwind CDN, funciona incluso con señal móvil débil), caché GPU pre-horneado, inercia táctil, carrusel inferior de filtros rápidos y ficha inferior (*bottom sheet*) con botón directo a Google Maps.

## Características
- **Mapa 4K vectorial**: relieve 3D DEM, curvas de nivel, batimetría oceánica y capa vectorial nítida (carreteras, calles urbanas, 398 edificios, lagunas, muelles, escudos de rutas y nombres de calles).
- **88 ubicaciones verificadas**: Ilustre Municipalidad de Puqueldón, Estación de Servicio SAMM Hueñoco, Supermercado JS, Iglesias Patrimonio UNESCO (Ichuac, Aldachildo, Detif), CESFAM, Postas Rurales, Carabineros, Bomberos, cajero Banco Estado, restaurantes, cabañas, campings, Parque Municipal Hueñoco, miradores, playas y transbordador Chulchuy.

## Despliegue
Sube la rama `main` a GitHub Pages, Cloudflare Pages, Vercel o Netlify — todo está autocontenido sin paso de compilación.
