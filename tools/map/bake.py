"""Turns the downloads from fetch.py into the game's map files.

  python tools/map/bake.py <folder with the downloads> <folder for the game files>

Game metres: x runs east, z runs south, (0, 0) is the middle of the square, and y = 0 is 50 m above the sea.
No street names or addresses are kept: real people live there. Needs numpy, scipy and Pillow.
"""
import gzip, json, sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd

from fetch import BIG, E, FAR, GRID, N, PHOTO, PLACE, SIZE
from roads import lines

SRC, OUT = Path(sys.argv[1]), Path(sys.argv[2])
OUT.mkdir(parents=True, exist_ok=True)
PLACES = OUT / 'places.json' if BIG else Path(__file__).resolve().parents[2] / 'game/src/world' / ('places.json' if PLACE == 'concrete' else f'{PLACE}.json')
DATUM, HALF, CELL, MAP = 50.0, SIZE / 2, SIZE / (GRID - 1), (GRID - 1) // 2 + 1
load = lambda f: json.loads((SRC / f).read_text())
game = lambda p: (p[0] - E, N - p[1])
size = lambda f: f'{(OUT / f).stat().st_size / 1e6:.1f} MB'


def pack(f, a):
    """Heights as whole numbers, each row stored as the steps from sample to sample, then squeezed."""
    a = a.astype(np.int32); d = np.diff(a, axis=1, prepend=0); d[1:, 0] = np.diff(a[:, 0])
    (OUT / f).write_bytes(gzip.compress(d.astype(np.int16).astype('<i2').tobytes(), 7))
    print(f, size(f))


def mask(polys, n, grow=0.0):
    im = Image.new('L', (n, n)); q = ImageDraw.Draw(im); k = (n - 1) / SIZE
    for outer in polys:
        q.polygon([((x + HALF) * k, (z + HALF) * k) for x, z in outer], fill=1)
    m = np.array(im, bool)
    return m if not grow else nd.distance_transform_edt(~m) * SIZE / (n - 1) <= grow


h = (np.load(SRC / 'land_fine.npy') if BIG else np.array(Image.open(SRC / 'land.tif'), np.float32)) - DATUM

# ---- water: follow the middle of the river, take the lowest ground beside each step as the water there, and fill to it
bodies = [(a['attributes']['featuretypelabel'], [game(p) for p in max(a['geometry']['rings'], key=len)]) for a in load('water.json')]
rivers, ponds = [r for t, r in bodies if t == 'River'], [r for t, r in bodies if t != 'River']
near, pond = mask(rivers, GRID, 22), mask(ponds, GRID)
# ---- which way the rivers run
line, samples = [], []
for a in sorted(load('streams.json'), key=lambda a: -a['attributes']['streamorder']):
    if a['attributes']['streamorder'] < 5:
        continue
    pts = np.array([game(p) for path in a['geometry']['paths'] for p in path])
    s = 0.0
    for p, q in zip(pts, pts[1:]):
        L = float(np.hypot(*(q - p)))
        for t in np.arange(0, 1, 4 / max(L, 4)):
            c = p + (q - p) * t
            if abs(c).max() < HALF:
                line.append([*c, *((q - p) / max(L, 1e-6))]); samples.append([round(float(c[0]), 1), round(float(c[1]), 1), round(s + L * t, 1)])
        s += L
