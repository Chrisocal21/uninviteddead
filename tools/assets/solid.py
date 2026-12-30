"""Solid shapes from numbers, and their pictures: what `guns.py` is made with. Nothing here comes from another model or picture.

A part is a function that says how far a point is from its skin (mm, negative inside). From that one function come the mesh, the exact way the
skin faces, where its edges are worn bright and where dirt sits. Blender only makes the mesh lighter and lays it out flat.
"""
import json, pathlib, struct, subprocess, sys, tempfile
from concurrent.futures import ThreadPoolExecutor
import numpy as np

F = np.float32
near = lambda a, lo, hi: np.minimum(np.maximum(a, lo), hi)
ease = lambda a, lo, hi: (lambda t: t * t * (3 - 2 * t))(near((a - lo) / (hi - lo), 0, 1))
unit = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)
mix = lambda a, b, t: a + (b - a) * t


# ---- shapes: every one takes x, y, z (or two of them) in mm
def join(a, b, k=0.0):
    """Both, with a soft fillet of about k where they meet."""
    if not k: return np.minimum(a, b)
    h = near(0.5 + 0.5 * (b - a) / k, 0, 1); return mix(b, a, h) - k * h * (1 - h)
def cut(a, b, k=0.0):
    """a without b, the edge softened by k."""
    return -join(-a, b, k)
def both(a, b, k=0.0): return -join(-a, -b, k)
def block(x, y, z, at, half, r=0.0):
    q = [np.abs(v - c) - h + r for v, c, h in zip((x, y, z), at, half)]
    return np.sqrt(sum(np.maximum(v, 0) ** 2 for v in q)) + np.minimum(np.maximum(np.maximum(q[0], q[1]), q[2]), 0) - r
def ball(x, y, z, at, r): return np.sqrt((x - at[0]) ** 2 + (y - at[1]) ** 2 + (z - at[2]) ** 2) - r
def thick(d, across, half, r=0.0):
    """A flat outline (its distance `d`) made `half` thick to both sides, its edges rounded by r."""
    a, b = d + r, np.abs(across) - half + r
    return np.sqrt(np.maximum(a, 0) ** 2 + np.maximum(b, 0) ** 2) + np.minimum(np.maximum(a, b), 0) - r
def rod(a, b, along, r, lo, hi, soft=0.0):
    """A round bar: a and b across it, `along` from lo to hi. r may change along it."""
    return thick(np.sqrt(a * a + b * b) - r, along - (lo + hi) / 2, (hi - lo) / 2, soft)
def pill(x, y, z, a, b, ra, rb=None):
    a, b = np.array(a, F), np.array(b, F); rb = ra if rb is None else rb; d = b - a
    t = near(((x - a[0]) * d[0] + (y - a[1]) * d[1] + (z - a[2]) * d[2]) / float(d @ d), 0, 1)
    return np.sqrt((x - a[0] - d[0] * t) ** 2 + (y - a[1] - d[1] * t) ** 2 + (z - a[2] - d[2] * t) ** 2) - (ra + (rb - ra) * t)
def corners(points, n=5):
    """An outline with its corners rounded: (a, b) or (a, b, how much)."""
    out = []
    P = [np.array(p[:2], float) for p in points]
    for i, p in enumerate(points):
        r = p[2] if len(p) > 2 else 0
        if not r: out.append(P[i]); continue
        u, v = P[i - 1] - P[i], P[(i + 1) % len(P)] - P[i]; u, v = u / np.linalg.norm(u) * r, v / np.linalg.norm(v) * r
        for t in np.linspace(0, 1, n): out.append(P[i] + u * (1 - t) ** 2 + v * t * t)
    return np.array(out, F)
def outline(a, b, points):
    """How far a point is from a closed outline, negative inside."""
    pts = points if isinstance(points, np.ndarray) else corners(points); best = np.full(a.shape, 1e12, F); sign = np.ones(a.shape, F)
    for i in range(len(pts)):
        p, q = pts[i], pts[i - 1]; e = q - p; wa, wb = a - p[0], b - p[1]
        t = near((wa * e[0] + wb * e[1]) / max(float(e @ e), 1e-9), 0, 1); best = np.minimum(best, (wa - e[0] * t) ** 2 + (wb - e[1] * t) ** 2)
        c1, c2, c3 = b >= p[1], b < q[1], e[0] * wb > e[1] * wa; sign = np.where((c1 & c2 & c3) | (~c1 & ~c2 & ~c3), -sign, sign)
    return sign * np.sqrt(best)
