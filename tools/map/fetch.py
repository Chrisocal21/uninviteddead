"""Downloads the real land for one square of the map. Everything is in UTM zone 10N metres, so distances are true.

  python tools/map/fetch.py <folder for the downloads>

Set UD_PLACE to choose the square (PLACES below); without it, it is Concrete. bake.py and roads.py read it too.
UD_LAND=big is the wider land around the first one, 43 tiles instead of 25: every sample of the old square is one of its samples too. ring.py cuts what lies round the old square out of it.

Sources: USGS 3D Elevation Program (land), USGS 3DHP (rivers and lakes) and USGS/USDA NAIP (aerial photo) are public domain.
Roads are traced by hand from those (roads.py). Building outlines are FEMA USA Structures (CC BY 4.0, see CREDITS.md).
Files that are already there are not fetched again. Needs numpy and Pillow.
"""
import json, math, os, sys, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

LAT, LON = 48.5402, -121.7462          # the middle of the first square: Concrete, WA
BIG = os.environ.get('UD_LAND') == 'big'
SIZE, GRID, FAR = (2753.125, 3525, 13000) if BIG else (1600, 2049, 13000)    # metres across, samples across, and metres out to the farthest hills


PLACE = os.environ.get('UD_PLACE', 'concrete')
PLACES = {'concrete': (0, 0), 'rockport': (11100, 5900)}   # metres east and south of the first square's middle


def utm10(lat, lon):
    """WGS84 to UTM zone 10N (Snyder's series, good to well under a metre here)."""
    a, f, k0 = 6378137.0, 1 / 298.257222101, 0.9996
    e2 = f * (2 - f); ep = e2 / (1 - e2); p, l = math.radians(lat), math.radians(lon + 123)
    n = a / math.sqrt(1 - e2 * math.sin(p) ** 2); t = math.tan(p) ** 2; c = ep * math.cos(p) ** 2; A = l * math.cos(p)
    m = a * ((1 - e2 / 4 - 3 * e2 ** 2 / 64 - 5 * e2 ** 3 / 256) * p - (3 * e2 / 8 + 3 * e2 ** 2 / 32 + 45 * e2 ** 3 / 1024) * math.sin(2 * p)
             + (15 * e2 ** 2 / 256 + 45 * e2 ** 3 / 1024) * math.sin(4 * p) - 35 * e2 ** 3 / 3072 * math.sin(6 * p))
    x = k0 * n * (A + (1 - t + c) * A ** 3 / 6 + (5 - 18 * t + t * t + 72 * c - 58 * ep) * A ** 5 / 120) + 500000
    y = k0 * (m + n * math.tan(p) * (A * A / 2 + (5 - t + 9 * c + 4 * c * c) * A ** 4 / 24 + (61 - 58 * t + t * t + 600 * c - 330 * ep) * A ** 6 / 720))
    return x, y


E, N = (round(v) for v in utm10(LAT, LON))
E, N = E + PLACES[PLACE][0], N - PLACES[PLACE][1]


def get(url, q):
    r = urllib.request.Request(url + '?' + urllib.parse.urlencode(q), headers={'User-Agent': 'Mozilla/5.0'})
    for attempt in range(3):
        try:
            with urllib.request.urlopen(r, timeout=50) as f:
                return f.read()
        except Exception:
            if attempt == 2:
                raise


def image(service, half, size, **extra):
    q = dict(bbox=f'{E - half},{N - half},{E + half},{N + half}', bboxSR=26910, imageSR=26910, size=f'{size},{size}', format='tiff', f='image') | extra
    return get(service + '/exportImage', q)


def pieces(service, n=1175):
    """The big land's heights on the game's own samples: more than the service gives in one go, so in 3 x 3 pieces that share their grid."""
    import io
    import numpy as np
    from PIL import Image
    half, w, out = SIZE / 2 + CELL / 2, n * CELL, []
    for j in range(3):
        out.append([np.asarray(Image.open(io.BytesIO(get(service + '/exportImage', dict(bbox=f'{E - half + i * w},{N + half - (j + 1) * w},{E - half + (i + 1) * w},{N + half - j * w}', bboxSR=26910, imageSR=26910,
                    size=f'{n},{n}', format='tiff', f='image', pixelType='F32', interpolation='RSP_BilinearInterpolation')))), np.float32) for i in range(3)])
    to = io.BytesIO(); np.save(to, np.block(out)); return to.getvalue()


def features(layer, half, fields='*'):
    out, at = [], 0
    while True:
        j = json.loads(get(layer + '/query', dict(geometry=f'{E - half},{N - half},{E + half},{N + half}', geometryType='esriGeometryEnvelope', inSR=26910, outSR=26910,
                                                  spatialRel='esriSpatialRelIntersects', where='1=1', outFields=fields, returnGeometry='true', resultOffset=at, f='json')))
        if 'error' in j:
            raise RuntimeError(j['error'])
        out += j['features']
        if not j.get('exceededTransferLimit') or not j['features']:
            return json.dumps(out).encode()
        at += len(j['features'])


DEM = 'https://elevation.nationalmap.gov/arcgis/rest/services/3DEPElevation/ImageServer'
NAIP = 'https://imagery.nationalmap.gov/arcgis/rest/services/USGSNAIPPlus/ImageServer'
HYDRO = 'https://hydro.nationalmap.gov/arcgis/rest/services/3DHP_all/MapServer'
FEMA = 'https://services2.arcgis.com/FiaPA4ga0iQKduv3/arcgis/rest/services/USA_Structures_View/FeatureServer'
CELL, PHOTO = SIZE / (GRID - 1), 2752 if BIG else 1600                         # metres between samples, and pixels (metres) across the photo
JOBS = {
    **({'land_fine.npy': lambda: pieces(DEM)} if BIG else {'land.tif': lambda: image(DEM, SIZE / 2 + CELL / 2, GRID, pixelType='F32', interpolation='RSP_BilinearInterpolation')}),
    'far.tif': lambda: image(DEM, FAR, 1625, pixelType='F32', interpolation='RSP_BilinearInterpolation'),
    'photo.tif': lambda: image(NAIP, PHOTO / 2, PHOTO, bandIds='0,1,2,3', pixelType='U8', interpolation='RSP_BilinearInterpolation'),
    'water.json': lambda: features(HYDRO + '/60', SIZE / 2 + 100),
    'streams.json': lambda: features(HYDRO + '/50', SIZE / 2 + 100),
    'buildings.json': lambda: features(FEMA + '/0', SIZE / 2 + 20),
}

if __name__ == '__main__':
    out = Path(sys.argv[1]); out.mkdir(parents=True, exist_ok=True)

    def run(name):
        f = out / name
        if f.exists():
            return name, 'already here'
        try:
            data = JOBS[name]()
        except Exception as e:
            return name, f'FAILED {e!r}'[:200]
        f.write_bytes(data)
        return name, f'{len(data):,} bytes'
    print('centre', E, N)
    with ThreadPoolExecutor(8) as ex:
        for r in ex.map(run, JOBS):
            print(*r)
