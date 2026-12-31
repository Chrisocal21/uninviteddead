"""Paints the shop signs, notices, pictures and wallpapers of the towns: game/public/assets/buildings/photos/<sheet>.webp, and where each one is on its sheet: game/src/world/signs.json.
Every name and picture is made up. The letters come from open-license fonts (Google Fonts, OFL and Apache) and are painted by hand from there: each one a little crooked, brushed, faded and chipped.
Run: python signs.py <folder with the fonts> <photos folder of the game> <signs.json>"""
import json, math, sys
from concurrent.futures import ProcessPoolExecutor
import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageFont

FONTS, OUT, NOTE = sys.argv[1:4]
S = 1024
rng = np.random.default_rng(1919)


def font(name, size): return ImageFont.truetype(f'{FONTS}/{name}.ttf', int(size))


def noise(w, h, cell, octaves=4, seed=None):
    """Clouds from 0 to 1."""
    r = np.random.default_rng(seed) if seed is not None else rng
    out, amp, all_ = np.zeros((h, w), np.float32), 1.0, 0
    for _ in range(octaves):
        gx, gy = max(2, int(w / cell) + 2), max(2, int(h / cell) + 2)
        g = Image.fromarray(r.random((gy, gx)).astype(np.float32), 'F').resize((w, h), Image.BICUBIC)
        out += np.asarray(g) * amp; all_ += amp; amp *= .55; cell = max(1.5, cell / 2.1)
    out /= all_; lo, hi = np.percentile(out, 1), np.percentile(out, 99)
    return np.clip((out - lo) / (hi - lo + 1e-6), 0, 1)


def warp(img, by, cell, seed):
    """Moves everything about a little: no edge a hand paints is straight."""
    a = np.asarray(img).astype(np.float32); h, w = a.shape[:2]
    dx, dy = (noise(w, h, cell, 2, seed) - .5) * 2 * by, (noise(w, h, cell, 2, seed + 1) - .5) * 2 * by
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32); x, y = np.clip(xx + dx, 0, w - 1.001), np.clip(yy + dy, 0, h - 1.001)
    x0, y0 = x.astype(int), y.astype(int); fx, fy = x - x0, y - y0
    if a.ndim == 3: fx, fy = fx[..., None], fy[..., None]
    return (a[y0, x0] * (1 - fx) * (1 - fy) + a[y0, x0 + 1] * fx * (1 - fy) + a[y0 + 1, x0] * (1 - fx) * fy + a[y0 + 1, x0 + 1] * fx * fy)


def letters(w, h, lines, seed, loose=1.0):
    """The shapes of the letters, 0 to 1. lines: (text, font, height of the box, middle x, middle y, widest, spacing)."""
    r = np.random.default_rng(seed); m = Image.new('L', (w, h), 0)
    for text, name, size, cx, cy, widest, gap in lines:
        while True:
            f = font(name, size); wide = [f.getlength(c) + gap * size for c in text]
            if sum(wide) <= widest: break
            size *= .96
        x = cx - sum(wide) / 2; box = f.getbbox('H'); mid = (box[1] + box[3]) / 2
        for c, adv in zip(text, wide):
            if c != ' ':
                p = int(size * 1.7); one = Image.new('L', (p, p), 0); ImageDraw.Draw(one).text((p / 2 - f.getlength(c) / 2, p / 2 - mid), c, font=f, fill=255)
                one = one.rotate(r.normal(0, .7) * loose, Image.BICUBIC)
                m.paste(255, (int(x + adv / 2 - p / 2), int(cy - p / 2 + r.normal(0, .006 * size) * loose)), one)
            x += adv
    return np.clip(warp(m, max(1.2, h * .006) * loose, h * .09, seed) / 255, 0, 1)


def hexed(c): c = c.lstrip('#'); return np.array([int(c[i:i + 2], 16) for i in (0, 2, 4)], np.float32) / 255


def over(base, mask, color, brush=None):
    m = mask if brush is None else mask * brush
    return base * (1 - m[..., None]) + hexed(color) * m[..., None] if isinstance(color, str) else base * (1 - m[..., None]) + color * m[..., None]


