"""Tires and wheels."""
import numpy as np
from PIL import Image
from scipy import ndimage as ndi
from .kit import *
from .kit import BIG, Scan, Shape, Strip, Tile, about, fill, lin, mix, step

# ---------- the tire: 205/75 R15, 69 cm over all, 18 years outdoors ----------
# its section, from the middle of the tread out and round to the bead: (how far from the axle, how far from its middle)
CROWN, TREAD, ROUND, BUTT, BELLY, LINE, SEAT, TOE = (.3438, .034), (.3402, .0700), (.3325, .0838), (.3170, .0935), (.2620, .1015), (.2130, .0868), (.1915, .0700), (.1905, .0560)
LINER = [(.2050, .0610), (.2620, .0890), (.3160, .0720), (.3330, .0)]
ROUNDS = {'tread': 4, 'side': 3, 'liner': 4, 'water': 2}  # how often each strip goes round
ROWS = {'tread': (3, 200), 'side': (209, 162), 'liner': (377, 60), 'water': (443, 66)}  # where it is on the tile of 512, and how high
arc = lambda pts: np.concatenate([[0], np.cumsum(np.hypot(*np.diff(np.array(pts), axis=0).T))])
HALF = arc([(.3445, 0), CROWN, TREAD, ROUND, BUTT]); ACROSS = 2 * HALF[-1]; DOWN = arc([BUTT, BELLY, LINE, SEAT, TOE])


def tread(st, dirt):
    """Five ribs with blocks and thin cuts, worn to half, dust and grit in the grooves."""
    rng = np.random.default_rng(7); L = st.long; s, t = st.s % L, st.t - ACROSS / 2; a = np.abs(t); side = np.sign(t); wob = st.noise(.004, .02, 1) * .00035; a = a + wob; s = s + st.noise(.004, .02, 2) * .00035
    p = rng.permutation([.0292] * 6 + [.0318] * 6 + [.0345] * 5); p = np.concatenate([[0], np.cumsum(p)]); p = p / p[-1] * L
    def cut(d, wide, deep, wall=.0011): return deep * step(wide / 2 + wall, wide / 2 - wall * .2, d)
    def marks(shift, f, wide, deep, m=p):  # lines across a rib: `f` says how far along they are at each place
        q = (s - f - shift) % L; i = np.clip(np.searchsorted(m, q), 1, len(m) - 1); return cut(np.minimum(np.abs(q - m[i - 1]), np.abs(m[i] - q)), wide, deep)
    half = (p[1:] + p[:-1]) / 2; mids = np.concatenate([[half[-1] - L], half, [half[0] + L]]); third = np.sort(np.concatenate([p[:-1] + np.diff(p) * .33, p[:-1] + np.diff(p) * .67])); third = np.concatenate([[third[-1] - L], third, [third[0] + L]])
    zig = .0012 * np.sin(s / L * 2 * np.pi * 17); g = np.maximum(cut(np.abs(a - .0185 - zig * side), .0066, .0048), cut(np.abs(a - .0470), .0072, .0050)); on = lambda x0, x1: ((a > x0) & (a < x1))
    mid = np.maximum(marks(0, t * .55, .0030, .0036) * step(.004, .0085, a), marks(0, t * .55, .0008, .0030, mids)) * on(0, .0152)
    inner = np.maximum(marks(.008 * side, (a - .0185) * .62 * side, .0036, .0042), marks(.008 * side, (a - .0185) * .62 * side + .0011 * np.sin(a * 900), .0008, .0032, mids)) * on(.0215, .0435)
    wide = .0042 + .0026 * step(.055, .085, a); q = (s - .012 * side - (a - .05) * .22 * side) % L; i = np.clip(np.searchsorted(p, q), 1, len(p) - 1); out = .0046 * step(wide / 2 + .0011, wide / 2 - .0002, np.minimum(np.abs(q - p[i - 1]), np.abs(p[i] - q))) * step(.1010, .0880, a)
    outer = np.maximum(out, marks(.012 * side, (a - .05) * .22 * side + .0012 * np.sin(a * 800), .0008, .0026, third) * step(.079, .074, a)) * (a > .0506)
    g = np.maximum.reduce([g, mid, inner, outer]); g = np.maximum(g, cut(np.abs(a - .0925), .0016, .0009, .0006)); n1, n2, n3 = st.noise(.01, .08, 3), st.noise(.002, .012, 4), st.noise(.0006, .003, 5)
    top = 1 - step(.0004, .0022, g); worn = st.soft(top, .0016); torn = step(1.15, 1.7, n2 + .9 * (1 - worn)) * step(.2, .7, worn) * top  # corners rubbed off, bits torn out
    fill = step(-.6, 1.6, n1) * .0022 * step(.0025, .0045, g)  # dirt lies in the grooves
    st.h = -g + fill - (1 - worn) * .0009 - torn * .0011 + n3 * .00005 * top + n2 * .00006; cr = st.lines(st.noise(.0025, .02, 6, 3.5), .00045) * step(.3, 1.3, st.noise(.02, .12, 7)) * top; st.h -= cr * .0006
    for _ in range(9):  # little stones stuck in it
        x, y, r = rng.random() * L, rng.choice([-1, 1]) * rng.choice([.0185, .047]) + ACROSS / 2, .0016 + rng.random() * .0012; d = np.hypot((s - x + L / 2) % L - L / 2, st.t - y); st.h = np.maximum(st.h, np.where(d < r, -.0042 + np.sqrt(np.maximum(r * r - d * d, 0)) * 1.3, -1))
    low, deep = np.clip(st.soft(st.h, .004) - st.h, 0, .004) / .004, step(.0008, .0036, g); film = step(-.25, .35, n1 * .5 + (dirt - .5) * 3 + n3 * .12)  # dust lies in patches with broken edges
    c = lin([.285, .28, .275])[None, None] * (1 + .04 * n1 + .07 * n3 + .26 * (dirt - .5))[..., None]; c = mix(c, lin([.385, .375, .355]), .42 * film); c = mix(c, lin([.42, .415, .405]), .42 * worn * top * step(-.4, 1.2, n2 + .4 * n1))
    c = mix(c, lin([.17, .165, .155]), .8 * deep); c = mix(c, lin([.39, .365, .32]), .55 * deep * step(-.1, 1.5, n1 + .5 * n2)); c = mix(c, lin([.235, .265, .13]), .6 * step(.8, 1.9, st.noise(.012, .05, 9) + .5 * n2) * step(.0008, .003, g + .0014 * step(.07, .09, a)))  # green where it stays damp
    c *= (1 - .62 * step(.08, .8, low) - .5 * cr - .25 * torn)[..., None]; st.c = c; st.r = np.clip(.9 - .16 * worn * top * (1 - film * .7) + .08 * step(.001, .004, g), .5, 1)


