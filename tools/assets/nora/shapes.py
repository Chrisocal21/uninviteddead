"""Small helpers for the steps in this folder: reading a GLB, drawing triangles into a picture, and simple shapes."""
import io, json, struct
import numpy as np
from PIL import Image
from scipy.ndimage import distance_transform_edt
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components

smooth = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((np.asarray(x, float) - a) / (b - a), 0, 1))
TYPE = {5126: '<f4', 5125: '<u4', 5123: '<u2', 5121: 'u1'}; WIDE = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}


def load(path):
    b = open(path, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n]); d = b[28 + n:]
    def acc(i):
        a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]; c = WIDE[a['type']]
        return np.frombuffer(d, TYPE[a['componentType']], a['count'] * c, v.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(-1, c).copy()
    def img(i):
        v = j['bufferViews'][j['images'][i]['bufferView']]; return Image.open(io.BytesIO(d[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']])).convert('RGB')
    return j, acc, img


def raster(X, Y, Z, T, w, h):
    """For every pixel the triangle nearest to the eye (largest Z) and where in it. X and Y in pixels."""
    zb = np.full((h, w), -1e9); tri = np.full((h, w), -1, int); bar = np.zeros((h, w, 3))
    for t, (a, b, c) in enumerate(T):
        x = X[[a, b, c]]; y = Y[[a, b, c]]
        x0, x1 = int(max(0, np.floor(x.min() - .5))), int(min(w - 1, np.ceil(x.max()))); y0, y1 = int(max(0, np.floor(y.min() - .5))), int(min(h - 1, np.ceil(y.max())))
        D = (x[1] - x[0]) * (y[2] - y[0]) - (x[2] - x[0]) * (y[1] - y[0])
        if x1 < x0 or y1 < y0 or abs(D) < 1e-12: continue
        gy, gx = np.mgrid[y0:y1 + 1, x0:x1 + 1] + .5
        w1 = ((gx - x[0]) * (y[2] - y[0]) - (x[2] - x[0]) * (gy - y[0])) / D; w2 = ((x[1] - x[0]) * (gy - y[0]) - (gx - x[0]) * (y[1] - y[0])) / D; w0 = 1 - w1 - w2
        m = (w0 >= -1e-6) & (w1 >= -1e-6) & (w2 >= -1e-6); z = w0 * Z[a] + w1 * Z[b] + w2 * Z[c]; s = zb[y0:y1 + 1, x0:x1 + 1]; m &= z > s
        if m.any(): s[m] = z[m]; tri[y0:y1 + 1, x0:x1 + 1][m] = t; bar[y0:y1 + 1, x0:x1 + 1][m] = np.stack([w0, w1, w2], -1)[m]
    return tri, bar, zb


def sample(img, u, v):
    h, w = img.shape[:2]; x = np.clip(u * w - .5, 0, w - 1.001); y = np.clip(v * h - .5, 0, h - 1.001); a = x.astype(int); b = y.astype(int); fx = (x - a)[..., None]; fy = (y - b)[..., None]
    return (img[b, a] * (1 - fx) + img[b, a + 1] * fx) * (1 - fy) + (img[b + 1, a] * (1 - fx) + img[b + 1, a + 1] * fx) * fy


def bleed(img, have):
    """Fills what has no paint with the nearest that has, so that edges do not show when the picture is made smaller."""
    if have.all(): return img
    i = distance_transform_edt(~have, return_distances=False, return_indices=True); return img[i[0], i[1]]


class Mesh:
    """Triangles with their own points, picture places (in pixels of the head's sheet), normals and bones."""
    def __init__(self): self.P, self.N, self.UV, self.J, self.W, self.T = [], [], [], [], [], []; self.n = 0
    def add(self, P, T, UV, N, bones):
        """`bones`: [(joint, weight per point)]"""
        P = np.asarray(P, float); T = np.asarray(T, int); n = len(P); J = np.zeros((n, 4), np.uint8); W = np.zeros((n, 4))
        for k, (jt, w) in enumerate(bones): J[:, k] = jt; W[:, k] = w
        N = np.asarray(N, float); N = N / (np.linalg.norm(N, axis=1, keepdims=True) + 1e-12)
        self.P.append(P); self.N.append(N); self.UV.append(np.asarray(UV, float)); self.J.append(J); self.W.append(W / W.sum(1, keepdims=True)); self.T.append(T + self.n); self.n += n
    def done(self): return [np.concatenate(x) for x in (self.P, self.N, self.UV, self.J, self.W, self.T)]


def normals(P, T):
    n = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]); N = np.zeros_like(P)
    for k in range(3): np.add.at(N, T[:, k], n)
    return N / (np.linalg.norm(N, axis=1, keepdims=True) + 1e-12)


def grid(nu, nv, wrap=False):
    """Triangles of a sheet of nu by nv points, row after row (v)."""
    T = []
    for v in range(nv - 1):
        for u in range(nu if wrap else nu - 1):
            a, b = v * nu + u, v * nu + (u + 1) % nu; c, d = a + nu, b + nu; T += [(a, b, c), (b, d, c)]
    return np.array(T)


def frames(C):
    """Along a curve: which way it goes, and two directions across it that do not twist."""
    D = np.gradient(C, axis=0); D /= np.linalg.norm(D, axis=1, keepdims=True); a = np.array([0, 0, 1.]) if abs(D[0, 2]) < .9 else np.array([1., 0, 0]); A = []
    for d in D: a = a - d * (a @ d); a = a / np.linalg.norm(a); A.append(a)
    A = np.array(A); return D, A, np.cross(D, A)


def tube(C, r, sides, closed=False):
    """A round wire along a curve. `r`: one number, or one for every point."""
    C = np.asarray(C, float); r = np.broadcast_to(np.asarray(r, float), (len(C),))
    if closed:
        D = np.roll(C, -1, 0) - np.roll(C, 1, 0); D /= np.linalg.norm(D, axis=1, keepdims=True); m = C.mean(0); A = C - m; A -= D * (A * D).sum(1, keepdims=True); A /= np.linalg.norm(A, axis=1, keepdims=True); B = np.cross(D, A)
    else: D, A, B = frames(C)
    t = np.arange(sides) * 2 * np.pi / sides; N = (np.cos(t)[None, :, None] * A[:, None] + np.sin(t)[None, :, None] * B[:, None]).reshape(-1, 3); P = np.repeat(C, sides, 0) + N * np.repeat(r, sides)[:, None]
    T = grid(sides, len(C), True)
    if closed:
        k = (len(C) - 1) * sides; T = np.concatenate([T, [t for u in range(sides) for t in ((k + u, k + (u + 1) % sides, u), (k + (u + 1) % sides, (u + 1) % sides, u))]])
    return P, T, N


def curve(points, n):
    """A soft line through these points (Catmull-Rom)."""
    p = np.asarray(points, float); q = np.concatenate([[2 * p[0] - p[1]], p, [2 * p[-1] - p[-2]]]); t = np.linspace(0, len(p) - 1, n); i = np.minimum(t.astype(int), len(p) - 2); f = (t - i)[:, None]; a, b, c, d = q[i], q[i + 1], q[i + 2], q[i + 3]
    return .5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f ** 2 + (3 * b - a - 3 * c + d) * f ** 3)


def pieces(P,I):
    u,inv=np.unique(np.round(P,5),axis=0,return_inverse=True); inv=inv.ravel(); t=inv[I]; e=np.concatenate([t[:,[0,1]],t[:,[1,2]]])
    k,l=connected_components(coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),shape=(len(u),)*2),directed=False); return u,inv,l[t[:,0]],k
