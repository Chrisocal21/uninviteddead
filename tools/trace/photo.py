"""Downloads the aerial photo the tracing page draws over: USDA NAIP, public domain, as served by the Microsoft Planetary Computer. 16 pieces, kept on this computer only (Git ignores them).

  python tools/trace/photo.py [concrete|rockport]

Pieces that are already there are not fetched again. Run it again if one failed.
"""
import io, json, os, sys, urllib.error
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'map'))
if __name__ == '__main__' and len(sys.argv) > 1:
    os.environ['UD_PLACE'] = sys.argv[1]
from fetch import E, LAT, LON, N, NAIP, PLACE, PLACES, get  # noqa: E402

SIDE, PIXELS, MANY = 400, 1000, 4      # metres and pixels of one piece, and pieces across
OUT = Path(__file__).parent / 'photo'
if PLACE != 'concrete':
    OUT = OUT / PLACE
PC = 'https://planetarycomputer.microsoft.com/api'


def newest():
    """The latest flight over the middle of the square, and every sheet of it."""
    east, south = PLACES[PLACE]
    lat, lon = LAT - south / 111000, LON + east / 73800
    d = json.loads(get(PC + '/stac/v1/search', dict(collections='naip', bbox=f'{lon - 0.016},{lat - 0.012},{lon + 0.016},{lat + 0.012}', limit=100)))
    year = max(f['properties']['naip:year'] for f in d['features'])
    return year, [f['id'] for f in d['features'] if f['properties']['naip:year'] == year]


def piece(at):
    c, r, sheets = at; f = OUT / f'{c}_{r}.jpg'
    if f.exists():
        return f.name, 'already here'
    x, y = E - 800 + c * SIDE, N + 800 - r * SIDE; im = Image.new('RGB', (PIXELS, PIXELS))
    try:
        for sheet in sheets:                # a piece can lie across two of them
            u = f'{PC}/data/v1/item/bbox/{x},{y - SIDE},{x + SIDE},{y}/{PIXELS}x{PIXELS}.png'
            try:
                t = Image.open(io.BytesIO(get(u, dict(collection='naip', item=sheet, assets='image', asset_bidx='image|1,2,3', coord_crs='epsg:26910', dst_crs='epsg:26910')))).convert('RGBA')
            except urllib.error.HTTPError as e:
                if e.code in (400, 404, 500): continue   # that sheet does not reach here
                raise
            im.paste(t, mask=t.getchannel('A'))
    except Exception as e:
        return f.name, f'FAILED {e!r}'[:120]
    if im.getextrema() == ((0, 0),) * 3:
        return f.name, 'FAILED empty'
    im.save(f, quality=86); return f.name, f'{f.stat().st_size:,} bytes'


def national_map(at):
    """Use the National Map's NAIP mosaic when the tile service is unavailable."""
    c, r = at
    f = OUT / f'{c}_{r}.jpg'
    if f.exists():
        return f.name, 'already here'
    x, y = E - 800 + c * SIDE, N + 800 - r * SIDE
    try:
        data = get(NAIP + '/exportImage', dict(bbox=f'{x},{y - SIDE},{x + SIDE},{y}', bboxSR=26910,
                   imageSR=26910, size=f'{PIXELS},{PIXELS}', format='jpg', bandIds='0,1,2', f='image'))
        im = Image.open(io.BytesIO(data)).convert('RGB')
        im.save(f, quality=86)
        return f.name, f'{f.stat().st_size:,} bytes'
    except Exception as e:
        return f.name, f'FAILED {e!r}'[:120]


if __name__ == '__main__':
    OUT.mkdir(parents=True, exist_ok=True)
    tiles = [(c, r) for r in range(MANY) for c in range(MANY)]
    if not all((OUT / f'{c}_{r}.jpg').exists() for c, r in tiles):
        with ThreadPoolExecutor(8) as ex:
            if PLACE == 'concrete':
                try:
                    year, sheets = newest()
                    print('flown in', year, sheets, flush=True)
                    for result in ex.map(piece, [(c, r, sheets) for c, r in tiles]):
                        print(*result, flush=True)
                except Exception as e:
                    print(e, flush=True)
            for result in ex.map(national_map, tiles):
                print(*result, flush=True)