def sidewall(st, dirt, fonts):
    """Ribs, raised letters that name nobody, the line of the rim, and the fine cracks old rubber gets."""
    L, t = st.long, st.t; n1, n2, n3 = st.noise(.012, .08, 1), st.noise(.002, .012, 2), st.noise(.0006, .003, 3); ring = lambda y, w, h: h * step(w / 2 + .0006, w / 2, np.abs(t - y)); h = np.zeros_like(t)
    teeth = lambda y0, y1, d, every: d * step(y0, y0 + .0008, t) * step(y1, y1 - .0008, t) * (.5 + .5 * np.cos(st.s / L * 2 * np.pi * round(L / every)))
    h += teeth(.0075, .0165, .0007, .0040) + ring(.0060, .0014, .0009) + ring(.0180, .0014, .0009) + ring(.0815, .0012, .0008) + teeth(.0835, .0890, .0004, .0033) + ring(.0905, .0012, .0008) + ring(.1080, .0022, .0014) + ring(.1130, .0014, .0010) + ring(.1172, .0012, .0008)
    bold, plain = f'{fonts}/Anton-Regular.ttf', f'{fonts}/BebasNeue-Regular.ttf'
    big = st.text('ALL SEASON', bold, .022, .0265, .0215, 1.28, .05); w = st.text('RADIAL', bold, st.end + .020, .0330, .0125, 1.35, .10); big2 = st.text('P205/75R15', plain, st.end + .030, .0300, .0165, 1.3, .06); w3 = st.text('97S  M+S', plain, st.end + .014, .0345, .0110, 1.3, .08)
    small = np.maximum.reduce([st.text('TUBELESS', plain, .030, .0560, .0072, 1.35, .12), st.text('DOT  4B9K  UX7  2417', plain, .118, .0560, .0072, 1.3, .08), st.text('TREADWEAR 440  TRACTION A  TEMPERATURE B', plain, .262, .0562, .0058, 1.3, .08), st.text('MAX LOAD 730 KG (1609 LBS) AT 300 KPA (44 PSI) COLD', plain, .050, .0686, .0056, 1.3, .08), st.text('TREAD: 2 STEEL 2 POLYESTER  SIDEWALL: 2 POLYESTER', plain, .315, .0688, .0052, 1.3, .08)])
    word = np.maximum(np.maximum(np.maximum(big, w), np.maximum(big2, w3)), small); edge = st.soft(word, .0004); h += .0011 * edge * np.where(small > 0, .6, 1) + .00035 * step(.35, 1.0, st.soft(big + big2 > .2, .003))
    for x in (.0, L * .52): h += .0005 * step(.0008, .0003, np.abs((st.s - x + L / 2) % L - L / 2))  # where the halves of the mould met
    bend = step(.030, .055, t) * step(.100, .075, t); c1, c2 = st.noise(.0016, .010, 4, 5.0), st.noise(.0022, .016, 5, .45)
    cr = np.maximum(st.lines(c1, .00042) * step(-.1, 1.2, st.noise(.02, .12, 6, 2.0) + .9 * bend - .3), st.lines(c2, .00040) * step(.5, 1.5, st.noise(.015, .09, 7)) * .8); wide = st.lines(st.noise(.006, .03, 8, 4.0), .0011) * step(1.0, 1.9, st.noise(.03, .12, 9, 1.5) + .4 * bend); cr = np.maximum(cr, wide)
    st.h = h - cr * .0007 + n2 * .00008 + n3 * .00003; high = step(.0002, .0009, h); low = np.clip(st.soft(st.h, .003) - st.h, 0, .0012) / .0012
    film = step(-.3, .9, n1 * .22 + (dirt - .5) * 2.2 + n3 * .12 + .9 * step(.040, .0, t) + .55 * step(.085, .125, t) - .25); c = lin([.305, .30, .29])[None, None] * (1 + .03 * n1 + .06 * n3 + .24 * (dirt - .5))[..., None]; c = mix(c, lin([.405, .395, .37]), .40 * film)
    spots = step(1.5, 2.1, st.noise(.0008, .004, 11) + .3 * n1); c = mix(c, lin([.47, .455, .42]), .45 * spots); c = mix(c, lin([.47, .465, .45]), .72 * high * step(-1.8, .6, n2 * .6 + n1 * .3)); c = mix(c, lin([.44, .405, .35]), .42 * step(.1, .8, low) * step(-.4, 1.4, n1))
    rub = step(1.3, 1.95, st.noise(.0010, .05, 10, 8.0) + .25 * n1); c = mix(c, lin([.50, .49, .47]), .4 * rub); c = mix(c, lin([.29, .22, .16]), .6 * step(.110, .135, t) * step(-.5, .5, n1 * .5 + (dirt - .5) * 2.5))  # rust off the rim
    shade = np.clip(st.soft(h, .0016) - h, 0, .0006) / .0006; c *= (1 - .55 * step(.1, .8, shade) - .22 * step(.15, .9, low) - .72 * cr)[..., None]; st.c = c; st.r = np.clip(.84 + .08 * film - .12 * rub - .08 * high * (1 - film), .55, 1)


