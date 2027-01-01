#!/usr/bin/env python3
"""Genera las páginas estáticas indexables de isladelemuy.cl a partir de assets/data.

Crea (todas con título, descripción, H1, canonical, Open Graph, JSON-LD y migas):
  /como-llegar/  /barcazas/  /horarios-barcaza-lemuy/  /que-hacer/  /alojamientos/
  /restaurantes/  /camping/  /iglesias-unesco/  /miradores/  /rutas-turisticas/
  /servicios/  /emergencias/  /calendario-verano/ (con su .ics)
  /eclipse-2027/ y /en/eclipse-2027/ (con sus .ics; textos en tools/eclipse_pages.py)
  /lugares/<slug>/   /sectores/<slug>/   /rutas/<slug>/
  /404.html  /sitemap.xml  /robots.txt  y redirecciones de alias (p. ej. /playas/).

Páginas delgadas: la ficha de un lugar sin descripción propia, foto ni datos de
contacto se genera (para que los enlaces funcionen) pero con noindex y fuera del
sitemap. Lo mismo para sectores con menos de 3 lugares. Ver docs/SEO.md.

El mapa sigue siendo la portada (/). Uso, desde la raíz del repo:
    python3 tools/build_pages.py
"""
import datetime
import html
import json
import shutil
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import eclipse_pages  # noqa: E402
import lemuy_data  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
SITE = "https://isladelemuy.cl"
# Fecha de Chile, no la del servidor
TODAY = (datetime.datetime.now(datetime.timezone.utc) - datetime.timedelta(hours=3)).date().isoformat()
D = lemuy_data.all_data()
e = html.escape

PLACES = D["places"]
BY_ID = {p["id"]: p for p in PLACES}
CATS = {c["id"]: c for g in D["categoryGroups"] for c in g["items"]}
SECTORS = D["sectors"]
SECTOR_BY_ID = {s["id"]: s for s in SECTORS}
PHOTOS = D["photos"]
FERRY = D["ferry"]
TOURS = D["tours"]
GENERIC_DESC = "Local registrado en Turismo Municipalidad de Puqueldón."
MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto",
         "septiembre", "octubre", "noviembre", "diciembre"]

SCHEMA_TYPE = {
    "municipalidad": "GovernmentBuilding", "salud_emergencias": "MedicalClinic",
    "educacion": "School", "bencineras": "GasStation", "negocios": "Store",
    "restaurantes": "Restaurant", "bancos_atm": "AutomatedTeller",
    "cabanas": "LodgingBusiness", "campings": "Campground",
    "iglesias": "Church", "parques_miradores": "TouristAttraction",
    "cultura": "TouristAttraction", "ferry_muelles": "Place",
    "talleres": "AutoRepair", "deporte": "SportsActivityLocation",
}
TOURISM_CATS = [c for c, v in CATS.items() if v.get("kind") == "turismo"]


# Página de contenido de cada categoría
CAT_PAGE = {"iglesias": "/iglesias-unesco/", "parques_miradores": "/miradores/", "cultura": "/que-hacer/", "restaurantes": "/restaurantes/",
            "campings": "/camping/", "cabanas": "/alojamientos/", "ferry_muelles": "/barcazas/", "salud_emergencias": "/emergencias/",
            **{c: "/servicios/" for c in ("municipalidad", "educacion", "bencineras", "bancos_atm", "negocios", "deporte")}}


def slug_of(p):
    return p.get("slug") or lemuy_data.slugify(p["name"])


def fecha(s):
    if not s:
        return ""
    parts = [int(x) for x in str(s).split("-")]
    if len(parts) >= 3:
        return f"{parts[2]} de {MESES[parts[1] - 1]} de {parts[0]}"
    if len(parts) == 2:
        return f"{MESES[parts[1] - 1]} de {parts[0]}"
    return str(parts[0])


def clp(n):
    return "Gratis" if n == 0 else "$" + f"{n:,}".replace(",", ".")


def has_desc(p):
    d = (p.get("desc") or "").strip()
    return bool(d) and d != GENERIC_DESC


def photo_of(p):
    ref = PHOTOS["byPlace"].get(p["id"])
    if not ref:
        return None
    key, cap, entorno = (ref + [False, False])[:3]
    url = PHOTOS["pool"].get(key)
    if not url:
        return None
    cr = PHOTOS["credits"].get(key) or ["", "", ""]
    return {"url": url, "cap": cap, "entorno": bool(entorno), "author": cr[0], "license": cr[1], "source": cr[2]}


def is_thin(p):
    return not (has_desc(p) or photo_of(p) or p.get("phone") or p.get("history") or p.get("hours"))


def place_url(p):
    return f"/lugares/{slug_of(p)}/"


def map_url(**q):
    from urllib.parse import urlencode
    return "/?" + urlencode(q)


# ---------------------------------------------------------------- plantilla
# Página municipal con los horarios de buses Castro – Lemuy (se actualizan ahí)
MUNI_BUSES = "https://turismo.munipuqueldon.cl/como-llegar/"
# Alojamientos del registro municipal que no traen coordenadas exactas: van en la
# lista de contactos de /alojamientos/, pero no en el mapa. Al tener la ubicación,
# muévelos a assets/data/places.js.
STAYS_NO_MAP = [
    {"name": "Altos de Hueñoco", "type": "Cabañas y camping", "sector": "Hueñoco", "phone": "+56 9 4434 4510",
     "web": "https://turismo.munipuqueldon.cl/local-comercial/altos-de-huenoco/"},
    {"name": "Rincón Mari-AnTu", "type": "Cabañas y hospedaje", "sector": "Ichuac", "phone": "+56 9 9218 2357",
     "web": "https://turismo.munipuqueldon.cl/local-comercial/rincon-mari-antu/"},
]
CSS_V = "10"
# Íconos del sitio: mismas direcciones en todas las páginas y sin ?v=, porque Google
# pide que la URL del favicon no cambie. index.html y mobile.html llevan estas líneas
# escritas a mano; tools/check_pages.py avisa si dejan de coincidir.
ICONS = """<meta name="theme-color" content="#fbf7ec">
<link rel="icon" href="/favicon.ico" sizes="16x16 32x32 48x48">
<link rel="icon" type="image/svg+xml" href="/assets/favicon.svg">
<link rel="icon" type="image/png" sizes="16x16" href="/assets/favicon-16x16.png">
<link rel="icon" type="image/png" sizes="32x32" href="/assets/favicon-32x32.png">
<link rel="icon" type="image/png" sizes="48x48" href="/assets/favicon-48x48.png">
<link rel="icon" type="image/png" sizes="96x96" href="/assets/favicon-96x96.png">
<link rel="icon" type="image/png" sizes="192x192" href="/assets/icon-192.png">
<link rel="apple-touch-icon" sizes="180x180" href="/assets/apple-touch-icon.png">
<link rel="manifest" href="/site.webmanifest">"""
NAV = [("/como-llegar/", "Cómo llegar"), ("/eclipse-2027/", "Eclipse 2027"), ("/que-hacer/", "Qué hacer"), ("/calendario-verano/", "Calendario"), ("/barcazas/", "Barcazas"), ("/alojamientos/", "Alojamiento"),
       ("/restaurantes/", "Dónde comer"), ("/rutas-turisticas/", "Rutas"), ("/emergencias/", "Emergencias")]


# Imagen para compartir de las páginas que no tienen una propia
OG_HOME = SITE + "/assets/og-isla-lemuy.jpg"
OG_HOME_ALT = "Puqueldón y su bahía desde el aire, en Isla Lemuy, Chiloé"

# Textos fijos de la plantilla. Las páginas en inglés enlazan a las secciones en español.
UI = {
    "es": {"lang": "es-CL", "og": "es_CL", "site": "Isla Lemuy", "map": "Mapa", "skip": "Saltar al contenido", "nav": "Secciones", "crumbs": "Ruta de navegación", "cta": "Abrir el mapa", "links": NAV,
           "foot": """<p><b>Isla Lemuy</b> · Comuna de Puqueldón, Archipiélago de Chiloé, Región de Los Lagos.</p>
    <p>Datos de lugares: Registro de Turismo de la Municipalidad de Puqueldón, OpenStreetMap (© colaboradores de OSM, ODbL) y recopilación de isladelemuy.cl.</p>
    <p><a href="/">Mapa interactivo</a> · <a href="/como-llegar/">Cómo llegar</a> · <a href="/horarios-barcaza-lemuy/">Horarios de la barcaza</a> · <a href="/eclipse-2027/">Eclipse 2027</a> · <a href="/iglesias-unesco/">Iglesias UNESCO</a> · <a href="/miradores/">Miradores y playas</a> · <a href="/servicios/">Servicios</a> · <a href="/sitemap.xml">Mapa del sitio</a></p>"""},
    "en": {"lang": "en", "og": "en_US", "site": "Lemuy Island", "map": "Map", "skip": "Skip to content", "nav": "Sections", "crumbs": "Breadcrumb", "cta": "Open the map",
           "links": [("/en/eclipse-2027/", "Eclipse 2027"), ("/como-llegar/", "Getting there"), ("/barcazas/", "Ferries"), ("/alojamientos/", "Where to stay"), ("/restaurantes/", "Where to eat"), ("/que-hacer/", "Things to do"), ("/emergencias/", "Emergencies")],
           "foot": """<p><b>Lemuy Island</b> · Puqueldón, Chiloé Archipelago, Los Lagos Region, Chile.</p>
    <p>Place data: tourism register of the Municipality of Puqueldón, OpenStreetMap (© OSM contributors, ODbL) and isladelemuy.cl. The rest of the site is in Spanish.</p>
    <p><a href="/">Interactive map</a> · <a href="/como-llegar/">Getting there</a> · <a href="/horarios-barcaza-lemuy/">Ferry timetable</a> · <a href="/servicios/">Services</a></p>"""},
}


