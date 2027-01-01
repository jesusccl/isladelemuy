# Datos del mapa

Todos los datos viven en `assets/data/`. Cada archivo es JavaScript con un bloque JSON entre los marcadores de inicio y fin que lee `tools/lemuy_data.py`. Edita solo el JSON, respeta comas y comillas, y después corre:

```bash
python3 tools/validate_data.py
```

```bash
python3 tools/build_seo.py && python3 tools/build_pages.py && python3 tools/check_pages.py
```

El validador revisa:
- ids únicos y slugs;
- categorías y sectores existentes;
- coordenadas dentro del área de la isla;
- URL, teléfonos y fechas;
- posibles duplicados;
- créditos de fotos;
- reglas de horarios y tarifas;
- que las rutas e insignias usen lugares reales.

Si algo falla, no publiques.

## Lugares (`places.js`)

Campos obligatorios:

| Campo | Ejemplo | Notas |
|---|---|---|
| `id` | `"muni_21"` | Único y estable. Nunca lo cambies: los visitados y favoritos de los usuarios se guardan por id. |
| `cat` | `"restaurantes"` | Id de una categoría de `categories.js`. |
| `name` | `"Fogón La Viga"` | Nombre real del establecimiento o lugar. |
| `lat`, `lon` | `-42.6382`, `-73.7215` | Coordenadas WGS84 con 5 o 6 decimales. Tómalas en terreno o desde OpenStreetMap o Google Maps, nunca aproximadas. |
| `sector` | `"Chulchuy"` | Id de un sector de `categories.js` (`LEMUY.sectors`). |
| `source` | `"Registro de Turismo, Municipalidad de Puqueldón"` | De dónde sale el dato. |

Campos opcionales (la ficha solo muestra lo que tiene datos):

- **Identificación:** `type` (tipo visible, por ejemplo "Fogón"), `desc` (descripción propia, sin frases de relleno), `address`, `slug` (solo para fijar una URL distinta de la automática).
- **Contacto:** `phone` (formato chileno, por ejemplo `+56 9 1234 5678` o `(65) 267 7200`), `whatsapp` (solo dígitos con 56), `web`, `social` (lista de URL), `gmap`.
- **Visita:** `hours`, `prices`, `duration`, `difficulty`, `parking`, `accessibility`, `services` (lista) e `history`.
- **Ubicación:** `approx: true` si el punto es referencial (no se publica como ubicación exacta del evento).
- **Control:** `verifiedAt` (fecha `AAAA-MM-DD` o `AAAA-MM` de la última verificación) y `sensitive: true` para lugares que no deben exigirse ni promoverse, como cementerios o animitas.

### Agregar un lugar

1. Confirma que existe, con una fuente (registro municipal, visita, OSM).
2. Copia un lugar parecido en `places.js`, cambia el `id` por uno nuevo y completa los campos.
3. Si tiene una foto con licencia, agrégala en `photos.js` (ver más abajo).
4. Corre las validaciones y los generadores, y revisa el lugar en el mapa local.

Para quitar un lugar, borra su objeto. Los visitados guardados por los usuarios con ese id quedan sin efecto y no rompen nada.

## Categorías y sectores (`categories.js`)

- `LEMUY.categoryGroups` define los grupos del panel lateral. Cada categoría tiene:
  - `id`, `name`, `color` y un ícono `svg`.
  - `core`: entra en el botón «Lo esencial» de los filtros.
  - `kind`: `turismo`, `servicio`, `emergencia` o `transporte`.
- Solo las categorías con `kind: "turismo"` cuentan para el pasaporte.
- `LEMUY.sectors` define los sectores, con `id`, `name`, `slug`, `tagline`, `color` y `onIsland`.
- Para un sector nuevo, agrega también su encuadre en `REGIONS` de `index.html` y `mobile.html` (centro y zoom).

## Vista general del mapa (`map-levels.js`)

- `emblems`: ids con ilustración grande; se ven siempre.
- `highlights`: pocos lugares que también se ven con la isla completa.
- `towns`: localidades que se pueden tocar en el mapa (`text` es el rótulo y `sector`, el id que abre).

## Fotos (`photos.js`)

- `pool`: clave → URL de la imagen (miniatura de Wikimedia Commons u otra fuente libre).
- `credits`: clave → `[autor, licencia, URL de la ficha original]`. Es obligatorio.
- `byPlace`: id del lugar → `[clave, pie de foto, delEntorno]`.
  - Usa `delEntorno: true` cuando la foto muestra el entorno y no el lugar exacto. La ficha lo indica.
- No uses fotos generadas por IA ni fotos sin licencia compatible. Sin foto, la ficha muestra un recurso neutro de la categoría.

## Barcazas (`ferry.js`)

Es la única fuente de horarios, tarifas y naves, tanto para el mapa como para las páginas `/barcazas/` y `/horarios-barcaza-lemuy/`.

- **Horarios (`naves[].rules`):** cada regla tiene `dir` y luego horas sueltas o una frecuencia.
  - `dir`: `"lemuy"` para Huicha → Chulchuy, `"chiloe"` para Chulchuy → Huicha.
  - Horas sueltas: `"at": ["05:15", "05:45"]`.
  - Frecuencia: `"from": "07:15", "to": "23:45", "every": 30` (cada 30 minutos, ambos extremos incluidos).
  - Hora de Chile (America/Santiago).
