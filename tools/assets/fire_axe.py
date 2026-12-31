"""Makes the fire axe out of our own hatchet: the handle straightened and more than twice as long, the head a little bigger and painted red down to the bit, a pick at the back, black tape where the hands go.

    python tools/assets/fire_axe.py            (needs numpy and Pillow; from the top folder of the project)

Reads game/public/assets/weapons/hatchet.glb and writes fire_axe.glb beside it. Like the hatchet it lies along x: head at -x, edge down."""
import io, json, os, struct
import numpy as np
from PIL import Image, ImageDraw

HERE = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'game', 'public', 'assets', 'weapons')
LEAN, PIVOT = 0.216, np.array([-0.16, 0.113])  # how far the old handle leans, and round what it is turned straight
NECK, LONG, THIN, HEAD, PICK = -0.095, 0.80, 0.82, 1.16, 0.115  # where the head ends (m), the new length, the handle against the old one, the head against the old one, the pick (m)

raw = open(os.path.join(HERE, 'hatchet.glb'), 'rb').read()
n = struct.unpack('<I', raw[12:16])[0]
doc, data = json.loads(raw[20:20 + n]), raw[28 + n:]
TYPES = {5126: '<f4', 5123: '<u2', 5125: '<u4'}


def read(i):
    a = doc['accessors'][i]; v = doc['bufferViews'][a['bufferView']]; c = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3}[a['type']]
    return np.frombuffer(data, TYPES[a['componentType']], a['count'] * c, v.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(-1, c).astype(float)


def view_bytes(i):
    v = doc['bufferViews'][i]; o = v.get('byteOffset', 0); return data[o:o + v['byteLength']]


prim = doc['meshes'][0]['primitives'][0]; at = prim['attributes']
P, N, U, F = read(at['POSITION']), read(at['NORMAL']), read(at['TEXCOORD_0']), read(prim['indices']).astype(int).reshape(-1, 3)
c, s = np.cos(LEAN), np.sin(LEAN); turn = np.array([[c, -s], [s, c]])
P[:, :2] = (P[:, :2] - PIVOT) @ turn.T; N[:, :2] = N[:, :2] @ turn.T  # the handle runs along +x through 0 now
mid = PIVOT[0] * 0; neck = NECK - PIVOT[0]
centre = np.array([(P[f, 0].mean()) for f in F])
tex_view = doc['images'][doc['textures'][doc['materials'][0]['pbrMetallicRoughness']['baseColorTexture']['index']]['source']]['bufferView']
skin = Image.open(io.BytesIO(view_bytes(tex_view))).convert('RGB'); W, H = skin.size

# what is what, on the picture: the wood that sticks out of the eye of the head is wood too
rgb = np.asarray(skin).astype(float); uv = U[F].mean(1) % 1; seen = rgb[(uv[:, 1] * (H - 1)).astype(int), (uv[:, 0] * (W - 1)).astype(int)]
wooden = seen[:, 0] > seen[:, 2] * 1.6
low = P[:, 1].min()
masks = {k: Image.new('L', (W, H), 0) for k in ('red', 'bit', 'tape', 'wood')}; draw = {k: ImageDraw.Draw(m) for k, m in masks.items()}
end = P[:, 0].max()
for f, x, w in zip(F, centre, wooden):
    y = P[f, 1].mean(); kind = ('bit' if y < low + 0.03 else 'red') if x < neck and not w else 'tape' if x > neck + (end - neck) * 0.42 and x < neck + (end - neck) * 0.96 else 'wood'
    t = [(U[i, 0] % 1 * W, U[i, 1] % 1 * H) for i in f]; draw[kind].polygon(t, fill=255); draw[kind].line(t + t[:1], fill=255, width=3)
light = rgb.mean(2, keepdims=True); m = {k: np.asarray(v).astype(float)[..., None] / 255 for k, v in masks.items()}
grain = np.clip(light / 70, 0.55, 1.35); red = np.array([150, 22, 16]) * grain; worn = np.clip((light - 92) / 30, 0, 1); red = red * (1 - worn) + np.array([120, 116, 110]) * worn
steel = np.clip(light * 1.5 + 40, 0, 215) * np.array([1, 0.99, 0.96]); tape = np.array([25, 25, 26]) * np.clip(light / 95, 0.7, 1.5); wood = np.clip(rgb * np.array([1.12, 1.08, 1.0]) + 12, 0, 255)
out = rgb * (1 - m['wood']) + wood * m['wood']; out = out * (1 - m['tape']) + tape * m['tape']; out = out * (1 - m['red']) + red * m['red']; out = out * (1 - m['bit']) + steel * m['bit']

# the shape
hx = (P[:, 0] < neck) | ((P[:, 1] < -0.036) & (P[:, 0] < neck + 0.06)); k = (LONG - 0.05) / (end - neck)
Q, M = P.copy(), N.copy()
Q[hx] *= HEAD
Q[~hx, 0] = neck * HEAD + (P[~hx, 0] - neck) * k; t = np.clip((P[~hx, 0] - neck) / 0.03, 0, 1); squash = HEAD * (1 - t) + THIN * t
Q[~hx, 1] = P[~hx, 1] * squash; Q[~hx, 2] = P[~hx, 2] * squash; M[~hx, 0] /= k; M[~hx, 1:] /= THIN; M /= np.linalg.norm(M, axis=1, keepdims=True)
# the pick: from the flat back of the head to a point, bent down a little
back = Q[hx]; top = back[:, 1].max(); near = back[back[:, 1] > top - 0.012]; x0, x1, z0, z1 = near[:, 0].min(), near[:, 0].max(), near[:, 2].min(), near[:, 2].max()
rings = []
for i in range(5):
    q = i / 4; w = (1 - q) ** 0.85 * 0.92 + 0.02; mx = (x0 + x1) / 2 + 0.028 * q ** 2; y = top - 0.006 + PICK * q; a, b = (x1 - x0) / 2 * w, (z1 - z0) / 2 * w
    rings.append(np.array([[mx - a, y, -b], [mx + a, y, -b], [mx + a, y, b], [mx - a, y, b]]))
reds = [i for i, (x, w) in enumerate(zip(centre, wooden)) if x < neck and not w and P[F[i], 1].mean() > low + 0.07]; spot = U[F[reds[len(reds) // 2]]].mean(0)
bits = [i for i, (x, w) in enumerate(zip(centre, wooden)) if x < neck and not w and P[F[i], 1].mean() < low + 0.015]; bare = U[F[bits[len(bits) // 2]]].mean(0)
pos, nor, tex, idx = [Q], [M], [U], [F]; count = len(Q)
for i in range(4):
    for j in range(4):
        a, b, c_, d = rings[i][j], rings[i][(j + 1) % 4], rings[i + 1][(j + 1) % 4], rings[i + 1][j]; nn = np.cross(d - a, b - a); nn = nn / (np.linalg.norm(nn) or 1); mids = (a + b + c_ + d) / 4 - np.array([(x0 + x1) / 2, 0, 0]); mids[1] = 0
        quad = [a, b, c_, d]; flip = nn @ mids < 0; nn = -nn if flip else nn
        pos.append(np.array(quad)); nor.append(np.tile(nn, (4, 1))); tex.append(np.tile(bare if i == 3 else spot, (4, 1)) + np.array([[0, 0], [1, 0], [1, 1], [0, 1]]) * 0.002)
        g = np.array([[0, 1, 2], [0, 2, 3]]); g = g if flip else g[:, ::-1]; idx.append(g + count); count += 4
Q, M, U2, F2 = np.concatenate(pos), np.concatenate(nor), np.concatenate(tex), np.concatenate(idx)
Q[:, 1] -= Q[:, 1].min()

# a new file with the same material
buf = io.BytesIO(); Image.fromarray(np.clip(out, 0, 255).astype('u1')).save(buf, 'JPEG', quality=88)
parts, views, acc = [], [], []


def put(b, target=None):
    o = sum(len(p) for p in parts); parts.append(b + b'\0' * (-len(b) % 4)); views.append({'buffer': 0, 'byteOffset': o, 'byteLength': len(b), **({'target': target} if target else {})}); return len(views) - 1


for arr, kind, ct in ((Q, 'VEC3', '<f4'), (M, 'VEC3', '<f4'), (U2, 'VEC2', '<f4')):
    v = put(arr.astype(ct).tobytes(), 34962); acc.append({'bufferView': v, 'componentType': 5126, 'count': len(arr), 'type': kind, **({'min': arr.min(0).tolist(), 'max': arr.max(0).tolist()} if len(acc) == 0 else {})})
v = put(F2.astype('<u2' if count < 65536 else '<u4').tobytes(), 34963); acc.append({'bufferView': v, 'componentType': 5123 if count < 65536 else 5125, 'count': int(F2.size), 'type': 'SCALAR'})
for i, im in enumerate(doc['images']):
    old = im['bufferView']; im['bufferView'] = put(buf.getvalue() if old == tex_view else view_bytes(old)); im['mimeType'] = 'image/jpeg' if old == tex_view else im.get('mimeType', 'image/png')
doc['bufferViews'], doc['accessors'], doc['buffers'] = views, acc, [{'byteLength': sum(len(p) for p in parts)}]
doc['meshes'] = [{'name': 'fire_axe', 'primitives': [{'attributes': {'POSITION': 0, 'NORMAL': 1, 'TEXCOORD_0': 2}, 'indices': 3, 'material': 0}]}]; doc['nodes'][0]['name'] = 'fire_axe'; doc['asset'] = {'version': '2.0', 'generator': 'tools/assets/fire_axe.py'}
js = json.dumps(doc, separators=(',', ':')).encode(); js += b' ' * (-len(js) % 4); body = b''.join(parts)
with open(os.path.join(HERE, 'fire_axe.glb'), 'wb') as f:
    f.write(struct.pack('<III', 0x46546C67, 2, 28 + len(js) + len(body)) + struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(body), 0x004E4942) + body)
print('fire_axe.glb', (28 + len(js) + len(body)) // 1024, 'KB', len(F2), 'triangles', Q.min(0).round(3), Q.max(0).round(3), 'handle at y', round(float(np.median(Q[Q[:, 0] > 0.3][:, 1])), 3))
