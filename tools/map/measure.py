"""Measure roofs and bridge decks from NOAA's mirror of the USGS Western WA 2016 LAZ survey.

Run with UD_PLACE=concrete or rockport using Python with laspy[lazrs], numpy and pyproj.
Pass a folder of the town's LAZ tiles as the only argument. Roof and deck heights use the
same local metres and footprint IDs as bake.py. Output is JSON on stdout.
"""
import gzip
import json
from pathlib import Path
import sys

import laspy
import numpy as np
from pyproj import Transformer

from fetch import E, GRID, N, PLACE, SIZE

ROOT = Path(__file__).resolve().parents[2]
WORLD = ROOT / 'game/src/world'
MAP = ROOT / 'game/public/assets/map'
if PLACE == 'rockport':
    MAP = MAP / PLACE
HALF = SIZE / 2
DATUM = 50


def ground_grid():
    steps = np.frombuffer(gzip.decompress((MAP / 'land.dat').read_bytes()), '<i2').reshape(GRID, GRID)
    prefix = np.cumsum(steps[:, 0])
    return 0.02 * (np.cumsum(steps, axis=1) + (prefix - steps[:, 0])[:, None]) - 100


def ground(terrain, x, z):
    ix = np.clip(np.rint((x + HALF) * (GRID - 1) / SIZE).astype(int), 0, GRID - 1)
    iz = np.clip(np.rint((z + HALF) * (GRID - 1) / SIZE).astype(int), 0, GRID - 1)
    return terrain[iz, ix]


def returns(files, terrain, bridges, rooftops=True):
    roofs, decks = [], []
    for file in files:
        with laspy.open(file) as las:
            crs = las.header.parse_crs()
            if crs is None:
                raise ValueError(f'No coordinate system in {file}')
            horizontal = crs.sub_crs_list[0] if crs.is_compound else crs
            vertical = crs.sub_crs_list[-1].axis_info[-1] if crs.is_compound else crs.axis_info[-1]
            scale = vertical.unit_conversion_factor if crs.is_compound or crs.is_projected else 1
            transform = Transformer.from_crs(horizontal.to_2d(), 'EPSG:26910', always_xy=True)
            difference, roof_hits, deck_hits = [], [], []
            for block in las.chunk_iterator(400_000):
                x, z = transform.transform(np.asarray(block.x), np.asarray(block.y))
                x, z = x - E, N - z
                keep = (np.abs(x) <= HALF) & (np.abs(z) <= HALF) & ~np.asarray(block.withheld, bool)
                if not keep.any():
                    continue
                x, z, y, cls = x[keep], z[keep], np.asarray(block.z)[keep] * scale - DATUM, np.asarray(block.classification)[keep]
                # Compare hard-surface ground returns with the baked DEM before using roof heights.
                nearby = ground(terrain, x, z)
                flat = np.abs(ground(terrain, x + 1, z) - nearby) + np.abs(ground(terrain, x, z + 1) - nearby) < 0.28
                good = (cls == 2) & flat & (np.abs(nearby - y) < 4)
                difference.extend((nearby[good] - y[good])[::15])
                last = np.asarray(block.return_number)[keep] == np.asarray(block.number_of_returns)[keep]
                on_roof = ((cls == 6) | (last & np.isin(cls, [0, 1]))) & (y - nearby > 1.7) & (y - nearby < 25)
                roof_hits.append(np.column_stack((x[on_roof], z[on_roof], y[on_roof])) if rooftops else np.empty((0, 3)))
                deck = cls == 17
                for bridge in bridges:
                    ax, az, ay = bridge['a']; bx, bz, by = bridge['b']
                    span = np.hypot(bx - ax, bz - az); ux, uz = (bx - ax) / span, (bz - az) / span
                    station = ((x - ax) * ux + (z - az) * uz) / span
                    across = np.abs(-(x - ax) * uz + (z - az) * ux)
                    deck |= (station > 0.01) & (station < 0.99) & (across < bridge['half'] - 0.8) & last & np.isin(cls, [0, 1, 2]) & (np.abs(y - (ay + (by - ay) * station)) < 1.8)
                deck_hits.append(np.column_stack((x[deck], z[deck], y[deck], cls[deck])))
            if len(difference) < 20:
                continue
            offset = np.median(difference)
            for all_hits, group in [(roofs, roof_hits), (decks, deck_hits)]:
                hits = np.concatenate(group)
                hits[:, 2] += offset
                all_hits.append(hits)
            print(file.name, 'datum correction', round(float(offset), 3), file=sys.stderr)
    roof = np.concatenate(roofs)
    return roof[roof[:, 0].argsort()], np.concatenate(decks)


