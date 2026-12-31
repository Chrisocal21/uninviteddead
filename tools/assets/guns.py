"""Makes the guns in your hands from nothing but numbers: game/public/assets/weapons/pistol.glb, shotgun.glb, pump.glb and rifle.glb. All are our own designs.

    python tools/assets/guns.py [pistol|shotgun|pump|rifle] [--draft] [--blender <path>]

Everything is in mm: x to the right, y up, -z towards the muzzle. The origin is the game's own for each gun, so sights, mounts and hands stay where
they are. Every piece that moves is its own node, hung from the point it turns round. `solid.py` holds the tools.
"""
import argparse, pathlib, sys, time
from concurrent.futures import ThreadPoolExecutor
import numpy as np
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from solid import *

t0 = time.time(); OUT = pathlib.Path(__file__).resolve().parents[2] / 'game/public/assets/weapons'
xyz = lambda p: (p[:, 0], p[:, 1], p[:, 2])


class Part:
    """`f`: its shape. `carve`: how deep small detail goes in (mm), only in the picture. `look`: what it is made of there. `turn`: the point it hangs from."""
    def __init__(self, name, f, look, box, tris, material, turn=(0, 0, 0), parent=None, carve=None, step=0.5, dense=1.0, angle=1.15, mesh=None, alone=False, fixed=False):
        self.__dict__.update(locals())


# ======================================================================= what things are made of
def worn(base, bright, at, seed, wear, cav, rough, metal, edge=1.0, dirt='#2a241c', shine=0.3):
    """Old metal: darker in patches, bright where hands and holsters rub it, dirt where nobody wipes."""
    big, mid, fine = noise(at, 26, seed, 2), noise(at, 7, seed + 5, 2), noise(at * np.array([1, 1, 0.35], F), 0.9, seed + 9, 1)
    c = line(base) * (0.82 + 0.36 * big + 0.12 * (fine - 0.5))[:, None]; r = rough + 0.16 * (mid - 0.5) + 0.08 * (fine - 0.5); m = np.full(len(at), metal, F)
    rub = near(ease(wear * edge + 0.30 * (mid - 0.5) + 0.16 * (fine - 0.5), 0.10, 0.34), 0, 1); c = mix(c, line(bright) * (0.8 + 0.4 * fine)[:, None], (rub * 0.86)[:, None]); r = mix(r, shine, rub); m = mix(m, 1.0, rub)
    dust = near(ease(cav + 0.35 * (mid - 0.5), 0.30, 0.95), 0, 1) * (1 - rub); c = mix(c, line(dirt), (dust * 0.42)[:, None]); r = mix(r, 0.86, dust * 0.7); m = mix(m, 0.1, dust * 0.7); return c, r, m
def moulded(base, at, seed, wear, cav, rough):
    """Gun plastic: matt, a little shiny and pale where it is rubbed."""
    big, mid, fine = noise(at, 22, seed, 2), noise(at, 5, seed + 3, 2), noise(at, 0.8, seed + 7, 1); rub = near(ease(wear + 0.3 * (mid - 0.5), 0.16, 0.5), 0, 1)
    c = line(base) * (0.86 + 0.28 * big + 0.16 * (fine - 0.5))[:, None]; c = mix(c, line('#5d5b57'), (rub * 0.5)[:, None]); dust = ease(cav + 0.3 * (mid - 0.5), 0.35, 1.0); c = mix(c, line('#3a3226'), (dust * 0.34)[:, None])
    return c, rough + 0.12 * (mid - 0.5) + 0.06 * (fine - 0.5) - 0.13 * rub + 0.1 * dust, np.full(len(at), 0.0, F)


# ======================================================================= the pistol
TILT = 0.22; TC, TS = np.cos(TILT), np.sin(TILT)
along_grip = lambda y, z: (y * TC - (z - 50) * TS, y * TS + (z - 50) * TC)  # up it, and back across it
SLIDE_BACK, SLIDE_FRONT = 65, -135
SLIDE_CUT = corners([(-12.2, 32.6, 0.5), (12.2, 32.6, 0.5), (12.9, 34.0, 0.6), (12.9, 50.6, 1.4), (9.9, 57.6, 1.2), (7.4, 60.4, 0.8), (-7.4, 60.4, 0.8), (-9.9, 57.6, 1.2), (-12.9, 50.6, 1.4), (-12.9, 34.0, 0.6)], 4)
def grooves(z, y, first, n, pitch, lean): i = z + (y - 47) * lean - first; return np.abs(i - np.clip(np.round(i / pitch), 0, n - 1) * pitch)
LOW = 3.0  # the slide, the barrel and the hammer sit this much lower than their own drawing
def pistol_slide(p):
    x, y, z = xyz(p); y = y + LOW; ax = np.abs(x); d = thick(outline(x, y, SLIDE_CUT), z + 35, 100, 0.8)
    d = both(d, (ax - 12.9 + (-126 - z) * 0.36) / 1.063, 0.8); d = both(d, (y - 60.4 + (-124 - z) * 0.42) / 1.085, 0.8); d = both(d, (32.6 - y + (-130 - z) * 0.35) / 1.06, 0.5)  # the nose slims
    d = cut(d, block(ax, y, z, (14.6, 36.4, -97), (2.9, 4.6, 45), 0.9), 0.3)  # a step along the lower side
    d = cut(d, block(ax, y, z, (14.0, 52.6, -72), (2.2, 1.0, 34), 0.5), 0.3)  # and a long shallow cut above it
    g = np.sqrt(np.minimum(grooves(z, y, 23.5, 10, 3.7, 0.30), 5) ** 2 + (ax - 13.3) ** 2) - 1.25; d = cut(d, np.maximum(g, np.maximum(35.4 - y, y - 55.5)), 0.15)
    g = np.sqrt(np.minimum(grooves(z, y, -121.0, 6, 3.7, 0.30), 5) ** 2 + (ax - 13.3) ** 2) - 1.25; d = cut(d, np.maximum(g, np.maximum(43.0 - y, y - 55.5)), 0.15)
    d = cut(d, block(x, y, z, (4.0, 58.4, -17.5), (10.8, 8.6, 25.4), 1.3), 0.4)  # the port, open to the top and the right
    d = cut(d, block(x, y, z, (0, 33, -52), (9.2, 17.4, 78), 1.0)); d = cut(d, np.maximum(np.hypot(x, y - 47.5) - 7.6, z + 40), 0.4)  # hollow, and bored for the barrel
    d = cut(d, block(x, y, z, (0, 38, 63), (4.3, 10.5, 9), 0.6), 0.4)  # the hammer's slot
    d = join(d, thick(outline(z, y, [(43.5, 59.4), (47.5, 68.4, 0.7), (55.8, 68.4, 0.5), (57.6, 59.4)]), x, 9.0, 0.5)); d = cut(d, block(x, y, z, (0, 69.4, 50), (2.25, 4.9, 12), 0.3), 0.1)  # the rear sight and its notch
    d = join(d, thick(outline(z, y, [(-124.5, 59.0), (-121.2, 68.4, 0.7), (-116.0, 68.4, 0.3), (-115.4, 59.0)]), x, 1.75, 0.3)); return d
P9 = engraved('P9', 5.2); MAKER = engraved('NORTHLINE', 2.5); BORE = engraved('9x19', 2.5); NUMBER = engraved('NL 02401', 2.1)
def strokes(seed, n, box, lean, long):
    """Scratches: n short lines in a field `box` (z0, z1, y0, y1), mostly one way. Gives how far a point is from the nearest, and how hard that one was pressed."""
    g = np.random.default_rng(seed); z, y = g.uniform(box[0], box[1], n), g.uniform(box[2], box[3], n); a = g.normal(lean, 0.34, n); l = g.gamma(1.6, long / 1.6, n); w = g.uniform(0.25, 1, n)
    def at(pz, py):
        best, hard = np.full(pz.shape, 9.0, F), np.zeros(pz.shape, F)
        for k in range(n): u, v = pz - z[k], py - y[k]; t = np.clip(u * np.cos(a[k]) + v * np.sin(a[k]), 0, l[k]); d = np.hypot(u - t * np.cos(a[k]), v - t * np.sin(a[k])) + 0.05 * (t / l[k]); m = d < best; best[m] = d[m]; hard[m] = w[k]
        return best, hard
    return at
RUBS = [strokes(301, 46, (-134, 64, 33, 57), 0.02, 15), strokes(302, 42, (-134, 64, 33, 57), -0.04, 13)]; NICKS = [strokes(303, 12, (-134, 64, 33, 58), 1.1, 3.2), strokes(304, 11, (-134, 64, 33, 58), 1.9, 3.0)]
def slide_scratches(p):
    x, y, z = xyz(p); y = y + LOW; out = np.zeros(len(p), F); side = ease(np.abs(x), 9.4, 10.4)
    for k, m in enumerate((x < 0, x >= 0)):
        for f, thin in ((RUBS[k], 0.10), (NICKS[k], 0.17)): d, w = f(z[m], y[m]); out[m] = np.maximum(out[m], w * ease(thin - d, 0, thin * 0.7))
    return out * side
def slide_pits(p): return ease(noise(p, 0.8, 311, 1), 0.74, 0.88) * ease(noise(p, 11, 312, 2), 0.56, 0.72)
def slide_carve(p):
    x, y, z = xyz(p); y = y + LOW; ax = np.abs(x); top = ease(y, 59.6, 60.2) * ease(5.4 - ax, 0, 0.6); deep = 0.36 * ease(0.62 - ribs(x, 1.8), 0, 0.5) * top * np.maximum(ease(z, -111, -110) * ease(-z, 45, 46), ease(z, 11.5, 12.5) * ease(-z, -41, -40))
    left = ease(-x, 11.8, 12.3); deep = np.maximum(deep, 0.22 * left * np.maximum.reduce([ease(0.34 - P9(z + 56, y - 43.2), 0, 0.2), ease(0.23 - MAKER(z + 42, y - 46.2), 0, 0.14), ease(0.23 - BORE(z + 42, y - 42.8), 0, 0.14)]))
    right = ease(x, 11.8, 12.3); deep = np.maximum(deep, 0.15 * right * ease(0.21 - NUMBER(-z - 68, y - 46.4), 0, 0.14)); deep = np.maximum(deep, 0.5 * right * ease(0.35 - np.abs(np.maximum(np.abs(z - 21) - 12, np.abs(y - 47.6) - 1.9)), 0, 0.3))  # the claw that pulls the empty out
    deep = np.maximum(deep, 0.10 * slide_scratches(p)); deep = np.maximum(deep, 0.13 * slide_pits(p))
    back = ease(z, 64.4, 64.9); return np.maximum(deep, back * np.maximum(0.4 * ease(0.3 - np.abs(np.maximum(ax - 5.4, np.abs(y - 45.8) - 10.4)), 0, 0.3), 1.2 * ease(1.7 - np.hypot(x, y - 51.4), 0, 0.4)))
def slide_look(p, n, wear, cav):
    """Dark steel that was blue once: brushed along its length, silver where the holster and the hands rub, a little rust where nobody wipes."""
    x, y, z = xyz(p); y = y + LOW; ax = np.abs(x); sight = ((y > 60.7) & ((z > 42) | ((ax < 2.5) & (z < -114)))).astype(F)
    big, mid = noise(p, 24, 11, 2), noise(p, 6, 16, 2); brush = noise(p * np.array([1, 1, 0.045], F), 0.62, 20, 1); film = noise(p, 13, 23, 2)
    c = line('#666a6d') * (0.78 + 0.34 * big + 0.34 * (brush - 0.5))[:, None]; c = mix(c, line('#535a64'), (ease(film, 0.52, 0.74) * 0.40)[:, None]); c = mix(c, line('#6f6558'), (ease(-film, -0.40, -0.24) * 0.36)[:, None])  # what is left of the blue, and where it went brown
    r = 0.50 + 0.20 * (mid - 0.5) + 0.18 * (brush - 0.5); m = np.full(len(p), 0.46, F)
    nose = ease(-z, 104, 134) * ease(noise(p * np.array([1, 1, 0.5], F), 5, 3, 2), 0.40, 0.72); ridge = 0.13 * ease(y, 55, 60) + 0.10 * ease(-np.abs(y - 51), -2.4, 0); rub = near(ease(wear * 1.05 + 0.20 * nose + ridge + 0.30 * (mid - 0.5) + 0.22 * (brush - 0.5), 0.12, 0.40), 0, 1)
    c = mix(c, line('#bdbebb') * (0.66 + 0.55 * brush)[:, None], (rub * 0.72)[:, None]); r = mix(r, 0.31, rub); m = mix(m, 1.0, rub)
    cuts = slide_scratches(p); c = mix(c, line('#b4b5b3'), (cuts * 0.42)[:, None]); r = mix(r, 0.30, cuts); m = mix(m, 1.0, cuts)
    pits = slide_pits(p); damp = near(ease(cav + 0.45 * (mid - 0.5), 0.34, 0.92) * ease(noise(p, 8, 41, 2), 0.42, 0.66) + 0.8 * pits, 0, 1); c = mix(c, line('#5b3a25') * (0.6 + 0.8 * noise(p, 1.4, 43, 1))[:, None], (damp * 0.62)[:, None]); r = mix(r, 0.86, damp); m = mix(m, 0.15, damp)
    dust = near(ease(cav + 0.35 * (mid - 0.5), 0.28, 0.95), 0, 1) * (1 - rub); c = mix(c, line('#1c1a18'), (dust * 0.46)[:, None]); r = mix(r, 0.84, dust * 0.7); m = mix(m, 0.1, dust * 0.7)
    paint_ = ease(-x, 11.8, 12.3) * np.maximum(ease(0.30 - P9(z + 56, y - 43.2), 0, 0.12), 0) * ease(noise(p, 2.2, 47, 1), 0.36, 0.56); c = mix(c, line('#b9b4a6'), (paint_ * 0.8)[:, None]); r = mix(r, 0.7, paint_); m = mix(m, 0.0, paint_)  # white paint in the letters, half of it gone
    c2, r2, m2 = worn('#1d1d1e', '#777672', p, 12, wear * 0.7, cav, 0.66, 0.1); c, r, m = mix(c, c2, sight[:, None]), mix(r, r2, sight), mix(m, m2, sight)
    inner = ease(10.6 - ax, 0, 0.8) * ease(50 - y, 0, 1) * ease(z, -134, -133) * ease(63 - z, 0, 1); return mix(c, line('#111111'), inner[:, None] * 0.85), mix(r, 0.6, inner), m
