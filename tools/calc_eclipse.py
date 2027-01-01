#!/usr/bin/env python3
"""Calcula el eclipse anular del 6 de febrero de 2027 para Isla Lemuy.

Escribe assets/data/eclipse-astro.js, de donde salen TODAS las horas, porcentajes y
posiciones del sitio (mapa, simulador, cuentas regresivas, páginas y .ics).

Método: efemérides JPL DE421 (Sol y Luna), rotación terrestre y Delta T de Skyfield,
observador topocéntrico sobre el elipsoide WGS84. Radio solar 696.000 km. Radio lunar
k = 0,2725076 para la fase parcial y k = 0,272281 para la anularidad, como hace la NASA.
No considera el relieve del borde lunar: el inicio y el fin del anillo pueden variar
algunos segundos.

Control: `--check` compara la línea central con la tabla de la NASA (F. Espenak),
https://eclipse.gsfc.nasa.gov/SEpath/SEpath2001/SE2027Feb06Apath.html

Uso (solo si cambian los lugares; el sitio no lo necesita para publicarse):
    pip install skyfield jplephem setuptools
    pip download --no-deps --no-binary :all: --no-build-isolation -d /tmp/de421 de421
    tar xzf /tmp/de421/de421-*.tar.gz -C /tmp/de421
    PYTHONPATH=/tmp/de421/de421-2008.1 python3 tools/calc_eclipse.py
"""
import datetime
import json
import math
import sys
from pathlib import Path

import de421
import numpy as np
from jplephem.ephem import Ephemeris
from skyfield.api import load, wgs84

sys.path.insert(0, str(Path(__file__).resolve().parent))
import lemuy_data  # noqa: E402

OUT = lemuy_data.DATA / "eclipse-astro.js"
C, R_SUN, R_EARTH = 299792.458, 696000.0, 6378.137
K_PEN, K_UMB = 0.2725076, 0.272281
BASE = datetime.datetime(2027, 2, 6, 13, 0, tzinfo=datetime.timezone.utc)  # 10:00 en Chile (UTC-3)
EPH = Ephemeris(de421)
TS = load.timescale(builtin=True)


def bodies(tdb):
    emb, moon, sun = (EPH.position(n, tdb).ravel() for n in ("earthmoon", "moon", "sun"))
    earth = emb - moon / (1 + EPH.EMRAT)
    return earth, earth + moon, sun


def look(site, sec, k):
    """Sol y Luna vistos desde site, sec segundos después de las 10:00 de Chile."""
    t = TS.utc(2027, 2, 6, 13, 0, sec)
    obs = bodies(t.tdb)[0] + site.at(t).position.km

    def ray(i):
        lt = 0.0
        for _ in range(4):  # tiempo de viaje de la luz
            v = bodies(t.tdb - lt / 86400)[i] - obs
            d = float(np.linalg.norm(v))
            lt = d / C
        return v / d, d
    (mu, md), (su, sd) = ray(1), ray(2)
    sep = math.atan2(np.linalg.norm(np.cross(mu, su)), float(mu @ su))
    rs, rm = math.asin(R_SUN / sd), math.asin(k * R_EARTH / md)
    rot = site.rotation_at(t)
    s, m = rot @ su, rot @ mu  # ejes: norte, este, cenit
    alt, az = math.atan2(s[2], math.hypot(s[0], s[1])), math.atan2(s[1], s[0]) % (2 * math.pi)
    right = np.array([-math.sin(az), math.cos(az), 0])
    up = np.array([-math.sin(alt) * math.cos(az), -math.sin(alt) * math.sin(az), math.cos(alt)])
    d = float(m @ s)
    return {"sep": sep, "rs": rs, "rm": rm, "alt": math.degrees(alt), "az": math.degrees(az),
            "x": float(m @ right) / d / rs, "y": float(m @ up) / d / rs}


def root(f, a, b):
    fa = f(a)
    for _ in range(36):
        m = (a + b) / 2
        if (f(m) > 0) == (fa > 0):
            a = m
        else:
            b = m
    return (a + b) / 2


