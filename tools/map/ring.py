"""Cuts the land round the old square out of the big one: the old square's files stay as they are, byte for byte.

  UD_LAND=big python tools/map/fetch.py <downloads>
  UD_LAND=big python tools/map/bake.py <downloads> <folder for the big land>
  python tools/map/ring.py <folder for the big land> <folder with the game's files>

Heights come every 1.56 m, in steps of 5 cm, and on the old square's own samples (0.78 m, 2 cm) where that is too coarse (FINE).
Where the two lands meet, the new one is led onto the old one's edge, so there is no step. Needs numpy and scipy.
"""
import gzip, json, sys
from pathlib import Path

import numpy as np
from scipy import ndimage as nd

BIG, OUT = Path(sys.argv[1]), Path(sys.argv[2])
SRC = Path(__file__).resolve().parents[2] / 'game/src/world'
CELL, G, O = 0.78125, 3525, 2049                       # metres between samples, samples across the big land and the old one
M, OM, A = (G - 1) // 2 + 1, (O - 1) // 2 + 1, (G - O) // 2   # the same for the maps, and how many samples lie outside the old edge
EASE = 14.0                                            # metres over which the new land comes onto the old edge
#: x from, z from, x to, z to: the school with its cut and its track, and the cement silos
FINE = [(-1062.5, 775, -675, 1025), (-925, 215.625, -775, 443.75)]
unzip = lambda f: gzip.decompress(f.read_bytes())


def unpack(f, n):
    d = np.frombuffer(unzip(f), '<i2').reshape(n, n).astype(np.int64); d[:, 0] = np.cumsum(d[:, 0]); return np.cumsum(d, 1)


def steps(a):
    """What a sample is more than its neighbours on both sides let expect: next to nothing on a slope, so it packs small."""
    d = a.astype(np.int64).copy(); d[1:, 1:] = a[1:, 1:] - a[:-1, 1:] - a[1:, :-1] + a[:-1, :-1]; d[0, 1:] = np.diff(a[0]); d[1:, 0] = np.diff(a[:, 0])
    assert abs(d).max() < 32768; return d.astype('<i2').tobytes()


def led(new, old, at, cell):
    """The new land, led onto the edge of the old one."""
    n, o = len(new), len(old); j, i = np.mgrid[0:n, 0:n]; cj, ci = np.clip(j - at, 0, o - 1), np.clip(i - at, 0, o - 1)
    off = old[cj, ci] - new[cj + at, ci + at]; far = np.hypot(j - at - cj, i - at - ci) * cell; t = np.clip(far / EASE, 0, 1)
    print('  off at the edge: middle %.3f, worst %.2f m' % (np.median(abs(off[far > 0])), abs(off[far > 0]).max()))
    return new + off * (1 - t * t * (3 - 2 * t))


old, new = unpack(OUT / 'land.dat', O) * 0.02 - 100, unpack(BIG / 'land.dat', G) * 0.02 - 100
inside = np.zeros((G, G), bool); inside[A:A + O, A:A + O] = True
apart = np.abs(new[A:A + O, A:A + O] - old); print('the old square against the same ground baked again: %.2f%% is more than 5 cm off, worst %.1f m' % ((apart > .05).mean() * 100, apart.max()))
h = led(new, old, A, CELL); h[inside] = old.ravel()
coarse = np.round((h[::2, ::2] + 100) * 20); coarse[inside[::2, ::2]] = 2000
body = [np.array([len(FINE)], '<i4')]
at = lambda v: round((v + (G - 1) / 2 * CELL) / CELL)
boxes = [(at(x0), at(z0), at(x1) - at(x0) + 1, at(z1) - at(z0) + 1) for x0, z0, x1, z1 in FINE]; assert all(i % 2 == 0 and j % 2 == 0 and w % 2 and d % 2 for i, j, w, d in boxes)
heads = np.array([len(FINE), *[v for b in boxes for v in b]], '<i4').tobytes()
fine = [np.round((h[j:j + d, i:i + w] + 100) * 50) for i, j, w, d in boxes]
# ---- water and woods, on the maps' samples
lo, ln = unpack(OUT / 'level.dat', OM) * 0.02 - 100, unpack(BIG / 'level.dat', M) * 0.02 - 100
hole = inside[::2, ::2]; a = A // 2
wet = np.frombuffer(unzip(BIG / 'water.dat'), np.uint8); kind, way = wet[:M * M].reshape(M, M).copy(), wet[M * M:].view(np.int8).reshape(M, M, 2).copy()
wold = np.frombuffer(unzip(OUT / 'water.dat'), np.uint8)[:OM * OM].reshape(OM, OM); same = kind[a:a + OM, a:a + OM] == wold; print('water in the old square baked again: %.3f%% of it another kind' % ((~same).mean() * 100))
near = nd.binary_dilation(kind > 0, iterations=20)                                                          # how high the water stands is only asked near it
level = led(ln, lo, a, CELL * 2); level = np.round((level + 100) * 50); level[hole | ~near] = 0
way[~near] = 0; way[hole] = 0; kind[hole] = 0
wood = np.frombuffer(unzip(BIG / 'woods.dat'), np.uint8).reshape(2, M, M); half = np.round(wood[:, ::2, ::2] / 17).astype(np.uint8); half[:, nd.binary_erosion(hole[::2, ::2], iterations=2)] = 0   # every 3.1 m, in 16 steps
parts = dict(land=steps(coarse), fine=b''.join(steps(f) for f in fine), level=steps(level), kind=kind.tobytes(), way=np.round(way / 8).astype(np.int8).tobytes(), woods=(half[0] * 16 + half[1]).tobytes())
for k, v in parts.items(): print(f'  {k}: {len(gzip.compress(v, 7)):,} bytes')
body = heads + b''.join(parts[k] for k in ('land', 'fine', 'level')) + parts['kind'] + parts['way'] + parts['woods']
(OUT / 'ring.dat').write_bytes(gzip.compress(body, 9, mtime=0)); print('ring.dat', f"{(OUT / 'ring.dat').stat().st_size:,}")

# ---- the middle of the rivers out there: runs of their own, each measured from 0
half_, runs, last = O // 2 * CELL, [], None
for x, z, s in json.loads((BIG / 'places.json').read_text())['river']:
    if max(abs(x), abs(z)) <= half_: last = None; continue
    if last is None or s < last: runs.append([])
    runs[-1].append((x, z, s)); last = s
river = [[x, z, round(s - r[0][2], 1)] for r in runs if len(r) > 1 for x, z, s in r]
(SRC / 'ring.json').write_text(json.dumps(dict(river=river), separators=(',', ':'))); print('ring.json', len(river), 'river samples in', len([r for r in runs if len(r) > 1]), 'runs')
