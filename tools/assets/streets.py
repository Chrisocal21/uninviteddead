"""Makes the pictures of the streets: game/public/assets/textures/street/<name>.jpg (red: how light, against the average; green and blue: the relief) and <name>_m.jpg (gray: what the shader needs to know, see each).
The photos are CC0, from Poly Haven and ambientCG, fetched once into a folder outside the game.
Run: python streets.py <folder for the originals> <out folder> [names...]
  grain    old asphalt, close up, 2 m across. Gray: how high each stone stands.
  crackle  alligator cracks, 2.4 m. Gray: how high each piece lies (every piece its own height, the cracks lowest), so a road's edge breaks off along its cracks.
  pebbles  stones in brown earth, 2 m, and crushed: loose gravel, 1.6 m. Gray: how high.
  slab     a sidewalk's concrete, 2.4 m. Gray: stains.
  wear     25.6 m of a street, 12.8 m wide, drawn here: patches, tarred and open cracks, potholes in the wheel tracks. The road runs left to right. Gray: what lies loose in it."""
import io, json, os, sys, urllib.request, zipfile
import numpy as np
from PIL import Image, ImageFile
from scipy import ndimage as nd

UA = {'User-Agent': 'Mozilla/5.0 (compatible; asset-fetch/1.0)'}
SIZE = 1024
ImageFile.MAXBLOCK = 1 << 24
#   even: how much of the big blotches is taken out.  hard: contrast.  bump: strength of the relief.
SETS = {
    'grain': dict(src='Asphalt031', even=.75, hard=1.0, bump=1.0),
    'crackle': dict(src='Asphalt021', even=.5, hard=1.15, bump=1.0),
    'pebbles': dict(src='gravel', even=.6, hard=1.0, bump=1.0),
    'crushed': dict(src='gravel_floor_02', even=.6, hard=1.1, bump=1.0),
}


def get(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=180) as r: return r.read()


def fetch(src, keep, res='1k'):
    """The original pictures of one set, in <keep>/<src>_<res>."""
    home = f'{keep}/{src}_{res}'; note = f'{home}/set.json'
    if os.path.exists(note): return home
    os.makedirs(home, exist_ok=True)
    if src[0].isupper():
        z = zipfile.ZipFile(io.BytesIO(get(f'https://ambientcg.com/get?file={src}_{res.upper()}-JPG.zip')))
        for n in z.namelist():
            for part, name in (('Color', 'color'), ('NormalGL', 'normal'), ('Roughness', 'rough'), ('AmbientOcclusion', 'ao'), ('Displacement', 'height')):
                if os.path.basename(n).endswith(f'_{part}.jpg'): open(f'{home}/{name}.jpg', 'wb').write(z.read(n))
        url = f'https://ambientcg.com/view?id={src}'
    else:
        files = json.loads(get(f'https://api.polyhaven.com/files/{src}')); url = f'https://polyhaven.com/a/{src}'
        for part, name in (('Diffuse', 'color'), ('nor_gl', 'normal'), ('Rough', 'rough'), ('AO', 'ao'), ('Displacement', 'height')):
            if part in files: open(f'{home}/{name}.jpg', 'wb').write(get(files[part][res]['jpg']['url']))
    json.dump({'url': url}, open(note, 'w'))
    return home


def load(path, size=None):
    im = Image.open(path)
    a = np.asarray(im).astype(np.float32); a = a / (65535 if im.mode.startswith('I') else 255)
    if size and im.width != size:
        ch = [Image.fromarray(a[..., k] if a.ndim == 3 else a).resize((size, size), Image.LANCZOS) for k in range(3 if a.ndim == 3 else 1)]
        a = np.stack([np.asarray(c) for c in ch], -1) if a.ndim == 3 else np.asarray(ch[0])
    return np.clip(a, 0, 1)


soft = lambda a, s: nd.gaussian_filter(a, s, mode='wrap')
ease = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
LUM = np.array([.2126, .7152, .0722], np.float32)


