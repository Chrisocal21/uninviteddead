"""Paints what people wrote on the town in 2019: spray paint on streets, walls and doors, and the notices they put up. One picture with see-through edges: game/public/assets/buildings/marks.webp, and where each one is on it: game/src/world/marks.json.
Everything is made up here. The printed letters are Roboto Condensed (Apache 2.0, already in the game; cut up for the stencils), all the others are drawn stroke by stroke.
The paint is white here: which color it is follows from what it is on (marks.ts).
What is painted here is how it looked in 2019, a little hurried. What eighteen years did to it follows from its age in the game (marksView.ts).
Run: python tools/assets/marks.py"""
import json, math
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

GAME = Path(__file__).resolve().parents[2] / 'game'
S, X = 2048, 2                         # the picture, and how much bigger it is painted
FONT = GAME / 'public/assets/fonts/roboto-condensed.woff2'
sheet, where = np.zeros((S, S, 4), np.float32), {}
PAINT = (.97, .97, .97)


def noise(w, h, cell, seed, octaves=4):
    r, out, amp, all_ = np.random.default_rng(seed), np.zeros((h, w), np.float32), 1.0, 0
    for _ in range(octaves):
        g = Image.fromarray(r.random((max(2, int(h / cell) + 2), max(2, int(w / cell) + 2))).astype(np.float32), 'F').resize((w, h), Image.BICUBIC); out += np.asarray(g) * amp; all_ += amp; amp *= .55; cell = max(1.2, cell / 2.1)
    out /= all_; lo, hi = np.percentile(out, 1), np.percentile(out, 99); return np.clip((out - lo) / (hi - lo + 1e-6), 0, 1)