def outline_hits(roof_returns, p):
    left, south = p.min(axis=0); right, north = p.max(axis=0)
    start = np.searchsorted(roof_returns[:, 0], left)
    end = np.searchsorted(roof_returns[:, 0], right, side='right')
    u, v, y = roof_returns[start:end].T
    near = (v >= south) & (v <= north)
    x, z, y = u[near], v[near], y[near]
    inside = np.zeros(len(x), dtype=bool)
    edge = np.full(len(x), np.inf)
    for a, b in zip(p, np.roll(p, -1, axis=0)):
        dx, dz = b - a
        if dz:
            inside ^= ((a[1] > z) != (b[1] > z)) & (x < a[0] + dx * (z - a[1]) / dz)
        if dx or dz:
            t = np.clip(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz), 0, 1)
            edge = np.minimum(edge, np.hypot(x - a[0] - t * dx, z - a[1] - t * dz))
    return x[inside & (edge > 0.25)], z[inside & (edge > 0.25)], y[inside & (edge > 0.25)]


def measure_roof(points, base, terrain):
    x, z, y = outline_hits(points, np.array(base['points']))
    if len(y) < 24:
        return None
    raised = (y - ground(terrain, x, z) > 2.2) & (y - base['high'] < 21)
    if np.count_nonzero(raised) < 24 or raised.mean() < 0.7:
        return None
    lo, hi, peak = np.percentile(y[raised], [15, 86, 96])
    if lo < base['high'] + 2.15 or peak - lo > 5.5 or peak - hi > 0.95:
        return None
    return [round(float(lo), 2), round(float(peak), 2)]


def measure_deck(points, definition):
    ax, az, old_a = definition['a']; bx, bz, old_b = definition['b']
    d = np.array([bx - ax, bz - az]); length = np.linalg.norm(d); ux, uz = d / length
    dx, dz = points[:, 0] - ax, points[:, 1] - az
    station = dx * ux + dz * uz
    across = -dx * uz + dz * ux
    valid = (station > 1) & (station < length - 1) & (np.abs(across) < definition['half'] - 0.8)
    for choice in (valid & (points[:, 3] == 17), valid):
        t, heights = station[choice], points[choice, 2]
        if len(t) < 40 or np.ptp(t) < length * 0.65:
            continue
        stride = max(2, int(length / 8))
        groups = [(np.median(t[(t >= i) & (t < i + stride)]), np.median(heights[(t >= i) & (t < i + stride)]))
                  for i in range(0, int(length), stride) if np.count_nonzero((t >= i) & (t < i + stride)) >= 12]
        if len(groups) < 5:
            continue
        along, tops = np.array(groups).T
        pitch, start = np.polyfit(along, tops, 1)
        end = start + pitch * length
        if np.percentile(np.abs(heights - (start + t * pitch)), 80) > 0.27 or max(abs(old_a - start), abs(old_b - end)) > 3:
            continue
        # The bridge record is the slab reference plane, 6 cm below the finished top.
        return [round(float(start) - 0.06, 2), round(float(end) - 0.06, 2)]
    return None


def main():
    town = json.loads((WORLD / ('places.json' if PLACE == 'concrete' else 'rockport.json')).read_text())
    terrain = ground_grid()
    deck_only = '--decks' in sys.argv
    args = [arg for arg in sys.argv[1:] if arg != '--decks']
    tiles = [p for arg in args for p in (sorted(Path(arg).glob('*.laz')) if Path(arg).is_dir() else [Path(arg)])]
    roofs, decks = returns(tiles, terrain, town['bridges'], not deck_only)
    heights = {i: values for i, base in enumerate(town['buildings']) if not deck_only
               if (values := measure_roof(roofs, base, terrain))}
    spans = [measure_deck(decks, bridge) for bridge in town['bridges']]
    print(json.dumps({'roofs': heights, 'decks': spans}, separators=(',', ':')))


if __name__ == '__main__':
    main()