def light(home, size, even, hard):
    """How light each spot is against the average, without the photo's big blotches."""
    l = (load(f'{home}/color.jpg', size)[..., :3] ** 2.2) @ LUM; l = l / l.mean()
    l = l / soft(l, size / 9) ** even
    return np.clip(l / l.mean(), .02, 4) ** hard


def save(out, name, rel, nx, ny, gray, q=82):
    """rel: 1 is average, stored as the root of half of it. nx, ny: the relief, -1 to 1 (x to the right, y up)."""
    a = np.stack([np.sqrt(np.clip(rel / 2, 0, 1)), np.clip(nx, -1, 1) / 2 + .5, np.clip(ny, -1, 1) / 2 + .5], -1)
    Image.fromarray((a * 255 + .5).astype(np.uint8)).save(f'{out}/{name}.jpg', quality=q, subsampling=0, optimize=True)
    Image.fromarray((np.clip(gray, 0, 1) * 255 + .5).astype(np.uint8)).save(f'{out}/{name}_m.jpg', quality=80, optimize=True)
    print(name, 'light', rel.mean().round(3), np.percentile(rel, [2, 50, 98]).round(2), 'gray', np.percentile(gray, [2, 25, 50, 75, 98]).round(2), [os.path.getsize(f'{out}/{name}{e}.jpg') // 1024 for e in ('', '_m')], 'KB')


def photo(name, keep, out):
    s = SETS[name]; home = fetch(s['src'], keep, '2k' if name != 'crushed' else '1k'); rel = light(home, SIZE, s['even'], s['hard'])
    n = load(f'{home}/normal.jpg', SIZE)[..., :3] * 2 - 1; h = load(f'{home}/height.jpg', SIZE); h = h[..., 0] if h.ndim == 3 else h
    if name != 'crackle': h = h - soft(h, SIZE / 24); h = .5 + h / (h.std() * 5)
    else: # every piece keeps its own height; spread evenly between 0 and 1
        order = np.sort(h.ravel()[::7]); h = np.interp(h, order, np.linspace(0, 1, order.size))
    rel = np.clip(rel / rel.mean(), 0, 2)
    save(out, name, rel, n[..., 0] * s['bump'], n[..., 1] * s['bump'], h)


# ---------- the worn street ----------
W, H, PX = 2048, 1024, 0.0125 # pixels along and across, metres each


def noise(rng, period, rough=1.0, shape=(H, W)):
    """Smooth noise around 0 (deviation 1) that joins up at the sides, with details about `period` metres and smaller."""
    fy, fx = np.meshgrid(np.fft.fftfreq(shape[0], PX), np.fft.rfftfreq(shape[1], PX), indexing='ij'); f = np.hypot(fx, fy)
    s = 1 / (1 + (f * period) ** 2) ** (.75 + rough); s[0, 0] = 0
    a = np.fft.irfft2(np.fft.rfft2(rng.standard_normal(shape)) * s, shape); return (a / a.std()).astype(np.float32)


def away(points, closed=False):
    """Distance in metres of every pixel from a line through `points` (metres: along, across from the middle). It joins up left to right."""
    from PIL import ImageDraw
    im = Image.new('L', (W * 3, H), 255); d = ImageDraw.Draw(im); q = [((x / PX) + W, H / 2 - y / PX) for x, y in points]
    d.line(q + (q[:1] if closed else []), fill=0, width=1)
    a = np.minimum.reduce([np.asarray(im)[:, k * W:(k + 1) * W] for k in range(3)])
    a = np.concatenate([a, a, a], 1); return (nd.distance_transform_edt(a)[:, W:2 * W] * PX).astype(np.float32)


def crooked(rng, a, b, wild, step=.12):
    """A crooked line from a to b (metres)."""
    a, b = np.array(a, float), np.array(b, float); n = max(2, int(np.hypot(*(b - a)) / step)); t = np.linspace(0, 1, n)[:, None]
    walk = np.cumsum(rng.standard_normal(n)); walk = nd.gaussian_filter1d(walk, 1.2); walk -= np.linspace(walk[0], walk[-1], n); side = np.array([-(b - a)[1], (b - a)[0]]) / np.hypot(*(b - a))
    return a + (b - a) * t + side * (walk * wild * step)[:, None]


def wear(keep, out):
    rng = np.random.default_rng(5); ys = (H / 2 - .5 - np.arange(H))[:, None] * PX; xs = (np.arange(W) + .5)[None] * PX; far = np.abs(ys)
    fine, mid, big = noise(rng, .06, .2), noise(rng, .5), noise(rng, 3)
    rel = np.ones((H, W), np.float32); deep = np.zeros((H, W), np.float32); loose = np.zeros((H, W), np.float32) # how light, how deep in metres, what lies in it
    lanes = np.exp(-((far - 1.12) / .33) ** 2) + np.exp(-((far - 2.85) / .36) ** 2) # where the wheels ran
    rel *= 1 + .05 * lanes + .045 * big + .03 * mid; rel *= 1 - .13 * np.exp(-((far - 1.98) / .33) ** 2) * ease(-1.2, 1, big) # polished tracks, and the dark drip line between them
    deep += .006 * lanes * ease(-1, 1, big)

    # a photo of a worn lane, here and there, never the same stretch twice in view
    home = fetch('Road015C', keep, '2k'); pw, ph = 296, 293 # one tile of it, turned to run along: 3.7 m
    turn = lambda a: np.rot90(a, 1).copy(); small = lambda a: np.asarray(Image.fromarray(a.astype(np.float32)).resize((ph, pw), Image.LANCZOS))
    c = load(f'{home}/color.jpg')[..., :3] ** 2.2; pl = c @ LUM; pl /= np.median(pl); hue = (c[..., 0] - c[..., 2]) / (c.sum(-1) + 1e-4)
    pd = load(f'{home}/height.jpg'); pd = pd[..., 0] if pd.ndim == 3 else pd; pd = np.clip(np.percentile(pd, 60) - pd, 0, 1)
    pl, pd, hue = (small(turn(a)) for a in (pl, pd, hue)); hole = ease(.25, .5, pd); bright = ease(1.45, 2.6, pl) * (1 - hole)
    for side in (-1, 1):
        ix = (np.arange(W) + (0 if side < 0 else 131)) % ph; v = .3125 + (side * ys[:, 0] - 1.98) / 3.7; iy = np.floor((1 - v) * pw).astype(int) % pw
        if side > 0: ix = ph - 1 - ix
        on = ease(.25, 1.1, noise(rng, 2.6)) * ease(5.9, 4.6, side * ys) * (side * ys > 0)
        L, D, O, B = (a[iy][:, ix] for a in (pl, pd, hole, bright))
        rel *= 1 + on * (np.clip(L, .35, 1.3) - 1) * .8 * (1 - B); deep += on * D * .055; loose = np.maximum(loose, on * np.maximum(O, B * .55))

    # repairs: a darker, finer square with a tarred seam round it
    def patch(cx, cy, l, w, tone, turn=0.):
        nonlocal rel, deep, loose
        c, s = np.cos(turn), np.sin(turn); dx = (xs - cx + W * PX / 2) % (W * PX) - W * PX / 2; dy = ys - cy
        u, v = dx * c + dy * s, -dx * s + dy * c; d = np.maximum(np.abs(u) - l / 2, np.abs(v) - w / 2) + .018 * mid + .008 * fine
        inside = ease(.01, -.01, d); seam = ease(.045, .02, np.abs(d + .01) + .012 * mid)
        rel = rel * (1 - inside) + inside * tone * (1 + .035 * mid + .03 * big); deep = deep * (1 - inside) - .006 * inside; loose *= 1 - inside
        rel = rel * (1 - seam) + seam * .42; deep -= .003 * seam
    patch(4.6, -1.95, 3.1, 1.7, .76); patch(13.2, 2.6, 1.5, 2.2, .7); patch(20.9, -3.0, 4.4, 1.25, .8); patch(17.6, .1, .75, 9.4, .74, .06); patch(9.1, 3.35, .9, .8, .66); patch(23.6, 1.9, 1.3, 1.3, .84)

    def tarred(points, wide):
        nonlocal rel, deep, loose
        d = away(points); on = ease(wide * 1.15, wide * .8, d + .012 * mid * ease(0, .02, d + .02)); rel = rel * (1 - on) + on * .38; deep = deep * (1 - on) - .004 * on; loose *= 1 - on
    def crack(points, wide, grown=.5):
        nonlocal rel, deep, loose
        d = away(points); w = wide * (1 + .55 * mid) + .003 * fine; on = ease(w + .006, w - .004, d); lip = ease(w + .09, w, d) * (1 - on)
        rel = rel * (1 - .72 * on) * (1 + .05 * lip); deep += .02 * on + .004 * lip; loose = np.maximum(loose, on * grown * ease(-.6, .5, mid + big))
    edge = 6.4
    for x, wild in ((7.4, .3), (22.4, .35)): tarred(crooked(rng, (x, -edge), (x + rng.uniform(-.7, .7), edge), wild), .042)
    tarred(crooked(rng, (9.6, .5), (16.4, .15), .16), .036); tarred(crooked(rng, (0, 3.55), (6.8, 3.75), .3), .036); tarred(crooked(rng, (18.4, -.6), (24.9, -.9), .3), .034)
    for x in (1.7, 11.7, 15.5, 19.4, 25.0): # frost cracks right across, and what runs off from them
        p = crooked(rng, (x, -edge), (x + rng.uniform(-1.2, 1.2), edge), .5); crack(p, .008)
        for _ in range(3): a = p[rng.integers(8, len(p) - 8)]; crack(crooked(rng, a, a + rng.uniform([-1.8, -.7], [1.8, .7]), .5), .005)
    crack(crooked(rng, (0, -.03), (25.6, -.03), .1), .009) # the seam between the two lanes
    for y in (-3.45, 3.3): crack(crooked(rng, (0, y), (25.6, y), .32), .008)
    crack(crooked(rng, (10.5, -1.2), (17, -1.05), .4), .007); crack(crooked(rng, (2.4, 1.2), (12, 1.0), .4), .007); crack(crooked(rng, (18.5, 2.9), (25, 2.8), .4), .006)

    # holes, down to the gravel, in the wheel tracks and out by the edge
    for x, y, r in ((2.9, 2.95, .34), (8.4, -2.9, .42), (12.4, -1.15, .22), (15.2, -3.1, .3), (19.0, 1.1, .26), (21.6, 3.2, .38), (22.0, 2.6, .2), (0.4, -1.2, .2), (10.6, 4.3, .4), (17.0, -4.4, .35), (5.9, 4.6, .3)):
        dx = (xs - x + W * PX / 2) % (W * PX) - W * PX / 2; d = np.hypot(dx / 1.35, ys - y) / r + .2 * mid + .05 * fine
        on = ease(1.06, .9, d); rel = rel * (1 - on) + on * .75; deep += .045 * ease(1.08, .55, d); loose = np.maximum(loose, on); loose = np.maximum(loose, .5 * ease(2.1, 1.1, d + .5 * np.abs(fine)))
    rel = rel * (1 + .05 * fine); h = -deep + .0012 * fine + .0015 * mid
    nx = -(np.roll(h, -1, 1) - np.roll(h, 1, 1)) / (2 * PX); ny = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) / (2 * PX); k = 1 / np.sqrt(1 + nx * nx + ny * ny)
    save(out, 'wear', np.clip(rel, .1, 2), nx * k, ny * k, loose, 88)


if __name__ == '__main__':
    keep, out, *names = sys.argv[1:]; os.makedirs(out, exist_ok=True)
    for n in names or [*SETS, 'wear']: wear(keep, out) if n == 'wear' else photo(n, keep, out)