# ---- letters out of strokes, in a box 1 wide and 1 high, y down ----
def arc(cx, cy, rx, ry, a, b, n=10): return [(cx + rx * math.cos(math.radians(a + (b - a) * i / n)), cy + ry * math.sin(math.radians(a + (b - a) * i / n))) for i in range(n + 1)]
L = {
    'A': [[(0, 1), (.5, 0), (1, 1)], [(.18, .66), (.84, .64)]], 'B': [[(0, 0), (0, 1)], [(0, 0), (.6, .03), (.8, .22), (.62, .45), (0, .48)], [(0, .48), (.75, .52), (.95, .76), (.7, .98), (0, 1)]],
    'C': [arc(.55, .5, .52, .5, -50, -310)], 'D': [[(0, 0), (0, 1)], [(0, 0), (.6, .06), (.95, .5), (.6, .94), (0, 1)]], 'E': [[(.9, 0), (0, 0), (0, 1), (.92, 1)], [(0, .49), (.7, .48)]],
    'F': [[(.92, 0), (0, .02), (0, 1)], [(0, .5), (.7, .47)]], 'G': [arc(.55, .5, .52, .5, -45, -325) + [(.98, .56), (.6, .56)]], 'H': [[(0, 0), (0, 1)], [(.95, 0), (.95, 1)], [(0, .52), (.95, .48)]],
    'I': [[(.5, 0), (.5, 1)]], 'J': [[(.8, 0), (.8, .75), (.5, 1), (.1, .8)]], 'K': [[(0, 0), (0, 1)], [(.9, 0), (0, .56)], [(.3, .4), (.95, 1)]], 'L': [[(0, 0), (0, 1), (.9, .98)]],
    'M': [[(0, 1), (.08, 0), (.5, .7), (.92, 0), (1, 1)]], 'N': [[(0, 1), (0, 0), (.95, 1), (.95, 0)]], 'O': [arc(.5, .5, .5, .5, -80, 285, 16)], 'P': [[(0, 1), (0, 0), (.7, .03), (.9, .27), (.68, .52), (0, .54)]],
    'Q': [arc(.5, .5, .5, .5, -80, 285, 16), [(.6, .7), (1, 1.05)]], 'R': [[(0, 1), (0, 0), (.7, .03), (.88, .26), (.66, .5), (0, .52)], [(.4, .52), (.95, 1)]], 'S': [[(.88, .12), (.5, 0), (.1, .14), (.14, .38), (.8, .58), (.92, .82), (.5, 1), (.04, .86)]],
    'T': [[(0, .02), (1, 0)], [(.5, 0), (.5, 1)]], 'U': [[(0, 0), (.02, .72), (.3, 1), (.7, 1), (.95, .72), (.95, 0)]], 'V': [[(0, 0), (.5, 1), (1, 0)]], 'W': [[(0, 0), (.24, 1), (.5, .35), (.76, 1), (1, 0)]],
    'X': [[(0, 0), (1, 1)], [(.95, 0), (.05, 1)]], 'Y': [[(0, 0), (.5, .5), (1, 0)], [(.5, .5), (.5, 1)]], 'Z': [[(.05, 0), (.95, 0), (0, 1), (1, .98)]],
    '0': [arc(.5, .5, .42, .5, -80, 285, 14)], '1': [[(.22, .2), (.55, 0), (.55, 1)]], '2': [[(.08, .2), (.45, 0), (.86, .2), (.8, .45), (.05, 1), (.95, .97)]], '3': [[(.1, .08), (.7, .02), (.82, .26), (.42, .46), (.88, .66), (.72, .96), (.06, .92)]],
    '4': [[(.68, 1), (.68, 0), (.02, .68), (.98, .66)]], '5': [[(.86, 0), (.2, .02), (.14, .42), (.66, .42), (.9, .7), (.64, 1), (.06, .92)]], '6': [[(.8, .03), (.3, .3), (.1, .7), (.4, 1), (.82, .82), (.74, .54), (.16, .6)]], '7': [[(.05, .02), (.95, 0), (.38, 1)]],
    '8': [arc(.5, .25, .32, .25, 90, 450, 12), arc(.5, .75, .42, .25, -90, 270, 12)], '9': [[(.85, .4), (.3, .5), (.12, .22), (.45, 0), (.82, .15), (.85, .4), (.6, 1)]],
    '/': [[(.85, -.05), (.15, 1.05)]], '-': [[(.15, .52), (.85, .5)]], '.': [[(.45, .97), (.52, 1)]], ',': [[(.5, .95), (.4, 1.15)]], '!': [[(.5, 0), (.48, .7)], [(.48, .96), (.5, 1)]], '?': [[(.1, .18), (.5, 0), (.88, .2), (.5, .5), (.48, .7)], [(.48, .96), (.5, 1)]], '\'': [[(.5, 0), (.44, .2)]], '&': [[(.95, 1), (.2, .25), (.45, 0), (.68, .2), (.1, .7), (.4, 1), (.95, .6)]], ':': [[(.5, .3), (.5, .34)], [(.5, .9), (.5, .94)]],
}
NARROW = {'I': .35, '1': .55, '.': .4, ',': .4, '!': .4, '\'': .35, ':': .4, ' ': .55, '-': .7, 'J': .8, '/': .7}


def lined(text, x, y, wide, high, seed, loose=.05, gap=.28):
    """The strokes of a line of words that fits `wide`, its top left at (x, y)."""
    r, runs, at = np.random.default_rng(seed), [], 0.0
    all_ = sum(NARROW.get(c, 1) + gap for c in text) - gap; k = min(wide / all_, high * .78)
    for c in text:
        w = NARROW.get(c, 1); dy, tilt, big = r.normal(0, loose) * high, r.normal(0, loose * .9), 1 + r.normal(0, loose)
        for s in L.get(c, []):
            q = [(x + at * k + (px * w) * k * big + (py - .5) * high * tilt + r.normal(0, loose * .25) * k, y + py * high * big + dy + r.normal(0, loose * .25) * high) for px, py in s]; runs.append(q)
        at += w + gap
    return runs, all_ * k


