#!/usr/bin/env python3
"""Revisa las páginas estáticas generadas (tools/build_pages.py).

Comprueba: título y descripción únicos entre páginas indexables, un solo <h1>,
canonical presente, JSON-LD válido, imágenes con alt y que todos los enlaces
internos apunten a un archivo existente. Uso: python3 tools/check_pages.py
"""
import json
import re
import sys
from html.parser import HTMLParser
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SKIP = {"ais-worker", "tools", "tests", "assets", "docs", "node_modules", ".git"}


class P(HTMLParser):
    def __init__(self):
        super().__init__()
        self.h1 = 0
        self.links = []
        self.imgs_no_alt = 0
        self.ld = []
        self._ld = False
        self.title = ""
        self._t = False
        self.meta = {}
        self.canonical = None

    def handle_starttag(self, tag, a):
        a = dict(a)
        if tag == "h1":
            self.h1 += 1
        elif tag == "a" and a.get("href"):
            self.links.append(a["href"])
        elif tag == "img" and "alt" not in a:
            self.imgs_no_alt += 1
        elif tag == "script" and a.get("type") == "application/ld+json":
            self._ld = True
            self.ld.append("")
        elif tag == "title":
            self._t = True
        elif tag == "meta" and a.get("name"):
            self.meta[a["name"]] = a.get("content", "")
        elif tag == "link" and a.get("rel") == "canonical":
            self.canonical = a.get("href")

    def handle_endtag(self, tag):
        if tag == "script":
            self._ld = False
        if tag == "title":
            self._t = False

    def handle_data(self, d):
        if self._ld:
            self.ld[-1] += d
        if self._t:
            self.title += d


def target_exists(href):
    path = href.split("#")[0].split("?")[0]
    if not path or path == "/":
        return True
    f = ROOT / path.lstrip("/")
    return f.is_file() or (f / "index.html").is_file()


def png_size(data):
    return f"{int.from_bytes(data[16:20], 'big')}x{int.from_bytes(data[20:24], 'big')}"


def check_icons(files):
    """Todas las páginas declaran los mismos íconos, y cada archivo existe y mide lo que dice."""
    errors, seen = [], {}
    for f in files:
        rel, txt = f.relative_to(ROOT), f.read_text(encoding="utf-8")
        seen.setdefault(tuple(re.findall(r'<(?:link rel="(?:icon|apple-touch-icon|manifest)"|meta name="theme-color")[^>]*>', txt)), []).append(str(rel))
    if len(seen) != 1:
        errors += [f"íconos distintos ({len(tags)} etiquetas): {', '.join(rs[:3])}" for tags, rs in seen.items()]
    declared = [(m[1], m[0]) for tags in seen for t in tags for m in re.findall(r'sizes="([^"]+)" href="([^"]+)"', t)]
    manifest = json.loads((ROOT / "site.webmanifest").read_text(encoding="utf-8"))
    declared += [(i["src"], i["sizes"]) for i in manifest["icons"]]
    for href, size in sorted(set(declared)):
        f = ROOT / href.lstrip("/")
        if not f.is_file():
            errors.append(f"ícono: {href} no existe")
        elif f.suffix == ".png" and png_size(f.read_bytes()) != size:
            errors.append(f"ícono: {href} no mide {size}")
    return errors


def main():
    errors, titles, descs = [], {}, {}
    files = [f for f in ROOT.rglob("index.html") if not (set(f.relative_to(ROOT).parts) & SKIP) and f.parent != ROOT]
    files.append(ROOT / "404.html")
    errors += check_icons(files + [ROOT / "index.html", ROOT / "mobile.html"])
    n_idx = 0
    for f in files:
        rel = "/" + str(f.relative_to(ROOT)).replace("index.html", "")
        txt = f.read_text(encoding="utf-8")
        if 'http-equiv="refresh"' in txt:
            continue  # redirección
        p = P()
        p.feed(txt)
        noindex = "noindex" in p.meta.get("robots", "")
        if p.h1 != 1:
            errors.append(f"{rel}: {p.h1} etiquetas h1")
        if not p.canonical:
            errors.append(f"{rel}: sin canonical")
        if p.imgs_no_alt:
            errors.append(f"{rel}: {p.imgs_no_alt} imágenes sin alt")
        for blob in p.ld:
            try:
                json.loads(blob)
            except ValueError as ex:
                errors.append(f"{rel}: JSON-LD inválido ({ex})")
        for h in p.links:
            if h.startswith("/") and not h.startswith("//") and not target_exists(h):
                errors.append(f"{rel}: enlace roto {h}")
        if not noindex:
            n_idx += 1
            titles.setdefault(p.title, []).append(rel)
            descs.setdefault(p.meta.get("description", ""), []).append(rel)
            if not (10 <= len(p.title) <= 75):
                errors.append(f"{rel}: título de {len(p.title)} caracteres")
            if not (50 <= len(p.meta.get("description", "")) <= 170):
                errors.append(f"{rel}: descripción de {len(p.meta.get('description', ''))} caracteres")
    for t, rs in titles.items():
        if len(rs) > 1:
            errors.append(f"Título duplicado «{t}»: {', '.join(rs)}")
    for d, rs in descs.items():
        if len(rs) > 1:
            errors.append(f"Descripción duplicada: {', '.join(rs)}")
    sm = (ROOT / "sitemap.xml").read_text(encoding="utf-8")
    for loc in re.findall(r"<loc>https://isladelemuy\.cl(/[^<]*)</loc>", sm):
        if not target_exists(loc):
            errors.append(f"sitemap: {loc} no existe")
    for e in errors:
        print("✗", e)
    print(f"{len(files)} páginas revisadas ({n_idx} indexables) · {len(errors)} problemas")
    sys.exit(1 if errors else 0)


if __name__ == "__main__":
    main()