def page(path, title, desc, h1, body, crumbs, ld=None, noindex=False, og_image=None, lead="", hero=None, scripts=(), head=None, css=(), lang="es", alternates=(), img_alt=""):
    """head reemplaza el H1 y la bajada por una portada propia. alternates: [(hreflang, ruta)]."""
    url, ui = SITE + path, UI[lang]
    crumbs = [("/", ui["map"])] + crumbs
    bc_ld = {"@type": "BreadcrumbList", "itemListElement": [
        {"@type": "ListItem", "position": i + 1, "name": n, "item": SITE + u} for i, (u, n) in enumerate(crumbs)]}
    graph = [{"@type": "WebPage", "@id": url + "#pagina", "url": url, "name": title, "description": desc,
              "primaryImageOfPage": {"@type": "ImageObject", "url": og_image or OG_HOME}, "inLanguage": ui["lang"], "isPartOf": {"@id": SITE + "/#website"}}, bc_ld] + (ld or [])
    ld_json = json.dumps({"@context": "https://schema.org", "@graph": graph}, ensure_ascii=False, separators=(",", ":"))
    crumbs_html = " <span aria-hidden=\"true\">›</span> ".join(
        f'<a href="{e(u)}">{e(n)}</a>' if i < len(crumbs) - 1 else f'<span aria-current="page">{e(n)}</span>'
        for i, (u, n) in enumerate(crumbs))
    nav = "".join(f'<a href="{u}"{" aria-current=\"page\"" if u == path else ""}>{e(n)}</a>' for u, n in ui["links"])
    if not head:
        head = f"<h1>{e(h1)}</h1>\n  " + (f'<p class="lead">{lead}</p>' if lead else "")
    if hero:  # portada a todo el ancho: fondo + título + contenido extra
        head = f'<div class="hx {hero.get("cls", "")}">{hero["bg"]}<div class="hx-t"><h1>{e(h1)}</h1><p class="lead">{lead}</p>{hero.get("extra", "")}</div></div>'
    js = "".join(f'<script src="{s}" defer></script>\n' for s in scripts)
    img = og_image or OG_HOME
    img_alt = img_alt or (OG_HOME_ALT if img == OG_HOME else h1)
    extra = "".join(f'<link rel="alternate" hreflang="{h}" href="{SITE}{u}">\n' for h, u in alternates)
    extra += "".join(f'<meta property="og:locale:alternate" content="{x["og"]}">\n' for k, x in UI.items() if alternates and k != lang)
    if img.startswith(SITE + "/assets/og-"):  # las imágenes para compartir miden 1200 × 630
        extra += '<meta property="og:image:width" content="1200">\n<meta property="og:image:height" content="630">\n'
    extra += f'<meta property="og:image:alt" content="{e(img_alt)}">\n'
    styles = "".join(f'\n<link rel="stylesheet" href="{x}">' for x in css)
    # Cambio de idioma, a la vista junto a las migas
    swap = next((f'<a class="lang" href="{u}" hreflang="{h}" lang="{h}">{"English version" if h == "en" else "Versión en español"}</a>' for h, u in alternates if u != path and h != "x-default"), "")
    return f"""<!DOCTYPE html>
<html lang="{ui["lang"]}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{e(title)}</title>
<meta name="description" content="{e(desc)}">
<link rel="canonical" href="{e(url)}">
{'<meta name="robots" content="noindex, follow">' if noindex else '<meta name="robots" content="index, follow, max-image-preview:large">'}
<meta property="og:type" content="website">
<meta property="og:locale" content="{ui["og"]}">
<meta property="og:site_name" content="{ui["site"]}">
<meta property="og:title" content="{e(title)}">
<meta property="og:description" content="{e(desc)}">
<meta property="og:url" content="{e(url)}">
<meta property="og:image" content="{e(img)}">
{extra}<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="{e(title)}">
<meta name="twitter:description" content="{e(desc)}">
<meta name="twitter:image" content="{e(img)}">
{ICONS}
<link rel="preload" href="/assets/fonts/sanchez-latin-400-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/assets/fonts/outfit-latin-400-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/pages.css?v={CSS_V}">{styles}
<script type="application/ld+json">{ld_json}</script>
</head>
<body>
<a class="skip" href="#contenido">{ui["skip"]}</a>
<header class="top">
  <a class="brand" href="/"><img src="/assets/favicon.svg" alt="" width="28" height="28"><span>{ui["site"]}</span></a>
  <nav class="nav" aria-label="{ui["nav"]}">{nav}</nav>
  <a class="cta" href="/">{ui["cta"]}</a>
</header>
<main id="contenido" class="wrap">
  {swap}<nav class="crumbs" aria-label="{ui["crumbs"]}">{crumbs_html}</nav>
  {head}
  {body}
</main>
<footer class="foot">
  <div class="wrap">
    {ui["foot"]}
  </div>
</footer>
{js}</body>
</html>
"""


# ------------------------------------------------------------------ piezas
def cat_name(cid):
    c = CATS.get(cid)
    return c["name"] if c else cid


# Ilustración de cada lugar sin foto: tools/export_illustrations.js
ART = json.loads((ROOT / "tools/src/ilustraciones.json").read_text(encoding="utf-8"))


def ph_neutral(p, cls="ph"):
    key = ART.get(p["id"])
    if not key:
        raise SystemExit(f"{p['id']} no tiene ilustración: ejecuta node tools/export_illustrations.js")
    return (f'<div class="{cls}"><img src="/assets/ilustraciones/lugares/{e(key)}.svg?v=1" alt="Ilustración, aún sin fotografía de {e(p["name"])}" '
            f'width="160" height="160" loading="lazy" decoding="async"></div>')


def srcset(url, sizes="(max-width: 560px) 92vw, 340px"):
    """Versión liviana para tarjetas: 640 px en las fotos propias y 500 px en las de Wikimedia."""
    import re as _re
    small = url[:-5] + "-640.webp"
    if url.startswith("/assets/fotos/") and (ROOT / small.lstrip("/")).is_file():
        opts = f"{small} 640w, {url} 960w"
    elif _re.search(r"/thumb/.*/960px-", url):
        opts = f"{url.replace('/960px-', '/500px-')} 500w, {url} 960w"
    else:
        return ""
    return f' srcset="{e(opts)}" sizes="{sizes}"'


def card(p, show_sector=True):
    meta = " · ".join(x for x in [p.get("type") or cat_name(p["cat"]), p.get("sector") if show_sector else ""] if x)
    d = p.get("desc") if has_desc(p) else ""
    ph = photo_of(p)
    media = (f'<img src="{e(ph["url"])}"{srcset(ph["url"])} alt="{e(ph["cap"] or p["name"])}" loading="lazy" decoding="async" width="320" height="200" referrerpolicy="no-referrer">'
             if ph else ph_neutral(p))
    return (f'<li class="card"><a href="{place_url(p)}">{media}<span class="card-b"><b>{e(p["name"])}</b>'
            f'<small>{e(meta)}</small>{f"<span>{e(short(d, 140))}</span>" if d else ""}</span></a></li>')


def short(t, n):
    t = (t or "").strip()
    return t if len(t) <= n else t[: n - 1].rsplit(" ", 1)[0] + "…"


def cards(ps, show_sector=True):
    if not ps:
        return '<p class="muted">Aún no hay lugares registrados en esta sección.</p>'
    return '<ul class="cards">' + "".join(card(p, show_sector) for p in ps) + "</ul>"


def item_list_ld(name, ps):
    return {"@type": "ItemList", "name": name, "numberOfItems": len(ps), "itemListElement": [
        {"@type": "ListItem", "position": i + 1, "url": SITE + place_url(p), "name": p["name"]} for i, p in enumerate(ps)]}


def place_ld(p):
    t = SCHEMA_TYPE.get(p["cat"], "Place")
    o = {"@type": t, "@id": SITE + place_url(p) + "#lugar", "name": p["name"], "url": SITE + place_url(p),
         "geo": {"@type": "GeoCoordinates", "latitude": p["lat"], "longitude": p["lon"]},
         "address": {"@type": "PostalAddress", "addressLocality": p.get("sector") or "Isla Lemuy",
                     "addressRegion": "Los Lagos", "addressCountry": "CL"},
         "containedInPlace": {"@type": "Place", "name": "Isla de Lemuy, Puqueldón"}}
    if p.get("approx"):  # punto referencial: sin coordenadas ni dirección exactas
        del o["geo"]
    elif p.get("address"):
        o["address"]["streetAddress"] = p["address"]
    if has_desc(p):
        o["description"] = p["desc"]
    if p.get("phone"):
        o["telephone"] = p["phone"]
    ph = photo_of(p)
    if ph and not ph["entorno"]:
        o["image"] = ph["url"]
    return o


def sort_places(ps):
    return sorted(ps, key=lambda p: (is_thin(p), p.get("sensitive", False), p["name"].lower()))


def by_cats(cats):
    return sort_places([p for p in PLACES if p["cat"] in cats])


def haversine(a, b):
    from math import radians, sin, cos, asin, sqrt
    la1, lo1, la2, lo2 = map(radians, [a["lat"], a["lon"], b["lat"], b["lon"]])
    h = sin((la2 - la1) / 2) ** 2 + cos(la1) * cos(la2) * sin((lo2 - lo1) / 2) ** 2
    return 6371 * 2 * asin(sqrt(h))


def tel(phone):
    """Número para enlaces tel: (los móviles guardados como 569… llevan «+»)."""
    t = "".join(ch for ch in phone if ch.isdigit() or ch == "+")
    return "+" + t if t.startswith("569") and len(t) == 11 else t


def phone_fmt(phone):
    t = tel(phone)
    return f"+56 9 {t[4:8]} {t[8:]}" if t.startswith("+569") and len(t) == 12 else phone


def km(x):
    return f"{x:.1f}".replace(".", ",") + " km"


def map_btn(href, label="Ver en el mapa"):
    return f'<a class="btn" href="{e(href)}">{e(label)}</a>'


# ------------------------------------------------------------------ barcazas
def all_departures(dir_key):
    out = {}
    for n in FERRY["naves"]:
        for r in n["rules"]:
            if r["dir"] != dir_key:
                continue
            if "at" in r:
                ts = r["at"]
            else:
                h1, m1 = map(int, r["from"].split(":"))
                h2, m2 = map(int, r["to"].split(":"))
                ts = [f"{t // 60:02d}:{t % 60:02d}" for t in range(h1 * 60 + m1, h2 * 60 + m2 + 1, r["every"])]
            for t in ts:
                out.setdefault(t, []).append(n["label"])
    return sorted(out.items())


def timetable(dir_key):
    d = FERRY["directions"][dir_key]
    deps = all_departures(dir_key)
    rows = {}
    for t, naves in deps:
        rows.setdefault(t[:2], []).append(t)
    trs = "".join(f'<tr><th scope="row">{h}:00</th><td>{" · ".join(rows[h])}</td></tr>' for h in sorted(rows))
    return (f'<section class="tt"><h3>{e(d["subtitle"])} <small>{e(d["title"])}</small></h3>'
            f'<p class="muted">{len(deps)} salidas programadas al día.</p>'
            f'<table><caption class="sr">Salidas programadas {e(d["title"])}, por hora</caption>'
            f'<thead><tr><th scope="col">Hora</th><th scope="col">Salidas</th></tr></thead><tbody>{trs}</tbody></table></section>')


