#!/usr/bin/env python3
"""Genera las páginas estáticas indexables de isladelemuy.cl a partir de assets/data.

Crea (todas con título, descripción, H1, canonical, Open Graph, JSON-LD y migas):
  /como-llegar/  /barcazas/  /horarios-barcaza-lemuy/  /que-hacer/  /alojamientos/
  /restaurantes/  /camping/  /iglesias-unesco/  /miradores/  /rutas-turisticas/
  /servicios/  /emergencias/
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
import lemuy_data  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
SITE = "https://isladelemuy.cl"
TODAY = datetime.date.today().isoformat()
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
    "buses_taxis": "Place", "talleres": "AutoRepair", "deporte": "SportsActivityLocation",
}
TOURISM_CATS = [c for c, v in CATS.items() if v.get("kind") == "turismo"]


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
CSS_V = "2"
NAV = [("/que-hacer/", "Qué hacer"), ("/barcazas/", "Barcazas"), ("/alojamientos/", "Alojamiento"),
       ("/restaurantes/", "Dónde comer"), ("/rutas-turisticas/", "Rutas"), ("/emergencias/", "Emergencias")]


def page(path, title, desc, h1, body, crumbs, ld=None, noindex=False, og_image=None, lead=""):
    url = SITE + path
    crumbs = [("/", "Mapa")] + crumbs
    bc_ld = {"@type": "BreadcrumbList", "itemListElement": [
        {"@type": "ListItem", "position": i + 1, "name": n, "item": SITE + u} for i, (u, n) in enumerate(crumbs)]}
    graph = [{"@type": "WebPage", "@id": url + "#pagina", "url": url, "name": title, "description": desc,
              "inLanguage": "es-CL", "isPartOf": {"@id": SITE + "/#website"}}, bc_ld] + (ld or [])
    ld_json = json.dumps({"@context": "https://schema.org", "@graph": graph}, ensure_ascii=False, separators=(",", ":"))
    crumbs_html = " <span aria-hidden=\"true\">›</span> ".join(
        f'<a href="{e(u)}">{e(n)}</a>' if i < len(crumbs) - 1 else f'<span aria-current="page">{e(n)}</span>'
        for i, (u, n) in enumerate(crumbs))
    nav = "".join(f'<a href="{u}"{" aria-current=\"page\"" if u == path else ""}>{e(n)}</a>' for u, n in NAV)
    img = og_image or SITE + "/assets/og-image.jpg"
    return f"""<!DOCTYPE html>
<html lang="es-CL">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{e(title)}</title>
<meta name="description" content="{e(desc)}">
<link rel="canonical" href="{e(url)}">
{'<meta name="robots" content="noindex, follow">' if noindex else '<meta name="robots" content="index, follow, max-image-preview:large">'}
<meta property="og:type" content="website">
<meta property="og:locale" content="es_CL">
<meta property="og:site_name" content="Isla de Lemuy">
<meta property="og:title" content="{e(title)}">
<meta property="og:description" content="{e(desc)}">
<meta property="og:url" content="{e(url)}">
<meta property="og:image" content="{e(img)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#1f6f78">
<link rel="icon" href="/favicon.ico" sizes="48x48">
<link rel="icon" type="image/svg+xml" href="/assets/favicon.svg?v=4">
<link rel="icon" type="image/png" sizes="192x192" href="/assets/icon-192.png?v=4">
<link rel="apple-touch-icon" href="/assets/apple-touch-icon.png?v=4">
<link rel="preload" href="/assets/fonts/outfit-latin-700-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/pages.css?v={CSS_V}">
<script type="application/ld+json">{ld_json}</script>
</head>
<body>
<a class="skip" href="#contenido">Saltar al contenido</a>
<header class="top">
  <a class="brand" href="/"><img src="/assets/favicon.svg?v=4" alt="" width="28" height="28"><span>Isla de Lemuy</span></a>
  <nav class="nav" aria-label="Secciones">{nav}</nav>
  <a class="cta" href="/">Abrir el mapa</a>
