"""Makes the parked cars: game/public/assets/vehicles/cars/ (cars.bin, cars.json and the pictures).
No car here is a real one: each body is drawn from its own numbers below, like the lines on a drawing board, and nothing is traced or measured from a model somebody sells.
How it works. A body is a band round the right half of the car (`Ring`): lines from tail to nose at a few heights, with a smooth skin through them. The windows are a second band on top, and the hood,
boot and roof are the lids (`Cap`). The left half is the mirror of the right. The same skin gives the shape for every distance and says, for each dot of the picture, where on the car it is,
so doors, lamps and seams are painted in metres. The rust, dirt and colour of each car are put on in the game (`game/src/world/carSkin.ts`): here is only where they start.
Run: python cars.py <folder with the originals> <out folder> [bodies...]"""
import json, os, sys
import numpy as np
from scipy.interpolate import CubicSpline, PchipInterpolator
from scipy.ndimage import gaussian_filter
from PIL import Image

PAGE, SS, PAD = 1024, 2, 4  # dots to a side of a page, how much finer it is painted, and the rim round each part of it
HALF = np.pi / 2
lerp = lambda a, b, t: a + (b - a) * t
def smooth(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def unit(v): return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-12)


# ---------- shapes ----------
def lv(y, w, tail, nose, xb, xa, n):
    """One line round the car. y: its height at the tail, the tail's corner, the rear axle, the middle, the front axle, the nose's corner and the nose. w: half the width at the back, middle and front.
    tail, nose: where it crosses the middle. xb, xa: where the corners begin. n: how square the corners are, tail and nose (2 is round)."""
    return dict(y=np.array(y, float), w=np.array(w, float), tail=tail, nose=nose, xb=xb, xa=xa, n=n)
def between(a, b, t, bulge=0., out=0.):
    """A line between two others, standing out a little."""
    m = lambda k: lerp(a[k], b[k], t)
    return dict(y=m('y'), w=m('w') + bulge, tail=m('tail') - out, nose=m('nose') + out, xb=m('xb'), xa=m('xa'), n=(lerp(a['n'][0], b['n'][0], t), lerp(a['n'][1], b['n'][1], t)))


class Ring:
    """A band round the right half. q: 0 the middle of the tail, 1 to 2 along the side, 3 the middle of the nose. v: which line, 0 the lowest."""
    def __init__(s, levels, axles=None, crease=(), ref=3):
        s.L, s.K, s.crease = levels, len(levels), set(crease); r = s.L[min(ref, s.K - 1)]; s.xb, s.xa = r['xb'], r['xa']; s.even = []
        for a, w, n in ((abs(r['tail'] - r['xb']), r['w'][0], r['n'][0]), (abs(r['nose'] - r['xa']), r['w'][2], r['n'][1])):
            f = np.linspace(0, HALF, 600); x, z = s.corner(a, w, n, f); d = np.concatenate([[0], np.cumsum(np.hypot(np.diff(x), np.diff(z)))]); s.even.append((d / d[-1], f, d[-1]))
        m = [1, 1.5, 2] if axles is None else [s.at_x(axles[0]), 1.5, s.at_x(axles[1])]
        for l in s.L: l['Y'] = CubicSpline([0, .6, *m, 2.4, 3], l['y'], bc_type='clamped'); l['W'] = CubicSpline([0, .5, 1], l['w'], bc_type='clamped')
        s.warp = None
    @staticmethod
    def corner(a, w, n, f): c, k = np.cos(f), np.sin(f); rho = (np.abs(c) ** n + np.abs(k) ** n) ** (-1 / n); return a * c * rho, w * k * rho
    def at_x(s, x, v=None):
        """q on the side at this x."""
        xb, xa = (s.xb, s.xa) if v is None else (np.interp(v, range(s.K), [l['xb'] for l in s.L]), np.interp(v, range(s.K), [l['xa'] for l in s.L])); return 1 + (x - xb) / (xa - xb)
    def round_nose(s, m): return 3 - m / s.even[1][2]
    def round_tail(s, m): return m / s.even[0][2]
    def lines(s, q):
        out = []; rb = np.interp(np.clip(q, 0, 1), s.even[0][0], s.even[0][1]); rf = np.interp(np.clip(3 - q, 0, 1), s.even[1][0], s.even[1][1]); t = np.clip(q - 1, 0, 1)
        for l in s.L:
            bx, bz = s.corner(l['tail'] - l['xb'], l['w'][0], l['n'][0], rb); fx, fz = s.corner(l['nose'] - l['xa'], l['w'][2], l['n'][1], rf)
            out.append(np.stack([np.where(q < 1, l['xb'] + bx, np.where(q > 2, l['xa'] + fx, lerp(l['xb'], l['xa'], t))), l['Y'](q), np.where(q < 1, bz, np.where(q > 2, fz, l['W'](t)))], -1))
        return np.stack(out)
    def P(s, q, v):
        """Where on the car. The skin bends smoothly through the lines, except over a crease."""
        q, v = np.broadcast_arrays(np.asarray(q, float), np.asarray(v, float)); L, K = s.lines(q), s.K
        D = np.diff(L, axis=0); d = np.maximum(np.linalg.norm(D, axis=-1, keepdims=True), 1e-6); m = D / d; up, dn = np.empty_like(L), np.empty_like(L)
        for k in range(1, K - 1): t = (m[k - 1] * d[k] + m[k] * d[k - 1]) / (d[k - 1] + d[k]); dn[k], up[k] = (m[k - 1], m[k]) if k in s.crease else (t, t)
        up[0] = dn[0] = 1.5 * m[0] - .5 * dn[1]; dn[K - 1] = up[K - 1] = 1.5 * m[-1] - .5 * up[K - 2]
        k = np.clip(np.floor(v).astype(int), 0, K - 2); t = (v - k)[..., None]; g = lambda A, i: np.take_along_axis(A, i[None, ..., None], 0)[0]
        e = g(d, k); p = g(L, k) * (2 * t ** 3 - 3 * t ** 2 + 1) + g(up, k) * e * (t ** 3 - 2 * t ** 2 + t) + g(L, k + 1) * (3 * t ** 2 - 2 * t ** 3) + g(dn, k + 1) * e * (t ** 3 - t ** 2)
        return p if s.warp is None else s.warp(p)
    def v_at(s, q, y):
        """Which v is this high at q."""
        q, y = np.broadcast_arrays(np.asarray(q, float), np.asarray(y, float)); f = np.linspace(0, s.K - 1, (s.K - 1) * 12 + 1); out = np.empty(q.shape)
        for i in np.ndindex(q.shape): h = np.maximum.accumulate(s.P(np.full(len(f), q[i]), f)[:, 1]); out[i] = np.interp(y[i], h + np.arange(len(h)) * 1e-9, f)
        return out
    def on(s, x, y):
        """The spot on the side at (x, y), which way it looks, and q and v there."""
        q = float(s.at_x(x)); v = float(s.v_at(q, y)); return s.P(q, v), normal(s.P, np.array(q), np.array(v)), q, v