- **Al cambiar el itinerario:** actualiza `schedule.verifiedAt`, y `schedule.source` si cambió la fuente.
- **Tarifas (`tariffs.items`):**
  - `price` en pesos, como número entero; `0` se muestra como "Gratis".
  - `unit` es opcional, por ejemplo "por metro lineal".
  - Mientras no estén confirmadas con el operador, deja `status: "referencial"`. Cuando estén confirmadas, usa `"vigente"` y actualiza `verifiedAt`.
- **Avisos (`notices`):** úsalos solo con una fuente oficial verificable (operador, Armada o Capitanía de Puerto, Municipalidad, MTT). Formato:

  ```json
  { "title": "Servicio suspendido por marejadas", "text": "Detalle del aviso.", "source": "https://…",
    "sourceName": "Capitanía de Puerto de Castro", "date": "2026-07-10", "until": "2026-07-11T12:00:00-04:00" }
  ```

  `text`, `source` y `date` son obligatorios. El aviso deja de mostrarse después de `until`. Borra los avisos vencidos.
- **Naves (`boats`):** nombre, capacidad y matrícula. El mapa las ubica según el horario y las rotula como "posición estimada".

## Buscador (`search-synonyms.js`)

`LEMUY.searchIntents` relaciona palabras con categorías. Por ejemplo, "comer", "almorzar" y "fogón" llevan a restaurantes.

- **Agregar sinónimos:** súmalos a `words`.
- **Crear una intención:** define `id`, `label`, `words`, `cats` y, opcionalmente, `places` o `action`.

El buscador ya ignora tildes, mayúsculas, la ñ, los plurales y los errores de tipeo pequeños. Después de cambiar algo, corre `node tests/search.test.js`.

## Rutas (`routes.js`)

Cada ruta tiene:
- `id` y `slug` estables;
- `name`, `icon`, `color`, `duration` y `summary`;
- `stops`: ids reales, en orden;
- `img` e `imgCredit` (foto propia en `assets/fotos/`, horizontal) o `photo` (clave de `photos.js`), y `caption`: qué muestra la foto. No escribas un lugar que no puedas confirmar;
- `featured` (opcional): aparece en el panel de inicio;
- `days` (opcional): índice de la parada donde empieza cada día extra;
- `tips`: consejos generales, sin inventar horarios ni precios.

El mapa calcula la distancia y el tiempo por camino. `build_pages.py` crea `/rutas/<slug>/`.

## Calendario de actividades (`events.js`)

`LEMUY.events` tiene la temporada (`season`, `slug`), la fuente (`source`, `verifiedAt`) y las actividades (`items`), en orden de fecha:
- `id` estable: es el enlace directo `/calendario-verano/#id`;
- `name`, `organizer` y `start` (AAAA-MM-DD); `end` solo si dura más de un día;
- `place`: tal como lo informa la organización. Si no se sabe, déjalo vacío y la página dirá «Lugar por confirmar»;
- `placeId` o `sector` (opcionales): enlazan la ficha o el sector;
- `type`: `gastronomia`, `tradicion`, `musica` o `deporte` (color y filtro);
- imagen, en este orden de prioridad:
  - `img` e `imgCredit`: foto propia. Guárdala en `assets/fotos/` como WebP de 960 px de ancho y agrega, por ejemplo, `"img": "/assets/fotos/minga-liucura.webp", "caption": "Lugar que se ve", "imgCredit": "Foto: Nombre"`. Quita antes los metadatos de la foto, que pueden incluir la ubicación GPS. Reemplaza a la imagen anterior sin borrar nada más;
  - `photo` y `caption`: una clave de `photos.js`. Es una foto del lugar, no de la fiesta, y el pie lo dice;
  - `art`: una ilustración de `assets/ilustraciones/`.

De ahí salen `/calendario-verano/`, el archivo `.ics` y el bloque «Próximas actividades» de la portada, que avanza solo según la fecha y desaparece al terminar la temporada. Cada año reemplaza los datos y **mantén la misma dirección**, para no perder la posición ganada en Google. `LEMUY.eclipse` alimenta `/eclipse-2027/` y el ícono del eclipse en el mapa, que cuenta los días y desaparece solo después de la fecha.

## Insignias (`badges.js`)

Cada insignia tiene `id`, `name`, `icon`, `color`, `how` (texto que se muestra) y `rule`. Tipos de `rule`:

- `{"type": "count", "count": 10}`: N lugares turísticos visitados.
- `{"type": "cats", "cats": ["iglesias"], "count": 3}`: N lugares de esas categorías.
- `{"type": "places", "places": ["c_igl1", "c_igl2"], "count": 2}`: N de esos lugares (sin `count`, todos).
- `{"type": "sector", "sector": "Detif", "count": 3}` y `{"type": "sectors", "count": 5}`: lugares de un sector, o sectores distintos.
- `{"type": "tour", "tour": "tres-iglesias"}`: ruta completada.
- `{"type": "badges", "count": 8}`: otras insignias obtenidas.

No uses lugares `sensitive` ni servicios públicos en las reglas; el validador lo rechaza.

## Contacto del sitio (`site.js`)

`contactEmail` y `contactWhatsapp` (solo dígitos) definen adónde llegan las sugerencias de corrección. Mientras ambos estén vacíos, el sitio no muestra los botones «Sugerir un lugar» ni «Sugerir corrección». Al completar uno de los dos, aparecen solos.
