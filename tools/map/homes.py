"""The real shape of each house, out of the laser survey: its parts (house, wing, garage, porch), where each stands, how it is turned, how high its walls and its ridge are, and which way the ridge runs.

  python tools/map/homes.py <points.npy> <outlines.json> > parts.json

points.npy: rows of x, z, height, class, return number, number of returns, in the map's own metres (USGS 3DEP "Western Washington 2016", public domain, from NOAA Digital Coast).
outlines.json: {"id": [[x, z], ...]}. The outlines were traced with the shadows in, so a house may be looked for up to SHIFT metres away.
Needs numpy and scipy.
"""
import json, sys
import numpy as np
from scipy import ndimage as nd

P, SHIFT, EAVES = 4, 8, 0.4   # samples a metre, how far an outline may be off, and how far a roof hangs over its walls (m)


def rasters(a):
    x0, z0 = np.floor(a[:, 0].min()), np.floor(a[:, 1].min()); W, H = int((a[:, 0].max() - x0) * P) + 1, int((a[:, 1].max() - z0) * P) + 1
    k = ((a[:, 1] - z0) * P).astype(int) * W + ((a[:, 0] - x0) * P).astype(int)
    def grid(m, sign):
        g = np.full(W * H, np.nan); o = np.argsort(a[m, 2] * sign); g[k[m][o]] = a[m, 2][o]; g = g.reshape(H, W)
        return g[tuple(nd.distance_transform_edt(np.isnan(g), return_distances=False, return_indices=True))]
    ground = nd.gaussian_filter(nd.median_filter(grid(a[:, 3] == 2, -1), 9), 3); roof = nd.median_filter(grid(a[:, 4] == a[:, 5], 1), 3)
    return x0, z0, ground, roof


def rough(y):
    """How far the heights round each sample are from one flat piece (m): leaves are, a roof is not."""
    n = 7; r = n // 2; u = np.tile(np.arange(-r, r + 1), (n, 1)); v = u.T; s = (u * u).sum(); f = lambda w: nd.correlate(y, w)
    m = f(np.ones((n, n))) / n / n; bu, bv = f(u.astype(float)) / s, f(v.astype(float)) / s; q = nd.correlate(y * y, np.ones((n, n))) / n / n
    return np.sqrt(np.maximum(0, q - m * m - (bu * bu + bv * bv) * s / n / n))


def best_box(g):
    """The box with the most in it, where outside counts against it."""
    H, W = g.shape; c = np.vstack([np.zeros(W), np.cumsum(g, 0)]); best = (0, None)
    for i in range(0, H, 2):
        for j in range(i + 5, H + 1, 2):
            r = c[j] - c[i]; s = np.concatenate([[0], np.cumsum(r)]); low = np.minimum.accumulate(s); d = s - low; e = int(d.argmax())
            if d[e] > best[0]: best = (d[e], (i, j, int(np.flatnonzero(s[:e + 1] == low[e])[-1]), e))
    return best


def roof_of(h, on):
    """Gable, hip, shed or flat, with the height at the walls and at the top. `h`: heights over the ground, rows across."""
    H, W = h.shape; v, u = np.mgrid[0:H, 0:W]; u = (u + .5) / W * 2 - 1; v = (v + .5) / H * 2 - 1; fits = []
    shapes = {'gable u': 1 - abs(v), 'gable v': 1 - abs(u), 'hip': np.minimum(1, np.minimum((1 - abs(v)) * (1 if H <= W else H / W), (1 - abs(u)) * (1 if W <= H else W / H))), 'flat': np.zeros_like(u), 'shed +v': (1 + v) / 2, 'shed -v': (1 - v) / 2, 'shed +u': (1 + u) / 2, 'shed -u': (1 - u) / 2}
    for name, s in shapes.items():
        m = on.copy()
        for _ in range(3):
            A = np.column_stack([np.ones(m.sum()), s[m]]); c, *_ = np.linalg.lstsq(A, h[m], rcond=None) if name != 'flat' else (np.array([np.median(h[m]), 0]),); e = abs(h - c[0] - c[1] * s); m = on & (e < max(.35, 2.2 * np.median(e[on])))
        fits.append((float(np.median(e[on]) + .04 * (name == 'hip') + .03 * name.startswith('shed') - .03 * (name == 'flat')) + (9 if c[1] < .15 and name != 'flat' else 0), name, float(c[0]), float(c[0] + c[1])))
    return min(fits)


