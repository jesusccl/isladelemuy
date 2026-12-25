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


H1_TXT = "Isla Lemuy, Chiloé: mapa turístico de Puqueldón"

parts = [
    '<section id="seo-content" class="seo-text" aria-label="Lugares de Isla de Lemuy">',
    f"<h1>{H1_TXT}</h1>",
    "<p>Isla Lemuy (también Isla de Lemuy) es la tercera isla más grande del archipiélago de Chiloé y forma "
    "la comuna de Puqueldón, en la Región de Los Lagos, Chile. Tiene tres iglesias de "
    "madera declaradas Patrimonio de la Humanidad por la UNESCO (Ichuac, Aldachildo y "
    "Detif), miradores, playas, cabañas, campings y gastronomía chilota.</p>",
    "<h2>Cómo llegar: transbordador Huicha – Chulchuy</h2>",
    "<p>El transbordador de Transportes Puelche cruza el Canal de Yal entre Huicha "
    "(Ruta W-853, a 4 km de Chonchi, Isla Grande de Chiloé) y la rampa de Chulchuy en "
    "Isla de Lemuy. El cruce dura unos 10 minutos, funciona las 24 horas y tiene salidas "
    "frecuentes durante el día. Este mapa muestra las próximas salidas según la hora de "
    "Chile (horario programado) y calcula rutas por los caminos de la isla.</p>",
    '<p>Más información: <a href="/como-llegar/">cómo llegar</a> · <a href="/horarios-barcaza-lemuy/">horario de la barcaza</a> · '
    '<a href="/calendario-verano/">calendario de actividades</a> · <a href="/eclipse-2027/">eclipse del 6 de febrero de 2027</a> · '
    '<a href="/que-hacer/">qué hacer</a> · <a href="/iglesias-unesco/">iglesias UNESCO</a> · <a href="/alojamientos/">alojamiento</a> · '
    '<a href="/restaurantes/">dónde comer</a> · <a href="/rutas-turisticas/">rutas turísticas</a> · <a href="/servicios/">servicios</a> · '
    '<a href="/emergencias/">emergencias</a>.</p>',
]
for title, cats in groups:
    items = [(cid, cname, [p for p in pois if p[1] == cid]) for cid, cname in cats]
    items = [x for x in items if x[2]]
    if not items:
        continue
    parts.append(f"<h2>{e(title)}</h2>")
    for _cid, cname, ps in items:
        parts.append(f"<h3>{e(cname)}</h3><ul>")
        parts.extend(poi_li(p) for p in ps)
        parts.append("</ul>")
parts.append("</section>")
seo_html = "\n".join(parts)


def place_ld(p):
    _id, cat, name, _x, _y, lat, lon, region, sub, desc, phone, addr, gmap = p
    d = {
        "@type": SCHEMA_TYPE.get(cat, "Place"),
        "name": name,
        "geo": {"@type": "GeoCoordinates", "latitude": lat, "longitude": lon},
        "address": {
            "@type": "PostalAddress",
            "streetAddress": addr or region,
            "addressLocality": "Puqueldón",
            "addressRegion": "Los Lagos",
            "addressCountry": "CL",
        },
    }
    if desc and desc != GENERIC_DESC:
        d["description"] = desc
    if phone:
        d["telephone"] = phone
    if gmap:
        d["hasMap"] = gmap
    return d