def tariff_table():
    T = FERRY["tariffs"]
    rows = "".join(f'<tr><th scope="row">{e(t["label"])}{(" (" + e(t["unit"]) + ")") if t.get("unit") else ""}</th><td>{clp(t["price"])}</td></tr>'
                   for t in T["items"])
    st = "vigentes" if T["status"] == "vigente" else "referenciales"
    return (f'<table class="tar"><caption>Tarifas {st} por cruce</caption><tbody>{rows}</tbody></table>'
            f'<p class="muted">{e(T.get("note", ""))} Revisado: {fecha(T.get("verifiedAt"))}. '
            f'Fuente: <a href="{e(T["source"])}" rel="noopener">{e(FERRY["operator"]["name"])}</a>.</p>')


def ferry_notice():
    S = FERRY["schedule"]
    O = FERRY["operator"]
    return (f'<div class="note"><b>No es información en tiempo real.</b> {e(S["note"])} '
            f'Operador: {e(O["name"])}, teléfono <a href="tel:{O["phone"].replace(" ", "")}">{e(O["phone"])}</a> · '
            f'<a href="{e(O["web"])}" rel="noopener">sitio oficial</a>. Itinerario revisado: {fecha(S.get("verifiedAt"))}.</div>')


def faq(items):
    """Preguntas frecuentes: devuelve (html, ld). Las respuestas pueden traer HTML
    simple (enlaces); en el JSON-LD van como texto plano."""
    import re as _re
    html_ = "".join(f"<h3>{e(q)}</h3><p>{a}</p>" for q, a in items)
    ld = {"@type": "FAQPage", "mainEntity": [
        {"@type": "Question", "name": q,
         "acceptedAnswer": {"@type": "Answer", "text": _re.sub(r"<[^>]+>", "", a)}} for q, a in items]}
    return f'<section class="faq"><h2>Preguntas frecuentes</h2>{html_}</section>', ld


def y_list(xs):
    return xs[0] if len(xs) == 1 else ", ".join(xs[:-1]) + " y " + xs[-1]


def sectors_of(ps):
    out = []
    for p in ps:
        sec = p.get("sector")
        if sec and sec not in out:
            out.append(sec)
    return out


def plan_links(*skip):
    """«Planifica tu visita»: los mismos destinos desde las páginas de viaje, menos la propia."""
    L = [("/eclipse-2027/", "Eclipse solar del 6 de febrero de 2027", "horarios, simulador y lugares para verlo"),
         ("/horarios-barcaza-lemuy/", "Horario de la barcaza", "todas las salidas, por hora"),
         ("/como-llegar/", "Cómo llegar a Isla Lemuy", "en auto o en bus desde Castro y Chonchi"),
         ("/barcazas/", "Barcazas Huicha – Chulchuy", "el cruce, las naves y las rampas"),
         ("/alojamientos/", "Dónde alojar en Isla Lemuy", "cabañas, hospedajes y campings con teléfono"),
         ("/restaurantes/", "Dónde comer en Isla Lemuy", "fogones, cafés y restaurantes"),
         ("/que-hacer/", "Qué hacer en Isla Lemuy", "atractivos y rutas recomendadas"),
         ("/iglesias-unesco/", "Iglesias UNESCO de Lemuy", "Ichuac, Aldachildo y Detif"),
         ("/calendario-verano/", f"Calendario de actividades, {EVENTS['season'].lower()}", "fiestas costumbristas, mingas y peñas"),
         ("/", "Mapa de Isla Lemuy", "calcula la ruta por camino entre dos lugares")]
    return ('<section><h2>Planifica tu visita</h2><ul class="links">'
            + "".join(f'<li><a href="{u}">{e(t)}</a>: {e(d)}</li>' for u, t, d in L if u not in skip) + "</ul></section>")


# ------------------------------------------------------------- generación
OUT = []          # (ruta, html, indexable)


def emit(path, html_text, indexable=True):
    OUT.append((path, html_text, indexable))


