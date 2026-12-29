"""Draws the land far around the first square, for the map you open.

  python tools/map/region.py <folder for the downloads> <far.tif from fetch.py> <folder to write to>

Land: USGS 3D Elevation Program. River: USGS 3DHP. Highways and shorelines: US Census TIGER. All public domain. UTM zone 10N, like fetch.py.
"""
import gzip, json, math, sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage
from fetch import DEM, FAR, HYDRO, E, N, get, utm10

WEST, EAST, NORTH, SOUTH = -135000, 115000, -48000, 78000   # metres from the middle of the first square; z is south
W, H = 3000, 1512
GRID, DATUM = (751, 379), 50.0   # heights across and down, and what counts as 0 m in the game
BOX = f'{E + WEST},{N - SOUTH},{E + EAST},{N - NORTH}'
ROADS = 'https://tigerweb.geo.census.gov/arcgis/rest/services/TIGERweb/Transportation/MapServer'

HYDRO_AREAS = 'https://tigerweb.geo.census.gov/arcgis/rest/services/TIGERweb/Hydro/MapServer/1/query'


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


def lakes():
    j = json.loads(get(HYDRO_AREAS, dict(geometry=BOX, geometryType='esriGeometryEnvelope', inSR=26910, outSR=26910, spatialRel='esriSpatialRelIntersects', where='AREAWATER > 60000', outFields='', returnGeometry='true', maxAllowableOffset=15, f='json')))
    if 'error' in j or j.get('exceededTransferLimit'):
        raise RuntimeError(str(j.get('error', 'too many')))
    return json.dumps([f['geometry']['rings'] for f in j['features']]).encode()