class Cap:
    """The lid inside a ring's edge, up to the middle line, whose height is mid(x). p: how flat it is before it turns down to the edge."""
    def __init__(s, ring, v, mid, p=2.3): s.ring, s.v, s.mid, s.p = ring, v, mid, p
    def P(s, q, t):
        q, t = np.broadcast_arrays(np.asarray(q, float), np.asarray(t, float)); B = s.ring.P(q, np.full(q.shape, float(s.v))); x, y, z = B[..., 0], B[..., 1], B[..., 2]; k = 1 - t
        return np.stack([x, y + (s.mid(x) - y) * (1 - k ** s.p), z * k], -1)


def normal(F, a, b, e=1e-3):
    """Which way a skin looks, outward for a ring."""
    n = np.cross(F(a + e, b) - F(a - e, b), F(a, b + e) - F(a, b - e)); return unit(n)


# ---------- the pictures ----------
def fillet(pts, r, closed=True, n=6):
    """The same outline with round corners. r: one radius, or one for each corner."""
    P = np.array(pts, float); N = len(P); R = np.broadcast_to(np.array(r, float), (N,)); out = []
    for i in range(N):
        if not closed and i in (0, N - 1): out.append(P[i]); continue
        a, b, c = P[i - 1], P[i], P[(i + 1) % N]; u, w = a - b, c - b; lu, lw = np.linalg.norm(u), np.linalg.norm(w); u, w = u / lu, w / lw; ang = np.arccos(np.clip(u @ w, -1, 1))
        if R[i] < 1e-6 or ang > 3.1: out.append(b); continue
        cut = min(R[i] / np.tan(ang / 2), lu * .49, lw * .49); s, e = b + u * cut, b + w * cut; out += [(1 - t) ** 2 * s + 2 * t * (1 - t) * b + t * t * e for t in np.linspace(0, 1, n)]
    return np.array(out)
def dline(A, B, pts, closed=False):
    """How far each dot is from a line through these points (m), and where along it."""
    P = np.array(pts, float); P = np.vstack([P, P[:1]]) if closed else P; best = np.full(A.shape, 9.); m = .25
    x0, x1, y0, y1 = P[:, 0].min() - m, P[:, 0].max() + m, P[:, 1].min() - m, P[:, 1].max() + m; on = (A > x0) & (A < x1) & (B > y0) & (B < y1); a, b = A[on], B[on]; d = np.full(a.shape, 81.)
    for p, q in zip(P[:-1], P[1:]):
        e = q - p; L = e @ e
        if L < 1e-12: continue
        t = np.clip(((a - p[0]) * e[0] + (b - p[1]) * e[1]) / L, 0, 1); d = np.minimum(d, (a - p[0] - t * e[0]) ** 2 + (b - p[1] - t * e[1]) ** 2)
    best[on] = np.sqrt(d); return best