line = np.array(line)
from scipy.spatial import cKDTree
low = nd.percentile_filter(np.where(near, h, 999)[::4, ::4], 12, footprint=np.hypot(*np.mgrid[-5:6, -5:6]) < 5.5)
heights = np.array([low[min(GRID // 4, int((z + HALF) / CELL / 4)), min(GRID // 4, int((x + HALF) / CELL / 4))] for x, z, *_ in line])
dry = heights > 900                                     # a course that runs on through a lake has no river there: the lake has its own level
line, heights, samples = line[~dry], heights[~dry], [s for s, d in zip(samples, dry) if not d]
starts = [0] + [i for i in range(1, len(samples)) if samples[i][2] < samples[i - 1][2]] + [len(samples)]
for i, j in zip(starts, starts[1:]):                    # water only ever runs down
    heights[i:j] = nd.gaussian_filter1d(np.minimum.accumulate(heights[i:j]), 4, mode='nearest')
GZ, GX = np.mgrid[-HALF:HALF:GRID * 1j, -HALF:HALF:GRID * 1j]
at_near = np.flatnonzero(near.ravel())
dist, idx = cKDTree(line[:, :2]).query(np.c_[GX.ravel()[at_near], GZ.ravel()[at_near]], k=6)
wt = 1 / (dist + 4); stand = (heights[idx] * wt).sum(1) / wt.sum(1)
level = np.zeros_like(h); level.ravel()[at_near] = stand
river = near & (h < level + 0.3)
lab, k = nd.label(nd.binary_opening(river, iterations=2))
river = np.isin(lab, 1 + np.flatnonzero(nd.sum(river, lab, range(1, k + 1)) > 3000))
river = nd.binary_fill_holes(nd.binary_closing(river, iterations=3)) & near & ~pond
print('river cells', river.sum(), 'of mapped', mask(rivers, GRID).sum(), '| pond cells', pond.sum(), '| river falls', heights.max(), 'to', heights.min())
wet = river | pond
lab, k = nd.label(pond)
for i in range(1, k + 1):
    at = lab == i; level[at] = np.percentile(h[at], 20) + 0.1
d, (iz, ix) = nd.distance_transform_edt(~wet, return_indices=True)
level = level[iz, ix]                                   # the nearest water's level, for the banks
# one smooth slope runs through the waterline, so the shore is not a staircase
sd = nd.gaussian_filter((nd.distance_transform_edt(~wet) - nd.distance_transform_edt(wet)).astype(np.float32), 1.6) * CELL
bed = level + np.maximum(sd * 0.17, np.where(nd.binary_dilation(pond, iterations=4), -1.6, -3.4))
h = np.where(sd < 0, np.minimum(h, bed), np.where(sd < 6, np.maximum(h, level + sd * 0.06), h))
h = np.where((sd >= 0) & (sd < 2.5), np.minimum(h, level + sd * 0.9), h)
wet = sd < 0; river &= wet; pond &= wet
m = slice(None, None, 2)
gz, gx = np.mgrid[-HALF:HALF:MAP * 1j, -HALF:HALF:MAP * 1j]
_, idx = cKDTree(line[:, :2]).query(np.c_[gx.ravel(), gz.ravel()], k=9)
flow = line[idx, 2:].mean(1); flow /= np.maximum(np.hypot(*flow.T), 1e-6)[:, None]
kind = np.where(river[m, m], 2, np.where(pond[m, m], 1, 0)).astype(np.uint8)
(OUT / 'water.dat').write_bytes(gzip.compress(kind.tobytes() + np.round(flow * 127).astype(np.int8).tobytes(), 7))
print('water.dat', size('water.dat'), '| river samples', len(samples))
pack('level.dat', np.round((level[m, m] + 100) * 50))
pack('land.dat', np.round((h + 100) * 50))

# ---- the hills all around, out to the edge of sight
far = np.array(Image.open(SRC / 'far.tif'), np.float32) - DATUM
pack('far.dat', np.round(nd.gaussian_filter(far, 0.8)[::2, ::2] * 10))

# ---- the woods, from the aerial photo: living leaves (near infrared) that are dark and rough from above
ph = np.array(Image.open(SRC / 'photo.tif')).astype(np.float32); r, g, b, ir = np.moveaxis(ph, 2, 0)
ndvi, lum = (ir - r) / (ir + r + 1), (r + g + b) / 3
bump = np.sqrt(np.maximum(nd.uniform_filter(lum ** 2, 9) - nd.uniform_filter(lum, 9) ** 2, 0))
tree = nd.gaussian_filter(((nd.uniform_filter(ndvi, 5) > 0.12) & (nd.uniform_filter(lum, 5) < 126) & (bump > 8)).astype(np.float32), 4)
tree = np.clip((tree - 0.35) / 0.3, 0, 1)
dark = nd.gaussian_filter(lum, 5); fir = np.clip((92 - dark) / 26, 0, 1)
zoom = lambda a: np.clip(nd.map_coordinates(a, np.mgrid[0:PHOTO - 1:MAP * 1j, 0:PHOTO - 1:MAP * 1j], order=1), 0, 1)
tree, fir = zoom(tree), zoom(fir)
print(f'woods {tree.mean():.0%} of the square, evergreen share {(fir * tree).sum() / tree.sum():.0%}')
(OUT / 'woods.dat').write_bytes(gzip.compress(np.round(tree * 255).astype(np.uint8).tobytes() + np.round(fir * 255).astype(np.uint8).tobytes(), 7))
print('woods.dat', size('woods.dat'))

# ---- roads, cut where they cross the river: a bridge goes there
at = lambda a, x, z: a[min(GRID - 1, max(0, round((z + HALF) / CELL))), min(GRID - 1, max(0, round((x + HALF) / CELL)))]
bridges, pieces = [], []
for kindof, half, paint, run in lines():
    ok = np.abs(run).max(1) < HALF + 30
    over = [max(abs(x), abs(z)) < HALF and bool(at(river, x, z)) for x, z in run]
    start, i = 0, 0
    while i < len(run):
        if over[i]:
            j = i
            while j + 1 < len(run) and any(over[j + 1:j + 14]): j += 1
            # each end sits on the highest ground within 60 m of the water
            A = max(range(max(0, i - 60), i), key=lambda t: at(h, *run[t]) - 0.11 * abs(t - i)); B = max(range(j + 1, min(len(run), j + 61)), key=lambda t: at(h, *run[t]) - 0.11 * abs(t - j))
            bridges.append(dict(half=round(half + 0.6, 1), paint=paint, **{k: [round(float(v), 1) for v in run[t]] + [round(float(at(h, *run[t])), 2)] for k, t in (('a', A), ('b', B))}))
            pieces.append((kindof, half, paint, run[start:A + 1][ok[start:A + 1]])); start = i = B
        i += 1
    pieces.append((kindof, half, paint, run[start:][ok[start:]]))

# ---- buildings: the outline, what sort it is, and the ground it stands on. Nothing else about them.
KINDS = {'Residential': 'house', 'Commercial': 'shop', 'Government': 'public', 'Industrial': 'works'}
OFF = {'concrete': (2.0, -3.0), 'rockport': (-2.5, -5.5)}[PLACE]                                       # the outlines sit this far off the photo and the survey (measured: the shift where their edges fit best)
houses = []
for a in load('buildings.json'):
    ring = [(x + OFF[0], z + OFF[1]) for x, z in map(game, max(a['geometry']['rings'], key=len)[:-1])]
    if not all(abs(x) < HALF - 4 and abs(z) < HALF - 4 for x, z in ring):
        continue
    g = [float(at(h, *p)) for p in ring]
    houses.append(dict(kind=KINDS.get(a['attributes']['OCC_CLS'], 'other'), low=round(min(g), 2), high=round(max(g), 2), points=[[round(x, 1), round(z, 1)] for x, z in ring]))

# ---- no street may touch a building: its gravel edge ends short of every wall
def out_of(P, ring):
    """How far each point is outside the ring (minus: inside), and the way out."""
    a, b = ring, np.roll(ring, -1, 0); d = b - a
    t = np.clip(((P[:, None] - a) * d).sum(2) / np.maximum((d * d).sum(1), 1e-9), 0, 1)
    v = P[:, None] - (a + d * t[..., None]); L = np.hypot(v[..., 0], v[..., 1]); i = L.argmin(1); n = np.arange(len(P))
    odd = ((((a[:, 1] > P[:, None, 1]) != (b[:, 1] > P[:, None, 1])) & (P[:, None, 0] < d[:, 0] * (P[:, None, 1] - a[:, 1]) / np.where(d[:, 1] == 0, 1e-9, d[:, 1]) + a[:, 0])).sum(1) % 2) == 1
    way = v[n, i] / np.maximum(L[n, i], 1e-6)[:, None]
    return np.where(odd, -L[n, i], L[n, i]), np.where(odd[:, None], -way, way)

def thin(p, tol=0.04):
    """Fewer points for the same line."""
    if len(p) < 3: return p
    a, d = p[0], p[-1] - p[0]; L = np.hypot(*d)
    off = np.abs(d[0] * (p[:, 1] - a[1]) - d[1] * (p[:, 0] - a[0])) / L if L > 1e-6 else np.hypot(*(p - a).T); i = int(off.argmax())
    return np.array([p[0], p[-1]]) if off[i] < tol else np.vstack([thin(p[:i + 1], tol)[:-1], thin(p[i:], tol)])

for b in houses:                                        # an outline that the survey put a little into the street steps back out of it
    ring = first = np.array(b['points'], float)
    for _ in range(12):
        worst = (0.0, None)
        for kindof, half, paint, p in pieces:
            near = p[np.hypot(*(p - ring.mean(0)).T) < 60]
            if not len(near): continue
            gap, way = out_of(near, ring); i = gap.argmin(); short = half + (2.0 if kindof == 'paved' else 1.0) - gap[i]
            if short > worst[0]: worst = (float(short), -way[i])
        if worst[1] is None or PLACE == 'concrete': break
        ring = ring + worst[1] * min(worst[0] + 0.05, 2.0)
    if ring is not first:
        g = [float(at(h, *p)) for p in ring]; print('stepped back', np.hypot(*(ring - first)[0]).round(1), 'm at', ring.mean(0).round())
        b.update(low=round(min(g), 2), high=round(max(g), 2), points=[[round(float(x), 1), round(float(z), 1)] for x, z in ring])

roads = []
for kindof, half, paint, p in pieces:
    tight = 99.0
    for b in houses:
        ring = np.array(b['points'], float); near = p[np.hypot(*(p - ring.mean(0)).T) < 80]
        gap = out_of(near, ring)[0] - half if len(near) else np.array([99.0])
        tight = min(tight, gap.min())
        if gap.min() < (1.2 if kindof == 'paved' else 0.7): (print if BIG else sys.exit)(f'a road at {near[gap.argmin()].round()} is {gap.min():.1f} m from a wall: move it in roads.py')
    if kindof == 'paved' and paint != 2 and tight < 1.9: half = round(max(2.1, half - (1.9 - float(tight))), 1)  # a tight street gives up some width for its sidewalk
    roads.append(dict(kind=kindof, half=half, paint=paint, points=[[round(float(x), 2), round(float(z), 2)] for x, z in thin(p)]))
print(len(roads), 'roads,', sum(len(o['points']) for o in roads), 'points; bridges:', [(b['a'], b['b']) for b in bridges])
print(len(houses), 'buildings, corners', np.bincount([len(b['points']) for b in houses]))
PLACES.write_text(json.dumps(dict(roads=roads, bridges=bridges, buildings=houses, river=samples[::2]), separators=(',', ':')))
print('places.json', PLACES.stat().st_size)

if len(sys.argv) > 3:                                   # a picture to check by eye
    s = np.clip(120 + 60 * (np.gradient(h, axis=1) - np.gradient(h, axis=0)), 0, 255)[m, m]
    c = np.stack([s * (1 - .6 * tree), s, s * (1 - .7 * tree)], 2); c[kind > 0] = (40, 90, 200)
    im = Image.fromarray(c.astype(np.uint8)); q = ImageDraw.Draw(im); P = lambda p: ((p[0] + HALF) / SIZE * MAP, (p[1] + HALF) / SIZE * MAP)
    for o in roads: q.line([P(p) for p in o['points']], fill=(255, 210, 90), width=2)
    for o in bridges: q.line([P(o['a']), P(o['b'])], fill=(255, 60, 200), width=4)
    for o in houses: q.polygon([P(p) for p in o['points']], outline=(255, 70, 60))
    im.save(sys.argv[3])