</header>
<main id="contenido" class="wrap">
  <nav class="crumbs" aria-label="Ruta de navegación">{crumbs_html}</nav>
  <h1>{e(h1)}</h1>
  {f'<p class="lead">{lead}</p>' if lead else ''}
  {body}
</main>
<footer class="foot">
  <div class="wrap">
    <p><b>Isla de Lemuy</b> · Comuna de Puqueldón, Archipiélago de Chiloé, Región de Los Lagos.</p>
    <p>Datos de lugares: Registro de Turismo de la Municipalidad de Puqueldón, OpenStreetMap (© colaboradores de OSM, ODbL) y recopilación de isladelemuy.cl.</p>
    <p><a href="/">Mapa interactivo</a> · <a href="/como-llegar/">Cómo llegar</a> · <a href="/horarios-barcaza-lemuy/">Horarios de la barcaza</a> · <a href="/servicios/">Servicios</a> · <a href="/sitemap.xml">Mapa del sitio</a></p>
  </div>
</footer>
</body>
</html>
"""


# ------------------------------------------------------------------ piezas
def cat_name(cid):
    c = CATS.get(cid)
    return c["name"] if c else cid


def ph_neutral(p, cls="ph"):
    c = CATS.get(p["cat"], {})
    color = c.get("color", "#75837a")
    svg = c.get("svg", "")
    return (f'<div class="{cls}" style="--c:{e(color)}" role="img" aria-label="Sin fotografía disponible de {e(p["name"])}">'
            f'<svg viewBox="0 0 24 24" width="40" height="40" fill="none" stroke="currentColor" stroke-width="1.8" '
            f'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{svg}</svg></div>')


def card(p, show_sector=True):
    meta = " · ".join(x for x in [p.get("type") or cat_name(p["cat"]), p.get("sector") if show_sector else ""] if x)
    d = p.get("desc") if has_desc(p) else ""
    ph = photo_of(p)
    media = (f'<img src="{e(ph["url"])}" alt="{e(ph["cap"] or p["name"])}" loading="lazy" decoding="async" width="320" height="200" referrerpolicy="no-referrer">'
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
    if p.get("address"):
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


# ------------------------------------------------------------- generación
OUT = []          # (ruta, html, indexable)


def emit(path, html_text, indexable=True):
    OUT.append((path, html_text, indexable))


def theme_pages():
    huicha = BY_ID.get(FERRY["terminals"]["huicha"]["placeId"])
    chul = BY_ID.get(FERRY["terminals"]["chulchuy"]["placeId"])
    T = FERRY["terminals"]
    gdir = f'https://www.google.com/maps/dir/?api=1&destination={T["huicha"]["lat"]},{T["huicha"]["lon"]}'
    transporte = by_cats(["buses_taxis"])

    # Cómo llegar
    body = f"""
