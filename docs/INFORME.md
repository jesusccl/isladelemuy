# Informe de la mejora integral

Rama `claude/pensive-sagan-0kcpd9`. El punto de restauración es `main` en f3a9cdb: para volver atrás basta con no hacer merge o revertir el merge. El trabajo se hizo en 6 fases, con un commit por fase. Se conservó la arquitectura (sitio estático con dos mapas en `<canvas>`), el mapa cartográfico y los datos guardados por los usuarios.

## Resumen por fase

| Fase | Resultado |
|---|---|
| 1. Auditoría y correcciones críticas | Datos centralizados en `assets/data/`, buscador nuevo y tarifas en un solo lugar. Además, validador de datos y pruebas del buscador. |
| 2. Experiencia visual | Barra superior con menús «Capas» y «Herramientas», panel de inicio, accesos rápidos con íconos, filtros avanzados plegables y vista inicial de toda la isla. En el celular: navegación inferior y menú de capas. |
| 3. Fichas y barcazas | La ficha muestra solo los campos con datos e incluye acciones y lugares cercanos. Panel de barcazas compartido, con horario programado, sentidos claros, próximas salidas y posición estimada. |
| 4. Exploración | 10 rutas dibujadas por camino, «Mi recorrido» editable y compartible, y «Mi pasaporte Lemuy» con sellos, insignias y tarjeta para compartir. |
| 5. SEO | 120 páginas generadas desde los datos (86 indexables), sitemap, robots, 404 y 10 alias con redirección. |
| 6. Calidad | Pruebas de punta a punta en 6 tamaños, auditoría de accesibilidad sin infracciones, ajustes de rendimiento y documentación. |

## Funciones nuevas

- **Buscador:**
  - Tolera tildes, ñ, mayúsculas, plurales y errores de tipeo.
  - Entiende sinónimos e intenciones ("comer", "dormir", "barcaza", "cajero", "emergencias") combinados con un sector ("iglesias detif").
  - Muestra sugerencias, se maneja con el teclado (↑ ↓ Enter Esc) y tiene un botón para limpiar.
  - Avisa cuando los filtros ocultan resultados y ofrece «Mostrar todo».
- **Accesos rápidos:** Dónde comer, Dónde dormir, Qué visitar, Iglesias UNESCO, Playas y miradores, Barcazas, Servicios, Emergencias y Rutas turísticas.
- **Ficha de lugar:**
  - Muestra la foto con su atribución, o un recurso neutro según la categoría si no hay foto.
  - Tiene acciones: llamar, WhatsApp (solo si existe), guardar, agregar al recorrido, compartir, marcar visitado, calcular ruta y abrir Google Maps.
  - Incluye «Cerca de aquí», la fuente, la fecha de verificación, «Sugerir corrección» y un enlace a la ficha completa.
- **Barcazas:**
  - Sentidos rotulados «Hacia Lemuy (Huicha → Chulchuy)» y «Hacia Chiloé (Chulchuy → Huicha)», y «A Lemuy» / «A Chiloé» en la píldora.
  - Próxima salida con cuenta regresiva y las 3 siguientes de cada sentido, con su nave.
  - Duración del cruce, tarifas referenciales con fuente y fecha, contacto del operador, y avisos oficiales cuando existan.
  - Todo se rotula como **horario programado** y la ubicación de las naves como **posición estimada**.
- **Rutas:** 10 rutas recomendadas con paradas numeradas, encuadre automático, distancia y tiempo por camino. Se pueden copiar a «Mi recorrido», compartir y marcar como terminadas.
- **Mi recorrido:** se pueden agregar, quitar y reordenar paradas, verlas en el mapa, compartirlas con un enlace (`?recorrido=`) y vaciar la lista.
- **Mi pasaporte Lemuy:**
  - Muestra el avance, los sectores descubiertos, las rutas completadas, 10 insignias, los sellos con fecha y los favoritos.
  - Genera una tarjeta en imagen para compartir.
  - Solo cuenta lugares turísticos: excluye servicios públicos y lugares sensibles, como cementerios y la animita.
- **Panel de emergencias:** 131, 132, 133 y 137, más los centros de salud con su ubicación.
- **Correcciones:** formulario que arma el mensaje y lo envía por correo o WhatsApp (configurable en `site.js`) o lo copia.
- **Enlaces compartibles:** `?lugar=`, `?ruta=`, `?recorrido=`, `?sector=` y `?ver=`.
- **Celular:**
  - Navegación inferior: Mapa, Explorar, Barcazas, Rutas y Pasaporte.
  - Ficha deslizable con estado minimizado y márgenes seguros (`safe-area`).
  - Muestra en modo solo lectura los pines personalizados creados en el escritorio.

## Problemas corregidos

- **Búsquedas sin resultados o equivocadas:**
  - "cabanas" (sin tilde) no encontraba nada.
  - "comer" no encontraba restaurantes.
  - "alojamiento" mezclaba resultados sin orden.
  - "barcaza" no llevaba al horario.
