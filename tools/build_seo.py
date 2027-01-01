#!/usr/bin/env python3
"""Genera el contenido legible por buscadores (lista de lugares + JSON-LD)
a partir de assets/data (places.js, categories.js) y lo inserta en index.html y mobile.html.

El mapa se dibuja en <canvas>, así que Google no puede leer los nombres de
los lugares. Este script los publica como texto (visualmente oculto, pero
disponible para buscadores y lectores de pantalla) y como datos estructurados
schema.org.

Uso (desde la raíz del repo), cada vez que cambies assets/data/places.js:
    python3 tools/build_seo.py
"""
import html
import json
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import lemuy_data  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
SITE = "https://isladelemuy.cl/"

DATA = lemuy_data.all_data()
# Formato histórico de fila: [id, cat, name, x, y, lat, lon, sector, tipo, desc, tel, dirección, gmap]
pois = [[p["id"], p["cat"], p["name"], 0, 0, p["lat"], p["lon"], p["sector"], p.get("type", ""),
         p.get("desc", ""), p.get("phone", ""), p.get("address", ""), p.get("gmap", "")] for p in DATA["places"]]

# Grupos y categorías tal como los muestra el panel lateral
groups = [(g["title"], [(c["id"], c["name"]) for c in g["items"]]) for g in DATA["categoryGroups"]]

SCHEMA_TYPE = {
    "municipalidad": "GovernmentBuilding", "salud_emergencias": "Place",
    "educacion": "School", "bencineras": "GasStation", "negocios": "Store",
    "restaurantes": "Restaurant", "bancos_atm": "AutomatedTeller",
    "cabanas": "LodgingBusiness", "campings": "Campground",
    "iglesias": "Church", "parques_miradores": "TouristAttraction",
    "cultura": "TouristAttraction", "ferry_muelles": "Place",
    "talleres": "AutoRepair", "deporte": "SportsActivityLocation",
}

GENERIC_DESC = "Local registrado en Turismo Municipalidad de Puqueldón."
SLUG = {p["id"]: p.get("slug") or lemuy_data.slugify(p["name"]) for p in DATA["places"]}
e = html.escape


def poi_li(p):
    _id, cat, name, _x, _y, lat, lon, region, sub, desc, phone, addr, _g = p
    bits = [f'<strong><a href="/lugares/{SLUG[_id]}/">{e(name)}</a></strong>']
    meta = ", ".join(x for x in (sub, region) if x)
    if meta:
        bits.append(f" ({e(meta)})")
    if desc and desc != GENERIC_DESC:
        bits.append(f". {e(desc)}")
    if addr:
        bits.append(f" Dirección: {e(addr)}.")
    if phone:
        bits.append(f" Teléfono: {e(phone)}.")
    return f"<li>{''.join(bits)}</li>"


TITLE = "Isla Lemuy, Chiloé | Mapa, barcazas y qué hacer en Puqueldón"
DESC = ("Explora Isla Lemuy con nuestro mapa interactivo. Descubre iglesias UNESCO, playas, miradores, alojamientos, "
        "restaurantes y horarios de barcazas en Chiloé.")
OG_IMG = SITE + "assets/og-isla-lemuy.jpg"

# Directorio visible: la lista completa de lugares, plegada por tipo, al final de la pestaña
# Inicio (escritorio) y del menú (celular). Antes iba oculta; Google pide que el texto para
# buscadores sea el mismo que puede leer la persona.
parts = []
for title, cats in groups:
    items = [(cid, cname, [p for p in pois if p[1] == cid]) for cid, cname in cats]
    items = [x for x in items if x[2]]
    if not items:
        continue
    parts.append(f'<details class="lm-dir"><summary>{e(title)} <small>{sum(len(x[2]) for x in items)}</small></summary>')
    for _cid, cname, ps in items:
        parts.append(f"<h4>{e(cname)}</h4><ul>")
        parts.extend(poi_li(p) for p in ps)
        parts.append("</ul>")
    parts.append("</details>")