def dshape(A, B, pts):
    """How far each dot is from an outline (m), less than nothing inside it."""
    P = np.array(pts, float); d = dline(A, B, P, True); x0, x1, y0, y1 = P[:, 0].min(), P[:, 0].max(), P[:, 1].min(), P[:, 1].max(); on = (A >= x0) & (A <= x1) & (B >= y0) & (B <= y1); a, b = A[on], B[on]; odd = np.zeros(a.shape, bool)
    for p, q in zip(P, np.roll(P, -1, 0)):
        if p[1] == q[1]: continue
        odd ^= ((p[1] > b) != (q[1] > b)) & (a < (q[0] - p[0]) * (b - p[1]) / (q[1] - p[1]) + p[0])
    s = np.ones(A.shape); s[on] = np.where(odd, -1, 1); return d * s
def cover(d, soft=.0016): return np.clip(.5 - d / (2 * soft), 0, 1)


class Paint:
    """One part of a page being painted: colour, how much of it is car paint, how rough, how metal, its relief (m) and where rust starts."""
    def __init__(s, shape):
        s.rgb = np.ones(shape + (3,)); s.paint = np.ones(shape); s.rough = np.full(shape, .32); s.metal = np.zeros(shape); s.h = np.zeros(shape); s.prone = np.zeros(shape); s.shade = np.ones(shape)
    def put(s, m, rgb=None, paint=0., rough=None, metal=0.):
        if rgb is not None: s.rgb += (np.array(rgb, float) - s.rgb) * m[..., None]
        s.paint += (paint - s.paint) * m; s.metal += (metal - s.metal) * m
        if rough is not None: s.rough += (rough - s.rough) * m
    def seam(s, d, w=.0055, deep=.005, rust=.55):
        """A gap between two panels."""
        k = np.clip(1 - d / w, 0, 1); s.shade *= 1 - .9 * smooth(0, .75, k); s.shade *= 1 - .16 * np.exp(-d / .016); s.h -= deep * smooth(0, 1, np.clip(1 - d / (w * 1.5), 0, 1)); s.prone = np.maximum(s.prone, rust * np.exp(-d / .022))
    def bump(s, d, high, edge=.004):
        """Raised (or sunk) inside an outline, with a soft edge."""
        s.h += high * smooth(edge, -edge, d)


class Page:
    def __init__(s, name): s.name = name; s.color = np.zeros((PAGE, PAGE, 4)); s.color[..., :3] = .02; s.relief = np.zeros((PAGE, PAGE, 4)); s.relief[..., :2] = .5; s.relief[..., 2] = .8; s.metal = np.zeros((PAGE, PAGE)); s.used = np.zeros((PAGE, PAGE), bool)
    def lay(s, part, P, du, dv):
        """Puts a painted part on the page: the relief becomes the way each dot looks."""
        x0, y0, w, h = part; n = SS; gy, gx = np.gradient(P.h); nx, ny = -gx / np.maximum(du / n, 1e-6), -gy / np.maximum(dv / n, 1e-6); L = np.sqrt(nx ** 2 + ny ** 2 + 1); nx, ny = nx / L, ny / L
        H, W = P.h.shape[0] // n, P.h.shape[1] // n; box = lambda a: a.reshape(H, n, W, n, *a.shape[2:]).mean((1, 3)); rows, cols = slice(max(y0 - PAD, 0), y0 - PAD + H), slice(max(x0 - PAD, 0), x0 - PAD + W); cr, cc = max(PAD - y0, 0), max(PAD - x0, 0)
        rgb = box(np.clip(P.rgb * P.shade[..., None], 0, 1)); new = np.concatenate([rgb, box(P.paint)[..., None]], -1); rel = np.stack([box(nx) * .5 + .5, box(ny) * .5 + .5, box(P.rough), box(P.prone)], -1); met = box(P.metal)
        R, C = s.color[rows, cols].shape[:2]; free = ~s.used[rows, cols] ; inner = np.zeros((R, C), bool); inner[PAD - cr:PAD - cr + h, PAD - cc:PAD - cc + w] = True; on = free | inner
        for a, b in ((s.color, new), (s.relief, rel), (s.metal, met)): t = a[rows, cols]; t[on] = b[cr:cr + R, cc:cc + C][on]
        s.used[y0:y0 + h, x0:x0 + w] = True


