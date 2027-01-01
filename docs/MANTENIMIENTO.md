# Mantenimiento y publicación

## Flujo para cualquier cambio de datos

1. Edita `assets/data/*.js` (ver `docs/DATOS.md`).
2. Valida los datos:
   ```bash
   python3 tools/validate_data.py
   ```
3. Regenera el texto indexable del mapa y las páginas:
   ```bash
   python3 tools/build_seo.py
   ```
   ```bash
   python3 tools/build_pages.py
   ```
4. Revisa las páginas generadas (con `npm run build` haces el paso 3 completo):
   ```bash
   python3 tools/check_pages.py
   ```
   ```bash
   npm run seo:audit
   ```
5. Corre las pruebas:
   ```bash
   node tests/search.test.js
   ```
   ```bash
   node tests/e2e.test.js
   ```
6. **Sube el número `?v=`** de cada archivo modificado en `index.html` y `mobile.html` (los `<script src="./assets/...?v=N">` y `<link ... app.css?v=N>`). Si no lo haces, quienes ya visitaron el sitio pueden seguir viendo la versión anterior guardada.
7. Haz commit en una rama, abre un pull request y publica al hacer merge en `main`.

`build_pages.py` borra y vuelve a crear `lugares/`, `sectores/` y `rutas/`. No edites esos archivos a mano.

## Publicación (GitHub Pages)

- El sitio se publica desde la rama `main`. El dominio está en `CNAME` (`isladelemuy.cl`).
- No hay paso de compilación en el servidor: lo que está en `main` es lo que se sirve.
- Después de publicar:
  - abre el sitio en una ventana privada;
  - revisa `/`, `/horarios-barcaza-lemuy/` y una ficha `/lugares/...`;
  - en Google Search Console, vuelve a enviar `sitemap.xml` si agregaste páginas.

## Datos guardados por los usuarios

Todo se guarda en el navegador de cada visitante (`localStorage`). Las claves **no deben renombrarse**, o se perderían los datos guardados:

| Clave | Contenido |
|---|---|
| `isladelemuy_visited_v1` | Lugares visitados (clave histórica). |
| `isladelemuy_custom_v1` | Pines personalizados del escritorio (clave histórica). El celular los muestra en modo solo lectura. |
| `isladelemuy_favs_v1` | Favoritos. |
| `isladelemuy_trip_v1` | Mi recorrido (paradas en orden). |
| `isladelemuy_tours_v1` | Rutas marcadas como completadas, con fecha. |
| `isladelemuy_stamps_v1` | Sellos del pasaporte, con fecha. |
| `isladelemuy_badges_v1` | Insignias ya anunciadas (para no repetir el aviso). |
| `isladelemuy_view_v1` / `isladelemuy_view_mobile_v2` | Última vista del mapa. En el celular, la `v1` se migra solo si era una vista acercada. |
| `isladelemuy_ambient_v1` / `isladelemuy_ambient_mobile_v1` | Luz del mapa elegida (según la hora, día o noche). |
| `isladelemuy_fx_v1` | `off` si la persona apagó las animaciones del mapa. |

Si algún día cambia el formato de una clave, crea una nueva (`_v2`) y migra los datos desde la anterior al cargar, sin borrarla.

## Correcciones de usuarios

- Cada ficha tiene «Sugerir corrección» y la barra de herramientas tiene «Sugerir un lugar».
- El formulario arma un mensaje con el lugar, el campo y la corrección propuesta, y lo envía por correo o WhatsApp según `assets/data/site.js`.
- Mientras no haya contacto configurado, esos botones no se muestran.
- Antes de publicar una corrección, verifícala con una fuente y actualiza `verifiedAt`.

## Enlaces que acepta el mapa

| Parámetro | Efecto |
|---|---|
| `?lugar=<id>` | Abre la ficha de ese lugar. |
| `?ruta=<slug o id>` | Abre y dibuja una ruta recomendada. |
| `?recorrido=id1,id2,…` | Carga un recorrido compartido. Si el usuario ya tenía uno guardado, se le pregunta antes de reemplazarlo. |
| `?sector=<slug>` | Encuadra un sector. |
| `?ver=barcazas` | Abre el panel de barcazas. |
| `?ver=pasaporte`, `?ver=rutas`, `?ver=emergencias` | Abren esos paneles. |
| `?ver=comer`, `?ver=dormir`, `?ver=camping`, … | Aplican un acceso rápido o una intención del buscador. |
| `?ver=eclipse`, `?ver=eclipse-lugares` | Abren el modo «Eclipse 2027» en el simulador o en los lugares para verlo. |
| `?fecha=2027-02-06T11:50` | Simula otra fecha para el eclipse (cuenta y etapas). También en `/eclipse-2027/`. |
| `?hora=HH:MM` | Muestra el mapa con la luz y las barcazas de esa hora. Sirve para revisar el amanecer o la noche. |
| `?desktop=1` | Fuerza la versión de escritorio en un teléfono. |

## Mapa ilustrado