def smooth(line, every):
    """Points close together along a line, its corners a little round."""
    p = np.array(line, np.float32)
    for _ in range(2):
        if len(p) > 2: p = np.concatenate([p[:1], np.stack([p[:-1] * .75 + p[1:] * .25, p[:-1] * .25 + p[1:] * .75], 1).reshape(-1, 2)[1:-1], p[-1:]])
    d = np.r_[0, np.cumsum(np.hypot(*np.diff(p, axis=0).T))]; n = max(2, int(d[-1] / every)); t = np.linspace(0, d[-1], n); return np.stack([np.interp(t, d, p[:, 0]), np.interp(t, d, p[:, 1])], 1)


def spray(w, h, runs, thick, seed, drips=0, thin=.0):
    """What a can leaves (0 to 1): a full core with soft edges, dots flung round it, thinner where the hand was fast, and runs where it stood still. `thin`: how empty the can was."""
    r = np.random.default_rng(seed); core = Image.new('L', (w, h), 0); g = ImageDraw.Draw(core); dots = Image.new('L', (w, h), 0); d = ImageDraw.Draw(dots); wet = Image.new('L', (w, h), 0); e = ImageDraw.Draw(wet)
    for run in runs:
        p = smooth(run, thick * .16); wob = np.interp(np.arange(len(p)), np.linspace(0, len(p), 6), r.normal(1, .1, 6))
        for (x, y), k in zip(p, wob): q = thick * .5 * k; g.ellipse([x - q, y - q, x + q, y + q], fill=255)
        for _ in range(int(len(p) * 5)): i = r.integers(len(p)); a, far, s = r.random() * 6.283, thick * (.45 + abs(r.normal(0, .26))), r.random() ** 2 * thick * .035 + .7 * X; x, y = p[i][0] + math.cos(a) * far, p[i][1] + math.sin(a) * far; d.ellipse([x - s, y - s, x + s, y + s], fill=int(140 + r.random() * 115))
        if drips:
            for _ in range(max(1, int(r.poisson(drips * len(p) * thick * .16 / (thick * 6))))):
                i = r.integers(len(p)); x, y = p[i]; long = thick * (.8 + r.gamma(1.6, 1.1)); s = thick * (.05 + r.random() * .06); e.line([(x, y), (x + r.normal(0, s * .3), y + long)], fill=255, width=max(2, int(s * 2))); e.ellipse([x - s * 1.5, y + long - s * 2, x + s * 1.5, y + long + s * 1.6], fill=255)
    a = np.asarray(core.filter(ImageFilter.GaussianBlur(thick * .13))).astype(np.float32) / 255; a = np.clip((a - .16) / .62, 0, 1); n = noise(w, h, thick * 1.8, seed + 1); fine = noise(w, h, thick * .1, seed + 2, 2)
    a = np.clip(a * (1.08 - thin * n) - (1 - a) * fine * .5, 0, 1); a = np.maximum(a, np.asarray(dots).astype(np.float32) / 255 * .85); return np.maximum(a, np.asarray(wet.filter(ImageFilter.GaussianBlur(X * .7))).astype(np.float32) / 255 * .95)


def put(name, x, y, w, h, alpha, color, seed):
    """Paint goes onto the sheet at (x, y), `w` by `h`. The color runs on under the see-through part, so no dark rim shows."""
    c = np.asarray(color, np.float32) * (.86 + .24 * noise(w, h, 60, seed + 7, 3))[..., None]
    a = np.asarray(Image.fromarray((alpha * 255).astype(np.uint8)).resize((w, h), Image.LANCZOS)).astype(np.float32) / 255
    sheet[y:y + h, x:x + w, :3] = np.clip(c, 0, 1); sheet[y:y + h, x:x + w, 3] = a; spot(name, x, y, w, h)


def spot(name, x, y, w, h): e = .75; where[name] = [round((x + e) / S, 5), round(1 - (y + h - e) / S, 5), round((x + w - e) / S, 5), round(1 - (y + e) / S, 5)]


def paint(name, x, y, w, h, runs, thick, color, seed, drips=0, thin=.3): put(name, x, y, w, h, spray(w * X, h * X, [[(a * X, b * X) for a, b in run] for run in runs], thick * X, seed, drips, thin), color, seed)


