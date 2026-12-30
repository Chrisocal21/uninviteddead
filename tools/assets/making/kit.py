"""What the scripts that make things share: strips and tiles for pictures, a net for shapes, and `Scan`, which takes pictures of a scan from the front or from all round.

Lengths are metres, up is y, the front is +z. A picture is a tile that is packed as it is; what goes round (a tire, a drum) uses a strip that repeats, so a small picture is still sharp."""
import json, os
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy import ndimage as ndi

BIG = 4  # pictures are drawn this many times bigger and then made smaller


# ---------- pictures ----------
def lin(c): c = np.asarray(c, np.float64); return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
def srgb(c): c = np.clip(c, 0, 1); return np.where(c <= .0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - .055)
def step(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def mix(a, b, t): return a + (b - a) * (t[..., None] if np.ndim(a) == 3 or np.ndim(b) == 1 else t)


class Strip:
    """A piece of a tile: `long` metres across `wide` dots (it repeats), `high` metres over `tall` dots; `s` runs along it and `t` down it. Drawn BIG times bigger."""
    def __init__(self, wide, tall, long, high, seed=1, pad=2, wrap=True):
        self.W, self.H, self.long, self.high, self.seed = wide * BIG, tall * BIG, long, high, seed
        inner = wide - 2 * pad if wrap else wide; self.pu, self.pv = inner * BIG / long, tall * BIG / high  # dots to a metre
        self.s = np.broadcast_to(((np.arange(self.W) + .5) / BIG - (pad if wrap else 0)) / inner * long, (self.H, self.W)); self.t = np.broadcast_to(((np.arange(self.H) + .5) / (tall * BIG) * high)[:, None], (self.H, self.W))
        self.h = np.zeros((self.H, self.W)); self.c = None; self.r = np.full((self.H, self.W), .9)

    def noise(self, lo, hi, seed, stretch=1.0):
        """Lumps between `lo` and `hi` metres big, longer along the strip by `stretch`; it repeats along it. Mean 0, spread 1."""
        W, H = max(16, int(round(self.long * self.pu))), self.H; f = np.fft.rfft2(np.random.default_rng(self.seed * 1000 + seed).standard_normal((H, W)))
        fy, fx = np.fft.fftfreq(H)[:, None] * self.pv, np.fft.rfftfreq(W)[None] * self.pu * stretch; k = np.hypot(fx, fy) + 1e-9
        n = np.fft.irfft2(f * (k > 1 / hi) * (k < 1 / lo) / k ** 1.1, (H, W)); n = (n - n.mean()) / n.std()
        return n[:, np.round(self.s[0] * self.pu - .5).astype(int) % W]

    def lines(self, n, wide):
        """Thin lines where `n` goes through 0, `wide` metres wide."""
        gy, gx = np.gradient(n); far = np.abs(n) / (np.hypot(gx * self.pu, gy * self.pv) + 1e-6); return np.clip(1.25 - far / (wide / 2), 0, 1)

    def soft(self, a, m): return ndi.gaussian_filter(a, (m * self.pv, m * self.pu), mode='nearest')

    def text(self, words, font, at, top, tall, wide=1.0, gap=0.0):
        """How much of each dot is letter: `words` from `at` along it, their top at `top`, `tall` metres high."""
        f = ImageFont.truetype(font, 200); w = sum(f.getlength(c) for c in words) + gap * 200 * (len(words) - 1); im = Image.new('L', (int(w) + 40, 300)); d = ImageDraw.Draw(im); x = 20
        for c in words: d.text((x, 20), c, 255, font=f); x += f.getlength(c) + gap * 200
        a = np.asarray(im); rows = np.flatnonzero(a.max(1)); cols = np.flatnonzero(a.max(0)); im = im.crop((cols[0], rows[0], cols[-1] + 1, rows[-1] + 1)); m = tall / im.size[1] * wide * im.size[0]
        im = im.resize((max(1, int(m * self.pu)), max(1, int(tall * self.pv))), Image.LANCZOS); a = np.asarray(im, np.float64) / 255; out = np.zeros((self.H, self.W)); y = int(top * self.pv); x0 = int(round((at - self.s[0, 0]) * self.pu)); per = int(round(self.long * self.pu))
        for k in (-1, 0, 1):
            x = x0 + k * per; l, r = max(0, -x), min(a.shape[1], self.W - x)
            if r > l: out[y:y + a.shape[0], x + l:x + r] = np.maximum(out[y:y + a.shape[0], x + l:x + r], a[:self.H - y, l:r])
        self.end = at + m; return out


class Tile:
    """A square of `size` dots with strips on it."""
    def __init__(self, size): self.n = size; N = size * BIG; self.c = np.zeros((N, N, 3)); self.h = np.zeros((N, N)); self.nx = np.zeros((N, N)); self.ny = np.zeros((N, N)); self.r = np.full((N, N), .9)

    def put(self, st, x, y, relief=1.0):
        """`relief`: how much steeper than it is."""
        X, Y = x * BIG, y * BIG; sl = np.s_[Y:Y + st.H, X:X + st.W]; gy, gx = np.gradient(st.h); self.c[sl] = st.c; self.r[sl] = st.r; self.nx[sl] = -gx * st.pu * relief; self.ny[sl] = gy * st.pv * relief  # green is up in the picture

    def save(self, path):
        n = self.n; down = lambda a: a.reshape(n, BIG, n, BIG, *a.shape[2:]).mean((1, 3)); l = 1 / np.sqrt(self.nx ** 2 + self.ny ** 2 + 1)
        Image.fromarray((srgb(down(self.c)) * 255 + .5).astype(np.uint8)).save(f'{path}_color.png')
        Image.fromarray((np.clip(np.stack([down(self.nx * l) * .5 + .5, down(self.ny * l) * .5 + .5, down(self.r)], 2), 0, 1) * 255 + .5).astype(np.uint8)).save(f'{path}_relief.png')


# ---------- shapes ----------
class Shape:
    """Corners in threes, with the way each looks, its place on its tile, and which tile that is."""
    def __init__(self): self.pos, self.nor, self.uv, self.mat, self.names = [], [], [], [], []

    def add(self, pos, nor, uv, name):
        if name not in self.names: self.names.append(name)
        self.pos.append(np.asarray(pos, float).reshape(-1, 3)); self.nor.append(np.asarray(nor, float).reshape(-1, 3)); self.uv.append(np.asarray(uv, float).reshape(-1, 2)); self.mat.append(np.full(len(self.pos[-1]), self.names.index(name)))

    def grid(self, p, n, uv, name, flip=False):
        """A net of faces: `p` and `n` are rows x columns x 3."""
        a, b, c, d = np.s_[:-1, :-1], np.s_[:-1, 1:], np.s_[1:, 1:], np.s_[1:, :-1]; order = (a, c, b, a, d, c) if flip else (a, b, c, a, c, d)
        q = lambda v: np.stack([v[k] for k in order], 2).reshape(-1, v.shape[-1]); self.add(q(p), q(n), q(uv), name)

    def join(self, other, turn=np.eye(3), at=(0, 0, 0)):
        for p, n, u, m in zip(other.pos, other.nor, other.uv, other.mat): self.add(p @ np.asarray(turn).T + np.asarray(at), n @ np.asarray(turn).T, u, other.names[m[0]])
        return self

    def save(self, path):
        pos, nor = np.concatenate(self.pos), np.concatenate(self.nor); nor /= np.linalg.norm(nor, axis=1, keepdims=True) + 1e-9; t = pos.reshape(-1, 3, 3); ok = np.repeat(np.linalg.norm(np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]), axis=1) > 1e-9, 3)
        np.savez(path, pos=pos[ok], nor=nor[ok], uv=np.concatenate(self.uv)[ok], mat=np.concatenate(self.mat)[ok], names=np.array(self.names)); print('MADE', os.path.basename(path), ok.sum() // 3, 'triangles', (pos.max(0) - pos.min(0)).round(2))


def about(axis, a):
    c, s = np.cos(a), np.sin(a); return np.array({'x': [[1, 0, 0], [0, c, -s], [0, s, c]], 'y': [[c, 0, s], [0, 1, 0], [-s, 0, c]], 'z': [[c, -s, 0], [s, c, 0], [0, 0, 1]]}[axis])




# ---------- pictures of a scan ----------
class Scan:
    """A Poly Haven model, or a thing thinned by `props.py shapes` when `npz` is given: its corners in threes (`p`, `n`, `uv`), and its pictures."""
    def __init__(self, models, name, npz=None, true=False):
        root = f'{models}/{name}'; j = json.load(open(f"{root}/{next(f for f in sorted(os.listdir(root)) if f.endswith('.gltf'))}")); self.p, self.n, self.uv, self.m = [], [], [], []; blob = open(f"{root}/{j['buffers'][0]['uri']}", 'rb').read()
        def read(i):
            a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]; t = {5126: np.float32, 5123: np.uint16, 5125: np.uint32, 5121: np.uint8}[a['componentType']]; k = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}[a['type']]; at = v.get('byteOffset', 0) + a.get('byteOffset', 0); size = np.dtype(t).itemsize * k; far = v.get('byteStride', size)
            return np.stack([np.frombuffer(blob, t, k, at + q * far) for q in range(a['count'])]) if far != size else np.frombuffer(blob, t, k * a['count'], at).reshape(-1, k)
        def walk(i, up):
            nd = j['nodes'][i]; m = np.eye(4)
            if 'matrix' in nd: m = np.array(nd['matrix'], float).reshape(4, 4).T
            else:
                x, y, z, w = nd.get('rotation', [0, 0, 0, 1]); m[:3, :3] = np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]]) * np.array(nd.get('scale', [1, 1, 1])); m[:3, 3] = nd.get('translation', [0, 0, 0])
            m = up @ m
            if 'mesh' in nd:
                for q in j['meshes'][nd['mesh']]['primitives']:
                    ix = read(q['indices']).reshape(-1).astype(int); p = read(q['attributes']['POSITION']).astype(float); w = nd.get('weights') or j['meshes'][nd['mesh']].get('weights') or []
                    if not true:
                        for k, t in zip(w, q.get('targets', [])): p = p + k * read(t['POSITION'])
                    self.p.append((p @ m[:3, :3].T + m[:3, 3])[ix]); n = read(q['attributes']['NORMAL']) @ np.linalg.inv(m[:3, :3]); self.n.append((n / (np.linalg.norm(n, axis=1, keepdims=True) + 1e-9))[ix]); self.uv.append(read(q['attributes']['TEXCOORD_0'])[ix]); self.m.append(np.full(len(ix), q.get('material', 0)))
            for c in nd.get('children', []): walk(c, m)
        for i in j['scenes'][j.get('scene', 0)]['nodes']: walk(i, np.eye(4))
        self.p, self.n, self.uv, self.m = (np.concatenate(v) for v in (self.p, self.n, self.uv, self.m)); self.names = [m['name'] for m in j['materials']]; src = lambda t: f"{root}/{j['images'][j['textures'][t['index']].get('source', 0)]['uri']}" if t else None
        self.maps = [{'color': src(m.get('pbrMetallicRoughness', {}).get('baseColorTexture')), 'arm': src(m.get('pbrMetallicRoughness', {}).get('metallicRoughnessTexture')), 'relief': src(m.get('normalTexture'))} for m in j['materials']]; self.root = root

    def shot(self, to, W, H, keep=None):
        """A picture of W x H dots. `to`: puts corners (n x 3) at (across, down, nearness), in dots and metres. Gives color (linear), the way it looks (in the scan's own space), roughness, metal, nearness, and where there is something."""
        q = to(self.p).reshape(-1, 3, 3); near = np.full((H, W), -1e9); who = np.full((H, W), -1); bary = np.zeros((H, W, 3))
        for i in range(len(q)) if keep is None else np.flatnonzero(keep(self.p.reshape(-1, 3, 3), self.m[::3])):
            (x0, y0, z0), (x1, y1, z1), (x2, y2, z2) = q[i]; a, b = max(0, int(np.floor(min(x0, x1, x2)))), min(W - 1, int(np.ceil(max(x0, x1, x2)))); c, d = max(0, int(np.floor(min(y0, y1, y2)))), min(H - 1, int(np.ceil(max(y0, y1, y2)))); area = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0)
            if a > b or c > d or abs(area) < 1e-9 or (b - a) > W * .5: continue
            Y, X = np.mgrid[c:d + 1, a:b + 1] + .5; w1 = ((X - x0) * (y2 - y0) - (x2 - x0) * (Y - y0)) / area; w2 = ((x1 - x0) * (Y - y0) - (X - x0) * (y1 - y0)) / area; w0 = 1 - w1 - w2; z = w0 * z0 + w1 * z1 + w2 * z2; on = (w0 > -1e-4) & (w1 > -1e-4) & (w2 > -1e-4) & (z > near[c:d + 1, a:b + 1])
            if on.any(): sl = np.s_[c:d + 1, a:b + 1]; near[sl][on] = z[on]; who[sl][on] = i; bary[sl][on] = np.stack([w0, w1, w2], 2)[on]
        hit = who >= 0; f = who[hit]; w = bary[hit]; look = lambda v: (v.reshape(-1, 3, v.shape[1])[f] * w[..., None]).sum(1); uv, n = look(self.uv), look(self.n); color, way, arm = np.zeros((H, W, 3)), np.zeros((H, W, 3)), np.zeros((H, W, 3)); arm[..., 1] = .9
        e1, e2 = (self.p.reshape(-1, 3, 3)[f][:, k] - self.p.reshape(-1, 3, 3)[f][:, 0] for k in (1, 2)); d1, d2 = (self.uv.reshape(-1, 3, 2)[f][:, k] - self.uv.reshape(-1, 3, 2)[f][:, 0] for k in (1, 2)); det = d1[:, 0] * d2[:, 1] - d2[:, 0] * d1[:, 1] + 1e-15; T = (e1 * d2[:, 1:] - e2 * d1[:, 1:]) / det[:, None]; B = -(e2 * d1[:, :1] - e1 * d2[:, :1]) / det[:, None]  # glTF's v runs down, a relief's green up
        n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-9; T -= n * (T * n).sum(1, keepdims=True); T /= np.linalg.norm(T, axis=1, keepdims=True) + 1e-9; B -= n * (B * n).sum(1, keepdims=True); B /= np.linalg.norm(B, axis=1, keepdims=True) + 1e-9
        cv, nv, av = np.zeros((len(f), 3)), n.copy(), np.tile([1, .9, 0.], (len(f), 1))
        for k, m in enumerate(self.maps):
            on = self.m[f * 3] == k
            if not on.any(): continue
            def at(path, mode='RGB'): im = np.asarray(Image.open(path).convert('RGB'), np.float64) / 255; h, wd = im.shape[:2]; xy = [(uv[on][:, 1] % 1) * h - .5, (uv[on][:, 0] % 1) * wd - .5]; return np.stack([ndi.map_coordinates(im[..., c], xy, order=1, mode='grid-wrap') for c in range(3)], 1)
            cv[on] = lin(at(m['color'])) if m['color'] else .5
            if m['arm']: av[on] = at(m['arm'])
            if m['relief']: r = at(m['relief']) * 2 - 1; nv[on] = T[on] * r[:, :1] + B[on] * r[:, 1:2] + n[on] * r[:, 2:]
        color[hit], way[hit], arm[hit] = cv, nv / (np.linalg.norm(nv, axis=1, keepdims=True) + 1e-9), av; return color, way, arm[..., 1], arm[..., 2], near, hit, arm[..., 0]


def fill(a, hit, far=24):
    """What is empty takes the color of what is nearest, so that nothing black shines in at an edge."""
    i = ndi.distance_transform_edt(~hit, return_distances=False, return_indices=True); return a[tuple(i)]