class Strip:
    """A part of a page that holds a piece of a ring, unrolled: u runs along q from q0 to q1, v up through the lines from v0 to v1."""
    def __init__(s, ring, part, q0, q1, v0, v1, at=3.):
        s.ring, s.part = ring, part; f = np.linspace(q0, q1, 500); p = ring.P(f, np.full(500, at)); d = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]); s.q, s.u, s.long = f, d / d[-1], d[-1]
        g = np.linspace(v0, v1, 200); mid = 1.5 if q0 < 1.5 < q1 else (q0 + q1) / 2; p = ring.P(np.full(200, mid), g); d = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]); s.g, s.v, s.tall = g, d / d[-1], d[-1]
    def uv(s, q, v): x0, y0, w, h = s.part; return np.stack([(x0 + np.interp(q, s.q, s.u) * w) / PAGE, (y0 + np.interp(v, s.g, s.v) * h) / PAGE], -1)
    def dots(s):
        """q, v and the place on the car of every dot, and how far apart they are (m)."""
        x0, y0, w, h = s.part; n = SS; U = ((np.arange((w + 2 * PAD) * n) + .5) / n - PAD) / w; V = ((np.arange((h + 2 * PAD) * n) + .5) / n - PAD) / h
        qs = np.interp(np.clip(U, 0, 1), s.u, s.q); vs = np.interp(np.clip(V, 0, 1), s.v, s.g); Q, W = np.meshgrid(qs, vs); p = s.ring.P(Q, W); du = np.maximum(np.linalg.norm(np.gradient(p, axis=1), axis=-1), s.long / w / n * .3) * n; dv = np.maximum(np.linalg.norm(np.gradient(p, axis=0), axis=-1), s.tall / h / n * .3) * n
        return Q, W, p, du, dv


class Flat:
    """A part of a page seen straight from above (or from the front): u along x, v along z."""
    def __init__(s, part, x0, x1, z0, z1): s.part, s.box = part, (x0, x1, z0, z1)
    def uv(s, x, z): px, py, w, h = s.part; x0, x1, z0, z1 = s.box; return np.stack([(px + (x - x0) / (x1 - x0) * w) / PAGE, (py + (z - z0) / (z1 - z0) * h) / PAGE], -1)
    def dots(s):
        px, py, w, h = s.part; x0, x1, z0, z1 = s.box; n = SS; U = ((np.arange((w + 2 * PAD) * n) + .5) / n - PAD) / w; V = ((np.arange((h + 2 * PAD) * n) + .5) / n - PAD) / h
        X, Z = np.meshgrid(x0 + U * (x1 - x0), z0 + V * (z1 - z0)); return X, Z, abs(x1 - x0) / w, abs(z1 - z0) / h


# ---------- what the parts of a car look like ----------
BLACK, RUBBER, CHROME, GLASS = (.022, .022, .023), (.016, .016, .017), (.46, .47, .48), (.018, .022, .025)
RED, AMBER, CLEAR = (.25, .008, .008), (.42, .12, .012), (.46, .46, .44)


def band(t):
    """The outline of something between two lines: t = dict(s, lo, hi)."""
    s = list(t['s']); return [*zip(s, t['lo']), *zip(s[::-1], list(t['hi'])[::-1])]
def slats(P, m, y, step, wide=.45, high=.006, rgb=BLACK, rough=.55):
    """Bars across an opening, with the dark behind them."""
    k = np.abs((y / step) % 1 - .5) * 2; bar = smooth(1 - wide + .12, 1 - wide - .12, 1 - k); P.put(m, (.004, .004, .004), rough=.95); P.put(m * bar, rgb, rough=rough); P.h += m * bar * high
def honeycomb(P, m, x, y, step, high=.005, rgb=BLACK):
    a, b = x / step, y / step / .866; row = np.floor(b); c = np.abs(((a + (row % 2) * .5) % 1) - .5) * 2; e = np.abs((b % 1) - .5) * 2; bar = smooth(.62, .8, np.maximum(c, e)); P.put(m, (.004, .004, .004), rough=.95); P.put(m * bar, rgb, rough=.6); P.h += m * bar * high
def headlamp(P, x, y, t, spots, amber=None, chrome=.35, r=.012):
    """A lamp behind its glass: a dark bowl with a bright dish round each bulb. spots: (x, y, radius). amber: from here on it is the turn signal."""
    o = fillet(band(t), r); d = dshape(x, y, o); m = cover(d); P.seam(np.abs(d), .006, .004, .2); P.put(m, (.10, .10, .102), rough=.25, metal=.4); P.prone *= 1 - m
    for cx, cy, q in spots:
        e = np.hypot(x - cx, y - cy); k = m * cover(e - q); P.put(k, np.array(CLEAR) * (.55 + chrome), rough=.14, metal=.8); P.h += k * -.035 * np.clip(1 - (e / q) ** 2, 0, 1); P.shade *= 1 - k * .5 * smooth(q * .5, q, e)
        P.put(m * smooth(.004, 0, np.abs(e - q)), (.03, .03, .03), rough=.4); P.put(m * cover(e - q * .24), (.62, .62, .6), rough=.1); P.h += m * .012 * cover(e - q * .24, .006)
    if amber is not None: k = m * smooth(amber - .003, amber + .003, x); P.put(k, AMBER, rough=.16); P.h += k * .0016 * np.sin(x * 2 * np.pi / .012); P.put(m * smooth(.005, .001, np.abs(x - amber)), (.02, .02, .02), rough=.4)
    P.shade *= 1 - .75 * m * np.exp(d / .012); return m