def parts_of(outline, x0, z0, nh, flat):
    """One house: a list of boxes, the biggest first, and how far its outline was off."""
    p = np.array(outline); m = 16
    i0, i1 = [int(v) for v in ((p[:, 0].min() - m - x0) * P, (p[:, 0].max() + m - x0) * P)]; j0, j1 = [int(v) for v in ((p[:, 1].min() - m - z0) * P, (p[:, 1].max() + m - z0) * P)]
    if i0 < 0 or j0 < 0 or i1 >= nh.shape[1] or j1 >= nh.shape[0]: return None
    h, ok = nh[j0:j1, i0:i1], flat[j0:j1, i0:i1]; H, W = h.shape; zz, xx = np.mgrid[0:H, 0:W]; X, Z = x0 + (xx + i0 + .5) / P, z0 + (zz + j0 + .5) / P
    inside = np.zeros((H, W), bool)
    for a, b in zip(p, np.roll(p, -1, 0)):
        if a[1] != b[1]: inside ^= ((a[1] > Z) != (b[1] > Z)) & (X < a[0] + (b[0] - a[0]) * (Z - a[1]) / (b[1] - a[1]))
    roofs = nd.binary_opening((h > 1.9) & (h < 14) & ok, np.ones((4, 4))); s = SHIFT * P; F = lambda g, k: np.fft.ifft2(np.fft.fft2(g) * np.conj(np.fft.fft2(k))).real
    c = F(roofs.astype(float) - .5, inside.astype(float)); d = np.fft.fftfreq(H)[:, None] * H, np.fft.fftfreq(W)[None] * W; c = np.where((abs(d[0]) <= s) & (abs(d[1]) <= s), c - .02 * inside.sum() * np.hypot(*d) / s, -1e9); dj, di = np.unravel_index(c.argmax(), c.shape); dj, di = int(d[0][dj, 0]), int(d[1][0, di])
    moved = np.roll(inside, (dj, di), (0, 1)); lab, _ = nd.label(nd.binary_dilation(roofs)); ids = [i for i in np.unique(lab[moved & roofs]) if i and (moved & (lab == i)).sum() > 60]
    mask = np.isin(lab, ids) & roofs; mask = nd.binary_dilation(mask, np.ones((3, 3)), iterations=4, mask=(h > 1.9) & (h < 14)) # back out to the edge, where a roof looks as rough as leaves
    if mask.sum() < 25 * P * P * .7: return None
    gz, gx = np.gradient(nd.gaussian_filter(h, 1.2) * P); g = np.hypot(gx, gz); w = mask & (g > .15) & (g < 1.4)
    around = np.radians(np.arange(0, 90, .5)); edge = mask ^ nd.binary_erosion(mask); turn = []
    for t in around: # the turn in which its box is smallest, and its slopes look along the box
        U, V = X[mask] * np.cos(t) + Z[mask] * np.sin(t), -X[mask] * np.sin(t) + Z[mask] * np.cos(t); hu, hv = np.histogram((X[edge] * np.cos(t) + Z[edge] * np.sin(t)), np.arange(U.min() - .3, U.max() + .6, .3))[0], np.histogram((-X[edge] * np.sin(t) + Z[edge] * np.cos(t)), np.arange(V.min() - .3, V.max() + .6, .3))[0]; turn.append((hu.astype(float) ** 2).sum() + (hv.astype(float) ** 2).sum())
    turn = nd.gaussian_filter1d(np.array(turn), 1, mode='wrap'); t = around[int(turn.argmax())]
    if w.sum() > 100:
        az = np.arctan2(gz[w], gx[w]); f = np.array([(np.cos(4 * (az - q)) * np.minimum(g[w], .8)).sum() for q in around]); f = f / abs(f).max(); t = around[int((turn / turn.max() + .5 * f).argmax())]
    U, V = X * np.cos(t) + Z * np.sin(t), -X * np.sin(t) + Z * np.cos(t); u0, v0 = U[mask].min() - 1, V[mask].min() - 1; nu, nv = int((U[mask].max() + 1 - u0) * P), int((V[mask].max() + 1 - v0) * P)
    gv, gu = np.mgrid[0:nv, 0:nu]; uu, vv = u0 + (gu + .5) / P, v0 + (gv + .5) / P; wx, wz = uu * np.cos(t) - vv * np.sin(t), uu * np.sin(t) + vv * np.cos(t); c_ = [(wz - z0) * P - .5 - j0, (wx - x0) * P - .5 - i0]
    R, M = nd.map_coordinates(h, c_, order=1, mode='nearest'), nd.map_coordinates(mask.astype(float), c_, order=1, mode='constant') > .5
    M = nd.binary_closing(M, np.ones((5, 5)))
    # what stands a whole floor higher than what is beside it is a part of its own
    levels = []; tall = nd.binary_opening(M & (R > 4.1), np.ones((9, 9))); q, n = nd.label(tall)
    for i in range(1, n + 1):
        b = q == i; rim = nd.binary_dilation(b, iterations=4) & ~nd.binary_dilation(b, iterations=2); step = np.median(R[b & ~nd.binary_erosion(b, iterations=2)]) - R[rim]
        if b.sum() > 22 * P * P and (step > 1.2).mean() > .62: levels.append(b)
    parts = []
    def boxes(m, least, most):
        left = m.copy(); got = 0
        while got < most:
            s, b = best_box(np.where(left, 1., np.where(m, -.15, -1.6)))
            if b is None or s < least * P * P: break
            a0, a1, b0, b1 = b
            if min(a1 - a0, b1 - b0) < 1.7 * P: left[a0:a1, b0:b1] = False; continue
            on = m[a0:a1, b0:b1] & left[a0:a1, b0:b1]; e, kind, low, top = roof_of(R[a0:a1, b0:b1], on); left[a0:a1, b0:b1] = False; got += 1
            cu, cv, lu, lv = u0 + (b0 + b1) / 2 / P, v0 + (a0 + a1) / 2 / P, (b1 - b0) / P, (a1 - a0) / P
            parts.append(dict(box=[round(float(v), 2) for v in (u0 + b0 / P, u0 + b1 / P, v0 + a0 / P, v0 + a1 / P)], x=round(float(cu * np.cos(t) - cv * np.sin(t)), 2), z=round(float(cu * np.sin(t) + cv * np.cos(t)), 2), w=round(lu, 2), d=round(lv, 2), roof=kind, low=round(low, 2), top=round(top, 2), off=round(e, 2)))
    high = np.zeros_like(M)
    for b in levels: boxes(b, 14, 2); high |= nd.binary_dilation(b, iterations=2)
    boxes(M & ~high, 6.5, 4)
    return dict(turn=round(float(np.degrees(t)), 1), shift=[round(di / P, 2), round(dj / P, 2)], tall=len(levels), parts=parts) if parts else None


if __name__ == '__main__':
    x0, z0, ground, roof = rasters(np.load(sys.argv[1])); nh = roof - ground; flat = rough(roof) < .28
    print(json.dumps({k: parts_of(o, x0, z0, nh, flat) for k, o in json.load(open(sys.argv[2])).items()}))
