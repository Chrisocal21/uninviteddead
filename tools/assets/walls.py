"""Makes the pictures on the buildings: game/public/assets/buildings/<name>.webp (color, 1024) and <name>.jpg (relief in red and green, roughness in blue, 512).
The photos are CC0, from Poly Haven and ambientCG. They are fetched once into a folder outside the game, evened out, and set to the brightness the game's paints expect.
Run: python walls.py <folder for the originals> <out folder> [names...]
A sheet with the average of each comes out as <originals>/averages.json."""
import io, json, os, sys, urllib.request, zipfile
import concurrent.futures as cf
import numpy as np
from PIL import Image

UA = {'User-Agent': 'Mozilla/5.0 (compatible; asset-fetch/1.0)'}
# name: source, mean color (linear), and what is done to it.
#   gray: 1 takes all color out (it is painted in the game), 0 keeps it.  even: 1 takes the big blotches out.  hard: contrast.  deep: how dark the grooves get.  turn: a quarter turn.  joint: where a line down the picture is hidden, and how wide.  bump: strength of the relief.
P = lambda v: (v, v * 0.985, v * 0.955)
SETS = {
    'brick': dict(src='red_brick', mean=(.183, .102, .078), even=.6, hard=1.0),
    'paintbrick': dict(src='painted_worn_brick', mean=P(.7), gray=.85, even=.7, hard=.9),
    'concrete': dict(src='concrete_wall_007', mean=(.236, .233, .212), even=.4, hard=1.15),
    'stucco': dict(src='white_plaster_02', mean=P(.72), gray=.8, even=.5, hard=.9),
    'siding': dict(src='WoodSiding009', mean=(.602, .564, .494), gray=.92, even=.6, deep=1.2, joint=(.955, .06)),
    'cedar': dict(src='weathered_brown_planks', mean=(.27, .145, .085), even=.6, hard=.95),
    'shakes': dict(src='WoodSiding011', mean=(.235, .195, .15), even=.5),
    'planks': dict(src='brown_planks_03', mean=(.307, .255, .194), even=.6, hard=.95),
    'boards': dict(src='distressed_painted_planks', mean=P(.7), gray=.6, even=.7),
    'tin': dict(src='worn_corrugated_iron', mean=(.215, .165, .135), even=.4, hard=.9),
    'steel': dict(src='CorrugatedSteel003', mean=P(.68), gray=.7, even=.6, hard=.8),
    'block': dict(src='PaintedBricks003', mean=P(.72), gray=1, even=.7),
    'stone': dict(src='white_sandstone_bricks', mean=(.36, .345, .31), gray=.5, even=.6, hard=.9),
    'seam': dict(src='box_profile_metal_sheet', mean=P(.7), gray=1, even=.6, hard=.9),
    'shutter': dict(src='rusty_metal_shutter', mean=P(.7), gray=.75, even=.7, hard=.75),
    'shingles': dict(src='RoofingTiles003', mean=(.092, .092, .09), gray=.6, even=.6),
    'shingle': dict(src='roof_slates_02', mean=(.103, .085, .067), even=.6),
    'bitumen': dict(src='bitumen', mean=(.085, .084, .083), gray=.5, even=.5),
    'paint': dict(src='PaintedWood009C', mean=(.6, .565, .49), gray=.8, even=.6, hard=1.1),
    'wood': dict(src='Wood049', mean=(.164, .132, .101), gray=.35, even=.5, hard=1.25),
    'plywood': dict(src='plywood', mean=(.36, .25, .16), even=.5),
    'plain': dict(src='PaintedPlaster017', mean=(.825, .825, .825), gray=1, even=.5, hard=1.0, deep=.6),
    'panel': dict(src='japanese_cedar_planks', mean=(.19, .095, .045), gray=.15, even=.5, hard=1.0, deep=1.2),
    'floor': dict(src='wood_floor_worn', mean=(.21, .115, .06), gray=.25, even=.5),
    'checker': dict(src='floor_tiles_06', mean=(.2, .19, .175), gray=.4, even=.5, hard=1.25),
    'tile': dict(src='Tiles038', mean=P(.72), gray=.9, even=.6),
    'lino': dict(src='old_linoleum_flooring_01', mean=(.3, .22, .13), gray=.35, even=.6),
    'carpet': dict(src='Carpet016', mean=P(.7), gray=1, even=.6, hard=1.2),
    'ceiling': dict(src='OfficeCeiling001', mean=P(.72), gray=1, even=.5),
    'cloth': dict(src='rough_linen', mean=P(.7), gray=1, even=.7, hard=1.1),
    'leather': dict(src='leather_white', mean=P(.7), gray=1, even=.6, hard=1.1),
}
SIZE, FINE = 1024, 512