def oval(a, b, wide, high, n=2.0):
    """A squarish oval: n = 2 is round, more is squarer. Sizes may change from point to point."""
    k = np.minimum(wide, high); q = (np.abs(a / wide) ** n + np.abs(b / high) ** n + 1e-9) ** (1 / n)
    return (q - 1) * k / np.maximum(1, 0.35 + 0.65 * q)
def curve(z, table):
    """Smooth numbers along something: [(where, value), ...]."""
    t = np.array(table, float); x, v = t[:, 0], t[:, 1]; s = np.gradient(v, x); i = near(np.searchsorted(x, z) - 1, 0, len(x) - 2).astype(int); h = x[i + 1] - x[i]; u = near((z - x[i]) / h, 0, 1)
    return ((2 * u ** 3 - 3 * u ** 2 + 1) * v[i] + (u ** 3 - 2 * u ** 2 + u) * h * s[i] + (3 * u ** 2 - 2 * u ** 3) * v[i + 1] + (u ** 3 - u ** 2) * h * s[i + 1]).astype(F)
def ribs(v, pitch): return np.abs((v / pitch) % 1 - 0.5) * 2 * (pitch / 2)  # 0 in a groove's middle, half the pitch between two


# ---- noise that is the same every time
def _hash(i, j, k, seed):
    h = (i.astype(np.uint32) * np.uint32(374761393) + j.astype(np.uint32) * np.uint32(668265263) + k.astype(np.uint32) * np.uint32(2147483647) + np.uint32(seed * 1274126177 & 0xffffffff)); h = (h ^ (h >> np.uint32(13))) * np.uint32(1274126177); return ((h ^ (h >> np.uint32(16))) & np.uint32(0xffff)).astype(F) / 65535
def noise(p, size, seed=0, more=0):
    """Soft bumps about `size` mm wide, 0 to 1; `more` adds finer ones on top."""
    with np.errstate(over='ignore'):
        out, share, total = 0, 1.0, 0.0
        for o in range(more + 1):
            q = p / (size / 2 ** o) + 1000.0; b = np.floor(q); f = (q - b).astype(F); f = f * f * (3 - 2 * f); i, j, k = (b[..., c].astype(np.int64) for c in range(3)); v = 0
            for a in (0, 1):
                for c in (0, 1):
                    for d in (0, 1): v = v + _hash(i + a, j + c, k + d, seed + o * 17) * (f[..., 0] if a else 1 - f[..., 0]) * (f[..., 1] if c else 1 - f[..., 1]) * (f[..., 2] if d else 1 - f[..., 2])
            out = out + v * share; total += share; share *= 0.5
        return out / total


# ---- from the function to a mesh
def slope(f, p, h=0.12):
    """Which way the skin faces: how the distance grows, asked at four points round each."""
    out = 0
    for s in ((1, -1, -1), (-1, -1, 1), (-1, 1, -1), (1, 1, 1)): s = np.array(s, F); out = out + s * f(p + s * h)[..., None]
    return unit(out)
