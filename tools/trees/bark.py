"""
The bark of every kind of tree, from CC0 scans (listed in game/public/assets/CREDITS.md): evened out so that the repeat does not show, and given
the color each kind has in the Skagit valley.

    python -I tools/trees/bark.py <folder of the scans> <game folder> [name ...]

writes <game>/public/assets/textures/bark/<name>.webp (color, 1024) and <name>_relief.jpg (which way it faces in red and green, height in blue, 512).
"""
import os, sys
import numpy as np
from PIL import Image

LUM = np.array([.2126, .7152, .0722])
# name: the scan, its mean color (sRGB), and what is done to it.
#   gray: how much of its own color goes.  even: 1 takes the big blotches out (`hue`: of the color too).  hard: contrast.  deep: how dark the cracks get.  crack, ridge: a color for the bottom and the top of it instead of its own.
SETS = {
    'fir': dict(src='acg/Bark001/Bark001_2K-JPG', mean=(103, 88, 76), crack=(74, 48, 36), ridge=(122, 112, 101), even=.55, deep=1.25, hard=.95),          # Douglas fir: deep furrows, gray on the ridges, red inside
    'hemlock': dict(src='acg/Bark014/Bark014_2K-JPG', mean=(96, 83, 73), gray=.45, even=.75, deep=1.1, hard=1.0),                                        # western hemlock: thin scales
    'cedar': dict(src='japanese_cedar_bark/japanese_cedar_bark', mean=(122, 94, 76), gray=.2, even=.7, deep=1.3, hard=1.25, spots=1.7),                             # redcedar: long strings
    'alder': dict(src='chinese_hackberry_bark/chinese_hackberry_bark', mean=(146, 141, 129), gray=.72, even=.6, deep=.9, hard=1.2),                      # red alder: smooth and pale, spotted with lichen
    'maple': dict(src='tree_bark_03/tree_bark_03', mean=(112, 104, 84), gray=.1, even=.62, hue=True, deep=1.1, hard=1.0),                                           # bigleaf maple: shallow ridges under moss
    'birch': dict(src='acg/Bark010/Bark010_2K-JPG', mean=(196, 191, 180), gray=.75, even=.7, deep=.6, hard=.8, birch=True),                              # paper birch
    'dead': dict(src='bark_willow_02/bark_willow_02', mean=(121, 114, 104), gray=.5, even=.6, deep=1.2, hard=1.05),                                      # dead wood, and willow
}
SIZE, FINE = 1024, 512
lin = lambda c: (np.array(c, float) / 255) ** 2.2

def soft(a, s):
    """Blurred by `s` pixels, round the edges as the picture repeats."""
    f = lambda n: np.exp(-2 * (np.pi * np.fft.fftfreq(n) * s) ** 2)
    g = f(a.shape[0])[:, None] * f(a.shape[1])[None]
    return np.real(np.fft.ifft2(np.fft.fft2(a, axes=(0, 1)) * (g if a.ndim == 2 else g[..., None]), axes=(0, 1)))

def load(path, size, gray=False):
    im = Image.open(path)
    if im.mode in ('I', 'I;16', 'F'): im = Image.fromarray((np.asarray(im, dtype=np.float64) / 257).clip(0, 255).astype(np.uint8))
    return np.asarray(im.convert('L' if gray else 'RGB').resize((size, size), Image.LANCZOS), dtype=np.float64) / 255