def taillamp(P, x, y, t, parts, r=.012):
    """Red glass with ribs. parts: (from x, to x, from y, to y, colour)."""
    o = fillet(band(t), r); d = dshape(x, y, o); m = cover(d); P.seam(np.abs(d), .006, .004, .2); P.put(m, RED, rough=.14); P.prone *= 1 - m
    for x0, x1, y0, y1, c in parts:
        e = dshape(x, y, [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]); k = m * cover(e); P.put(k, c, rough=.14); P.put(m * smooth(.004, .001, np.abs(e)), (.03, .006, .006), rough=.4); P.h += k * .002 * np.clip(-e / .01, 0, 1)
    P.h += m * (.0009 * np.sin(x * 2 * np.pi / .009) + .003 * np.clip(-d / .012, 0, 1)); P.shade *= 1 - .35 * m * np.exp(d / .01); return m
def handle_cup(P, x, y, cx, cy, w=.10, h=.026):
    """The hollow behind a door handle, and the lock."""
    e = np.hypot((x - cx) / w, (y - cy) / h); P.h -= .012 * np.clip(1 - e ** 2, 0, 1); P.shade *= 1 - .4 * np.clip(1 - e ** 2, 0, 1)


class Body:
    """One kind of car: its skin, its page of pictures, and its corners and triangles at three distances."""
    def __init__(s, name, d):
        s.name, s.d = name, d; ra, fa = d['axles']; s.ring = Ring(d['body'], d['axles'], d.get('crease', ())); s.ring.warp = d.get('warp'); s.house = Ring(d['house'], ref=0); s.top = s.ring.K - 1
        s.hood = Cap(s.ring, s.top, CubicSpline(*zip(*d['hood']))); s.deck = Cap(s.ring, s.top, CubicSpline(*zip(*d['deck']))) if 'deck' in d else None; s.roof = Cap(s.house, s.house.K - 1, CubicSpline(*zip(*d['roof'])), d.get('crown', 2.3))
        s.nose, s.tail = s.ring.even[1][2], s.ring.even[0][2]; s.page = Page(name); s.r = d['arch']; s.cy = d['wheel']['r']
        n = PAGE; tall = d.get('rows', (288, 288, 150)); g = 2 * PAD; y = 0
        s.front = Strip(s.ring, (PAD, y + PAD, n - g, tall[0] - g), 1.5, 3, 0, s.top); y += tall[0]; s.back = Strip(s.ring, (PAD, y + PAD, n - g, tall[1] - g), 0, 1.5, 0, s.top); y += tall[1]
        s.glass = Strip(s.house, (PAD, y + PAD, n - g, tall[2] - g), 0, 3, 0, s.house.K - 1, at=.6); y += tall[2]; s.floor = y
    def S(s, q):
        """Metres round the bumper line from the middle of the nose, and from the middle of the tail."""
        r = s.ring; x = lerp(r.xb, r.xa, np.clip(q - 1, 0, 1)); return np.where(q > 2, (3 - q) * s.nose, s.nose + r.xa - x), np.where(q < 1, q * s.tail, s.tail + x - r.xb)
    def archs(s, x, y):
        """How far a spot is from the edge of the nearest wheel arch (m), less than nothing in it."""
        return np.minimum(*[np.where(y > s.cy, np.hypot(x - c, y - s.cy), np.abs(x - c)) - s.r for c in s.d['axles']])
    def paint(s):
        d = s.d
        for strip in (s.front, s.back):
            q, v, p, du, dv = strip.dots(); P = Paint(q.shape); X, Y, Z = p[..., 0], p[..., 1], p[..., 2]; nose, tail = s.S(q); P.prone[:] = .1; s.flank(P, X, Y, nose, tail, v)
            if strip is s.front: d['face'](s, P, nose, Y, X)
            else: d['rear'](s, P, tail, Y, X)
            s.page.lay(strip.part, P, du, dv)
        q, v, p, du, dv = s.glass.dots(); P = Paint(q.shape); P.prone[:] = .08; s.windows(P, q, v, p); s.page.lay(s.glass.part, P, du, dv); s.lids()
    def flank(s, P, X, Y, nose, tail, v):
        """The sides: arches, doors, handles, mouldings."""
        d = s.d; a = s.archs(X, Y); P.h += .0035 * smooth(.026, .018, a); P.shade *= 1 - .25 * np.exp(-np.abs(a - .024) / .006); P.prone = np.maximum(P.prone, .95 * np.exp(-np.maximum(a, 0) / .05)); low = s.ring.L[0]['y'][3]
        P.prone = np.maximum(P.prone, .8 * smooth(low + .17, low + .03, Y)); P.put(smooth(low + d.get('guard', .05) + .003, low + d.get('guard', .05) - .003, Y), (.05, .05, .052), rough=.8)
        for line in d['doors']: P.seam(dline(X, Y, line))
        for x, y in d.get('handles', ()): handle_cup(P, X, Y, x, y)
        for (x0, x1), y, h in d.get('strips', ()):
            e = dshape(X, Y, fillet([(x0, y - h), (x1, y - h), (x1, y + h), (x0, y + h)], h * .5)); k = cover(e); P.put(k, BLACK, rough=.62); P.bump(e, .010, .006); P.shade *= 1 - .4 * np.exp(-np.abs(e) / .004) * (1 - k)
            for line in d['doors']: P.seam(np.where(k > .5, dline(X, Y, line), 9.), .004)
        e = np.abs(v - s.top); P.shade *= 1 - .35 * smooth(.25, 0, e)
    def windows(s, P, q, v, p):
        """The glass, the black rubber round it, and the pillars. Glass is the smooth part: the game sees by that where it can look through."""
        d = s.d; X, Y, Z = p[..., 0], p[..., 1], p[..., 2]; P.put(smooth(.02, .012, Y - s.house.P(q, v * 0)[..., 1]) , BLACK, rough=.6)
        for w in d['windows']:
            o = w['shape']; side = w.get('at', 'side'); on = (q > .55) & (q < 2.75) if side == 'side' else q > 2 if side == 'nose' else q < 1.05; e = np.where(on, dshape(X if side == 'side' else Z, Y, o), 9.); seal = w.get('seal', .016)
            P.put(cover(e - seal), RUBBER, rough=.7); P.bump(e - seal, -.004, .005); P.shade *= 1 - .3 * np.exp(-np.abs(e - seal) / .005); P.prone = np.maximum(P.prone, .5 * np.exp(-np.maximum(e - seal, 0) / .02)); P.prone *= 1 - cover(e - seal)
            k = cover(e, .003); P.put(k, GLASS, rough=.06); P.shade = np.where(e < 0, 1, P.shade)
        for line in d.get('frames', ()): P.seam(np.where((q > .55) & (q < 2.75), dline(X, Y, line), 9.), .005)
        for line in d.get('pillars', ()): e = np.where((q > .9) & (q < 2.4), dshape(X, Y, line), 9.); P.put(cover(e), RUBBER, rough=.45)
    def lids(s):
        """Hood, boot and roof, seen from above. Each gets a part of what is left of the page."""
        d = s.d; W = PAGE; y = s.floor; tall = W - y; hw, dw = d.get('lids', (470, 230)); rw = W - hw - dw
        hx = (min(x for x, _ in d['hood']) + .15, s.ring.L[-1]['nose'] + .01); wide = d['body'][-1]['w'].max() + .01; part = lambda x, w, h, y0=0: (x + PAD, y + y0 + PAD, w - 2 * PAD, h - 2 * PAD)
        s.over = {'hood': Flat(part(0, hw, tall), *hx, 0, wide)}
        if s.deck: s.over['deck'] = Flat(part(hw, dw, tall), s.ring.L[-1]['tail'] - .01, max(x for x, _ in d['deck']) - .3, 0, wide)
        rh = d.get('roof_high', 150); e = s.house.L[-1]; s.over['roof'] = Flat(part(hw + dw, rw, rh), e['tail'] - .01, e['nose'] + .01, 0, e['w'].max() + .01)
        for k, f in s.over.items():
            X, Z, du, dv = f.dots(); P = Paint(X.shape); P.prone[:] = .1; d[k + '_paint'](s, P, X, Z); s.page.lay(f.part, P, du, dv)