def skin(f, lo, hi, step):
    """The surface as four-sided faces, one point in every cell the skin passes through."""
    lo, hi = np.array(lo, float) - 2 * step, np.array(hi, float) + 2 * step; n = np.ceil((hi - lo) / step).astype(int) + 1; B = 8
    axis = [(lo[k] + step * np.arange(n[k])).astype(F) for k in range(3)]; v = np.full(n, 1e3, F)
    # only blocks the skin can pass through are worked out
    m = [np.arange(0, n[k], B) for k in range(3)]; mid = np.stack(np.meshgrid(*[axis[k][np.minimum(m[k] + B // 2, n[k] - 1)] for k in range(3)], indexing='ij'), -1); far = f(mid.reshape(-1, 3)).reshape(mid.shape[:3]); reach = step * B * 0.5 * 3 ** 0.5 * 1.5 + step * 2
    want = np.abs(far) < reach; todo = np.argwhere(want)
    for a, b, c in np.argwhere(~want): v[m[0][a]:m[0][a] + B, m[1][b]:m[1][b] + B, m[2][c]:m[2][c] + B] = far[a, b, c]
    def some(s):
        part = todo[s:s + 60]; cells = [np.minimum(m[k][part[:, k]][:, None] + np.arange(B), n[k] - 1) for k in range(3)]
        q = np.stack([np.broadcast_to(axis[0][cells[0]][:, :, None, None], (len(part), B, B, B)), np.broadcast_to(axis[1][cells[1]][:, None, :, None], (len(part), B, B, B)), np.broadcast_to(axis[2][cells[2]][:, None, None, :], (len(part), B, B, B))], -1)
        d = f(q.reshape(-1, 3)).reshape(len(part), B, B, B); v[cells[0][:, :, None, None], cells[1][:, None, :, None], cells[2][:, None, None, :]] = d
    with ThreadPoolExecutor(8) as pool: list(pool.map(some, range(0, len(todo), 60)))
    s = v < 0; C = [(a, b, c) for a in (0, 1) for b in (0, 1) for c in (0, 1)]; take = lambda g, o: g[o[0]:n[0] - 1 + o[0], o[1]:n[1] - 1 + o[1], o[2]:n[2] - 1 + o[2]]
    inside = sum(take(s, o).astype(np.uint8) for o in C); cell = np.argwhere((inside > 0) & (inside < 8)); name = np.full([k - 1 for k in n], -1, np.int64); name[tuple(cell.T)] = np.arange(len(cell))
    val = {o: v[tuple((cell + o).T)] for o in C}; at = np.zeros((len(cell), 3)); hits = np.zeros(len(cell))
    for o in C:
        for k in range(3):
            if o[k]: continue
            e = tuple(x + (i == k) for i, x in enumerate(o)); a, b = val[o], val[e]; c = (a < 0) != (b < 0); t = np.where(c, a / np.where(c, a - b, 1), 0); at += np.where(c[:, None], np.array(o) + t[:, None] * np.eye(3)[k], 0); hits += c
    pts = (lo + (cell + at / hits[:, None]) * step).astype(F); faces = []
    for k in range(3):
        a, b = (k + 1) % 3, (k + 2) % 3; e = [slice(None)] * 3; e[k] = slice(0, n[k] - 1); g = [slice(None)] * 3; g[k] = slice(1, n[k]); one, two = s[tuple(e)], s[tuple(g)]; E = np.argwhere(one != two); E = E[(E[:, a] > 0) & (E[:, b] > 0) & (E[:, a] < n[a] - 1) & (E[:, b] < n[b] - 1)]
        ring = [E.copy() for _ in range(4)]; ring[1][:, a] -= 1; ring[2][:, a] -= 1; ring[2][:, b] -= 1; ring[3][:, b] -= 1; q = np.stack([name[tuple(r.T)] for r in ring], 1); flip = ~one[tuple(E.T)]; q[flip] = q[flip][:, ::-1]; faces.append(q)
    for _ in range(3): d = f(pts); pts = pts - np.clip(d, -step, step)[:, None] * slope(f, pts)  # onto the skin itself
    return pts, np.concatenate(faces), Known(v, lo, step)
class Known:
    """The same distances read back from the grid they were worked out on: rough, but quick. Good to a few mm from the skin."""
    def __init__(self, v, lo, step): self.v, self.lo, self.step, self.top = v, lo.astype(F), step, np.array(v.shape) - 2
    def __call__(self, p):
        q = (p - self.lo) / self.step; i = np.clip(np.floor(q).astype(np.int32), 0, self.top); f = np.clip(q - i, 0, 1).astype(F); out = 0
        for a in (0, 1):
            for b in (0, 1):
                for c in (0, 1): out = out + self.v[i[:, 0] + a, i[:, 1] + b, i[:, 2] + c] * (f[:, 0] if a else 1 - f[:, 0]) * (f[:, 1] if b else 1 - f[:, 1]) * (f[:, 2] if c else 1 - f[:, 2])
        return out + np.abs(q - np.clip(q, 0, self.top + 1)).max(1) * self.step
def turned(profile, sides, y=0.0, x=0.0):
    """A turned part: (z, r) points from one end to the other, round an axis along z."""
    prof = np.array(profile, float); a = np.arange(sides) / sides * 2 * np.pi; pts = np.stack([np.concatenate([x + r * np.cos(a) for _, r in prof]), np.concatenate([y + r * np.sin(a) for _, r in prof]), np.repeat(prof[:, 0], sides)], 1).astype(F)
    f = [(i * sides + j, i * sides + (j + 1) % sides, (i + 1) * sides + (j + 1) % sides, (i + 1) * sides + j) for i in range(len(prof) - 1) for j in range(sides)]; return pts, np.array(f)


# ---- Blender: fewer triangles, and every part laid out flat on one picture
LAYS = r'''
import bpy, sys, time, numpy as np; t0 = time.time()
src, out = sys.argv[sys.argv.index('--') + 1:]; d = np.load(src, allow_pickle=True); names = list(d['names']); objs = []
bpy.ops.wm.read_factory_settings(use_empty=True)
for k, n in enumerate(names):
    me = bpy.data.meshes.new(n); me.from_pydata(d[f'p{k}'].tolist(), [], d[f'f{k}'].tolist()); me.update(); o = bpy.data.objects.new(n, me); bpy.context.collection.objects.link(o); objs.append(o)
    bpy.context.view_layer.objects.active = o; o.select_set(True); me.calc_loop_triangles(); have, want = len(me.loop_triangles), int(d['tris'][k])
    if want and have > want: m = o.modifiers.new('fewer', 'DECIMATE'); m.ratio = want / have; m.use_collapse_triangulate = True; bpy.ops.object.modifier_apply(modifier='fewer')
    m = o.modifiers.new('tri', 'TRIANGULATE'); bpy.ops.object.modifier_apply(modifier='tri')
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.dissolve_degenerate(threshold=0.02); bpy.ops.mesh.quads_convert_to_tris(); bpy.ops.uv.smart_project(angle_limit=float(d['angle'][k]), island_margin=0.0, area_weight=0.0, correct_aspect=False, scale_to_bounds=False); bpy.ops.object.mode_set(mode='OBJECT'); o.select_set(False); print('DONE', n, round(time.time() - t0, 1))
for o in objs: o.select_set(True)
bpy.context.view_layer.objects.active = objs[0]; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.average_islands_scale(); bpy.ops.object.mode_set(mode='OBJECT')
for k, o in enumerate(objs):
    uv = o.data.uv_layers.active.data; a = np.empty(len(uv) * 2, 'f4'); uv.foreach_get('uv', a); uv.foreach_set('uv', a * float(d['dense'][k]))
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.pack_islands(rotate=True, scale=True, margin_method='FRACTION', margin=float(d['margin']), shape_method=str(d['way'])); bpy.ops.object.mode_set(mode='OBJECT')
print('PACKED', round(time.time() - t0)); res = {}
for k, o in enumerate(objs):
    me = o.data; n = len(me.polygons); v = np.empty(len(me.vertices) * 3, 'f4'); me.vertices.foreach_get('co', v); i = np.empty(n * 3, 'i4'); me.polygons.foreach_get('vertices', i); a = np.empty(n * 6, 'f4'); me.uv_layers.active.data.foreach_get('uv', a); res[f'p{k}'], res[f'f{k}'], res[f'uv{k}'] = v.reshape(-1, 3), i.reshape(-1, 3), a.reshape(-1, 3, 2)
np.savez(out, **res); print('LAID', [len(o.data.polygons) for o in objs], round(time.time() - t0), 's')
'''
def lay_flat(parts, blender, way='CONCAVE', margin=0.0022):
    """parts: [(name, points, faces, triangles wanted, picture share, seam angle)]. Gives points, triangles and a picture place for each corner."""
    with tempfile.TemporaryDirectory() as tmp:
        t = pathlib.Path(tmp); data = {'names': np.array([p[0] for p in parts]), 'tris': np.array([p[3] for p in parts]), 'dense': np.array([p[4] for p in parts]), 'angle': np.array([p[5] for p in parts]), 'margin': margin, 'way': way}
        for k, p in enumerate(parts): data[f'p{k}'], data[f'f{k}'] = p[1], p[2]
        np.savez(t / 'in.npz', **data); (t / 'lay.py').write_text(LAYS); r = subprocess.run([blender, '-b', '--factory-startup', '-P', str(t / 'lay.py'), '--', str(t / 'in.npz'), str(t / 'out.npz')], capture_output=True, text=True)
        if not (t / 'out.npz').exists(): sys.exit(r.stdout[-3000:] + r.stderr[-3000:])
        print('\n'.join(l for l in r.stdout.splitlines() if l[:4] in ('DONE', 'LAID', 'PACK')))
        with np.load(t / 'out.npz') as d: return [(d[f'p{k}'], d[f'f{k}'], d[f'uv{k}']) for k in range(len(parts))]

FEWER = r'''
import bpy, sys, numpy as np
src, out = sys.argv[sys.argv.index('--') + 1:]; d = np.load(src); bpy.ops.wm.read_factory_settings(use_empty=True)
me = bpy.data.meshes.new('small'); me.from_pydata(d['p'].tolist(), [], d['f'].tolist()); me.update(); uv = me.uv_layers.new(name='uv'); uv.data.foreach_set('uv', d['uv'].reshape(-1)); o = bpy.data.objects.new('small', me); bpy.context.collection.objects.link(o); bpy.context.view_layer.objects.active = o; o.select_set(True)
m = o.modifiers.new('fewer', 'DECIMATE'); m.ratio = int(d['want']) / len(me.polygons); m.use_collapse_triangulate = True; bpy.ops.object.modifier_apply(modifier='fewer'); m = o.modifiers.new('tri', 'TRIANGULATE'); bpy.ops.object.modifier_apply(modifier='tri')
me = o.data; n = len(me.polygons); v = np.empty(len(me.vertices) * 3, 'f4'); me.vertices.foreach_get('co', v); i = np.empty(n * 3, 'i4'); me.polygons.foreach_get('vertices', i); a = np.empty(n * 6, 'f4'); me.uv_layers.active.data.foreach_get('uv', a); np.savez(out, p=v.reshape(-1, 3), f=i.reshape(-1, 3), uv=a.reshape(-1, 3, 2))
'''
def fewer(p, f, uv, want, blender):
    """The same thing in fewer triangles, on the same picture: for where it lies about."""
    with tempfile.TemporaryDirectory() as tmp:
        t = pathlib.Path(tmp); np.savez(t / 'in.npz', p=p, f=f, uv=uv, want=want); (t / 'few.py').write_text(FEWER); r = subprocess.run([blender, '-b', '--factory-startup', '-P', str(t / 'few.py'), '--', str(t / 'in.npz'), str(t / 'out.npz')], capture_output=True, text=True)
        if not (t / 'out.npz').exists(): sys.exit(r.stdout[-3000:] + r.stderr[-3000:])
        with np.load(t / 'out.npz') as d: return d['p'], d['f'], d['uv']


# ---- from corners to the points a graphics chip wants, and the picture's spots laid back on the part
def split(p, f, uv):
    """One point for each place on the picture; points on two sides of a seam face each their own way."""
    key = np.concatenate([f.reshape(-1, 1).astype(np.int64), np.round(uv.reshape(-1, 2) * 65536).astype(np.int64)], 1); one, first, back = np.unique(key, axis=0, return_index=True, return_inverse=True); back = back.reshape(-1); t = back.reshape(-1, 3); q = p[one[:, 0]]; w = uv.reshape(-1, 2)[first]
    a, b, c = (q[t[:, k]] for k in range(3)); face = np.cross(b - a, c - a); n = np.zeros_like(q)
    for k in range(3):
        u, v = q[t[:, (k + 1) % 3]] - q[t[:, k]], q[t[:, (k + 2) % 3]] - q[t[:, k]]; ang = np.arccos(near((unit(u) * unit(v)).sum(-1), -1, 1)); np.add.at(n, t[:, k], unit(face) * ang[:, None])
    return q.astype(F), unit(n).astype(F), w.astype(F), t.astype(np.uint32)
def spots(size, q, n, w, t, reach=0):
    """For every spot of the picture this part covers: where it is, how the mesh faces there, and the picture's own two ways across it."""
    rows = []; P = w * np.array([size, size]) ; P[:, 1] = size - P[:, 1]
    for i, tri in enumerate(t):
        a = P[tri]; lo = np.maximum(np.floor(a.min(0) - 0.5).astype(int), 0); hi = np.minimum(np.ceil(a.max(0) + 0.5).astype(int) + 1, size); x, y = np.meshgrid(np.arange(lo[0], hi[0]), np.arange(lo[1], hi[1])); x, y = x.ravel(), y.ravel(); (x0, y0), (x1, y1), (x2, y2) = a; det = (y1 - y2) * (x0 - x2) + (x2 - x1) * (y0 - y2)
        if abs(det) < 1e-9: continue
        px, py = x + 0.5, y + 0.5; u = ((y1 - y2) * (px - x2) + (x2 - x1) * (py - y2)) / det; v = ((y2 - y0) * (px - x2) + (x0 - x2) * (py - y2)) / det; s = 1 - u - v; e = 0.02
        m = (u >= -e) & (v >= -e) & (s >= -e)
        if m.any(): rows.append(np.stack([x[m], y[m], np.full(m.sum(), i), u[m], v[m], s[m]], 1))
    r = np.concatenate(rows); tri = t[r[:, 2].astype(int)]; W = r[:, 3:6][..., None]; pos = (q[tri] * W).sum(1); nor = unit((n[tri] * W).sum(1)); A, B, C = (q[tri[:, k]] for k in range(3)); a, b, c = (w[tri[:, k]] for k in range(3)); e1, e2, d1, d2 = B - A, C - A, b - a, c - a
    s = np.sign(d1[:, 0] * d2[:, 1] - d2[:, 0] * d1[:, 1])[:, None]; T = (e1 * d2[:, 1:] - e2 * d1[:, 1:]) * s; B_ = (e2 * d1[:, :1] - e1 * d2[:, :1]) * s; T = unit(T - nor * (T * nor).sum(-1, keepdims=True)); B_ = unit(B_ - nor * (B_ * nor).sum(-1, keepdims=True))
    return r[:, 0].astype(int), r[:, 1].astype(int), pos.astype(F), nor.astype(F), T.astype(F), B_.astype(F)
def spread(image, have, n=24):
    """Fills the gaps between the pieces with the colour next to them, so seams do not show from far away."""
    from scipy.ndimage import distance_transform_edt
    i = distance_transform_edt(~have, return_distances=False, return_indices=True); return image[i[0], i[1]]
def smaller(image, by): h, w = image.shape[:2]; return image.reshape(h // by, by, w // by, by, -1).mean((1, 3))
srgb = lambda c: np.where(c <= 0.0031308, c * 12.92, 1.055 * np.maximum(c, 1e-9) ** (1 / 2.4) - 0.055)
def line(hexed): n = int(hexed.lstrip('#'), 16); c = np.array([n >> 16, n >> 8 & 255, n & 255]) / 255; return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4).astype(F)
# an engraver's letters, drawn as strokes on a grid 4 wide and 6 high
LETTERS = {k: [[(int(q[0]), int(q[1])) for q in stroke.split()] for stroke in v.split('|')] for k, v in {
    'A': '00 26 40|12 32', 'C': '45 36 16 05 01 10 30 41', 'E': '46 06 00 40|03 33', 'H': '00 06|40 46|03 43', 'I': '20 26', 'L': '06 00 40', 'M': '00 06 23 46 40', 'N': '00 06 40 46', 'O': '10 01 05 16 36 45 41 30 10', 'P': '00 06 36 45 44 33 03',
    'R': '00 06 36 45 44 33 03|23 40', 'S': '45 36 16 05 04 13 33 42 41 30 10 01', 'T': '06 46|20 26', 'G': '45 36 16 05 01 10 30 41 43 23', 'D': '00 06 26 44 42 20 00', 'x': '00 44|04 40', '0': '10 01 05 16 36 45 41 30 10', '1': '14 26 20', '2': '05 16 36 45 44 00 40', '4': '30 36 02 42', '9': '10 30 41 45 36 16 05 04 13 33 44', '/': '00 46', '-': '13 33', ' ': ''}.items() if v or k == ' '}
def engraved(words, high):
    """How far a point (right, up from the lower left corner, mm) is from the letters' strokes."""
    k = high / 6; lines = [((q[0] + i * 5.6) * k, q[1] * k, (r[0] + i * 5.6) * k, r[1] * k) for i, c in enumerate(words) for stroke in LETTERS[c] for q, r in zip(stroke, stroke[1:])]
    def at(right, up):
        best = np.full(right.shape, 9.0, F); m = (right > -2) & (right < len(words) * 5.6 * k + 2) & (up > -2) & (up < high + 2); a, b, d = right[m], up[m], best[m]
        for x0, y0, x1, y1 in lines: e = (x1 - x0, y1 - y0); t = near(((a - x0) * e[0] + (b - y0) * e[1]) / (e[0] ** 2 + e[1] ** 2), 0, 1); d = np.minimum(d, np.sqrt((a - x0 - e[0] * t) ** 2 + (b - y0 - e[1] * t) ** 2))
        best[m] = d; return best
    at.wide = (len(words) * 5.6 - 1.6) * k; return at


# ---- the file the game reads
def webp(image, quality):
    import io
    from PIL import Image
    b = io.BytesIO(); Image.fromarray(near(np.round(image * 255), 0, 255).astype(np.uint8)).save(b, 'WEBP', quality=quality, method=6); return b.getvalue()
def write(path, nodes, materials, images):
    """nodes: [(name, parent or None, place in m, points in m or None, normals, picture places, triangles, material's name)]. One .glb."""
    blob, views, acc = bytearray(), [], []
    def put(raw, target=None):
        while len(blob) % 4: blob.append(0)
        views.append({'buffer': 0, 'byteOffset': len(blob), 'byteLength': len(raw), **({'target': target} if target else {})}); blob.extend(raw); return len(views) - 1
    def array(a, kind, component, target, ends=False): acc.append({'bufferView': put(a.tobytes(), target), 'componentType': component, 'count': len(a) if kind != 'SCALAR' else a.size, 'type': kind, **({'min': a.min(0).tolist(), 'max': a.max(0).tolist()} if ends else {})}); return len(acc) - 1
    names = [m['name'] for m in materials]; out, meshes, top = [], [], []
    for name, parent, place, q, n, w, t, m in nodes:
        o = {'name': name, 'translation': [round(float(v), 6) for v in place]}
        if q is not None:
            small = len(q) < 65536; w = np.stack([w[:, 0], 1 - w[:, 1]], 1).astype(F); meshes.append({'name': name, 'primitives': [{'attributes': {'POSITION': array(q.astype(F), 'VEC3', 5126, 34962, True), 'NORMAL': array(n.astype(F), 'VEC3', 5126, 34962), 'TEXCOORD_0': array(w, 'VEC2', 5126, 34962)}, 'indices': array(t.reshape(-1).astype(np.uint16 if small else np.uint32), 'SCALAR', 5123 if small else 5125, 34963), 'material': names.index(m)}]}); o['mesh'] = len(meshes) - 1
        out.append(o)
    for i, x in enumerate(nodes):
        if x[1] is None: top.append(i)
        else: out[[y[0] for y in nodes].index(x[1])].setdefault('children', []).append(i)
    pics = [{'bufferView': put(b), 'mimeType': 'image/webp'} for b in images]
    j = {'asset': {'version': '2.0', 'generator': 'guns.py'}, 'extensionsUsed': ['EXT_texture_webp'], 'extensionsRequired': ['EXT_texture_webp'], 'scene': 0, 'scenes': [{'nodes': top}], 'nodes': out, 'meshes': meshes, 'materials': materials, 'textures': [{'sampler': 0, 'extensions': {'EXT_texture_webp': {'source': i}}} for i in range(len(pics))], 'samplers': [{'magFilter': 9729, 'minFilter': 9987}], 'images': pics, 'accessors': acc, 'bufferViews': views, 'buffers': [{'byteLength': 0}]}
    while len(blob) % 4: blob.append(0)
    j['buffers'][0]['byteLength'] = len(blob); head = json.dumps(j, separators=(',', ':')).encode(); head += b' ' * (-len(head) % 4)
    pathlib.Path(path).write_bytes(struct.pack('<4sII', b'glTF', 2, 28 + len(head) + len(blob)) + struct.pack('<I4s', len(head), b'JSON') + head + struct.pack('<I4s', len(blob), b'BIN\0') + bytes(blob)); print('MADE', path, round((28 + len(head) + len(blob)) / 1024), 'kB')