- **Ilustraciones:** cada tipo de lugar es un dibujo SVG de `assets/data/map-art.js`; `assets/js/illustrations.js` elige cuál usa cada lugar y lo prepara para el mapa. Ichuac, Aldachildo, Detif y otros sitios tienen dibujo propio. Si cambias un dibujo o agregas un lugar, corre `node tools/export_illustrations.js` antes de `build_pages.py`.
- **Marcadores (`assets/js/markers.js`):** decide qué se ve según el zoom (isla, territorio, local y pueblo), con qué prioridad y sin superponerse. Ahí están también los caminos, los rótulos y el encuadre de la isla. Una búsqueda o un filtro mandan siempre sobre el zoom.
- **Qué aparece en la vista general:** lista corta en `assets/data/map-levels.js`. Si agregas uno, quita otro: la meta es entre 8 y 15 marcadores. Los demás lugares aparecen solos al acercarse, según su categoría.
- **Pictogramas (`assets/js/pictograms.js`):** símbolos y colores por familia (gastronomía, alojamiento, naturaleza…). Las iglesias UNESCO, el Muelle de los Brujos y otros emblemas conservan su ilustración.
- **Modos:** «Explorar Lemuy» y «Todos los lugares», en el menú de capas. Se recuerda en `isladelemuy_places_mode_v1`.
- **Relieve:** `python3 tools/build_terrain.py` vuelve a pintar `assets/terrain-*.webp` desde `tools/src/relieve-base-3600.webp`. No mueve la costa ni los caminos: las coordenadas del mapa dependen de ese calce.
- **Efectos (`assets/js/map-fx.js`):** vuelos de cámara, luz según la altura del sol en Lemuy, mar, reflejos y barcazas. Hay tres niveles: completo, reducido (la mitad de los cuadros) y quieto. Baja solo si el equipo va lento, y queda quieto con `prefers-reduced-motion` o si la persona apaga «Animaciones del mapa». Con ahorro de datos o conexión 2G parte en reducido y no descarga el relieve grande en el celular.
- **Barcazas:** su lugar sale del horario programado. Mantén siempre el rótulo «posición estimada».
- **Pasaporte (`assets/js/passport.js`):** libreta con una página por sector. Los sellos usan las mismas ilustraciones a una tinta.

## Marca e íconos

- **Isotipo:** la iglesia de Aldachildo (torre de dos cuerpos octogonales sobre base cuadrada, arcos ojivales y de medio punto), el sol y una sola ola. Colores: azul `#123B50`, marfil `#FFF8E8` y dorado `#E9AD48`.
- **Tres dibujos según el tamaño:** `propuesta-c-16.svg` (16 px), `assets/favicon.svg` (24 a 64 px y encabezado) y `assets/logo-lemuy.svg` (96 px o más). No uses el logotipo grande en tamaños chicos: se pierden los arcos.
- **Sin fondo:** `logo-lemuy-transparente` sobre fondos claros y `logo-lemuy-transparente-claro` sobre fondos oscuros. Con el nombre: `logo-lemuy-horizontal`. A una tinta: `logo-lemuy-monocromatico.svg`.
- **Para cambiar un ícono:** edita el SVG y corre `node tools/build_icons.js`. Si cambias la forma, hazlo también en las versiones cuadrada y maskable.
- **No cambies las direcciones** de los íconos ni les agregues `?v=`: Google pide que sean estables y puede tardar semanas en mostrar uno nuevo. Las etiquetas están en `ICONS` (`tools/build_pages.py`), `index.html` y `mobile.html`; `check_pages.py` revisa que coincidan.
- **Propuestas e íconos anteriores:** en `docs/marca/`, con un comparador (`comparador.html`).

## Rendimiento

Mide con Lighthouse (pestaña «Navegación», perfil móvil). Objetivos:
- LCP < 2,5 s;
- INP < 200 ms;
- CLS < 0,1.

Recomendaciones:
- **Imágenes:** usa WebP y miniaturas de 960 px como máximo. Si junto a `assets/fotos/x.webp` existe `x-640.webp`, las tarjetas la usan en pantallas chicas.
- **Animaciones:** el mar, las barcazas y la portada del eclipse parten cuando la página terminó de cargar; el simulador se arma al acercarse a la pantalla.
- **Carga del mapa:** el relieve se carga como `assets/terrain-*.webp` con prioridad alta. No lo vuelvas a incrustar en el HTML.
- **Saltos de diseño:** el contenido que se completa con JavaScript tiene altura reservada (`#sbQuick:empty`, `#sbRoutes:empty`). Si agregas bloques así, resérvales espacio.

## Accesibilidad

- Mantén etiquetas en los botones que solo tienen ícono y un contraste de al menos 4,5:1 en el texto.
- Respeta `prefers-reduced-motion`.
- No vuelvas a bloquear el zoom del navegador (`maximum-scale`).
- Para auditar, usa axe DevTools o Lighthouse.

## Versión móvil

- `mobile.html` tiene el mapa y su lógica; `assets/mobile.css`, los estilos; `assets/js/mobile-ui.js`, la vista «Explorar» y el carrusel de resultados.
- **Imperdibles** se arma solo: lugares turísticos con foto propia (no «del entorno») en `assets/data/photos.js`. Al agregar una foto con licencia, el lugar aparece ahí.
- **Mi ubicación** se pide solo cuando la persona toca el botón. No se guarda ni se envía.
- Si cambias alguno de estos archivos, sube su `?v=` en `mobile.html`.