def pistol_barrel(p):
    x, y, z = xyz(p); y = y + LOW; r = np.hypot(x, y - 47.5); d = rod(x, y - 47.5, z, 7.05, -136.6, 2, 0.7); d = join(d, block(x, y, z, (0.6, 49.4, -20), (7.0, 10.6, 22.8), 1.1)); d = both(d, (y - 59.5 + 0.85 * np.maximum(np.abs(x - 0.4) - 4.4, 0)) / 1.2, 0.5)
    d = cut(d, np.maximum(r - 4.6, z + 112), 0.5); d = cut(d, np.maximum(r - 5.7 + (z + 136.6) * 0.5, z + 134.8), 0.2)
    return join(d, cut(rod(x, y - 37.0, z, 2.9, -134.4, -60, 0.4), rod(x, y - 37.0, z, 1.2, -140, -131, 0.2)))
def barrel_carve(p):
    x, y, z = xyz(p); y = y + LOW; spring = ease(39.6 - y, 0, 1) * ease(z, -131.5, -131); return np.maximum(spring * 0.6 * ease(0.8 - ribs(z + np.arctan2(y - 37.0, x) * 0.45, 2.9), 0, 0.7), 0.14 * ease(y, 58.8, 59.3) * ease(0.22 - engraved('9 x 19', 2.8)(z + 34, x + 1.4), 0, 0.14))
def barrel_look(p, n, wear, cav):
    x, y, z = xyz(p); y = y + LOW; c, r, m = worn('#8b8780', '#c9c4ba', p, 21, wear, cav, 0.36, 0.95, 0.9, dirt='#1c1712'); soot = near(ease(-z, 126, 136.5) * (0.5 + noise(p, 6, 2, 2)), 0, 1); hole = ease(5.4 - np.hypot(x, y - 47.5), 0, 0.9) * ease(-z, 100, 103); c = mix(c, line('#25211d'), (soot * 0.6)[:, None]); return mix(c, line('#060606'), hole[:, None]), mix(r + soot * 0.18, 0.7, hole), mix(m, 0.2, hole)

FRONT_STRAP = [(-90, -23.2), (-70, -23.2), (-40, -23.9), (-14, -23.0), (4, -22.4), (20, -22)]; BACK_STRAP = [(-90, 22.6), (-78, 22.8), (-62, 23.0), (-42, 24.7), (-24, 23.6), (-6, 20.0), (6, 21.0), (20, 23)]; HALF = [(-90, 15.2), (-78, 15.2), (-44, 15.7), (-20, 15.0), (4, 14.2), (20, 13.8)]
def pistol_grip(x, u, w, more=0.0): a, b = curve(u, FRONT_STRAP), curve(u, BACK_STRAP); return oval(x, w - (a + b) / 2, curve(u, HALF) + more, (b - a) / 2 + more, 2.75)
def pistol_frame(p):
    x, y, z = xyz(p); ax = np.abs(x); u, w = along_grip(y, z)
    d = thick(outline(z, y, [(-120.6, 30.2, 0.5), (-122.6, 22, 1.5), (-120.6, 11.6, 3), (-113, 8.6, 2), (-46, 8.6, 3), (-34, 3.0, 4), (24, 1, 3), (62, 4, 5), (68, 14, 5), (70, 24, 3), (67, 30.2, 0.8)]), x, 13.4, 1.8)
    grip = both(pistol_grip(x, u, w), np.abs(u + 34) - 42.4, 0.8); d = join(d, grip, 5)
    tz, ty = near(z, 58, 77.5), 0; lip = np.hypot(z - tz, (y - 21.6 + 0.05 * (z - 60)) * 1.0) - (5.6 - 0.07 * near(z - 58, 0, 20)); tail = thick(lip, x, 11.6 - 0.12 * near(z - 62, 0, 20), 2.6); d = join(d, tail, 6)  # over the web of the hand
    guard = np.maximum(outline(z, y, [(-41, 9), (-42.6, -8, 3), (-38.6, -25.5, 4), (-31, -29.6, 4), (8, -29.6, 6), (21, -23, 5), (31, 2), (30, 9)]), -outline(z, y, [(-36, 3.4, 2), (-37, -8, 3), (-33.6, -21.6, 4), (-28, -25, 4), (6, -25, 5), (16.4, -18.6, 5), (18.6, -4, 4), (17, 3.4, 2)])); d = join(d, thick(guard, x, 5.2 + 1.6 * ease(y, -8, 6), 1.7), 2.6)
    d = cut(d, block(ax, y, z, (14.3, 15.6, -90), (2.6, 1.9, 34), 0.5), 0.3)
    for at in (-108, -96, -84): d = cut(d, block(x, y, z, (0, 7.8, at), (16, 3.6, 2.7), 0.4), 0.3)  # the rail
    for s in (-1, 1): d = cut(d, np.sqrt(((x - s * 21.5) / 1.0) ** 2 + ((y - 12.4) / 1.25) ** 2 + ((z - 26) / 3.4) ** 2) - 8.2, 2.2)  # a rest for the thumb
    d = cut(d, block(x, y, z, (0, 34, -14), (9.2, 16, 34), 1.0)); return cut(d, np.maximum(oval(x, w + 0.4, 11.6, 18.6, 4), u + 60), 0.6)
def panel(p): x, y, z = xyz(p); u, w = along_grip(y, z); return ease(u, -73, -71.6) * ease(-u, 7, 8.4 + 3 * ease(w, 0, 16)) * ease(np.abs(x), 9.6, 11.2) * ease(18.4 - np.abs(w - 0.6), 0, 1.4)
def frame_carve(p):
    x, y, z = xyz(p); u, w = along_grip(y, z); g = panel(p); row = np.round(u / 1.62); dot = np.hypot(u - row * 1.62, (w + (row % 2) * 0.95) - np.round((w + (row % 2) * 0.95) / 1.9) * 1.9); deep = g * 0.42 * ease(dot, 0.42, 0.86); inner = g * (1 - g) * 4; deep = np.maximum(deep, inner * 0.3)
    strap = ease(u, -72, -71) * ease(-u, 10, 11) * ease(9.4 - np.abs(x), 0, 1.4) * np.maximum(ease(-w, 19, 20.5), ease(w, 17.5, 19)); deep = np.maximum(deep, strap * 0.55 * ease(0.9 - ribs(u, 2.5), 0, 0.8)); front = ease(-z, 38.4, 39.6) * ease(-y, 5, 6) * ease(4.6 - np.abs(x), 0, 0.6); return np.maximum(deep, front * 0.5 * ease(0.8 - ribs(y, 2.3), 0, 0.7))
def frame_look(p, n, wear, cav): g = panel(p); c, r, m = moulded('#28282a', p, 41, wear, cav, 0.68); return c * (1 - 0.18 * g)[:, None], r + 0.12 * g, m
def pistol_controls(p):
    x, y, z = xyz(p); ax = np.abs(x); d = thick(outline(z, y, [(-24, 26.8, 1), (-24, 23.2, 1), (-6, 22.4, 2), (4, 20.6, 2), (15.5, 21.4, 2), (16.4, 25.4, 1.5), (6, 27.4, 2)]), x + 14.6, 1.7, 0.6); d = join(d, block(x, y, z, (-16.1, 24.0, 10), (1.5, 1.7, 5.4), 0.8), 1.0)  # what holds the slide open
    d = join(d, np.maximum(np.hypot(y - 19.4, z + 38) - 4.2, np.abs(x + 14.2) - 1.7), 0.4); d = join(d, block(x, y, z, (-15.1, 19.6, -33), (1.2, 1.5, 6), 0.7), 0.8)  # the take-down lever
    d = join(d, thick(oval(z - 35.6, y + 5.2, 4.3, 3.3, 2.6), x + 14.2, 1.7, 0.7))  # the magazine's catch
    for at in ((-47, 15), (22.5, 14.4), (42, 16.6), (-4, 13.2)): d = join(d, np.maximum(np.hypot(z - at[0], y - at[1]) - 1.75, ax - 13.95))
    return join(d, block(x, y, z, (0, 8.8, -66), (6, 0.6, 9), 0.3))
def controls_carve(p):
    x, y, z = xyz(p); return np.maximum(0.45 * ease(-x, 16.4, 16.9) * ease(0.6 - ribs(z, 1.9), 0, 0.5) * ease(z, 5, 6), 0.4 * ease(-x, 15.0, 15.6) * ease(-y, 1, 2) * ease(0.6 - ribs(y, 1.7), 0, 0.5))
def pistol_trigger(p):
    x, y, z = xyz(p); d = thick(outline(z, y, [(5.6, 4.5), (5.2, -2.4, 2), (2.2, -9.4, 3), (0.2, -15.4, 1.6), (-3.6, -18.6, 1.2), (-6.4, -18.2, 1), (-5.0, -14.4, 2), (-3.0, -8.4, 3), (-2.4, -1.6, 2), (-3.2, 4.5)]), x, 3.5, 1.1); return d
def trigger_carve(p): x, y, z = xyz(p); return 0.42 * ease(0.35 - np.abs(np.abs(x) - 1.25), 0, 0.3) * ease(-y, 1.5, 2.5) * ease(y, -17.4, -16.4)
def pistol_hammer(p):
    x, y, z = xyz(p); y = y + LOW; d = thick(np.hypot(z - 71.2, y - 50.8) - 5.3, x, 3.3, 0.9); d = join(d, thick(outline(z, y, [(57, 28), (66, 27), (71.5, 42), (75, 47), (68, 53), (64.6, 48.5), (62.8, 40)]), x, 3.3, 0.9), 1.6); return cut(d, np.hypot(z - 71.4, y - 50.9) - 2.35, 0.5)
def hammer_carve(p): x, y, z = xyz(p); y = y + LOW; return 0.4 * ease(0.55 - ribs(np.arctan2(y - 50.8, z - 71.2) * 5.3, 1.5), 0, 0.4) * ease(np.hypot(z - 71.2, y - 50.8), 4.4, 5.0) * ease(z + 0.7 * y, 106, 108)
def small_steel(seed, base='#302c27', rough=0.5): return lambda p, n, wear, cav: worn(base, '#aa9e89', p, seed, wear, cav, rough, 0.45, 0.95)
def pistol_magazine(p):
    x, y, z = xyz(p); u, w = along_grip(y, z); body = both(oval(x, w + 0.4, 10.9, 17.6, 4.5), np.abs(u + 32) - 45, 0.6); body = both(body, (np.abs(x) - 10.9 + 0.55 * np.maximum(u - 1, 0)) / 1.1, 0.5)
    foot = both(pistol_grip(x, u, w - 0.2, 0.5), np.abs(u + 80.6) - 3.9, 1.6); foot = join(foot, both(both(oval(x, w + 21, 11, 6, 3), np.abs(u + 80.6) - 3.6, 1.2), -(w + 30)), 2)  # the base sticks out a little in front
    return join(body, foot)
def magazine_carve(p):
    x, y, z = xyz(p); u, w = along_grip(y, z); holes = np.minimum(np.abs(((u + 6) / 8.6) % 1 - 0.5) * 8.6, 9); side = ease(np.abs(x), 10, 10.6) * ease(u, -66, -65); return np.maximum(side * 0.9 * ease(1.5 - np.hypot(holes, w - 6), 0, 0.4) * ease(-u, 6, 8), ease(-u, 82.6, 83.6) * 0.5 * ease(0.5 - np.abs(np.maximum(np.abs(x) - 7, np.abs(w) - 12)), 0, 0.4))
