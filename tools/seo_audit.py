#!/usr/bin/env python3
"""Auditoría SEO del sitio generado. Uso:  npm run seo:audit   (o python3 tools/seo_audit.py)

Errores (terminan con código 1): título, descripción, H1 o canonical ausentes, duplicados o
incorrectos; enlaces y recursos rotos; páginas huérfanas; sitemap incompleto o con URL que no
corresponden; JSON-LD inválido; noindex o bloqueos de robots.txt en páginas que deben indexarse;
hreflang sin reciprocidad; referencias a otro dominio; texto oculto para buscadores.
Avisos (no detienen nada): largos, contenido escaso, imágenes sin medidas, pocas entradas.

Opciones:  --avisos  lista todos los avisos      --inventario  lista las URL indexables
           --estricto  los avisos también cuentan como error
Solo revisa archivos locales. No comprueba si Google indexó una página: eso se ve en Search Console.
"""
import json
import re
import sys
import xml.etree.ElementTree as ET
from collections import defaultdict
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urljoin, urlsplit

sys.path.insert(0, str(Path(__file__).resolve().parent))
import check_pages  # noqa: E402

ROOT = check_pages.ROOT
SITE = "https://isladelemuy.cl"
HOST = "isladelemuy.cl"
# Páginas que nunca pueden salir del índice por accidente
KEY = ["/", "/eclipse-2027/", "/en/eclipse-2027/", "/como-llegar/", "/horarios-barcaza-lemuy/", "/barcazas/", "/que-hacer/", "/alojamientos/",
       "/restaurantes/", "/calendario-verano/", "/iglesias-unesco/", "/rutas-turisticas/", "/servicios/", "/emergencias/"]
SOCIAL = ["og:title", "og:description", "og:image", "og:url", "og:type", "og:site_name", "og:locale",
          "twitter:card", "twitter:title", "twitter:description", "twitter:image"]
# Propiedades que cada tipo necesita para tener sentido
NEED = {"WebSite": ["name", "url"], "WebPage": ["name", "url"], "BreadcrumbList": ["itemListElement"], "ItemList": ["itemListElement"],
        "Event": ["name", "startDate", "location"], "FAQPage": ["mainEntity"], "ImageObject": ["url"], "TouristDestination": ["name"],
        "Restaurant": ["name"], "LodgingBusiness": ["name"], "TouristAttraction": ["name"], "Church": ["name"]}


class Page(HTMLParser):
    def __init__(self, url, text):
        super().__init__()
        self.url, self.text = url, text
        self.title, self.h1, self.meta, self.links, self.res, self.imgs = "", [], {}, [], [], []
        self.canonical, self.lang, self.hreflang, self.ld, self.refresh, self.words, self.anchors = [], "", {}, [], None, 0, set()
        self.headings, self._in = [], []
        self.feed(text)

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if a.get("id"):
            self.anchors.add(a["id"])
        if tag == "html":
            self.lang = a.get("lang", "")
        elif tag == "meta":
            k = a.get("name") or a.get("property")
            if k:
                self.meta.setdefault(k, a.get("content", ""))
            if a.get("http-equiv", "").lower() == "refresh":
                self.refresh = a.get("content", "").split("url=")[-1]
        elif tag == "link":
            rel = a.get("rel", "")
            if rel == "canonical":
                self.canonical.append(a.get("href", ""))
            elif rel == "alternate" and a.get("hreflang"):
                self.hreflang[a["hreflang"]] = a.get("href", "")
            elif rel in ("stylesheet", "icon", "preload", "manifest", "apple-touch-icon"):
                self.res.append(a.get("href", ""))
        elif tag == "a" and a.get("href"):
            self.links.append(a["href"])
        elif tag == "img":
            self.imgs.append(a)
            self.res += [a["src"]] if a.get("src") else []
            self.res += [x.split()[0] for x in a.get("srcset", "").split(",") if x.strip()]
        elif tag == "script" and a.get("src"):
            self.res.append(a["src"])
        if tag in ("title", "h1", "h2", "h3", "script", "style", "template"):
            self._in.append(tag + (":ld" if a.get("type") == "application/ld+json" else ""))
            if tag == "h1":
                self.h1.append("")
            if self._in[-1] == "script:ld":
                self.ld.append("")
            if tag in ("h1", "h2", "h3") and "template" not in self._in:
                self.headings.append(int(tag[1]))

    def handle_endtag(self, tag):
        if self._in and self._in[-1].split(":")[0] == tag:
            self._in.pop()

    def handle_data(self, d):
        top = self._in[-1] if self._in else ""
        if top == "title":
            self.title += d
        elif top == "script:ld":
            self.ld[-1] += d
        elif not {"script", "style", "template"} & set(self._in):
            self.words += len(d.split())
            if top == "h1":
                self.h1[-1] += d

    @property
    def noindex(self):
        return "noindex" in self.meta.get("robots", "") + self.meta.get("googlebot", "")