def liner(st, dirt):
    n1, n2 = st.noise(.012, .09, 1), st.noise(.002, .012, 2); st.h = .0004 * (.5 + .5 * np.cos((st.s * 1.0 + st.t * .8) / st.long * 2 * np.pi * 24)) + n2 * .00015
    c = lin([.24, .235, .23])[None, None] * (1 + .15 * n1 + .25 * (dirt - .5))[..., None]; c = mix(c, lin([.36, .33, .28]), .5 * step(-.2, 1.4, n1 + .4 * n2)); st.c = c * (.62 + .38 * step(.0, .10, st.t))[..., None]; st.r = np.clip(.9 + .04 * n1, 0, 1)


def leaves(st, c, r, n, seed, sizes=(.028, .055), sharp=False):
    """Fallen leaves and needles on top of what is there."""
    rng = np.random.default_rng(seed); L = st.long
    for k in range(n):
        x, y, a, l = rng.random() * L, rng.random() * st.high, rng.random() * 6.283, sizes[0] + rng.random() * (sizes[1] - sizes[0]); needle = rng.random() < .55; w = .0011 if needle else l * (.36 + .2 * rng.random()); l = l * .7 if needle else l
        dx = (st.s - x + L / 2) % L - L / 2; dy = st.t - y; u, v = dx * np.cos(a) + dy * np.sin(a), -dx * np.sin(a) + dy * np.cos(a); on = np.abs(u) < l / 2
        if needle: m = (on & (np.abs(v) < w / 2)).astype(float); tone = lin([[.38, .27, .16], [.33, .24, .15], [.28, .19, .12]][rng.integers(3)])
        else:
            q = np.clip(u / l + .5, 0, 1); half = w / 2 * np.sin(np.pi * q ** .8) ** .8 * (1 + .10 * np.sin(q * 60)); m = (on & (np.abs(v) < half)).astype(float); tone = lin([[.40, .31, .20], [.35, .25, .15], [.30, .22, .15], [.43, .37, .24], [.26, .20, .15]][rng.integers(5)])
            rib = np.maximum(np.exp(-(v / .0006) ** 2), .5 * np.exp(-(((np.abs(v) - u * .9) % .006 - .003) / .0006) ** 2)); tone = tone * (1 + .25 * st.noise(.002, .01, 50 + k % 5))[..., None] * (1 - .3 * rib)[..., None]
        shade = np.roll(np.roll(m, int(.0012 * st.pu), 1), int(.0016 * st.pv), 0) * (1 - m); c = c * (1 - .45 * shade)[..., None]; c = np.where(m[..., None] > .5, tone, c); r = np.where(m > .5, .85, r)
    return c, r


