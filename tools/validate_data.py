#!/usr/bin/env python3
"""Valida los datos centralizados de assets/data antes de publicar.

Revisa:
  - lugares: ids y slugs únicos, categorías y sectores conocidos, coordenadas
    dentro del mapa, enlaces y teléfonos con formato válido, fechas AAAA-MM-DD;
  - fotos: referencias a lugares y fotos existentes, atribución de cada foto;
  - barcazas: horarios (HH:MM, rangos), naves, tarifas y avisos con fuente;
  - buscador, rutas turísticas e insignias: referencias a categorías/lugares;
  - calendario: fechas válidas y en orden, lugares y sectores existentes.

Sale con código 1 si hay errores. Las "advertencias" no bloquean y sirven como
lista de datos turísticos pendientes de verificar.

Uso:  python3 tools/validate_data.py [--pendientes]
"""
import datetime
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import lemuy_data  # noqa: E402

# Límites del mapa (TILE_META de index.html / mobile.html)
LAT_N, LAT_S, LON_W, LON_E = -42.548, -42.724, -73.758, -73.496
URL_RE = re.compile(r"^https?://[^\s]+$")
DATE_RE = re.compile(r"^\d{4}-\d{2}(-\d{2})?$")
TIME_RE = re.compile(r"^([01]\d|2[0-3]):[0-5]\d$")
PHONE_RE = re.compile(r"^(\+?56\s?)?[\d\s()-]{3,16}$")
OPTIONAL_TEXT = ["history", "hours", "prices", "duration", "difficulty", "parking", "accessibility"]

errors, warnings, pending = [], [], []


def err(msg):
    errors.append(msg)


def warn(msg):
    warnings.append(msg)


