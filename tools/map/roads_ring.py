"""The streets of the land round the first square of Concrete, traced by hand like the ones in roads.py (how to read them stands there).

  python tools/map/roads_ring.py            (after ring.py: adds `roads` and `buildings` to ring.json)
  python tools/map/roads_ring.py <places.json of the big bake>   the same, and the outlines from there

The first square's own streets stay as they are in places.json: these begin where those end, or meet one of them.
"""
import json, sys
from pathlib import Path

import numpy as np
from roads import EASE, MEET, even, smooth

P, G = 'paved', 'gravel'
SRC = Path(__file__).resolve().parents[2] / 'game/src/world'
EDGE = 1376 + 30
ROADS = [   # kind, half, paint (2 edges and middle, 1 middle only), points
    # the highway: west, and east to Rockport
    (P, 5.0, 2, (-829.03, 492.18), (-860, 488), (-890, 484), (-940, 474), (-1000, 465), (-1100, 445), (-1200, 428), (-1300, 411), (-1376, 397), (-1415, 390)),
    (P, 5.0, 2, (829.36, 533.21), (865, 541.5), (900, 550.5), (952, 566), (1000, 579), (1050, 593.5), (1100, 606), (1150, 618.5), (1200, 633), (1250, 645), (1300, 657.5), (1350, 672.5), (1376, 678.5), (1415, 690)),
    # the main street, and the avenue that runs from the hill under the school to the airfield
    (P, 4.4, 1, (-830, 203.11), (-860, 204), (-943, 206), (-1050, 208), (-1200, 210), (-1300, 211), (-1415, 212)),
    (P, 3.5, 1, (-938, 45), (-943, 58), (-943, 100), (-943, 206), (-940.5, 300), (-939.5, 400), (-938.5, 474), (-939, 560), (-939, 632), (-938, 700), (-937, 780), (-936.5, 850), (-936, 881), (-936, 1000), (-936, 1065)),
    (P, 3.0, 0, (-829.99, 41.14), (-880, 42), (-920, 42), (-938, 45)),
    (G, 2.0, 0, (-903, 42), (-902, 0), (-899, -40), (-897, -60), (-899, -82)),
    # the old railroad
    (G, 2.2, 0, (-829.01, 454.55), (-850, 447), (-875, 434), (-901, 428), (-939, 432), (-960, 434), (-1000, 430), (-1051, 420), (-1100, 412), (-1150, 400), (-1200, 387), (-1250, 376), (-1300, 365), (-1376, 356), (-1415, 351)),
    # north of the highway
    (P, 2.8, 0, (-1203, 210), (-1203, 335)),
    (G, 2.0, 0, (-1203, 210), (-1203, 185), (-1198, 168), (-1180, 160), (-1150, 159.5), (-1115, 162)),
    (P, 2.8, 0, (-1272, 211), (-1272, 250), (-1269, 275)),
    (G, 2.2, 0, (-1272, 262), (-1300, 267), (-1350, 270)),
    (G, 1.9, 0, (-1272, 211), (-1271, 115)),
    (P, 2.6, 0, (-1065, 142), (-1065, 208), (-1063, 270), (-1066, 300), (-1066, 345), (-1060, 368)),
    (P, 2.6, 0, (-1203, 280), (-1194, 293), (-1180, 297), (-1100, 297), (-1066, 297)),
    (P, 2.6, 0, (-940.5, 293), (-980, 294.5), (-1022, 295)),
    (P, 2.4, 0, (-1203, 332), (-1194, 343), (-1180, 344.5), (-1066, 346)),
    # between the highway and the school
    (G, 3.5, 0, (-1415, 447), (-1376, 446), (-1300, 444), (-1240, 447), (-1205, 460), (-1172, 474), (-1145, 482), (-1100, 489), (-1060, 487)),
    (G, 3.0, 0, (-1157, 437), (-1157, 479)),
    (P, 3.0, 0, (-1227, 450), (-1227, 632), (-1229, 700), (-1225, 735)),
    (G, 2.0, 0, (-829, 629.32), (-890, 631), (-939, 632)),
    (P, 3.2, 1, (-939, 632), (-1100, 632), (-1226, 632), (-1300, 633), (-1376, 633.5), (-1415, 634)),
    (P, 2.8, 0, (-1306, 633), (-1306, 716)),
    (P, 2.8, 0, (-1080, 632), (-1080, 735)),
    (P, 3.0, 0, (-939, 577), (-1032, 577)),
    # round the schools
    (P, 3.0, 0, (-936, 978), (-950, 970), (-965, 954), (-985, 952), (-1025, 955), (-1045, 962), (-1070, 980), (-1100, 986), (-1143, 987), (-1187, 986), (-1213, 978), (-1222, 957), (-1209, 943), (-1180, 929), (-1154, 930), (-1140, 950), (-1132, 970), (-1118, 985)),
    (P, 2.4, 0, (-985, 952), (-982, 928), (-977, 911), (-967, 905), (-957, 911), (-954, 925), (-958, 942), (-966, 953)),
    # the airfield: its street, its runway, and the ways on to it
    (P, 3.0, 0, (-936, 1004.5), (-800, 1005), (-600, 1005), (-462, 1006)),
    (P, 9.0, 0, (-1318, 1167.5), (-472, 1164)),
    (P, 5.0, 0, (-936, 1065), (-926, 1088), (-911, 1112), (-902, 1130), (-902, 1160)),
    (G, 1.9, 0, (-936, 1065), (-937, 1100), (-942, 1112), (-955, 1120), (-1000, 1125), (-1100, 1127), (-1180, 1128), (-1290, 1122)),
    (G, 2.2, 0, (-462, 1006), (-461, 1060), (-457, 1112), (-446, 1139), (-444, 1166), (-460, 1191), (-484.5, 1216), (-507, 1234.5), (-530, 1250.5), (-557, 1253.6), (-575.5, 1262), (-589, 1280), (-600.5, 1305), (-609.5, 1334.5), (-614, 1357), (-618, 1376), (-623, 1415)),
    (G, 2.2, 0, (-394, 657), (-401, 676), (-400, 716), (-395, 757), (-396, 785), (-404.5, 821), (-423, 841), (-450, 871), (-461, 889), (-463, 925), (-461, 966), (-462, 1006)),
    # the south side of town
    (G, 1.8, 0, (-56, 829), (-60, 867), (-58, 922), (-53, 950), (-56, 989), (-54, 1033), (-56, 1100)),
    (G, 1.8, 0, (135, 775), (150, 788), (172, 797), (189, 808), (203, 833), (208, 856), (200, 883), (186, 933), (178, 1000), (167, 1056), (161, 1100)),
    # the east side
    (P, 3.2, 1, (829.48, 444.37), (850, 462), (877, 484), (905, 508), (925, 520), (945, 537), (958, 545)),
    # up to the dam and the quarry
    (G, 2.6, 0, (500, -829.99), (503, -848), (508, -904), (516, -937), (524, -987), (523, -1043), (516, -1098), (508, -1154), (503, -1198), (513, -1215), (541, -1229), (580, -1251), (630, -1276), (663, -1304), (699, -1340), (713, -1359), (722, -1376), (735, -1415)),
    (G, 2.2, 0, (516, -937), (500, -949), (486, -957), (476, -950), (461, -920), (441, -893), (428, -868)),   # the last 30 m to the road lie under trees: guessed
    (G, 2.2, 0, (630, -1276), (652, -1240), (686, -1190), (713, -1157), (741, -1137)),
    (G, 2.2, 0, (699, -1340), (744, -1320), (758, -1301), (797, -1276), (847, -1248), (899, -1215)),
    (G, 2.2, 0, (758, -1301), (766, -1237), (772, -1154), (777, -1126)),
]
#: what is built as a thing of its own, or left for it: x from, z from, x to, z to. No ordinary house is put up there
KEPT = [(-905, 400, -842, 432), (-1012, 878, -855, 975), (-905, 944, -815, 977), (-792, 895, -762, 934), (-806, 224, -785, 254)]