- **Tarifas contradictorias:** la ficha del muelle decía «~$3.000–$4.000» y el panel decía $2.950. Ahora hay una sola fuente (`ferry.js`).
- **Afirmaciones no verificables:** se quitaron «Itinerario oficial … sincronizado», «3 de 3 naves operando», «AIS en vivo», «Vigentes desde 01 mar 2026» y el punto verde parpadeante que sugería una señal en vivo.
- **Rótulos ambiguos:** «H→L / L→H» se reemplazó por «A Lemuy / A Chiloé».
- **Categoría errónea:** Playa Guiñae estaba clasificada como otra categoría; ahora está en playas y miradores, con tipo «Playa».
- **Nombre repetido:** había dos botones «Explorar» con funciones distintas; ahora uno se llama «Lugares».
- **Vista inicial:** antes abría en el sector de las barcazas; ahora muestra toda la isla, salvo que haya un enlace o una vista guardada.
- **Pasaporte del celular:** contaba los pines personalizados (41 en vez de 40 lugares).
- **Accesibilidad:**
  - Los mapas bloqueaban el zoom del navegador.
  - Había 2 botones sin nombre accesible.
  - El texto gris tenía contraste de 3,1–3,8:1; ahora tiene al menos 4,8:1.
  - Las etiquetas accesibles no coincidían con el texto visible.
- **Saltos de diseño:** la píldora de barcazas y los bloques del panel que se completan con JavaScript movían el diseño al cargar.
- **Peso de las páginas:** el relieve del mapa estaba incrustado en el HTML en base64. Ahora es un archivo WebP aparte: `index.html` bajó de 649 KB a 290 KB y `mobile.html` de 354 KB a 235 KB.

## Resultados de las pruebas

| Prueba | Resultado |
|---|---|
| `python3 tools/validate_data.py` | OK: 87 lugares, 16 categorías, 11 sectores, 38 fotos, 10 rutas, 10 insignias |
| `node tests/search.test.js` | 18/18 |
| `node tests/e2e.test.js` (360 × 800, 390 × 844, 412 × 915, 768 × 1024, 1366 × 768, 1920 × 1080) | 141/141. Cubre datos históricos conservados, ausencia de desborde, buscador, panel de barcazas, rutas, recorrido, pasaporte, ficha y enlaces compartidos. |
| `python3 tools/check_pages.py` | 131 páginas, 0 problemas |
| axe-core (WCAG 2.0/2.1/2.2 A y AA) en 13 vistas: mapas, paneles abiertos y páginas | 0 infracciones |
| Consola del navegador | Sin errores de JavaScript en ninguna de las pruebas |

## Rendimiento: antes y después

Medido en local con Chromium, sirviendo con gzip igual que GitHub Pages. Se ignoran las fotos externas y el clima.

| Página | Condición | LCP antes → después | CLS antes → después | Interacción antes → después |
|---|---|---|---|---|
| Escritorio | Sin limitar | 256 → 124 ms | 0 → 0,033 | 32 → 34 ms |
| Escritorio | CPU ×4 + 3G | 564 → 764 ms | 0,013 → 0,033 | 19 → 93 ms |
| Celular | Sin limitar | 148 → 88 ms | 0 → 0 | 23 → 20 ms |
| Celular | CPU ×4 + 3G | 368 → 716 ms | 0,003 → 0,003 | 71 → 10 ms |

- **Objetivos:** todos se cumplen con margen (LCP < 2,5 s, interacción < 200 ms, CLS < 0,1).
- **Diferencia en conexión lenta:** el LCP sube unos 200–350 ms con red lenta simulada. La versión anterior cargaba todo dentro del HTML y no tenía buscador, rutas, pasaporte ni panel de barcazas.
- **Transferencia comprimida:** sin contar fotos ni fuentes, pasa de 335 a 387 KB en escritorio y de 145 a 191 KB en celular.
- **Medidas ya aplicadas:** precarga de la fuente del título, hoja de estilos movida al inicio, altura reservada para el contenido dinámico y relieve en WebP.

## Limitaciones

- **Barcazas:** no hay información en tiempo real. La posición de las naves es una estimación según el horario. El worker AIS (`ais-worker/`) sigue disponible si en el futuro se cuenta con una fuente autorizada.
- **Datos guardados:** quedan en cada navegador (`localStorage`). No se sincronizan entre dispositivos y se pierden si el usuario borra los datos del sitio.
- **Distancias:**
  - En «Cerca de aquí» se miden en línea recta.
  - En las rutas se calculan sobre la red de caminos del mapa; son aproximadas y no consideran el estado del camino.
- **Pines personalizados:** en el celular se pueden ver pero no crear ni borrar; esto se hace desde el escritorio.
- **Páginas de lugares:** 34 páginas quedan con `noindex` hasta que sus lugares tengan datos reales suficientes (ver `docs/PENDIENTES.md`).
- **Pruebas de punta a punta:** necesitan Playwright, que no se agregó como dependencia del proyecto.

## Cómo seguir

- Agregar o corregir lugares, horarios, tarifas, rutas e insignias: `docs/DATOS.md`.
- Publicar y mantener: `docs/MANTENIMIENTO.md`.
- SEO y Search Console: `docs/SEO.md`.
- Datos por reunir: `docs/PENDIENTES.md`.