def water(st):
    """Black rain water with leaves on it (the left part goes round), and leaf litter (the right part) for the bottom of a hole."""
    n1, n2, n3 = st.noise(.01, .06, 1), st.noise(.002, .012, 2), st.noise(.0008, .004, 3); st.h = n1 * .00002; c = np.broadcast_to(lin([.10, .095, .075]), (st.H, st.W, 3)) * (1 + .15 * n1)[..., None]; r = np.full((st.H, st.W), .05)
    scum = step(.9, 1.6, n1 + .5 * n2); c = mix(c, lin([.24, .27, .12]), .8 * scum); r = np.maximum(r, scum * .7); edge = step(.012, .002, st.t) + step(st.high - .012, st.high - .002, st.t); c = mix(c, lin([.25, .22, .16]), np.clip(edge, 0, 1) * .8); r = np.maximum(r, np.clip(edge, 0, 1) * .8); st.c, st.r = leaves(st, c, r, 26, 5)


def litter(st):
    n1, n2, n3 = st.noise(.01, .06, 1), st.noise(.002, .012, 2), st.noise(.0008, .004, 3); c = lin([.20, .16, .11])[None, None] * (1 + .3 * n1 + .25 * n3)[..., None]; c = mix(c, lin([.24, .28, .11]), .8 * step(.4, 1.3, n1)); st.c, st.r = leaves(st, c, np.full((st.H, st.W), .92), 70, 9); st.h = ndi.gaussian_filter(st.c.sum(2), BIG) * .004