def theme_pages():
    huicha = BY_ID.get(FERRY["terminals"]["huicha"]["placeId"])
    chul = BY_ID.get(FERRY["terminals"]["chulchuy"]["placeId"])
    T = FERRY["terminals"]
    gdir = f'https://www.google.com/maps/dir/?api=1&destination={T["huicha"]["lat"]},{T["huicha"]["lon"]}'

    # Cómo llegar
    tar = {t["id"]: t for t in FERRY["tariffs"]["items"]}
    auto, moto, bici = clp(tar["auto"]["price"]), clp(tar["moto"]["price"]), clp(tar["bicicleta"]["price"])
    op = e(FERRY["operator"]["name"])
    bencina, cajero = by_cats(["bencineras"])[0], by_cats(["bancos_atm"])[0]
    faq_html, faq_ld = faq([
        ("¿Dónde se toma la barcaza a Isla Lemuy?",
         "En la rampa de Huicha, en la Ruta W-853, a 4 km de Chonchi. Desembarca en la rampa de Chulchuy, ya en la isla."),
        ("¿Cómo llegar a Isla Lemuy desde Castro?",
         "En auto, por la Ruta 5 hacia el sur, el desvío a Chonchi y la Ruta W-853 hasta Huicha. Sin auto, en los buses que salen del Terminal Municipal de Castro, "
         f'pasan por Chonchi y cruzan en la barcaza. Revisa los <a href="{MUNI_BUSES}" rel="noopener">horarios de buses de la municipalidad</a>.'),
        ("¿Cuánto cuesta cruzar a Isla Lemuy?",
         f'A pie es gratis. Un auto, camioneta o furgón de hasta 5,5 m paga {auto} por cruce, una moto {moto} y una bicicleta {bici}, según las tarifas de {op}. '
         'Ver <a href="/barcazas/">todas las tarifas</a>.'),
        ("¿Se puede llegar a Isla Lemuy sin auto?",
         "Sí. Hay buses desde Castro y Chonchi que cruzan en la barcaza, y los pasajeros a pie no pagan el cruce. Puqueldón, el pueblo principal, no está junto a la rampa: "
         "si cruzas a pie, coordina antes cómo seguir."),
        ("¿Hay barcaza de noche?",
         f'{e(FERRY["service"])} De madrugada pasan una o dos horas entre salidas: revisa el <a href="/horarios-barcaza-lemuy/">horario</a> antes de salir.'),
        ("¿Hay bencina y cajero en la isla?",
         f'Sí: <a href="{place_url(bencina)}">{e(bencina["name"])}</a> y <a href="{place_url(cajero)}">{e(cajero["name"])}</a>.'),
    ])
    body = f"""
<table class="tar key"><caption>Lo esencial</caption><tbody>
<tr><th scope="row">Dónde se embarca</th><td>Rampa de Huicha, a 4 km de Chonchi</td></tr>
<tr><th scope="row">Dónde se llega</th><td>Rampa de Chulchuy, Isla Lemuy</td></tr>
<tr><th scope="row">Duración del cruce</th><td>7 a 10 minutos</td></tr>
<tr><th scope="row">Horario</th><td>Las 24 horas, más frecuente de día</td></tr>
<tr><th scope="row">A pie</th><td>Gratis</td></tr>
<tr><th scope="row">Auto o camioneta</th><td>{auto} por cruce</td></tr>
</tbody></table>
<div class="actions">{map_btn(gdir, "Ir a la rampa de Huicha (Google Maps)")}{map_btn("/horarios-barcaza-lemuy/", "Ver horario de la barcaza")}</div>
<section><h2>En auto desde Castro o Chonchi</h2>
<ol class="plain">
<li>Desde Castro, toma la Ruta 5 hacia el sur y el desvío a Chonchi y Queilen.</li>
<li>Desde Chonchi, sigue 4 km por la Ruta W-853 hasta la rampa de <b>Huicha</b>.</li>
<li>Embarca en la barcaza de {op}. {e(FERRY["crossingNote"])}</li>
<li>Desembarcas en <b>Chulchuy</b>, la entrada a la isla. Desde ahí los caminos llevan a Puqueldón, Ichuac, Aldachildo y Detif.</li>
</ol></section>
<section><h2>En bus desde Castro</h2>
<p>Los buses a Isla Lemuy salen del Terminal Municipal de Castro, pasan por Chonchi y cruzan el Canal de Yal en la barcaza, así que no necesitas auto. La Municipalidad de Puqueldón publica los horarios de ida y de regreso.</p>
<div class="actions">{map_btn(MUNI_BUSES, "Ver horarios de buses (municipalidad)")}</div></section>
<section><h2>A pie o en bicicleta</h2>
<p>Cruzar a pie es gratis y con bicicleta cuesta {bici}. Puqueldón no está junto a la rampa de Chulchuy: si cruzas a pie, coordina antes un bus o taxi. La <a href="{MUNI_BUSES}" rel="noopener">página municipal</a> también informa sobre los recorridos dentro de la isla.</p></section>
{ferry_notice()}
<section><h2>Rampas de embarque</h2>{cards([x for x in [huicha, chul] if x])}</section>
{plan_links("/como-llegar/")}""" + faq_html
    emit("/como-llegar/", page("/como-llegar/", "Cómo llegar a Isla Lemuy desde Castro y Chonchi: auto y bus",
         f"La barcaza a Isla Lemuy sale de Huicha, a 4 km de Chonchi, las 24 horas. Cruza en 10 minutos: gratis a pie y {auto} por auto. Ruta en auto y en bus.",
         "Cómo llegar a Isla Lemuy", body, [("/como-llegar/", "Cómo llegar")], ld=[faq_ld],
         lead="Se llega en barcaza desde Huicha, a 4 km de Chonchi. Funciona las 24 horas y cruza en unos 10 minutos."))

    # Barcazas
    boats = "".join(f'<li><b>{e(b["name"])}</b><br><small>{e(b["capacity"])}</small></li>' for b in FERRY["boats"])
    naves = "".join(f'<li><b>{e(n["label"])}</b>: {e(n["hours"])}</li>' for n in FERRY["naves"])
    body = f"""
{ferry_notice()}
<section><h2>Recorrido marítimo por el Canal de Yal</h2><p>La barcaza une la rampa de Huicha, a 4 km de Chonchi en la Isla Grande de Chiloé, con la rampa de Chulchuy, la entrada a Isla Lemuy. {e(FERRY["crossingNote"])} {e(FERRY["service"])}</p>
<p>Sentidos del servicio: <b>{e(FERRY["directions"]["lemuy"]["title"])}</b> ({e(FERRY["directions"]["lemuy"]["subtitle"].lower())}) y <b>{e(FERRY["directions"]["chiloe"]["title"])}</b> ({e(FERRY["directions"]["chiloe"]["subtitle"].lower())}).</p>
<div class="actions">{map_btn("/horarios-barcaza-lemuy/", "Ver horario completo")}{map_btn(map_url(ver="barcazas"), "Próximas salidas en el mapa")}</div></section>
<section><h2>Tarifas</h2>{tariff_table()}</section>
<section><h2>Naves y turnos</h2><ul class="plain">{naves}</ul><ul class="plain">{boats}</ul></section>
<section><h2>Rampas</h2>{cards([x for x in [huicha, chul] if x])}</section>
{plan_links("/barcazas/")}"""
    emit("/barcazas/", page("/barcazas/", "Barcazas a Isla Lemuy: tarifas, naves y rampas | isladelemuy.cl",
         "Barcazas del Canal de Yal entre Huicha (Chiloé) y Chulchuy (Isla Lemuy): tarifas referenciales, naves, turnos, rampas y contacto del operador.",
         "Barcazas Huicha – Chulchuy", body, [("/barcazas/", "Barcazas")],
         ld=[{"@type": "BoatTrip", "name": "Barcaza Huicha – Chulchuy (Canal de Yal)",
              "departureBoatTerminal": {"@type": "BoatTerminal", "name": "Rampa Huicha"},
              "arrivalBoatTerminal": {"@type": "BoatTerminal", "name": "Rampa Chulchuy"},
              "provider": {"@type": "Organization", "name": FERRY["operator"]["name"], "url": FERRY["operator"]["web"], "telephone": FERRY["operator"]["phone"]}}],
         lead="Transportes Puelche opera el cruce del Canal de Yal entre Chiloé e Isla Lemuy."))

    # Horarios
    body = f"""
{ferry_notice()}
<div class="actions">{map_btn(map_url(ver="barcazas"), "Ver próximas salidas y cuenta regresiva")}</div>
<h2>Salidas programadas, hora por hora</h2>
<div class="tts">{timetable("lemuy")}{timetable("chiloe")}</div>
<section><h2>Antes de viajar</h2><ul class="plain">
<li>Hora de referencia: Chile continental ({e(FERRY["timezone"])}).</li>
<li>{e(FERRY["crossingNote"])}</li>
<li>El horario puede cambiar por clima, mantención o demanda. Confírmalo con el operador.</li>
<li><a href="/barcazas/">Tarifas y naves</a> · <a href="/como-llegar/">Cómo llegar a Huicha</a></li></ul></section>"""
    body += f"""
<section><h2>Tarifas de la barcaza</h2>{tariff_table()}</section>
<section><h2>¿Viajas al eclipse del 6 de febrero?</h2><p>El <a href="{ECL_PATH}">eclipse solar anular 2027</a> empieza a las {HORAS["c1"]} y el anillo se verá desde toda la isla de {HORAS["c2"]} a {HORAS["c3"]}. No hay un horario especial de barcazas anunciado para ese día: cruza temprano y confirma con el operador.</p></section>
{plan_links("/horarios-barcaza-lemuy/")}"""
    n_lem, n_chi = len(all_departures("lemuy")), len(all_departures("chiloe"))
    st = "vigentes" if FERRY["tariffs"]["status"] == "vigente" else "referenciales"
    O = FERRY["operator"]
    faq_html, faq_ld = faq([
        ("¿Cuánto dura el cruce en barcaza a Isla Lemuy?", e(FERRY["crossingNote"])),
        ("¿La barcaza a Lemuy funciona de noche?",
         f'{e(FERRY["service"])} El itinerario programado tiene {n_lem} salidas diarias de Huicha a Chulchuy y {n_chi} de Chulchuy a Huicha.'),
        ("¿Dónde se toma la barcaza a Isla Lemuy?",
         'En la rampa de Huicha, en la Ruta W-853, a 4 km de Chonchi (Isla Grande de Chiloé). La barcaza llega a la rampa de Chulchuy, en Isla Lemuy. '
         'Ver <a href="/como-llegar/">cómo llegar</a>.'),
        ("¿Cuánto cuesta cruzar a Isla Lemuy?",
         f'Según las tarifas {st} de {e(O["name"])}, los pasajeros a pie no pagan y un auto, camioneta o furgón de hasta 5,5 m paga '
         f'{clp(tar["auto"]["price"])} por cruce. Revisa todas las tarifas en <a href="/barcazas/">barcazas</a>.'),
        ("¿Este horario es en tiempo real?",
         f'No. Es el horario programado y puede cambiar por clima, mantención o demanda. Confírmalo con {e(O["name"])} al {e(O["phone"])}.'),
    ])
    body += faq_html
    emit("/horarios-barcaza-lemuy/", page("/horarios-barcaza-lemuy/", "Horario barcaza Huicha – Chulchuy (Isla Lemuy) | isladelemuy.cl",
         "Horario programado de la barcaza a Isla Lemuy: todas las salidas de Huicha a Chulchuy y de Chulchuy a Huicha, por hora. Servicio las 24 horas.",
         "Horario de la barcaza a Isla Lemuy", body, [("/barcazas/", "Barcazas"), ("/horarios-barcaza-lemuy/", "Horarios")],
         ld=[faq_ld], lead=e(FERRY["schedule"]["label"]) + ". Salidas en ambos sentidos."))

    # Qué hacer
    groups = [("iglesias", "/iglesias-unesco/", "Iglesias de Chiloé"), ("parques_miradores", "/miradores/", "Miradores, parques y playas"),
              ("cultura", None, "Cultura y mitología"), ("restaurantes", "/restaurantes/", "Dónde comer"),
              ("campings", "/camping/", "Camping"), ("cabanas", "/alojamientos/", "Alojamiento")]
    secs = []
    for cid, link, title in groups:
        ps = by_cats([cid])
        if not ps:
            continue
        more = f' <a class="more" href="{link}">Ver todo</a>' if link else ""
        secs.append(f'<section><h2>{e(title)}{more}</h2>{cards(ps[:6] if link else ps)}</section>')
    feat = [t for t in TOURS if t.get("featured")]
    tours_html = '<ul class="cards">' + "".join(tour_card(t) for t in feat) + "</ul>"
    body = f'<section><h2>Rutas recomendadas <a class="more" href="/rutas-turisticas/">Ver las {len(TOURS)}</a></h2>{tours_html}</section>' + "".join(secs)
    tour_ps = [p for p in PLACES if p["cat"] in TOURISM_CATS]
    n_mir, n_rest = len(by_cats(["parques_miradores"])), len(by_cats(["restaurantes"]))
    by_slug = {t["slug"]: t for t in TOURS}
    dur = [by_slug[x] for x in ("lemuy-en-medio-dia", "lemuy-en-un-dia", "lemuy-en-dos-dias") if x in by_slug]
    intro = ('<section><p>Isla Lemuy, en la comuna de Puqueldón (Chiloé), combina patrimonio, paisaje y gastronomía a pocos minutos de Chonchi. '
             'Lo más conocido son sus tres <a href="/iglesias-unesco/">iglesias Patrimonio de la Humanidad</a> (Ichuac, Aldachildo y Detif); '
             f'además hay {n_mir} <a href="/miradores/">miradores, parques y playas</a>, lugares ligados a la mitología chilota y '
             f'{n_rest} <a href="/restaurantes/">fogones, cafés y restaurantes</a>.</p></section>')
    faq_html, faq_ld = faq([
        ("¿Qué ver en Isla Lemuy?",
         'Las iglesias de Ichuac, Aldachildo y Detif, declaradas Patrimonio de la Humanidad por la UNESCO, y los miradores y playas de la isla. '
         'La <a href="/rutas/tres-iglesias-unesco/">ruta de las tres iglesias</a> las une en medio día.'),
        ("¿Cuánto tiempo se necesita para recorrer Isla Lemuy?",
         "Hay rutas recomendadas para " + y_list([f'{e(t["duration"].lower())} (<a href="/rutas/{t["slug"]}/">{e(t["name"])}</a>)' for t in dur]) + "."),
        ("¿Se puede visitar Isla Lemuy en el día?",
         'Sí. La rampa de Huicha está a 4 km de Chonchi, el cruce dura pocos minutos y hay rutas de medio día. '
         'Revisa el <a href="/horarios-barcaza-lemuy/">horario de la barcaza</a> antes de ir.'),
        ("¿Dónde comer en Isla Lemuy?",
         f'El mapa registra {n_rest} fogones, cafés y restaurantes. Revisa la lista en <a href="/restaurantes/">dónde comer</a> y confirma horarios con cada local.'),
    ])
    cal = (f'<section><h2>Fiestas y actividades: {e(EVENTS["season"].lower())}</h2><p>{len(EVENTS["items"])} fiestas costumbristas, mingas, peñas y festivales, '
           f'y el <a href="{ECL_PATH}">eclipse anillo de fuego del 6 de febrero</a>.</p>'
           f'<div class="actions">{map_btn(CAL_PATH, "Ver el calendario")}</div></section>')
    body = intro + cal + body + faq_html
    emit("/que-hacer/", page("/que-hacer/", "Qué hacer en Isla Lemuy, Chiloé: iglesias, playas y rutas",
         f"{len(tour_ps)} lugares para visitar en Isla Lemuy: tres iglesias Patrimonio de la Humanidad, miradores, playas, fogones y rutas de medio día a dos días, con mapa.",
         "Qué hacer en Isla Lemuy", body, [("/que-hacer/", "Qué hacer")], ld=[item_list_ld("Lugares turísticos de Isla Lemuy", sort_places(tour_ps)), faq_ld],
         lead=f"{len(tour_ps)} lugares turísticos en el mapa, ordenados por tipo."))

    # Alojamientos / camping / restaurantes / miradores / iglesias
    # Un parque o camping con cabañas también cuenta como alojamiento (campo services)
    cab = sort_places([p for p in PLACES if p["cat"] == "cabanas" or "Cabañas" in p.get("services", [])])
    camp = sort_places([p for p in PLACES if p["cat"] == "campings" or "Camping" in p.get("services", [])])
    stays = cab + [p for p in camp if p not in cab]
    rows = [{"name": p["name"], "url": place_url(p), "type": p.get("type", ""), "sector": p.get("sector", ""), "phone": p["phone"]}
            for p in stays if p.get("phone")] + [{**x, "url": x["web"]} for x in STAYS_NO_MAP]
    rows.sort(key=lambda r: lemuy_data.slugify(r["name"]))
    tel_rows = "".join(f'<tr><th scope="row"><a href="{e(r["url"])}">{e(r["name"])}</a><small>{e(r["type"])} · {e(r["sector"])}</small></th>'
                       f'<td><a href="tel:{tel(r["phone"])}">{e(phone_fmt(r["phone"]))}</a></td></tr>' for r in rows)
    camp_secs = sectors_of(camp)
    faq_html, faq_ld = faq([
        ("¿Hay hoteles en Isla Lemuy?",
         "El registro municipal de turismo no incluye hoteles. Se aloja en cabañas, hospedajes, alojamientos rurales tipo B&amp;B y campings."),
        ("¿Dónde acampar en Isla Lemuy?",
         f'Hay {len(camp)} campings en este mapa, en {y_list([e(x) for x in camp_secs])}. '
         'Ver <a href="/camping/">camping en Isla Lemuy</a>.'),
        ("¿En qué sector conviene alojar?",
         "En Puqueldón quedas cerca de la plaza, el cajero, el centro de salud y la costanera. Hueñoco, Pindal y Lincay son sectores rurales, y Detif queda en el extremo sur, "
         "cerca de playas, miradores y su iglesia Patrimonio de la Humanidad."),
        ("¿Cuánto cuesta alojar en Isla Lemuy?",
         "No publicamos precios porque cambian según la temporada. Consulta valores y disponibilidad directamente con cada alojamiento."),
        ("¿Hay que reservar en verano?",
         f'Conviene llamar antes de viajar, porque la oferta es pequeña. Desde mediados de enero y durante febrero hay <a href="{CAL_PATH}">fiestas costumbristas</a> todas las semanas, '
         f'y el 6 de febrero de 2027 se verá el <a href="{ECL_PATH}">eclipse anular</a> desde la isla.'),
        ("¿Cómo llego a mi alojamiento?",
         'Cruzando en <a href="/horarios-barcaza-lemuy/">barcaza de Huicha a Chulchuy</a>. Revisa <a href="/como-llegar/">cómo llegar a Isla Lemuy</a> en auto o en bus.'),
    ])
    body = (f'<section><h2>Teléfonos para reservar</h2>'
            f'<table class="tar stay"><caption class="sr">Alojamientos de Isla Lemuy con teléfono</caption><tbody>{tel_rows}</tbody></table>'
            '<p class="muted">Contactos del registro de turismo de la <a href="https://turismo.munipuqueldon.cl/donde-dormir/" rel="noopener">Municipalidad de Puqueldón</a>. '
            'Consulta precios y disponibilidad directamente con cada alojamiento.</p></section>'
            f'<div class="actions">{map_btn(map_url(ver="dormir"), "Ver alojamientos en el mapa")}{map_btn("/como-llegar/", "Cómo llegar a la isla")}</div>'
            f'<section><h2>Cabañas y hospedajes en Isla Lemuy</h2>{cards(cab)}</section>'
            f'<section><h2>Camping en Isla Lemuy <a class="more" href="/camping/">Ver detalle</a></h2>{cards(camp)}</section>')
    body += faq_html
    n_stays = len(stays) + len(STAYS_NO_MAP)
    emit("/alojamientos/", page("/alojamientos/", "Alojamiento en Isla Lemuy, Chiloé: cabañas, hospedajes y camping",
         f"{n_stays} lugares donde alojar en Isla Lemuy, Chiloé: cabañas, hospedajes y campings en Puqueldón, Pindal, Lincay y Detif, con teléfono para reservar.",
         "Alojamiento en Isla Lemuy", body, [("/alojamientos/", "Alojamiento")], ld=[item_list_ld("Alojamiento en Isla Lemuy", stays), faq_ld],
         lead="Cabañas, hospedajes y campings de la isla, con su teléfono y su sector. Llama directo, sin intermediarios."))
    emit("/camping/", page("/camping/", "Camping en Isla Lemuy, Chiloé | isladelemuy.cl",
         f"Campings y agroturismo en Isla Lemuy: {len(camp)} lugares para acampar con ubicación, sector y contacto cuando está disponible.",
         "Camping en Isla Lemuy", cards(camp) + f'<div class="actions">{map_btn(map_url(ver="camping"), "Ver campings en el mapa")}</div>'
         '<p class="muted">Consulta servicios y temporada con cada camping antes de llegar.</p>',
         [("/alojamientos/", "Alojamiento"), ("/camping/", "Camping")], ld=[item_list_ld("Camping en Isla Lemuy", camp)]))
    rest = by_cats(["restaurantes"])
    con_tel = [p for p in rest if p.get("phone")]
    rest_intro = (f'<p class="lead">{len(rest)} lugares para comer en {y_list([e(x) for x in sectors_of(rest)])}. {len(con_tel)} tienen teléfono en su ficha: llama antes de ir para confirmar que abren.</p>')
    emit("/restaurantes/", page("/restaurantes/", "Dónde comer en Isla Lemuy: fogones, cafés y restaurantes",
         f"Dónde comer en Isla Lemuy, Chiloé: {len(rest)} restaurantes, fogones y cafés registrados, con sector, ubicación y teléfono.",
         "Dónde comer en Isla Lemuy", rest_intro + cards(rest) + f'<div class="actions">{map_btn(map_url(ver="comer"), "Ver en el mapa")}{map_btn("/rutas/ruta-gastronomica/", "Ruta gastronómica")}</div>'
         '<p class="muted">Horarios y precios: confírmalos directamente con cada local.</p>' + plan_links("/restaurantes/", "/barcazas/"),
         [("/restaurantes/", "Dónde comer")], ld=[item_list_ld("Restaurantes en Isla Lemuy", rest)]))
    mir = by_cats(["parques_miradores"])
    playas = [p for p in mir if "playa" in ((p.get("type") or "") + p["name"]).lower()]
    otros = [p for p in mir if p not in playas]
    body = (f'<section id="playas"><h2>Playas</h2>{cards(playas)}</section>' if playas else "") + \
           f'<section><h2>Miradores, puntas y parques</h2>{cards(otros)}</section>' + \
           f'<div class="actions">{map_btn(map_url(ruta="miradores-playas"), "Ruta de miradores y playas")}</div>'
    emit("/miradores/", page("/miradores/", "Miradores y playas de Isla Lemuy | isladelemuy.cl",
         f"Miradores, puntas, parques y playas de Isla Lemuy, Chiloé: {len(mir)} lugares con ubicación en el mapa y una ruta recomendada.",
         "Miradores y playas de Isla Lemuy", body, [("/que-hacer/", "Qué hacer"), ("/miradores/", "Miradores y playas")],
         ld=[item_list_ld("Miradores y playas de Isla Lemuy", mir)]))
    igl = by_cats(["iglesias"])
    unesco = [p for p in igl if "UNESCO" in p["name"]]
    otras = [p for p in igl if p not in unesco]
    body = (f'<section><h2>Patrimonio de la Humanidad</h2><p>Isla Lemuy tiene tres de las iglesias de madera de Chiloé declaradas Patrimonio de la Humanidad por la UNESCO: Ichuac, Aldachildo y Detif. '
            'Son parte de las dieciséis iglesias del archipiélago inscritas en la lista en el año 2000. La UNESCO destaca en ellas la unión de tradiciones europeas e indígenas y una carpintería en madera '
            f'ligada a la construcción de embarcaciones (<a href="https://whc.unesco.org/en/list/971/" rel="noopener">ficha de la UNESCO</a>, en inglés).</p>{cards(unesco)}'
            f'<div class="actions">{map_btn(map_url(ruta="tres-iglesias"), "Ruta de las tres iglesias")}</div></section>'
            f'<section><h2>Otras iglesias y capillas</h2>{cards(otras)}</section>'
            '<p class="muted">Las iglesias suelen abrir para fiestas patronales o visitas coordinadas: consulta en la Municipalidad.</p>' + plan_links("/iglesias-unesco/", "/barcazas/"))
    emit("/iglesias-unesco/", page("/iglesias-unesco/", "Iglesias UNESCO de Isla Lemuy: Ichuac, Aldachildo y Detif",
         "Las tres iglesias Patrimonio de la Humanidad de Isla Lemuy (Ichuac, Aldachildo y Detif) y las demás capillas de la isla, con ubicación y ruta.",
         "Iglesias Patrimonio UNESCO de Isla Lemuy", body, [("/que-hacer/", "Qué hacer"), ("/iglesias-unesco/", "Iglesias UNESCO")],
         ld=[item_list_ld("Iglesias de Isla Lemuy", igl)]))

    # Rutas turísticas
    body = '<ul class="cards">' + "".join(tour_card(t) for t in TOURS) + "</ul>"
    emit("/rutas-turisticas/", page("/rutas-turisticas/", "Rutas turísticas por Isla Lemuy | isladelemuy.cl",
         f"{len(TOURS)} rutas recomendadas por Isla Lemuy: iglesias UNESCO, miradores, gastronomía, naturaleza, mitología y recorridos de medio día a dos días.",
         "Rutas turísticas por Isla Lemuy", body, [("/rutas-turisticas/", "Rutas turísticas")],
         ld=[{"@type": "ItemList", "name": "Rutas turísticas de Isla Lemuy", "itemListElement": [
             {"@type": "ListItem", "position": i + 1, "url": f"{SITE}/rutas/{t['slug']}/", "name": t["name"]} for i, t in enumerate(TOURS)]}],
         lead="Cada ruta se dibuja en el mapa por camino, con distancia y tiempo estimados."))

    # Servicios
    serv_groups = [("municipalidad", "Municipalidad y oficinas públicas"), ("salud_emergencias", "Salud"), ("educacion", "Educación"),
                   ("bencineras", "Combustible"), ("bancos_atm", "Cajero automático"), ("negocios", "Almacenes y comercio"),
                   ("deporte", "Deporte"), ("ferry_muelles", "Muelles y rampas")]
    body = "".join(f'<section><h2>{e(t)}</h2>{cards(by_cats([c]))}</section>' for c, t in serv_groups if by_cats([c]))
    sv = by_cats([c for c, _ in serv_groups])
    emit("/servicios/", page("/servicios/", "Servicios en Isla Lemuy: salud, combustible, cajero y más",
         "Servicios en Isla Lemuy: Municipalidad de Puqueldón, postas y centros de salud, combustible, cajero automático, almacenes, barcazas y muelles.",
         "Servicios en Isla Lemuy", body, [("/servicios/", "Servicios")], ld=[item_list_ld("Servicios de Isla Lemuy", sv)]))

    # Emergencias
    nums = [("131", "SAMU (ambulancia)"), ("132", "Bomberos"), ("133", "Carabineros"), ("137", "Armada: emergencias marítimas")]
    salud = by_cats(["salud_emergencias"])
    body = ('<ul class="sos">' + "".join(f'<li><a href="tel:{n}"><b>{n}</b><span>{e(t)}</span></a></li>' for n, t in nums) + "</ul>"
            f'<section><h2>Salud en la isla</h2>{cards(salud)}</section>'
            f'<p class="muted">Ante una emergencia llama primero al número correspondiente. Municipalidad de Puqueldón: <a href="tel:+56652677200">(65) 267 7200</a>.</p>')
    emit("/emergencias/", page("/emergencias/", "Emergencias en Isla Lemuy: teléfonos y centros de salud",
         "Teléfonos de emergencia (SAMU 131, Bomberos 132, Carabineros 133, Armada 137) y centros de salud de Isla Lemuy, con ubicación.",
         "Emergencias en Isla Lemuy", body, [("/emergencias/", "Emergencias")], ld=[item_list_ld("Salud en Isla Lemuy", salud)]))