def main():
    d = lemuy_data.all_data()
    places = d.get("places", [])
    groups = d.get("categoryGroups", [])
    sectors = d.get("sectors", [])
    photos = d.get("photos", {})
    ferry = d.get("ferry", {})
    intents = d.get("searchIntents", [])
    tours = d.get("tours", [])
    badges = d.get("badges", [])

    cats = {c["id"]: c for g in groups for c in g["items"]}
    sector_ids = {s["id"] for s in sectors}
    ids = {}
    slugs = {}

    # ------------------------------------------------------------- categorías
    for c in cats.values():
        for k in ("id", "name", "color", "svg", "short", "kind", "label"):
            if not c.get(k):
                err(f"categoría {c.get('id')}: falta '{k}'")
        if c.get("kind") not in ("turismo", "servicio", "emergencia", "transporte"):
            err(f"categoría {c['id']}: kind desconocido '{c.get('kind')}'")
    seen = set()
    for s in sectors:
        if s["id"] in seen:
            err(f"sector duplicado: {s['id']}")
        seen.add(s["id"])
        if not re.fullmatch(r"[a-z0-9-]+", s.get("slug", "")):
            err(f"sector {s['id']}: slug inválido")

    # ---------------------------------------------------------------- lugares
    for p in places:
        pid = p.get("id")
        tag = f"lugar {pid}"
        for k in ("id", "cat", "name", "lat", "lon", "sector"):
            if p.get(k) in (None, ""):
                err(f"{tag}: falta '{k}'")
        if pid in ids:
            err(f"{tag}: id duplicado")
        ids[pid] = p
        slug = p.get("slug") or lemuy_data.slugify(p.get("name", ""))
        if slug in slugs:
            warn(f"{tag}: el nombre genera el mismo slug que {slugs[slug]} ('{slug}'); agrega un campo slug distinto si tendrá página propia")
        slugs.setdefault(slug, pid)
        if p.get("cat") not in cats:
            err(f"{tag}: categoría desconocida '{p.get('cat')}'")
        if p.get("sector") not in sector_ids:
            err(f"{tag}: sector desconocido '{p.get('sector')}'")
        lat, lon = p.get("lat"), p.get("lon")
        if not isinstance(lat, (int, float)) or not isinstance(lon, (int, float)):
            err(f"{tag}: lat/lon deben ser números")
        elif not (LAT_S <= lat <= LAT_N and LON_W <= lon <= LON_E):
            err(f"{tag}: coordenadas fuera del mapa ({lat}, {lon})")
        for k in ("gmap", "web"):
            if p.get(k) and not URL_RE.match(p[k]):
                err(f"{tag}: '{k}' no es un enlace válido")
        for s in p.get("social", []) or []:
            if not URL_RE.match(s.get("url", "") if isinstance(s, dict) else str(s)):
                err(f"{tag}: red social sin enlace válido")
        for k in ("phone", "whatsapp"):
            if p.get(k) and not PHONE_RE.match(str(p[k])):
                err(f"{tag}: '{k}' con formato raro: {p[k]}")
        if p.get("verifiedAt") and not DATE_RE.match(p["verifiedAt"]):
            err(f"{tag}: verifiedAt debe ser AAAA-MM o AAAA-MM-DD")
        if p.get("services") is not None and not isinstance(p["services"], list):
            err(f"{tag}: services debe ser una lista")
        for k in OPTIONAL_TEXT:
            if k in p and not isinstance(p[k], str):
                err(f"{tag}: '{k}' debe ser texto")
        # Pendientes (no bloquean): datos turísticos que faltan
        cat = cats.get(p.get("cat"), {})
        if cat.get("kind") == "turismo":
            faltan = []
            if not p.get("desc") or p["desc"].startswith("Local registrado"):
                faltan.append("descripción")
            if p.get("cat") in ("restaurantes", "cabanas", "campings") and not p.get("phone"):
                faltan.append("teléfono")
            if p.get("cat") in ("restaurantes", "cabanas", "campings") and not p.get("hours"):
                faltan.append("horario")
            if pid not in photos.get("byPlace", {}):
                faltan.append("foto con licencia")
            if not p.get("verifiedAt"):
                faltan.append("fecha de verificación")
            if faltan:
                pending.append(f"{p.get('name')} ({p.get('sector')}): {', '.join(faltan)}")

    # Lugares casi en el mismo punto (posible duplicado)
    pl = list(places)
    for i in range(len(pl)):
        for j in range(i + 1, len(pl)):
            a, b = pl[i], pl[j]
            if abs(a["lat"] - b["lat"]) < 0.00005 and abs(a["lon"] - b["lon"]) < 0.00007 and a["cat"] == b["cat"]:
                warn(f"lugares {a['id']} y {b['id']} están a menos de 6 m y son de la misma categoría: ¿duplicado?")

    # ------------------------------------------------------------------ fotos
    pool, credits = photos.get("pool", {}), photos.get("credits", {})
    for k, url in pool.items():
        if not URL_RE.match(url):
            err(f"foto {k}: URL inválida")
        if k not in credits:
            err(f"foto {k}: falta atribución (autor, licencia, enlace) en credits")
    for k, c in credits.items():
        if not (isinstance(c, list) and len(c) >= 3 and c[0] and c[1] and URL_RE.match(c[2])):
            err(f"atribución {k}: debe ser [autor, licencia, URL]")
    for pid, v in photos.get("byPlace", {}).items():
        if pid not in ids:
            err(f"foto asignada a lugar inexistente: {pid}")
        if v[0] not in pool:
            err(f"lugar {pid}: foto '{v[0]}' no existe en pool")
    for k, _cap in photos.get("ferryBoats", []):
        if k not in pool:
            err(f"barcaza: foto '{k}' no existe en pool")

    # --------------------------------------------------------------- barcazas
    if ferry:
        boat_ids = {b["id"] for b in ferry.get("boats", [])}
        for t in ferry.get("terminals", {}).values():
            if t.get("placeId") not in ids:
                err(f"barcazas: terminal apunta a lugar inexistente {t.get('placeId')}")
        for n in ferry.get("naves", []):
            if n.get("boatId") not in boat_ids:
                err(f"barcazas {n.get('id')}: boatId desconocido")
            for r in n.get("rules", []):
                if r.get("dir") not in ("lemuy", "chiloe"):
                    err(f"barcazas {n['id']}: dir debe ser 'lemuy' o 'chiloe'")
                if "at" in r:
                    for t in r["at"]:
                        if not TIME_RE.match(t):
                            err(f"barcazas {n['id']}: hora inválida {t}")
                else:
                    if not (TIME_RE.match(r.get("from", "")) and TIME_RE.match(r.get("to", ""))):
                        err(f"barcazas {n['id']}: from/to inválidos")
                    elif r["from"] > r["to"]:
                        err(f"barcazas {n['id']}: from posterior a to ({r['from']} > {r['to']})")
                    if not isinstance(r.get("every"), int) or r["every"] <= 0:
                        err(f"barcazas {n['id']}: every debe ser un entero > 0")
        for t in ferry.get("tariffs", {}).get("items", []):
            if not isinstance(t.get("price"), int) or t["price"] < 0:
                err(f"tarifa {t.get('id')}: price debe ser un entero en pesos (0 = gratis)")
        for k in ("schedule", "tariffs"):
            meta = ferry.get(k, {})
            if not meta.get("source") or not URL_RE.match(meta["source"]):
                err(f"barcazas.{k}: falta fuente (source)")
            if not DATE_RE.match(meta.get("verifiedAt", "")):
                err(f"barcazas.{k}: verifiedAt debe ser AAAA-MM o AAAA-MM-DD")
        if ferry.get("tariffs", {}).get("status") != "confirmado":
            pending.append("Tarifas de barcaza: confirmar valores vigentes con Transportes Puelche (hoy marcadas como referenciales)")
        if ferry.get("schedule", {}).get("status") == "programado":
            pending.append("Horario de barcazas: es el itinerario programado; no hay fuente oficial en tiempo real conectada")
        for n in ferry.get("notices", []):
            for k in ("text", "source", "date"):
                if not n.get(k):
                    err(f"aviso de barcaza sin '{k}': solo se publican avisos con fuente oficial verificable")

    # ---------------------------------------------------------------- buscador
    for it in intents:
        for c in it.get("cats", []):
            if c not in cats:
                err(f"buscador '{it['id']}': categoría desconocida {c}")
        for pid in it.get("places", []):
            if pid not in ids:
                err(f"buscador '{it['id']}': lugar desconocido {pid}")
        if not it.get("terms"):
            err(f"buscador '{it['id']}': sin palabras")

    # ------------------------------------------------------ rutas turísticas
    tour_ids = set()
    for t in tours:
        tag = f"ruta {t.get('id')}"
        if t.get("id") in tour_ids:
            err(f"{tag}: id duplicado")
        tour_ids.add(t.get("id"))
        for k in ("id", "slug", "name", "summary", "stops"):
            if not t.get(k):
                err(f"{tag}: falta '{k}'")
        if t.get("img"):
            if not (Path(__file__).resolve().parent.parent / t["img"].lstrip("/")).exists() or not t.get("imgCredit"):
                err(f"{tag}: la foto propia no existe o falta 'imgCredit'")
        elif t.get("photo") not in d.get("photos", {}).get("pool", {}):
            err(f"{tag}: necesita 'img' o una clave 'photo' de photos.js")
        if not t.get("caption"):
            err(f"{tag}: falta 'caption' (qué muestra la foto)")
        if len(t.get("stops", [])) < 2:
            err(f"{tag}: necesita al menos 2 paradas")
        for pid in t.get("stops", []):
            if pid not in ids:
                err(f"{tag}: parada inexistente {pid}")
            elif ids[pid].get("sensitive"):
                warn(f"{tag}: incluye un lugar sensible ({pid})")

    # -------------------------------------------------- calendario de actividades
    ev_ids, prev = set(), ""
    for x in d.get("events", {}).get("items", []):
        tag = f"actividad {x.get('id')}"
        if x.get("id") in ev_ids:
            err(f"{tag}: id duplicado")
        ev_ids.add(x.get("id"))
        for k in ("id", "name", "start", "organizer"):
            if not x.get(k):
                err(f"{tag}: falta '{k}'")
        for k in ("start", "end"):
            if x.get(k):
                try:
                    datetime.date.fromisoformat(x[k])
                except ValueError:
                    err(f"{tag}: {k} debe ser AAAA-MM-DD")
        if x.get("end") and x["end"] <= x.get("start", ""):
            err(f"{tag}: end debe ser posterior a start")
        if x.get("start", "") < prev:
            err(f"{tag}: las actividades van ordenadas por fecha")
        prev = x.get("start", "")
        if x.get("placeId") and x["placeId"] not in ids:
            err(f"{tag}: lugar desconocido {x['placeId']}")
        if x.get("sector") and x["sector"] not in sector_ids:
            err(f"{tag}: sector desconocido {x['sector']}")
        if x.get("type") not in ("gastronomia", "tradicion", "musica", "deporte"):
            err(f"{tag}: type desconocido {x.get('type')}")
        root = Path(__file__).resolve().parent.parent
        if x.get("img"):
            if not (root / x["img"].lstrip("/")).is_file():
                err(f"{tag}: no existe la imagen {x['img']}")
        elif x.get("photo"):
            if x["photo"] not in photos.get("pool", {}) or not x.get("caption"):
                err(f"{tag}: photo debe existir en photos.js y llevar caption")
        elif not x.get("art") or not (root / "assets" / "ilustraciones" / f"{x['art']}.svg").is_file():
            err(f"{tag}: necesita img, photo o art (ilustración existente)")
        if not x.get("place"):
            pending.append(f"{x.get('name')}: lugar de la actividad")

    # --------------------------------------------------------------- insignias
    for b in badges:
        tag = f"insignia {b.get('id')}"
        r = b.get("rule", {})
        for k in ("id", "name", "how", "rule"):
            if not b.get(k):
                err(f"{tag}: falta '{k}'")
        for pid in r.get("places", []):
            if pid not in ids:
                err(f"{tag}: lugar inexistente {pid}")
            elif ids[pid].get("sensitive") or cats.get(ids[pid]["cat"], {}).get("kind") != "turismo":
                err(f"{tag}: no se puede exigir un lugar sensible o de servicio ({pid})")
        for c in r.get("cats", []):
            if c not in cats:
                err(f"{tag}: categoría desconocida {c}")
        if r.get("tour") and r["tour"] not in tour_ids:
            err(f"{tag}: ruta desconocida {r['tour']}")
        if r.get("sector") and r["sector"] not in sector_ids:
            err(f"{tag}: sector desconocido {r['sector']}")

    # ------------------------------------------------- vista general del mapa
    levels = d.get("mapLevels", {})
    for pid in levels.get("emblems", []) + levels.get("highlights", []):
        if pid not in ids:
            err(f"map-levels.js: lugar inexistente {pid}")
    for s in levels.get("towns", []):
        if s["sector"] not in sector_ids:
            err(f"map-levels.js: sector desconocido {s['sector']}")

    # ------------------------------------------------------------- eclipse 2027
    ecl, astro = d.get("eclipse", {}), d.get("eclipseAstro", {})
    for s in ecl.get("spots", []):
        if s["id"] not in ids:
            err(f"eclipse.js: lugar inexistente {s['id']}")
        if s["id"] not in astro.get("spots", {}):
            err(f"eclipse-astro.js: falta calcular {s['id']} (python3 tools/calc_eclipse.py)")
        if s.get("access") not in ("publico", "confirmar", "recinto"):
            err(f"eclipse.js: acceso desconocido en {s['id']}")
    for o in ecl.get("official", []):
        if o["id"] not in ids or not str(o.get("source", "")).startswith("http"):
            err(f"eclipse.js: el punto oficial {o['id']} necesita un lugar existente y su fuente")

    print(f"Lugares: {len(places)} · Categorías: {len(cats)} · Sectores: {len(sectors)} · "
          f"Fotos: {len(pool)} · Rutas: {len(tours)} · Insignias: {len(badges)}")
    for w in warnings:
        print("ADVERTENCIA:", w)
    for e in errors:
        print("ERROR:", e)
    if "--pendientes" in sys.argv:
        print(f"\nDatos turísticos pendientes de verificar ({len(pending)}):")
        for p in pending:
            print(" -", p)
    print("\nOK: datos válidos." if not errors else f"\n{len(errors)} error(es).")
    return 1 if errors else 0


if __name__ == "__main__":
    sys.exit(main())
