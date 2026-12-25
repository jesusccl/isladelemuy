#!/usr/bin/env python3
"""Pinta el relieve del mapa (assets/terrain-*.webp) y calcula dónde van los
adornos (assets/data/map-art.js: árboles y trazos de oleaje).

La geometría no cambia: la costa sale de VEC.coast (index.html) y el relieve de
tools/src/relieve-base-3600.webp. Aquí solo se decide el color: bosque nativo y
pradera en tierra, y franjas de profundidad en el mar, como en una carta náutica.

Uso:  python3 tools/build_terrain.py     (requiere pillow, numpy y scipy)
Después, sube el número ?v= de terrain-*.webp y map-art.js en index.html y mobile.html.
"""
import json
import pathlib
import re

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as ndi

ROOT = pathlib.Path(__file__).resolve().parent.parent
W, H = 3600, 3288
SEA = (45, 98, 118)            # Igual a SEA.day en assets/js/map-fx.js
SHELF = [(14, (142, 184, 176)), (34, (98, 152, 155)), (66, (68, 124, 138)), (112, (54, 109, 127))]
# Rampa de tierra: de quebrada con bosque a pradera iluminada
LAND = [(0.00, (38, 58, 46)), (0.28, (74, 101, 70)), (0.52, (111, 134, 87)), (0.76, (152, 163, 110)), (1.00, (196, 193, 146))]


def ramp(t, stops):
    xs = [s[0] for s in stops]
    return np.stack([np.interp(t, xs, [s[1][k] for s in stops]) for k in range(3)], -1)


def polygon_mask(points, scale=2):
    im = Image.new('L', (W * scale, H * scale))
    ImageDraw.Draw(im).polygon([v * scale for v in points], fill=255)
    return np.asarray(im.resize((W, H), Image.BOX), np.float32) / 255