def circumstances(lat, lon):
    site = wgs84.latlon(lat, lon)
    lo, hi = 5400.0, 8100.0
    for _ in range(45):
        a, b = lo + (hi - lo) / 3, hi - (hi - lo) / 3
        if look(site, a, K_PEN)["sep"] < look(site, b, K_PEN)["sep"]:
            hi = b
        else:
            lo = a
    mx = (lo + hi) / 2

    def outer(s):
        q = look(site, s, K_PEN)
        return q["sep"] - q["rs"] - q["rm"]

    def inner(s):
        q = look(site, s, K_UMB)
        return q["sep"] - (q["rs"] - q["rm"])
    return {"c1": root(outer, 0, mx), "c2": root(inner, mx - 900, mx) if inner(mx) < 0 else None, "max": mx,
            "c3": root(inner, mx, mx + 900) if inner(mx) < 0 else None, "c4": root(outer, mx, 14400), "at": look(site, mx, K_UMB)}


def iso(sec):
    return (BASE + datetime.timedelta(seconds=round(sec))).strftime("%Y-%m-%dT%H:%M:%SZ")


def label(sec):
    """Minuto del reloj en que ocurre (con 5 s de tolerancia, la incertidumbre del borde lunar)."""
    return (BASE + datetime.timedelta(hours=-3, seconds=sec + 5)).strftime("%H:%M")


def row(c):
    return {**{k: iso(c[k]) for k in ("c1", "c2", "max", "c3", "c4")}, "ring": round(c["c3"] - c["c2"]),
            "alt": round(c["at"]["alt"], 1), "az": round(c["at"]["az"], 1)}


def check():
    # Tabla de la NASA, 14:52 UT: línea central, duración 7 min 28,6 s, altura 50°, acimut 57°
    c = circumstances(-(43 + 33.7 / 60), -(73 + 40 / 60))
    dur = c["c3"] - c["c2"]
    print(f"Línea central 14:52 UT: máximo {iso(c['max'])}, duración {dur:.1f} s (NASA 448,6), "
          f"altura {c['at']['alt']:.1f}° (NASA 50), acimut {c['at']['az']:.1f}° (NASA 57)")
    if abs(dur - 448.6) > 2 or abs(c["at"]["alt"] - 50) > 1:
        raise SystemExit("No coincide con la NASA")


def main():
    check()
    if "--check" in sys.argv:
        return
    data = lemuy_data.all_data()
    by_id = {p["id"]: p for p in data["places"]}
    cfg = data["eclipse"]
    ref = by_id[cfg["reference"]]
    c = circumstances(ref["lat"], ref["lon"])
    site = wgs84.latlon(ref["lat"], ref["lon"])
    path = []
    for m in range(15, 221, 5):
        q = look(site, m * 60, K_UMB)
        path.append([m, round(q["x"], 4), round(q["y"], 4), round(q["alt"], 2), round(q["az"], 2)])
    ratio = c["at"]["rm"] / c["at"]["rs"]
    out = {"reference": ref["name"], "lat": ref["lat"], "lon": ref["lon"], **row(c), "labels": {k: label(c[k]) for k in ("c1", "c2", "max", "c3", "c4")},
           "ratio": round(ratio, 4),
           "coverage": round(ratio ** 2 * 100, 1), "path": path,
           "localities": [{"name": n, **row(circumstances(by_id[i]["lat"], by_id[i]["lon"]))} for n, i in cfg["localities"]],
           "cities": [{"name": n, "ring": round(k["c3"] - k["c2"]) if k["c2"] else 0} for n, k in ((n, circumstances(la, lo)) for n, la, lo in cfg["cities"])],
           "spots": {s["id"]: row(circumstances(by_id[s["id"]]["lat"], by_id[s["id"]]["lon"])) for s in cfg["spots"]}}
    body = json.dumps(out, ensure_ascii=False, separators=(", ", ": ")).replace('"localities"', '\n "localities"').replace('"path"', '\n "path"').replace('{"name"', '\n  {"name"').replace('"spots"', '\n "spots"').replace('"cities"', '\n "cities"')
    OUT.write_text("// GENERADO por tools/calc_eclipse.py. No editar a mano.\n"
                   "// Horas en UTC (Chile continental es UTC-3 en febrero). path: [minutos desde las 10:00 de Chile,\n"
                   "// Luna a la derecha y arriba del centro del Sol en radios solares, altura y acimut del Sol en grados].\n"
                   "// ring: segundos de anularidad. ratio: radio aparente de la Luna / radio aparente del Sol.\n"
                   "var LEMUY = window.LEMUY = window.LEMUY || {};\nLEMUY.eclipseAstro = /*JSON*/" + body + "/*FIN*/;\n", encoding="utf-8")
    print(f"{OUT.name}: máximo en {ref['name']} {out['max']}, anillo de {out['ring']} s, {out['coverage']} % cubierto")


if __name__ == "__main__":
    main()