seo_html = "\n".join(parts)


def place_ld(p):
    """Solo la referencia: los datos completos de cada lugar están en su propia página."""
    _id, cat, name = p[:3]
    url = f"{SITE}lugares/{SLUG[_id]}/"
    return {"@type": SCHEMA_TYPE.get(cat, "Place"), "@id": url + "#lugar", "name": name, "url": url}


TURISMO = {c["id"] for g in DATA["categoryGroups"] for c in g["items"] if c.get("kind") == "turismo"}
ld = {
    "@context": "https://schema.org",
    "@graph": [
        {
            "@type": "WebSite",
            "@id": SITE + "#website",
            "url": SITE,
            "name": "Isla Lemuy",
            "alternateName": ["Isla de Lemuy", "isladelemuy.cl"],
            "inLanguage": "es-CL",
        },
        {
            "@type": "WebPage",
            "@id": SITE + "#pagina",
            "url": SITE,
            "name": TITLE,
            "description": DESC,
            "inLanguage": "es-CL",
            "isPartOf": {"@id": SITE + "#website"},
            "about": {"@id": SITE + "#lemuy"},
            "primaryImageOfPage": {"@type": "ImageObject", "url": OG_IMG, "width": 1200, "height": 630},
        },
        {
            "@type": "TouristDestination",
            "@id": SITE + "#lemuy",
            "name": "Isla Lemuy",
            "alternateName": ["Isla de Lemuy", "Lemuy"],
            "image": OG_IMG,
            "description": "Isla del archipiélago de Chiloé, comuna de Puqueldón, con tres "
                           "iglesias Patrimonio de la Humanidad UNESCO.",
            "geo": {"@type": "GeoCoordinates", "latitude": -42.62, "longitude": -73.64},
            "containedInPlace": {"@type": "AdministrativeArea", "name": "Chiloé, Los Lagos, Chile"},
            "containsPlace": [place_ld(p) for p in pois if p[1] in TURISMO],
        },
    ],
}
ld_json = json.dumps(ld, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/")

head_block = (
    "<!-- SEO-HEAD:START (generado por tools/build_seo.py) -->\n"
    f"  <title>{e(TITLE)}</title>\n"
    f'  <meta name="description" content="{e(DESC)}" />\n'
    '  <meta name="robots" content="index, follow, max-image-preview:large" />\n'
    f'  <link rel="canonical" href="{SITE}" />\n'
    "{alternate}"
    '  <meta property="og:type" content="website" />\n'
    '  <meta property="og:locale" content="es_CL" />\n'
    '  <meta property="og:site_name" content="Isla Lemuy" />\n'
    f'  <meta property="og:title" content="{e(TITLE)}" />\n'
    f'  <meta property="og:description" content="{e(DESC)}" />\n'
    f'  <meta property="og:url" content="{SITE}" />\n'
    f'  <meta property="og:image" content="{OG_IMG}" />\n'
    '  <meta property="og:image:width" content="1200" />\n'
    '  <meta property="og:image:height" content="630" />\n'
    '  <meta property="og:image:alt" content="Puqueldón y su bahía desde el aire, en Isla Lemuy, Chiloé" />\n'
    '  <meta name="twitter:card" content="summary_large_image" />\n'
    f'  <meta name="twitter:title" content="{e(TITLE)}" />\n'
    f'  <meta name="twitter:description" content="{e(DESC)}" />\n'
    f'  <meta name="twitter:image" content="{OG_IMG}" />\n'
    f'  <script type="application/ld+json">{ld_json}</script>\n'
    "  <!-- SEO-HEAD:END -->"
)
# Texto visible «Sobre Isla Lemuy»: pestaña Inicio (escritorio) y menú (celular).
auto = next(t for t in DATA["ferry"]["tariffs"]["items"] if t["id"] == "auto")["price"]
about_html = f"""<h2 id="{{hid}}" class="{{hcls}}">Sobre Isla Lemuy</h2>
          <p class="lm-about-p">Isla Lemuy, o Isla de Lemuy, es la tercera isla más grande del archipiélago de Chiloé y forma la comuna de Puqueldón, en la Región de Los Lagos. Este mapa turístico reúne sus atractivos, servicios y caminos.</p>
          <h3 class="lm-about-h">Cómo llegar a Isla Lemuy</h3>
          <p class="lm-about-p">En <a href="/barcazas/">barcaza</a> desde Huicha, a 4 km de Chonchi. Cruza en unos 10 minutos, las 24 horas: gratis a pie y ${auto:,} por auto. Mira el <a href="/horarios-barcaza-lemuy/">horario de la barcaza</a> y <a href="/como-llegar/">cómo llegar desde Castro y Chonchi</a>, en auto o en bus.</p>
          <h3 class="lm-about-h">Qué hacer en Lemuy</h3>
          <p class="lm-about-p">Visitar las <a href="/iglesias-unesco/">iglesias de Lemuy</a> declaradas Patrimonio de la Humanidad (Ichuac, Aldachildo y Detif), los <a href="/miradores/">miradores y playas</a> o seguir una de las <a href="/rutas-turisticas/">rutas recomendadas</a>. En verano hay <a href="/calendario-verano/">fiestas costumbristas</a>. Más ideas en <a href="/que-hacer/">qué hacer</a>.</p>
          <h3 class="lm-about-h">Eclipse solar del 6 de febrero de 2027</h3>
          <p class="lm-about-p">El anillo de fuego se verá desde toda la isla. Revisa la <a href="/eclipse-2027/">hora del eclipse y dónde verlo</a>. <a href="/en/eclipse-2027/" hreflang="en" lang="en">English version</a>.</p>
          <h3 class="lm-about-h">Dónde alojar y comer</h3>
          <p class="lm-about-p">Hay <a href="/alojamientos/">cabañas, hospedajes y campings</a> con teléfono para reservar, y <a href="/restaurantes/">fogones, cafés y restaurantes</a>. También puedes revisar los <a href="/servicios/">servicios</a> y los teléfonos de <a href="/emergencias/">emergencia</a>.</p>
          <h3 class="lm-about-h">Todos los lugares</h3>
          {seo_html}""".replace(f"${auto:,}", f"${auto:,}".replace(",", "."))
ABOUT = {
    "index.html": about_html.replace("{hid}", "sbAboutH").replace("{hcls}", "sb-h mb-2"),
    "mobile.html": about_html.replace("{hid}", "drawerAboutH").replace("{hcls}", "sec-title"),
}

# mobile.html es la misma portada adaptada al celular: comparte canonical con «/» y el escritorio
# la declara como alternativa móvil, como pide Google para direcciones separadas.
ALT = '  <link rel="alternate" media="only screen and (max-width: 768px)" href="https://isladelemuy.cl/mobile.html" />\n'
for name in ("index.html", "mobile.html"):
    f = ROOT / name
    s = f.read_text(encoding="utf-8")
    for tag, block, anchor in (
        ("SEO-HEAD", head_block.replace("{alternate}", ALT if name == "index.html" else ""), "</head>"),
        ("SEO-ABOUT", f"<!-- SEO-ABOUT:START (generado por tools/build_seo.py) -->\n          {ABOUT[name]}\n          <!-- SEO-ABOUT:END -->", None),
    ):
        pat = re.compile(rf"<!-- {tag}:START.*?<!-- {tag}:END -->", re.S)
        if pat.search(s):
            s = pat.sub(lambda _m: block, s)
        elif anchor:
            s = s.replace(anchor, "  " + block + "\n" + anchor, 1)
        else:
            s = re.sub(r"(<body[^>]*>)", lambda m: m.group(1) + "\n" + block, s, count=1)
    f.write_text(s, encoding="utf-8")
    print(f"{name}: {len(pois)} lugares")