def fat(name, x, y, w, h, seed, up=True, head=.36, bend=0.0, thick=.24, drips=0, thin=.3):
    """A fat arrow, put down in a hurry: the shaft in one go, and a head that is filled in with strokes from side to side. Along the longer side; `thick`: the shaft, as a share of the shorter one."""
    r = np.random.default_rng(seed); j = lambda s=.012: r.normal(0, s); long, across = (h, w) if up else (w, h); at = lambda u, v: (v * across * X, (1 - u) * long * X) if up else (u * long * X, v * across * X)
    pen, t = thick * .4, thick * across / long; tip, foot, half = .955 - pen * across / long * .5, .955 - head, .455 - pen / 2; shaft = [[at(.03 + t / 2, .5 + j() - bend), at(.35, .5 + j() - bend * .5), at(foot + .06, .5 + j())]]
    a, b, c = at(tip, .5 + j()), at(foot + j(.01), .5 - half + j()), at(foot + j(.01), .5 + half + j()); lines = [[b, a], [a, c], [c, b]]
    for k in np.arange(.13, .86, .125): lines.append([at(foot + (tip - foot) * k + j(.008), .5 - half * (1 - k) + j()), at(foot + (tip - foot) * k + j(.008), .5 + half * (1 - k) + j())])
    put(name, x, y, w, h, np.maximum(spray(w * X, h * X, shaft, thick * across * X, seed, drips, thin), spray(w * X, h * X, lines, pen * across * X, seed + 300, drips * .25, thin * .8)), PAINT, seed)


# ---- on the asphalt: the same three stencils everywhere, out of one van: EVAC ZONE, the arrow, SCHOOL FIELD. Long, because one sees them flat and from far off ----
SLOT = {'E': (), 'V': (), 'N': (), 'F': (), 'H': (), 'I': (), 'L': (), 'Z': (), 'A': (.5,), 'C': (.56,), 'O': (.5,), 'S': (.5,), 'D': (.44,)}


def stencil(name, x, y, w, h, lines, seed):
    """Letters cut out of sheet metal: a bridge of bare road holds the inside of each round one. `lines`: a word and its share of the height."""
    W, H = w * X, h * X; m = Image.new('L', (W, H), 0); top = 14 * X; free = H - 2 * top; gap = free * .07; part = (free - gap * (len(lines) - 1)) / sum(k for _, k in lines)
    for word, k in lines:
        high = part * k; f = ImageFont.truetype(str(FONT), 400); f.set_variation_by_axes([800]); gl = []
        for ch in word:
            l, t, r, b = f.getbbox(ch); g = Image.new('L', (r - l, b - t), 0); d = ImageDraw.Draw(g); d.text((-l, -t), ch, font=f, fill=255)
            for at in SLOT.get(ch, ()): q = (r - l) * at; d.rectangle([q - 13, 0, q + 13, b - t], fill=0)
            gl.append(g)
        space = 46; full = sum(g.width for g in gl) + space * (len(gl) - 1); kx = (W - 28 * X) / full; at = 14 * X
        for g in gl: q = g.resize((max(1, int(g.width * kx)), int(high)), Image.LANCZOS); m.paste(q, (int(at), int(top)), q); at += (g.width + space) * kx
        top += high + gap
    spread(name, x, y, w, h, m, seed)


def spread(name, x, y, w, h, m, seed):
    """Paint rolled over a stencil: sharp edges, a little that crept under, thin where the roller ran dry."""
    W, H = m.size; a = np.asarray(m.filter(ImageFilter.GaussianBlur(X * .8))).astype(np.float32) / 255; crept = np.asarray(m.filter(ImageFilter.GaussianBlur(X * 4))).astype(np.float32) / 255; n, fine = noise(W, H, 90, seed), noise(W, H, 5, seed + 1, 2)
    put(name, x, y, w, h, np.clip(np.maximum(a * (1.1 - .3 * n * fine), np.clip(crept * 1.5 - .25, 0, 1) * (fine > .62) * .55), 0, 1), PAINT, seed)


