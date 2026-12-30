"""Paints the leather work gloves for the first-person hands: colour, bumps and shine, from nothing but the hand's own shape.

    python -I tools/assets/glove.py

The hands (game/public/assets/hands, Amazon's generic hand, MIT) are plain. Every spot of the picture is laid back on the hand, so
seams, stitches, creases at the joints, the palm patch and the gathered wrist land where a real glove has them. The left hand is the
right one mirrored and wears the same pictures. Nothing here comes from another picture.
"""
import json, struct, pathlib
import numpy as np
from PIL import Image
from scipy.ndimage import distance_transform_edt, gaussian_filter
from scipy.spatial import cKDTree

ROOT = pathlib.Path(__file__).resolve().parents[2] / 'game/public/assets/hands'
SIZE, OVER = 1024, 2
N = SIZE * OVER
MM = 0.001


def load(path):
    d = path.read_bytes(); n = struct.unpack('<I', d[12:16])[0]; j = json.loads(d[20:20 + n]); b = d[28 + n:]
    def acc(i):
        a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]
        c = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}[a['type']]; t = {5126: 'f4', 5123: 'u2', 5121: 'u1', 5125: 'u4'}[a['componentType']]
        return np.frombuffer(b, t, a['count'] * c, v.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(-1, c)
    p = j['meshes'][0]['primitives'][0]
    return {k: acc(i).astype('f8') for k, i in p['attributes'].items()}, acc(p['indices']).reshape(-1, 3).astype(int), {x['name']: np.array(x.get('translation', [0, 0, 0])) for x in j['nodes'] if 'name' in x}


at, tris, joint = load(ROOT / 'right-hand.glb')
P, NOR, UV = at['POSITION'], at['NORMAL'], at['TEXCOORD_0']
unit = lambda v: v / np.linalg.norm(v, axis=-1, keepdims=True)
wrist = joint['wrist']; FINGERS = ['index', 'middle', 'ring', 'pinky']
knuckle = {f: joint[f'{f}-finger-phalanx-proximal'] for f in FINGERS}
fwd = unit(knuckle['middle'] - wrist); across = knuckle['index'] - knuckle['pinky']; side = unit(np.cross(fwd, across)); thumbward = unit(np.cross(side, fwd)); palmward = -side

# ---- the hand laid out flat: where every spot of the picture is on the hand
pos = np.zeros((N, N, 3)); nor = np.zeros((N, N, 3)); inside = np.zeros((N, N), bool); island = np.zeros((N, N), int)
parent = list(range(len(P)))
def root(i):
    while parent[i] != i: parent[i] = parent[parent[i]]; i = parent[i]
    return i
for a, b, c in tris: parent[root(a)] = root(b); parent[root(b)] = root(c)
names = {r: i + 1 for i, r in enumerate(sorted({root(i) for i in range(len(P))}))}
px = UV * N - 0.5
for t in tris:
    q = px[t]; lo = np.floor(q.min(0)).astype(int); hi = np.ceil(q.max(0)).astype(int) + 1; lo = np.maximum(lo, 0); hi = np.minimum(hi, N)
    x, y = np.meshgrid(np.arange(lo[0], hi[0]), np.arange(lo[1], hi[1])); (x0, y0), (x1, y1), (x2, y2) = q
    det = (y1 - y2) * (x0 - x2) + (x2 - x1) * (y0 - y2)
    if abs(det) < 1e-9: continue
    a = ((y1 - y2) * (x - x2) + (x2 - x1) * (y - y2)) / det; b = ((y2 - y0) * (x - x2) + (x0 - x2) * (y - y2)) / det; c = 1 - a - b
    m = (a >= -1e-6) & (b >= -1e-6) & (c >= -1e-6); w = np.stack([a[m], b[m], c[m]], 1); yy, xx = y[m], x[m]
    pos[yy, xx] = w @ P[t]; nor[yy, xx] = w @ NOR[t]; inside[yy, xx] = True; island[yy, xx] = names[root(t[0])]
p = pos[inside]; n = unit(nor[inside]); isl = island[inside]
rel = p - wrist; along = rel @ fwd; wide = rel @ thumbward; deep = rel @ palmward
back = np.zeros(names.__len__() + 1, bool)
for i in range(1, len(back)): back[i] = (n[isl == i] @ palmward).mean() < 0
dorsal = back[isl].astype(float)

# ---- noise that lives on the hand, so it does not break at the edges of the picture
def noise(q, seed):
    r = np.random.default_rng(seed); table = r.random(4096); c = np.floor(q).astype(int); f = q - c; f = f * f * (3 - 2 * f); out = 0
    for dx in (0, 1):
        for dy in (0, 1):
            for dz in (0, 1):
                h = table[((c[:, 0] + dx) * 73856093 ^ (c[:, 1] + dy) * 19349663 ^ (c[:, 2] + dz) * 83492791) & 4095]
                out = out + h * (f[:, 0] if dx else 1 - f[:, 0]) * (f[:, 1] if dy else 1 - f[:, 1]) * (f[:, 2] if dz else 1 - f[:, 2])
    return out * 2 - 1
gauss = lambda x, w: np.exp(-(x / w) ** 2)
step = lambda x, a, b: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))

