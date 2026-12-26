# Páginas indexables (SEO)

El mapa sigue siendo la portada (`/`). Como se dibuja en `<canvas>`, los buscadores no leen su contenido. Por eso hay dos mecanismos complementarios.

## 1. Texto indexable dentro del mapa (`tools/build_seo.py`)

Inserta en `index.html` y `mobile.html` dos cosas:
- una lista de los lugares, visualmente oculta pero legible por buscadores y lectores de pantalla, con enlaces a cada ficha `/lugares/…/`;
- datos estructurados JSON-LD.

## 2. Páginas estáticas (`tools/build_pages.py`)

| Tipo | Rutas |
|---|---|
| Temas | `/como-llegar/`, `/barcazas/`, `/horarios-barcaza-lemuy/`, `/que-hacer/`, `/alojamientos/`, `/camping/`, `/restaurantes/`, `/iglesias-unesco/`, `/miradores/`, `/rutas-turisticas/`, `/servicios/`, `/emergencias/`, `/calendario-verano/`, `/eclipse-2027/` |
| Lugares | `/lugares/<slug>/`: una por lugar |
| Sectores | `/sectores/<slug>/`: una por sector (11) |
| Rutas | `/rutas/<slug>/`: una por ruta (10) |
| Otros | `/404.html`, `/sitemap.xml`, `/robots.txt` |

Cada página tiene:
- título y meta descripción propios;
- un solo H1;
- canonical, Open Graph y migas de pan con su `BreadcrumbList`;
- JSON-LD del tipo que corresponde: `TouristAttraction`, `Restaurant`, `LodgingBusiness`, `Church`, `TouristTrip`, `BoatTrip`, `ItemList`, entre otros;
- texto alternativo en las imágenes;
- un enlace «Ver en el mapa» que abre el mapa en el lugar, ruta o sector.

### Páginas delgadas y duplicadas

- Se generan **con `noindex, follow` y fuera del sitemap**:
  - las fichas de lugares sin descripción propia, foto, teléfono, historia ni horario;
  - los lugares `sensitive`;
  - los sectores con menos de 3 lugares.
- Esas páginas existen para que los enlaces funcionen. Cuando el lugar reúna datos reales, se vuelven indexables solas al regenerar.
- `/playas/` redirige a `/miradores/#playas`: hay solo 2 playas registradas y una página propia sería delgada.
- `/alojamientos/` resume las cabañas y enlaza los campings, que tienen su detalle en `/camping/`.
- `/barcazas/` explica el servicio, las tarifas y las naves; `/horarios-barcaza-lemuy/` tiene la tabla completa de salidas.

### Redirecciones

GitHub Pages no permite redirecciones del servidor. Por eso cada alias es una página con `meta refresh`, `canonical` y `noindex`. Los alias están en `REDIRECTS` de `build_pages.py`, por ejemplo `/donde-comer/` → `/restaurantes/` y `/horarios-barcaza/` → `/horarios-barcaza-lemuy/`.

### Revisión

`python3 tools/check_pages.py` revisa:
- títulos y descripciones únicos, con largo razonable;
- un solo H1;
- canonical presente;
- JSON-LD válido;
- `alt` en las imágenes;
- enlaces internos que no estén rotos;
- que el sitemap solo tenga páginas existentes.

### Texto visible y preguntas frecuentes

- La portada (`index.html` y `mobile.html`) tiene un bloque visible «Sobre Isla Lemuy», generado por `tools/build_seo.py` entre los marcadores `SEO-ABOUT`, al final de la pestaña Inicio (escritorio) y del menú (celular), con enlaces a las páginas principales. En escritorio el único H1 es el del panel; `tools/build_seo.py` baja a H2 el título del bloque oculto de `index.html`.
- `/como-llegar/`, `/que-hacer/`, `/alojamientos/` y `/horarios-barcaza-lemuy/` tienen texto introductorio y preguntas frecuentes (`faq()` en `tools/build_pages.py`, con JSON-LD `FAQPage`). Las respuestas se calculan desde los datos (salidas, tarifas, cantidades, sectores): al cambiar los datos, basta regenerar.
- Solo se responden preguntas con información verificada; por ejemplo, «¿Hay hoteles?» dice que el registro no tiene hoteles, sin inventar oferta.
- Los títulos usan «Isla Lemuy», que es como la gente la busca («Isla de Lemuy» casi no aparece en Search Console), y no llevan el nombre del sitio en las páginas más importantes para que quepan completos en el celular.
- `/alojamientos/` suma los lugares con «Cabañas» o «Camping» en `services` y los de `STAYS_NO_MAP` (`tools/build_pages.py`), que tienen teléfono pero no coordenadas exactas.
- Los horarios de buses no se copian: `/como-llegar/` enlaza la página de la municipalidad, que los mantiene al día.

### Calendario y eclipse

- `/calendario-verano/` publica cada actividad como `Event` en JSON-LD. Solo lleva la fecha, porque el afiche municipal da una hora general («desde las 12 horas») y no una por actividad.
- `/eclipse-2027/` responde a otra búsqueda (el eclipse en Chiloé), por eso es una página aparte. Tiene versión en inglés en `/en/eclipse-2027/`, enlazadas entre sí con `hreflang`. Ambas publican `Event` y `FAQPage`. Ver `docs/ECLIPSE.md`.
- Las imágenes para compartir son `assets/og-calendario.jpg`, `assets/og-eclipse-2027.jpg` y `assets/og-eclipse-2027-en.jpg`.

### Search Console

1. Verifica la propiedad `isladelemuy.cl` (registro DNS TXT).
2. Envía `https://isladelemuy.cl/sitemap.xml`.
3. Usa «Inspección de URLs» para pedir la indexación de las páginas principales (`/horarios-barcaza-lemuy/`, `/como-llegar/`, `/iglesias-unesco/`).
4. Revisa cada mes el informe «Páginas» para detectar URL excluidas o con errores.