def pointer(name, x, y, w, h, seed):
    W, H = w * X, h * X; m = Image.new('L', (W, H), 0); d = ImageDraw.Draw(m); e = 14 * X; neck = H * .42
    d.polygon([(W / 2, e), (W - e, neck), (e, neck)], fill=255); d.rectangle([W * .36, neck, W * .64, H - e], fill=255); d.rectangle([0, neck - 5 * X, W, neck + 5 * X], fill=0); spread(name, x, y, w, h, m, seed)


stencil('st_evac', 0, 0, 760, 620, [('EVAC', 1), ('ZONE', 1)], 40); pointer('st_way', 768, 0, 400, 620, 41); stencil('st_field', 1176, 0, 760, 420, [('SCHOOL', 1), ('FIELD', 1)], 42)
# ---- on walls: they run ----
y = 628
for i, (bend, thick, head) in enumerate([(.04, .23, .36), (-.05, .2, .33), (.03, .25, .38), (0, .21, .35)]):
    fat(f'wall{i + 1}', i * 512, y, 500, 236, 80 + i, False, head, bend, thick * .9, 1.0, [.3, .4, .3, .45][i])
y = 872
for i, (id_, word, wide) in enumerate([('school', 'SCHOOL', 430), ('field', 'FIELD', 360), ('help', 'HELP', 330), ('water', 'WATER', 390), ('go', 'GO NOW', 420)]):
    x = sum([438, 368, 338, 398, 428][:i]); paint(f'w_{id_}', x, y, wide, 190, lined(word, 22, 22, wide - 44, 122, 100 + i, .045, .36)[0], 25, PAINT, 100 + i, 1.0, .3)
# ---- on doors: our own sign. One slash: somebody went in and looked. Beside it the day, under it how many came along ----
y = 1070
for i, (day, came) in enumerate([('10/4', '3 OUT'), ('10/5', '0'), ('10/4', '2 OUT'), ('10/6', 'EMPTY'), ('10/5', '5 OUT'), ('10/7', '1 OUT'), ('10/6', '0'), ('10/4', 'DOG OUT')]):
    w, h = 248, 270; r = np.random.default_rng(120 + i); a, b = 24 + r.normal(0, 6), 215 + r.normal(0, 7)
    slash = [[(a, 200 + r.normal(0, 8)), ((a + b) / 2 + r.normal(0, 6), 112), (b - 10, 22 + r.normal(0, 6))]]; words = lined(day, 14, 20 + r.normal(0, 4), 108, 60, 130 + i, .05)[0] + lined(came, 96 if len(came) < 6 else 70, 180 + r.normal(0, 4), 136 if len(came) < 6 else 166, 60, 140 + i, .05)[0]
    put(f'door{i + 1}', i * 256, y, w, h, np.maximum(spray(w * X, h * X, [[(p * X, q * X) for p, q in run] for run in slash], 22 * X, 120 + i, .5, .3), spray(w * X, h * X, [[(p * X, q * X) for p, q in run] for run in words], 13 * X, 150 + i, .3, .25)), PAINT, 120 + i)


# ---- notices. The paper has its torn edge in the alpha; how gray and washed out it is comes later, with its age ----
PW, PH = 248, 330


