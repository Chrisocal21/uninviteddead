"""Draws the land far around the first square, for the "where it could grow" view of the map.

  python tools/map/region.py <folder for the downloads> <picture to write>

Land: USGS 3D Elevation Program. River: USGS 3DHP. Highways: US Census TIGER. All public domain. UTM zone 10N, like fetch.py.
"""
import json, math, sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage
from fetch import DEM, HYDRO, E, N, get, utm10

WEST, EAST, NORTH, SOUTH = -135000, 115000, -48000, 78000   # metres from the middle of the first square; z is south
W, H = 3000, 1512
BOX = f'{E + WEST},{N - SOUTH},{E + EAST},{N - NORTH}'
ROADS = 'https://tigerweb.geo.census.gov/arcgis/rest/services/TIGERweb/Transportation/MapServer'


def lines(url, where):
    out, at = [], 0
    while True:
        j = json.loads(get(url + '/query', dict(geometry=BOX, geometryType='esriGeometryEnvelope', inSR=26910, outSR=26910, spatialRel='esriSpatialRelIntersects', where=where,
                                                outFields='', returnGeometry='true', maxAllowableOffset=60, resultOffset=at, f='json')))
        if 'error' in j:
            raise RuntimeError(j['error'])
        out += [p for f in j['features'] for p in f['geometry']['paths']]
        if not j.get('exceededTransferLimit') or not j['features']:
            return json.dumps(out).encode()
        at += len(j['features'])


TILE = 500
TILES = [(c, r) for r in range(math.ceil(H / TILE)) for c in range(W // TILE)]


def tile(c, r):
    """Nearest point, not blended: the server times out on some of these otherwise."""
    m = (EAST - WEST) / W; x0, z0, h = WEST + c * TILE * m, NORTH + r * TILE * m, min(TILE, H - r * TILE)
    return get(DEM + '/exportImage', dict(bbox=f'{E + x0},{N - z0 - h * m},{E + x0 + TILE * m},{N - z0}', bboxSR=26910, imageSR=26910, size=f'{TILE},{h}', format='tiff', f='image', pixelType='F32', interpolation='RSP_NearestNeighbor'))


JOBS = {
    'skagit.json': lambda: lines(HYDRO + '/50', "gnisidlabel='Skagit River'"),
    'roads1.json': lambda: lines(ROADS + '/2', '1=1'),
    'roads2.json': lambda: lines(ROADS + '/6', '1=1'),
}


JOBS |= {f'land_{c}_{r}.tif': (lambda c=c, r=r: tile(c, r)) for c, r in TILES}


def fetch(folder):
    def run(name):
        f = folder / name
        if f.exists():
            return name, 'already here'
        try:
            data = JOBS[name]()
        except Exception as e:
            return name, f'FAILED {e!r}'[:300]
        f.write_bytes(data); return name, f'{len(data):,} bytes'
    with ThreadPoolExecutor(4) as ex:
        for r in ex.map(run, JOBS):
            print(*r)


def heights(f):
    """The server leaves out blocks that are all sea, and Pillow then reads the rest into the wrong places. So block by block."""
    im = Image.open(f); raw, tag = f.read_bytes(), im.tag_v2; w, h = im.size; tw, th = tag[322], tag[323]; out = np.zeros((h, w), np.float32)
    for i, (at, n) in enumerate(zip(tag[324], tag[325])):
        if n:
            y, x = i // math.ceil(w / tw) * th, i % math.ceil(w / tw) * tw; b = np.frombuffer(raw, '<f4', tw * th, at).reshape(th, tw); out[y:y + th, x:x + tw] = b[:h - y, :w - x]
    return out


def draw(folder, to):
    h = np.zeros((H, W), np.float32)
    for c, r in TILES:
        t = heights(folder / f'land_{c}_{r}.tif'); h[r * TILE:r * TILE + t.shape[0], c * TILE:c * TILE + TILE] = t
    bad = ~np.isfinite(h) | (np.abs(h) > 5000); h[bad] = 0
    print('heights', h.min(), h.max(), 'missing', round(float(bad.mean()), 3))
    cell = (EAST - WEST) / W
    dy, dx = np.gradient(h, cell); flat = np.hypot(dx, dy) < 1e-4
    lab, n = ndimage.label(flat); big = np.bincount(lab.ravel()) >= 40; big[0] = False
    water = big[lab] | (h <= 0.3)
    k = 1.7; s = np.sqrt(1 + (dx * k) ** 2 + (dy * k) ** 2)
    light = np.clip((-dx * k * -0.55 + -dy * k * -0.55 + 0.63) / s, 0, 1) / 0.63
    stops = [0, 60, 500, 1200, 1700, 2300, 3300]; tones = np.array([[104, 112, 74], [84, 98, 60], [54, 74, 48], [66, 82, 60], [120, 120, 104], [196, 192, 180], [236, 232, 222]], float)
    rgb = np.stack([np.interp(h, stops, tones[:, i]) for i in range(3)], -1) * np.clip(0.28 + 0.72 * light, 0.2, 1.35)[..., None]
    deep = np.array([38, 66, 78], float); rgb = np.where(water[..., None], deep, rgb)
    im = Image.fromarray(np.clip(rgb, 0, 255).astype(np.uint8)); d = ImageDraw.Draw(im)
    at = lambda p: ((p[0] - E - WEST) / cell, (N - p[1] - NORTH) / cell)
    for name, tone, wide in (('skagit.json', (58, 98, 114), 4), ('roads2.json', (150, 132, 98), 2), ('roads1.json', (206, 180, 124), 3)):
        f = folder / name
        if f.exists():
            for p in json.loads(f.read_text()):
                d.line([at(q) for q in p], fill=tone, width=wide, joint='curve')
    im.save(to, quality=80, method=6); print(to, Path(to).stat().st_size)


if __name__ == '__main__':
    folder = Path(sys.argv[1]); folder.mkdir(parents=True, exist_ok=True); fetch(folder); draw(folder, sys.argv[2])