# ---- seams: along the sides of the hand, where the front and the back of the picture meet
edges = {}
for t in tris:
    for a, b in ((t[0], t[1]), (t[1], t[2]), (t[2], t[0])): edges.setdefault((min(a, b), max(a, b)), []).append((a, b))
low = (P - wrist) @ fwd; cut = low.min()
flat = (NOR @ fwd < -0.85) & (low < 0); mid_ = (P[flat] - wrist).mean(0); slant = unit(NOR[flat].mean(0))  # the wrist is cut off on a slant; the game draws the cuff out level (gun/hand.ts), to CUFF
CUFF = 34 * MM; tail = np.minimum(-4 * MM, mid_ @ fwd - ((rel - np.outer(along, fwd)) - (mid_ - fwd * (mid_ @ fwd))) @ slant / (slant @ fwd)); along = np.where(along < 0, along / tail * -CUFF, along)
links = {}
for k, v in edges.items():
    if len(v) == 1 and not (low[k[0]] < cut + 22 * MM and low[k[1]] < cut + 22 * MM and abs(low[k[0]] - low[k[1]]) < 4.2 * MM and abs((P[k[0]] - P[k[1]]) @ fwd) < 0.75 * np.linalg.norm(P[k[0]] - P[k[1]])): links.setdefault(v[0][0], v[0][1])
line, run, seen = [], [], set()
starts = [a for a in links if a not in links.values()] + list(links)
for s in starts:
    far = 0.0
    while s in links and s not in seen:
        seen.add(s); e = links[s]; long = np.linalg.norm(P[e] - P[s]); k = max(2, int(long / (0.25 * MM)))
        for i in range(k): line.append(P[s] + (P[e] - P[s]) * i / k); run.append(far + long * i / k)
        far += long; s = e
tree = cKDTree(np.array(line)); seam, near = tree.query(p); run = np.array(run)[near]
thread = np.zeros(len(p))
def stitch(off, along_, gap=2.6 * MM, wide_=0.42 * MM):
    """A row of thread: dashes along a line, `off` away from it."""
    phase = (along_ / gap) % 1; return gauss(off, wide_) * step(phase, 0.08, 0.2) * (1 - step(phase, 0.68, 0.8))

h = np.zeros(len(p))
h += 0.62 * MM * gauss(seam, 1.0 * MM) - 0.42 * MM * gauss(seam - 1.9 * MM, 0.75 * MM)
s = stitch(seam - 2.7 * MM, run); h += 0.28 * MM * s; thread = np.maximum(thread, s)

# ---- three raised seams down the back of the hand, between the long bones
for a, b, long in (('index', 'middle', 46), ('middle', 'ring', 50), ('ring', 'pinky', 42)):
    top = (knuckle[a] + knuckle[b]) / 2 - fwd * 1 * MM; end = top - fwd * long * MM + (wrist - top - fwd * ((wrist - top) @ fwd)) * 0.42
    d = end - top; u = np.clip(((p - top) @ d) / (d @ d), 0, 1); q = p - top - u[:, None] * d; q = q - np.outer((q @ palmward), palmward); off = np.linalg.norm(q, axis=1); taper = dorsal * step(u, 0, 0.06) * (1 - step(u, 0.94, 1))
    h += taper * (0.85 * MM * gauss(off, 1.15 * MM) - 0.4 * MM * gauss(off - 2.2 * MM, 0.8 * MM)); s = stitch(off - 2.9 * MM, u * np.linalg.norm(d)) * taper; h += 0.25 * MM * s; thread = np.maximum(thread, s)