def paper(seed, color=(.86, .84, .76), torn=0.0, side=0):
    """A sheet as it hung there: `torn` is how much of one end is gone."""
    w, h, r = PW * X, PH * X, np.random.default_rng(seed); yy, xx = np.mgrid[0:h, 0:w].astype(np.float32); e = 5 * X
    near = np.minimum(np.minimum(xx - e, w - e - xx), np.minimum(yy - e, h - e - yy)); near += (noise(w, h, 9 * X, seed, 3) - .5) * 2.2 * X
    if torn: # off along a ragged slant
        line = (torn + (noise(w, h, 120 * X, seed + 3, 4) - .5) * .16 + (xx / w - .5) * r.normal(0, .3)) * h; near = np.minimum(near, (yy - line) if side == 0 else (h - line - yy))
    a = np.clip(near / X + .5, 0, 1); g = .93 + .07 * noise(w, h, 130 * X, seed + 1, 4); c = np.asarray(color, np.float32) * g[..., None]
    for f in (.5 + r.normal(0, .02),): c *= (1 - .10 * np.exp(-np.abs(yy / h - f) * h / (2.5 * X)))[..., None]
    if torn: c = c + (np.exp(-np.maximum(near, 0) / (3 * X)) * .16)[..., None]
    for u in (.09, .91):               # what held it: a staple or a nail
        v = .045; c *= 1 - (np.exp(-(((xx / w - u) * PW / 3.2) ** 2 + ((yy / h - v) * PH / 1.6) ** 2)) * .8)[..., None]
        c *= 1 - (np.clip(1 - np.abs(xx / w - u) * PW / 4, 0, 1) * np.clip(1 - (yy / h - v) / .2, 0, 1) * (yy / h > v) * .35)[..., None] * np.array([.5, .8, 1])
    return c, a


def printed(c, rows, ink=(.10, .10, .11), seed=0):
    """rows: (words, top, height, weight, middle or None for the left edge at .1)."""
    m = Image.new('L', (PW * X, PH * X), 0); g = ImageDraw.Draw(m)
    for text, top, high, weight, mid in rows:
        size = high * PH * X
        while True:
            f = ImageFont.truetype(str(FONT), int(size)); f.set_variation_by_axes([weight])
            if f.getlength(text) < PW * X * .84: break
            size *= .97
        g.text(((mid * PW * X - f.getlength(text) / 2) if mid else .09 * PW * X, top * PH * X), text, font=f, fill=255)
    k = np.asarray(m).astype(np.float32) / 255 * (.78 + .22 * noise(PW * X, PH * X, 7 * X, seed + 11, 3)); return c * (1 - k[..., None]) + np.asarray(ink, np.float32) * k[..., None]


def band(c, top, high, color, seed=0):
    h = c.shape[0]; a = np.zeros(c.shape[:2], np.float32); a[int(top * h):int((top + high) * h), int(.07 * PW * X):int(.93 * PW * X)] = 1; a *= .85 + .15 * noise(PW * X, PH * X, 40 * X, seed + 5, 3); return c * (1 - a[..., None]) + np.asarray(color, np.float32) * a[..., None]


def penned(c, rows, thick=2.6, ink=(.07, .08, .13), seed=0, loose=.07):
    """By hand with a fat pen. rows: (words, left, top, wide, high)."""
    m = Image.new('L', (PW * X, PH * X), 0); g = ImageDraw.Draw(m)
    for k, (text, x, y, wide, high) in enumerate(rows):
        for run in lined(text, x * PW * X, y * PH * X, wide * PW * X, high * PH * X, seed + k * 7, loose)[0]:
            for px, py in smooth(run, X * .6): q = thick * X * .5; g.ellipse([px - q, py - q, px + q, py + q], fill=255)
    k = np.asarray(m.filter(ImageFilter.GaussianBlur(X * .45))).astype(np.float32) / 255 * .92; return c * (1 - k[..., None]) + np.asarray(ink, np.float32) * k[..., None]


def photo(c, x, y, w, h, draw, seed):
    """A picture stuck on, bleached until nobody can say who it was."""
    m = Image.new('L', (int(w * PW * X), int(h * PH * X)), 200); draw(ImageDraw.Draw(m), *m.size); v = np.asarray(m.filter(ImageFilter.GaussianBlur(5.5 * X))).astype(np.float32) / 255; hh, ww = v.shape; v = v + (noise(ww, hh, 22 * X, seed, 4) - .5) * .28; v = v * .5 + .42
    i, j = int(y * PH * X), int(x * PW * X); c[i - 4 * X:i + hh + 4 * X, j - 4 * X:j + ww + 4 * X] = (.80, .79, .74); c[i:i + hh, j:j + ww] = np.clip(np.stack([v * 1.02, v * .95, v * .84], -1), 0, 1); return c