<section><h2>En barcaza por el Canal de Yal</h2>
<p>A Isla Lemuy se llega cruzando el Canal de Yal en barcaza, desde la rampa de <b>Huicha</b> (Ruta W-853, a 4 km de Chonchi, Isla Grande de Chiloé) hasta la rampa de <b>Chulchuy</b> (Isla Lemuy). {e(FERRY["crossingNote"])} {e(FERRY["service"])}</p>
<div class="actions">{map_btn(gdir, "Cómo llegar a la rampa de Huicha (Google Maps)")}{map_btn(map_url(ver="barcazas"), "Ver la barcaza en el mapa")}</div>
{ferry_notice()}
<ul class="links">
<li><a href="/horarios-barcaza-lemuy/">Horario completo de la barcaza Huicha – Chulchuy</a></li>
<li><a href="/barcazas/">Tarifas, naves y rampas</a></li>
</ul></section>
<section><h2>Rampas de embarque</h2>{cards([x for x in [huicha, chul] if x])}</section>
<section><h2>Moverse dentro de la isla</h2>
<p>La isla tiene caminos rurales que conectan Chulchuy con Puqueldón, Ichuac, Aldachildo, Detif y los demás sectores. En el <a href="/">mapa interactivo</a> puedes calcular la ruta por camino entre dos lugares.</p>
{cards(transporte) if transporte else ''}</section>"""
    emit("/como-llegar/", page("/como-llegar/", "Cómo llegar a Isla Lemuy (Chiloé) en barcaza | isladelemuy.cl",
         "Cómo llegar a Isla Lemuy: cruce en barcaza de Huicha a Chulchuy por el Canal de Yal, horarios programados, tarifas y rampas de embarque.",
         "Cómo llegar a Isla Lemuy", body, [("/como-llegar/", "Cómo llegar")],
         lead="La isla se encuentra frente a la costa oriente de Chiloé, en la comuna de Puqueldón. El acceso es por barcaza."))

    # Barcazas
    boats = "".join(f'<li><b>{e(b["name"])}</b><br><small>{e(b["capacity"])}</small></li>' for b in FERRY["boats"])
    naves = "".join(f'<li><b>{e(n["label"])}</b>: {e(n["hours"])}</li>' for n in FERRY["naves"])
    body = f"""
{ferry_notice()}
<section><h2>Cómo funciona el cruce</h2><p>{e(FERRY["crossingNote"])} {e(FERRY["service"])}</p>
<p>Sentidos del servicio: <b>{e(FERRY["directions"]["lemuy"]["title"])}</b> ({e(FERRY["directions"]["lemuy"]["subtitle"].lower())}) y <b>{e(FERRY["directions"]["chiloe"]["title"])}</b> ({e(FERRY["directions"]["chiloe"]["subtitle"].lower())}).</p>
<div class="actions">{map_btn("/horarios-barcaza-lemuy/", "Ver horario completo")}{map_btn(map_url(ver="barcazas"), "Próximas salidas en el mapa")}</div></section>
<section><h2>Tarifas</h2>{tariff_table()}</section>
<section><h2>Naves y turnos</h2><ul class="plain">{naves}</ul><ul class="plain">{boats}</ul></section>
<section><h2>Rampas</h2>{cards([x for x in [huicha, chul] if x])}</section>"""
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
<div class="tts">{timetable("lemuy")}{timetable("chiloe")}</div>
<section><h2>Antes de viajar</h2><ul class="plain">
<li>Hora de referencia: Chile continental ({e(FERRY["timezone"])}).</li>
<li>{e(FERRY["crossingNote"])}</li>
<li>El horario puede cambiar por clima, mantención o demanda. Confírmalo con el operador.</li>
<li><a href="/barcazas/">Tarifas y naves</a> · <a href="/como-llegar/">Cómo llegar a Huicha</a></li></ul></section>"""
    n_lem, n_chi = len(all_departures("lemuy")), len(all_departures("chiloe"))
    tar = {t["id"]: t for t in FERRY["tariffs"]["items"]}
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
    body = intro + body + faq_html
    emit("/que-hacer/", page("/que-hacer/", "Qué hacer en Isla Lemuy: iglesias, miradores y rutas | isladelemuy.cl",
         "Qué hacer en Isla Lemuy, Chiloé: iglesias Patrimonio de la Humanidad, miradores, playas, cultura y mitología, gastronomía y rutas recomendadas.",
         "Qué hacer en Isla Lemuy", body, [("/que-hacer/", "Qué hacer")], ld=[item_list_ld("Lugares turísticos de Isla Lemuy", sort_places(tour_ps)), faq_ld],
         lead=f"{len(tour_ps)} lugares turísticos en el mapa, ordenados por tipo."))

    # Alojamientos / camping / restaurantes / miradores / iglesias
    cab = by_cats(["cabanas"])
    camp = by_cats(["campings"])
    body = (f'<section><h2>Cabañas y hospedajes</h2>{cards(cab)}</section>'
            f'<section><h2>Camping <a class="more" href="/camping/">Ver detalle</a></h2>{cards(camp)}</section>'
            f'<div class="actions">{map_btn(map_url(ver="dormir"), "Ver alojamientos en el mapa")}</div>'
            '<p class="muted">Precios y disponibilidad: consulta directamente con cada establecimiento.</p>')
    camp_secs = sectors_of(camp)
    faq_html, faq_ld = faq([
        ("¿Hay hoteles en Isla Lemuy?",
         f'En el registro de este mapa no figuran hoteles. La oferta de alojamiento es de hospedajes, cabañas y lodge ({len(cab)} lugares) '
         f'y de campings ({len(camp)} lugares).'),
        ("¿Dónde acampar en Isla Lemuy?",
         f'Hay {len(camp)} campings y agroturismos registrados' + (f', en {y_list([e(x) for x in camp_secs])}' if camp_secs else '') +
         '. Ver <a href="/camping/">camping en Isla Lemuy</a>.'),
        ("¿Cuánto cuesta alojar en Isla Lemuy?",
         "No publicamos precios: cambian según temporada. Consulta valores y disponibilidad directamente con cada alojamiento."),
        ("¿Cómo llego a mi alojamiento?",
         'Cruzando en <a href="/horarios-barcaza-lemuy/">barcaza de Huicha a Chulchuy</a>. En el <a href="/">mapa interactivo</a> puedes calcular la ruta por camino hasta cada lugar.'),
    ])
    intro = ('<section><p>En Isla Lemuy se puede alojar en hospedajes, cabañas, un lodge y campings repartidos por la isla, '
             'desde Puqueldón hasta Detif. Cada ficha muestra la ubicación en el mapa y el contacto cuando está disponible.</p></section>')
    body = intro + body + faq_html
    emit("/alojamientos/", page("/alojamientos/", "Alojamiento en Isla Lemuy: hospedajes, cabañas y camping | isladelemuy.cl",
         f"Dónde alojar en Isla Lemuy, Chiloé: {len(cab)} hospedajes y cabañas y {len(camp)} campings registrados, con ubicación en el mapa y contacto.",
         "Alojamiento en Isla Lemuy", body, [("/alojamientos/", "Alojamiento")], ld=[item_list_ld("Alojamiento en Isla Lemuy", cab + camp), faq_ld]))
    emit("/camping/", page("/camping/", "Camping en Isla Lemuy, Chiloé | isladelemuy.cl",
         f"Campings y agroturismo en Isla Lemuy: {len(camp)} lugares para acampar con ubicación, sector y contacto cuando está disponible.",
         "Camping en Isla Lemuy", cards(camp) + f'<div class="actions">{map_btn(map_url(ver="camping"), "Ver campings en el mapa")}</div>'
         '<p class="muted">Consulta servicios y temporada con cada camping antes de llegar.</p>',
         [("/alojamientos/", "Alojamiento"), ("/camping/", "Camping")], ld=[item_list_ld("Camping en Isla Lemuy", camp)]))
    rest = by_cats(["restaurantes"])
    emit("/restaurantes/", page("/restaurantes/", "Dónde comer en Isla Lemuy: fogones, cafés y restaurantes | isladelemuy.cl",
         f"Dónde comer en Isla Lemuy, Chiloé: {len(rest)} restaurantes, fogones y cafés registrados, con sector, ubicación y teléfono.",
         "Dónde comer en Isla Lemuy", cards(rest) + f'<div class="actions">{map_btn(map_url(ver="comer"), "Ver en el mapa")}</div>'
         '<p class="muted">Horarios y precios: confírmalos directamente con cada local.</p>',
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
    body = (f'<section><h2>Patrimonio de la Humanidad</h2><p>Isla Lemuy tiene tres de las iglesias de madera de Chiloé declaradas Patrimonio de la Humanidad por la UNESCO: Ichuac, Aldachildo y Detif.</p>{cards(unesco)}'
            f'<div class="actions">{map_btn(map_url(ruta="tres-iglesias"), "Ruta de las tres iglesias")}</div></section>'
            f'<section><h2>Otras iglesias y capillas</h2>{cards(otras)}</section>'
            '<p class="muted">Las iglesias suelen abrir para fiestas patronales o visitas coordinadas: consulta en la Municipalidad.</p>')
    emit("/iglesias-unesco/", page("/iglesias-unesco/", "Iglesias UNESCO de Isla Lemuy: Ichuac, Aldachildo y Detif | isladelemuy.cl",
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
                   ("buses_taxis", "Transporte"), ("deporte", "Deporte"), ("ferry_muelles", "Muelles y rampas")]
    body = "".join(f'<section><h2>{e(t)}</h2>{cards(by_cats([c]))}</section>' for c, t in serv_groups if by_cats([c]))
    sv = by_cats([c for c, _ in serv_groups])
    emit("/servicios/", page("/servicios/", "Servicios en Isla Lemuy: salud, combustible, cajero y más | isladelemuy.cl",
         "Servicios en Isla Lemuy: Municipalidad de Puqueldón, postas y centros de salud, combustible, cajero automático, almacenes, transporte y muelles.",
         "Servicios en Isla Lemuy", body, [("/servicios/", "Servicios")], ld=[item_list_ld("Servicios de Isla Lemuy", sv)]))

    # Emergencias
    nums = [("131", "SAMU (ambulancia)"), ("132", "Bomberos"), ("133", "Carabineros"), ("137", "Armada: emergencias marítimas")]
    salud = by_cats(["salud_emergencias"])
    body = ('<ul class="sos">' + "".join(f'<li><a href="tel:{n}"><b>{n}</b><span>{e(t)}</span></a></li>' for n, t in nums) + "</ul>"
            f'<section><h2>Salud en la isla</h2>{cards(salud)}</section>'
            f'<p class="muted">Ante una emergencia llama primero al número correspondiente. Municipalidad de Puqueldón: <a href="tel:+56652677200">(65) 267 7200</a>.</p>')
    emit("/emergencias/", page("/emergencias/", "Emergencias en Isla Lemuy: teléfonos y centros de salud | isladelemuy.cl",
         "Teléfonos de emergencia (SAMU 131, Bomberos 132, Carabineros 133, Armada 137) y centros de salud de Isla Lemuy, con ubicación.",
         "Emergencias en Isla Lemuy", body, [("/emergencias/", "Emergencias")], ld=[item_list_ld("Salud en Isla Lemuy", salud)]))


def tour_card(t):
    n = len(t["stops"])
    return (f'<li class="card"><a href="/rutas/{e(t["slug"])}/"><div class="ph" style="--c:{e(t.get("color", "#1f6f78"))}" aria-hidden="true">'
            f'<span class="ph-n">{n}</span></div><span class="card-b"><b>{e(t["name"])}</b><small>{e(t.get("duration", ""))} · {n} paradas</small>'
            f'<span>{e(short(t.get("summary", ""), 140))}</span></span></a></li>')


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
        verified = f' Revisado: {fecha(p["verifiedAt"])}.' if p.get("verifiedAt") else ""
        body = f"""
<div class="place">
  {media}
  <div>
    <p class="kicker" style="--c:{e(cat.get("color", "#1f6f78"))}">{e(cat.get("name", ""))}</p>
    {desc_html}
    <dl class="facts">{dl}</dl>
    <div class="actions">{map_btn(map_url(lugar=p["id"]))}{map_btn(gm, "Cómo llegar (Google Maps)")}</div>
    <p class="muted">Fuente: {e(p.get("source", ""))}.{verified} Si algo no está correcto, usa «Sugerir corrección» en la ficha del mapa.</p>
  </div>
</div>
{hist}
<section><h2>Cerca de aquí</h2><ul class="plain">{near_html}</ul></section>"""
        sec_name = p.get("sector") or "Isla Lemuy"
        type_lbl = p.get("type") or cat.get("name", "")
        meta_desc = short(p["desc"], 155) if has_desc(p) else f"{p['name']}: {type_lbl.lower()} en {sec_name}, Isla Lemuy (Puqueldón, Chiloé). Ubicación en el mapa, cómo llegar y lugares cercanos."
        crumbs = [("/sectores/" + sector["slug"] + "/", sector["id"])] if sector else []
        thin = is_thin(p) or p.get("sensitive")
        title = next(t for t in [f"{p['name']} · {sec_name}, Isla Lemuy | isladelemuy.cl", f"{p['name']}, Isla Lemuy | isladelemuy.cl",
                                  f"{p['name']} · Isla Lemuy", p["name"]] if len(t) <= 70 or t == p["name"])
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
            lis.append(f'<li><span class="n">{k + 1}</span><a href="{place_url(p)}">{e(p["name"])}</a> <small>{e(p.get("sector", ""))}</small></li>')
        tips = "".join(f"<li>{e(x)}</li>" for x in t.get("tips", []))
        body = f"""
<dl class="facts"><dt>Duración sugerida</dt><dd>{e(t.get("duration", ""))}</dd><dt>Paradas</dt><dd>{len(stops)}</dd></dl>
<div class="actions">{map_btn(map_url(ruta=t["slug"]), "Ver la ruta en el mapa (con distancia y tiempo)")}</div>
<section><h2>Paradas</h2><ol class="stops">{"".join(lis)}</ol></section>
{f'<section><h2>Antes de salir</h2><ul class="plain">{tips}</ul></section>' if tips else ''}
<section><h2>Otras rutas</h2><ul class="chips">{"".join(f'<li><a href="/rutas/{x["slug"]}/">{e(x["name"])}</a></li>' for x in TOURS if x is not t)}</ul></section>"""
        ld = [{"@type": "TouristTrip", "name": t["name"], "description": t.get("summary", ""), "touristType": "Turismo cultural y de naturaleza",
               "itinerary": {"@type": "ItemList", "numberOfItems": len(stops), "itemListElement": [
                   {"@type": "ListItem", "position": k + 1, "item": {"@type": "Place", "name": p["name"], "url": SITE + place_url(p)}}
                   for k, p in enumerate(stops)]}}]
        emit(path, page(path, f"{t['name']} · Ruta por Isla Lemuy | isladelemuy.cl", short(t.get("summary", ""), 158), t["name"], body,
                        [("/rutas-turisticas/", "Rutas turísticas"), (path, t["name"])], ld=ld, lead=e(t.get("summary", ""))))


REDIRECTS = {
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
<meta name="robots" content="noindex, follow">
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


def main():
    theme_pages()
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
    (ROOT / "404.html").write_text(not_found(), encoding="utf-8")

    urls = [("/", "1.0", "weekly")] + [(p, "0.8" if p.count("/") == 2 else "0.6", "monthly") for p, _, ok in OUT if ok]
    sm = ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
    for u, pr, cf in urls:
        sm.append(f"  <url><loc>{SITE}{u}</loc><lastmod>{TODAY}</lastmod><changefreq>{cf}</changefreq><priority>{pr}</priority></url>")
    sm.append("</urlset>")
    (ROOT / "sitemap.xml").write_text("\n".join(sm) + "\n", encoding="utf-8")
    (ROOT / "robots.txt").write_text(
        "User-agent: *\nAllow: /\nDisallow: /ais-worker/\nDisallow: /tools/\nDisallow: /tests/\n\n"
        f"Sitemap: {SITE}/sitemap.xml\n", encoding="utf-8")
    idx = sum(1 for *_, ok in OUT if ok)
    print(f"Páginas: {len(OUT)} ({idx} indexables, {len(OUT) - idx} con noindex) · redirecciones: {len(REDIRECTS)} · sitemap: {len(urls)} URL")


if __name__ == "__main__":
    main()