# ---- creases where the fingers bend, and full pads between them
wob = noise(p / (3.5 * MM), 5) * 0.7 * MM; wear = np.zeros(len(p)); grime = np.zeros(len(p)); finger = np.zeros(len(p))
CHAINS = {**{f: [f'{f}-finger-phalanx-proximal', f'{f}-finger-phalanx-intermediate', f'{f}-finger-phalanx-distal', f'{f}-finger-tip'] for f in FINGERS}, 'thumb': ['thumb-metacarpal', 'thumb-phalanx-proximal', 'thumb-phalanx-distal', 'thumb-tip']}
segs = [(f, i, joint[c[i]], joint[c[i + 1]]) for f, c in CHAINS.items() for i in range(3)]
dist = np.stack([np.linalg.norm(p - (a + np.clip(((p - a) @ (b - a)) / ((b - a) @ (b - a)), 0, 1)[:, None] * (b - a)), axis=1) for _, _, a, b in segs], 1); mine = dist.argmin(1)
for f, chain in CHAINS.items():
    ids = [i for i, g in enumerate(segs) if g[0] == f]; on = np.isin(mine, ids) & (dist.min(1) < 13 * MM); finger = np.maximum(finger, on)
    for j in (0, 1, 2):
        c = joint[chain[j]]; way = unit(joint[chain[j + 1]] - (joint[chain[j - 1]] if j else (wrist if f != 'thumb' else joint[chain[0]]))); z = (p - c) @ way + wob
        close = on * gauss(np.linalg.norm(p - c, axis=1), 14 * MM)
        if j == 0:
            if f != 'thumb': wear = np.maximum(wear, dorsal * gauss(np.linalg.norm(p - c, axis=1), 12 * MM)); h += dorsal * 0.7 * MM * gauss(np.linalg.norm(p - c, axis=1), 9 * MM); h -= (1 - dorsal) * close * 0.55 * MM * gauss(z - 13 * MM, 0.8 * MM)
            continue
        size = 1.0 if j == 1 else 0.7
        for o, deepness in ((-5.4, 0.3), (-2.9, 0.5), (-0.6, 0.62), (1.8, 0.5), (4.3, 0.3)): h -= dorsal * close * size * deepness * MM * gauss(z - o * size * MM, 0.62 * MM)
        for o in (-1.7, 0.7, 3.0): h += dorsal * close * size * 0.3 * MM * gauss(z - o * size * MM, 0.9 * MM)
        for o, deepness in ((-1.6, 0.4), (0.8, 0.6)): h -= (1 - dorsal) * close * size * deepness * MM * gauss(z - o * MM, 0.75 * MM)
        wear = np.maximum(wear, close * dorsal * 0.8)
    tip = np.linalg.norm(p - joint[chain[3]], axis=1); wear = np.maximum(wear, gauss(tip, 9 * MM) * 0.75); grime = np.maximum(grime, gauss(tip, 15 * MM) * (1 - dorsal))

# ---- the palm: a second layer of leather sewn on, from the heel of the hand to the fingers and out into the crook of the thumb
mid = (knuckle['middle'] - wrist) @ fwd; kx, ky = (along - mid * 0.6) / (mid * 0.43), (wide - 3 * MM) / (31 * MM)
r = (np.abs(kx) ** 3.2 + np.abs(ky) ** 3.2) ** (1 / 3.2); rim = (1 - r) * 26 * MM; patch = (1 - dorsal) * step(rim, -0.4 * MM, 0.5 * MM) * (1 - finger * 0.0)
h += 0.65 * MM * patch; s = (1 - dorsal) * stitch(rim - 2.3 * MM, np.arctan2(ky, kx) * 30 * MM); h += 0.24 * MM * s - (1 - dorsal) * 0.2 * MM * gauss(rim - 2.3 * MM, 1.1 * MM); thread = np.maximum(thread, s)

# ---- the wrist: gathered by a strip of elastic, then a hem with two rows of thread
gather = gauss(along - 1 * MM, 7 * MM); h += gather * 0.6 * MM * np.cos(wide / (3.4 * MM) * 2 * np.pi + noise(p / (6 * MM), 9) * 1.6) * (0.35 + 0.65 * dorsal)
for o in (-4, 0, 4): h -= gather * 0.45 * MM * gauss(along - (1 + o) * MM + wob * 0.4, 0.8 * MM)
hem = along + CUFF; h += 0.8 * MM * (1 - step(hem, 7.5 * MM, 8.4 * MM))
round_ = np.arctan2(deep, wide) * 26 * MM
for o in (2.2, 6.0): s = stitch(hem - o * MM, round_); h += 0.22 * MM * s; thread = np.maximum(thread, s)

