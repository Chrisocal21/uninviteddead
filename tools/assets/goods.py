"""Paints what stands on the shelves and hangs on the walls indoors: labels, boxes, bags, book spines, posters, a tool board. All names are made up.
Two sheets: game/public/assets/buildings/photos/goods1.webp and goods2.webp, and where each picture is on them: game/src/world/goods.json.
The letters come from the same open-license fonts as the shop signs (see signs.py).
Run: python goods.py <folder with the fonts> <photos folder of the game> <goods.json>"""
import json, math, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

FONTS, OUT, NOTE = sys.argv[1:4]
S, K = 1024, 3
SLAB, ANTON, BEBAS, SCRIPT, OLEO, WIDE, RYE, GRAD, CHANGA, RANCH, LIME, FAT, TYPE, HAND, FUGAZ, BOWL = 'AlfaSlabOne-Regular Anton-Regular BebasNeue-Regular LobsterTwo-Bold OleoScript-Bold StintUltraExpanded-Regular Rye-Regular Graduate-Regular ChangaOne-Regular Ranchers-Regular Limelight-Regular AbrilFatface-Regular SpecialElite-Regular Kalam-Bold FugazOne-Regular BowlbyOneSC-Regular'.split()
fonts = {}


def font(name, size): return fonts.setdefault((name, int(size)), ImageFont.truetype(f'{FONTS}/{name}.ttf', max(6, int(size))))


def noise(w, h, cell, seed, octaves=3):
    r = np.random.default_rng(seed); out, amp, all_ = np.zeros((h, w), np.float32), 1.0, 0
    for _ in range(octaves): out += np.asarray(Image.fromarray(r.random((max(2, int(h / cell) + 2), max(2, int(w / cell) + 2))).astype(np.float32), 'F').resize((w, h), Image.BICUBIC)) * amp; all_ += amp; amp *= .55; cell = max(1.5, cell / 2.1)
    out /= all_; lo, hi = np.percentile(out, 2), np.percentile(out, 98); return np.clip((out - lo) / (hi - lo + 1e-6), 0, 1)


