"""The whole town from above, with every place of the groundwork numbered and colored by its stage.
First, in game/:  OVERVIEW=<folder> npx vitest run tests/groundwork.test.ts
Then:             python overview.py <folder> <picture.jpg>"""
import json, sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFont

src, out = Path(sys.argv[1]), sys.argv[2]
d = json.loads((src / 'map.json').read_text()); n, size = d['n'], d['size']
S = 1.25; W = round(size * S); SIDE = 1060
h = np.fromfile(src / 'height.bin', np.float32).reshape(n, n); w = np.fromfile(src / 'water.bin', np.uint8).reshape(n, n) > 0
gz, gx = np.gradient(h, 2.0); shade = np.clip(0.78 - 0.32 * gx - 0.32 * gz, 0.35, 1.15)
t = np.clip((h - 5) / 250, 0, 1)[..., None]
rgb = (np.array([150, 164, 122]) * (1 - t) + np.array([176, 168, 150]) * t) * shade[..., None]; rgb[w] = (88, 124, 150)
img = Image.new('RGB', (W + SIDE, W), (246, 244, 238)); img.paste(Image.fromarray(np.clip(rgb, 0, 255).astype(np.uint8)).resize((W, W), Image.BILINEAR), (0, 0)); g = ImageDraw.Draw(img)
P = lambda p: [((x + size / 2) * S, (z + size / 2) * S) for x, z in p]
font = lambda k, bold=True: ImageFont.truetype('arialbd.ttf' if bold else 'arial.ttf', k)
for l in d['lots']: g.polygon(P(l), fill=(168, 160, 142))
for r in sorted(d['roads'], key=lambda r: r['kind'] == 'paved'): g.line(P(r['p']), fill=(92, 92, 94) if r['kind'] == 'paved' else (160, 148, 122), width=max(2, round(r['half'] * 2 * S)), joint='curve')
LAY = {'tar': (78, 78, 82), 'slab': (205, 203, 196), 'gravel': (190, 178, 150), 'dirt': (150, 122, 88), 'grass': (150, 180, 112)}
for l in d['lays']: g.polygon(P(l['p']), fill=LAY[l['as']])
for f in d['field']:  # grass cut short, the bare infield and the four bases
    c, s = np.cos(f['yaw']), np.sin(f['yaw']); at = lambda u, v: (f['x'] + u * c + v * s, f['z'] - u * s + v * c); far = [at(np.sin(a) * 62, np.cos(a) * 62) for a in np.linspace(-np.pi / 4, np.pi / 4, 13)]; q = f['line'] / np.sqrt(2)
    g.polygon(P([at(0, -5), *far]), fill=(128, 168, 92), outline=(245, 245, 240)); g.polygon(P([at(0, 0), *[at(np.sin(a) * 36, np.cos(a) * 36) for a in np.linspace(-np.pi / 4, np.pi / 4, 9)]]), fill=(176, 138, 96)); g.polygon(P([at(0, 3), at(q - 3, q), at(0, 2 * q - 3), at(3 - q, q)]), fill=(128, 168, 92))
    for u, v in [(0, 0), (q, q), (0, 2 * q), (-q, q)]: x, z = P([at(u, v)])[0]; g.rectangle([x - 2, z - 2, x + 2, z + 2], fill=(255, 255, 255))
for p in d['things']: g.polygon(P(p), fill=(70, 70, 74))
for b in d['spans']:  # a bridge: the road over the water, with a rail on both sides
    (x0, z0), (x1, z1) = b['p']; l = np.hypot(x1 - x0, z1 - z0); nx, nz = -(z1 - z0) / l, (x1 - x0) / l; h = b['half']
    g.polygon(P([(x0 + nx * h, z0 + nz * h), (x1 + nx * h, z1 + nz * h), (x1 - nx * h, z1 - nz * h), (x0 - nx * h, z0 - nz * h)]), fill=(92, 92, 94))
    for k in (-1, 1): g.line(P([(x0 + nx * (h + .8) * k, z0 + nz * (h + .8) * k), (x1 + nx * (h + .8) * k, z1 + nz * (h + .8) * k)]), fill=(245, 245, 240), width=3)