# ------------------------------------------------- calendario y eclipse
EVENTS = D["events"]
ASTRO = D["eclipseAstro"]  # generado por tools/calc_eclipse.py
HORAS = ASTRO["labels"]
DIAS = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"]
CAL_PATH, ECL_PATH = "/calendario-verano/", "/eclipse-2027/"
ICS_PATH = f"{CAL_PATH}isla-lemuy-{EVENTS['slug']}.ics"
MUNI_TEL = '<a href="tel:+56652677200">(65) 267 7200</a>'


def ev_dates(x):
    """(inicio, fin) como date; fin es igual a inicio en actividades de un día."""
    a = datetime.date.fromisoformat(x["start"])
    return a, datetime.date.fromisoformat(x.get("end") or x["start"])


def ev_when(x):
    a, b = ev_dates(x)
    if a == b:
        return f"{DIAS[a.weekday()]} {a.day} de {MESES[a.month - 1]}"
    return f"{DIAS[a.weekday()]} {a.day} y {DIAS[b.weekday()].lower()} {b.day} de {MESES[b.month - 1]}"


EV_TYPES = {"gastronomia": "Gastronomía", "tradicion": "Tradición", "musica": "Música y festivales", "deporte": "Deporte"}


def commons_thumb(url, w):
    """Miniatura de Wikimedia. Los originales sin miniatura solo se piden a 330 px."""
    import re as _re
    if "/thumb/" in url:
        return _re.sub(r"/\d+px-", f"/{w}px-", url)
    m = _re.match(r"^https://upload\.wikimedia\.org/wikipedia/commons/(\w/\w\w)/([^/]+)$", url)
    return f"https://thumb.wikimedia.org/wikipedia/commons/thumb/{m[1]}/{m[2]}/330px-{m[2]}" if m else url