def load():
    pages = {}
    for f in [ROOT / "index.html", *sorted(ROOT.rglob("index.html"))]:
        rel = f.relative_to(ROOT)
        if set(rel.parts) & check_pages.SKIP:
            continue
        url = "/" + str(rel)[: -len("index.html")]
        pages.setdefault(url, Page(url, f.read_text(encoding="utf-8")))
    return pages


def file_for(path):
    f = ROOT / unquote(path).lstrip("/")
    return f / "index.html" if path.endswith("/") or f.is_dir() else f


def robots_rules():
    """Reglas de robots.txt para todos los buscadores: (ruta, permitido)."""
    rules, on = [], False
    for line in (ROOT / "robots.txt").read_text(encoding="utf-8").splitlines():
        k, _, v = line.split("#")[0].partition(":")
        k, v = k.strip().lower(), v.strip()
        if k == "user-agent":
            on = v == "*"
        elif on and v and k in ("allow", "disallow"):
            rules.append((v, k == "allow"))
    return rules


def allowed(path, rules):
    hits = [(len(r), ok) for r, ok in rules if path.startswith(r)]
    return max(hits)[1] if hits else True


def ld_nodes(x):
    if isinstance(x, list):
        for y in x:
            yield from ld_nodes(y)
    elif isinstance(x, dict):
        yield x
        for y in x.values():
            yield from ld_nodes(y)