def get(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=120) as r: return r.read()


def fetch(src, keep):
    """The original pictures of one set, by what they hold, and how many metres it is across."""
    home = f'{keep}/{src}'; note = f'{home}/set.json'
    if not os.path.exists(note):
        os.makedirs(home, exist_ok=True)
        if src[0].isupper():
            a = json.loads(get(f'https://ambientcg.com/api/v2/full_json?id={src}&include=dimensionsData'))['foundAssets'][0]
            z = zipfile.ZipFile(io.BytesIO(get(f'https://ambientcg.com/get?file={src}_1K-JPG.zip')))
            for n in z.namelist():
                for part, name in (('Color', 'color'), ('NormalGL', 'normal'), ('Roughness', 'rough'), ('AmbientOcclusion', 'ao'), ('Displacement', 'height')):
                    if n.endswith(f'_{part}.jpg'): open(f'{home}/{name}.jpg', 'wb').write(z.read(n))
            wide = float(a.get('dimensionX') or 0) / 100
            json.dump({'from': 'ambientCG', 'url': f'https://ambientcg.com/view?id={src}', 'wide': wide}, open(note, 'w'))
        else:
            info = json.loads(get(f'https://api.polyhaven.com/info/{src}')); files = json.loads(get(f'https://api.polyhaven.com/files/{src}'))
            for part, name, res in (('Diffuse', 'color', '2k'), ('nor_gl', 'normal', '1k'), ('Rough', 'rough', '1k'), ('AO', 'ao', '1k'), ('Displacement', 'height', '1k')):
                if part in files: open(f'{home}/{name}.jpg', 'wb').write(get(files[part][res]['jpg']['url']))
            wide = float((info.get('dimensions') or [0])[0]) / 1000
            json.dump({'from': 'Poly Haven', 'by': list(info.get('authors', {})), 'url': f'https://polyhaven.com/a/{src}', 'wide': wide}, open(note, 'w'))
    return home, json.load(open(note))