def face(g, w, h): g.rectangle([0, 0, w, h], fill=178); g.ellipse([w * .16, h * .74, w * .84, h * 1.5], fill=70); g.ellipse([w * .29, h * .16, w * .71, h * .76], fill=222); g.chord([w * .25, h * .08, w * .75, h * .6], 180, 360, fill=62)
def dog(g, w, h): g.rectangle([0, 0, w, h], fill=190); g.ellipse([w * .26, h * .42, w * .8, h * .8], fill=88); g.ellipse([w * .12, h * .2, w * .42, h * .55], fill=80); g.polygon([(w * .3, h * .22), (w * .42, h * .2), (w * .42, h * .48)], fill=46); [g.rectangle([w * u, h * .7, w * (u + .07), h * .95], fill=88) for u in (.32, .44, .6, .7)]; g.line([(w * .78, h * .5), (w * .93, h * .3)], fill=88, width=int(w * .05))


def put_paper(name, x, y, c, a):
    small = lambda v: np.asarray(Image.fromarray((np.clip(v, 0, 1) * 255).astype(np.uint8)).resize((PW, PH), Image.LANCZOS)).astype(np.float32) / 255
    sheet[y:y + PH, x:x + PW, :3] = small(c); sheet[y:y + PH, x:x + PW, 3] = small(a); spot(name, x, y, PW, PH)


BAR, RUST = (.10, .22, .36), (.50, .10, .06); B = 800
def official(seed, head, lines, color=BAR, torn=0.0, side=0, tone=(.88, .87, .82), foot='READ THIS TO YOUR NEIGHBORS'):
    c, a = paper(seed, tone, torn, side); c = band(c, .085, .185, color, seed); rows = [(t, .115 + .07 * k, .075 if len(head) > 1 else .115, 800, .5) for k, t in enumerate(head)]
    c = printed(c, rows, (.90, .89, .84), seed); c = printed(c, [(t, .325 + k * .082, .062, 700 if t.isupper() else 500, None) for k, t in enumerate(lines)] + [(foot, .9, .036, 600, .5)], seed=seed); return c, a
def by_hand(seed, rows, tone=(.90, .87, .74), torn=0.0, side=0, thick=2.8, ink=(.07, .08, .13), pic_=None):
    c, a = paper(seed, tone, torn, side)
    if pic_: c = photo(c, *pic_)
    return penned(c, rows, thick, ink, seed), a