def ev_media(x):
    """Foto propia (img), foto del lugar (photo) o ilustración (art), en ese orden."""
    if x.get("img"):
        cr = " · ".join(x[k] for k in ("caption", "imgCredit") if x.get(k))
        return (f'<img src="{e(x["img"])}" alt="{e(x.get("caption") or x["name"])}" loading="lazy" decoding="async" width="640" height="400">'
                + (f'<small class="cr">{e(cr)}</small>' if cr else ""))
    if x.get("photo"):
        author, lic, src = PHOTOS["credits"][x["photo"]]
        return (f'<img src="{e(commons_thumb(PHOTOS["pool"][x["photo"]], 500))}" alt="{e(x["caption"])}" loading="lazy" decoding="async" width="640" height="400" '
                f'referrerpolicy="no-referrer" onerror="this.remove()"><a class="cr" href="{e(src)}" rel="noopener">{e(x["caption"])} · {e(author)} · {e(lic)}</a>')
    return f'<img src="/assets/ilustraciones/actividades/{e(x["art"])}.svg" alt="" loading="lazy" decoding="async" width="640" height="400">'


def ev_li(x):
    a, b = ev_dates(x)
    place = e(x["place"]) if x.get("place") else "Lugar por confirmar con la organización"
    if x.get("placeId"):
        place = f'<a href="{place_url(BY_ID[x["placeId"]])}">{place}</a>'
    elif x.get("sector"):
        place = f'<a href="/sectores/{SECTOR_BY_ID[x["sector"]]["slug"]}/">{place}</a>'
    days = f"{a.day}" if a == b else f"{a.day}–{b.day}"
    dow = DIAS[a.weekday()] if a == b else f"{DIAS[a.weekday()][:3]} y {DIAS[b.weekday()][:3].lower()}"
    return (f'<li id="{e(x["id"])}" class="evc t-{x["type"]}" data-type="{x["type"]}" data-start="{a.isoformat()}" data-end="{b.isoformat()}">'
            f'<div class="evc-m">{ev_media(x)}<div class="d">{dow}<b>{days}</b>{MESES[a.month - 1]}</div></div>'
            f'<div class="evc-b"><span class="ty">{EV_TYPES[x["type"]]}</span><h3>{e(x["name"])}</h3><p>{place}</p><p class="muted">Organiza: {e(x["organizer"])}</p></div></li>')


def ev_ld(x):
    # La hora «desde las 12» del afiche es general, así que se publica solo la fecha.
    a, b = ev_dates(x)
    loc = {"@type": "Place", "name": x["place"],
           "address": {"@type": "PostalAddress", "addressLocality": "Puqueldón", "addressRegion": "Los Lagos", "addressCountry": "CL"}}
    if x.get("placeId"):
        p = BY_ID[x["placeId"]]
        if not p.get("approx"):  # punto referencial: no se publica como ubicación exacta
            loc["geo"] = {"@type": "GeoCoordinates", "latitude": p["lat"], "longitude": p["lon"]}
    return {"@type": "Event", "@id": f"{SITE}{CAL_PATH}#{x['id']}", "name": x["name"], "url": f"{SITE}{CAL_PATH}#{x['id']}",
            "startDate": a.isoformat(), "endDate": b.isoformat(), "location": loc,
            "eventStatus": "https://schema.org/EventScheduled", "eventAttendanceMode": "https://schema.org/OfflineEventAttendanceMode",
            "image": SITE + (x.get("img") or "/assets/og-calendario.jpg"),
            "description": f"{x['name']}, {ev_when(x).lower()} de {a.year} en Isla Lemuy, Chiloé. Organiza: {x['organizer']}.",
            "organizer": {"@type": "Organization", "name": x["organizer"]}}


def ics_fold(line):
    """RFC 5545: máximo 75 octetos por línea, sin cortar un carácter UTF-8."""
    out, cur = [], ""
    for ch in line:
        if len((cur + ch).encode()) > 73:
            out.append(cur)
            cur = " "
        cur += ch
    return "\r\n".join(out + [cur])


def ics():
    def esc(t):
        return t.replace("\\", "\\\\").replace(";", "\\;").replace(",", "\\,")
    stamp = EVENTS["verifiedAt"].replace("-", "") + "T000000Z"
    L = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//isladelemuy.cl//Calendario//ES", "CALSCALE:GREGORIAN",
         f"X-WR-CALNAME:Isla Lemuy · {EVENTS['season']}"]
    for x in EVENTS["items"]:
        a, b = ev_dates(x)
        L += ["BEGIN:VEVENT", f"UID:{x['id']}-{a.year}@isladelemuy.cl", f"DTSTAMP:{stamp}",
              f"DTSTART;VALUE=DATE:{a:%Y%m%d}", f"DTEND;VALUE=DATE:{b + datetime.timedelta(days=1):%Y%m%d}",
              "SUMMARY:" + esc(x["name"]), "LOCATION:" + esc((x["place"] + ", " if x.get("place") else "") + "Isla Lemuy, Puqueldón, Chile"),
              "DESCRIPTION:" + esc(f"Organiza: {x['organizer']}. Confirma lugar y hora antes de viajar."),
              f"URL:{SITE}{CAL_PATH}#{x['id']}", "END:VEVENT"]
    z = {k: ASTRO[k].replace("-", "").replace(":", "") for k in ("c1", "c4")}
    L += ["BEGIN:VEVENT", "UID:eclipse-20270206@isladelemuy.cl", f"DTSTAMP:{stamp}", f"DTSTART:{z['c1']}",
          f"DTEND:{z['c4']}", "SUMMARY:Eclipse solar anular en Isla Lemuy", "LOCATION:Isla Lemuy\\, Puqueldón\\, Chile",
          "DESCRIPTION:" + esc(f"Anillo de fuego de {HORAS['c2']} a {HORAS['c3']}. Nunca mires al Sol sin lentes certificados ISO 12312-2."),
          f"URL:{SITE}{ECL_PATH}", "END:VEVENT", "END:VCALENDAR"]
    return "\r\n".join(ics_fold(x) for x in L) + "\r\n"