def wooden(w, h, seed, planks=2):
    """Old gray boards under the paint."""
    g = noise(w, h, 40, 3, seed); lines = np.asarray(Image.fromarray(np.random.default_rng(seed).random((h, max(2, w // 60))).astype(np.float32), 'F').resize((w, h), Image.BICUBIC))
    v = .30 + .16 * g + .16 * (lines - .5); base = np.stack([v * 1.04, v * .93, v * .8], -1)
    seam = np.zeros((h, w), np.float32)
    for k in range(1, planks):
        y = int(h * k / planks); seam[max(0, y - 2):y + 1] = 1
    return base, seam


def brushed(w, h, seed, low=.82):
    s = np.asarray(Image.fromarray(np.random.default_rng(seed).random((h // 2, max(2, w // 90))).astype(np.float32), 'F').resize((w, h), Image.BICUBIC))
    return np.clip(low + (1 - low) * 1.6 * s, 0, 1)


def worn(paint, wood, seam, seed, chips=.5, fade=.25, edges=True, rust=True):
    """What eighteen years outdoors do to it: the sun, chips off down to the wood, streaks and dirt."""
    h, w = seam.shape; gray = paint.mean(-1, keepdims=True); paint = paint * (1 - fade) + (gray * .6 + .2) * fade
    paint = paint * (.86 + .22 * noise(w, h, h * .8, 3, seed + 5)[..., None])
    big, fine = noise(w, h, h * .5, 3, seed + 6), noise(w, h, h * .07, 3, seed + 7); near = np.zeros((h, w), np.float32)
    if edges:
        yy, xx = np.mgrid[0:h, 0:w]; e = np.minimum(np.minimum(xx, w - 1 - xx), np.minimum(yy, h - 1 - yy)) / h; near = np.exp(-e / .05) * .3
    near = np.maximum(near, np.asarray(Image.fromarray((seam * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(h * .02))).astype(np.float32) / 255 * .9)
    off = np.clip((big * .55 + fine * .5 + near - (1.02 - chips * .28)) * 9, 0, 1)
    out = paint * (1 - off[..., None]) + wood * off[..., None]
    rim = np.clip(np.asarray(Image.fromarray((off * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.6))).astype(np.float32) / 255 - off, 0, 1); out *= 1 - rim[..., None] * .5
    out *= 1 - seam[..., None] * .7
    run = np.asarray(Image.fromarray(np.random.default_rng(seed + 9).random((3, max(4, w // 9))).astype(np.float32), 'F').resize((w, h), Image.BICUBIC)); run = np.clip((run - .62) * 3, 0, 1) * np.linspace(1, .35, h)[:, None]
    out = out * (1 - run[..., None] * np.array([.28, .34, .42]))
    if rust:
        d = Image.new('L', (w, h), 0); g = ImageDraw.Draw(d)
        for x in (h * .16, w - h * .16):
            for y in (h * .14, h * .62): g.ellipse([x - h * .014, y - h * .014, x + h * .014, y + h * .014], fill=255); g.polygon([(x - h * .008, y), (x + h * .008, y), (x + h * .003, y + h * .22), (x - h * .003, y + h * .22)], fill=120)
        k = np.asarray(d.filter(ImageFilter.GaussianBlur(1.4))).astype(np.float32)[..., None] / 255; out = out * (1 - k * .8) + np.array([.24, .12, .06]) * k * .8
    return np.clip(out * (.8 + .2 * noise(w, h, h * 1.4, 2, seed + 11)[..., None]), 0, 1)


def frame(w, h, inset, thick, round_, seed):
    m = Image.new('L', (w, h), 0); ImageDraw.Draw(m).rounded_rectangle([inset, inset, w - inset, h - inset], round_, outline=255, width=thick); return np.clip(warp(m, 1.6, h * .3, seed) / 255, 0, 1)


def small(a, w, h): return Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)).resize((w, h), Image.LANCZOS)


# id, words, small words under or beside them, font, ground, letters, shade behind them, chips
BANDS = [
    ('hardware', 'HARDWARE', 'TOOLS  ROPE  PAINT  FEED', 'AlfaSlabOne-Regular', '#2c4a3a', '#e8dcb8', '#0f1c15', .5),
    ('cafe', 'Rosalind\'s Kitchen', 'BREAKFAST ALL DAY', 'OleoScript-Bold', '#e4d8b9', '#7c2a20', '#c4a870', .55),
    ('barber', 'BARBER', 'SHAVES & CUTS', 'Rye-Regular', '#eee4cb', '#23384f', '#a33a2c', .6),
    ('theatre', 'THE HEMLOCK', '', 'Limelight-Regular', '#5a1f24', '#ecd9a0', '#2a0c0f', .35),
    ('drugs', 'DRUGS & SUNDRIES', 'PRESCRIPTIONS', 'StintUltraExpanded-Regular', '#e9e2cf', '#1f4a45', '#b9b190', .55),
    ('tavern', 'SNAG & SAWYER TAVERN', 'COLD BEER  POOL', 'Sancreek-Regular', '#27382b', '#d9b65a', '#0e160f', .6),
    ('shoes', 'BOOTS & SHOE REPAIR', '', 'Graduate-Regular', '#6e3b25', '#efdfb8', '#321a10', .6),
    ('thrift', 'Second Chance Thrift', 'EVERYTHING MUST GO', 'LobsterTwo-Bold', '#c9c0a4', '#55325a', '#a39a7e', .65),
    ('bank', 'VALLEY SAVINGS & LOAN', '', 'VastShadow-Regular', '#d8d2c2', '#2b2f33', '#a8a294', .3),
    ('grocery', 'UPTOWN GROCERY', 'FRESH MEAT  PRODUCE  ICE', 'BowlbyOneSC-Regular', '#b43a2a', '#f1e6c9', '#5c1a12', .5),
    ('market', 'OLSTAD\'S MARKET', 'SINCE WAY BACK', 'ChangaOne-Regular', '#ede1c0', '#2f5a35', '#c69b3c', .5),
    ('auto', 'AUTO PARTS', 'BATTERIES  BRAKES  TIRES', 'Anton-Regular', '#1f3f66', '#f0c63e', '#0c1b2e', .5),
    ('laundry', 'WASH & FOLD', 'COIN LAUNDRY', 'CarterOne', '#7fa6a8', '#f3eedb', '#3c5c60', .55),
    ('tackle', 'BAIT & TACKLE', 'LICENSES  ICE  WORMS', 'Ranchers-Regular', '#e2d3a2', '#22496b', '#b0702e', .65),
    ('bakery', 'BAKERY', 'BREAD  PIES  COFFEE', 'AbrilFatface-Regular', '#f0dfc0', '#6b3b1f', '#d6b98a', .5),
    ('books', 'Old Paper Books', 'BOUGHT & SOLD', 'AbrilFatface-Regular', '#2f3a34', '#e4d6ac', '#121814', .55),
    ('radio', 'RADIO & TV REPAIR', '', 'FugazOne-Regular', '#dad4be', '#a43427', '#8c8a78', .6),
    ('feed', 'FEED & SEED', 'HAY  SALT  FENCING', 'Rye-Regular', '#b9853c', '#2d1c10', '#e0b468', .65),
    ('antiques', 'ANTIQUES', 'AND OLD THINGS', 'Sancreek-Regular', '#e8dec6', '#4d2c1a', '#c2ac84', .6),
    ('pizza', 'MILL TOWN PIZZA', '', 'Chango-Regular', '#a02c22', '#f3e3b3', '#4f110c', .5),
    ('video', 'VIDEO RENTAL', 'TWO NIGHTS TWO BUCKS', 'BebasNeue-Regular', '#2b2f5c', '#f2dc4e', '#11132b', .5),
    ('clinic', 'VALLEY CLINIC', 'WALK IN  DOCTOR & NURSE', 'Graduate-Regular', '#dfe4dc', '#28546a', '#a9b7b2', .4),
    ('saws', 'SAWS SHARPENED', 'CHAIN  OIL  WEDGES', 'AlfaSlabOne-Regular', '#c8541f', '#f3ead2', '#5e220a', .6),
    ('hall', 'LODGE HALL', 'SUPPER THE FIRST FRIDAY', 'StintUltraExpanded-Regular', '#33485c', '#ece2c6', '#16212c', .5),
    ('quilts', 'Quilts & Yarn', '', 'LobsterTwo-Bold', '#d9c7d0', '#5c2f4b', '#b094a2', .55),
    ('photo', 'PHOTO STUDIO', 'PORTRAITS  FILM', 'Limelight-Regular', '#23282b', '#e2dccb', '#0b0d0e', .5),
    ('burger', 'Logger Burger', 'SHAKES  FRIES', 'OleoScript-Bold', '#e7c24a', '#99291c', '#b98d1f', .55),
    ('sports', 'SPORTING GOODS', 'BOATS  BOWS  CAMPING', 'Anton-Regular', '#3b5b36', '#f0e7c8', '#182815', .55),
    ('florist', 'Flowers', 'FOR ALL OCCASIONS', 'OleoScript-Bold', '#dfe5cf', '#3f6b45', '#b9c3a2', .55),
    ('music', 'GUITARS & STRINGS', '', 'Ranchers-Regular', '#6b2f2a', '#f0dcae', '#2f1210', .6),
    ('vets', 'VETERANS HALL', '', 'AlfaSlabOne-Regular', '#e6e0cf', '#26354f', '#9c3a30', .45),
    ('gas', 'GAS & GROCERY', 'LAST STOP BEFORE THE PASS', 'ChangaOne-Regular', '#f0e7cf', '#b2331f', '#2c5a78', .55),
]
where = {}


def band(i, spec):
    id_, big, sub, name, ground, ink, shade, chips = spec; w, h = S * 2, S // 4; seed = 100 + i * 17
    wood, seam = wooden(w, h, seed, 2 + i % 2); a = np.ones((h, w, 3), np.float32) * hexed(ground); a = a * (.93 + .1 * brushed(w, h, seed + 2)[..., None])
    a = over(a, frame(w, h, int(h * .07), int(h * .018) + 2, h * .1 if i % 3 else 2, seed), ink, brushed(w, h, seed + 3, .7))
    size = h * (.62 if sub else .72); mid = h * (.415 if sub else .5)
    m = letters(w, h, [(big, name, size, w / 2, mid, w * .86, .02)], seed)
    d = int(h * .022) + 2; sh = np.zeros_like(m)
    for k in range(1, d + 1): sh = np.maximum(sh, np.roll(np.roll(m, k, 0), -k, 1))
    a = over(a, sh, shade, brushed(w, h, seed + 4, .8)); a = over(a, m, ink, brushed(w, h, seed + 5, .78))
    if sub: a = over(a, letters(w, h, [(sub, 'Graduate-Regular' if i % 2 else 'BebasNeue-Regular', h * .2, w / 2, h * .82, w * .8, .12)], seed + 40, .8), ink, brushed(w, h, seed + 6, .75))
    return small(worn(a, wood, seam, seed, chips), S, S // 8)


def bands(s):
    sheet = Image.new('RGB', (S, S))
    for k in range(8): sheet.paste(band(s * 8 + k, BANDS[s * 8 + k]), (0, k * S // 8))
    sheet.save(f'{OUT}/signs{s + 1}.webp', quality=86, method=6)


C = S // 4  # small ones: 4 by 4
CELL = 512


def paper(seed, color='#e6dcc0', stain=.5):
    n, f = noise(CELL, CELL, 190, 4, seed), noise(CELL, CELL, 12, 2, seed + 1); a = np.ones((CELL, CELL, 3), np.float32) * hexed(color); a = a * (.8 + .2 * n[..., None]) * (.95 + .05 * f[..., None])
    ring = np.clip((noise(CELL, CELL, 120, 3, seed + 2) - .72) * 6, 0, 1)[..., None] * stain; return a * (1 - ring * np.array([.25, .38, .55]))


def write(a, lines, ink, seed, loose=1.0, brush=.8): return over(a, letters(CELL, CELL, [(t, f, s * CELL, CELL / 2 + dx * CELL, y * CELL, wide * CELL, gap) for t, f, s, y, wide, gap, dx in [(*l, 0) if len(l) == 6 else l for l in lines]], seed, loose), ink, brushed(CELL, CELL, seed + 3, brush))


def lines_(a, ink, ys, seed, x0=.12, x1=.88, t=.007):
    m = Image.new('L', (CELL, CELL), 0); g = ImageDraw.Draw(m)
    for y in ys: g.line([(x0 * CELL, y * CELL), (x1 * CELL, y * CELL)], fill=255, width=max(1, int(t * CELL)))
    return over(a, np.clip(warp(m, 1.2, 60, seed) / 255, 0, 1), ink)


def folded(a, seed):
    yy, xx = np.mgrid[0:CELL, 0:CELL] / CELL
    for k in (1 / 3, 2 / 3): a = a * (1 - .13 * np.exp(-np.abs(yy - k) / .006))[..., None]
    return a * (1 - .13 * np.exp(-np.abs(xx - .5) / .006))[..., None] * (.9 + .1 * noise(CELL, CELL, 90, 3, seed + 8)[..., None])


def board(i, ground, lines, ink, shade=None, round_=8, chips=.5, rim=True):
    seed = 900 + i * 13; wood, seam = wooden(CELL, CELL, seed, 1); a = np.ones((CELL, CELL, 3), np.float32) * hexed(ground)
    if rim: a = over(a, frame(CELL, CELL, 22, 9, round_, seed), ink)
    if shade:
        m = letters(CELL, CELL, [(t, f, s * CELL, CELL / 2, y * CELL, wide * CELL, gap) for t, f, s, y, wide, gap in lines], seed); a = over(a, np.maximum.reduce([np.roll(np.roll(m, k, 0), -k, 1) for k in range(1, 8)]), shade)
    return worn(write(a, lines, ink, seed), wood, seam, seed, chips)


def wide(i, k, ground, lines, ink, shade):
    """A board `k` times as wide as it is high, painted at that shape and then squeezed into its square. The game draws it wide again."""
    W, seed = int(CELL * k), 900 + i * 13; wood, seam = wooden(W, CELL, seed, 2); a = over(np.ones((CELL, W, 3), np.float32) * hexed(ground), frame(W, CELL, 14, 6, 6, seed), ink)
    m = letters(W, CELL, [(t, f, s * CELL, W / 2, y * CELL, w * W, gap) for t, f, s, y, w, gap in lines], seed); a = over(a, np.maximum.reduce([np.roll(np.roll(m, j, 0), -j, 1) for j in range(1, 6)]), shade); a = over(a, m, ink)
    out = worn(a, wood, seam, seed, .35); return np.asarray(Image.fromarray((np.clip(out, 0, 1) * 255).astype(np.uint8)).resize((CELL, CELL), Image.LANCZOS)).astype(np.float32) / 255


def scene(seed, sky, far, near_, water):
    """A picture somebody hung on a wall: hills, trees and a lake, in a few flat brush strokes."""
    r = np.random.default_rng(seed); yy, xx = np.mgrid[0:CELL, 0:CELL] / CELL; a = (hexed(sky) * (1 - yy[..., None] * .5) + hexed('#f0dcb0') * yy[..., None] * .5)
    def ridge(base, amp, n, color, sharp=1.0):
        nonlocal a; xs = np.linspace(0, 1, n); ys = base - amp * r.random(n) ** sharp; line = np.interp(np.linspace(0, 1, CELL), xs, ys); m = np.clip((yy - line[None, :]) * 90, 0, 1); a = over(a, m, color, .85 + .15 * noise(CELL, CELL, 26, 2, seed + n))
    ridge(.55, .34, 7, far); ridge(.6, .14, 11, near_); snow = np.clip((.36 - yy) * 30, 0, 1) * np.clip((noise(CELL, CELL, 40, 3, seed + 3) - .4) * 5, 0, 1); far_ = np.abs(a - hexed(far)).sum(-1) < .25; a = over(a, snow * far_, '#eee8dc')
    for _ in range(46):
        x, s = r.random(), .05 + .1 * r.random(); base = .66 + .06 * r.random(); m = np.clip((s * .22 * np.clip((yy - (base - s * 2)) / (s * 2), 0, 1) - np.abs(xx - x)) * 160, 0, 1) * (yy < base); a = over(a, m * .92, hexed('#1d2c1e') * (.8 + .5 * r.random()))
    a = over(a, np.clip((yy - .7) * 60, 0, 1), water, .8 + .2 * noise(CELL, CELL, 18, 2, seed + 9)); a = over(a, np.clip((yy - .9 + .05 * np.sin(xx * 9)) * 40, 0, 1), '#4b4a2c')
    a = np.clip(warp(a * 255, 3.5, 14, seed) / 255, 0, 1); fr = np.maximum(np.abs(xx - .5), np.abs(yy - .5)); return over(a, (fr > .455).astype(np.float32), '#e3dac2') * .92


INK = '#2a2723'
BOARDS = [
    ('barber_blade', lambda: board(0, '#eee6d2', [('BARBER', 'Rye-Regular', .2, .5, .84, .02), ('EST. 1931', 'BebasNeue-Regular', .1, .74, .5, .1), ('* * *', 'Rye-Regular', .14, .25, .5, .1)], '#a0312a', '#24384d')),
    ('beer_blade', lambda: board(1, '#1f2f25', [('COLD', 'Sancreek-Regular', .24, .33, .8, .02), ('BEER', 'Sancreek-Regular', .34, .64, .84, .02)], '#d7b354', '#0c130e')),
    ('eat_blade', lambda: board(2, '#a42f22', [('EAT', 'BowlbyOneSC-Regular', .42, .5, .84, .02)], '#f2e6c6', '#4c120c')),
    ('rx_blade', lambda: board(3, '#e8e1ce', [('Rx', 'AbrilFatface-Regular', .5, .47, .8, 0), ('DRUGS', 'Graduate-Regular', .12, .82, .7, .08)], '#1f4a45', '#b4ac8c')),
    ('tools_blade', lambda: board(4, '#d9a033', [('TOOLS', 'AlfaSlabOne-Regular', .24, .4, .86, .01), ('KEYS CUT', 'BebasNeue-Regular', .16, .68, .7, .06)], '#2a1d12', '#f0cd7e')),
    ('books_blade', lambda: board(5, '#33413a', [('BOOKS', 'AbrilFatface-Regular', .24, .5, .84, .02)], '#e6d8b0', '#141b17')),
    ('fire_hall', lambda: wide(6, 2.42, '#8f1f15', [('VOLUNTEER', 'Graduate-Regular', .25, .27, .62, .07), ('FIRE HALL', 'AlfaSlabOne-Regular', .43, .66, .88, .02)], '#ece2c6', '#3f0b06')),
    ('ice', lambda: board(7, '#dfe8e8', [('ICE', 'Chango-Regular', .44, .5, .84, .02)], '#2a5d86', '#a9c1cc')),
    ('closed', lambda: board(8, '#a8362a', [('SORRY', 'OleoScript-Bold', .2, .28, .7, 0), ('CLOSED', 'BowlbyOneSC-Regular', .22, .6, .84, .01)], '#f1e8d2', None, 26, .3)),
    ('open', lambda: board(9, '#efe6cf', [('COME IN', 'OleoScript-Bold', .2, .3, .74, 0), ('OPEN', 'BowlbyOneSC-Regular', .3, .62, .84, .01)], '#2c5b3b', None, 26, .3)),
    ('firewood', lambda: board(10, '#cfc6ac', [('FIREWOOD', 'PermanentMarker-Regular', .2, .36, .86, 0), ('5 A BUNDLE', 'PermanentMarker-Regular', .14, .7, .8, 0)], '#231f1b', None, 2, .45, False)),
    ('dog', lambda: board(11, '#cbbf9f', [('BEWARE', 'BowlbyOneSC-Regular', .2, .3, .84, 0), ('OF DOG', 'BowlbyOneSC-Regular', .24, .66, .84, 0)], '#7a1a12', None, 2, .4, False)),
    ('private', lambda: board(12, '#e4dcc4', [('PRIVATE', 'Anton-Regular', .24, .32, .84, .02), ('PROPERTY', 'Anton-Regular', .2, .68, .84, .02)], '#23303f', None, 2, .5)),
    ('forrent', lambda: board(13, '#a8362a', [('FOR', 'Anton-Regular', .24, .3, .8, .02), ('RENT', 'Anton-Regular', .32, .66, .8, .02)], '#f1e8d2', None, 2, .4)),
    ('hydro', lambda: board(14, '#e2b52c', [('DANGER', 'Anton-Regular', .24, .3, .8, .02), ('KEEP AWAY', 'BebasNeue-Regular', .18, .66, .8, .06)], '#1c1a17', None, 4, .4)),
    ('parking', lambda: board(15, '#e9e4d6', [('CUSTOMER', 'BebasNeue-Regular', .2, .24, .8, .04), ('PARKING', 'BebasNeue-Regular', .2, .5, .8, .04), ('ONLY', 'BebasNeue-Regular', .2, .76, .5, .04)], '#a12f25', None, 10, .4)),
]


def eyechart():
    a = paper(60, '#ece8da', .3)
    for k, (t, s) in enumerate([('E', .2), ('F P', .15), ('T O Z', .11), ('L P E D', .085), ('P E C F D', .065), ('E D F C Z P', .05)]): a = write(a, [(t, 'Graduate-Regular', s, [.16, .36, .52, .65, .76, .85][k], .8, .12)], INK, 60 + k, .1, .97)
    return folded(a, 61)


def calendar():
    a = paper(70, '#ece6d4', .6); top = scene(71, '#8fb0c0', '#5e7180', '#33473a', '#6d8b96'); t = np.asarray(Image.fromarray((top * 255).astype(np.uint8)).resize((CELL, 180), Image.LANCZOS)) / 255; a[:180] = t
    a = write(a, [('2019', 'Graduate-Regular', .11, .42, .8, .08)], '#8c2a20', 72, .1); m = Image.new('L', (CELL, CELL), 0); g = ImageDraw.Draw(m); f, days, day = font('Graduate-Regular', 13), [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31], 2
    for k, n in enumerate(days):
        x, y = 26 + k % 4 * 118, 250 + k // 4 * 84; g.text((x, y), ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'][k], font=f, fill=255)
        for d in range(n): q = day + d; g.rectangle([x + q % 7 * 14, y + 19 + q // 7 * 10, x + q % 7 * 14 + 7, y + 23 + q // 7 * 10], fill=170)
        day = (day + n) % 7
    return over(a, np.asarray(m) / 255, INK)


def notice(i, head, rows, color='#e9e1ca', ink=INK, headfont='Anton-Regular', bar=None):
    seed = 300 + i * 11; a = paper(seed, color)
    if bar: m = np.zeros((CELL, CELL), np.float32); m[26:140, 22:-22] = 1; a = over(a, m, bar); a = write(a, [(head, headfont, .17, .16, .84, .03)], '#f2ead6', seed, .3)
    else: a = write(a, [(head, headfont, .17, .16, .86, .02)], ink, seed, .4)
    return folded(write(a, [(t, 'SpecialElite-Regular', .068, .4 + k * .105, .84, .0) for k, t in enumerate(rows)], ink, seed + 5, .2, .85), seed)


def hand(i, rows, color='#e3d8b8', ink='#26231f'):
    seed = 500 + i * 11; return folded(write(paper(seed, color), [(t, 'CaveatBrush-Regular' if i % 2 else 'Kalam-Bold', .13, .5 + (k - (len(rows) - 1) / 2) * .17, .86, 0) for k, t in enumerate(rows)], ink, seed, 1.6, .8), seed)


def lostcat():
    a = write(paper(80, '#ece3cd'), [('LOST CAT', 'PermanentMarker-Regular', .18, .14, .84, .0), ('answers to Biscuit', 'Kalam-Bold', .09, .8, .84, 0), ('or does not answer', 'Kalam-Bold', .075, .9, .84, 0)], '#2a2723', 80, 1.2)
    d = Image.new('L', (CELL, CELL), 0); g = ImageDraw.Draw(d); g.ellipse([190, 230, 330, 372], fill=255); g.ellipse([206, 140, 314, 240], fill=255); g.polygon([(210, 180), (214, 112), (256, 150)], fill=255); g.polygon([(310, 180), (306, 112), (264, 150)], fill=255); g.arc([300, 250, 410, 372], 180, 90, fill=255, width=17)
    for u in (238, 282): g.ellipse([u - 9, 176, u + 9, 198], fill=0)
    for v in (206, 214): g.line([(160, v + (v - 210) * 2), (226, v)], fill=210, width=3); g.line([(360, v + (v - 210) * 2), (294, v)], fill=210, width=3)
    return folded(over(a, np.clip(warp(d, 4, 26, 81) / 255, 0, 1) * brushed(CELL, CELL, 82, .7), '#2f2a25'), 81)


def menuboard():
    a = np.ones((CELL, CELL, 3), np.float32) * hexed('#232a27') * (.8 + .4 * noise(CELL, CELL, 120, 4, 90)[..., None]); a = write(a, [('TODAY', 'CaveatBrush-Regular', .17, .14, .7, .02)], '#e9e2cf', 91, 1.2, .6)
    for k, t in enumerate(['Soup of the day   3', 'Chili & bread   5', 'Meat loaf   7', 'Two eggs any way   4', 'Apple pie   3', 'Ask about the pie']): a = write(a, [(t, 'Kalam-Bold', .082, .32 + k * .115, .86, 0)], '#d8d2c0' if k < 5 else '#e0a03a', 92 + k, 1.2, .55)
    return a


def valley():
    """A walker's map of a valley that is nowhere in particular."""
    a = paper(95, '#dfd6b4', .7); n = noise(CELL, CELL, 170, 4, 96)
    for v in np.arange(.15, .95, .08): a = over(a, np.exp(-np.abs(n - v) / .006) * .5, '#9a7a4a')
    xs = np.linspace(0, 1, CELL); m = Image.new('L', (CELL, CELL), 0); g = ImageDraw.Draw(m); g.line([(x * CELL, (.55 + .12 * math.sin(x * 7) + .05 * math.sin(x * 19)) * CELL) for x in xs[::6]], fill=255, width=13); a = over(a, np.asarray(m) / 255, '#6b98ad')
    m = Image.new('L', (CELL, CELL), 0); g = ImageDraw.Draw(m); g.line([(x * CELL, (.47 + .12 * math.sin(x * 7 + .2) + .02 * math.sin(x * 31)) * CELL) for x in xs[::6]], fill=255, width=5); a = over(a, np.asarray(m) / 255, '#9c3a2a')
    m = Image.new('L', (CELL, CELL), 0); g = ImageDraw.Draw(m); g.ellipse([300, 170, 372, 242], outline=255, width=6); g.line([(120, 330), (330, 210)], fill=255, width=5); return folded(over(a, np.clip(warp(m, 3, 40, 97) / 255, 0, 1), '#a3231a'), 98)


PAPERS = [
    ('eyechart', eyechart), ('calendar', calendar), ('lostcat', lostcat), ('menu', menuboard),
    ('derby', lambda: notice(1, 'FISHING DERBY', ['SATURDAY, SUNUP TO NOON', 'BIGGEST STEELHEAD WINS', 'KIDS FISH FREE', '', 'SIGN UP INSIDE'], bar='#23507a')),
    ('dance', lambda: notice(2, 'BARN DANCE', ['LIVE FIDDLE & GUITAR', 'DOORS AT SEVEN', '', 'PIE BY THE SLICE'], '#e3cf9c', '#6d2418', 'Sancreek-Regular')),
    ('help', lambda: notice(3, 'HELP WANTED', ['COUNTER, WEEKENDS', 'MUST LIFT 50 POUNDS', '', 'ASK INSIDE'])),
    ('supper', lambda: notice(4, 'SUPPER', ['AT THE LODGE HALL', 'FIRST FRIDAY, SIX O\'CLOCK', '', 'BRING A DISH'], '#dcd3a8', '#2c4a3a', 'Rye-Regular')),
    ('yardsale', lambda: hand(1, ['Yard sale', 'Sat. 8 to 2', 'cash only'])),
    ('piano', lambda: hand(2, ['Piano lessons', 'all ages', 'ask for Edith'], '#d9dfe4')),
    ('backsoon', lambda: hand(3, ['Back in', 'ten minutes'], '#e6d9a4')),
    ('valley', valley),
    ('picture_lake', lambda: scene(11, '#9db9c4', '#6f8391', '#3f5647', '#7fa0aa')), ('picture_dusk', lambda: scene(23, '#c98f62', '#6b5566', '#3a3f3a', '#a27c68')),
    ('picture_river', lambda: scene(37, '#b6c3ba', '#80927f', '#4a5f43', '#93a79c')), ('picture_winter', lambda: scene(52, '#aab4be', '#8c99a6', '#56646a', '#b4c0c6')),
]
def cells(name):
    sheet = Image.new('RGB', (S, S))
    for i, (_, make) in enumerate({'boards_': BOARDS, 'papers': PAPERS}[name]): sheet.paste(small(make(), C, C), (i % 4 * C, i // 4 * C))
    sheet.save(f'{OUT}/{name}.webp', quality=86, method=6)


def tiled(draw, ground, seed, fade=.35):
    """A wallpaper: drawn three by three so its edges meet, then faded."""
    n = 512; m = Image.new('RGB', (n * 3, n * 3), tuple(int(v * 255) for v in hexed(ground)))
    for i in range(3):
        for j in range(3): draw(ImageDraw.Draw(m), i * n, j * n)
    a = np.asarray(m.filter(ImageFilter.GaussianBlur(1.1)).crop((n, n, n * 2, n * 2)).resize((S, S), Image.BICUBIC)).astype(np.float32) / 255; g = a.mean(-1, keepdims=True); a = a * (1 - fade) + (g * .7 + .16) * fade
    f = np.random.default_rng(seed).random((S, S)).astype(np.float32); f = np.asarray(Image.fromarray((f * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.2))).astype(np.float32) / 255; a = a * (.94 + .12 * (f - .5) * 4)[..., None]; return Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8))


def flowers(g, x, y):
    r = np.random.default_rng(5)
    for k in range(26):
        u, v, s = r.random() * 512, r.random() * 512, 15 + r.random() * 17; c = [(150, 88, 80), (168, 120, 88), (128, 96, 112)][k % 3]
        for q in range(5): b = q * 1.257 + k; g.ellipse([x + u + math.cos(b) * s * .6 - s * .45, y + v + math.sin(b) * s * .6 - s * .45, x + u + math.cos(b) * s * .6 + s * .45, y + v + math.sin(b) * s * .6 + s * .45], fill=c)
        g.ellipse([x + u - s * .22, y + v - s * .22, x + u + s * .22, y + v + s * .22], fill=(196, 168, 96))
        for q in (k, k + 2.4): px, py = x + u + math.cos(q) * s * 1.7, y + v + math.sin(q) * s * 1.7; g.ellipse([px - s * .42, py - s * .2, px + s * .42, py + s * .2], fill=(104, 122, 88))


def stripes(g, x, y):
    for k in range(8):
        g.rectangle([x + k * 64, y, x + k * 64 + 30, y + 512], fill=(150, 160, 150)); g.line([(x + k * 64 + 46, y), (x + k * 64 + 46, y + 512)], fill=(168, 140, 100), width=2)
        for j in range(8): u, v = x + k * 64 + 15, y + j * 64 + (32 if k % 2 else 0) + 16; g.polygon([(u, v - 9), (u + 6, v), (u, v + 9), (u - 6, v)], fill=(188, 178, 146))


def damask(g, x, y):
    for i in range(4):
        for j in range(4):
            u, v = x + i * 128 + (64 if j % 2 else 0), y + j * 128
            for s, c in ((50, (118, 82, 66)), (38, (142, 104, 80)), (22, (112, 76, 62))):
                g.polygon([(u, v - s), (u + s * .32, v - s * .3), (u + s * .8, v), (u + s * .32, v + s * .3), (u, v + s), (u - s * .32, v + s * .3), (u - s * .8, v), (u - s * .32, v - s * .3)], fill=c)
            for b in range(4): t = b * math.pi / 2 + .785; g.ellipse([u + math.cos(t) * 44 - 9, v + math.sin(t) * 44 - 9, u + math.cos(t) * 44 + 9, v + math.sin(t) * 44 + 9], fill=(136, 98, 76))


def wallpaper(k): draw, ground = [(flowers, '#cfc2a0'), (stripes, '#b9b494'), (damask, '#a08468')][k]; tiled(draw, ground, k + 1).save(f'{OUT}/paper{k + 1}.webp', quality=84, method=6)


if __name__ == '__main__':
    e = 1.5 / S
    for i, spec in enumerate(BANDS): where[spec[0]] = [f'signs{i // 8 + 1}', e, 1 - (i % 8 + 1) / 8 + e, 1 - e, 1 - (i % 8) / 8 - e]
    for name, list_ in (('boards_', BOARDS), ('papers', PAPERS)):
        for i, (id_, _) in enumerate(list_): where[id_] = [name, i % 4 / 4 + e, 1 - (i // 4 + 1) / 4 + e, (i % 4 + 1) / 4 - e, 1 - i // 4 / 4 - e]
    json.dump(where, open(NOTE, 'w', newline='\n'), separators=(',', ':'))
    with ProcessPoolExecutor(4) as pool:
        jobs = [pool.submit(cells, n) for n in ('boards_', 'papers')] + [pool.submit(bands, s) for s in range(4)] + [pool.submit(wallpaper, k) for k in range(3)]
        for j in jobs: j.result()
    print(len(where), 'pictures')