def magazine_look(p, n, wear, cav):
    x, y, z = xyz(p); u, w = along_grip(y, z); foot = ease(-u, 75.8, 76.2); c, r, m = worn('#3a3937', '#a39d92', p, 51, wear, cav, 0.44, 0.7); c2, r2, m2 = moulded('#262625', p, 42, wear, cav, 0.62); return mix(c, c2, foot[:, None]), mix(r, r2, foot), mix(m, m2, foot)
def pistol_round(p): x, y, z = xyz(p); y, z = y - 9.4, z - 41.5; u, w = y * TC + z * -TS, z; r = np.hypot(x, y + 0.02 * z); t = near((-z - 3) / 11, 0, 1); return np.maximum(np.maximum(r - 4.95 * np.sqrt(np.maximum(1 - t ** 2.4, 0.0004)), z - 15), -z - 14.2) * 0.8
def round_look(p, n, wear, cav): x, y, z = xyz(p); tip = ease(-(z - 41.5), 2.6, 3.2); g = noise(p, 3, 5, 2); return mix(line('#b08a45')[None], line('#a4643f')[None], tip[:, None]) * (0.75 + 0.5 * g)[:, None], 0.27 + 0.14 * g, np.full(len(p), 1.0, F)

def pistol():
    steel, frame = 'pistol slide', 'pistol frame'
    return [
        Part('slide', pistol_slide, slide_look, ((-14, 29, -136), (14, 67, 66)), 5600, steel, carve=slide_carve, step=0.5, dense=1.25),
        Part('barrel', pistol_barrel, barrel_look, ((-9, 30, -138), (9, 58, 5)), 1500, 'pistol small', turn=(0, 44.5, -5), carve=barrel_carve, step=0.55, dense=0.9),
        Part('frame', pistol_frame, frame_look, ((-17, -78, -124), (17, 32, 86)), 5600, frame, carve=frame_carve, step=0.6),
        Part('controls', pistol_controls, small_steel(61, '#2b2c2e'), ((-18, -11, -69), (15, 28, 45)), 1100, 'pistol small', carve=controls_carve, step=0.4, dense=1.1),
        Part('trigger', pistol_trigger, small_steel(62, '#232324', 0.44), ((-4, -20, -8), (4, 6, 7)), 340, 'pistol small', turn=(0, 1, 2), carve=trigger_carve, step=0.4),
        Part('hammer', pistol_hammer, small_steel(63, '#2b2c2e'), ((-4, 23, 56), (4, 54, 77)), 520, 'pistol small', turn=(0, 28, 61.5), carve=hammer_carve, step=0.4, dense=1.2),
        Part('magazine', pistol_magazine, magazine_look, ((-17, -90, 15), (17, 14, 90)), 1100, 'pistol small', carve=magazine_carve, step=0.6, dense=0.75, alone=True),
        Part('round', pistol_round, round_look, ((-6, 3, 26), (6, 16, 58)), 260, 'pistol small', parent='magazine', step=0.4, dense=0.8, alone=True),
    ]


# ======================================================================= the shotgun: an old double with two hammers and two triggers, sawn off at both ends
LONG = 305; HINGE = (0, 12, -26)
run = lambda z: near(-z / LONG, 0, 1)
TUBE = [(-320, 11.5), (-300, 11.6), (-180, 12.2), (-80, 13.3), (-30, 13.9), (20, 14.0)]
apart = lambda z: 14.0 - 1.6 * run(z); tube = lambda z: curve(z, TUBE); RIB = lambda z: 62.4 - 2.4 * run(z)
sawn = lambda x, y, z: -z - LONG + 0.030 * x + 0.022 * (y - 46)  # where the hacksaw went: not quite square. Over 0 is gone
BEAD = -296
def two_barrels(x, y, z): return np.hypot(np.abs(x) - apart(z), y - 46) - tube(z)
def shotgun_barrels(p):
    x, y, z = xyz(p); ax = np.abs(x); end = np.maximum(sawn(x, y, z), z); d = both(two_barrels(x, y, z), end, 0.4)
    rib = np.maximum(np.maximum(ax - 4.3 + 0.6 * run(z), y - RIB(z) - 0.02 * x * x), 46 - y); d = join(d, both(rib, np.maximum(sawn(x, y, z), z + 1.5), 0.25), 0.8); low = np.maximum(np.maximum(ax - 5, 36.5 - y), y - 46); d = join(d, both(low, np.maximum(sawn(x, y, z), z + 190), 0.25), 1.0)
    bore = np.hypot(ax - apart(z), y - 46); d = cut(d, np.maximum(bore - 9.3, z + 240), 0.3); d = cut(d, np.maximum(bore - 10.5, -z - 66), 0.3); d = cut(d, np.maximum(bore - 11.6, -z - 1.9), 0.1)
    return join(d, np.maximum(np.hypot(x, z - BEAD) - 2.3, np.hypot(np.hypot(x, z - BEAD), y - RIB(BEAD) + 0.5) - 3.0))  # the head of a brass screw for a bead: the real one went with the barrels
def barrels_mesh():
    """Built ring by ring, so the long edges run straight and true."""
    pts, faces, n = [], [], 0; Z = [0, -0.6, -30, -90, -180, -270, -300, -304.6, -305]; S = 32; a = np.arange(S) / S * 2 * np.pi
    def rings(rows, turn=False):
        nonlocal n
        k = len(rows[0]); rows = [r + np.where(r[:, 2:] < -285, np.concatenate([0 * r[:, :2], (0.030 * r[:, :1] + 0.022 * (r[:, 1:2] - 46))], 1), 0) for r in rows]; pts.extend(np.concatenate(rows)); f = [(n + i * k + j, n + i * k + (j + 1) % k, n + (i + 1) * k + (j + 1) % k, n + (i + 1) * k + j) for i in range(len(rows) - 1) for j in range(k)]; faces.extend([q[::-1] for q in f] if turn else f); n += len(rows) * k
    def ring(side, z, r): return np.stack([side * apart(np.float32(z)) + r * np.cos(a), 46 + r * np.sin(a), np.full(S, z)], 1)
    for side in (-1, 1):
        out = [ring(side, z, float(tube(np.float32(z))) - (0.4 if z in (0, -305) else 0)) for z in Z]; front = [ring(side, -305, 9.65), ring(side, -304.6, 9.3), ring(side, -240, 9.3), ring(side, -240, 0.2)]; back = [ring(side, 0, 11.7), ring(side, -1.9, 11.5), ring(side, -1.9, 10.6), ring(side, -66, 10.4), ring(side, -66, 0.2)]; rings(back[::-1] + out + front, True)
    def strip(half, lo, hi, zs):  # a bar between the two tubes
        rows = [np.array([(-half(z), lo(z), z), (half(z), lo(z), z), (half(z), hi(z) - 0.3, z), (half(z) - 0.4, hi(z), z), (0, hi(z) - 0.25, z), (-half(z) + 0.4, hi(z), z), (-half(z), hi(z) - 0.3, z)]) for z in zs]; c = lambda r: np.repeat(r.mean(0)[None], 7, 0); rings([c(rows[0])] + rows + [c(rows[-1])], True)
    strip(lambda z: 4.3 - 0.6 * float(run(z)), lambda z: 48, lambda z: float(RIB(z)), [-1.5, -60, -130, -210, -270, -304.9]); strip(lambda z: 5, lambda z: 36.5, lambda z: 44, [-190, -240, -270, -304.9])
    b = np.arange(12) / 12 * 2 * np.pi; top = float(RIB(BEAD)); ringed = lambda r, y: np.stack([r * np.cos(b), np.full(12, y), BEAD - r * np.sin(b)], 1)
    rings([ringed(2.3, top - 1), ringed(2.3, top + 1.4), ringed(1.75, top + 1.95), ringed(0.95, top + 2.35), ringed(0.05, top + 2.5)], True)
    return np.array(pts, F), np.array(faces)
def shotgun_lump(p): x, y, z = xyz(p); return cut(block(x, y, z, (0, 21, -31), (8.4, 14, 29), 1.2), np.hypot(y - HINGE[1], z - HINGE[2]) - 6.4, 0.3)
def rust(p, seed, much):
    """Where it has been wet and nobody wiped it off: 0 to 1, in freckles that run together."""
    return near(ease(noise(p * np.array([1, 1, 0.55], F), 30, seed, 3) + 0.30 * (noise(p, 2.6, seed + 4, 1) - 0.5) + much, 0.56, 0.74), 0, 1)
def rusted(p, c, r, m, seed, much):
    k = rust(p, seed, much); g = noise(p, 1.7, seed + 8, 1); brown = mix(line('#3d2314'), line('#7d4a26'), (g * noise(p, 9, seed + 9, 1) * 1.7)[:, None]); return mix(c, brown, (k * 0.80)[:, None]), mix(r, 0.88, k), mix(m, 0.15, k * 0.85)
def pits(p, seed, much): return 0.16 * rust(p, seed, much) * ease(noise(p, 1.5, seed + 8, 1), 0.52, 0.72)
def barrels_carve(p):
    x, y, z = xyz(p); top = ease(y, RIB(z) - 0.8, RIB(z) - 0.5) * ease(3.4 - np.abs(x), 0, 0.4) * ease(-z, 6, 7) * ease(z, -286, -285); deep = 0.26 * top * ease(0.5 - ribs(z, 1.9), 0, 0.45); end = ease(sawn(x, y, z), -0.5, -0.3)
    deep = np.maximum(deep, 0.16 * ease(-x, 15, 17) * np.maximum(ease(0.24 - engraved('NORTHLINE  S/12', 2.9)(z + 108, y - 49.5), 0, 0.14), 0)); deep = np.maximum(deep, end * 0.20 * ease(0.45 - ribs(y + 0.35 * x + 0.8 * noise(p, 5, 73), 1.15), 0, 0.4))  # the file went over the cut once
    slot = ease(y, RIB(BEAD) + 1.4, RIB(BEAD) + 1.8) * ease(2.4 - np.hypot(x, z - BEAD), 0, 0.2); return np.maximum(np.maximum(deep, slot * 0.6 * ease(0.45 - np.abs(x * 0.94 + (z - BEAD) * 0.34), 0, 0.2)), pits(p, 75, 0.0) * (1 - end))
def barrels_look(p, n, wear, cav):
    x, y, z = xyz(p); out = sawn(x, y, z); wear = np.where(z < -240, 0.45 * ease(out, -2.4, -0.4), wear)  # the wall at the muzzle is no worn edge
    hands = 0.10 * ease(noise(p, 21, 76, 2), 0.5, 0.8); c, r, m = worn('#3b3732', '#a59a88', p, 71, wear + hands, cav, 0.42, 0.62, 0.9, dirt='#33261a'); brown = near(ease(noise(p * np.array([1, 1, 0.4], F), 34, 74, 3), 0.48, 0.78), 0, 1); c = mix(c, line('#4a3a2c'), (brown * 0.5)[:, None]); r = r + 0.14 * brown
    c, r, m = rusted(p, c, r, m, 75, 0.05 * ease(-z, 200, 300)); end = ease(out, -0.6, -0.3); g = noise(p * np.array([1, 0.35, 1], F), 1.1, 77, 1); bare = mix(line('#6f675b'), line('#a39a8b'), g[:, None]); spots = rust(p * 2.2, 78, 0.04); bare = mix(bare, line('#6a3c1e'), (0.75 * spots)[:, None]); c, r, m = mix(c, bare, end[:, None]), mix(r, 0.40 + 0.4 * spots, end), mix(m, 0.95 - 0.7 * spots, end)
    hole = ease(10.9 - np.hypot(np.abs(x) - apart(z), y - 46), 0, 0.8) * ease(np.minimum(-z, -out), 0.8, 22); c, r, m = mix(c, line('#0a0908'), hole[:, None]), mix(r, 0.6, hole), mix(m, 0.4, hole)
    bead = ease(y, RIB(z) + 0.25, RIB(z) + 0.5) * ease(3.4 - np.abs(z - BEAD), 0, 0.3); return mix(c, line('#b98d42') * (0.75 + 0.5 * noise(p, 2, 79, 1))[:, None], bead[:, None]), mix(r, 0.30, bead), mix(m, 1.0, bead)