def event_pages():
    items = EVENTS["items"]
    year = items[-1]["start"][:4]
    months = {}
    for x in items:
        months.setdefault(ev_dates(x)[0].month, []).append(x)
    secs = "".join(f'<section class="mes"><h2>{MESES[m - 1].capitalize()} {year}</h2><ul class="cal">{"".join(ev_li(x) for x in xs)}</ul></section>'
                   for m, xs in months.items())
    minga = next(x for x in items if x["id"] == "minga-tiradura-de-casa-liucura")
    papa = next(x for x in items if x["id"] == "en-isla-lemuy-esta-la-papa")
    maja = next(x for x in items if x["id"] == "maja-de-aldachildo")
    first, last = ev_dates(items[0])[0], ev_dates(items[-1])[1]
    span = f"{first.day} de {MESES[first.month - 1]} al {last.day} de {MESES[last.month - 1]} de {last.year}"
    faq_html, faq_ld = faq([
        (f"¿Cuándo son las fiestas costumbristas en Isla Lemuy el {EVENTS['season'].lower()}?",
         f"Van del {span}, casi siempre en fin de semana. Son {len(items)} actividades repartidas por los sectores de la isla."),
        ("¿Cuándo es la minga de tiradura de casa en Lemuy?",
         f'El {ev_when(minga).lower()} de {year}, en Liucura, el mismo día del <a href="{ECL_PATH}">eclipse anular</a>. Organiza la {e(minga["organizer"])}.'),
        ("¿Cuándo es la fiesta En Isla Lemuy está la Papa?",
         f'El {ev_when(papa).lower()} de {year}, en el Parque Hueñoco. Es la actividad que cierra el calendario.'),
        ("¿Cuándo es la Maja de Aldachildo?",
         f'El {ev_when(maja).lower()} de {year}, en el {e(maja["place"])}.'),
        ("¿A qué hora empiezan las actividades?",
         f"El calendario municipal indica «{EVENTS['timeNote'].lower()}» para todas las actividades. Confirma la hora de cada una con su organización."),
        ("¿Cómo llego a Isla Lemuy?",
         'En barcaza desde la rampa de Huicha, a 4 km de Chonchi. Revisa el <a href="/horarios-barcaza-lemuy/">horario programado</a> y <a href="/como-llegar/">cómo llegar</a>.'),
    ])
    # Fotos propias (ruta local) o claves de photos.js.
    slides = ["/assets/fotos/puqueldon-bahia-1600.webp", "/assets/fotos/aldachildo-iglesia-1600.webp", "/assets/fotos/detif-playa-1600.webp", "curanto_lemuy1", "/assets/fotos/puqueldon-costa-1600.webp"]
    bg = "".join(f'<img {"src" if i == 0 else "data-src"}="{e(PHOTOS["pool"].get(k, k))}" alt="" width="960" height="600" referrerpolicy="no-referrer" onerror="this.remove()"'
                 f'{" class=on fetchpriority=high" if i == 0 else ""}>' for i, k in enumerate(slides))
    cr = " · ".join(dict.fromkeys(f'<a href="{e(PHOTOS["credits"][k][2])}" rel="noopener">{e(PHOTOS["credits"][k][0])}</a> ({e(PHOTOS["credits"][k][1])})' for k in slides if k in PHOTOS["credits"]))
    hero = {"bg": bg, "extra": '<p class="cd" id="cd" hidden></p>'}
    types = [t for t in EV_TYPES if any(x["type"] == t for x in items)]
    chips = ('<div class="fil" role="group" aria-label="Filtrar actividades" hidden><button type="button" data-f="" aria-pressed="true">Todas</button>'
             + "".join(f'<button type="button" class="t-{t}" data-f="{t}" aria-pressed="false">{EV_TYPES[t]}</button>' for t in types) + "</div>")
    body = f"""
<a class="ecl" href="{ECL_PATH}"><i aria-hidden="true"></i><span><b>6 de febrero: eclipse anillo de fuego</b><span>Se verá desde toda la isla, con el anillo de {HORAS["c2"]} a {HORAS["c3"]}. Horarios y cómo mirarlo sin riesgo.</span></span></a>
<div class="actions">{map_btn(ICS_PATH, "Agregar todo a mi calendario")}{map_btn("/horarios-barcaza-lemuy/", "Horario de la barcaza")}{map_btn("/alojamientos/", "Dónde alojar")}</div>
{chips}
{secs}
<p class="muted">Horario general informado: {e(EVENTS["timeNote"].lower())}. Fuente: {e(EVENTS["source"])}. Revisado: {fecha(EVENTS["verifiedAt"])}. Las fechas pueden cambiar: confirma con la organización o con la Municipalidad de Puqueldón, {MUNI_TEL}.</p>
<p class="muted">Las fotos muestran los lugares y la gastronomía de la zona, no las fiestas. Fotos de portada: isladelemuy.cl y {cr}.</p>
<section><h2>Planifica el día</h2><ul class="plain">
<li><a href="/como-llegar/">Cómo llegar a Isla Lemuy</a> y <a href="/barcazas/">tarifas de la barcaza</a></li>
<li><a href="/restaurantes/">Dónde comer</a> y <a href="/camping/">dónde acampar</a></li>
<li><a href="/rutas/lemuy-en-un-dia/">Ruta para conocer Lemuy en un día</a></li></ul></section>
{faq_html}"""
    emit(CAL_PATH, page(CAL_PATH, f"Fiestas costumbristas Isla Lemuy {EVENTS['season'].lower()}: calendario",
         f"Calendario {EVENTS['season'].lower()} de Isla Lemuy, Chiloé: {len(items)} fiestas costumbristas, mingas, peñas, trillas y festivales, con fecha, lugar y organizador.",
         f"Calendario de actividades en Isla Lemuy, {EVENTS['season'].lower()}", body,
         [("/que-hacer/", "Qué hacer"), (CAL_PATH, f"Calendario {EVENTS['season'].lower()}")],
         ld=[ev_ld(x) for x in items if x.get("place")] + [faq_ld], og_image=SITE + "/assets/og-calendario.jpg",
         lead=f"{len(items)} fiestas costumbristas, mingas, peñas y festivales en la comuna de Puqueldón, del {span}.",
         hero=hero, scripts=["/assets/js/calendar.js?v=2"]))

    # Eclipse, en español y en inglés
    for lang in ("es", "en"):
        eclipse_pages.build(sys.modules[__name__], lang)


def tour_media(t):
    """(url, crédito, enlace del crédito, pie) de la panorámica de la ruta."""
    if t.get("img"):
        return t["img"], t["imgCredit"], "", t["caption"]
    cr = PHOTOS["credits"].get(t["photo"]) or ["", "", ""]
    return PHOTOS["pool"][t["photo"]], " · ".join(x for x in cr[:2] if x), cr[2], t["caption"]


def tour_card(t):
    n = len(t["stops"])
    url, credit, _, cap = tour_media(t)
    return (f'<li class="card tour"><a href="/rutas/{e(t["slug"])}/"><img src="{e(url)}"{srcset(url)} alt="{e(cap)}" loading="lazy" decoding="async" width="480" height="270" referrerpolicy="no-referrer">'
            f'<span class="card-b"><b>{e(t["name"])}</b><small>{e(t.get("duration", ""))} · {n} paradas</small>'
            f'<span>{e(short(t.get("summary", ""), 140))}</span><small class="cr">{e(credit)}</small></span></a></li>')


def place_pages():
    for p in PLACES:
        path = place_url(p)
        sector = SECTOR_BY_ID.get(p.get("sector"))
        cat = CATS.get(p["cat"], {})
        ph = photo_of(p)
        if ph:
            credit = " · ".join(x for x in [("Foto del entorno" if ph["entorno"] else ""), ph["author"], ph["license"]] if x)
            media = (f'<figure class="hero"><img src="{e(ph["url"])}" alt="{e(ph["cap"] or p["name"])}" width="960" height="540" decoding="async" referrerpolicy="no-referrer">'
                     f'<figcaption>{e(ph["cap"])}{" · " if ph["cap"] else ""}<a href="{e(ph["source"])}" rel="noopener">{e(credit)}</a></figcaption></figure>')
        else:
            media = ph_neutral(p, "ph hero-ph")
        facts = []
        if p.get("address"):
            facts.append(("Dirección", e(p["address"])))
        if p.get("phone"):
            tel = "".join(ch for ch in p["phone"] if ch.isdigit() or ch == "+")
            facts.append(("Teléfono", f'<a href="tel:{e(tel)}">{e(p["phone"])}</a>'))
        for k, lab in [("hours", "Horario"), ("prices", "Precios"), ("duration", "Duración"), ("difficulty", "Dificultad"),
                       ("parking", "Estacionamiento"), ("accessibility", "Accesibilidad")]:
            if p.get(k):
                facts.append((lab, e(str(p[k]))))
        if p.get("services"):
            facts.append(("Servicios", e(", ".join(p["services"]))))
        if p.get("web"):
            facts.append(("Sitio web", f'<a href="{e(p["web"])}" rel="noopener">{e(p["web"])}</a>'))
        if sector:
            facts.append(("Sector", f'<a href="/sectores/{e(sector["slug"])}/">{e(sector["id"])}</a>'))
        facts.append(("Coordenadas", f'{p["lat"]:.5f}, {p["lon"]:.5f}'))
        dl = "".join(f"<dt>{k}</dt><dd>{v}</dd>" for k, v in facts)
        gm = p.get("gmap") or f'https://www.google.com/maps/dir/?api=1&destination={p["lat"]},{p["lon"]}'
        near = sorted((haversine(p, q), q) for q in PLACES
                      if q["id"] != p["id"] and not q.get("sensitive") and CATS.get(q["cat"], {}).get("kind") == "turismo")[:4]
        near_html = "".join(f'<li><a href="{place_url(q)}">{e(q["name"])}</a> <small>{km(d)} en línea recta</small></li>' for d, q in near)
        desc_html = f"<p>{e(p['desc'])}</p>" if has_desc(p) else ""
        hist = f'<section><h2>Historia</h2><p>{e(p["history"])}</p></section>' if p.get("history") else ""
        routes = [t for t in TOURS if p["id"] in t["stops"]]
        routes_html = ('<section><h2>Rutas que pasan por aquí</h2><ul class="chips">' + "".join(f'<li><a href="/rutas/{e(t["slug"])}/">{e(t["name"])}</a></li>' for t in routes) + "</ul></section>") if routes else ""
        cat_link = CAT_PAGE.get(p["cat"])
        kick = f'<a href="{cat_link}">{e(cat.get("name", ""))}</a>' if cat_link else e(cat.get("name", ""))
        verified = f' Revisado: {fecha(p["verifiedAt"])}.' if p.get("verifiedAt") else ""
        body = f"""
<div class="place">
  {media}
  <div>
    <p class="kicker" style="--c:{e(cat.get("color", "#1f6f78"))}">{kick}</p>
    {desc_html}
    <dl class="facts">{dl}</dl>
    <div class="actions">{map_btn(map_url(lugar=p["id"]))}{map_btn(gm, "Cómo llegar (Google Maps)")}</div>
    <p class="muted">Fuente: {e(p.get("source", ""))}.{verified} Si algo no está correcto, usa «Sugerir corrección» en la ficha del mapa.</p>
  </div>
</div>
{hist}
{routes_html}
<section><h2>Cerca de aquí</h2><ul class="plain">{near_html}</ul>
<p><a href="/">Ver todo en el mapa de Isla Lemuy</a> · <a href="/como-llegar/">Cómo llegar a la isla</a></p></section>"""
        sec_name = p.get("sector") or "Isla Lemuy"
        type_lbl = p.get("type") or cat.get("name", "")
        meta_desc = short(p["desc"], 155) if has_desc(p) else f"{p['name']}: {type_lbl.lower()} en {sec_name}, Isla Lemuy (Puqueldón, Chiloé). Ubicación en el mapa, cómo llegar y lugares cercanos."
        crumbs = [("/sectores/" + sector["slug"] + "/", sector["id"])] if sector else []
        thin = is_thin(p) or p.get("sensitive")
        title = next(t for t in [f"{p['name']} · {sec_name}, Isla Lemuy | isladelemuy.cl", f"{p['name']}, Isla Lemuy | isladelemuy.cl",
                                  f"{p['name']} · Isla Lemuy", p["name"]] if (t == p["name"] or t.count("Isla Lemuy") == 1) and len(t) <= 65 or t == p["name"])
        emit(path, page(path, title, meta_desc, p["name"], body,
                        crumbs + [(path, p["name"])], ld=[place_ld(p)], noindex=thin,
                        og_image=(ph["url"] if ph and not ph["entorno"] else None),
                        lead=f"{e(type_lbl)} · {e(sec_name)}"), indexable=not thin)