for p in d['runway']: x, z = P([(p['x'], p['z'])])[0]; a, b = p['long'] * S / 2, p['wide'] * S / 2; g.rectangle([x - a, z - b, x + a, z + b], fill=(240, 240, 236))
for p in d['track']: g.polygon(P(p), fill=(150, 84, 62))
for p in d['school']: g.polygon(P(p), fill=(118, 106, 98))
for l in d['over']: g.line(P(l), fill=(96, 52, 30), width=5)
for i, p in enumerate(d['plots']): g.polygon(P(p), fill=(118, 106, 98) if i not in d['hangars'] else (232, 120, 20), outline=None if i not in d['hangars'] else (20, 20, 20))
STAGE = {0: ('not placed', (200, 30, 30)), 1: ('groundwork', (232, 120, 20)), 2: ('real shape', (225, 185, 20)), 3: ('detail', (60, 150, 70)), 4: ('aged', (30, 110, 190)), 5: ('inside', (130, 60, 170))}
where = {p['n']: p for p in d['places']}
for b in d['blocks']: g.polygon(P(b['p']), fill=STAGE[where[b['n']]['stage']][1] if b['n'] else (90, 90, 90), outline=(20, 20, 20))
marks = []
def put(x, z, text, color, ring):
    """A disc as near to its place as the others leave room, with a line to it."""
    X, Z = P([(x, z)])[0]; R = 21
    spots = [(0, 0)] + [(np.cos(a) * r, np.sin(a) * r) for r in range(30, 260, 12) for a in np.linspace(0, 2 * np.pi, 20, endpoint=False)]
    for dx, dz in spots:
        u, v = X + dx, Z + dz
        if R < u < W - R and R < v < W - R and all((u - a) ** 2 + (v - b) ** 2 > (2 * R + 3) ** 2 for a, b in marks): break
    marks.append((u, v)); return X, Z, u, v, R, text, color, ring
todo = [put(p['x'], p['z'], str(p['n']), STAGE[p['stage']][1], p.get('guess')) for p in d['places'] if 'same' not in p] + [put(a['x'], a['z'], a['letter'], (70, 70, 70), a.get('guess')) for a in d['also']]
for X, Z, u, v, *_ in todo: g.line([X, Z, u, v], fill=(20, 20, 20), width=3); g.ellipse([X - 4, Z - 4, X + 4, Z + 4], fill=(20, 20, 20))
for X, Z, u, v, R, text, color, ring in todo:
    g.ellipse([u - R, v - R, u + R, v + R], fill=color, outline=(255, 255, 255) if not ring else (0, 0, 0), width=3 if not ring else 5); g.text((u, v), text, font=font(24), fill=(255, 255, 255), anchor='mm')
x, y = W + 36, 30; placed = sum(p['stage'] > 0 for p in d['places'])
g.text((x, y), f'{placed} of {len(d["places"])} placed', font=font(54), fill=(20, 20, 20)); y += 76
for k, (name, color) in STAGE.items():
    c = sum(p['stage'] == k for p in d['places']); g.ellipse([x, y, x + 30, y + 30], fill=color); g.text((x + 44, y + 15), f'{k}  {name}: {c}', font=font(28), fill=(20, 20, 20), anchor='lm'); y += 40
g.ellipse([x, y, x + 30, y + 30], fill=(200, 200, 200), outline=(0, 0, 0), width=5); g.text((x + 44, y + 15), 'black ring: the spot is a guess', font=font(28), fill=(20, 20, 20), anchor='lm'); y += 56
for p in d['places'] + d['also']:
    color = STAGE[p['stage']][1] if 'stage' in p else (70, 70, 70); tag = '  (guess, real one is outside)' if p.get('moved') else '  (guess)' if p.get('guess') else f'  (same as {p["same"]})' if 'same' in p else ''
    g.text((x + 52, y), str(p.get('n', p.get('letter'))), font=font(30), fill=color, anchor='ra'); g.text((x + 68, y), p['name'] + tag, font=font(30, False), fill=(20, 20, 20)); y += 40
img.save(out, quality=88); print(placed, len(d['places']), [p['n'] for p in d['places'] if p.get('guess')], img.size)