# what is left of the stock: a line down its middle, and how deep and wide the wood is along it
MIDDLE = [(56, 28), (74, 25.2), (89, 17.6), (101, 6), (111, -7.6), (119.4, -22.6), (126.2, -38.5), (131.6, -55), (136, -71)]
DEEP = [22.3, 21.3, 20.2, 19.6, 19.4, 19.7, 20.3, 21.2, 22.0]; BROAD = [19.6, 18.6, 16.8, 15.7, 15.5, 15.8, 16.4, 17.2, 17.8]
_t = np.linspace(0, len(MIDDLE) - 1, 57); LINE = np.stack([curve(_t, [(i, q[k]) for i, q in enumerate(MIDDLE)]) for k in (0, 1)], 1).astype(F); FAR = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(LINE, axis=0), axis=1))]).astype(F); GRIP = float(FAR[-1])
_at = [float(np.interp(i, _t, FAR)) for i in range(len(MIDDLE))]; deep_at = lambda s: curve(near(s, 0, GRIP), list(zip(_at, DEEP))); broad_at = lambda s: curve(near(s, 0, GRIP), list(zip(_at, BROAD)))
def along_wood(y, z):
    """How far along the grip a point is (mm, past the end too), and how far off its middle line: over 0 towards its back."""
    best = np.full(y.shape, 1e12, F); s, v = np.zeros(y.shape, F), np.zeros(y.shape, F); K = len(LINE) - 1
    for i in range(K):
        a, e = LINE[i], LINE[i + 1] - LINE[i]; L = float(np.hypot(*e)); e = e / L; pz, py = z - a[0], y - a[1]; t = near(pz * e[0] + py * e[1], -1e4 if i == 0 else 0, 1e4 if i == K - 1 else L); dz, dy = pz - e[0] * t, py - e[1] * t; d = dz * dz + dy * dy; m = d < best
        best = np.where(m, d, best); s = np.where(m, FAR[i] + t, s); side = dy * e[0] - dz * e[1]; v = np.where(m, np.sqrt(d) * np.where(side < 0, -1, 1), v)
    return s, v
def strap(back, s0, s1, off, n=7):
    """Points along the back of the grip or its front, `off` above the wood."""
    out = []
    for s in np.linspace(s0, s1, n):
        z, y = np.interp(s, FAR, LINE[:, 0]), np.interp(s, FAR, LINE[:, 1]); e = np.array([np.interp(s + 1, FAR, LINE[:, k]) - np.interp(s - 1, FAR, LINE[:, k]) for k in (0, 1)]); e = e / np.hypot(*e); h = (float(deep_at(np.float32(s))) + off) * (1 if back else -1); out.append((z - e[1] * h, y + e[0] * h))
    return out
TANG = strap(True, 3, 41, 0.7) + strap(True, 41, 3, -4.5); TAIL = strap(False, 20, 60, 1.5, 9) + strap(False, 60, 20, -2.5, 9)
def shotgun_action(p):
    x, y, z = xyz(p); ax = np.abs(x); d = thick(outline(z, y, [(-41, 11, 4), (-36, 29, 3), (0.2, 30.6), (0.2, 57.5, 1), (16, 57.5, 5), (34, 53.5, 8), (61, 49.6, 1), (61, 6, 1), (44, 2.6, 6), (-24, 1.6, 8)]), x, 21.4 - 1.6 * ease(z, 20, 60), 4.4)
    d = join(d, np.maximum(np.sqrt((ax - 14) ** 2 + (y - 46) ** 2 + (0.86 * np.maximum(z - 6, 0)) ** 2) - 15.2, 0.2 - z), 5)  # rounded shoulders behind the barrels
    d = join(d, thick(np.hypot(y - 13, z + 27) - 13.6, x, 20.6, 2.5), 3); d = join(d, thick(outline(z, y, [(0.2, 52), (0.2, 63.0, 1), (15, 62.0, 3), (24, 56, 4), (24, 50)]), x, 6.4, 1.6), 3)  # the knuckle, and the bridge the rib runs into
    d = join(d, thick(outline(z, y, [(20, 57.2), (50, 53.6, 8), *TANG, (20, 48)]), x, np.sqrt(near(1 - (np.maximum(along_wood(y, z)[0] - 34.4, 0) / 6.6) ** 2, 0.01, 1)) * (6.8 - 1.0 * ease(z, 60, 84)), 0.9), 1.0)  # the tang
    ring = np.maximum(outline(z, y, [(16, 7), (13.4, -9, 5), (18.6, -25, 8), (32, -31, 8), (62, -31, 10), (77, -23.5, 9), (84.5, -9, 5), (87, 3), (80, 7)]), -outline(z, y, [(20, 1), (17.4, -9, 5), (22, -22, 7), (33, -27.4, 7), (61, -27.4, 9), (73.8, -20.6, 8), (79.6, -8, 6), (79, 1)])); d = join(d, thick(ring, x, 5.4 - 0.9 * ease(z, 74, 86), 1.9), 2.4)
    d = join(d, thick(outline(z, y, TAIL), x, 4.6 * np.sqrt(near(1 - (np.maximum(along_wood(y, z)[0] - 54, 0) / 6.2) ** 2, 0.01, 1)), 0.9), 1.4)  # the guard's tail, let into the front of the grip
    d = join(d, np.maximum(np.hypot(y - HINGE[1], z - HINGE[2]) - 5.6, ax - 21.6), 0.3)
    for at in ((10, 14, 3.1), (50, 14, 2.7), (52, 40, 2.4)): d = join(d, np.maximum(np.hypot(z - at[0], y - at[1]) - at[2], ax - 21.2 + 1.6 * ease(z, 20, 60)), 0.1)
    d = cut(d, block(x, y, z, (0, 26, -30), (8.9, 20, 31), 0.6), 0.3); d = cut(d, np.hypot(ax - 14, y - 46) - 1.7 + 20 * (np.abs(z) > 3), 0.2)  # where the lump drops in, and the holes of the pins
    return d
def screw(a, b, r, turn): return np.maximum(0.6 * ease(0.40 - np.abs(a * np.cos(turn) + b * np.sin(turn)), 0, 0.2) * ease(r - 0.5 - np.hypot(a, b), 0, 0.3), 0.36 * ease(0.28 - np.abs(np.hypot(a, b) - r), 0, 0.2))
def action_carve(p):
    x, y, z = xyz(p); ax = np.abs(x); side = ease(ax, 17.5, 18.8); frame = np.maximum(np.abs(z - 27) - 27.5, np.abs(y - 26.5) - 17.5); deep = 0.26 * side * ease(0.34 - np.abs(frame + 0.2), 0, 0.26)  # one plain line round the plates, and nothing else: it was never a fine gun
    for at in ((10, 14, 3.1), (50, 14, 2.7), (52, 40, 2.4), (HINGE[2], HINGE[1], 5.6)): a = 0.6 + at[0]; r = np.hypot(z - at[0], y - at[1]); deep = np.maximum(deep, side * np.maximum(0.6 * ease(0.36 - np.abs((z - at[0]) * np.sin(a) + (y - at[1]) * np.cos(a)), 0, 0.2) * ease(at[2] - 0.5 - r, 0, 0.3), 0.34 * ease(0.28 - np.abs(r - at[2] - 0.15), 0, 0.2)))
    s, v = along_wood(y, z); deep = np.maximum(deep, ease(v, 14, 16) * screw(x, s - 30, 3.1, 0.45)); deep = np.maximum(deep, ease(-v, 14, 16) * screw(x, s - 52, 2.9, 1.1)); return np.maximum(deep, pits(p, 82, -0.02))
def action_look(p, n, wear, cav):
    x, y, z = xyz(p); c, r, m = worn('#5e564c', '#b3a793', p, 81, wear, cav, 0.46, 0.66, 0.8, dirt='#2b2219'); case = noise(p, 13, 83, 3); c = mix(c, line('#4d3e31'), (ease(case, 0.52, 0.8) * 0.45)[:, None]); c = mix(c, line('#45433f'), (ease(-case, -0.42, -0.25) * 0.30)[:, None]); return rusted(p, c, r, m, 82, -0.02)
def shotgun_lever(p):
    x, y, z = xyz(p); h = 58.6 - 0.115 * (z - 22) - 0.0009 * np.maximum(z - 22, 0) ** 2; d = thick(outline(x, z, [(-5, 18, 3), (5, 18, 3), (4.0, 34, 5), (3.6, 44, 4), (7.4, 54, 4), (6.2, 63, 3), (-6.2, 63, 3), (-7.4, 54, 4), (-3.6, 44, 4), (-4.0, 34, 5)]), y - h, 2.0 + 0.9 * ease(z, 46, 60), 1.0); return join(d, rod(x, z - 22, y, 4.4, 52, 60.6, 0.8), 0.8)
def lever_carve(p): x, y, z = xyz(p); return np.maximum(0.36 * ease(z, 50, 51.5) * ease(0.62 - np.minimum(ribs(x + z, 2.1), ribs(x - z, 2.1)), 0, 0.5) * ease(n_up(y, z), 0, 1), 0.6 * ease(0.42 - np.abs(x * 0.8 + (z - 22) * 0.6), 0, 0.2) * ease(3.6 - np.hypot(x, z - 22), 0, 0.3) * ease(y, 59, 60))
n_up = lambda y, z: y - (58.0 - 0.115 * (z - 22) - 0.0009 * np.maximum(z - 22, 0) ** 2)
def shotgun_hammer(side):
    def f(p):
        x, y, z = xyz(p); mid = side * (21.6 - 4.2 * ease(y, 40, 58)); d = thick(np.hypot(z - 26, y - 37) - 7.2, x - side * 21.6, 3.4, 1.2)
        d = join(d, thick(outline(z, y, [(20.4, 41), (19.2, 49, 4), (18.8, 53.6, 1.5), (13.6, 54.4, 0.8), (13.6, 59.6, 1.2), (18.6, 61.6, 3), (25.4, 62.0, 4), (31, 65.6, 4), (37.4, 71.6, 3), (43.8, 73.8, 0.9), (44.2, 71.6, 0.9), (39.6, 67.6, 4), (33, 59.4, 5), (28.6, 53, 5), (29.4, 45, 5), (31.6, 40)]), x - mid, 3.2 + 0.7 * ease(y + 0.8 * z, 92, 104), 1.2), 2.0); return d
    return f
def shotgun_hammer_carve(p): x, y, z = xyz(p); s = 0.8 * z + 0.6 * y; return np.maximum(0.4 * ease(0.55 - ribs(s, 1.7), 0, 0.4) * ease(y + 0.8 * z, 95, 97) * ease(0.6 * y - 0.8 * z, 13.4, 14.4), 0.5 * ease(0.4 - np.abs((z - 26) * 0.8 + (y - 37) * 0.6), 0, 0.2) * ease(3.4 - np.hypot(z - 26, y - 37), 0, 0.3) * ease(np.abs(x), 24, 24.6))
def shotgun_trigger(at, off):
    def f(p): x, y, z = xyz(p); z = z - at; return thick(outline(z, y, [(5, 6), (4.6, -2, 3), (1.4, -10, 5), (-0.2, -17, 3), (-3.6, -20.6, 1.4), (-6.2, -19.6, 1.2), (-5.4, -14, 4), (-3.8, -7, 5), (-3.6, 6)]), x - off, 2.7, 1.2)
    return f
def shotgun_grip(p):
    x, y, z = xyz(p); s, v = along_wood(y, z); d = oval(x, v, broad_at(s), deep_at(s), 2.3); d = both(d, 60.4 - z, 0.6); d = both(d, s - GRIP + 0.05 * v + 0.03 * x, 3.4)  # sawn off behind the hand, its edge taken down with a rasp
    d = cut(d, np.maximum(outline(z, y, TANG), np.abs(x) - np.sqrt(near(1 - (np.maximum(s - 34.4, 0) / 7.0) ** 2, 0.01, 1)) * (7.0 - 1.0 * ease(z, 60, 84))), 0.2); return cut(d, np.maximum(outline(z, y, TAIL), np.abs(x) - 4.8 * np.sqrt(near(1 - (np.maximum(s - 54, 0) / 6.5) ** 2, 0.01, 1))), 0.2)
def criss(u, v, pitch, inside, left=1.0): return np.maximum(0.40 * left * ease(inside, 0.8, 1.1) * ease(0.62 - np.minimum(ribs(u, pitch), ribs(v, pitch)), 0, 0.55), 0.45 * ease(0.42 - np.abs(inside - 0.3), 0, 0.3))
def grip_panel(p):  # where it was cut in a criss-cross for a better hold
    x, y, z = xyz(p); s, v = along_wood(y, z); u = v / deep_at(s); return np.minimum(np.minimum(s - 48 - 7 * u, GRIP - 26 - s - 5 * u), np.minimum(0.56 - u, u + 0.56) * 20)
def crack(p): x, y, z = xyz(p); s, v = along_wood(y, z); return ease(-x, 6, 9) * ease(0.30 - np.abs(v - 8.6 + 0.17 * (s - 20) + 2.6 * (noise(p * np.array([0, 1, 1], F), 9, 95, 1) - 0.5)), 0, 0.22) * ease(s, 4, 6) * ease(46 - s, 0, 12)
def grip_carve(p):
    x, y, z = xyz(p); s, v = along_wood(y, z); gone = 0.25 + 0.75 * ease(noise(p, 17, 96, 1), 0.36, 0.62); end = ease(s - GRIP + 0.05 * v + 0.03 * x, -0.6, -0.2); saw = 0.22 * end * ease(0.7 - ribs(v * 0.9 + 0.5 * x + 1.4 * noise(p, 8, 97), 2.3), 0, 0.6)
    dent = 0.5 * ease(noise(p * np.array([1, 0.5, 0.5], F), 5.5, 98), 0.80, 0.95) * (1 - end); wood = ease(-x, 13, 15) * screw(s - 22, v - 7.6, 3.0, 0.9); return np.maximum.reduce([criss(s + v * 0.62, s - v * 0.62, 2.1, grip_panel(p), gone), saw, dent, 0.7 * crack(p), wood])