TILE = 500
TILES = [(c, r) for r in range(math.ceil(H / TILE)) for c in range(W // TILE)]


def tile(c, r):
    """Nearest point, not blended: the server times out on some of these otherwise."""
    m = (EAST - WEST) / W; x0, z0, h = WEST + c * TILE * m, NORTH + r * TILE * m, min(TILE, H - r * TILE)
    return get(DEM + '/exportImage', dict(bbox=f'{E + x0},{N - z0 - h * m},{E + x0 + TILE * m},{N - z0}', bboxSR=26910, imageSR=26910, size=f'{TILE},{h}', format='tiff', f='image', pixelType='F32', interpolation='RSP_NearestNeighbor'))


JOBS = {
    'water.json': lakes,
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


STOPS = [0, 60, 500, 1200, 1700, 2300, 3300]
TONES = np.array([[116, 122, 78], [92, 106, 64], [58, 78, 50], [66, 82, 58], [122, 122, 106], [204, 202, 194], [240, 238, 232]], float)


def paint(h, cell, shade, shapes):
    """The land from above. `shade`: how much light and shadow is painted in; the map lights it again. `shapes`: where the Census has water."""
    dy, dx = np.gradient(h, cell); flat = np.hypot(dx, dy) < 1e-4
    lab, _ = ndimage.label(flat); big = np.bincount(lab.ravel()) >= 40; big[0] = False
    water = big[lab] | (h < -30) | shapes
    k = 1.7; s = np.sqrt(1 + (dx * k) ** 2 + (dy * k) ** 2)
    light = np.clip((dx * k * 0.6 + -dy * k * 0.4 + 0.69) / s, 0, 1) / 0.69  # from the southwest, like the sun over the map
    rgb = np.stack([np.interp(h, STOPS, TONES[:, i]) for i in range(3)], -1)
    # woods are never one flat green; steep ground shows its rock
    rng = np.random.default_rng(7); speck = ndimage.gaussian_filter(rng.standard_normal(h.shape), 0.7); speck /= speck.std()
    woods = np.interp(h, [40, 200, 1500, 1800], [0.25, 1, 1, 0.1]); rgb *= (1 + 0.075 * speck * woods)[..., None]
    rock = np.clip((np.hypot(dx, dy) - 0.85) / 0.5, 0, 0.75)[..., None]; rgb = rgb * (1 - rock) + np.array([112, 108, 100]) * rock
    rgb *= np.clip(1 - shade + shade * light, 0.2, 1.3)[..., None]
    return np.where(water[..., None], np.array([38, 66, 78], float), rgb), water


def wet(folder, w, h, west, north, cell):
    """The sea, bays, lakes and wide rivers. Holes in a shape are islands."""
    out = np.zeros((h, w), bool)
    for f in json.loads((folder / 'water.json').read_text()):
        rings = [[((x - E - west) / cell, (N - y - north) / cell) for x, y in r] for r in f]
        xs, ys = [p[0] for r in rings for p in r], [p[1] for r in rings for p in r]; x0, x1, y0, y1 = max(0, int(min(xs))), min(w, int(max(xs)) + 2), max(0, int(min(ys))), min(h, int(max(ys)) + 2)
        if x0 >= x1 or y0 >= y1:
            continue
        mine = np.zeros((y1 - y0, x1 - x0), bool)
        for r in rings:
            im = Image.new('1', (x1 - x0, y1 - y0)); ImageDraw.Draw(im).polygon([(x - x0, y - y0) for x, y in r], fill=1); mine ^= np.array(im)
        out[y0:y1, x0:x1] |= mine
    return out


def route(folder, im, at, wide):
    d = ImageDraw.Draw(im)
    for name, tone, w in (('skagit.json', (38, 66, 78), 4), ('roads2.json', (150, 132, 98), 2), ('roads1.json', (214, 188, 130), 3)):
        for p in json.loads((folder / name).read_text()):
            d.line([at(q) for q in p], fill=tone, width=round(w * wide), joint='curve')


def pack(to, a):
    """Like bake.py: whole numbers, each row the steps from sample to sample, then squeezed."""
    a = np.round(a).astype(np.int32); d = np.diff(a, axis=1, prepend=0); d[1:, 0] = np.diff(a[:, 0])
    to.write_bytes(gzip.compress(d.astype(np.int16).astype('<i2').tobytes(), 9)); print(to.name, a.shape, to.stat().st_size)


def draw(folder, far, out):
    h = np.zeros((H, W), np.float32)
    for c, r in TILES:
        t = heights(folder / f'land_{c}_{r}.tif'); h[r * TILE:r * TILE + t.shape[0], c * TILE:c * TILE + TILE] = t
    h[~np.isfinite(h) | (np.abs(h) > 5000)] = 0
    cell = (EAST - WEST) / W; rgb, _ = paint(h, cell, 0.45, wet(folder, W, H, WEST, NORTH, cell))
    im = Image.fromarray(np.clip(rgb, 0, 255).astype(np.uint8)); route(folder, im, lambda p: ((p[0] - E - WEST) / cell, (N - p[1] - NORTH) / cell), 1)
    im.save(out / 'region.webp', quality=80, method=6); print('region.webp', (out / 'region.webp').stat().st_size)
    # heights where the map's corners are, less DATUM like all the others (m)
    g = np.mgrid[0:GRID[1], 0:GRID[0]].astype(float); soft = ndimage.gaussian_filter(h, 1.3)
    pack(out / 'region.dat', ndimage.map_coordinates(soft, [g[0] / (GRID[1] - 1) * H - 0.5, g[1] / (GRID[0] - 1) * W - 0.5], order=1, mode='nearest') - DATUM)
    # the 26 km round the first square, much finer
    f = np.array(Image.open(far), np.float32); n = f.shape[0]; size = 2048; cell = 2 * FAR / size
    g = np.mgrid[0:size, 0:size].astype(float); f = ndimage.map_coordinates(f, (g + 0.5) / size * (n - 1), order=1)
    rgb, _ = paint(f, cell, 0.3, wet(folder, size, size, -FAR, -FAR, cell)); im = Image.fromarray(np.clip(rgb, 0, 255).astype(np.uint8)); route(folder, im, lambda p: ((p[0] - E + FAR) / cell, (N - p[1] + FAR) / cell), 1)
    im.save(out / 'near.webp', quality=78, method=6); print('near.webp', (out / 'near.webp').stat().st_size)


if __name__ == '__main__':
    folder = Path(sys.argv[1]); folder.mkdir(parents=True, exist_ok=True); fetch(folder); draw(folder, Path(sys.argv[2]), Path(sys.argv[3]))
