"""
The pictures the trees and the undergrowth are dressed in: whole branches of needles, sprays of leaves, fern fronds, bare twigs.

A branch is not photographed anywhere free to use, so each picture is put together from CC0 scans of single sprigs and leaves
(listed in game/public/assets/CREDITS.md): laid along a drawn branch from the lowest layer up, every layer darkening what lies
under it, the tips fresh and light, the inside dark and partly bare. A picture grows from the middle of its bottom edge upwards.

    python -I tools/trees/leaves.py <folder of the scans> <game folder> [picture ...]

writes <game>/public/assets/textures/leaves/branches.webp (the colors) and branches_cut.webp (what is leaf and what is air, gray),
all pictures in one sheet each, and <game>/src/land/plants/pictures.ts (how wide each picture is at every height, so that the
shapes carry as little empty air as they can). With names, only those pictures are drawn, to look at (branches_<name>.png).
"""
import math, os, sys
from multiprocessing import Pool
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd

W, H = 512, 1024          # one picture, in pixels
OVER = 2                  # drawn this much larger, then brought down
ACROSS = 4                # pictures side by side on the sheet
CUT = 0.45                # what the game counts as leaf (ALPHA_TEST in plants/material.ts)
ROWS = 8                  # heights at which a picture's width is written down

lin = lambda x: np.where(x <= .04045, x / 12.92, ((x + .055) / 1.055) ** 2.4)
srgb = lambda x: np.where(x <= .0031308, x * 12.92, 1.055 * np.maximum(x, 1e-9) ** (1 / 2.4) - .055)
smooth = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))


# ---------- the scans ----------

def spread(rgb, a):
    """Give the empty part of a cut-out the color of the nearest part that is there, so no edge is ever dark or gray."""
    solid = a > .6
    if not solid.any(): return rgb
    ix = nd.distance_transform_edt(~solid, return_distances=False, return_indices=True)
    return rgb[ix[0], ix[1]]


class Piece:
    """One sprig or leaf: its color and cut at full size and at halves of it, where it grows from and which way."""
    def __init__(s, rgb, a, base, tip, size):
        """`base` and `tip` in pixels (x, y); `size` metres from the one to the other."""
        s.levels = [(np.dstack([rgb, a]).astype(np.float32), np.array(base, float))]
        while min(s.levels[-1][0].shape[:2]) > 24:
            m, b = s.levels[-1]; h, w = m.shape[0] // 2 * 2, m.shape[1] // 2 * 2; m = m[:h, :w]
            p = m.copy(); p[..., :3] *= p[..., 3:]; p = (p[::2, ::2] + p[1::2, ::2] + p[::2, 1::2] + p[1::2, 1::2]) / 4
            p[..., :3] = np.where(p[..., 3:] > 1e-3, p[..., :3] / np.maximum(p[..., 3:], 1e-3), (m[::2, ::2, :3] + m[1::2, 1::2, :3]) / 2); s.levels.append((p, b / 2))
        d = np.array(tip, float) - np.array(base, float); s.len_px = math.hypot(*d); s.up = math.atan2(d[0], -d[1]); s.size = size
        ys, xs = np.nonzero(a > .02); dx, dy = xs - base[0], base[1] - ys; u, v = (dx * math.sin(s.up) + dy * math.cos(s.up)) / s.len_px, (dx * math.cos(s.up) - dy * math.sin(s.up)) / s.len_px
        s.box = (u.min(), u.max(), max(-v.min(), v.max())); s.span = (v.min(), v.max()) # how far it goes, in its own lengths: back, on, and to the side


class Scan:
    """One scanned sheet with loose pieces on it, each found again by a point on it."""
    def __init__(s, color, cut):
        s.rgb = lin(np.asarray(Image.open(color).convert('RGB'), np.float32) / 255); im = Image.open(cut).convert('L')
        if im.size != (s.rgb.shape[1], s.rgb.shape[0]): im = im.resize((s.rgb.shape[1], s.rgb.shape[0]), Image.LANCZOS)
        s.a = np.asarray(im, np.float32) / 255; s.label, _ = nd.label(nd.binary_closing(s.a > .43, iterations=3))

    def piece(s, box, grow, size, trim=0., without=(), within=None):
        """The largest piece inside `box` (x0, x1, y0, y1), growing `grow` ('up' or 'left') and `size` m long. `trim`: this much of its stalk cut off. `without`: boxes that are not part of it; `within`: an outline it lies in."""
        for a, b, c, d in without: s.a[c:d, a:b] = 0; s.label[c:d, a:b] = 0
        if within: # some scans have strips of their paper left in the cut
            m = Image.new('L', s.a.shape[::-1]); ImageDraw.Draw(m).polygon(within, fill=1); m = np.asarray(m); x0, x1, y0, y1 = box; out = m[y0:y1, x0:x1] == 0; s.a[y0:y1, x0:x1][out] = 0; s.label[y0:y1, x0:x1][out] = 0
        x0, x1, y0, y1 = box; pad = 8; x0, y0, x1, y1 = max(0, x0 - pad), max(0, y0 - pad), min(s.a.shape[1], x1 + pad), min(s.a.shape[0], y1 + pad)
        l = s.label[y0:y1, x0:x1]; ids = np.bincount(l[l > 0]); me = l == ids.argmax(); near = nd.binary_dilation(me, iterations=3) & ((l == 0) | me)
        a = np.where(near, s.a[y0:y1, x0:x1], 0); rgb = spread(s.rgb[y0:y1, x0:x1], a); ys, xs = np.nonzero(a > .5)
        if grow == 'up':
            cut = ys.max() - trim * (ys.max() - ys.min()); a = np.where(np.arange(a.shape[0])[:, None] > cut, 0, a); ys, xs = np.nonzero(a > .5)
            low = ys > ys.max() - 6; high = ys < ys.min() + 8; base = (xs[low].mean(), ys.max()); tip = (xs[high].mean(), ys.min())
        else:
            right = xs > xs.max() - 8; far = xs < xs.min() + 8; base = (xs.max(), ys[right].mean()); tip = (xs.min(), ys[far].mean())
        return Piece(rgb, a, base, tip, size)