#: how far a house stays from the edge of an old street (m)
CLEAR = 1.3
#: outlines that are no building: (778, -1007) is only the shadow on the lake
NONE = [(778, -1007)]
#: so far out one could get while the land ended there (m, REACHED in places.ts). An old save may have something standing up to there, so a house that reaches over is moved out, up to MOST, or left out
REACHED, MOST = 788.5, 7
#: the wall with the door, for houses on a slope whose street side hangs metres in the air: (x, z) in the middle of that wall
FRONT = [(-1251.1, 109.1), (816.3, 364.9), (-796.3, -9.7), (421.4, -856.8)]


def thin(p, tol=0.04):
    if len(p) < 3: return p
    a, d = p[0], p[-1] - p[0]; L = np.hypot(*d); off = np.abs(d[0] * (p[:, 1] - a[1]) - d[1] * (p[:, 0] - a[0])) / L if L > 1e-6 else np.hypot(*(p - a).T); i = int(off.argmax())
    return np.array([p[0], p[-1]]) if off[i] < tol else np.vstack([thin(p[:i + 1], tol)[:-1], thin(p[i:], tol)])


town = json.loads((SRC / 'places.json').read_text()); old = [even(r['points'], 1) for r in town['roads']]
runs = [smooth(even(r[3:], 1), 4) for r in ROADS]
for i, p in enumerate(runs):
    for q in (p, p[::-1]):                              # an end on another street is bent on to the middle of it; one that carries an old street on stays where that ends
        d, to = min((float(np.hypot(*(o - q[0]).T).min()), tuple(o[np.hypot(*(o - q[0]).T).argmin()])) for j, o in enumerate(old + runs) if j != i + len(old))
        if 0.1 < d < MEET:
            w = np.clip(1 - np.r_[0, np.cumsum(np.hypot(*np.diff(q, axis=0).T))] / min(EASE, len(q) / 2), 0, 1); q += (np.array(to) - q[0]) * (w * w * (3 - 2 * w))[:, None]
        elif d >= MEET: print('  a dead end at', q[0].round())