def hide(a, joint):
    """Covers a line down the picture with what is a third of it to the left."""
    n = a.shape[1]; at, wide = joint; x = np.arange(n) / n; k = np.clip(1.5 - np.abs((x - at - wide / 2 + .5) % 1 - .5) / (wide / 2) * 1.0, 0, 1); k = k.reshape(1, n, *([1] * (a.ndim - 2)))
    return a * (1 - k) + np.roll(a, n // 3, 1) * k


def soft(a, s):
    """Blurred by `s` pixels, round the edges as the picture repeats."""
    f = lambda n: np.exp(-2 * (np.pi * np.fft.fftfreq(n) * s) ** 2)
    return np.real(np.fft.ifft2(np.fft.fft2(a) * f(a.shape[0])[:, None] * f(a.shape[1])[None]))


def load(path, size, gray=False):
    im = Image.open(path)
    if im.mode in ('I', 'I;16', 'F'): im = Image.fromarray((np.asarray(im, dtype=np.float64) / 257).clip(0, 255).astype(np.uint8))
    return np.asarray(im.convert('L' if gray else 'RGB').resize((size, size), Image.LANCZOS), dtype=np.float64) / 255


def make(name, keep, to):
    s = dict(gray=0, even=.5, hard=1, deep=1, bump=1, turn=0); s.update(SETS[name]); home, note = fetch(s['src'], keep)
    joint = s.get('joint'); same = (lambda a: hide(a, joint)) if joint else (lambda a: a); c = same(load(f'{home}/color.jpg', SIZE) ** 2.2); LUM = np.array([.2126, .7152, .0722]); has = lambda n: os.path.exists(f'{home}/{n}.jpg')
    lum = c @ LUM; c = c * (1 - s['gray']) + lum[..., None] * s['gray']
    big = soft(lum, SIZE / 9); c = c / (np.maximum(big, 1e-4) / big.mean())[..., None] ** s['even']
    if has('ao'): c = c * same(load(f'{home}/ao.jpg', SIZE, True))[..., None] ** (0.8 * s['deep'])
    if has('height'): h = same(load(f'{home}/height.jpg', SIZE, True)); d = h - soft(h, 9); d = d / (np.abs(d).std() * 3 + 1e-3); c = c * np.clip(1 + .16 * s['deep'] * np.clip(d, -2, .6), .35, 1.1)[..., None]
    m = c.reshape(-1, 3).mean(0); c = m * (np.maximum(c, 1e-5) / m) ** s['hard']
    for _ in range(3): # to the brightness asked, with the brightest eased off rather than cut
        c = c * (np.array(s['mean']) / c.reshape(-1, 3).mean(0)); over = np.maximum(c - .8, 0); c = np.minimum(c, .8) + .19 * (1 - np.exp(-over / .19))
    n = same(load(f'{home}/normal.jpg', FINE)) * 2 - 1; rough = load(f'{home}/rough.jpg', FINE, True) if has('rough') else np.full((FINE, FINE), .85)
    if s['turn']: c = np.rot90(c); n = np.rot90(n); rough = np.rot90(rough); n = np.stack([-n[..., 1], n[..., 0], n[..., 2]], -1)
    fine = np.stack([n[..., 0] * s['bump'] * .5 + .5, n[..., 1] * s['bump'] * .5 + .5, rough], -1)
    out = lambda a: Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8))
    out(c ** (1 / 2.2)).save(f'{to}/{name}.webp', quality=80, method=6); out(fine).save(f'{to}/{name}.jpg', quality=86, subsampling=0, optimize=True)
    size = [os.path.getsize(f'{to}/{name}.{e}') // 1024 for e in ('webp', 'jpg')]
    print(f"{name:11s} {s['src']:28s} {note['wide']:.2f} m  mean {np.round(c.reshape(-1, 3).mean(0), 3)}  rough {rough.mean():.2f}  {size[0]} + {size[1]} KB", flush=True)
    return name, {**note, 'src': s['src'], 'rough': round(float(rough.mean()), 3)}


def weather(to):
    """What eighteen years outdoors did, drawn here: red blotches, green streaks down the walls, blue specks. It repeats without a seam."""
    rng = np.random.default_rng(18); n = FINE; fx = np.fft.fftfreq(n)[None] * n; fy = np.fft.fftfreq(n)[:, None] * n
    def cloud(power, low, high, sx=1.0, sy=1.0):
        r = np.hypot(fx * sx, fy * sy); amp = np.where((r >= low) & (r <= high), np.maximum(r, 1e-6) ** -power, 0); a = np.real(np.fft.ifft2(np.fft.fft2(rng.normal(size=(n, n))) * amp)); return (a - a.mean()) / a.std()
    even = lambda a: np.argsort(np.argsort(a.ravel())).reshape(a.shape) / a.size
    blotch = even(cloud(1.55, 1, 160)); streak = even(cloud(.9, 3, 200, 1, 14) + .5 * cloud(1.2, 1, 60, 1, 7)) ** 1.6; specks = np.clip((cloud(.35, 20, 230) + .7 * cloud(1.4, 1, 60) - 1.4) / 1.1, 0, 1)
    Image.fromarray((np.stack([blotch, streak, specks], -1) * 255).astype(np.uint8)).save(f'{to}/weather.jpg', quality=88, subsampling=0, optimize=True); print('weather', os.path.getsize(f'{to}/weather.jpg') // 1024, 'KB')


if __name__ == '__main__':
    keep, to, *names = sys.argv[1:]; os.makedirs(to, exist_ok=True); os.makedirs(keep, exist_ok=True); names = names or list(SETS); weather(to)
    with cf.ThreadPoolExecutor(5) as ex: list(ex.map(lambda n: fetch(SETS[n]['src'], keep), names))
    with cf.ProcessPoolExecutor(4) as ex: done = dict(f.result() for f in [ex.submit(make, n, keep, to) for n in names])
    note = f'{keep}/averages.json'; was = json.load(open(note)) if os.path.exists(note) else {}; was.update(done); json.dump(was, open(note, 'w'), indent=1)