def audit():
    E, W = [], []
    err, warn = (lambda u, m: E.append((u, m))), (lambda u, m: W.append((u, m)))
    pages, rules = load(), robots_rules()
    content = {u: p for u, p in pages.items() if p.refresh is None}
    index = {u: p for u, p in content.items() if not p.noindex}
    mobile = Page("/mobile.html", (ROOT / "mobile.html").read_text(encoding="utf-8"))
    incoming = defaultdict(set)

    for u, p in [*pages.items(), ("/404.html", Page("/404.html", (ROOT / "404.html").read_text(encoding="utf-8"))), ("/mobile.html", mobile)]:
        # Enlaces y recursos
        for h in p.links:
            full = urlsplit(urljoin(SITE + u, h))
            if full.scheme in ("http", "https") and full.netloc.endswith(HOST):
                if full.netloc != HOST or full.scheme != "https":
                    err(u, f"dominio incorrecto: {h}")
                if not file_for(full.path).is_file():
                    err(u, f"enlace roto: {h}")
                    continue
                q = pages.get(full.path)
                if q is None and (file_for(full.path).name == "index.html") and not full.path.endswith("/"):
                    warn(u, f"enlace sin barra final: {h}")
                if q is not None and q.refresh is not None:
                    warn(u, f"enlace a una redirección: {h}")
                if q is not None and full.path != u:
                    incoming[full.path].add(u)
                if q is not None and full.fragment and full.fragment not in q.anchors:
                    warn(u, f"ancla inexistente: {h}")
        for r in p.res:
            full = urlsplit(urljoin(SITE + u, r))
            if full.netloc == HOST and full.path:
                if not file_for(full.path).is_file() or not file_for(full.path).stat().st_size:
                    err(u, f"recurso inexistente o vacío: {r}")
                elif not allowed(full.path, rules):
                    err(u, f"recurso bloqueado en robots.txt: {r}")
        for i in p.imgs:
            if "alt" not in i:
                err(u, f"imagen sin alt: {i.get('src') or i.get('id', '')}")
            if i.get("src") and not (i.get("width") and i.get("height")):
                warn(u, f"imagen sin medidas: {i['src']}")
        # Datos estructurados
        for blob in p.ld:
            try:
                data = json.loads(blob)
            except ValueError as ex:
                err(u, f"JSON-LD inválido: {ex}")
                continue
            for n in ld_nodes(data):
                for t in [n["@type"]] if isinstance(n.get("@type"), str) else n.get("@type", []):
                    if set(n) - {"@type", "@id"}:
                        for k in NEED.get(t, []):
                            if not n.get(k):
                                err(u, f"JSON-LD: {t} sin {k}")
                    if t in ("AggregateRating", "Review", "Offer"):
                        err(u, f"JSON-LD: {t} no corresponde (el sitio no tiene reseñas ni venta)")
        if p.refresh is not None:
            to = urlsplit(p.refresh).path
            if to not in index:
                err(u, f"redirección a una página que no se indexa: {p.refresh}")
            if p.noindex:
                err(u, "redirección con noindex: se contradice con su canonical")

    titles, descs = defaultdict(list), defaultdict(list)
    for u, p in content.items():
        if len(p.h1) != 1 or not p.h1[0].strip():
            err(u, f"debe tener un H1 con texto (tiene {len(p.h1)})")
        if p.canonical != [SITE + u]:
            err(u, f"canonical incorrecto: {p.canonical}")
        if not p.title.strip():
            err(u, "sin título")
        if not p.meta.get("description", "").strip():
            err(u, "sin meta descripción")
        if not p.lang:
            err(u, "sin lang")
        if re.search(r'class="seo-text"|text-indent:\s*-\d{3,}', p.text):
            err(u, "texto oculto para buscadores")
        bad = re.findall(r"https?://(?:www\.)?isladelemuy\.cl", p.text)
        if any(b != SITE for b in bad):
            err(u, "referencia a http:// o www. del dominio")
        skips = [b for a, b in zip(p.headings, p.headings[1:]) if b > a + 1]
        if skips:
            warn(u, "salto en la jerarquía de encabezados")
    for u, p in index.items():
        titles[p.title].append(u)
        descs[p.meta.get("description")].append(u)
        if not allowed(u, rules):
            err(u, "bloqueada en robots.txt")
        missing = [k for k in SOCIAL if not p.meta.get(k)]
        if missing:
            err(u, f"faltan etiquetas para compartir: {', '.join(missing)}")
        if p.meta.get("og:url") != SITE + u:
            err(u, f"og:url incorrecta: {p.meta.get('og:url')}")
        if len(p.title) > 65:
            warn(u, f"título de {len(p.title)} caracteres")
        if not 70 <= len(p.meta.get("description", "")) <= 165:
            warn(u, f"descripción de {len(p.meta.get('description', ''))} caracteres")
        n = len(incoming[u])
        if u != "/" and n == 0:
            err(u, "página huérfana: nadie la enlaza")
        elif u != "/" and n < 3:
            warn(u, f"solo {n} páginas la enlazan")
        for lang, href in p.hreflang.items():
            q = index.get(href.replace(SITE, ""))
            if q is None:
                err(u, f"hreflang {lang} apunta a una página que no se indexa: {href}")
            elif SITE + u not in q.hreflang.values():
                err(u, f"hreflang sin reciprocidad: {href}")
    for what, d in (("título duplicado", titles), ("descripción duplicada", descs)):
        for k, us in d.items():
            if len(us) > 1:
                err(us[0], f"{what} en {', '.join(us[1:])}: «{k}»")
    for u in KEY:
        if u not in index:
            err(u, "página principal ausente o con noindex")

    # La versión de celular es la misma portada
    home = pages["/"]
    if mobile.canonical != [SITE + "/"]:
        err("/mobile.html", "su canonical debe ser la portada")
    if (mobile.title, mobile.meta.get("description")) != (home.title, home.meta.get("description")):
        err("/mobile.html", "título o descripción distintos de la portada")
    if len(mobile.h1) != 1:
        err("/mobile.html", "debe tener un H1")
    if {x for x in home.links if x.startswith("/")} - set(mobile.links):
        warn("/mobile.html", "le faltan enlaces que tiene la portada")

    # Sitemap
    raw = (ROOT / "sitemap.xml").read_bytes()
    locs = []
    try:
        raw.decode("utf-8")
        ns = {"s": "http://www.sitemaps.org/schemas/sitemap/0.9"}
        for n in ET.fromstring(raw).findall("s:url", ns):
            loc, day = n.findtext("s:loc", "", ns), n.findtext("s:lastmod", "", ns)
            locs.append(loc)
            if not re.fullmatch(r"\d{4}-\d\d-\d\d", day):
                err("/sitemap.xml", f"lastmod ausente o inválido: {loc}")
    except (UnicodeDecodeError, ET.ParseError) as ex:
        err("/sitemap.xml", f"XML inválido: {ex}")
    want = {SITE + u for u in index}
    for x in sorted(want - set(locs)):
        err("/sitemap.xml", f"falta {x}")
    for x in sorted(set(locs) - want):
        err("/sitemap.xml", f"sobra {x} (no existe, redirige, tiene noindex, parámetros u otro dominio)")
    if len(locs) != len(set(locs)):
        err("/sitemap.xml", "URL repetidas")
    if f"Sitemap: {SITE}/sitemap.xml" not in (ROOT / "robots.txt").read_text(encoding="utf-8"):
        err("/robots.txt", "no declara el sitemap")
    if (ROOT / "CNAME").read_text(encoding="utf-8").strip() != HOST:
        err("/CNAME", "dominio incorrecto")
    for m in check_pages.check_icons([ROOT / u.strip("/") / "index.html" for u in content] + [ROOT / "mobile.html"]):
        err("/", m)

    # Contenido por completar: fichas que quedan fuera del índice hasta reunir datos reales
    thin = [u for u, p in content.items() if p.noindex]
    return E, W, index, thin, incoming, pages


def main():
    E, W, index, thin, incoming, pages = audit()
    for u, m in E:
        print(f"✗ {u}: {m}")
    if "--avisos" in sys.argv or "--estricto" in sys.argv:
        for u, m in W:
            print(f"! {u}: {m}")
    if "--inventario" in sys.argv:
        for u, p in index.items():
            print(f"{SITE}{u}\t{len(incoming[u])} enlaces\t{p.words} palabras\t{p.title}")
        print("\nCon noindex por falta de información:")
        for u in thin:
            print(f"{SITE}{u}")
    red = sum(p.refresh is not None for p in pages.values())
    print(f"\n{len(index)} URL indexables · {len(thin)} con noindex · {red} redirecciones · {len(E)} errores · {len(W)} avisos")
    if W and "--avisos" not in sys.argv:
        print("Para ver los avisos: npm run seo:audit -- --avisos")
    sys.exit(1 if E or ("--estricto" in sys.argv and W) else 0)


if __name__ == "__main__":
    main()