def sector_pages():
    for s in SECTORS:
        ps = sort_places([p for p in PLACES if p.get("sector") == s["id"]])
        path = f"/sectores/{s['slug']}/"
        tur = [p for p in ps if CATS.get(p["cat"], {}).get("kind") == "turismo"]
        srv = [p for p in ps if p not in tur]
        body = (f'<div class="actions">{map_btn(map_url(sector=s["slug"]))}</div>'
                + (f'<section><h2>Para visitar</h2>{cards(tur, False)}</section>' if tur else "")
                + (f'<section><h2>Servicios</h2>{cards(srv, False)}</section>' if srv else "")
                + '<section><h2>Otros sectores</h2><ul class="chips">'
                + "".join(f'<li><a href="/sectores/{x["slug"]}/">{e(x["id"])}</a></li>' for x in SECTORS if x is not s) + "</ul></section>")
        tagline = s.get("tagline") or ""
        desc = f"{s['id']}, Isla Lemuy: {len(tur)} lugares para visitar y {len(srv)} servicios en el mapa. {tagline}".strip()
        thin = len(ps) < 3
        emit(path, page(path, f"{s['id']} · Sector de Isla Lemuy | isladelemuy.cl", short(desc, 158), s["id"], body,
                        [(path, s["id"])], ld=[item_list_ld(f"Lugares de {s['id']}", ps)], noindex=thin, lead=e(tagline)),
             indexable=not thin)


def tour_pages():
    for t in TOURS:
        path = f"/rutas/{t['slug']}/"
        stops = [BY_ID[i] for i in t["stops"] if i in BY_ID]
        day_of = {}
        if t.get("days"):
            cut = t["days"][0]
            for k, p in enumerate(stops):
                day_of[p["id"]] = 1 if k < cut else 2
        lis = []
        last_day = None
        for k, p in enumerate(stops):
            d = day_of.get(p["id"])
            if d and d != last_day:
                lis.append(f'<li class="day">Día {d}</li>')
                last_day = d
            lis.append(f'<li><span class="n">{k + 1}</span><img src="/assets/ilustraciones/lugares/{e(ART[p["id"]])}.svg?v=1" alt="" width="56" height="56" loading="lazy" decoding="async">'
                       f'<span><a href="{place_url(p)}">{e(p["name"])}</a> <small>{e(p.get("sector", ""))}</small></span></li>')
        tips = "".join(f"<li>{e(x)}</li>" for x in t.get("tips", []))
        url, credit, source, cap = tour_media(t)
        credit_html = f'<a href="{e(source)}" rel="noopener">{e(credit)}</a>' if source else e(credit)
        body = f"""
<figure class="hero pano"><img src="{e(url)}" alt="{e(cap)}" width="1080" height="460" decoding="async" fetchpriority="high" referrerpolicy="no-referrer"><figcaption>{e(cap)} · {credit_html}</figcaption></figure>
<dl class="facts"><dt>Duración sugerida</dt><dd>{e(t.get("duration", ""))}</dd><dt>Paradas</dt><dd>{len(stops)}</dd></dl>
<div class="actions">{map_btn(map_url(ruta=t["slug"]), "Ver la ruta en el mapa (con distancia y tiempo)")}</div>
<section><h2>Paradas</h2><ol class="stops">{"".join(lis)}</ol></section>
{f'<section><h2>Antes de salir</h2><ul class="plain">{tips}</ul></section>' if tips else ''}
<section><h2>Otras rutas</h2><ul class="chips">{"".join(f'<li><a href="/rutas/{x["slug"]}/">{e(x["name"])}</a></li>' for x in TOURS if x is not t)}</ul></section>"""
        ld = [{"@type": "TouristTrip", "name": t["name"], "description": t.get("summary", ""), "touristType": "Turismo cultural y de naturaleza",
               "itinerary": {"@type": "ItemList", "numberOfItems": len(stops), "itemListElement": [
                   {"@type": "ListItem", "position": k + 1, "item": {"@type": "Place", "name": p["name"], "url": SITE + place_url(p)}}
                   for k, p in enumerate(stops)]}}]
        emit(path, page(path, next(x for x in (f"{t['name']} · Ruta por Isla Lemuy | isladelemuy.cl", f"{t['name']} · Ruta por Isla Lemuy", f"{t['name']} · Isla Lemuy") if len(x) <= 62 or x.endswith("· Isla Lemuy")), short(t.get("summary", ""), 158), t["name"], body,
                        [("/rutas-turisticas/", "Rutas turísticas"), (path, t["name"])], ld=ld, lead=e(t.get("summary", ""))))


REDIRECTS = {
    "/lugares/playa-guinae/": "/lugares/playa-huenay/",  # nombre corregido
    "/lugares/mirador-liucura/": "/lugares/minga-tiradura-de-casa-liucura/",
    "/eventos/": "/calendario-verano/",
    "/fiestas-costumbristas/": "/calendario-verano/",
    "/eclipse/": "/eclipse-2027/",
    "/en/": "/en/eclipse-2027/",
    "/playas/": "/miradores/#playas",
    "/horarios-barcaza/": "/horarios-barcaza-lemuy/",
    "/ferry/": "/barcazas/",
    "/donde-comer/": "/restaurantes/",
    "/donde-dormir/": "/alojamientos/",
    "/iglesias/": "/iglesias-unesco/",
    "/rutas/": "/rutas-turisticas/",
    "/lugares/": "/que-hacer/",
    "/sectores/": "/que-hacer/",
    "/mapa/": "/",
}


def redirect_html(to):
    return f"""<!DOCTYPE html>
<html lang="es-CL"><head><meta charset="utf-8"><title>Redirigiendo…</title>
{ICONS}
<link rel="canonical" href="{SITE}{to.split('#')[0]}">
<meta http-equiv="refresh" content="0; url={to}">
<script>location.replace({json.dumps(to)} + location.search);</script>
</head><body><p>Esta página se movió a <a href="{to}">{SITE}{to}</a>.</p></body></html>
"""


def not_found():
    body = """<p>La dirección que buscas no existe o cambió de lugar.</p>
<div class="actions"><a class="btn" href="/">Abrir el mapa</a><a class="btn" href="/que-hacer/">Qué hacer</a><a class="btn" href="/horarios-barcaza-lemuy/">Horario de la barcaza</a></div>"""
    # Rutas absolutas para que funcione en cualquier profundidad.
    return page("/404.html", "Página no encontrada | isladelemuy.cl", "La página no existe. Vuelve al mapa de Isla Lemuy.",
                "Página no encontrada", body, [("/404.html", "No encontrada")], noindex=True)


LASTMOD = ROOT / "tools/src/lastmod.json"


def content_hash(text):
    """Huella de lo que lee una persona: título, descripción y contenido, sin menú, pie ni versiones de archivos."""
    import hashlib
    import re as _re
    t = text
    head = "".join(_re.findall(r"<title>.*?</title>|<meta name=\"description\"[^>]*>", t))
    parts = _re.findall(r"<main.*?</main>", t, _re.S) or _re.findall(r"<!-- SEO-(?:ABOUT|BODY):START.*?END -->", t, _re.S)
    main_ = _re.sub(r'\?v=\d+| (?:srcset|sizes|class|style)="[^"]*"', "", " ".join(parts))
    return hashlib.sha256((head + _re.sub(r"\s+", " ", main_)).encode()).hexdigest()[:16]


def lastmod(pages):
    """Fecha real del último cambio de contenido de cada página. Solo avanza si la huella cambió:
    regenerar el sitio sin cambios deja el sitemap igual."""
    old = json.loads(LASTMOD.read_text(encoding="utf-8")) if LASTMOD.exists() else {}
    new = {}
    for path, text in pages:
        h = content_hash(text)
        new[path] = old[path] if old.get(path, {}).get("hash") == h else {"hash": h, "date": TODAY}
    LASTMOD.write_text("{\n" + ",\n".join(f' {json.dumps(k)}: {json.dumps(v)}' for k, v in new.items()) + "\n}\n", encoding="utf-8")
    return {k: v["date"] for k, v in new.items()}


def main():
    theme_pages()
    event_pages()
    place_pages()
    sector_pages()
    tour_pages()
    # Limpia directorios generados (así no quedan fichas de lugares eliminados).
    for d in ("lugares", "sectores", "rutas"):
        shutil.rmtree(ROOT / d, ignore_errors=True)
    seen = set()
    for path, text, _ in OUT:
        if path in seen:
            raise SystemExit(f"Ruta duplicada: {path}")
        seen.add(path)
        f = ROOT / path.strip("/") / "index.html"
        f.parent.mkdir(parents=True, exist_ok=True)
        f.write_text(text, encoding="utf-8")
    for src, to in REDIRECTS.items():
        f = ROOT / src.strip("/") / "index.html"
        f.parent.mkdir(parents=True, exist_ok=True)
        if src not in seen:
            f.write_text(redirect_html(to), encoding="utf-8")
    (ROOT / ICS_PATH.strip("/")).write_bytes(ics().encode("utf-8"))
    for lang, dest in eclipse_pages.ICS.items():
        (ROOT / dest.strip("/")).write_bytes(eclipse_pages.ics(sys.modules[__name__], lang).encode("utf-8"))
    (ROOT / "404.html").write_text(not_found(), encoding="utf-8")

    dates = lastmod([("/", (ROOT / "index.html").read_text(encoding="utf-8"))] + [(p, t) for p, t, ok in OUT if ok])
    urls = list(dates.items())
    sm = ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
    for u, day in urls:
        sm.append(f"  <url><loc>{SITE}{u}</loc><lastmod>{day}</lastmod></url>")
    sm.append("</urlset>")
    (ROOT / "sitemap.xml").write_text("\n".join(sm) + "\n", encoding="utf-8")
    (ROOT / "robots.txt").write_text(
        "User-agent: *\nAllow: /\nDisallow: /ais-worker/\nDisallow: /tools/\nDisallow: /tests/\nDisallow: /docs/\n\n"
        f"Sitemap: {SITE}/sitemap.xml\n", encoding="utf-8")
    idx = sum(1 for *_, ok in OUT if ok)
    print(f"Páginas: {len(OUT)} ({idx} indexables, {len(OUT) - idx} con noindex) · redirecciones: {len(REDIRECTS)} · sitemap: {len(urls)} URL")


if __name__ == "__main__":
    main()