def walnut(p, seed, wear, cav, flow):
    """Old oiled walnut: long grain, dark pores, paler and drier where hands have taken the oil off."""
    q = p.copy(); q[:, 1] = q[:, 1] + flow * q[:, 2] + 5 * (noise(p, 60, seed) - 0.5); bend = noise(q * np.array([1, 1, 0.10], F), 11, seed + 1, 2); ring = 0.5 + 0.5 * np.sin((q[:, 1] * 0.55 + q[:, 0] * 0.28 + 9 * bend)); streak = noise(q * np.array([1, 1, 0.045], F), 1.9, seed + 2, 1); pore = ease(noise(q * np.array([1, 1, 0.09], F), 0.75, seed + 3), 0.66, 0.86); cloud = noise(p, 46, seed + 4, 2)
    c = mix(line('#3c2113'), line('#80502f'), near(0.38 * ring + 0.55 * streak + 0.30 * (cloud - 0.42), 0, 1)[:, None]); c = c * (1 - 0.62 * pore)[:, None]; mid = noise(p, 6, seed + 5, 2); rub = near(ease(wear * 0.9 + 0.34 * (mid - 0.5), 0.12, 0.42), 0, 1); c = mix(c, line('#a9794c') * (0.7 + 0.5 * streak)[:, None], (rub * 0.55)[:, None]); grime = near(ease(cav + 0.3 * (mid - 0.5), 0.25, 0.9), 0, 1); c = mix(c, line('#1d120b'), (grime * 0.55)[:, None])
    return c, 0.44 + 0.16 * (mid - 0.4) + 0.12 * pore + 0.16 * rub + 0.12 * grime, np.zeros(len(p), F)
def grip_look(p, n, wear, cav):
    x, y, z = xyz(p); s, v = along_wood(y, z); c, r, m = walnut(p, 91, wear, cav, 0.16); dry = ease(noise(p, 24, 99, 2), 0.50, 0.72); c = mix(c, line('#6d553d') * (0.75 + 0.5 * noise(p * np.array([1, 1, 0.1], F), 1.6, 100, 1))[:, None], (dry * 0.42)[:, None]); r = r + 0.22 * dry; sweat = ease(s, 40, 58) * ease(GRIP - 8 - s, 0, 16) * (1 - 0.6 * near(wear, 0, 1)); c = c * (1 - 0.34 * sweat)[:, None]; r = r - 0.05 * sweat
    end = ease(s - GRIP + 0.05 * v + 0.03 * x, -1.4, -0.5); grain = 0.5 + 0.5 * np.sin(1.5 * np.hypot(x + 24, v + 52) + 3 * noise(p, 7, 101)); raw = mix(line('#6b4f33'), line('#b08f62'), near(0.25 + 0.55 * grain + 0.5 * (noise(p, 4, 102, 1) - 0.5), 0, 1)[:, None]) * (0.72 + 0.4 * noise(p, 11, 103, 1))[:, None]; c, r = mix(c, raw, end[:, None]), mix(r, 0.88, end); c = c * (1 - 0.8 * crack(p))[:, None]
    head = ease(-x, 13, 14.5) * ease(3.0 - np.hypot(s - 22, v - 7.6), 0, 0.3); c2, r2, m2 = rusted(p, *worn('#6b6358', '#a59a88', p, 104, wear, cav, 0.5, 0.6), 105, 0.06); return mix(c, c2, head[:, None]), mix(r, r2, head), mix(m, m2, head)
FORE_WIDE = [(-222, 9), (-216, 15.6), (-205, 19.4), (-188, 21.6), (-135, 23.4), (-80, 24.6), (-36, 24.4)]; FORE_LOW = [(-222, 34), (-216, 28.4), (-205, 24.2), (-188, 21.2), (-135, 17.6), (-80, 14.4), (-36, 13.0)]
def shotgun_forend(p):
    x, y, z = xyz(p); w, low = curve(z, FORE_WIDE), curve(z, FORE_LOW); d = oval(x, y - 45, w, 45 - low, 2.7); d = both(d, y - 45.2, 1.6); d = both(d, -z - 217, 2.0); d = both(d, z + 43, 0.6); d = cut(d, two_barrels(x, y, z) - 0.25, 0.3); d = cut(d, block(x, y, z, (0, 40, -130), (12, 16, 100), 1)); return cut(d, np.hypot(y - 13, z + 27) - 14.0, 0.3)
def fore_panel(p): x, y, z = xyz(p); low = curve(z, FORE_LOW); v = (y - low) / (45 - low); return np.minimum(np.minimum(z + 194 - 14 * v, -72 - z - 12 * v), np.minimum(v - 0.20, 0.80 - v) * 26)
def forend_carve(p): x, y, z = xyz(p); gone = 0.2 + 0.8 * ease(noise(p, 19, 106, 1), 0.38, 0.64); dent = 0.5 * ease(noise(p * np.array([1, 1, 0.4], F), 6, 107), 0.80, 0.95); return np.maximum(criss(z * 0.52 + y * 1.0, z * 0.52 - y * 1.0, 2.0, fore_panel(p), gone), dent)
def forend_look(p, n, wear, cav): c, r, m = walnut(p + np.array([40, 0, 0], F), 95, wear, cav, 0.0); dry = ease(noise(p, 28, 108, 2), 0.48, 0.70); c = mix(c, line('#6d553d') * (0.75 + 0.5 * noise(p * np.array([1, 1, 0.1], F), 1.6, 109, 1))[:, None], (dry * 0.42)[:, None]); return c * 0.92, r + 0.22 * dry, m
def shotgun_shell(p):
    x, y, z = xyz(p); r = np.hypot(x, y); d = rod(x, y, z, 10.15, -58, -2, 1.6); d = cut(d, np.maximum(r - 7.6 + 0.5 * np.abs(z + 58), -z - 60 + 0 * r), 0.6); return join(join(d, rod(x, y, z, 10.35, -15, -0.6, 0.3)), rod(x, y, z, 11.4, -1.9, 0, 0.3))
def shell_carve(p):
    x, y, z = xyz(p); a = np.arctan2(y, x); r = np.hypot(x, y); return np.maximum(0.5 * ease(-z, 54, 56) * ease(0.2 - np.abs(((a / 6.2832 * 6) % 1) - 0.5) * 2, 0, 0.2) * ease(8.5 - r, 0, 1), np.maximum(0.35 * ease(z, -0.5, -0.2) * ease(0.3 - np.abs(r - 3.2), 0, 0.2), 0.16 * ease(z, -0.5, -0.2) * ease(0.24 - engraved('12', 2.6)(x + 2.2, y - 5.2), 0, 0.14)))
def shell_look(p, n, wear, cav):
    x, y, z = xyz(p); brass = ease(z, -15.4, -15.0); g = noise(p, 4, 97, 2); fine = noise(p * np.array([1, 1, 0.3], F), 1.2, 98); c = line('#8f2a20') * (0.75 + 0.4 * g + 0.15 * fine)[:, None]; c = mix(c, line('#c9a79c'), (ease(wear + 0.3 * (g - 0.5), 0.2, 0.5) * 0.3)[:, None]); return mix(c, line('#b8934c') * (0.72 + 0.5 * g)[:, None], brass[:, None]), mix(0.5 + 0.2 * (g - 0.5), 0.26 + 0.2 * g, brass), brass
def rusty_steel(seed, base, rough, much): return lambda p, n, wear, cav: rusted(p, *worn(base, '#aa9e89', p, seed, wear, cav, rough, 0.55, 0.95), seed + 40, much)

def shotgun():
    steel, blue, wood = 'shotgun steel', 'shotgun barrels', 'shotgun wood'
    return [
        Part('action', shotgun_action, action_look, ((-31, -33, -43), (31, 64, 108)), 5000, steel, carve=action_carve, step=0.6, dense=1.45),
        Part('grip', shotgun_grip, grip_look, ((-20, -82, 58), (20, 53, 162)), 1900, wood, carve=grip_carve, step=0.7, dense=1.1),
        Part('lever', shotgun_lever, rusty_steel(84, '#544c41', 0.42, -0.03), ((-9, 46, 16), (9, 62, 65)), 620, steel, turn=(0, 57, 22), carve=lever_carve, step=0.5, dense=1.9),
        Part('trigger1', shotgun_trigger(48, 1.6), small_steel(85, '#6d6354', 0.34), ((-2, -22, 40), (5, 7, 55)), 260, steel, turn=(1.6, 3, 50), step=0.5),
        Part('trigger2', shotgun_trigger(66, -1.6), small_steel(86, '#6d6354', 0.34), ((-5, -22, 58), (2, 7, 73)), 260, steel, turn=(-1.6, 3, 68), step=0.5),
        Part('hammer1', shotgun_hammer(1), rusty_steel(87, '#4c453b', 0.42, -0.02), ((12, 28, 11), (27, 77, 45)), 620, steel, turn=(21.6, 37, 26), carve=shotgun_hammer_carve, step=0.5, dense=1.7),
        Part('hammer2', shotgun_hammer(-1), rusty_steel(88, '#4c453b', 0.42, -0.02), ((-27, 28, 11), (-12, 77, 45)), 620, steel, turn=(-21.6, 37, 26), carve=shotgun_hammer_carve, step=0.5, dense=1.7),
        Part('barrels', shotgun_barrels, barrels_look, ((-27, 6, -307), (27, 66, 1)), 0, blue, turn=HINGE, carve=barrels_carve, step=0.7, dense=1.05, mesh=barrels_mesh, fixed=True),
        Part('lump', shotgun_lump, small_steel(89, '#6d6354', 0.36), ((-9, 6, -61), (9, 36, -1)), 200, steel, parent='barrels', turn=HINGE, step=0.8, dense=0.7),
        Part('forend', shotgun_forend, forend_look, ((-26, 11, -220), (26, 46, -36)), 1900, wood, parent='barrels', turn=HINGE, carve=forend_carve, step=0.8, dense=1.0),
        Part('shell', shotgun_shell, shell_look, ((-12, -12, -60), (12, 12, 1)), 420, 'shotgun shell', carve=shell_carve, step=0.6, dense=0.8, alone=True),
    ]


# ======================================================================= the pump shotgun: a plain hunting gun, blued steel and oiled walnut, looked after once
FACE, MUZZLE, AXIS, MAG = -78, -548, 46, 19.5  # where the shell's foot stands, the end of the barrel, and how high the barrel and the magazine tube lie
PIPE = [(-560, 10.7), (-548, 10.7), (-400, 11.0), (-250, 11.7), (-150, 12.8), (-100, 13.4), (-60, 13.4)]
def pump_barrel(p):
    x, y, z = xyz(p); r = np.hypot(x, y - AXIS); d = both(r - curve(z, PIPE), np.maximum(MUZZLE - z, z - FACE), 0.6); d = cut(d, np.maximum(r - 9.2, z + 470), 0.3); d = cut(d, np.maximum(r - 10.6, -z - 130), 0.3); q = np.hypot(x, y - MAG)
    return join(d, np.minimum(both(q - 12.2, np.maximum(-z - 440, z + 92), 0.2), both(q - 14.4, np.maximum(-z - 460, z + 439), 2.2)))
def pump_barrel_mesh():
    a, f = turned([(-470, 0.05), (-470, 9.2), (-547.5, 9.2), (-548, 9.7), (-548, 10.1), (-547.4, 10.7), (-475, 10.82), (-400, 11), (-325, 11.3), (-250, 11.7), (-200, 12.2), (-150, 12.8), (-112, 13.3), (-78.3, 13.4), (-78, 13.0), (-78, 10.9), (-78.6, 10.6), (-130, 10.5), (-130, 0.05)], 36, AXIS)
    b, g = turned([(-460, 0.05), (-460, 9.2), (-459.4, 11.6), (-457.6, 13.6), (-455.6, 14.4), (-441, 14.4), (-439.4, 13.6), (-439, 12.2), (-360, 12.2), (-240, 12.2), (-92, 12.2), (-92, 0.05)], 32, MAG); return np.concatenate([a, b]), np.concatenate([f, g + len(a)])