# ---- soft folds, and the grain of the hide
warp = np.stack([noise(p / (17 * MM), k) for k in (21, 22, 23)], 1) * 5 * MM; q = (p + warp)
q = np.stack([q @ fwd / (6.5 * MM), q @ thumbward / (26 * MM), q @ palmward / (26 * MM)], 1); fold = 1 - np.abs(noise(q, 31)); slack = np.clip(0.35 + 0.8 * gauss(along - 12 * MM, 22 * MM) + 0.7 * gauss(np.linalg.norm(p - joint['thumb-metacarpal'], axis=1), 26 * MM), 0, 1.1) * (1 - 0.65 * finger)
h += slack * 0.75 * MM * (fold ** 3 * -0.8 + 0.7 * noise(q * 0.6, 33))
grain = np.abs(noise(p / (0.95 * MM), 41)) * 0.6 + np.abs(noise(p / (0.5 * MM), 42)) * 0.4; h += 0.085 * MM * grain * (1 - 0.8 * thread); h += 0.05 * MM * noise(p / (2.2 * MM), 43)

# ---- how it all catches the light
H = np.zeros((N, N)); H[inside] = h
hole = ~inside; idx = distance_transform_edt(hole, return_distances=False, return_indices=True); fill = lambda im: im[idx[0], idx[1]]
H = fill(H); Pf = fill(pos)
long = lambda ax: np.linalg.norm((np.roll(pos, -1, ax) - np.roll(pos, 1, ax)) / 2, axis=2)
good = inside & np.roll(inside, 1, 0) & np.roll(inside, -1, 0) & np.roll(inside, 1, 1) & np.roll(inside, -1, 1) & (np.maximum(long(0), long(1)) < 1 * MM)
per = np.where(good, (long(0) + long(1)) / 2, 0); gi = distance_transform_edt(~good, return_distances=False, return_indices=True); per = gaussian_filter(per[gi[0], gi[1]], 6)
du = (np.roll(H, -1, 1) - np.roll(H, 1, 1)) / 2 / per; dv = (np.roll(H, -1, 0) - np.roll(H, 1, 0)) / 2 / per
bump = np.stack([-du, -dv, np.ones_like(du)], 2); bump = unit(bump)

# ---- colour: worn hide, dark in the creases, pale where it rubs, dirty where it works
hollow = np.clip((gaussian_filter(H, 7) - H) / (0.42 * MM), -1, 1)[inside]
lin = lambda hexa: (np.array([int(hexa[i:i + 2], 16) for i in (1, 3, 5)]) / 255) ** 2.2
hide, pale, dark, tan, cord = lin('#7a5433'), lin('#a5805a'), lin('#33221a'), lin('#654428'), lin('#b9a27c')
col = np.tile(hide, (len(p), 1)); mix = lambda c, k: col + (c - col) * np.clip(k, 0, 1)[:, None]
col = mix(tan, patch * 0.85); col = mix(tan, 0.45 * step(noise(p / (24 * MM), 51), -0.1, 0.8)); col = mix(pale, 0.55 * wear * (0.55 + 0.45 * noise(p / (2.6 * MM), 52))); col = mix(pale, 0.22 * step(noise(p / (7 * MM), 53), 0.25, 0.8))
col = mix(dark, 0.42 * grime * (0.6 + 0.4 * noise(p / (4 * MM), 54)) + 0.3 * step(noise(p / (12 * MM), 55), 0.35, 0.9)); col = mix(dark, 0.72 * np.maximum(hollow, 0)); col = mix(pale, 0.3 * np.maximum(-hollow, 0)); col = mix(dark, 0.35 * gauss(seam - 1.7 * MM, 0.9 * MM)); col = mix(cord, 0.6 * thread)
col *= (1 + 0.07 * noise(p / (0.8 * MM), 56))[:, None]
C = np.zeros((N, N, 3)); C[inside] = np.clip(col, 0, 1) ** (1 / 2.2); C = fill(C)
gloss = 0.8 - 0.2 * wear - 0.1 * patch + 0.1 * np.maximum(hollow, 0) + 0.05 * noise(p / (5 * MM), 61); R = np.zeros((N, N)); R[inside] = np.clip(gloss, 0.4, 1); R = fill(R)

small = lambda im: im.reshape(SIZE, OVER, SIZE, OVER, -1).mean((1, 3))
save = lambda name, im, q: Image.fromarray((np.clip(im, 0, 1) * 255 + 0.5).astype('u1').squeeze()).save(ROOT / name, quality=q, method=6)
save('glove_color.webp', small(C), 88); save('glove_bumps.webp', unit(small(bump)) * 0.5 + 0.5, 92); rough = small(R); save('glove_shine.webp', np.concatenate([np.ones_like(rough), rough, np.zeros_like(rough)], 2), 80)
print('wrist to cut', cut, 'mean mm per texel', per.mean() / MM * OVER, 'backs', back, {f.name: f.stat().st_size for f in ROOT.glob('glove_*')})
