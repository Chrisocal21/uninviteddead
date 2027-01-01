"""Bake the SR 20 travel flyover from public-domain TIGER and USDA NAIP.

Run `python tools/map/drive.py tools/trace/photo/survey` from the repo root.
The downloads are cached in that folder. Coordinates match fetch.py and places.ts.
"""
import io
import json
import math
import sys
import urllib.error
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from PIL import Image

from fetch import E, N, LAT, LON, NAIP, PLACE, get
from region import ROADS

BOUNDS = (-1800, -2000, 13300, 9000)  # west, north, east, south
GATE = (1364, 675.7)  # where the highway leaves Concrete: GATES in game/src/world/places.ts
GATES = ((788, 522.5), (10312, 5699))  # Concrete east, Rockport west, in global map metres
PC = 'https://planetarycomputer.microsoft.com/api'


def nearest(points, target):
    """Project a gate onto its nearest highway segment."""
    best = (math.inf, 0, target)
    for i, ((x, z), (xx, zz)) in enumerate(zip(points, points[1:])):
        dx, dz = xx - x, zz - z
        length = dx * dx + dz * dz
        if not length:
            continue
        t = min(1, max(0, ((target[0] - x) * dx + (target[1] - z) * dz) / length))
        at = (x + dx * t, z + dz * t)
        best = min(best, (math.dist(at, target), i, at))
    return best


def crop(paths):
    """Keep the single SR 20 path between the two playable map edges."""
    candidates = []
    for path in paths:
        points = [(x - E, N - y) for x, y in path]
        a, b = (nearest(points, gate) for gate in GATES)
        if a[1] > b[1]:
            points.reverse()
            a, b = (nearest(points, gate) for gate in GATES)
        candidates.append((a[0] + b[0], [a[2], *points[a[1] + 1:b[1] + 1], b[2]]))
    error, points = min(candidates)
    if error > 70:
        raise ValueError(f'SR 20 does not match the gates within 70 m ({error:.0f} m total)')
    return [[round(x, 1), round(z, 1)] for x, z in points]


def photo(cache):
    """Use the same NAIP tile service as the trace page, with the National Map as a fallback."""
    cached = cache / 'sr20-naip.webp'
    if cached.exists():
        return Image.open(cached).convert('RGB')
    w, n, e, s = BOUNDS
    catalog = json.loads(get(PC + '/stac/v1/search', dict(collections='naip', limit=100,
        bbox=f'{LON - 0.04},{LAT - 0.09},{LON + 0.19},{LAT + 0.027}')))['features']
    year = max(f['properties']['naip:year'] for f in catalog)
    sheets = [f['id'] for f in catalog if f['properties']['naip:year'] == year]
    size = 1510, 1100

    def tile(at):
        col, row = at
        left, top = E + w + (e - w) * col / 2, N - n - (s - n) * row / 2
        box = f'{left},{top - (s - n) / 2},{left + (e - w) / 2},{top}'
        im = Image.new('RGBA', size)
        for sheet in sheets:
            url = f'{PC}/data/v1/item/bbox/{box}/{size[0]}x{size[1]}.png'
            try:
                data = get(url, dict(collection='naip', item=sheet, assets='image', asset_bidx='image|1,2,3',
                    coord_crs='epsg:26910', dst_crs='epsg:26910'))
            except urllib.error.HTTPError as error:
                if error.code not in (400, 404, 500):
                    raise
                continue
            im.alpha_composite(Image.open(io.BytesIO(data)).convert('RGBA'))
        if im.getchannel('A').getextrema()[0] == 0:
            data = get(NAIP + '/exportImage', dict(bbox=box, bboxSR=26910, imageSR=26910, f='image',
                size=f'{size[0]},{size[1]}', format='jpg', bandIds='0,1,2'))
            base = Image.open(io.BytesIO(data)).convert('RGBA')
            base.alpha_composite(im); im = base
        return at, im.convert('RGB')

    out = Image.new('RGB', (size[0] * 2, size[1] * 2))
    with ThreadPoolExecutor(4) as pool:
        for (col, row), image in pool.map(tile, [(x, z) for x in range(2) for z in range(2)]):
            out.paste(image, (size[0] * col, size[1] * row))
    out.save(cached, lossless=True)
    return out


def bake(cache):
    if PLACE != 'concrete':
        raise ValueError('Run with UD_PLACE unset so the route uses the same origin as the region map')
    cache.mkdir(parents=True, exist_ok=True)
    w, n, e, s = BOUNDS
    box = f'{E + w},{N - s},{E + e},{N - n}'

    def fetch(file, url, query):
        target = cache / file
        if not target.exists():
            target.write_bytes(get(url, query))
        return target

    road = fetch('sr20-tiger-6.json', ROADS + '/6/query', dict(geometry=box,
        geometryType='esriGeometryEnvelope', inSR=26910, outSR=26910, spatialRel='esriSpatialRelIntersects',
        where='1=1', outFields='*', returnGeometry='true', f='json'))
    rows = json.loads(road.read_bytes())['features']
    path = crop([p for row in rows if row['attributes']['NAME'] == 'State Rte 20' for p in row['geometry']['paths']])
    root = Path(__file__).resolve().parents[2] / 'game'
    path = [list(GATE)] + path[next(i for i, p in enumerate(path) if p[0] > GATE[0] + 36):]   # the town's own highway goes as far as its gate
    data = {'bounds': BOUNDS, 'points': path}
    (root / 'src/travel/sr20.json').write_text(json.dumps(data, separators=(',', ':')) + '\n', encoding='utf-8')
    print(f'SR 20: {len(path)} points, {sum(math.dist(a, b) for a, b in zip(path, path[1:])) / 1000:.2f} km', flush=True)
    image = photo(cache)
    image.thumbnail((2500, 1850), Image.Resampling.LANCZOS)
    image.save(root / 'public/assets/map/sr20.webp', quality=76, method=6)


if __name__ == '__main__':
    bake(Path(sys.argv[1]))