def rubber(models, fonts, path):
    """The one tile every tire uses."""
    tile = Tile(512); im = np.asarray(Image.open(f'{models}/old_tyre/textures/old_tyre_diff_2k.jpg').convert('L'), np.float64)[950:1240, 20:1410]; im = np.delete(im, np.s_[130:215], 0); im = im / (ndi.gaussian_filter(im, 45) + 4); im = np.clip((im - np.percentile(im, 2)) / (np.percentile(im, 98) - np.percentile(im, 2)), 0, 1)
    def dirt(st, seed):  # real dirt and scratches, from the scan of an old tire
        a = np.roll(im, seed * 211, 1); a = np.concatenate([a, a[:, ::-1]], 1); a = np.concatenate([a, a[::-1]], 0); y, x = (st.t * 900 + seed * 37) % a.shape[0], (st.s / st.long) * round(st.long * 900 / a.shape[1] + .5) * a.shape[1] % a.shape[1]; return ndi.map_coordinates(a, [y, x], order=1, mode='wrap')
    for name, long, high, draw in (('tread', 2 * np.pi * .3445, ACROSS, lambda st: tread(st, dirt(st, 1))), ('side', 2 * np.pi * .262, DOWN[-1], lambda st: sidewall(st, dirt(st, 2), fonts)), ('liner', 2 * np.pi * .27, arc([TOE] + LINER)[-1], lambda st: liner(st, dirt(st, 3)))):
        y, tall = ROWS[name]; st = Strip(512, tall, long / ROUNDS[name], high, 3 + len(name)); draw(st); tile.put(st, 0, y, 1.25)
        for q, e in ((y - 1, 0), (y - 2, 0), (y + tall, -1), (y + tall + 1, -1)): # its edges go on a little, so nothing else shines in
            for a in (tile.c, tile.r, tile.nx, tile.ny): a[q * BIG:(q + 1) * BIG] = a[(y if e == 0 else y + tall - 1) * BIG:((y if e == 0 else y + tall - 1) + 1) * BIG]
    y, tall = ROWS['water']; st = Strip(312, tall, 2 * np.pi * .25 / ROUNDS['water'], .135, 21); water(st); tile.put(st, 0, y); st = Strip(196, tall, .40, .40, 22, 0, False); litter(st); tile.put(st, 316, y); tile.save(path)


def spin(sh, pts, ways, rows, n, strip, name, mirror=False, squash=0.0, wide=512, only=1.0):
    """Goes round the axle (y) along `pts`, each (from the axle, up), looking `ways`. `rows`: where each stands on the tile (from its top, 0 to 1). The strip begins anew on every round."""
    pts, ways, rounds = np.array(pts, float), np.array(ways, float), ROUNDS[strip]; per = n // rounds
    for k in range(rounds):
        if k / rounds >= only: break
        w = (k + np.linspace(0, 1, per + 1)) / rounds * 2 * np.pi; c, s = np.cos(w), np.sin(w); u = (2 + (wide - 4) * np.linspace(0, 1, per + 1)) / 512; R = 1 + squash * np.cos(2 * w); up = np.ones(per + 1)
        p = np.stack([pts[:, :1] * c * R, pts[:, 1:] * up, -pts[:, :1] * s * R], 2); m = np.stack([ways[:, :1] * c, ways[:, 1:] * up, -ways[:, :1] * s], 2)
        sh.grid(p, m, np.stack([np.broadcast_to(u[::-1] if mirror else u, p.shape[:2]), np.broadcast_to(1 - np.asarray(rows)[:, None], p.shape[:2])], 2), name)
    return sh


# all the way round its section: up the outside, in over the top, and back down the inside
low = lambda pts: [(r, -y) for r, y in pts][::-1]
WALL = [BUTT, BELLY, LINE, SEAT, TOE]; SECTION = low(WALL) + low([CROWN, TREAD, ROUND])[0:3] + [CROWN, TREAD, ROUND] + WALL + LINER + low(LINER[:-1])
def ways_of(pts):
    q = np.array(pts, float); e = np.roll(q, -1, 0) - q; n = np.stack([e[:, 1], -e[:, 0]], 1); n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-9; w = n + np.roll(n, 1, 0); return w / np.linalg.norm(w, axis=1, keepdims=True)
WAYS = ways_of(SECTION)