def pump_barrel_carve(p):
    x, y, z = xyz(p); a = np.arctan2(y - MAG, x); q = np.hypot(x, y - MAG); knurl = 0.45 * ease(q, 13.8, 14.2) * ease(16 - q, 0, 0.5) * ease(-z, 441.5, 442) * ease(z, -455, -454) * ease(0.62 - np.minimum(ribs(a * 14.4 + z, 1.9), ribs(a * 14.4 - z, 1.9)), 0, 0.5)
    return np.maximum(np.maximum(knurl, pits(p, 131, -0.10)), 0.16 * ease(-x, 9, 10) * ease(y, 40, 41) * ease(0.24 - engraved('12 GA', 3.0)(z + 160, y - 44.6), 0, 0.14))
def blued(p, seed, wear, cav, rough=0.40, much=-0.09):
    """Good blue that has been carried for years: nearly black, plum where it thins, bare on the edges."""
    c, r, m = worn('#3b3f46', '#b4b0a8', p, seed, wear, cav, rough, 0.62, 0.95, dirt='#241f1a'); thin = ease(noise(p * np.array([1, 1, 0.45], F), 27, seed + 3, 3), 0.50, 0.80); c = mix(c, line('#43383a'), (thin * 0.45)[:, None])
    rubbed = ease(noise(p * np.array([1, 1, 0.03], F), 0.7, seed + 6, 1), 0.70, 0.86) * ease(noise(p, 15, seed + 7, 1), 0.45, 0.7); c = mix(c, line('#85827d'), (rubbed * 0.30)[:, None]); return rusted(p, c, r - 0.05 * rubbed, m, seed + 60, much)
def pump_barrel_look(p, n, wear, cav):
    x, y, z = xyz(p); q = np.hypot(x, y - MAG); slid = ease(29 - y, 0, 2) * ease(z, -437, -420) * ease(-z, 125, 140) * (1 - ease(q, 13, 13.6)); c, r, m = blued(p, 71, np.where((z < -462) | (z > -138), 0, wear) + 0.10 * slid + 0.35 * ease(-z, 546, 547.6), cav)
    ring = slid * ease(noise(p * np.array([1, 1, 0.02], F), 0.9, 133, 1), 0.38, 0.72); c = mix(c, line('#8f8d88'), (ring * 0.55)[:, None]); r = mix(r, 0.28, ring * 0.7); m = mix(m, 1.0, ring * 0.6)  # the fore-end has polished the tube
    hole = ease(10.7 - np.hypot(x, y - AXIS), 0, 0.8) * ease(np.minimum(-z - 78, z + 548), 0.8, 20); return mix(c, line('#0a0908'), hole[:, None]), mix(r, 0.6, hole), mix(m, 0.4, hole)
def pump_band(p):  # holds the barrel to the tube
    x, y, z = xyz(p); return thick(join(np.hypot(x, y - AXIS) - 12.7, np.hypot(x, y - MAG) - 14.2, 5), z + 430, 5.2, 1.2)
def pump_bead(p):
    x, y, z = xyz(p); d = thick(outline(z, y, [(-545.5, 54), (-545, 64.0, 1), (-537, 64.4, 2), (-511, 57.2, 8), (-500, 55.6)]), x, 2.9 + 0.5 * ease(-y, -62, -57), 0.6); d = both(d, 10.0 - np.hypot(x, y - AXIS), 0.1); return join(d, ball(x, y, z, (0, 65.5, -540.5), 2.1), 0.2)
def pump_bead_carve(p): x, y, z = xyz(p); return 0.3 * ease(0.5 - ribs(z, 2.0), 0, 0.4) * ease(z, -536, -535) * ease(-z, 512, 514)
def pump_bead_look(p, n, wear, cav): x, y, z = xyz(p); c, r, m = blued(p, 134, wear * 0.7, cav, 0.55); b = ease(y, 64.5, 64.8); return mix(c, line('#c39a4e') * (0.8 + 0.4 * noise(p, 2, 135, 1))[:, None], b[:, None]), mix(r, 0.26, b), mix(m, 1.0, b)

BODY = [(-112, 4.0), (-112, 64.6), (44, 64.6, 24), (84, 57.4, 16), (100, 48.2, 3), (100, 5.4, 1.5), (60, 4.0, 4)]
def pump_receiver(p):
    x, y, z = xyz(p); ax = np.abs(x); d = thick(outline(z, y, BODY), x, 18.6 - 1.3 * ease(z, 40, 100), 3.4); d = both(d, 0.72 * (ax + y) - 57.4, 6); d = both(d, -z - 100, 0.8)  # the top edges round off towards the barrel
    ring = np.maximum(outline(z, y, [(4, 8), (7, -9, 7), (15, -25, 9), (29, -31.4, 9), (56, -31.4, 10), (71, -24, 9), (80, -9, 6), (90, 1.5, 3), (92, 8)]), -outline(z, y, [(13, 2), (12.4, -9, 5), (19, -21.5, 7), (31, -27.6, 7), (55, -27.6, 9), (66.4, -21, 8), (71.4, -8, 6), (70.6, 2)])); d = join(d, thick(ring, x, 5.8 + 1.4 * ease(y, -6, 4), 1.9), 2.6)
    d = join(d, np.maximum(np.hypot(z - 79.5, y + 1.2) - 3.5, ax - 8.6), 0.3)  # the safety, a button behind the trigger
    d = cut(d, np.maximum(np.hypot(x, y - AXIS) - 11.9, np.maximum(-z - 80, z - 46)), 0.3); d = cut(d, block(x, y, z, (0, 18, -37), (11.9, 20, 42), 1.2), 0.5)  # hollow for the bolt, and open below where the shells go in
    d = cut(d, block(x, y, z, (21, 46.4, -43), (12, 11.2, 35.2), 3.0), 0.5)  # where the empties fly out
    d = cut(d, block(ax, y, z, (13.9, 19, -92), (1.6, 6.8, 16), 0.3)); return cut(d, block(x, y, z, (0, 6, 43), (3.6, 14, 14), 1.0), 0.2)  # where the bars run in, and the trigger's slot
def pump_receiver_carve(p):
    x, y, z = xyz(p); ax = np.abs(x); side = ease(ax, 16.4, 17.2); deep = 0.28 * ease(y, 63.4, 64.0) * ease(5.6 - ax, 0, 0.5) * ease(z, -98, -97) * ease(40 - z, 0, 6) * ease(0.55 - ribs(x, 1.6), 0, 0.45)  # fine lines along the top, against the shine
    for a, b, r in ((26, 17, 2.7), (66, 17, 2.7), (-88, 33, 2.2)): deep = np.maximum(deep, side * 0.34 * ease(0.30 - np.abs(np.hypot(z - a, y - b) - r), 0, 0.22))
    deep = np.maximum(deep, 0.15 * ease(-x, 16.6, 17.2) * ease(0.24 - engraved('40921', 2.6)(z + 70, y - 12.4), 0, 0.14)); return np.maximum(np.maximum(deep, 0.12 * side * ease(0.26 - np.abs(np.maximum(np.maximum(-94 - z, z - 40), np.abs(y - 31) - 21.5)), 0, 0.2) * ease(-x, 0, 1)), pits(p, 141, -0.10))
def pump_receiver_look(p, n, wear, cav):
    x, y, z = xyz(p); hands = 0.10 * ease(noise(p, 19, 142, 2), 0.5, 0.8) * ease(24 - y, 0, 14); c, r, m = blued(p, 81, wear + hands, cav)
    inner = np.maximum(ease(11.7 - np.hypot(x, y - AXIS), 0, 0.6), ease(11.6 - np.abs(x), 0, 0.5) * ease(36 - y, 0, 1) * ease(y, 4.6, 6)) * ease(z, -80, -79) * ease(46 - z, 0, 1); return mix(c, line('#0e0d0d'), (inner * 0.80)[:, None]), mix(r, 0.7, inner), mix(m, 0.3, inner)
def pump_bolt(p):
    x, y, z = xyz(p); d = rod(x, y - AXIS, z, 11.3, FACE, 2, 0.8); d = both(d, x - 10.6, 0.3); d = cut(d, block(x, y, z, (11.6, 51.0, -66), (2.2, 2.6, 13), 0.4), 0.2); return cut(d, block(x, y, z, (12, 40, -22), (2.4, 1.3, 20), 0.4), 0.2)  # the claw that pulls the empties out
def pump_lifter(p):
    x, y, z = xyz(p); d = thick(outline(z, y, [(-78.3, 10.6, 1), (-78.3, 5.6, 1.5), (-4, 5.6, 2), (5, 8.6, 3), (5, 14, 3), (-5, 13, 3), (-14, 10.0, 6), (-70, 9.0)]), x, 11.6, 0.8); return cut(d, np.maximum(np.hypot(x, y - 21) - 12.4, z + 12), 0.3)
bright_steel = lambda seed: lambda p, n, wear, cav: worn('#77756f', '#c9c5bb', p, seed, wear, cav, 0.34, 0.9, 0.8, dirt='#1f1a15')
PUMP_WIDE = [(-366, 14), (-361, 18.6), (-350, 22.4), (-325, 24.4), (-287, 23.8), (-248, 24.4), (-222, 23.0), (-213, 20.4), (-208, 17)]; PUMP_HIGH = [(-366, 12.8), (-361, 16.6), (-350, 20.0), (-325, 22.0), (-287, 21.4), (-248, 22.0), (-222, 20.8), (-213, 18.6), (-208, 15.6)]
def pump_forend(p):
    x, y, z = xyz(p); d = oval(x, y - MAG, curve(z, PUMP_WIDE), curve(z, PUMP_HIGH), 2.5); d = both(d, y - 37.6, 1.6); d = both(d, np.maximum(-z - 361, z + 211), 1.4); d = cut(d, np.hypot(x, y - AXIS) - 13.2, 0.4); return cut(d, np.hypot(x, y - MAG) - 12.8, 0.5)
def pump_forend_carve(p):  # rings all round it, for wet hands
    x, y, z = xyz(p); gone = 0.55 + 0.45 * ease(noise(p, 21, 106, 1), 0.36, 0.62); ring = 1.0 * gone * ease(1.7 - ribs(z + 287, 9.0), 0, 1.5) * ease(z, -347, -345) * ease(-z, 227, 229) * ease(33.5 - y, 0, 1.4); dent = 0.45 * ease(noise(p * np.array([1, 1, 0.4], F), 6, 107), 0.82, 0.96); return np.maximum(ring, dent)
def oiled(p, seed, wear, cav, flow):
    c, r, m = walnut(p, seed, wear, cav, flow); dry = ease(noise(p, 30, seed + 9, 2), 0.54, 0.76); c = mix(c * np.array([1.02, 0.90, 0.80], F), line('#6d553d') * (0.75 + 0.5 * noise(p * np.array([1, 1, 0.1], F), 1.6, seed + 10, 1))[:, None], (dry * 0.22)[:, None]); return c, r - 0.05 + 0.14 * dry, m
def pump_forend_look(p, n, wear, cav): c, r, m = oiled(p + np.array([40, 0, 0], F), 111, wear * 0.8, cav, 0.0); return c * 0.94, r, m
def pump_bars(p): x, y, z = xyz(p); return block(np.abs(x), y, z, (13.9, 19, -152), (1.2, 6.0, 66), 0.4)
STOCK_TOP = [(90, 50.5), (100, 48.9), (114, 45.2), (128, 39.8), (142, 34.0), (156, 30.0), (168, 28.8), (180, 30.4), (194, 31.8), (214, 31.2), (260, 26), (330, 17.5), (398, 9.5), (420, 7)]
STOCK_LOW = [(90, 4.6), (100, 4.8), (114, 3.0), (128, -2), (142, -9.6), (156, -17.2), (168, -21.4), (182, -23), (198, -24.5), (216, -29), (260, -47.5), (330, -80), (398, -112), (420, -122)]
STOCK_WIDE = [(90, 18.0), (100, 17.8), (114, 17.2), (128, 16.3), (142, 16.0), (156, 16.6), (172, 18), (194, 19.8), (214, 20.6), (300, 22.4), (398, 20.8), (420, 20)]
def pump_stock(p):
    x, y, z = xyz(p); a, b, w = curve(z, STOCK_TOP), curve(z, STOCK_LOW), curve(z, STOCK_WIDE); mid, high = (a + b) / 2, (a - b) / 2; up = near((y - mid) / high, -1, 1)
    w = w * (1 - 0.30 * ease(z, 165, 200) * near(up, 0, 1) ** 1.4 - 0.10 * ease(z, 210, 300) * near(-up, 0, 1) ** 2); return both(oval(x, y - mid, w, high, 2.35), np.abs(z - 248.8) - 149.2, 0.7)