class Art:
    """A label, drawn in parts of its own width and height."""
    def __init__(s, w, h, ground): s.w, s.h, s.im = w * K, h * K, Image.new('RGB', (w * K, h * K), ground); s.g = ImageDraw.Draw(s.im)
    def band(s, y0, y1, c, x0=0, x1=1): s.g.rectangle([x0 * s.w, y0 * s.h, x1 * s.w, y1 * s.h], fill=c); return s
    def text(s, t, f, size, y, c, x=.5, wide=.88, turn=0, shade=None):
        """`size`: a part of the height."""
        size = size * s.h
        while size > 6 and font(f, size).getlength(t) > wide * s.w: size *= .95
        F = font(f, size); b = F.getbbox(t); tw, th = b[2] - b[0], b[3] - b[1]; one = Image.new('L', (tw + 24, th + 24), 0); ImageDraw.Draw(one).text((12 - b[0], 12 - b[1]), t, font=F, fill=255)
        if turn: one = one.rotate(turn, Image.BICUBIC, expand=True)
        at = (int(x * s.w - one.size[0] / 2), int(y * s.h - one.size[1] / 2))
        if shade: s.im.paste(shade, (at[0] + max(2, int(size * .05)), at[1] + max(2, int(size * .05))), one)
        s.im.paste(c, at, one); return s
    def oval(s, x, y, rx, ry, c, line=0, edge=None): s.g.ellipse([(x - rx) * s.w, (y * s.h - ry * s.w), (x + rx) * s.w, (y * s.h + ry * s.w)], fill=c, outline=edge, width=int(line * s.w)); return s
    def poly(s, pts, c): s.g.polygon([(x * s.w, y * s.h) for x, y in pts], fill=c); return s
    def frame(s, m, t, c): s.g.rectangle([m * s.w, m * s.w, s.w - m * s.w, s.h - m * s.w], outline=c, width=max(2, int(t * s.w))); return s
    def burst(s, x, y, r, c, n=14, dent=.72): s.g.polygon([(x * s.w + math.cos(i * math.pi / n) * r * s.w * (1 if i % 2 else dent), y * s.h + math.sin(i * math.pi / n) * r * s.w * (1 if i % 2 else dent)) for i in range(n * 2)], fill=c); return s
    def rays(s, x, y, c, n=12):
        for i in range(n): a = i * 2 * math.pi / n; s.g.polygon([(x * s.w, y * s.h)] + [(x * s.w + math.cos(a + d) * s.w * 2, y * s.h + math.sin(a + d) * s.w * 2) for d in (0, math.pi / n)], fill=c)
        return s
    def hills(s, y, c, c2, seed=1):
        r = np.random.default_rng(seed)
        for k, col in enumerate((c, c2)):
            p = [(0, 1)] + [(i / 8, y + k * .1 - r.random() * .16 * (1 if i % 2 else .3)) for i in range(9)] + [(1, 1)]; s.poly(p, col)
        return s
    def firs(s, y, c, n=7, big=.16):
        for i in range(n):
            x, h = (i + .5) / n + (.03 if i % 2 else -.02), big * (.7 + .3 * ((i * 7) % 5) / 4)
            for k in range(3): w = .045 * (k + 1.2); s.poly([(x, y - h + k * h * .24), (x - w, y - h * .45 + k * h * .24), (x + w, y - h * .45 + k * h * .24)], c)
        return s
    def small(s, y0, y1, c, rows, seed=0, x0=.12, x1=.88):
        """Words too small to read."""
        r = np.random.default_rng(seed); step = (y1 - y0) / rows
        for i in range(rows):
            x = x0
            while x < x1: w = .03 + r.random() * .09; s.band(y0 + i * step, y0 + i * step + step * .42, c, x, min(x1, x + w)); x += w + .018
        return s
    def bars(s, x, y, w, h):
        s.band(y, y + h, '#efeade', x, x + w); r = np.random.default_rng(int(x * 97 + y * 31)); u = x + .01
        while u < x + w - .012: t = .003 + r.random() * .008; s.band(y + .01, y + h - .025, '#1c1a18', u, u + t); u += t + .004 + r.random() * .006
        return s
    def done(s, seed, fade=.22, dirt=.5, warm='#d8c79a'):
        a = np.asarray(s.im).astype(np.float32) / 255; h, w = a.shape[:2]; g = a.mean(-1, keepdims=True); tone = np.array([int(warm[i:i + 2], 16) for i in (1, 3, 5)], np.float32) / 255
        a = a * (1 - fade) + (g * .62 + .3) * tone * fade * 1.15; big = noise(w, h, w * .6, seed)[..., None]; a = a * (.84 + .16 * big)
        yy, xx = np.mgrid[0:h, 0:w]; e = np.minimum(np.minimum(xx, w - 1 - xx), np.minimum(yy, h - 1 - yy)) / w; rub = np.clip(noise(w, h, w * .05, seed + 1) * .7 + np.exp(-e / .018) * .5 - .78, 0, 1)[..., None] * 3
        a = a * (1 - np.clip(rub, 0, .8)) + np.array([.72, .67, .57]) * np.clip(rub, 0, .8); spot = np.clip((noise(w, h, w * .22, seed + 2) - .72) * 5, 0, 1)[..., None] * dirt; a = a * (1 - spot * np.array([.3, .4, .52]))
        return Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)).resize((w // K, h // K), Image.LANCZOS)


def wrap(a, left):
    """Paints the same front on the left and the right half of a wrap, so a can shows it from most sides."""
    half = a.im.crop((0, 0, a.w // 2, a.h)); a.im.paste(half, (a.w // 2, 0)); return a


# ---- groceries
def cereal(name, two, ground, ink, motif, by='', w=116, h=164):
    def make(i):
        a = Art(w, h, ground); motif(a); a.text(by or 'BIRCHWOOD', GRAD, .05, .07, ink).text(name, BOWL, .17, .2, ink, shade='#00000055'[:7]).text(two, SCRIPT, .12, .33, ink).band(.93, 1, ink).text('NET WT 14 OZ', BEBAS, .045, .965, ground); return a
    return make


def bowl(a, c='#f3ead2'): a.oval(.5, .72, .34, .1, c).poly([(.16, .72), (.84, .72), (.7, .9), (.3, .9)], c).oval(.5, .72, .29, .075, '#d9a24a'); r = np.random.default_rng(3); [a.oval(.28 + r.random() * .44, .71 + r.random() * .03, .035, .025, ['#c07f2e', '#e8bd6a', '#a96a24'][k % 3]) for k in range(26)]; return a


def can(name, two, ground, band_, ink, motif=None, w=236, h=106):
    def make(i):
        a = Art(w, h, ground).band(0, .1, band_).band(.9, 1, band_).band(.32, .66, band_, 0, 1); a.text(two, BEBAS, .15, .21, ink, .25, .4).text(name, SLAB, .27, .49, ground, .25, .44)
        if motif: motif(a, .25, .79)
        return wrap(a, 0)
    return make


def dots(c): return lambda a, x, y: [a.oval(x + (k - 2) * .045, y, .02, .02, c) for k in range(5)]


def bottle(name, two, ground, ink, w=184, h=92, f=RYE):
    def make(i): a = Art(w, h, ground).band(.04, .07, ink).band(.93, .96, ink); a.text(name, f, .34, .4, ink, .25, .42).text(two, BEBAS, .17, .7, ink, .25, .4); return wrap(a, 0)
    return make


def bag(name, two, ground, ink, w=122, h=172, f=SLAB, draw=None):
    def make(i): a = Art(w, h, ground); a.band(0, .07, ink).band(.94, 1, ink); (draw or (lambda q: q.oval(.5, .62, .3, .3, ink).oval(.5, .62, .27, .27, ground)))(a); a.text(name, f, .16, .22, ink).text(two, BEBAS, .1, .35, ink).small(.84, .92, ink, 2, i); return a
    return make


def grain(a): [a.poly([(.5 + d * .1, .78), (.5 + d * .13 - .02, .5), (.5 + d * .13 + .02, .5)], '#8a5a22') for d in (-1, 0, 1)]; [a.oval(.5 + d * .13 + s * .035, .5 + k * .045, .022, .03, '#b98235') for d in (-1, 0, 1) for k in range(4) for s in (-1, 1)]
def paw(a): a.oval(.5, .68, .14, .11, '#f0e2c0'); [a.oval(.5 + x, .56 + abs(x) * .16, .05, .065, '#f0e2c0') for x in (-.17, -.06, .06, .17)]
def flame(a): a.poly([(.5, .45), (.66, .66), (.6, .82), (.4, .82), (.34, .66)], '#d9641e').poly([(.5, .58), (.58, .72), (.55, .82), (.45, .82), (.42, .72)], '#f2c14a')
def fish(a, x, y): a.oval(x, y, .06, .026, '#dfe6e2').poly([(x + .05, y), (x + .085, y - .06), (x + .085, y + .06)], '#dfe6e2')


ONE = [
    ('box_oats', 116, 164, cereal('OATS', 'rolled', '#e7dcbb', '#7a2f1f', lambda a: (a.oval(.5, .68, .36, .36, '#c9823a'), bowl(a)))),
    ('box_flakes', 116, 164, cereal('FLAKES', 'golden', '#28536b', '#f3e7c4', lambda a: (a.hills(.5, '#e9eef0', '#b9cad3', 4), bowl(a)), 'SNOWLINE')),
    ('box_puffs', 116, 164, cereal('PUFFS', 'honey', '#e3a92f', '#5b2413', lambda a: (a.rays(.5, .66, '#edbf58'), bowl(a)), 'MOONRISE')),
    ('box_pancake', 116, 164, cereal('PANCAKES', "logger's", '#a8322a', '#f4e6c2', lambda a: (a.firs(.62, '#7d211c', 6, .2), [a.oval(.5, .84 - k * .035, .3, .07, ['#c98a3c', '#e2b064'][k % 2]) for k in range(6)], a.poly([(.44, .64), (.56, .64), (.56, .68), (.44, .68)], '#f6e39a')), 'THREE MILLS')),
    ('box_soap', 116, 164, cereal('WASH', 'glacier', '#1f63a0', '#f5f2e4', lambda a: (a.burst(.5, .68, .36, '#f0c43a', 16), a.poly([(.5, .5), (.62, .7), (.38, .7)], '#e8f0f2'), a.oval(.5, .74, .12, .12, '#9fd0e4')), 'BLUE')),
    ('box_soapflakes', 116, 164, cereal('SOAP', 'sparrow', '#e9d6d2', '#7b2742', lambda a: (a.oval(.5, .68, .33, .33, '#f7f1e6'), a.oval(.5, .68, .16, .09, '#8c5a44'), a.poly([(.36, .68), (.2, .62), (.3, .7)], '#6c4031'), a.oval(.63, .645, .06, .05, '#8c5a44')), 'PURE')),
    ('box_dog', 116, 164, cereal('GOOD DOG', 'biscuits', '#2f6b3d', '#f4e8c6', paw, 'EVERYDAY')),
    ('box_noodles', 100, 150, cereal('ELBOWS', 'egg noodle', '#1f4f7c', '#f2d15c', lambda a: [a.oval(.2 + (k % 5) * .15, .55 + (k // 5) * .09, .055, .04, None, .022, '#e8c46a') for k in range(20)], 'BELLORNO', 100, 150)),
    ('box_crackers', 164, 104, lambda i: Art(164, 104, '#c23b2b').oval(.5, .52, .47, .28, '#f3e3b9').text('MILLPOND', GRAD, .13, .3, '#7d2219').text('CRACKERS', SLAB, .3, .53, '#7d2219', wide=.8).text('SALTED', BEBAS, .13, .74, '#7d2219').band(.9, 1, '#7d2219')),
    ('box_tea', 104, 78, lambda i: Art(104, 78, '#2e5d46').frame(.05, .012, '#d9c07a').text('BLACK TEA', RYE, .3, .42, '#ecdca6').text('48 BAGS', BEBAS, .16, .72, '#d9c07a')),
    ('box_salt', 116, 116, lambda i: Art(116, 116, '#26406e').oval(.5, .5, .4, .4, '#efe9d8').text('SALT', SLAB, .34, .48, '#26406e').text('IODIZED', BEBAS, .13, .7, '#a43427')),
    ('bag_flour', 122, 172, bag('FLOUR', 'THREE MILLS', '#ece2c8', '#2d4f7d', draw=grain)), ('bag_sugar', 116, 150, bag('SUGAR', 'FINE CANE', '#efe8d8', '#b0322a', 116, 150)), ('bag_rice', 122, 172, bag('RICE', 'LONG GRAIN', '#d9c07e', '#5a2415', draw=grain)),
    ('bag_dog', 140, 200, bag('GOOD DOG', 'CHOW 20 LB', '#a5402c', '#f4e4bc', 140, 200, BOWL, paw)), ('bag_coal', 140, 200, bag('CHARCOAL', 'QUICK LIGHT', '#26272b', '#e2b23e', 140, 200, ANTON, flame)), ('bag_chips', 122, 160, bag('CHIPS', 'KETTLE CUT', '#e2b22f', '#a12a1e', 122, 160, BOWL, lambda a: [a.oval(.3 + (k % 4) * .14, .56 + (k // 4) * .08, .1, .07, ['#f0d27c', '#d9a53f'][k % 2], .008, '#b57f2a') for k in range(12)])),
    ('can_soup', 236, 106, can('TOMATO', 'TANDRY SOUP', '#f1e7cf', '#b5281f', '#8c1d16', lambda a, x, y: a.oval(x, y, .028, .028, '#cf3a28'))), ('can_corn', 236, 106, can('CORN', 'SWEET CREAM', '#f2d565', '#2f6a35', '#2c5a2c', dots('#e8a925'))), ('can_peas', 236, 106, can('PEAS', 'EARLY JUNE', '#dfe6c4', '#2c6b46', '#24563a', dots('#5c9a3d'))),
    ('can_peach', 236, 106, can('PEACHES', 'IN SYRUP', '#f4d9b0', '#c8622a', '#8e3c17', dots('#e8973a'))), ('can_chili', 236, 106, can('CHILI', 'HOT WITH BEANS', '#f0d9a4', '#7a1f17', '#6b1a12', dots('#9c3a22'))), ('can_stew', 236, 106, can('BEEF STEW', 'CAMP STYLE', '#e4d5b0', '#5a3a22', '#4a2d18')),
    ('can_coffee', 256, 130, lambda i: wrap(Art(256, 130, '#1e3a4c').band(0, .08, '#c9a24a').band(.92, 1, '#c9a24a').oval(.25, .5, .19, .17, '#e9dcb4').text('NIGHT SHIFT', RYE, .19, .42, '#5a2a17', .25, .33).text('COFFEE', SLAB, .19, .62, '#5a2a17', .25, .3), 0)),
    ('can_fish', 236, 62, lambda i: wrap(fish_can(), 0)), ('can_lemon', 176, 110, can('LEMON', 'FIZZ', '#f0dc58', '#3f8a4a', '#2f6b39', None, 176, 110)), ('can_root', 176, 110, can('ROOT BEER', 'OLD RIVER', '#e6cf9c', '#5b2b16', '#5b2b16', None, 176, 110)), ('can_beer', 176, 110, can('LAGER', 'SAWYER', '#e9e2cc', '#274a7a', '#b0322a', None, 176, 110)),
    ('jug_syrup', 184, 92, bottle('Syrup', 'MAPLE FLAVOR', '#d99b45', '#4a2110', f=OLEO)), ('jug_vinegar', 184, 92, bottle('VINEGAR', 'WHITE DISTILLED', '#eef0e6', '#2a4a78', f=SLAB)), ('jug_water', 184, 92, bottle('Spring Water', 'STILL', '#a8d0e2', '#1d4d7c', f=OLEO)),
    ('jug_soap', 184, 92, bottle('SKY', 'DISH SOAP', '#2f7fb8', '#f4f2e2', f=BOWL)), ('jug_ketchup', 184, 92, bottle('KETCHUP', 'TANDRY', '#b32a1e', '#f5e9cc', f=SLAB)), ('jug_mustard', 184, 92, bottle('MUSTARD', 'YELLOW', '#ecc02f', '#7a2a16', f=SLAB)), ('jug_rye', 184, 92, bottle('Old Sawyer', 'STRAIGHT RYE', '#1e1c1a', '#d9b45a', f=RYE)), ('jug_gin', 184, 92, bottle('Juniper', 'DRY GIN', '#dfe9e2', '#1f5a44', f=OLEO)), ('jug_plum', 184, 92, bottle('Plum Brandy', 'VALLEY MADE', '#ead9c0', '#5a1f3c', f=OLEO)),
    ('pack_tissue', 164, 116, lambda i: Art(164, 116, '#e6eef0').hills(.7, '#8fb6a2', '#6a9a84', 9).text('SOFT PINE', CHANGA, .27, .33, '#28618a').text('12 ROLLS TISSUE', BEBAS, .14, .55, '#28618a')), ('pack_towel', 116, 150, lambda i: Art(116, 150, '#f0ead8').rays(.5, .6, '#f4dfa8').text('TOWELS', BOWL, .18, .24, '#c2452a').text('TWO PLY', BEBAS, .11, .4, '#28618a').oval(.5, .72, .2, .2, '#9ac3d6')),
]
def fish_can(): a = Art(236, 62, '#2b5d86').band(0, .12, '#e8d28a').band(.88, 1, '#e8d28a'); fish(a, .1, .5); a.text('TUNA', SLAB, .5, .5, '#f3ead0', .29, .24); return a


# ---- hardware, medicine, paper
def paint_can(color, name): return lambda i: wrap(Art(256, 112, '#efe8d4').band(0, .3, '#2a3a44').text('HOLLOW CREEK', GRAD, .15, .16, '#efe8d4', .25, .44).band(.36, .72, color, .03, .47).text(name, ANTON, .2, .54, '#f6f0de', .25, .38, shade='#222222').text('EXTERIOR  ONE GALLON', BEBAS, .12, .84, '#2a3a44', .25, .42), 0)


def pills(name, two, ground, ink, w=112, h=64): return lambda i: Art(w, h, '#f1efe6').band(0, .2, ground).band(.86, 1, ground).text(name, ANTON, .38, .46, ink, wide=.86).text(two, BEBAS, .17, .72, ink)


def spines(seed, h, colors, tall):
    def make(i):
        w = 508; a = Art(w, h, '#17120e'); r = np.random.default_rng(seed); x = 0; fs = [SLAB, BEBAS, FAT, GRAD, OLEO, TYPE, RYE]; words = 'RIVER STONE WINTER CEDAR NIGHT ROAD GARDEN HARBOR ORCHARD LANTERN MOUNTAIN SALMON THE COOK LETTERS ENGINE WOLF RAIN ATLAS KNOTS WEAVING BIRDS TREES STORIES LAKE FERRY'.split()
        while x < .995:
            t = (.018 + r.random() * .03) * (1.35 if tall else 1); up = (0 if tall else r.random() * .22); c = colors[r.integers(len(colors))]
            if r.random() < .05: x += t * .8; continue
            a.band(up, 1, c, x, min(1, x + t - .0015)); ink = ['#e9d9a8', '#f1ead6', '#d9b45a'][r.integers(3)] if sum(int(c[k:k + 2], 16) for k in (1, 3, 5)) < 380 else '#3a2418'
            for y in (.08, .86): a.band(up + (1 - up) * y, up + (1 - up) * (y + .018), ink, x + .002, x + t - .0035)
            word = ' '.join(words[r.integers(len(words))] for _ in range(1 + int(r.random() < .5))); f = fs[r.integers(len(fs))]; s = t * a.w * .62
            while s > 7 and font(f, s).getlength(word) > a.h * (1 - up) * .66: s *= .93
            F = font(f, s); b = F.getbbox(word); one = Image.new('L', (b[2] - b[0] + 6, b[3] - b[1] + 6), 0); ImageDraw.Draw(one).text((3 - b[0], 3 - b[1]), word, font=F, fill=255); one = one.rotate(-90, expand=True); a.im.paste(ink, (int((x + t / 2) * a.w - one.size[0] / 2), int((up + (1 - up) * .47) * a.h - one.size[1] / 2)), one)
            a.band(up, 1, '#00000000'[:7] if False else tuple(max(0, int(int(c[k:k + 2], 16) * .55)) for k in (1, 3, 5)), x, x + .0022); x += t
        return a
    return make


OLD = ['#5a2a1c', '#2e4636', '#26364f', '#7a5a2e', '#8c2f24', '#3b2b24', '#6b6248', '#4a2340', '#1f2a2c', '#a07c44']; BRIGHT = ['#b8402e', '#e0c052', '#2f6c8c', '#e8e2d0', '#3f7a4c', '#c9702c', '#6d4a86', '#20262c', '#d9d2ba', '#8c1f2c']


def cover(name, ground, ink, art, foot): return lambda i: art(Art(98, 130, ground)).text(name, ANTON, .17, .12, ink, wide=.92).text(foot, BEBAS, .08, .93, ink).small(.8, .88, ink, 2, i, .1, .7)


def poster(name, top, foot, ground, ink, art): return lambda i: art(Art(166, 244, ground)).text(top, OLEO, .055, .075, ink).text(name[0], FAT, .15, .68, ink, wide=.9, shade='#17120e').text(name[1], FAT, .15, .8, ink, wide=.9, shade='#17120e').small(.89, .96, ink, 3, i)


def tools_board(i):
    """Where each tool hung, painted on the board: most of them are gone."""
    a = Art(332, 236, '#b99a68'); r = np.random.default_rng(8)
    for x in range(44):
        for y in range(31): a.oval((x + .5) / 44, (y + .5) / 31, .0032, .0032, '#5a4526')
    ink = '#7d2c20'
    def hammer(x, y, s): a.poly([(x, y), (x + .02 * s, y), (x + .02 * s, y + .3 * s), (x, y + .3 * s)], ink).poly([(x - .045 * s, y - .05 * s), (x + .05 * s, y - .05 * s), (x + .05 * s, y + .02 * s), (x - .045 * s, y + .02 * s)], ink)
    def wrench(x, y, s): a.poly([(x, y), (x + .022 * s, y), (x + .022 * s, y + .3 * s), (x, y + .3 * s)], ink).oval(x + .011 * s, y, .032 * s, .032 * s, ink).oval(x + .011 * s, y - .035 * s, .016 * s, .02 * s, '#b99a68').oval(x + .011 * s, y + .31 * s, .026 * s, .026 * s, ink).oval(x + .011 * s, y + .31 * s, .012 * s, .012 * s, '#b99a68')
    def driver(x, y, s): a.poly([(x, y), (x + .026 * s, y), (x + .026 * s, y + .12 * s), (x, y + .12 * s)], ink).poly([(x + .009 * s, y + .1 * s), (x + .017 * s, y + .1 * s), (x + .017 * s, y + .3 * s), (x + .009 * s, y + .3 * s)], ink)
    def saw(x, y, s): a.poly([(x, y), (x + .08 * s, y - .02 * s), (x + .1 * s, y + .12 * s), (x + .02 * s, y + .14 * s)], ink).poly([(x + .09 * s, y), (x + .36 * s, y + .07 * s), (x + .36 * s, y + .1 * s), (x + .1 * s, y + .12 * s)], ink)
    for k in range(3): hammer(.08 + k * .09, .12, 1 - k * .1)
    for k in range(6): wrench(.38 + k * .055, .14, 1 - k * .1)
    for k in range(5): driver(.74 + k * .045, .1, .95 - k * .08)
    saw(.06, .62, 1); saw(.06, .82, .8); [a.oval(.52 + k * .075, .74, .03 - k * .003, .03 - k * .003, None, .006, ink) for k in range(5)]; a.poly([(.55, .86), (.86, .86), (.86, .89), (.55, .89)], ink); return a


def cork(i):
    a = Art(248, 172, '#a9804c'); r = np.random.default_rng(12)
    for _ in range(900): a.oval(r.random(), r.random(), .003, .003, ['#8a6436', '#c39a62'][r.integers(2)])
    for x, y, w, h, c, t in ((.06, .08, .2, .4, '#efe6cc', 'RENT'), (.3, .1, .22, .3, '#d9e2e6', 'FOR SALE'), (.58, .06, .16, .36, '#f0d98c', 'LOST'), (.78, .12, .17, .44, '#efe6cc', 'NOTICE'), (.1, .56, .26, .34, '#e8c9b8', 'CHOIR'), (.42, .5, .28, .4, '#efe9d6', 'ROTA'), (.76, .64, .16, .26, '#cfe0c4', 'EGGS')):
        a.band(y, y + h, c, x, x + w).text(t, ANTON, .07, y + .07, '#3a2a22', x + w / 2, w * .8).small(y + .14, y + h - .03, '#6a5a4c', max(2, int(h * 12)), int(x * 99), x + .02, x + w - .02).oval(x + w / 2, y + .015, .008, .008, '#b3261c')
    return a.frame(.0, .02, '#5a3a20')


def sale(lines, ground, ink, w, h, f=ANTON, first=.3):
    def make(i):
        a = Art(w, h, ground).frame(.03, .012, ink); n = len(lines)
        for k, t in enumerate(lines): a.text(t, f if k == 0 else BEBAS, first if k == 0 else .16, (.24 if n > 1 else .5) + (k * (.62 / max(1, n - 1)) if k else 0), ink, wide=.84)
        return a
    return make


def seeds(name, c, c2): return lambda i: Art(64, 88, '#efe5c8').band(0, .24, '#2f5a35').text(name, SLAB, .15, .125, '#f2e6bf', wide=.88).oval(.38, .55, .2, .2, c).oval(.62, .6, .2, .2, c).oval(.5, .72, .2, .16, c).poly([(.5, .5), (.3, .32), (.46, .38), (.5, .28), (.55, .38), (.7, .32)], c2)


def price_list(i):
    a = Art(136, 184, '#1f3a4a').frame(.04, .012, '#e8d9ae').text('PRICES', RYE, .13, .13, '#e8d9ae')
    for k, (n, p) in enumerate((('HAIRCUT', '9'), ('KIDS', '7'), ('BEARD TRIM', '5'), ('SHAVE', '6'), ('FLAT TOP', '10'), ('ADVICE', 'FREE'))): y = .28 + k * .115; a.text(n, BEBAS, .075, y, '#f0e6c8', .36, .52).text(p, BEBAS, .075, y, '#e0b04a', .8, .24)
    return a


def bread(i):
    a = Art(172, 124, '#23292a').frame(.0, .03, '#6b4a2a').text("Today's Bread", OLEO, .2, .2, '#e9e4d2')
    for k, (n, p) in enumerate((('sourdough', '4.50'), ('rye', '4.00'), ('cinnamon rolls', '2.25'), ('pie, by the slice', '3.00'))): a.text(n, HAND, .11, .42 + k * .14, ['#e9e4d2', '#d8e2c0'][k % 2], .38, .55).text(p, HAND, .11, .42 + k * .14, '#e9c88a', .8, .24)
    return a


TWO = [
    ('spines_old', 508, 104, spines(4, 104, OLD, True)), ('spines_mixed', 508, 104, spines(9, 104, OLD + BRIGHT, False)), ('spines_video', 508, 104, spines(15, 104, BRIGHT, True)), ('paint_white', 256, 112, paint_can('#8c98a0', 'CANVAS WHITE')), ('paint_red', 256, 112, paint_can('#8c2a1e', 'BARN RED')), ('paint_green', 256, 112, paint_can('#2f5a3a', 'PINE GREEN')),
    ('poster_ferry', 166, 244, poster(('THE LAST', 'FERRY'), 'She missed it by a minute', '', '#1c3550', '#f0dfae', lambda a: a.oval(.68, .24, .15, .15, '#f0d79a').band(.46, 1, '#132638').poly([(.18, .46), (.72, .46), (.66, .54), (.24, .54)], '#0b1622').poly([(.34, .46), (.34, .38), (.56, .38), (.56, .46)], '#e8dcc0').poly([(.42, .38), (.42, .3), (.49, .3), (.49, .38)], '#a5321f'))),
    ('poster_ridge', 166, 244, poster(('SHADOW ON', 'THE RIDGE'), 'Somebody is still up there', '', '#b5551f', '#f6e7bd', lambda a: a.oval(.5, .3, .24, .24, '#f0c05a').hills(.52, '#5a2413', '#2a120c', 6).poly([(.47, .43), (.53, .43), (.545, .56), (.455, .56)], '#17120e').oval(.5, .415, .028, .028, '#17120e'))),
    ('poster_mill', 166, 244, poster(('MIDNIGHT', 'AT THE MILL'), 'Do not bring a lantern', '', '#1d1a24', '#d9e0c0', lambda a: a.oval(.74, .18, .09, .09, '#d9e0c0').firs(.6, '#0c0d12', 8, .22).poly([(.24, .6), (.24, .36), (.42, .26), (.6, .36), (.6, .6)], '#34303c').band(.42, .48, '#e7c04a', .37, .46))),
    ('tool_board', 332, 236, tools_board), ('cork', 248, 172, cork), ('prices', 136, 184, price_list), ('bread', 172, 124, bread),
    ('oil', 92, 134, lambda i: Art(92, 134, '#e0b22c').band(.3, .72, '#1c1d20').text('IRONWOOD', ANTON, .15, .17, '#1c1d20').text('10W-30', SLAB, .19, .5, '#e0b22c').text('MOTOR OIL', BEBAS, .1, .84, '#1c1d20')), ('coolant', 92, 134, lambda i: Art(92, 134, '#2f7a5a').rays(.5, .5, '#3a8c69').text('COOLANT', ANTON, .17, .3, '#f0ead2').text('-34', SLAB, .22, .56, '#f0ead2').text('PREMIXED', BEBAS, .1, .84, '#f0ead2')),
    ('nails_a', 112, 80, sale(['NAILS', '16 PENNY  1 LB'], '#b98a4a', '#3a1f10', 112, 80, SLAB, .4)), ('nails_b', 112, 80, sale(['SCREWS', '2 INCH  100'], '#d8d2c0', '#27486e', 112, 80, SLAB, .4)), ('bulb', 80, 80, lambda i: Art(80, 80, '#e9c83f').oval(.5, .42, .2, .2, '#f7f0d8').poly([(.42, .58), (.58, .58), (.56, .74), (.44, .74)], '#8a8a86').text('60 W', ANTON, .17, .87, '#2a2622')), ('cells_d', 72, 108, lambda i: Art(72, 108, '#22252a').band(.62, 1, '#c2772a').text('LONG', BEBAS, .16, .16, '#f0ead2').text('LIFE', BEBAS, .16, .32, '#f0ead2').text('D CELL', ANTON, .15, .8, '#22252a')),
    ('shells_red', 124, 82, lambda i: Art(124, 82, '#8c2318').band(.66, 1, '#e4d6b0').text('12 GAUGE', SLAB, .32, .34, '#f0dfae').text('25 SHELLS  2 3/4', BEBAS, .19, .82, '#5a1a12')), ('rounds_box', 100, 66, lambda i: Art(100, 66, '#2c5238').band(.62, 1, '#e4d6b0').text('PISTOL', SLAB, .34, .32, '#f0dfae').text('50 ROUNDS', BEBAS, .22, .8, '#23402c')),
    ('med_aspirin', 112, 64, pills('ASPIRIN', '100 TABLETS', '#b3261c', '#26354f')), ('med_cold', 112, 64, pills('COLD & FLU', 'DAYTIME', '#d97a1e', '#8a3c12')), ('med_bands', 112, 64, pills('BANDAGES', 'ASSORTED 40', '#c22f24', '#a5241a')), ('med_vit', 112, 64, pills('VITAMIN C', '500 MG', '#e2a21f', '#b5581a')), ('med_gauze', 112, 64, pills('GAUZE', 'STERILE PADS', '#2b6a94', '#1f4f72')), ('med_drops', 112, 64, pills('COUGH DROPS', 'CHERRY', '#7a1f3a', '#7a1f3a')), ('med_rx', 148, 60, lambda i: wrap(Art(148, 60, '#efeade').band(0, .22, '#2b6a5a').text('Rx', FAT, .4, .5, '#2b2b2b', .1, .14).small(.34, .9, '#4a4a48', 4, 3, .2, .48), 0)),
    ('mag_angler', 98, 130, cover('ANGLER', '#2f6c8c', '#f4ecd0', lambda a: (a.band(.5, 1, '#1d4a64'), fish_big(a))[1], 'TROUT BY THE MONTH')), ('mag_timber', 98, 130, cover('TIMBER', '#3f5a35', '#f0e2b4', lambda a: a.hills(.5, '#5d7a4a', '#2c4426', 3).firs(.8, '#1c2f1a', 6, .34), 'SAWS TESTED')), ('mag_kitchen', 98, 130, cover('KITCHEN', '#c9563a', '#f8ecd0', lambda a: a.oval(.5, .52, .33, .33, '#f2e8d4').oval(.5, .52, .22, .22, '#d9973f').oval(.5, .52, .13, .13, '#8c3a1c'), '40 PIES')), ('mag_engine', 98, 130, cover('ENGINE', '#d9b23a', '#2a1a14', lambda a: a.poly([(.1, .62), (.24, .5), (.42, .44), (.66, .46), (.8, .55), (.92, .58), (.92, .68), (.1, .68)], '#a5281c').oval(.28, .69, .08, .08, '#1c1a18').oval(.74, .69, .08, .08, '#1c1a18'), 'BUILD IT YOURSELF')),
    ('shoe_end', 116, 64, lambda i: Art(116, 64, '#a9733c').band(.0, .18, '#5a3015').text('WORK BOOT', ANTON, .3, .4, '#f0e0b4').text('SIZE 10  BROWN', BEBAS, .2, .74, '#3a1d0c')), ('sign_staff', 128, 52, sale(['EMPLOYEES ONLY'], '#e9e2cc', '#8c231a', 128, 52)), ('sign_smoke', 116, 60, sale(['NO SMOKING'], '#b3261c', '#f4ecd6', 116, 60)), ('sign_wc', 116, 48, sale(['RESTROOM'], '#2d3f52', '#efe6cc', 116, 48, GRAD, .4)), ('sign_exit', 96, 44, sale(['EXIT'], '#efe8d6', '#a5241a', 96, 44, ANTON, .6)), ('sign_broke', 116, 60, lambda i: Art(116, 60, '#ecd98c').text('OUT OF ORDER', HAND, .34, .5, '#2a2622', turn=2)),
    ('wash_rules', 124, 168, lambda i: Art(124, 168, '#e4ecec').band(0, .18, '#2f6c7c').text('HOW TO WASH', ANTON, .1, .09, '#f0f4ee').small(.26, .9, '#2f4a54', 12, 6).oval(.18, .3, .05, .05, '#c2452a')), ('sign_save', 168, 122, lambda i: Art(168, 122, '#2f4a3c').oval(.8, .6, .15, .15, '#d9b45a').text('$', FAT, .3, .6, '#2f4a3c', .8, .2).text('Save a little', OLEO, .2, .3, '#efe2b4', .38, .66).text('EVERY WEEK', GRAD, .15, .55, '#efe2b4', .36, .6)), ('sign_popcorn', 172, 64, lambda i: Art(172, 64, '#a5241a').text('POPCORN', LIME, .62, .52, '#f4dc8c')), ('sign_ticket', 172, 64, lambda i: Art(172, 64, '#e8d294').frame(.02, .012, '#5a1f24').text('ADMIT ONE  4.00', SLAB, .4, .52, '#5a1f24')),
    ('seed_corn', 64, 88, seeds('CORN', '#e8bd3a', '#4c7a34')), ('seed_beet', 64, 88, seeds('BEETS', '#8c2444', '#3f6a34')), ('seed_tomato', 64, 88, seeds('TOMATO', '#c9382a', '#3f6a34')), ('seed_squash', 64, 88, seeds('SQUASH', '#d98a2a', '#4c7a34')),
    ('trail_map', 176, 128, lambda i: trail()), ('floor_sale', 128, 92, sale(['SALE', 'HALF PRICE'], '#f0d23c', '#a5241a', 128, 92, BOWL, .42)),
]
def fish_big(a): a.oval(.5, .6, .33, .13, '#c9d2c4').poly([(.78, .6), (.95, .5), (.95, .7)], '#a8b4a4').oval(.3, .585, .022, .022, '#1c1a18'); [a.oval(.4 + k * .06, .57 + (k % 3) * .02, .012, .012, '#6a5a44') for k in range(7)]; return a
def trail():
    a = Art(176, 128, '#dcd3ae'); r = np.random.default_rng(2)
    for k in range(9): a.oval(.3 + .02 * k, .42 + .01 * k, .3 - k * .03, .22 - k * .022, None, .003, '#a8966a')
    for k in range(6): a.oval(.8, .7, .17 - k * .025, .15 - k * .022, None, .003, '#a8966a')
    p = [(0, .8), (.2, .72), (.34, .78), (.5, .66), (.66, .7), (.82, .52), (1, .5)]; a.g.line([(x * a.w, y * a.h) for x, y in p], fill='#5a8aa8', width=11); q = [(.08, .2), (.2, .36), (.36, .4), (.48, .54), (.62, .5), (.74, .3), (.92, .24)]
    for (x0, y0), (x1, y1) in zip(q, q[1:]):
        for t in range(6): a.oval(x0 + (x1 - x0) * t / 6, y0 + (y1 - y0) * t / 6, .006, .006, '#a5321f')
    return a.text('TRAILS', RYE, .14, .11, '#3a2a1c', .2, .34).frame(0, .02, '#6b4a2a')


class Sheet:
    def __init__(s, name): s.name, s.im, s.down, s.n, s.area = name, Image.new('RGB', (S, S), '#8a8274'), np.zeros(S, int), 0, 0
    def add(s, id_, w, h, make, where):
        """Where it lies highest on the sheet. False if there is no room."""
        y, x = min((int(s.down[x:x + w].max()), x) for x in range(0, S - w + 1, 2))
        if y + h > S: return False
        a = make(s.n); assert a.im.size == (w * K, h * K), (id_, a.im.size, w * K, h * K); s.im.paste(a.done(100 + s.n * 7 + ord(s.name[-1])), (x, y)); e = 1.5
        where[id_] = [s.name, *[round(v, 6) for v in ((x + e) / S, 1 - (y + h - e) / S, (x + w - e) / S, 1 - (y + e) / S)]]; s.down[x:x + w] = y + h; s.n += 1; s.area += w * h; return True


where, one, two = {}, Sheet('goods1'), Sheet('goods2'); tall = lambda q: (-q[2], -q[1])
for id_, w, h, make in sorted(ONE, key=tall): assert one.add(id_, w, h, make, where), f'no room for {id_}'
for id_, w, h, make in sorted(TWO, key=tall): assert two.add(id_, w, h, make, where) or one.add(id_, w, h, make, where), f'no room for {id_}'
for s in (one, two): s.im.save(f'{OUT}/{s.name}.webp', quality=88, method=6); print(s.name, s.n, 'pictures,', f'{s.area / S / S:.0%} full, down to {s.down.max()}')
json.dump(where, open(NOTE, 'w', newline='\n'), separators=(',', ':'))