def tire(n=48, inner=24, under='all', over=True, beads=True, crown=True, squash=.004, wet=False):
    """Lying with its axle up, its middle at 0. `under`: 'all', 'edge' (it lies on the ground) or none of its lower side. `inner`: how round the inside is (0: none). `beads`: with what the rim sits on. `wet`: water stands in it, and what is below is left out."""
    sh = Shape(); at = lambda k: (SECTION[k], WAYS[k]); row = lambda strip, m, high: (ROWS[strip][0] + ROWS[strip][1] * m / high) / 512
    def part(ks, rows, strip, m=n, mirror=False): spin(sh, [at(k)[0] for k in ks], [at(k)[1] for k in ks], rows, m, strip, 'rubber', mirror, squash)
    band, far = [4, 5, 6, 7, 8, 9, 10, 11], [-HALF[4], -HALF[3], -HALF[2], -HALF[1], HALF[1], HALF[2], HALF[3], HALF[4]]  # from the lower edge to the upper one
    if not crown: band, far = band[:3] + band[5:], far[:3] + far[5:]
    part(band, [row('tread', ACROSS / 2 - m, ACROSS) for m in far], 'tread')
    if over: part([11, 12, 13] + ([14, 15] if beads else []), [row('side', m, DOWN[-1]) for m in DOWN[:5 if beads else 3]], 'side', mirror=True)
    if under == 'all': part([0, 1, 2, 3, 4], [row('side', m, DOWN[-1]) for m in DOWN[::-1]], 'side')
    if under == 'edge':
        part([3, 4], [row('side', m, DOWN[-1]) for m in DOWN[1::-1]], 'side')
        if beads: part([0, 1], [row('side', m, DOWN[-1]) for m in DOWN[:2:-1]], 'side', 24)
    if inner: m = arc([TOE] + LINER + low(LINER[:-1]) + [(TOE[0], -TOE[1])]); ks = [*range(15, 23), 0][:7 if wet else 9]; part(ks, [row('liner', min(v, m[-1] - v), m[4]) for v in m][:len(ks)], 'liner', inner)
    return sh


def pool(sh, y, r0, r1, n=24):
    """Rain water that stands in the lower side of a tire."""
    a, b = (ROWS['water'][0] + 1) / 512, (ROWS['water'][0] + ROWS['water'][1] - 1) / 512; return spin(sh, [(r1, y), (r0, y)], [(0, 1), (0, 1)], [a, b], n, 'water', 'rubber', wide=312)


def bed(sh, y, r, n=12, hump=.02):
    """Leaf litter at the bottom of the hole."""
    a = np.arange(n + 1) / n * 2 * np.pi; x, z = np.cos(a) * r, -np.sin(a) * r; u = lambda x, z: np.stack([(414 + x / r * 95) / 512, 1 - (476 + z / r * 30) / 512], -1)
    for i in range(n): p = np.array([[0, y + hump, 0], [x[i], y, z[i]], [x[i + 1], y, z[i + 1]]]); sh.add(p, [[0, 1, 0], [x[i] * .8, 1, z[i] * .8], [x[i + 1] * .8, 1, z[i + 1] * .8]], u(p[:, 0], p[:, 2]), 'rubber')
    return sh


def sole(sh, y, r=.262, n=24):
    """What it stands on, looking down. Shadows are drawn from the back of things: without this the sun shines through."""
    a = np.arange(n + 1) / n * 2 * np.pi; x, z = np.cos(a) * r, -np.sin(a) * r
    for i in range(n): sh.add([[0, y, 0], [x[i + 1], y, z[i + 1]], [x[i], y, z[i]]], [[0, -1, 0]] * 3, [[.3, 1 - (ROWS['liner'][0] + 20) / 512]] * 3, 'rubber')
    return sh


UP = about('x', np.pi / 2)  # from lying to standing with its upper side to the front
FLAT = .1015  # half as thick as a tire lies

def tires():
    """Four of them, put down in a hurry, with water in the top one and leaves in the hole."""
    sh = Shape(); y = 0
    for k, (x, z, tip, way, turn) in enumerate([(0, 0, 0, 0, .3), (.014, -.010, .008, 1.1, 2.0), (-.010, .004, .016, 3.9, 4.4), (.008, .017, .028, 5.6, 1.2)]):
        t = tire(48, 24, 'edge', wet=True) if k == 3 else tire(36, 18 if k == 2 else 0, 'edge' if k == 0 else None, crown=False, squash=.004 + .004 * (k % 2))
        if k == 3: pool(t, -.0600, .1915, .314)
        axis = about('y', way) @ about('x', tip) @ about('y', -way) @ about('y', turn); sh.join(t, axis, (x, y + FLAT, z)); y += 2 * FLAT - .0035 + np.sin(tip) * .1
    return sole(bed(sh, .385, .215, 16, .03), .001)


def one(): t = pool(tire(48, 24, 'edge', wet=True), -.0600, .1915, .314); bed(t, -.0685, .193, 16, .014); sole(t, -FLAT + .001); return Shape().join(t, about('y', .8), (0, FLAT, 0))
def standing(): return Shape().join(tire(48, 24, 'all'), UP, (0, .3445, 0))