# ---------- the drawing ----------

class Sheet:
    """One picture being made. Places are in metres: x to the right of the middle, y up from the bottom edge."""
    def __init__(s, height, seed):
        s.w, s.h = W * OVER, H * OVER; s.k = s.h / height; s.height = height; s.width = height * W / H
        s.c = np.zeros((s.h, s.w, 3), np.float32); s.a = np.zeros((s.h, s.w), np.float32); s.rng = np.random.default_rng(seed)

    def _over(s, x0, y0, rgb, a, shade, soft):
        """Lay a patch down, with its top left pixel at (x0, y0), after it has shaded what is under it."""
        h, w = a.shape; X0, Y0, X1, Y1 = max(0, x0), max(0, y0), min(s.w, x0 + w), min(s.h, y0 + h)
        if X0 >= X1 or Y0 >= Y1: return
        sl = (slice(Y0, Y1), slice(X0, X1)); cut = (slice(Y0 - y0, Y1 - y0), slice(X0 - x0, X1 - x0))
        if shade > 0:                                     # worked out at a quarter of the size: it is soft anyway
            q = np.pad(a, ((0, -h % 4), (0, -w % 4))); q = q.reshape(q.shape[0] // 4, 4, q.shape[1] // 4, 4).mean((1, 3)); dark = nd.gaussian_filter(q, soft / 4) * .55 + nd.gaussian_filter(q, soft * .8) * .45
            dark = np.asarray(Image.fromarray(dark.astype(np.float32)).resize((q.shape[1] * 4, q.shape[0] * 4), Image.BILINEAR))[:h, :w]; s.c[sl] *= (1 - shade * np.clip(dark[cut] * 1.25, 0, 1))[..., None]
        p = a[cut][..., None]; s.c[sl] = s.c[sl] * (1 - p) + rgb[cut] * p; s.a[sl] = s.a[sl] + a[cut] * (1 - s.a[sl])

    def put(s, piece, x, y, turn, size=1., tint=(1, 1, 1), flip=False, bend=0., wide=1., shade=.45, soft=5., brown=0., fresh=0.):
        """
        Lay `piece` with its foot at (x, y), turned `turn` radians to the right of straight up, `size` times as large, `wide` times as broad,
        curving by `bend` of its length to the right at its tip. `brown` 0-1 dries it out; `fresh` 0-1 makes its outer end lighter and yellower.
        """
        px = piece.size * size * s.k / piece.len_px; n = max(0, min(len(piece.levels) - 1, int(math.floor(math.log2(1 / px) + .35)) if px < 1 else 0)); m, base = piece.levels[n]; d = px * 2 ** n
        length = piece.size * size * s.k; fx, fy = s.w / 2 + x * s.k, s.h - y * s.k; back, far, side = piece.box; side = side * wide; pad = soft * 7 + 3; sn, cs = math.sin(turn), math.cos(turn)
        cx, cy = zip(*[((u * sn + v * cs) * length, (u * cs - v * sn) * length) for u in (back, far) for v in (-side - max(0, -bend), side + max(0, bend))])
        x0, x1, y0, y1 = int(fx + min(cx) - pad), int(fx + max(cx) + pad), int(fy - max(cy) - pad), int(fy - min(cy) + pad); x0, y0, x1, y1 = max(x0, -60), max(y0, -60), min(x1, s.w + 60), min(y1, s.h + 60)
        if x0 >= x1 or y0 >= y1: return
        gy, gx = np.mgrid[y0:y1, x0:x1].astype(np.float32); dx, dy = gx + .5 - fx, fy - gy - .5
        u = dx * math.sin(turn) + dy * math.cos(turn); v = dx * math.cos(turn) - dy * math.sin(turn); t = u / length
        v = (v - bend * length * t * np.abs(t)) * (-1 if flip else 1) / wide; su, sv = u / d, v / d; c, q = math.cos(piece.up), math.sin(piece.up)
        sx, sy = base[0] + su * q + sv * c - .5, base[1] - su * c + sv * q - .5; at = [sy, sx]
        a = nd.map_coordinates(m[..., 3], at, order=1, mode='constant')
        if a.max() < .02: return
        here = a > .002; at = [sy[here], sx[here]]; rgb = np.stack([nd.map_coordinates(m[..., i], at, order=1, mode='nearest') for i in range(3)], -1) * np.array(tint, np.float32)
        if fresh: f = (smooth(.35, 1, t[here]) * fresh)[..., None]; rgb = rgb * (1 + f * np.array([.75, .55, .05], np.float32))
        if brown: g = (rgb @ np.array([.3, .59, .11], np.float32))[..., None]; rgb = rgb * (1 - brown) + g * np.array([1.75, .92, .42], np.float32) * brown
        whole = np.zeros(a.shape + (3,), np.float32); whole[here] = rgb; rgb = whole
        s._over(x0, y0, rgb.astype(np.float32), a, shade, soft)

    def stem(s, pts, r0, r1, color, shade=.4, rough=.25, soft=5.):
        """A round, tapering stem through `pts` (metres), `r0` thick at its foot and `r1` at its end."""
        P = np.array([[s.w / 2 + x * s.k, s.h - y * s.k] for x, y in pts], np.float32); R0, R1 = max(.55, r0 * s.k), max(.45, r1 * s.k); pad = int(R0 + soft * 9) + 3
        x0, y0 = (np.floor(P.min(0)) - pad).astype(int); x1, y1 = (np.ceil(P.max(0)) + pad).astype(int); x0, y0, x1, y1 = max(x0, -40), max(y0, -40), min(x1, s.w + 40), min(y1, s.h + 40)
        if x0 >= x1 or y0 >= y1: return
        gy, gx = np.mgrid[y0:y1, x0:x1].astype(np.float32); best = np.full(gx.shape, 1e9, np.float32); side = np.zeros_like(best); rad = np.ones_like(best); seg = np.hypot(*np.diff(P, axis=0).T); tot = seg.sum(); run = 0
        for (ax, ay), (bx, by), l in zip(P[:-1], P[1:], seg):
            if l < 1e-3: continue
            ex, ey = (bx - ax) / l, (by - ay) / l; t = np.clip((gx + .5 - ax) * ex + (gy + .5 - ay) * ey, 0, l); ox, oy = gx + .5 - ax - ex * t, gy + .5 - ay - ey * t; dist = np.hypot(ox, oy)
            on = dist < best; best = np.where(on, dist, best); side = np.where(on, ox * -ey + oy * ex, side); rad = np.where(on, R0 + (R1 - R0) * (run + t) / tot, rad); run += l
        a = np.clip(rad - best + .5, 0, 1) * np.clip(rad * 2, 0, 1); q = np.clip(side / np.maximum(rad, .5), -1, 1); round_ = .55 + .45 * np.sqrt(1 - q * q)
        grain = 1 + rough * (nd.gaussian_filter(s.rng.standard_normal(a.shape).astype(np.float32), 1.6) * 2.6); rgb = (np.array(color, np.float32) * (round_ * grain)[..., None]).astype(np.float32)
        s._over(x0, y0, np.maximum(rgb, 0), a, shade, soft)

    def done(s):
        """The picture at its own size: color (linear, carried on into the empty parts) and cut."""
        p = s.c.reshape(H, OVER, W, OVER, 3).mean((1, 3)); a = s.a.reshape(H, OVER, W, OVER).mean((1, 3)); a[:, [0, 1, -2, -1]] = 0; a[:2] = 0
        rgb = np.where(a[..., None] > .02, p / np.maximum(a, .02)[..., None], 0); got, w = rgb * a[..., None], a.copy(); out, k = got.copy(), w.copy()
        for q in (2, 5, 12, 30, 80, 220): # the nearest color wins; far from any leaf, their mean
            k2 = nd.gaussian_filter(w, q) + 1e-7; c2 = np.dstack([nd.gaussian_filter(got[..., i], q) for i in range(3)]) + 1e-7 * (got.sum((0, 1)) / w.sum()); miss = np.clip(1 - k * 4, 0, 1)
            out = out + miss[..., None] * c2 / k2[..., None] * .25; k = k + miss * .25
        fill = out / np.maximum(k, 1e-6)[..., None]; e = np.clip(a * 3, 0, 1)[..., None]
        return rgb * e + fill * (1 - e), a


def curve(p0, p1, bow=0., n=10, wob=0., rng=None):
    """Points along a gently bowed line; `bow` of its length to the right."""
    p0, p1 = np.array(p0, float), np.array(p1, float); d = p1 - p0; l = math.hypot(*d) or 1; side = np.array([d[1], -d[0]]) / l; out = []
    for i in range(n + 1):
        t = i / n; o = bow * l * 4 * t * (1 - t) + (wob * l * rng.uniform(-1, 1) if rng is not None and 0 < i < n else 0); out.append(p0 + d * t + side * o)
    return out
def on(pts, t):
    """The point `t` of the way along, and the way it heads there (radians right of up)."""
    f = min(len(pts) - 1 - 1e-6, max(0, t * (len(pts) - 1))); i = int(f); a, b = pts[i], pts[i + 1]; d = b - a; return a + d * (f - i), math.atan2(d[0], d[1])
def off(p, a, l): return (p[0] + math.sin(a) * l, p[1] + math.cos(a) * l)
DEG = math.pi / 180


# ---------- the branches ----------

BROWN, GRAY, RED = lin(np.array([92, 72, 54]) / 255), lin(np.array([112, 106, 94]) / 255), lin(np.array([112, 70, 48]) / 255)

def lichen(s, pts, n, size):
    """Pale green tufts of old man's beard on a bare twig."""
    r = s.rng
    for _ in range(n):
        p, a = on(pts, r.uniform(.05, .95)); q = off(p, a + r.uniform(-1.6, 1.6), r.uniform(0, .006))
        for _ in range(r.integers(4, 9)):
            e = off(q, r.uniform(-3.1, 3.1), size * r.uniform(.4, 1)); s.stem(curve(q, e, r.uniform(-.3, .3), 4), .0011, .0006, np.array([.24, .30, .19]) * r.uniform(.7, 1.15), shade=.12, rough=.1, soft=2)

def bare(s, p, a, l, r0, depth, color=GRAY, tufts=.3):
    """A dead twig with its own twigs, as the inside of an evergreen is full of."""
    r = s.rng; pts = curve(p, off(p, a, l), r.uniform(-.1, .1), 7, .012, r); s.stem(pts, r0, r0 * .35, color * r.uniform(.75, 1.15), shade=.3)
    if depth:
        for i in range(int(l / .055)):
            t = r.uniform(.2, .97); q, b = on(pts, t); bare(s, q, b + (1 if i % 2 else -1) * r.uniform(.5, 1.1), l * r.uniform(.18, .42) * (1.1 - t), r0 * .5, depth - 1, color, tufts)
    if r.random() < tufts: lichen(s, pts, 1 + int(l * 9), .022)

def conifer(name, height, seed, o):
    """
    A branch of needles seen from above. `o`: `long` sprigs for the ends and `short` ones for along the twigs, `size` of the sprigs, `gap` between side
    branches (m), `reach` how far they go as a share of the picture's half width, by height, `angle` at the foot and the tip, `along` between sprigs (m).
    """
    s = Sheet(height, seed); r = s.rng; half = s.width / 2 * .9; tipy = height * .985; endsize = o['size']
    main = curve((0, 0), (r.uniform(-.02, .02) * height, tipy - o['tip'] * endsize), r.uniform(-.025, .025), 14, .004, r); ml = tipy - o['tip'] * endsize; jobs = []
    for layer in (0, 1):                                  # the lower twigs, in the shade of the upper
        n = int(ml * (1 - o['bare'] * .55) / o['gap']); side = 1 if r.random() < .5 else -1
        for i in range(n):
            t = o['bare'] * .55 + (1 - o['bare'] * .55) * (i + .5 + r.uniform(-.3, .3)) / n; side = -side
            if layer == 0 and r.random() < .25: continue
            p, a0 = on(main, t); ang = (o['angle'][0] + (o['angle'][1] - o['angle'][0]) * t + r.uniform(-8, 8)) * DEG; a = a0 + side * ang; g = o['reach'](t) * r.uniform(.8, 1.06) * (1 if r.random() > .1 else .62)
            l = g * half / max(.35, abs(math.sin(a))); jobs.append((layer, t, r.random(), p, a, side, l))
    jobs.sort(key=lambda j: (j[0], j[1] * o['order'] + j[2] * .35))
    top = False
    for layer, t, _, p, a, side, l in jobs:
        if layer and not top: s.stem(main, o['thick'], o['thick'] * .3, o['bark'], shade=.5); lichen(s, main[:6], 7, .02); top = True
        dark = (.42 if layer == 0 else 1) * (1 + r.uniform(-.13, .13)); hue = r.uniform(-.07, .07); inner = smooth(0, .3, t)
        if t < o['bare'] and r.random() < .75: bare(s, p, a, l * r.uniform(.4, .9), .004, 1, o['bark'] * 1.15); continue
        tw = curve(p, off(p, a, l - o['tip'] * endsize * .8), -side * o['sweep'] * r.uniform(.6, 1.4), 9, .006, r); s.stem(tw, max(.0035, l * .009), .0022, o['bark'] * (1.1 if layer else .6), shade=.3)
        def sprig(P, A, size, u, lay=0.):
            """One sprig: darker towards the inside of the branch, fresher towards its outside, now and then dying."""
            out = np.clip(.35 + .65 * u, 0, 1) * (.72 + .28 * inner); v = dark * (.58 + .5 * out) * (1 - lay); dying = r.random() < .035 * (2 - inner)
            tint = np.array([1 + hue + .1 * (1 - out), 1, 1 - hue]) * v * o['tint']; s.put(P[0], *A[0], A[1], size, tint, r.random() < .5, r.uniform(-.1, .1) + (o['bend'] * (-1 if A[1] > 0 else 1)), shade=o['shade'], soft=o['soft'], brown=.75 if dying else 0, fresh=(.55 if layer else .2) * out)
        steps = max(1, int(l / o['along'])); q = 1 if r.random() < .5 else -1
        for k in range(steps):                            # sprigs along it, left and right
            u = (k + .6 + r.uniform(-.25, .25)) / (steps + .4)
            if u * l < o['clear'] and t < .85: continue
            P, b = on(tw, min(.99, u * 1.02)); q = -q; grow = .62 + .38 * math.sin(math.pi * min(1, u + .22)); sz = endsize * o['small'] * grow * r.uniform(.8, 1.15) * min(1, .45 + l / (half * .9))
            for w in ((q, -q) if r.random() < o['pairs'] else (q,)): sprig((o['short'][r.integers(len(o['short']))],), (P, b + w * (o['fork'] + r.uniform(-9, 9)) * DEG), sz, u, .1)
            if r.random() < o['cover']: sprig((o['needle'],), (P, b + r.uniform(-.12, .12)), o['size'] * o['clad'], u)
        P, b = on(tw, .97); sprig((o['long'][r.integers(len(o['long']))],), (P, b), endsize * min(1, .42 + l / half) * r.uniform(.85, 1.05), 1)
    P, b = on(main, .985); s.put(o['long'][r.integers(len(o['long']))], *P, b, endsize * 1.02, np.array([1, 1, 1]) * o['tint'] * 1.08, False, 0, shade=o['shade'], fresh=.6)
    return s.done()

def make(folder):
    """Every picture, by name: how high it is (metres) and how it is drawn."""
    F = lambda *p: os.path.join(folder, *p); cache = {}
    def scan(key, color, cut):
        if key not in cache: cache[key] = Scan(F(*color.split('/')), F(*cut.split('/')))
        return cache[key]
    acg = lambda n: scan(n, f'acg/{n}/{n}_2K-JPG_Color.jpg', f'acg/{n}/{n}_2K-JPG_Opacity.jpg'); hav = lambda n, t='': scan(n, f'{n}/{n}{t}_diff_2k.jpg', f'{n}/{n}{t}_alpha_2k.png')
    MM = .00055 # metres to a pixel of the fir scan, from the length of its needles
    def fir():
        z = hav('fir_tree_01', '_twig'); g = lambda x0, x1, y0, y1: z.piece((x0, x1, y0, y1), 'up', (y1 - y0) * MM)
        return dict(A=g(387, 878, 95, 638), B=g(1336, 1921, 82, 755), C=g(1103, 1207, 202, 468), D=g(791, 941, 592, 783), E=g(1010, 1292, 532, 819), F=g(625, 1320, 819, 1588), G=g(1298, 1961, 926, 1700))
    def douglas(seed):
        p = fir(); return conifer('fir', 2.3, seed, dict(long=[p['F'], p['G'], p['B'], p['A']], short=[p['C'], p['D'], p['E'], p['A'], p['C'], p['B']], needle=p['C'], size=.8, tip=.44, small=.74, gap=.056, along=.055, clear=.05, clad=.95, cover=.7, pairs=.72,
            fork=46, angle=(64, 34), reach=lambda t: np.interp(t, [0, .12, .34, .6, .85, 1], [.34, .66, .97, .82, .5, .26]), sweep=.07, bend=.05, order=1., bare=.2, thick=.0125, bark=BROWN, tint=np.array([.9, .98, .92]), shade=.42, soft=4.5))
    def hemlock(seed):
        p = fir(); return conifer('hemlock', 1.9, seed, dict(long=[p['F'], p['G'], p['F'], p['B']], short=[p['A'], p['C'], p['F'], p['E'], p['B'], p['D']], needle=p['C'], size=.46, tip=.44, small=.8, gap=.046, along=.043, clear=.02, clad=.85, cover=.4, pairs=.62,
            fork=52, angle=(60, 40), reach=lambda t: np.interp(t, [0, .1, .3, .55, .8, 1], [.4, .74, 1., .86, .54, .2]), sweep=.1, bend=.09, order=1., bare=.13, thick=.0085, bark=BROWN * .9, tint=np.array([1.02, 1.12, .82]), shade=.36, soft=3.2))
    def cedar(seed):
        z = acg('LeafSet019'); tiny, b, c = z.piece((584, 1459, 131, 554), 'left', .3), z.piece((158, 1840, 640, 1248), 'left', .5), z.piece((83, 1907, 1314, 1996), 'left', .54); height = 2.1; s = Sheet(height, seed); r = s.rng; half = s.width / 2 * .97
        main = curve((0, 0), (r.uniform(-.03, .03), height - .47), r.uniform(-.04, .04), 14, .006, r); jobs = []; side = 1
        for layer in (0, 1):
            n = 21 if layer else 15
            for i in range(n): side = -side; t = .06 + .93 * (i + .5 + r.uniform(-.35, .35)) / n; jobs.append((layer, -t + r.uniform(-.09, .09), t, side))
        jobs.sort(key=lambda j: j[:2]); top = False
        for layer, _, t, side in jobs:                    # flat sprays like ferns, the lower ones over the upper as they hang
            if layer and not top: s.stem(main, .012, .004, RED, shade=.5); top = True
            p, a0 = on(main, t); a = a0 + side * ((64 - 28 * t) + r.uniform(-15, 13)) * DEG; g = np.interp(t, [0, .12, .35, .65, .9, 1], [.45, .75, .97, .85, .6, .45]) * (r.uniform(.8, 1.05) if r.random() < .8 else r.uniform(.45, .7)); l = min(.8, g * half / max(.45, abs(math.sin(a))))
            if t < .16 and r.random() < .5: bare(s, p, a, l * .7, .0035, 1, RED); continue
            dark = (.45 if layer == 0 else 1) * r.uniform(.86, 1.12); warm = r.uniform(-.06, .08); pc = [b, c][r.integers(2)] if l > .36 else tiny; stalk = l * .16; q = off(p, a, stalk); s.stem([p, q], .0042, .003, RED * .9, shade=.3)
            brown = .3 if r.random() < .05 else (.14 if r.random() < .12 else 0); k = (l - stalk) / pc.size
            for j in range(r.integers(1, 3) if l > .34 else 0): # a second, smaller spray off its stalk
                u = r.uniform(.12, .3); P = off(p, a, l * u); s.put([b, c][r.integers(2)], *P, a + (1 if j else -1) * r.uniform(24, 40) * DEG, k * r.uniform(.5, .68), np.array([1.16 + warm, 1, .6]) * dark * .72, r.random() < .5, r.uniform(-.1, .1), shade=.4, brown=brown)
            s.put(pc, *q, a, k, np.array([1.22 + warm, 1.02, .58]) * dark * (.8 + .25 * t), r.random() < .5, -side * r.uniform(.05, .2), wide=r.uniform(.9, 1.15), shade=.5, soft=5, brown=brown, fresh=.3)
        P, b0 = on(main, .97); s.put(c, *P, b0, .78, np.array([1.22, 1.05, .58]), shade=.5, fresh=.4); return s.done()
    def leafy(height, seed, leaves, o):
        """A spray of broad leaves: a twig that forks, a leaf (or two) at every joint, the lower ones in the shade of the upper."""
        s = Sheet(height, seed); r = s.rng; half = s.width / 2 * .97; inner = half - o['size'] * .75 - o['stalk']; roof = height - o['size'] * 1.25 - o['stalk']; jobs = []; stems = []
        def grow(p, a, l, r0, depth):
            pts = curve(p, off(p, a, l), r.uniform(-.03, .03) if depth == 0 else r.uniform(-.09, .09), 8, .01, r); stems.append((pts, r0, depth)); n = max(2, int(l / o['joint']))
            for i in range(n + 1):
                t = 1 if i == n else (i + .7 + r.uniform(-.2, .2)) / (n + .4); q, b = on(pts, t)
                if depth == 0 and t < o['from']: continue
                sides = (1, -1) if o['opposite'] and i < n else ((1 if i % 2 else -1),) if i < n else (0,)
                for w in sides:
                    z = r.random() + (.35 if depth else 0) + .3 * t; jobs.append((z, q, b + w * (o['open'] + r.uniform(-14, 14)) * DEG + r.uniform(-.12, .12), r.uniform(.72, 1.08) * (1 - .22 * t if w else .9), w))
            for i in range(o['forks'][depth] if depth < len(o['forks']) else 0):
                t = .16 + .72 * (i + r.uniform(.2, .8)) / o['forks'][depth]; q, b = on(pts, t); w = 1 if (i + (depth % 2)) % 2 else -1; g = np.interp(t, *o['shape']) if depth == 0 else .5 * (1.1 - t * .5); aa = b + w * r.uniform(*o['angle']) * DEG
                ll = g * inner / max(.5, abs(math.sin(aa))) * .96 if depth == 0 else l * g * r.uniform(.8, 1.1); grow(q, aa, min(ll, max(.02, (roof - q[1]) / max(.3, math.cos(aa)))), r0 * .55, depth + 1)
        grow((0, 0), 0, height - o['size'] * 1.3 - o['stalk'], o['thick'], 0); jobs.sort(key=lambda j: j[0]); zs = jobs[len(jobs) // 3][0]; drawn = False
        for z, q, a, k, w in jobs:
            if z > zs and not drawn:
                for pts, r0, d in stems: s.stem(pts, r0, r0 * .4, o['bark'], shade=.35)
                drawn = True
            up = np.clip((z - jobs[0][0]) / (jobs[-1][0] - jobs[0][0]), 0, 1); st = o['stalk'] * r.uniform(.7, 1.25); e = off(q, a, st)
            turn = min(max(a + r.uniform(-.25, .25), -1.5), 1.5) if abs(q[0]) > half * .5 else a + r.uniform(-.25, .25); long = leaves[0].size * k; far = half - long * (max(0, math.copysign(1, e[0]) * math.sin(turn)) + .5 * abs(math.cos(turn)))
            if abs(e[0]) > far: e = (math.copysign(max(far, 0), e[0]), e[1])
            if st > .004: s.stem(curve(q, e, r.uniform(-.1, .1), 4), o['vein'], o['vein'] * .8, o['stalkcolor'], shade=.2, soft=3)
            v = (.42 + .62 * up) * r.uniform(.88, 1.12); warm = r.uniform(-.07, .1); old = r.random() < o['old']; leaf = leaves[r.integers(len(leaves))]
            s.put(leaf, *e, turn, k, np.array([1 + warm, 1, 1 - warm]) * v * o['tint'], r.random() < .5, r.uniform(-.12, .12), wide=r.uniform(.62, 1.05), shade=.42, soft=6, brown=r.uniform(.12, .45) if old else 0)
        return s.done()
    shape = ([0, .2, .45, .75, 1], [.55, .95, 1., .7, .4])
    def maple(seed, height, size, tint, joint, forks, old=.05):
        z = acg('LeafSet010'); L = [z.piece(b, 'up', size * 1.25, .16) for b in ((1161, 1848, 90, 934), (137, 958, 93, 944), (1226, 1849, 1019, 1985), (152, 908, 1026, 2013))]
        return leafy(height, seed, L, dict(size=size, joint=joint, opposite=True, open=58, forks=forks, angle=(34, 58), shape=shape, thick=height * .0062, stalk=size * .42, vein=.0016 * size / .2, stalkcolor=lin(np.array([128, 104, 62]) / 255), bark=BROWN, tint=tint, old=old, **{'from': .1}))
    def alder(seed):
        z = acg('LeafSet024'); L = [z.piece(b, 'up', .115, .02) for b in ((799, 1250, 8, 660), (95, 595, 13, 671), (1473, 1945, 14, 663), (1471, 1931, 695, 1355), (108, 572, 705, 1342), (797, 1260, 722, 1353), (783, 1260, 1381, 2030), (105, 569, 1383, 2023), (1468, 1931, 1387, 2033))]
        return leafy(1.25, seed, L, dict(size=.115, joint=.05, opposite=False, open=54, forks=(11, 2), angle=(32, 56), shape=shape, thick=.0075, stalk=.016, vein=.0014, stalkcolor=BROWN * 1.3, bark=GRAY * .8, tint=np.array([.62, .74, .62]), old=.03, **{'from': .08}))
    def birch(seed):
        z = acg('LeafSet014'); L = [z.piece(b, 'up', .078, .04) for b in ((792, 1273, 56, 951), (1492, 1926, 102, 939), (116, 527, 111, 1023), (831, 1300, 1080, 1974), (1482, 1912, 1092, 1975), (126, 613, 1109, 1964))]
        return leafy(1.0, seed, L, dict(size=.078, joint=.04, opposite=False, open=52, forks=(12, 2), angle=(26, 48), shape=shape, thick=.005, stalk=.018, vein=.0011, stalkcolor=BROWN, bark=BROWN * .55, tint=np.array([.74, .78, .72]), old=.04, **{'from': .1}))
    def willow(seed):
        z = hav('shrub_02'); L = [z.piece((1050, 1400, 598, 1858), 'up', .12, .04, within=[(1146, 640), (1158, 640), (1195, 800), (1232, 960), (1254, 1080), (1273, 1230), (1270, 1360), (1254, 1460), (1238, 1570), (1213, 1655), (1186, 1690), (1168, 1745), (1140, 1745), (1168, 1682), (1128, 1642), (1092, 1520), (1071, 1400), (1062, 1230), (1071, 1050), (1091, 900), (1117, 770)]),
             z.piece((1330, 1640, 720, 1690), 'up', .12, .0, within=[(1398, 836), (1410, 836), (1444, 900), (1484, 990), (1524, 1080), (1549, 1160), (1575, 1220), (1594, 1330), (1614, 1450), (1626, 1550), (1624, 1612), (1604, 1662), (1588, 1688), (1560, 1650), (1541, 1632), (1508, 1590), (1496, 1550), (1476, 1480), (1451, 1370), (1436, 1300), (1421, 1200), (1414, 1100), (1408, 980), (1401, 900)])]
        return leafy(1.1, seed, L, dict(size=.12, joint=.034, opposite=False, open=30, forks=(9, 0), angle=(20, 38), shape=shape, thick=.005, stalk=.006, vein=.001, stalkcolor=BROWN, bark=lin(np.array([128, 112, 66]) / 255), tint=np.array([1.0, 1.25, .72]), old=.05, **{'from': .05}))
    def salal(seed):
        z = acg('LeafSet022'); L = [z.piece(b, 'up', .082, .04) for b in ((834, 1208, 78, 950), (1524, 1855, 112, 928), (1466, 1848, 1073, 1949), (846, 1204, 1100, 1972), (834, 1208, 78, 950), (212, 582, 61, 933))]
        return leafy(.62, seed, L, dict(size=.082, joint=.024, opposite=False, open=58, forks=(8, 1), angle=(34, 60), shape=shape, thick=.0042, stalk=.006, vein=.0011, stalkcolor=RED, bark=RED, tint=np.array([.50, .60, .42]), old=.05, **{'from': .12}))
    def berry(seed):
        """Salmonberry and blackberry: three leaves to a stalk, on a long cane."""
        z = acg('LeafSet005'); one = [z.piece((914, 1369, 108, 850), 'up', .085, .03), z.piece((1550, 2006, 76, 900), 'up', .085, .03)]; s = Sheet(.95, seed); r = s.rng; half = s.width / 2 * .95; cane = curve((0, 0), (r.uniform(-.02, .02), .84), .03, 12, .006, r); jobs = []
        side = [curve(on(cane, t)[0], off(on(cane, t)[0], w * r.uniform(34, 52) * DEG, l), w * .06, 7, .01, r) for t, w, l in ((.16, 1, .18), (.24, -1, .2), (.38, 1, .18), (.48, -1, .19), (.62, 1, .16), (.7, -1, .15))]
        for pts, n, f in [(cane, 13, .12)] + [(q, 5, .2) for q in side]:
            for i in range(n + 1): t = f + (1 - f) * i / n; q, b = on(pts, t); w = 1 if i % 2 else -1; jobs.append((r.random() + (0 if pts is cane else .3), q, b + (w * r.uniform(40, 70) * DEG if i < n else 0), r.uniform(.75, 1.05) * (1.05 - .3 * t)))
        jobs.sort(key=lambda j: j[0]); drawn = False
        for i, (z0, q, a, k) in enumerate(jobs):
            if i > len(jobs) * .4 and not drawn:
                for pts, r0 in [(cane, .005)] + [(q2, .003) for q2 in side]: s.stem(pts, r0, r0 * .5, RED * 1.1, shade=.3)
                drawn = True
            e = off(q, a, .045 * k); s.stem([q, e], .0014, .0011, RED * 1.2, shade=.2, soft=3); v = (.45 + .6 * i / len(jobs)) * r.uniform(.9, 1.1); old = r.uniform(.15, .45) if r.random() < .06 else 0; warm = r.uniform(-.05, .12)
            for d, sz in ((62, .8), (-62, .8), (0, 1)): s.put(one[r.integers(2)], *e, a + (d + r.uniform(-8, 8)) * DEG, k * sz, np.array([.95 + warm, 1.1, .62]) * v, r.random() < .5, r.uniform(-.1, .1), wide=r.uniform(.8, 1.1), shade=.4, soft=5, brown=old)
        return s.done()
    def fern(seed):
        """Three sword fern fronds side by side, each as long as the picture."""
        z = hav('fern_02'); L = [z.piece(b, 'up', 1., .0, w) for b, w in (((180, 482, 228, 1944), ()), ((641, 933, 50, 1564), ((560, 745, 300, 318), (900, 1010, 560, 578), (880, 960, 1036, 1075))), ((1460, 1714, 222, 1836), ()))]; s = Sheet(1.06, seed)
        for i, p in enumerate(L):                         # as wide as it may be, in the middle of its own third
            third = s.width / 3; w = min(1.1, third * .92 / ((p.span[1] - p.span[0]) * p.size)); s.put(p, (i - 1) * third - (p.span[0] + p.span[1]) / 2 * p.size * w, .012, 0, 1.03, np.array([.78, .92, .62]) if i != 1 else np.array([.7, .86, .6]), wide=w, shade=0)
        return s.done()
    def twigs(seed):
        """What is left low on the trunks and on the dead ones: a bare gray branch, bearded with lichen."""
        s = Sheet(2., seed); r = s.rng; main = curve((0, 0), (r.uniform(-.1, .1), 1.9), r.uniform(-.05, .05), 14, .012, r); s.stem(main, .012, .002, GRAY * .8)
        for i in range(30):
            t = .08 + .88 * (i + r.uniform(0, 1)) / 30; p, a = on(main, t); w = 1 if i % 2 else -1; g = np.interp(t, [0, .2, .5, .8, 1], [.35, .8, .95, .6, .25]) * r.uniform(.5, 1.05); bare(s, p, a + w * r.uniform(42, 74) * DEG, g * .46, .0045, 2 if g > .5 else 1, GRAY * r.uniform(.6, 1), .55)
        lichen(s, main, 16, .035); return s.done()
    def huckle(seed):
        """Red huckleberry and seedlings of everything: small leaves on thin twigs."""
        z = acg('LeafSet002'); L = [z.piece(b, 'up', .2) for b in ((242, 482, 127, 938), (787, 1173, 139, 963), (1510, 1851, 187, 927), (205, 556, 1173, 1929), (991, 1267, 1177, 1911))]; s = Sheet(.8, seed); r = s.rng; half = s.width / 2 * .95; main = curve((0, 0), (.02, .64), .05, 10, .01, r); jobs = []
        for i in range(15): t = .1 + .9 * (i + r.uniform(0, .9)) / 15; p, a = on(main, t); w = 1 if i % 2 else -1; jobs.append((r.random(), p, a + w * r.uniform(30, 58) * DEG, np.interp(t, *shape) * half * .7, w))
        jobs.sort(key=lambda j: j[0])
        for i, (_, p, a, l, w) in enumerate(jobs):
            v = (.5 + .55 * i / len(jobs)) * r.uniform(.9, 1.1); tw = curve(p, off(p, a, l * .66), -w * .06, 6, .01, r); s.stem(tw, .0022, .0014, np.array([.10, .14, .05]))
            for t, d in ((.35, 38), (.6, -36), (.98, 0)): q, b = on(tw, t); s.put(L[r.integers(len(L))], *q, b + d * w * DEG, l * (.62 if d else .72) / .2, np.array([.72, .88, .5]) * v, r.random() < .5, r.uniform(-.12, .12), shade=.4, soft=4)
        s.stem(main, .004, .0018, np.array([.10, .13, .05])); q, b = on(main, .98); s.put(L[1], *q, b, .85, np.array([.8, .95, .55])); return s.done()
    big, green = np.array([.62, .72, .50]), np.array([.70, .80, .42])
    return {'fir': (2.3, lambda: douglas(11)), 'fir2': (2.3, lambda: douglas(29)), 'hemlock': (1.9, lambda: hemlock(5)), 'hemlock2': (1.9, lambda: hemlock(17)), 'cedar': (2.1, lambda: cedar(3)), 'cedar2': (2.1, lambda: cedar(8)), 'twigs': (2., lambda: twigs(4)), 'fern': (1.06, lambda: fern(1)),
            'maple': (1.6, lambda: maple(6, 1.6, .19, big, .12, (8, 1))), 'alder': (1.25, lambda: alder(7)), 'birch': (1.0, lambda: birch(9)), 'willow': (1.1, lambda: willow(12)), 'vine': (1.0, lambda: maple(14, 1.0, .075, green, .06, (8, 1), .08)), 'berry': (.95, lambda: berry(15)), 'salal': (.62, lambda: salal(16)), 'huckle': (.8, lambda: huckle(18))}


# ---------- the sheet ----------

def edges(a):
    """How far left and right of the middle there is leaf, as shares of the width, at ROWS + 1 heights from the foot up: never less than what is there."""
    solid = nd.maximum_filter(a, 3) > .2; out = []
    for i in range(ROWS + 1):
        lo, hi = max(0, (i - 1) / ROWS), min(1, (i + 1) / ROWS); band = solid[int(H * (1 - hi)):max(int(H * (1 - hi)) + 1, int(H * (1 - lo)))]; xs = np.nonzero(band.any(0))[0]
        out.append((max(.02, .5 - xs.min() / W), max(.02, (xs.max() + 1) / W - .5)) if len(xs) else (.02, .02))
    return out

def thinning(a):
    """How much the cut must be raised at each halving of the picture for as much of it to stay leaf (see `cover` in plants/material.ts)."""
    want = (a > CUT).mean(); best = []; m = a
    for n in range(1, 7):
        m = m[:m.shape[0] // 2 * 2, :m.shape[1] // 2 * 2]; m = (m[::2, ::2] + m[1::2, ::2] + m[::2, 1::2] + m[1::2, 1::2]) / 4; t = np.quantile(m, 1 - want); best.append((CUT / max(t, .02) - 1) / n)
    return float(np.clip(np.mean(best[:5]), -.08, .6))

def draw(job): return make(job[0])[job[1]][1]()

def main():
    folder, game, only = sys.argv[1], sys.argv[2], sys.argv[3:]; all_ = make(folder); names = list(all_); jobs = [(folder, n) for n in only or names]
    with Pool(min(3, len(jobs))) as pool: drawn = dict(zip(only or names, pool.map(draw, jobs, 1)))
    if only:
        for n in only:
            rgb, a = drawn[n]; back = lin(np.array([150, 162, 176]) / 255); im = rgb * a[..., None] + back * (1 - a[..., None]); Image.fromarray((np.clip(srgb(im), 0, 1) * 255 + .5).astype(np.uint8)).save(os.path.join(game, f'branches_{n}.png')); print(n, f'{(a > CUT).mean():.2f} leaf', f'{thinning(a):.2f}')
        return
    down = math.ceil(len(names) / ACROSS); color = np.zeros((down * H, ACROSS * W, 3), np.float32); cut = np.zeros((down * H, ACROSS * W), np.float32); rows = []
    for i, n in enumerate(names):
        rgb, a = drawn[n]; y, x = i // ACROSS * H, i % ACROSS * W; color[y:y + H, x:x + W] = srgb(np.clip(rgb, 0, 1)); cut[y:y + H, x:x + W] = a; e = edges(a)
        rows.append(f"  {n}: {{ height: {all_[n][0]}, thin: {thinning(a):.3f}, left: [{', '.join(f'{l:.3f}' for l, _ in e)}], right: [{', '.join(f'{q:.3f}' for _, q in e)}] }},"); print(rows[-1])
    out = os.path.join(game, 'public', 'assets', 'textures', 'leaves'); os.makedirs(out, exist_ok=True)
    Image.fromarray((color * 255 + .5).astype(np.uint8)).save(os.path.join(out, 'branches.webp'), quality=84, method=6); Image.fromarray((cut * 255 + .5).astype(np.uint8)).save(os.path.join(out, 'branches_cut.webp'), quality=80, method=6)
    with open(os.path.join(game, 'src', 'land', 'plants', 'pictures.ts'), 'w', newline='\n', encoding='utf8') as f:
        f.write("/**\n * The pictures the plants are dressed in, in the order they lie on the sheet (`public/assets/textures/leaves/branches.webp`), written by\n * tools/trees/leaves.py: do not change by hand. Each grows from the middle of its bottom edge. `height`: how high it is in life (m). `left` and `right`:\n"
                " * how far from its middle there is leaf, as a share of its width, at nine heights from the foot up. `thin`: how much its cut is raised with every halving\n * of its size, so that far away as much of it is leaf as near by.\n */\nexport type Picture = { height: number; thin: number; left: readonly number[]; right: readonly number[] };\n"
                f"/** One picture's size on the sheet (pixels), and how many lie side by side. */\nexport const PICTURE = {{ width: {W}, height: {H}, across: {ACROSS} }} as const;\nexport const PICTURES = {{\n" + '\n'.join(rows) + "\n} as const satisfies Record<string, Picture>;\n"
                "export type PictureName = keyof typeof PICTURES;\nexport const PICTURE_NAMES = Object.keys(PICTURES) as PictureName[];\n")

if __name__ == '__main__': main()