# ---------- the cars ----------
def sedan_face(b, P, S, Y, X):
    lamp = dict(s=(.40, .55, .75, .93, .985), lo=(.588, .588, .600, .628, .640), hi=(.700, .712, .738, .768, .772)); b.lamp = lamp
    o = fillet([(-.4, .604), (.35, .604), (.362, .690), (-.4, .682)], .014); d = dshape(S, Y, o); m = cover(d); P.seam(np.abs(d - .010), .004, .003, .2); P.put(cover(d - .010), CHROME, rough=.22, metal=1.); P.bump(d - .010, .006); slats(P, m, Y - .604, .0215, .42, .010, (.03, .03, .031), .45)
    P.put(m * smooth(.006, .003, np.abs(((S / .12 + .5) % 1 - .5) * .12)), (.02, .02, .02), rough=.5); P.shade *= 1 - .6 * m * np.exp(d / .012); P.h += m * -.012
    headlamp(P, S, Y, lamp, [(.505, .648, .042), (.655, .668, .052)], amber=.80)
    P.seam(dline(S, Y, [(.40, .588), (.75, .598), (.985, .640), (1.03, .628), (1.40, .602), (2.2, .600)]), .005)  # where the bumper ends
    low = fillet([(-.6, .285), (.50, .285), (.56, .305), (.53, .385), (-.6, .392)], .02); d = dshape(S, Y, low); m = cover(d); P.bump(d, -.012, .006); honeycomb(P, m, S, Y, .03); P.shade *= 1 - .6 * m * np.exp(d / .015); P.shade *= 1 - .2 * np.exp(-np.abs(d) / .008)
    d = dshape(S, Y, fillet([(.60, .300), (.80, .310), (.80, .388), (.60, .388)], .02)); m = cover(d); P.bump(d, -.010, .006); P.put(m, BLACK, rough=.7); e = np.hypot(S - .69, Y - .345); k = cover(e - .034); P.put(k, (.42, .42, .40), rough=.12, metal=.7); P.h += k * -.012 * (1 - (e / .034) ** 2); P.shade *= 1 - .6 * k * smooth(.018, .034, e); P.shade *= 1 - .5 * m * np.exp(d / .01)
    d = dshape(S, Y, fillet([(.185, .492), (1.30, .497), (1.30, .528), (.185, .524)], .012)); P.put(cover(d), BLACK, rough=.6); P.bump(d, .008); P.shade *= 1 - .3 * np.exp(-np.abs(d) / .005)  # the rubber strip that takes the knocks
    P.shade *= 1 - .12 * smooth(.05, 0, np.abs(Y - .455)) * smooth(1.5, 1.1, S)