# ---------- the rim: its rust from a scan, its shape made round again ----------
RIM = 1.035  # the scan is a little small for this tire
FACE = [(.2025, .0745), (.1880, .0535), (.1735, .0305), (.1712, .0150), (.1100, .0285), (.0930, .0225), (.0760, .0040), (.0300, .0)]
BACK = [(.2025, .0745), (.1880, .0535), (.1735, .0305), (.1700, -.0120), (.1100, -.0261), (.0930, -.0185), (.0760, .0010), (.0300, .0020)]
BARREL = [(.2025, -.0745), (.1945, -.0600), (.1895, -.0420), (.1785, -.0300), (.1765, .0240), (.1880, .0330), (.1945, .0600), (.2025, .0745)]
SHOTS = {'face': (2, 2, 338), 'back': (344, 2, 166)}; AROUND = (346, 164)  # where the pictures are on the tile: left, top, how big; and the strip round it: top, how high
def ways_open(pts, up): q = np.array(pts, float); d = np.gradient(q, axis=0); n = np.stack([d[:, 1], -d[:, 0]], 1) * up; return n / (np.linalg.norm(n, axis=1, keepdims=True) + 1e-9)


def rust(models, path):
    sc = Scan(models, 'rusted_wheel_rim_01', true=True); tile = Tile(512); R = .2040
    for name, side, sec in (('face', 1, FACE), ('back', -1, BACK)):
        x, y, px = SHOTS[name]; N = px * BIG; col, way, rough, metal, near, hit, ao = sc.shot(lambda p: np.stack([(side * p[:, 0] / R * .5 + .5) * N, (.5 - p[:, 1] / R * .5) * N, side * p[:, 2]], 1), N, N); way = way * np.array([side, 1, side])
        yy, xx = np.mgrid[:N, :N]; dx, dy = (xx + .5) / N * 2 - 1, 1 - (yy + .5) / N * 2; r = np.hypot(dx, dy) * R; w = ways_open(sec, 1)[::-1]; rs = np.array(sec)[::-1, 0]; nr, nz = np.interp(r, rs, w[:, 0]), np.interp(r, rs, w[:, 1]); b = np.stack([nr * dx * R / (r + 1e-9), nr * dy * R / (r + 1e-9), nz], 2); b /= np.linalg.norm(b, axis=2, keepdims=True)
        T = np.array([1, 0, 0]) - b * b[..., :1]; T /= np.linalg.norm(T, axis=2, keepdims=True) + 1e-9; B = np.array([0, 1, 0]) - b * b[..., 1:2]; B /= np.linalg.norm(B, axis=2, keepdims=True) + 1e-9; n = np.stack([(way * T).sum(2), (way * B).sum(2), np.maximum((way * b).sum(2), .25)], 2); hole = ~hit & (r < .19)
        c = fill(col, hit) * (.5 + .5 * ao)[..., None] * 1.25; edge = ndi.gaussian_filter(hole.astype(float), .0022 / R * .5 * N); c = np.where(hole[..., None], lin([.055, .05, .045]), c * (1 - .5 * edge)[..., None]); n = np.where(hole[..., None], [0, 0, 1], n); n = np.where((~hit & ~hole)[..., None], [0, 0, 1], n)
        sl = np.s_[y * BIG:y * BIG + N, x * BIG:x * BIG + N]; tile.c[sl] = c; tile.nx[sl], tile.ny[sl] = n[..., 0] / n[..., 2], n[..., 1] / n[..., 2]; tile.r[sl] = np.where(hole, .95, fill(rough, hit))
    top, tall = AROUND; W, H = 508 * BIG, tall * BIG; q = lambda p: np.stack([(np.arctan2(-p[:, 2 - 1], p[:, 0]) / (2 * np.pi) % 1) * W, (.0755 - p[:, 2]) / .151 * H, np.hypot(p[:, 0], p[:, 1])], 1); col, way, rough, metal, near, hit, ao = sc.shot(q, W, H, lambda t, m: np.hypot(t[..., 0], t[..., 1]).min(1) > .168)
    c = fill(col, hit) * 1.2; sl = np.s_[top * BIG:top * BIG + H, 2 * BIG:2 * BIG + W]; tile.c[sl] = c; tile.r[sl] = fill(rough, hit); h = ndi.gaussian_filter(c.sum(2), 3); gy, gx = np.gradient(h); tile.nx[sl], tile.ny[sl] = np.clip(-gx * 6, -.6, .6), np.clip(gy * 6, -.6, .6)
    for e in (0, 1): tile.c[:, e * BIG:(e + 1) * BIG][top * BIG:top * BIG + H] = tile.c[top * BIG:top * BIG + H, 2 * BIG:3 * BIG]; tile.c[top * BIG:top * BIG + H, (510 + e) * BIG:(511 + e) * BIG] = tile.c[top * BIG:top * BIG + H, 509 * BIG:510 * BIG]
    tile.save(path)