def pump_panel(p): x, y, z = xyz(p); lean = z + 0.30 * (y - 10); a, b = curve(z, STOCK_TOP), curve(z, STOCK_LOW); v = (y - (a + b) / 2) / ((a - b) / 2); return np.minimum(np.minimum(lean - 112, 168 - lean), np.minimum(0.60 - v, v + 0.74) * 20)
def pump_stock_carve(p):
    x, y, z = xyz(p); gone = 0.35 + 0.65 * ease(noise(p, 18, 121, 1), 0.36, 0.62); dent = 0.5 * ease(noise(p * np.array([1, 0.6, 0.4], F), 6.5, 122), 0.82, 0.96); plate = 0.7 * ease(0.5 - np.abs(z - 391), 0, 0.3); back = 0.35 * ease(z, 397.3, 397.7) * ease(0.6 - ribs(y, 3.0), 0, 0.5) * ease(14 - np.abs(x), 0, 1)
    return np.maximum.reduce([criss(z * 0.52 + y * 1.0, z * 0.52 - y * 1.0, 2.0, pump_panel(p), gone), dent * ease(391 - z, 0, 1), plate, back])
def pump_stock_look(p, n, wear, cav):
    x, y, z = xyz(p); c, r, m = oiled(p, 113, wear, cav, 0.16); sweat = ease(z, 112, 130) * ease(180 - z, 0, 20) * (1 - 0.6 * near(wear, 0, 1)); c = c * (1 - 0.26 * sweat)[:, None]; plate = ease(z, 390.8, 391.2); c2, r2, m2 = moulded('#1f1e1d', p, 92, wear, cav, 0.62); return mix(c, c2, plate[:, None]), mix(r, r2, plate), m

def pump():
    steel, blue, wood = 'pump steel', 'pump barrel', 'pump wood'; slide = (0, MAG, -286)
    return [
        Part('receiver', pump_receiver, pump_receiver_look, ((-21, -34, -102), (21, 66, 102)), 4300, steel, carve=pump_receiver_carve, step=0.7, dense=1.25),
        Part('barrel', pump_barrel, pump_barrel_look, ((-16, 3, -550), (16, 61, -76)), 0, blue, carve=pump_barrel_carve, step=0.8, dense=0.9, mesh=pump_barrel_mesh, fixed=True),
        Part('band', pump_band, lambda p, n, wear, cav: blued(p, 136, wear, cav, 0.45), ((-16, 3, -437), (16, 60, -423)), 300, blue, step=0.6, dense=0.9),
        Part('bead', pump_bead, pump_bead_look, ((-5, 53, -548), (5, 69, -498)), 300, blue, carve=pump_bead_carve, step=0.4, dense=1.5),
        Part('stock', pump_stock, pump_stock_look, ((-24, -122, 98), (24, 52, 400)), 2500, wood, carve=pump_stock_carve, step=1.0, dense=0.80),
        Part('forend', pump_forend, pump_forend_look, ((-26, -4, -364), (26, 40, -209)), 2300, wood, turn=slide, carve=pump_forend_carve, step=0.8, dense=1.0),
        Part('bars', pump_bars, bright_steel(137), ((-17, 12, -220), (17, 26, -84)), 160, steel, turn=slide, parent='forend', step=0.7, dense=0.6),
        Part('bolt', pump_bolt, bright_steel(138), ((-12, 34, -79), (12, 58, 4)), 460, steel, turn=(0, AXIS, FACE), step=0.5, dense=1.0),
        Part('lifter', pump_lifter, bright_steel(139), ((-13, 4, -80), (13, 16, 7)), 260, steel, turn=(0, 10, 2), step=0.5, dense=0.9),
        Part('trigger', shotgun_trigger(48, 0), small_steel(140, '#55524c', 0.34), ((-4, -22, 40), (4, 7, 55)), 260, steel, turn=(0, 3, 50), step=0.5),
    ]


# ======================================================================= the hunting rifle: a bolt, a slim barrel and one long piece of walnut
# Its stock is the pump's behind the action, and as thick as the pump's fore-end where the left hand lies, so the hands hold it the same way.
BORE_AT, END = 44, -618
RIFLE_PIPE = [(-112, 15.0), (-140, 14.6), (-170, 12.6), (-215, 11.0), (-300, 10.0), (-420, 9.2), (-540, 8.6), (END, 8.4)]
def rifle_barrel(p): x, y, z = xyz(p); r = np.hypot(x, y - BORE_AT); d = both(r - curve(-z, [(-a, b) for a, b in RIFLE_PIPE]), np.maximum(END - z, z + 90), 0.6); return cut(d, np.maximum(r - 4.2, z + 560), 0.3)
def rifle_barrel_mesh(): return turned([(-560, 0.05), (-560, 4.1), (END + 0.4, 4.1), (END - 0.1, 4.7), (END, 7.2), (END + 0.9, 8.3)] + [(a, float(curve(np.array([-a], F), [(-c, b) for c, b in RIFLE_PIPE])[0])) for a in (-590, -540, -480, -420, -360, -300, -255, -215, -192, -170, -155, -140, -126, -112)] + [(-91, 15.0), (-90, 14.6), (-90, 0.05)], 36, BORE_AT)
def rifle_barrel_carve(p):
    x, y, z = xyz(p); return np.maximum(pits(p, 231, -0.10), 0.16 * ease(-x, 7, 8) * ease(y, 44, 45) * ease(0.24 - engraved('NORTHLINE', 2.8)(z + 206, y - 45.4), 0, 0.14))
def rifle_barrel_look(p, n, wear, cav):
    x, y, z = xyz(p); c, r, m = blued(p, 232, np.where(z > -118, 0, wear) + 0.35 * ease(-z, 616, 617.6), cav); hole = ease(4.4 - np.hypot(x, y - BORE_AT), 0, 0.4); return mix(c, line('#0a0908'), hole[:, None]), mix(r, 0.6, hole), mix(m, 0.4, hole)
def rifle_sights(p):  # a bead on a ramp at the end, and a leaf with a notch in front of the action
    x, y, z = xyz(p); d = thick(outline(z, y, [(-612.5, 50), (-612, 61.4, 1), (-604, 62.0, 2), (-572, 55.6, 9), (-556, 51.4)]), x, 2.7 + 0.8 * ease(-y, -60, -54), 0.6); d = join(d, ball(x, y, z, (0, 64.4, -608), 1.9), 0.2); d = both(d, 8.0 - np.hypot(x, y - BORE_AT), 0.1)
    b = thick(outline(z, y, [(-204, 53.0), (-203, 58.6, 1.2), (-176, 59.4, 2), (-166, 55.6, 3), (-166, 53.0)]), x, 5.4, 0.8); b = join(b, block(x, y, z, (0, 61.6, -190), (6.6, 4.6, 1.3), 0.4), 0.4); return np.minimum(d, cut(b, np.minimum(np.hypot(x, y - 64.6) - 1.7, block(x, y, z, (0, 67.0, -190), (1.7, 2.4, 4))), 0.1))
def rifle_sights_carve(p): x, y, z = xyz(p); return 0.26 * ease(0.5 - ribs(z, 2.0), 0, 0.4) * ease(z, -603, -602) * ease(-z, 574, 576)
def rifle_sights_look(p, n, wear, cav): x, y, z = xyz(p); c, r, m = blued(p, 233, wear * 0.7, cav, 0.55); b = ease(y, 63.0, 63.3) * ease(-z, 560, 561); return mix(c, line('#d8d2bf'), b[:, None]), mix(r, 0.4, b), mix(m, 0.1, b)

def rifle_action(p):
    x, y, z = xyz(p); ax = np.abs(x); r = np.hypot(x, y - BORE_AT); d = rod(x, y - BORE_AT, z, 15.4, -114, 38, 1.0); d = both(d, y - 58.2, 1.6)
    d = join(d, block(x, y, z, (0, 31, -36), (12.4, 7, 72), 1.5), 1.0)  # its flat underside, down in the wood
    d = join(d, np.maximum(np.maximum(rod(x, y - BORE_AT, z, 13.6, 30, 104, 1.0), y - 36.6), 27.0 - y), 0.6)  # the tail the bolt slides back over
    d = cut(d, np.maximum(r - 9.3, -z - 80), 0.3); d = cut(d, block(x, y, z, (6, 53, -38), (13, 12.5, 36), 2.4), 0.4)  # bored for the bolt, and open on top and to the right
    d = cut(d, block(x, y, z, (0, 30, -38), (7.4, 14, 35), 1.2), 0.3); d = join(d, block(x, y, z, (0, 28, -38), (7.2, 1.4, 34.6), 0.3))  # the well the rounds lie in, and the plate that pushes them up
    f = thick(outline(z, y, [(-82, 3.4), (-82, -3.0, 1), (6, -1.0, 1), (6, 5.0)]), x, 11.0, 1.0)  # the plate under the magazine, and the guard round the trigger
    ring = np.maximum(outline(z, y, [(4, 8), (7, -9, 7), (15, -25, 9), (29, -31.4, 9), (56, -31.4, 10), (71, -24, 9), (80, -9, 6), (90, 1.5, 3), (92, 8)]), -outline(z, y, [(13, 2), (12.4, -9, 5), (19, -21.5, 7), (31, -27.6, 7), (55, -27.6, 9), (66.4, -21, 8), (71.4, -8, 6), (70.6, 2)])); return np.minimum(d, join(f, thick(ring, x, 5.6 + 1.2 * ease(y, -6, 4), 1.8), 1.6))
def rifle_action_carve(p):
    x, y, z = xyz(p); ax = np.abs(x); deep = np.zeros(len(p), F)
    for a in (-104, -88, 12, 28): deep = np.maximum(deep, 0.34 * ease(y, 56.6, 57.4) * ease(0.30 - np.abs(np.hypot(z - a, x) - 1.8), 0, 0.22))  # four small screws where a scope would sit
    return np.maximum(np.maximum(deep, 0.15 * ease(-x, 10, 11) * ease(0.24 - engraved('NL 11942', 2.6)(z + 66, y - 45), 0, 0.14)), pits(p, 241, -0.10))
def rifle_action_look(p, n, wear, cav):
    x, y, z = xyz(p); c, r, m = blued(p, 242, wear + 0.10 * ease(noise(p, 19, 243, 2), 0.5, 0.8), cav); inner = ease(9.6 - np.hypot(x, y - BORE_AT), 0, 0.5) * ease(z, -81, -79) + ease(7.6 - np.abs(x), 0, 0.4) * ease(38 - y, 0, 1) * ease(y, 14, 15) * ease(34 - np.abs(z + 38), 0, 1); inner = near(inner, 0, 1)
    slid = ease(z, 36, 40) * ease(y, 30, 33); c2, r2, m2 = worn('#77756f', '#c9c5bb', p, 244, wear, cav, 0.34, 0.9, 0.8, dirt='#1f1a15'); c, r, m = mix(c, c2, (slid * 0.8)[:, None]), mix(r, r2, slid), mix(m, m2, slid); return mix(c, line('#15140f'), (inner * 0.55)[:, None]), mix(r, 0.6, inner), mix(m, 0.4, inner)
KNOB = (38.5, 33.0, 53.0)
def rifle_bolt(p):
    x, y, z = xyz(p); d = rod(x, y - BORE_AT, z, 8.7, -78, 50, 0.6); d = join(d, rod(x, y - BORE_AT, z, 10.6 - 2.6 * ease(z, 56, 68), 46, 68, 2.0), 0.6)  # the bolt, and the cap on its back end
    d = join(d, np.maximum(pill(x, y, z, (5, 44.6, 43), (31, 36.2, 49.4), 4.7, 3.5), -20 - x), 2.0); d = join(d, ball(x, y, z, KNOB, 8.4), 2.2)
    return cut(cut(d, block(x, y, z, (8.4, 46, -66), (1.8, 2.6, 13), 0.4), 0.2), np.maximum(np.hypot(x, y - BORE_AT) - 5.2, z + 76.6), 0.3)
def rifle_bolt_carve(p):
    x, y, z = xyz(p); k = np.sqrt((x - KNOB[0]) ** 2 + (y - KNOB[1]) ** 2 + (z - KNOB[2]) ** 2); a = np.arctan2(y - KNOB[1], z - KNOB[2]) * 8.4; return 0.30 * ease(9.4 - k, 0, 0.4) * ease(x, KNOB[0] - 2, KNOB[0] - 1) * ease(KNOB[0] + 5.6 - x, 0, 0.8) * ease(0.6 - np.minimum(ribs(a + x, 1.9), ribs(a - x, 1.9)), 0, 0.5)