def sedan_rear(b, P, S, Y, X):
    lamp = dict(s=(.40, .60, .85, 1.02, 1.10), lo=(.672, .668, .672, .690, .720), hi=(.868, .880, .872, .850, .835)); b.tail_lamp = lamp
    P.seam(dline(S, Y, [(-.3, .612), (.36, .612), (.385, .635), (.392, .90), (.52, .935), (.66, .96), (.70, 1.02)]))  # the boot lid
    P.seam(dline(S, Y, [(.385, .640), (.80, .652), (1.10, .650), (1.30, .610), (2.2, .600)]), .005)
    taillamp(P, S, Y, lamp, [(.415, .60, .775, .862, (.30, .30, .285)), (.415, .60, .685, .765, (.40, .010, .010)), (.615, .84, .685, .862, (.33, .009, .009)), (.855, 1.07, .69, .86, (.40, .11, .012))])
    d = dshape(S, Y, fillet([(-.3, .690), (.275, .690), (.285, .835), (-.3, .835)], .02)); m = cover(d); P.bump(d, -.014, .008); P.shade *= 1 - .22 * m; P.shade *= 1 - .35 * np.exp(-np.abs(d) / .006)
    d = dshape(S, Y, fillet([(-.3, .842), (.30, .842), (.30, .862), (-.3, .862)], .006)); P.put(cover(d), CHROME, rough=.25, metal=1.); P.bump(d, .008); P.shade *= 1 - .3 * np.exp(-np.maximum(-Y + .842, 0) / .006) * (np.abs(S) < .3) * (Y < .842)
    d = dshape(S, Y, fillet([(-.3, .492), (1.30, .497), (1.30, .528), (-.3, .524)], .012)); P.put(cover(d), BLACK, rough=.6); P.bump(d, .008); P.shade *= 1 - .3 * np.exp(-np.abs(d) / .005)
    d = dshape(S, Y, fillet([(.55, .375), (.76, .378), (.76, .412), (.55, .409)], .008)); P.put(cover(d), (.30, .01, .01), rough=.15); P.bump(d, .003); P.shade *= 1 - .4 * np.exp(-np.abs(d) / .004)
def back_of(b, Z):
    """x of the foot of the front window (and of the rear one) at this z."""
    q = np.linspace(2, 3, 200); p = b.house.P(q, 0 * q); r = np.linspace(0, 1, 200); t = b.house.P(r, 0 * r); return np.interp(Z, p[::-1, 2], p[::-1, 0]), np.interp(Z, t[:, 2], t[:, 0])
def sedan_hood(b, P, X, Z):
    foot, _ = back_of(b, Z); d = X - foot - .075; m = smooth(.004, -.004, d); P.seam(np.abs(d), .007, .007, .4)
    P.seam(dline(X, Z, [(.60, .775), (.93, .772), (1.5, .752), (1.88, .705), (2.02, .625), (2.062, .50), (2.075, .25), (2.08, -.1)]), .006)
    P.put(m, BLACK, rough=.75); slot = np.abs(((Z / .035) % 1) - .5) * 2; g = m * smooth(-.062, -.056, d) * smooth(-.018, -.024, d) * smooth(.70, .69, Z); P.shade *= 1 - .8 * g * smooth(.45, .6, slot); P.h -= .004 * g * smooth(.4, .7, slot)
    P.h += .006 * smooth(.03, 0, np.abs(Z - lerp(.40, .52, (X - 1.1) / .95))) * smooth(1.05, 1.25, X); P.shade *= 1 - .25 * smooth(-.02, -.075, d)
def sedan_deck(b, P, X, Z):
    _, foot = back_of(b, Z); d = foot - .035 - X; P.seam(np.where(Z < .70, np.abs(d), 9.), .006); P.seam(dline(X, Z, [(-1.62, .705), (-1.9, .70), (-2.15, .675), (-2.30, .655)]), .006); m = smooth(.003, -.003, d); P.put(m * smooth(.72, .71, Z), BLACK, rough=.7)