def lenticels(c, h, rng):
    """Paper birch: short dark lines across, and paper peeling in bands."""
    n = c.shape[0]; y, x = np.mgrid[0:n, 0:n] / n; ink = np.zeros((n, n))
    for _ in range(170):
        cx, cy, l, w = rng.random(), rng.random(), rng.uniform(.012, .055) * (2 if rng.random() < .12 else 1), rng.uniform(.0012, .0032); dx = (x - cx + .5) % 1 - .5; dy = (y - cy + .5) % 1 - .5
        ink = np.maximum(ink, np.clip(1.6 - np.hypot(dx / l, dy / w), 0, 1) * rng.uniform(.5, .95))
    band = np.real(np.fft.ifft2(np.fft.fft2(rng.normal(size=(n, n))) * np.exp(-(np.fft.fftfreq(n)[:, None] * n / 60) ** 2 - (np.fft.fftfreq(n)[None] * n / 7) ** 2))); band = band / band.std()
    c = c * (1 + .045 * np.clip(band, -2, 2))[..., None] * np.where(band[..., None] < -1.1, [1.0, .9, .8], 1)
    return c * (1 - ink[..., None]) + lin((52, 44, 40)) * ink[..., None], h - .3 * ink

def make(name, scans, to):
    s = dict(gray=0, even=.5, hard=1, deep=1); s.update(SETS[name]); base = os.path.join(scans, *s['src'].split('/')); acg = 'acg' in s['src']; file = lambda a, b: base + (f'_{a}.jpg' if acg else f'_{b}')
    c = load(file('Color', 'diff_2k.jpg'), SIZE) ** 2.2; h = load(file('Displacement', 'disp_2k.png'), SIZE, True); n = load(file('NormalGL', 'nor_gl_2k.jpg'), FINE) * 2 - 1
    lum = c @ LUM; d = h - soft(h, 26); d = d / (np.abs(d).std() * 3 + 1e-3)
    if 'crack' in s: # a gray scan: red in the cracks, gray on the ridges
        t = np.clip(.5 + .42 * d + .5 * (lum / soft(lum, 60) - 1), 0, 1)[..., None]; c = (lin(s['crack']) * (1 - t) + lin(s['ridge']) * t) * (lum / soft(lum, 40))[..., None] ** .8; lum = c @ LUM
    c = c * (1 - s['gray']) + lum[..., None] * s['gray']; big = soft(c, SIZE / 9) if s.get('hue') else soft(lum, SIZE / 9)[..., None]; c = c / (np.maximum(big, 1e-4) / big.mean((0, 1))) ** s['even']
    lum = c @ LUM; c = c * np.minimum(1, s.get('spots', 9) * soft(lum, 12) / np.maximum(lum, 1e-4))[..., None] # paint and resin: no brighter than `spots` times what is round it
    c = c * np.clip(1 + .3 * s['deep'] * np.clip(d, -2.4, .7), .22, 1.16)[..., None]
    if s.get('birch'): c, h = lenticels(c, h, np.random.default_rng(3))
    m = c.reshape(-1, 3).mean(0); c = m * (np.maximum(c, 1e-5) / m) ** s['hard']; want = lin(s['mean'])
    for _ in range(3): c = c * (want / c.reshape(-1, 3).mean(0)); over = np.maximum(c - .8, 0); c = np.minimum(c, .8) + .19 * (1 - np.exp(-over / .19))
    small = np.asarray(Image.fromarray(np.clip(.5 + .45 * d, 0, 1).astype(np.float32)).resize((FINE, FINE), Image.BILINEAR)); relief = np.stack([n[..., 0] * .5 + .5, n[..., 1] * .5 + .5, small], -1)
    out = lambda a: Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)); out(c ** (1 / 2.2)).save(os.path.join(to, f'{name}.webp'), quality=80, method=6); out(relief).save(os.path.join(to, f'{name}_relief.jpg'), quality=86, subsampling=0, optimize=True)
    print(f'{name:9s} mean {np.round(c.reshape(-1, 3).mean(0), 3)}  {os.path.getsize(os.path.join(to, name + ".webp")) // 1024} + {os.path.getsize(os.path.join(to, name + "_relief.jpg")) // 1024} KB', flush=True)

if __name__ == '__main__':
    scans, game, *names = sys.argv[1:]; to = os.path.join(game, 'public', 'assets', 'textures', 'bark'); os.makedirs(to, exist_ok=True)
    for n in names or SETS: make(n, scans, to)