ring = json.loads((SRC / 'ring.json').read_text())
if len(sys.argv) > 1:
    def mid(b): return np.mean(b['points'], 0)
    had = {tuple(map(tuple, b['points'])) for b in town['buildings']}; houses = []
    for b in json.loads(Path(sys.argv[1]).read_text())['buildings']:
        x, z = mid(b)
        if tuple(map(tuple, b['points'])) in had or max(abs(v) for p in b['points'] for v in p) < 796 or any(x0 < x < x1 and z0 < z < z1 for x0, z0, x1, z1 in KEPT): continue
        if any(np.hypot(nx - x, nz - z) < 5 for nx, nz in NONE): continue
        a = np.array(b['points'], float)                    # an outline that reaches into an old street (a roof seen at a slant) is moved clear of it
        for _ in range(8):
            e = np.roll(a, -1, 0) - a; worst = (CLEAR, None)
            for o, r in zip(old, town['roads']):
                q = o[np.hypot(*(o - a.mean(0)).T) < 40]
                if r['kind'] == 'track' or not len(q): continue
                t = np.clip(((q[:, None] - a) * e).sum(2) / np.maximum((e * e).sum(1), 1e-9), 0, 1); gap = np.hypot(*np.moveaxis(q[:, None] - (a + e * t[..., None]), 2, 0)).min(1); k = gap.argmin()
                if gap[k] - r['half'] < worst[0]: worst = (gap[k] - r['half'], (a.mean(0) - q[k]) / np.hypot(*(a.mean(0) - q[k])))
            if worst[1] is None: break
            a += worst[1] * (CLEAR - worst[0] + 0.1)
        k = int(np.abs(a.mean(0)).argmax()); s = np.sign(a.mean(0)[k]); over = REACHED - (a[:, k] * s).min()
        if over > MOST: print('  left out, %.1f m inside the old land: house at' % over, a.mean(0).round()); continue
        if over > 0: a[:, k] += s * over
        if not np.allclose(a, b['points']): print('  moved off a street or the old land: house at', a.mean(0).round(), 'by %.1f m' % np.hypot(*(a - b['points'])[0])); b = {**b, 'points': a.round(2).tolist()}
        for fx, fz in FRONT:
            if np.hypot(fx - x, fz - z) < 14: b = {**b, 'front': {'x': fx, 'z': fz}}
        houses.append(b)
    ring['buildings'] = houses; print(len(houses), 'buildings')
ring['roads'] = [dict(kind=k, half=h, paint=c, points=[[round(float(x), 2), round(float(z), 2)] for x, z in thin(p[np.abs(p).max(1) < EDGE])]) for (k, h, c, *_), p in zip(ROADS, runs)]
for r in ring['roads']:                                 # a street that runs into a house is a mistake in the tracing
    for b in ring.get('buildings', []):
        a = np.array(b['points'], float); e = np.roll(a, -1, 0) - a; q = even(r['points'], 1); q = q[np.hypot(*(q - a.mean(0)).T) < 60]
        if len(q):
            t = np.clip(((q[:, None] - a) * e).sum(2) / np.maximum((e * e).sum(1), 1e-9), 0, 1); gap = np.hypot(*np.moveaxis(q[:, None] - (a + e * t[..., None]), 2, 0)).min() - r['half']
            if gap < 0.7: print('  too near: %.1f m' % gap, r['kind'], 'street', q[len(q) // 2].round(), 'house at', a.mean(0).round())
(SRC / 'ring.json').write_text(json.dumps(ring, separators=(',', ':'))); print(len(ring['roads']), 'streets,', sum(len(r['points']) for r in ring['roads']), 'points,', (SRC / 'ring.json').stat().st_size, 'bytes')
