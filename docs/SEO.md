# Páginas indexables (SEO)

El mapa sigue siendo la portada (`/`). Como se dibuja en `<canvas>`, los buscadores no leen su contenido. Por eso hay dos mecanismos complementarios.

## 1. Texto de la portada (`tools/build_seo.py`)

Escribe en `index.html` y `mobile.html`:
- **Encabezado** (marcadores `SEO-HEAD`): título, descripción, canonical, etiquetas para compartir y JSON-LD. El título y la descripción están en `TITLE` y `DESC`, una sola vez para ambas versiones.
- **«Sobre Isla Lemuy»** (marcadores `SEO-ABOUT`): texto visible con enlaces y la lista completa de lugares, plegada por tipo, al final de la pestaña Inicio (escritorio) y del menú (celular).

No agregues texto oculto para buscadores: Google lo considera engañoso y `seo:audit` lo marca como error.

`mobile.html` es la portada para celular. Su canonical es `/`, y `index.html` la declara con `rel="alternate"`. La redirección va al comienzo de `index.html` para que el teléfono no descargue el mapa grande.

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
- Tres páginas, tres búsquedas: `/horarios-barcaza-lemuy/` responde a qué hora sale y cuánto cuesta; `/barcazas/`, cómo es el servicio y el recorrido; `/como-llegar/`, el viaje completo. No las fusiones ni cambies sus direcciones o títulos sin datos de Search Console.

### Sitemap y fechas

- `build_pages.py` arma `sitemap.xml` con todas las páginas indexables: un lugar, ruta o página nueva entra sola.
- `lastmod` es la fecha del último cambio real de contenido. `tools/src/lastmod.json` guarda una huella de cada página y la fecha avanza solo si la huella cambia. No lo edites ni lo borres.
- No lleva `priority` ni `changefreq`, porque Google los ignora.

### Redirecciones

GitHub Pages no permite redirecciones del servidor. Por eso cada alias es una página con `meta refresh` inmediato, que Google trata como redirección permanente, y `canonical`. Los alias están en `REDIRECTS` de `build_pages.py`, por ejemplo `/donde-comer/` → `/restaurantes/` y `/horarios-barcaza/` → `/horarios-barcaza-lemuy/`.

### Revisión

`npm run seo:audit` revisa el sitio completo: etiquetas, duplicados, enlaces y recursos rotos, páginas huérfanas, sitemap, robots.txt, JSON-LD, hreflang y dominio. Los errores terminan con código 1; los avisos solo se listan con `npm run seo:audit -- --avisos`. `--inventario` lista las URL indexables. GitHub Actions la corre en cada pull request (`.github/workflows/seo.yml`) y no interviene en la publicación.


`python3 tools/check_pages.py` revisa:
- títulos y descripciones únicos, con largo razonable;
- un solo H1;
- canonical presente;
- JSON-LD válido;
- `alt` en las imágenes;
- enlaces internos que no estén rotos;
- que el sitemap solo tenga páginas existentes.

### Texto visible y preguntas frecuentes

- `/como-llegar/`, `/que-hacer/`, `/alojamientos/` y `/horarios-barcaza-lemuy/` tienen texto introductorio y preguntas frecuentes (`faq()` en `tools/build_pages.py`, con JSON-LD `FAQPage`). Las respuestas se calculan desde los datos (salidas, tarifas, cantidades, sectores): al cambiar los datos, basta regenerar.
- Solo se responden preguntas con información verificada; por ejemplo, «¿Hay hoteles?» dice que el registro no tiene hoteles, sin inventar oferta.
- Los títulos usan «Isla Lemuy», que es como la gente la busca («Isla de Lemuy» casi no aparece en Search Console), y no llevan el nombre del sitio en las páginas más importantes para que quepan completos en el celular.
- `/alojamientos/` suma los lugares con «Cabañas» o «Camping» en `services` y los de `STAYS_NO_MAP` (`tools/build_pages.py`), que tienen teléfono pero no coordenadas exactas.
- Los horarios de buses no se copian: `/como-llegar/` enlaza la página de la municipalidad, que los mantiene al día.

### Calendario y eclipse

- `/calendario-verano/` publica cada actividad como `Event` en JSON-LD. Solo lleva la fecha, porque el afiche municipal da una hora general («desde las 12 horas») y no una por actividad.
- `/eclipse-2027/` responde a otra búsqueda (el eclipse en Chiloé), por eso es una página aparte. Tiene versión en inglés en `/en/eclipse-2027/`, enlazadas entre sí con `hreflang`. Publican `WebPage` y `FAQPage`; el eclipse va como `Thing` y no como `Event`, porque es un fenómeno natural y no una actividad organizada. Ver `docs/ECLIPSE.md`.
- Las imágenes para compartir son `assets/og-calendario.jpg`, `assets/og-eclipse-2027.jpg` y `assets/og-eclipse-2027-en.jpg`.

### Search Console

1. Verifica la propiedad `isladelemuy.cl` (registro DNS TXT).
2. Envía `https://isladelemuy.cl/sitemap.xml`.
3. Usa «Inspección de URLs» para pedir la indexación de las páginas principales (`/horarios-barcaza-lemuy/`, `/como-llegar/`, `/iglesias-unesco/`).
4. Revisa cada mes el informe «Páginas» para detectar URL excluidas o con errores.
