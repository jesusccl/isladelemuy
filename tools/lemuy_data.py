"""Lectura de los datos centralizados de assets/data/*.js desde Python.

Cada archivo de datos contiene bloques JSON entre los marcadores /*JSON*/ y /*FIN*/,
asignados a LEMUY.<nombre>. Este módulo los devuelve como objetos de Python.
"""
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "assets" / "data"


def load(filename):
    """Devuelve {nombre: valor} con cada bloque LEMUY.<nombre> = /*JSON*/...;/*FIN*/ del archivo."""
    src = (DATA / filename).read_text(encoding="utf-8")
    out = {}
    for m in re.finditer(r"LEMUY\.(\w+)\s*=\s*/\*JSON\*/(.*?)/\*FIN\*/", src, re.S):
        try:
            out[m.group(1)] = json.loads(m.group(2))
        except json.JSONDecodeError as exc:
            raise SystemExit(f"{filename}: LEMUY.{m.group(1)} no es JSON válido: {exc}")
    return out


def all_data():
    d = {}
    for f in sorted(DATA.glob("*.js")):
        d.update(load(f.name))
    return d


def slugify(text):
    import unicodedata
    t = unicodedata.normalize("NFD", str(text).lower())
    t = "".join(c for c in t if unicodedata.category(c) != "Mn")
    return re.sub(r"[^a-z0-9]+", "-", t).strip("-")