ld = {
    "@context": "https://schema.org",
    "@graph": [
        {
            "@type": "WebSite",
            "@id": SITE + "#website",
            "url": SITE,
            "name": "Isla de Lemuy · Mapa turístico",
            "alternateName": ["Isla Lemuy", "isladelemuy.cl"],
            "inLanguage": "es-CL",
        },
        {
            "@type": "TouristDestination",
            "@id": SITE + "#lemuy",
            "name": "Isla de Lemuy",
            "alternateName": ["Isla Lemuy", "Lemuy"],
            "description": "Isla del archipiélago de Chiloé, comuna de Puqueldón, con tres "
                           "iglesias Patrimonio de la Humanidad UNESCO.",
            "geo": {"@type": "GeoCoordinates", "latitude": -42.62, "longitude": -73.64},
            "containedInPlace": {"@type": "AdministrativeArea", "name": "Chiloé, Los Lagos, Chile"},
            "containsPlace": [place_ld(p) for p in pois],
        },
    ],
}
ld_json = json.dumps(ld, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/")

head_block = (
    "<!-- SEO-HEAD:START (generado por tools/build_seo.py) -->\n"
    "  <style>.seo-text{position:absolute!important;width:1px;height:1px;padding:0;"
    "margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:normal;border:0}</style>\n"
    f'  <script type="application/ld+json">{ld_json}</script>\n'
    "  <!-- SEO-HEAD:END -->"
)
body_block = (
    "<!-- SEO-BODY:START (generado por tools/build_seo.py) -->\n"
    f"{seo_html}\n"
    "<!-- SEO-BODY:END -->"
)

# Texto visible «Sobre Isla Lemuy»: pestaña Inicio (escritorio) y menú (celular).
auto = next(t for t in DATA["ferry"]["tariffs"]["items"] if t["id"] == "auto")["price"]
about_html = f"""<h2 id="{{hid}}" class="{{hcls}}">Sobre Isla Lemuy</h2>
          <p class="lm-about-p">Isla Lemuy, o Isla de Lemuy, forma la comuna de Puqueldón, en el archipiélago de Chiloé. Tiene tres iglesias de madera declaradas Patrimonio de la Humanidad por la UNESCO: Ichuac, Aldachildo y Detif.</p>
          <h3 class="lm-about-h">Cómo llegar a Isla Lemuy</h3>
          <p class="lm-about-p">En <a href="/horarios-barcaza-lemuy/">barcaza desde Huicha</a>, a 4 km de Chonchi. Cruza en unos 10 minutos, las 24 horas: gratis a pie y ${auto:,} por auto. Mira <a href="/como-llegar/">cómo llegar desde Castro y Chonchi</a>, en auto o en bus.</p>
          <h3 class="lm-about-h">Qué hacer en Isla Lemuy</h3>
          <p class="lm-about-p">Visitar las <a href="/iglesias-unesco/">iglesias UNESCO</a>, los <a href="/miradores/">miradores y playas</a> o seguir una de las <a href="/rutas-turisticas/">rutas recomendadas</a>. En verano hay <a href="/calendario-verano/">fiestas costumbristas</a>, y el 6 de febrero de 2027, un <a href="/eclipse-2027/">eclipse anular</a>. Más ideas en <a href="/que-hacer/">qué hacer</a>.</p>
          <h3 class="lm-about-h">Dónde alojar y comer</h3>
          <p class="lm-about-p">Hay <a href="/alojamientos/">cabañas, hospedajes y campings</a> con teléfono para reservar, y <a href="/restaurantes/">fogones, cafés y restaurantes</a>.</p>""".replace(f"${auto:,}", f"${auto:,}".replace(",", "."))
ABOUT = {
    "index.html": about_html.replace("{hid}", "sbAboutH").replace("{hcls}", "sb-h mb-2"),
    "mobile.html": about_html.replace("{hid}", "drawerAboutH").replace("{hcls}", "sec-title"),
}

# index.html ya tiene un H1 visible ("Isla de Lemuy") en el panel lateral: ahí el
# título del bloque oculto baja a H2 para que la página tenga un solo H1.
for name in ("index.html", "mobile.html"):
    f = ROOT / name
    s = f.read_text(encoding="utf-8")
    body = body_block
    if name == "index.html":
        body = body.replace(f"<h1>{H1_TXT}</h1>", f"<h2>{H1_TXT}</h2>", 1)
    for tag, block, anchor in (
        ("SEO-HEAD", head_block, "</head>"),
        ("SEO-BODY", body, None),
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