NOTES = [
    ('n_where', lambda: official(1, ['GO TO THE', 'SCHOOL FIELD'], ['Walk if you can.', 'Follow the arrows.', 'Gate on Main Street.', 'Open day and night.', 'Do not wait at home.', 'Do not turn back.'])),
    ('n_bring', lambda: official(2, ['WHAT TO BRING'], ['ONE BAG FOR EACH', 'Water for two days', 'Your medicine', 'Warm clothes, blanket', 'Papers', 'No furniture. No fuel.'], (.16, .30, .20))),
    ('n_curfew', lambda: official(3, ['CURFEW'], ['8 PM TO 6 AM', 'Stay indoors.', 'Lights out or covered.', 'Doors locked.', 'Do not open to anybody', 'who does not answer.'], RUST)),
    ('n_water', lambda: official(4, ['CLEAN WATER'], ['AT THE SCHOOL, 9 TO 4', 'Bring your own jugs.', 'Boil tap water', 'for five minutes.', 'Do not drink from', 'the river.'], (.12, .32, .44))),
    ('n_where2', lambda: official(5, ['GO TO THE', 'SCHOOL FIELD'], ['Walk if you can.', 'Follow the arrows.', 'Gate on Main Street.', 'Open day and night.', 'Do not wait at home.', 'Do not turn back.'], BAR, .42, 1)),
    ('n_bus', lambda: official(6, ['BUSES'], ['LEAVE FROM THE FIELD', 'Morning and evening,', 'as long as we can.', 'Families first.', 'Wait in line.', 'One bag for each.'], (.42, .30, .06))),
    ('n_rag', lambda: official(7, ['CURFEW'], ['8 PM TO 6 AM', 'Stay indoors.', 'Lights out or covered.', 'Doors locked.', 'Do not open to anybody', 'who does not answer.'], RUST, .55, 0)),
    ('n_rag2', lambda: official(8, ['WHAT TO BRING'], ['ONE BAG FOR EACH', 'Water for two days', 'Your medicine', 'Warm clothes, blanket', 'Papers', 'No furniture. No fuel.'], (.16, .30, .20), .5, 1)),
    ('n_him', lambda: by_hand(21, [('HAVE YOU', .1, .08, .8, .085), ('SEEN HIM?', .1, .185, .8, .085), ('WORE A GREEN COAT', .1, .77, .8, .05), ('ASK AT THE BAKERY', .1, .85, .8, .05)], pic_=(.25, .31, .5, .42, face, 1))),
    ('n_her', lambda: by_hand(22, [('MY WIFE', .12, .07, .7, .08), ('CAME BY BUS OR WALKED', .1, .72, .8, .045), ('TELL HER I AM', .1, .79, .8, .055), ('AT THE FIELD', .1, .87, .8, .06)], (.84, .86, .88), pic_=(.24, .2, .52, .46, face, 5))),
    ('n_dog', lambda: by_hand(23, [('LOST DOG', .1, .07, .8, .1), ('BROWN, SHY', .1, .7, .7, .06), ('LIKES CHEESE', .1, .79, .74, .06), ('PLEASE FEED HIM', .1, .88, .8, .055)], pic_=(.14, .22, .72, .42, dog, 9))),
    ('n_sister', lambda: by_hand(24, [('WE WENT', .12, .14, .72, .11), ('TO MY', .12, .3, .5, .11), ('SISTER\'S', .12, .46, .76, .12), ('KEY IS WHERE', .12, .7, .7, .06), ('IT ALWAYS IS', .12, .79, .7, .06)], (.92, .88, .62), thick=4.2)),
    ('n_noon', lambda: by_hand(25, [('WE WAITED', .12, .13, .76, .1), ('TILL NOON.', .12, .28, .76, .1), ('COME TO', .12, .48, .6, .1), ('THE FIELD', .12, .63, .76, .12)], (.88, .87, .84), thick=4, ink=(.36, .05, .05))),
    ('n_gas', lambda: by_hand(26, [('NO GAS', .1, .16, .8, .14), ('NO FOOD', .1, .38, .8, .14), ('NOTHING HERE', .1, .62, .8, .09), ('SORRY', .1, .78, .5, .08)], (.82, .74, .58), thick=5)),
    ('n_hand', lambda: by_hand(27, [('HAVE YOU', .1, .08, .8, .085), ('SEEN HIM?', .1, .185, .8, .085), ('WORE A GREEN COAT', .1, .77, .8, .05), ('ASK AT THE BAKERY', .1, .85, .8, .05)], torn=.45, side=1, pic_=(.25, .31, .5, .42, face, 1))),
    ('n_scrap', lambda: paper(28, (.86, .85, .8), .74, 1)),
]
y = 1348
for i, (name, make) in enumerate(NOTES): put_paper(name, i % 8 * 256, y + i // 8 * 338, *make())

img = Image.fromarray((np.clip(sheet, 0, 1) * 255 + .5).astype(np.uint8), 'RGBA'); out = GAME / 'public/assets/buildings/marks.webp'
# a plain bar of paint, for lines on a road: a piece out of the shaft of the arrow, where nothing but white is
x, y = where['st_way'][0] + .5 * (where['st_way'][2] - where['st_way'][0]), where['st_way'][1] + .3 * (where['st_way'][3] - where['st_way'][1]); where['bar'] = [round(v, 5) for v in (x - .006, y - .006, x + .006, y + .006)]
img.save(out, quality=82, alpha_quality=88, method=6, exact=True); json.dump(where, open(GAME / 'src/world/marks.json', 'w', newline='\n'), separators=(',', ':')); print(len(where), 'marks,', out.stat().st_size // 1024, 'KB')