def disc(sh, sec, shot, side, n=40, bend=None, hub=True):
    """The face of a rim, or its back: round, with the scan's picture on it. Its axle is z."""
    x0, y0, px = SHOTS[shot]; q = np.array(sec, float); w = ways_open(sec, 1); a = np.arange(n + 1) / n * 2 * np.pi; c, s = np.cos(a), np.sin(a); uv = lambda p: np.stack([(x0 + (p[..., 0] / .2040 * .5 + .5) * px) / 512, 1 - (y0 + (.5 - p[..., 1] / .2040 * .5) * px) / 512], -1)
    p = np.stack([q[:, :1] * c, q[:, :1] * s, np.repeat(q[:, 1:], n + 1, 1)], 2); m = np.stack([w[:, :1] * c, w[:, :1] * s, np.repeat(w[:, 1:], n + 1, 1)], 2); u = uv(p); put = lambda v, bent: (bent(v) if bent and bend else v) * np.array([side, 1, side])
    sh.grid(put(p, bend) * RIM, put(m, None), u, 'rust', flip=False)
    if hub: mid = np.array([0, 0, q[-1, 1] - .006]); [sh.add(put(np.array([p[-1, i], p[-1, i + 1], mid]), None) * RIM, np.tile([0, 0, side], (3, 1)), np.stack([u[-1, i], u[-1, i + 1], uv(mid)]), 'rust') for i in range(0, n)]


def wheel():
    """A tire on a rusty steel rim."""
    sh = Shape().join(tire(48, 0, 'all'), UP); disc(sh, FACE, 'face', 1); disc(sh, [BACK[0], BACK[2], BACK[3], BACK[7]], 'back', -1, 24); return Shape().join(sh, np.eye(3), (0, .3445, 0))


def rim():
    """A bare one, bent where it hit something."""
    def bend(p):
        a = np.arctan2(p[..., 1], p[..., 0]); r = np.hypot(p[..., 0], p[..., 1]); lip = step(.172, .2025, r); out = p.copy()
        for at, wide, much in ((.9, .42, .020), (3.6, .30, .011)): k = np.exp(-((np.angle(np.exp(1j * (a - at)))) / wide) ** 2) * lip; out[..., 0] -= np.cos(a) * k * much; out[..., 1] -= np.sin(a) * k * much; out[..., 2] += np.where(p[..., 2] > 0, .5, 0) * k * much
        return out
    sh = Shape(); disc(sh, FACE, 'face', 1, 40, bend); disc(sh, BACK[:1] + BACK[2:5] + BACK[6:], 'back', -1, 40, lambda p: bend(p * np.array([-1, 1, -1])) * np.array([-1, 1, -1])); top, tall = AROUND; q = np.array(BARREL); w = ways_open(BARREL, 1); a = np.arange(41) / 40 * 2 * np.pi; c, s = np.cos(a), np.sin(a)
    p = np.stack([q[:, :1] * c, -q[:, :1] * s, np.repeat(q[:, 1:], 41, 1)], 2); m = np.stack([w[:, :1] * c, -w[:, :1] * s, np.repeat(w[:, 1:], 41, 1)], 2); uv = np.stack([np.broadcast_to((2 + 508 * a / 2 / np.pi) / 512, p.shape[:2]), 1 - (top + (.0755 - p[..., 2]) / .151 * tall) / 512], 2); sh.grid(bend(p) * RIM, m, uv, 'rust', flip=True); return Shape().join(sh, np.eye(3), (0, .2025 * RIM - .004, 0))


PICTURES = {'rubber': lambda models, fonts, path: rubber(models, fonts, path), 'rust': lambda models, fonts, path: rust(models, path)}
THINGS = {'tires': tires, 'tire': one, 'tire_up': standing, 'wheel': wheel, 'rim': rim}