def plain_roof(b, P, X, Z):
    P.put(smooth(.007, .005, np.abs(Z - .515)), BLACK, rough=.65); P.h += .003 * smooth(.012, .006, np.abs(Z - .515)); P.shade *= 1 - .35 * np.exp(-np.abs(np.abs(Z - .515) - .008) / .004); P.prone = np.maximum(P.prone, .45 * np.exp(-np.abs(Z - .515) / .03))


SEDAN = dict(
    axles=(-1.30, 1.42), arch=.372, wheel=dict(r=.325, w=.205, z=.80, rim=.198),
    body=[lv((.30, .28, .21, .19, .21, .225, .205), (.80, .82, .80), -2.31, 2.28, -1.70, 1.82, (3.2, 2.5)), lv((.345, .33, .275, .26, .275, .285, .265), (.868, .875, .865), -2.362, 2.352, -1.70, 1.82, (3.2, 2.5)),
          lv((.46, .45, .43, .42, .43, .42, .40), (.888, .89, .885), -2.38, 2.38, -1.70, 1.82, (3.2, 2.5)), lv((.60, .60, .60, .60, .59, .565, .55), (.902, .903, .898), -2.378, 2.375, -1.70, 1.82, (3.2, 2.5)),
          lv((.655, .655, .70, .70, .69, .62, .60), (.905, .907, .90), -2.335, 2.335, -1.70, 1.82, (3.2, 2.5)), lv((.79, .79, .78, .775, .76, .685, .665), (.897, .90, .89), -2.325, 2.30, -1.70, 1.82, (3.2, 2.5)),
          lv((.93, .92, .87, .85, .835, .745, .725), (.875, .878, .865), -2.31, 2.23, -1.70, 1.82, (3.2, 2.5)), lv((.985, .97, .925, .90, .885, .785, .762), (.845, .85, .835), -2.285, 2.165, -1.70, 1.82, (3.2, 2.5)),
          lv((1.01, .995, .953, .93, .913, .806, .782), (.79, .80, .785), -2.245, 2.09, -1.70, 1.82, (3.2, 2.5))],
    house=[lv((1.03, 1.01, .955, .935, .92, .935, .965), (.795, .80, .785), -1.76, 1.16, -1.25, .55, (3., 2.7)), lv((1.375, 1.365, 1.345, 1.36, 1.345, 1.345, 1.365), (.615, .625, .615), -1.02, .34, -.72, .02, (3., 2.7)),
           lv((1.405, 1.398, 1.385, 1.402, 1.388, 1.382, 1.392), (.565, .578, .568), -.95, .255, -.68, 0., (3., 2.7))],  # the glass still needs its bulge: `between(first, second, .5, .02)` as a line of its own
    hood=((.5, .99), (.8, .99), (1.1, .975), (1.3, .95), (1.6, .905), (1.9, .845), (2.09, .782)), deck=((-2.245, 1.01), (-2.1, 1.035), (-1.9, 1.045), (-1.7, 1.05), (-1.2, 1.05)), roof=((-.95, 1.405), (-.8, 1.43), (-.5, 1.452), (-.2, 1.447), (.1, 1.42), (.255, 1.392)),
    doors=[[(.955, .93), (.93, .915), (.905, .60), (.865, .40), (.80, .285), (.70, .265), (-.28, .262), (-.30, .93)], [(-.30, .262), (-.78, .262), (-.80, .29), (-.86, .42), (-.93, .58), (-1.00, .72), (-1.04, .84), (-1.05, .97)]],
    handles=[(-.165, .795), (-.905, .805)], strips=[((-.735, .84), .548, .021)],
    windows=[dict(shape=fillet([(.50, .955), (.50, 1.135), (.14, 1.348), (-.255, 1.350), (-.255, .945)], (.01, .01, .03, .02, .015))), dict(shape=fillet([(-.345, .945), (-.345, 1.350), (-.79, 1.345), (-.965, 1.232), (-.965, .960)], (.015, .02, .03, .01, .01))),
             dict(shape=fillet([(-.995, .964), (-.995, 1.212), (-1.305, .990)], .012)), dict(at='nose', shape=fillet([(-.6, .985), (.45, .982), (.70, .968), (.505, 1.338), (-.6, 1.352)], (0, .1, .05, .05, 0)), seal=.02), dict(at='tail', shape=fillet([(-.6, 1.050), (.45, 1.045), (.655, 1.030), (.50, 1.338), (-.6, 1.362)], (0, .1, .05, .05, 0)), seal=.02)],
    frames=[[(.955, .92), (.905, .955), (.17, 1.373), (-.30, 1.376), (-.30, .93)], [(-.30, 1.376), (-.80, 1.370), (-1.00, 1.252), (-1.055, 1.18), (-1.05, .93)]], pillars=[[(.515, .945), (.515, 1.115), (.80, .948)], [(-.271, .94), (-.271, 1.352), (-.329, 1.352), (-.329, .94)]],
    face=sedan_face, rear=sedan_rear, hood_paint=sedan_hood, deck_paint=sedan_deck, roof_paint=plain_roof)