def rifle_bolt_look(p, n, wear, cav): x, y, z = xyz(p); c, r, m = worn('#77756f', '#c9c5bb', p, 245, wear, cav, 0.32, 0.9, 0.8, dirt='#1f1a15'); c2, r2, m2 = blued(p, 246, wear, cav); k = np.maximum(ease(z, 45, 46.5), ease(x, 9, 12)); return mix(c, c2, k[:, None]), mix(r, r2, k), mix(m, m2, k)
bend_in = lambda table, more: [q for q in more] + [q for q in table if q[0] > more[-1][0]]
RIFLE_TOP = bend_in(STOCK_TOP, [(-412, 33), (-404, 36), (-392, 38.4), (-372, 39.6), (-340, 41.5), (-208, 41.5), (-112, 45), (0, 47.0), (60, 50.0)])
RIFLE_LOW = bend_in(STOCK_LOW, [(-412, 24), (-404, 19.8), (-392, 16.6), (-376, 13.0), (-352, 3.0), (-325, -2.5), (-287, -1.9), (-248, -2.5), (-208, -1.6), (-112, 0.6), (0, 3.2), (60, 4.4)])
RIFLE_WIDE = bend_in(STOCK_WIDE, [(-412, 9.5), (-404, 12.6), (-392, 14.6), (-376, 16.2), (-352, 20.6), (-325, 24.2), (-287, 23.8), (-248, 24.2), (-208, 22.8), (-112, 21.0), (0, 19.6), (60, 18.6)])
RIFLE_EDGE = [(-420, 39.0), (-208, 40.6), (-112, 42.6), (0, 43.4), (44, 44.0), (70, 47.4), (92, 60), (110, 90)]  # where the wood stops beside the steel
def rifle_stock(p):
    x, y, z = xyz(p); a, b, w = curve(z, RIFLE_TOP), curve(z, RIFLE_LOW), curve(z, RIFLE_WIDE); mid, high = (a + b) / 2, (a - b) / 2; up = near((y - mid) / high, -1, 1)
    w = w * (1 - 0.30 * ease(z, 165, 200) * near(up, 0, 1) ** 1.4 - 0.10 * ease(z, 210, 300) * near(-up, 0, 1) ** 2); d = both(oval(x, y - mid, w, high, 2.5 - 0.15 * ease(z, -200, 60)), np.abs(z + 5) - 403, 0.7); d = both(d, y - curve(z, RIFLE_EDGE), 1.4)
    r = np.hypot(x, y - BORE_AT); pipe = np.maximum(r - curve(-z, [(-c, q) for c, q in RIFLE_PIPE]) - 0.7, z + 100); d = cut(d, pipe, 0.5); d = cut(d, np.maximum(r - 15.8, np.maximum(-z - 114.6, z - 38.6)), 0.4)  # let into the wood: the barrel, the action, its flat underside, the bolt's way back
    d = cut(d, block(x, y, z, (0, 40, -36), (12.8, 17, 72.6), 1.5), 0.4); d = cut(d, np.maximum(np.maximum(r - 11.2, z - 140), 36 - z), 0.6); d = cut(d, block(x, y, z, (0, 2, -38), (11.3, 5.2, 44.4), 0.8), 0.3); d = cut(d, block(x, y, z, (0, 6, 43), (3.6, 40, 14), 1.0), 0.2)
    return cut(d, pill(x, y, z, (5, 44.6, 43), (31, 36.2, 49.4), 5.9, 4.8), 0.6)  # a notch for the bolt's handle
def rifle_front_panel(p): x, y, z = xyz(p); return np.minimum(np.minimum(z + 345, -222 - z), np.minimum(31 - y, 60))
def rifle_stock_carve(p):
    x, y, z = xyz(p); gone = 0.35 + 0.65 * ease(noise(p, 18, 221, 1), 0.36, 0.62); dent = 0.5 * ease(noise(p * np.array([1, 0.6, 0.4], F), 6.5, 222), 0.82, 0.96); plate = 0.7 * ease(0.5 - np.abs(z - 391), 0, 0.3); back = 0.35 * ease(z, 397.3, 397.7) * ease(0.6 - ribs(y, 3.0), 0, 0.5) * ease(14 - np.abs(x), 0, 1); tip = 0.6 * ease(0.5 - np.abs(z + 372), 0, 0.3)
    round_ = np.arctan2(y - 19.5, np.abs(x)) * 23; return np.maximum.reduce([criss(z * 0.52 + y * 1.0, z * 0.52 - y * 1.0, 2.0, pump_panel(p), gone), criss(z * 0.52 + round_, z * 0.52 - round_, 2.2, rifle_front_panel(p), gone), dent * ease(391 - z, 0, 1), plate, back, tip])
def rifle_stock_look(p, n, wear, cav):
    x, y, z = xyz(p); c, r, m = oiled(p + np.array([15, 0, 900], F), 213, wear, cav, 0.05); c = c * np.array([0.66, 0.57, 0.52], F); sweat = ease(z, 112, 130) * ease(180 - z, 0, 20) * (1 - 0.6 * near(wear, 0, 1)); c = c * (1 - 0.26 * sweat)[:, None]
    dark = ease(-z, 371.8, 372.2); c = mix(c, line('#1c1410') * (0.8 + 0.4 * noise(p * np.array([1, 1, 0.1], F), 2, 215, 1))[:, None], dark[:, None]); plate = ease(z, 390.8, 391.2); c2, r2, m2 = moulded('#1f1e1d', p, 292, wear, cav, 0.62); return mix(c, c2, plate[:, None]), mix(r, r2, plate), m
def rifle_round(p):  # a long one, foot at z = 0, nose forward
    x, y, z = xyz(p); r = np.hypot(x, y); d = both(r - curve(z, [(-72, 0.6), (-69, 1.7), (-62, 3.2), (-54, 3.9), (-51.6, 3.95), (-51, 4.35), (-43, 4.4), (-39, 5.8), (-1.6, 5.95), (0, 5.95)]), np.abs(z + 36) - 36, 0.3); return cut(d, np.maximum(np.abs(z + 2.4) - 0.5, 5.2 - r), 0.1)
def rifle_round_look(p, n, wear, cav): x, y, z = xyz(p); tip = ease(-z, 51.0, 51.5); g = noise(p, 3, 251, 2); return mix(line('#b08a45')[None], line('#a4643f')[None], tip[:, None]) * (0.75 + 0.5 * g)[:, None], 0.30 + 0.2 * g, np.ones(len(p), F)
def rifle():
    steel, blue, wood = 'rifle steel', 'rifle barrel', 'rifle wood'
    return [
        Part('action', rifle_action, rifle_action_look, ((-18, -34, -117), (18, 61, 106)), 4300, steel, carve=rifle_action_carve, step=0.7, dense=1.25),
        Part('barrel', rifle_barrel, rifle_barrel_look, ((-17, 27, -621), (17, 61, -88)), 0, blue, carve=rifle_barrel_carve, step=0.8, dense=0.9, mesh=rifle_barrel_mesh, fixed=True),
        Part('sights', rifle_sights, rifle_sights_look, ((-9, 48, -615), (9, 69, -160)), 900, blue, carve=rifle_sights_carve, step=0.45, dense=1.3),
        Part('stock', rifle_stock, rifle_stock_look, ((-27, -122, -412), (27, 54, 402)), 5200, wood, carve=rifle_stock_carve, step=1.0, dense=0.80),
        Part('bolt', rifle_bolt, rifle_bolt_look, ((-13, 22, -81), (50, 58, 71)), 1500, steel, turn=(0, BORE_AT, -78), carve=rifle_bolt_carve, step=0.5, dense=1.1),
        Part('trigger', shotgun_trigger(48, 0), small_steel(252, '#55524c', 0.34), ((-4, -22, 40), (4, 7, 55)), 260, steel, turn=(0, 3, 50), step=0.5),
        Part('round', rifle_round, rifle_round_look, ((-7, -7, -74), (7, 7, 1.5)), 320, steel, step=0.4, dense=1.2, alone=True),
    ]


# ======================================================================= from parts to a file
def paint(parts, laid, size, over, quality):
    """The three pictures all of a gun's parts share: colour, bumps, and how rough (green) and how much metal (blue)."""
    N = size * over; colour, bumps, shine = np.zeros((N, N, 3), F), np.zeros((N, N, 3), F), np.zeros((N, N, 3), F); have = np.zeros((N, N), bool); meshes = []
    fixed = [q for q in parts if not q.alone]
    for part, (p, f, uv) in zip(parts, laid):
        q, n, w, t = split(p, f, uv); meshes.append((q, n, w, t)); X, Y, pos, nor, T, B = spots(N, q, n, w, t); g = (lambda a, f=part.f, c=part.carve: f(a) + c(a)) if part.carve else part.f
        near_ = [o for o in fixed if o is not part and not part.alone and all(o.box[0][k] - 9 < part.box[1][k] and o.box[1][k] + 9 > part.box[0][k] for k in range(3))]
        k = part.known
        def some(c):
            a = pos[c]
            for h in (k, part.f): a = a - np.clip(h(a), -0.8, 0.8)[:, None] * slope(h, a, 0.3 if h is k else 0.12)
            flat = slope(k, a, 0.4); fine = slope(g, a, 0.07); wear = near(1 + k(a - flat * 0.8) / 0.8, 0, 1) * 1.5 + (near(1 + g(a - fine * 0.3) / 0.3, 0, 1) * 0.35 if part.carve else 0)
            def shut(h, others): # how closed in it is at this distance, by its own shape and its neighbours
                e = a + flat * h; d = k(e)
                for o in others: d = np.minimum(d, o.known(e) + 0.15 * h)
                return near(1 - d / h, 0, 1)
            cav = near((0.55 * near(1 - g(a + flat * 0.8) / 0.8, 0, 1) if part.carve else 0) + 0.35 * shut(2.5, near_) + 0.35 * shut(6, near_), 0, 1.2); col, rough, metal = part.look(a, fine, wear, cav); col = col * (1 - 0.62 * near(cav, 0, 1))[:, None]
            tan = np.stack([(fine * T[c]).sum(1), (fine * B[c]).sum(1), np.maximum((fine * nor[c]).sum(1), 0.05)], 1); yy, xx = Y[c], X[c]; colour[yy, xx] = near(col, 0, 1); bumps[yy, xx] = unit(tan); shine[yy, xx] = np.stack([1 - 0.7 * near(cav, 0, 1), near(rough, 0.08, 1), near(metal, 0, 1)], 1); have[yy, xx] = True
        with ThreadPoolExecutor(8) as pool: list(pool.map(some, [slice(s, s + 30000) for s in range(0, len(X), 30000)]))
        print(part.name, len(t), 'triangles', len(q), 'points', len(X), 'spots', round(time.time() - t0), 's', flush=True)
    print('filled', round(have.mean(), 2)); out = []
    for im in (colour, bumps, shine): im = smaller(spread(im, have), over); out.append(im)
    n = unit(out[1]); return meshes, [webp(srgb(out[0]), quality), webp(n * 0.5 + 0.5, min(quality + 6, 95)), webp(out[2], quality)]
def make(name, parts, size, args, small=0):
    raw = []
    for q in parts:
        p, f, q.known = skin(q.f, *q.box, q.step * (1.6 if args.draft and not q.fixed else 1)); p, f = q.mesh() if q.mesh else (p, f); print(q.name, len(f), 'faces', round(time.time() - t0), 's', flush=True); raw.append((q.name, p, f, q.tris, q.dense, q.angle))
    over = 1 if args.draft else 2; laid = lay_flat(raw, args.blender, 'AABB'); meshes, pics = paint(parts, laid, size, over, 88); mm = 0.001
    look = lambda n, **k: {'name': n, 'pbrMetallicRoughness': {'baseColorTexture': {'index': 0}, 'metallicRoughnessTexture': {'index': 2}, 'metallicFactor': 1, 'roughnessFactor': 1, **k}, 'normalTexture': {'index': 1}}
    turn = {q.name: np.array(q.turn, float) for q in parts}; nodes = [(name, None, (0, 0, 0), None, None, None, None, None)]
    for q, (a, n, w, t) in zip(parts, meshes): at = turn[q.name] - (turn[q.parent] if q.parent else 0); nodes.append((q.name, q.parent or name, at * mm, (a - turn[q.name].astype(F)) * mm, n, w, t, q.material))
    if small: # one light piece, for a gun that lies in a truck or a chest
        base = np.cumsum([0] + [len(p) for p, _, _ in laid]); a, n, w, t = split(*fewer(np.concatenate([p for p, _, _ in laid]), np.concatenate([f + b for (_, f, _), b in zip(laid, base)]), np.concatenate([uv for _, _, uv in laid]), small, args.blender)); nodes.append(('small', name, (0, 0, 0), a * mm, n, w, t, parts[0].material)); print('small', len(t), 'triangles')
    write(args.to / f'{name}.glb', nodes, [look(m) for m in dict.fromkeys(q.material for q in parts)], pics)
if __name__ == '__main__':
    a = argparse.ArgumentParser(); a.add_argument('which', nargs='*', default=['pistol', 'shotgun', 'pump', 'rifle']); a.add_argument('--draft', action='store_true'); a.add_argument('--blender', default='C:/Program Files/Blender Foundation/Blender 5.2/blender.exe'); a.add_argument('--to', type=pathlib.Path, default=OUT); args = a.parse_args()
    if 'pistol' in args.which: make('pistol', pistol(), 1536, args)
    if 'shotgun' in args.which: make('shotgun', shotgun(), 1280, args)
    if 'pump' in args.which: make('pump', pump(), 1536, args, small=2400)
    if 'rifle' in args.which: make('rifle', rifle(), 1536, args, small=2400)