def main():
    html = (ROOT / 'index.html').read_text()
    vec = json.loads(html.split('const VEC = ', 1)[1].split(';\n', 1)[0])
    base = np.asarray(Image.open(ROOT / 'tools/src/relieve-base-3600.webp').convert('RGB'), np.float32)
    island = polygon_mask(vec['coast'])
    # Chiloé (Huicha) no tiene costa vectorial: se separa del mar por color.
    green = np.clip((26 - (base[..., 2] - base[..., 1])) / 46, 0, 1)
    main_land = np.where(island > 0, 0, green)
    near = ndi.binary_dilation(island > 0, iterations=9)
    main_land[near] = 0
    lab, n = ndi.label(main_land > 0.3)
    keep = 1 + int(np.argmax(ndi.sum(np.ones_like(lab), lab, range(1, n + 1))))
    main_land *= ndi.gaussian_filter((lab == keep).astype(np.float32), 5) > 0.05
    land = np.clip(island + main_land, 0, 1)

    # Mar: franjas de profundidad con borde apenas suavizado
    solid = (island > 0.5) | (main_land > 0.75)
    dist = ndi.gaussian_filter(ndi.distance_transform_edt(~solid).astype(np.float32), 3)
    sea = np.empty_like(base)
    sea[:] = SEA
    for d, col in reversed(SHELF):
        a = np.clip((d - dist) / 5 + 0.5, 0, 1)[..., None]
        sea = sea * (1 - a) + np.array(col, np.float32) * a
    # El fondo de la página es SEA liso: las franjas se apagan hacia el borde de la imagen
    yy, xx = np.mgrid[0:H, 0:W]
    edge = np.clip(np.minimum.reduce([xx, yy, W - 1 - xx, H - 1 - yy]) / 160, 0, 1)[..., None]
    sea = sea * edge + np.array(SEA, np.float32) * (1 - edge)
    # Volumen: la isla proyecta una sombra corta hacia el sur
    for dy, a in ((16, .16), (10, .2), (5, .26)):
        sh = ndi.gaussian_filter(np.roll(np.roll(island, dy, 0), dy // 2, 1), 2) * a
        sea = sea * (1 - sh[..., None]) + np.array((18, 44, 52), np.float32) * sh[..., None]

    # Tierra: luminancia del relieve original, con más contraste local
    lum = base @ np.array([.3, .59, .11], np.float32)
    ref = land > 0.9
    wide = ndi.gaussian_filter(np.where(ref, lum, 0), 60) / np.maximum(ndi.gaussian_filter(ref.astype(np.float32), 60), 1e-3)
    t = 0.56 + (lum - wide) / 74 + (wide - wide[ref].mean()) / 60
    ground = ramp(np.clip(t, 0, 1), LAND)
    # Playa: filo claro junto al agua
    inner = ndi.distance_transform_edt(island > 0.5)
    beach = (np.clip((7 - inner) / 4, 0, 1) * (island > 0))[..., None] * .8
    ground = ground * (1 - beach) + np.array((216, 203, 164), np.float32) * beach

    out = sea * (1 - land[..., None]) + ground * land[..., None]
    img = Image.fromarray(np.clip(out + .5, 0, 255).astype(np.uint8))
    img.save(ROOT / 'assets/terrain-3600.webp', quality=74, method=6)
    img.resize((1800, 1644), Image.LANCZOS).save(ROOT / 'assets/terrain-1800.webp', quality=74, method=6)

    # Árboles: en las zonas de bosque (oscuras), lejos de caminos, casas, lagunas y lugares
    busy = Image.new('L', (W, H))
    d = ImageDraw.Draw(busy)
    pts = lambda a: [(a[i], a[i + 1]) for i in range(0, len(a) - 1, 2)]
    for level in vec['roads']:
        for r in level:
            d.line(pts(r), fill=255, width=34)
    for k in ('lakes', 'bldgs', 'urban'):
        for poly in vec[k]:
            if len(poly) >= 6:
                d.polygon(pts(poly), fill=255, outline=255, width=16)
    places = (ROOT / 'assets/data/places.js').read_text()
    m = json.loads(re.search(r'const TILE_META = (\{.*?\});', html).group(1))
    for lat, lon in re.findall(r'"lat":\s*(-?[\d.]+),\s*"lon":\s*(-?[\d.]+)', places):
        n14 = 2 ** 14
        x = ((float(lon) + 180) / 360 * n14 - m['x0']) / (m['x1'] - m['x0']) * W
        y = ((1 - np.arcsinh(np.tan(np.radians(float(lat)))) / np.pi) / 2 * n14 - m['y0']) / (m['y1'] - m['y0']) * H
        d.ellipse([x - 60, y - 70, x + 60, y + 40], fill=255)
    ok = (np.asarray(busy) == 0) & (inner > 24)
    rng = np.random.default_rng(7)
    dark = ndi.gaussian_filter(t, 14)
    trees, taken = [], np.zeros((H // 20 + 2, W // 20 + 2), bool)
    order = rng.permutation(W * H)[:400000]
    for i in order:
        y, x = divmod(int(i), W)
        if not ok[y, x] or rng.random() > np.clip((0.6 - dark[y, x]) * 3.2, 0.015, 1):
            continue
        c = (y // 20, x // 20)
        if taken[max(0, c[0] - 1):c[0] + 2, max(0, c[1] - 1):c[1] + 2].any():
            continue
        taken[c] = True
        trees.append((y, x, int(rng.integers(0, 3))))
        if len(trees) >= 900:
            break
    trees.sort()
    # Oleaje: trazos sueltos en mar abierto; los primeros bastan para la vista general
    waves = []
    while len(waves) < 1500:
        x, y = int(rng.integers(-900, 4500)), int(rng.integers(-1700, 5000))
        inside = 0 <= x < W and 0 <= y < H
        if inside and (dist[y, x] < 70 or land[y, x] > 0.02):
            continue
        if x < 330 and y > 1500:
            continue
        gap = 150 if len(waves) < 260 else 34
        if any(abs(x - a) < gap and abs(y - b) < gap * .7 for a, b in waves):
            continue
        waves.append((x, y))
    flat = lambda rows: ','.join(str(v) for r in rows for v in r)
    (ROOT / 'assets/data/map-art.js').write_text(
        '// Generado por tools/build_terrain.py: no editar a mano. Coordenadas en el sistema de 3600 px.\n'
        '// trees: [x, y, especie]…   waves: [x, y]… (los primeros se ven en la vista general)\n'
        'var LEMUY = window.LEMUY = window.LEMUY || {};\n'
        f'LEMUY.mapArt = {{ trees: [{flat((x, y, k) for y, x, k in trees)}],\n  waves: [{flat(waves)}] }};\n')
    print(f'{len(trees)} árboles, {len(waves)} trazos de oleaje')


if __name__ == '__main__':
    main()
