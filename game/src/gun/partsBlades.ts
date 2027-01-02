/** Finishes and a ground edge for the knives and the hatchet: painted over a copy of the picture they have, place by place on the blade itself. */
import * as THREE from 'three/webgpu';
import { mulberry32 } from '../land/util/rng';
import type { ModId } from './parts';
import type { MeleeId } from './rules';

/** The models lie along x, their head at -x and their edge down (m). `steel`: everything before this is blade. `wood`: everything after this is handle. `ground`: how wide a new edge is. `bit`: how far from the edge a painted head stays bare, or 0 for a blade that is not painted. */
const PARTS_OF: Record<MeleeId, { steel: number; wood: number; ground: number; bit: number }> = { hunting: { steel: -0.0135, wood: 0.0145, ground: 0.0062, bit: 0 }, stone: { steel: -0.0125, wood: 0.027, ground: 0.0075, bit: 0 }, hatchet: { steel: -0.0985, wood: -0.098, ground: 0.0125, bit: 0.042 }, fireaxe: { steel: -0.09, wood: -0.09, ground: 0.0125, bit: 0.042 }, /** Nothing goes on these two. */ stoneaxe: { steel: 0, wood: 0, ground: 0, bit: 0 }, pickaxe: { steel: 0, wood: 0, ground: 0, bit: 0 } };
let dice: Float32Array | null = null;
/** Soft noise in space, 0 to 1. It comes round again after 32. */
function noise(x: number, y: number, z: number): number {
  const d = (dice ??= Float32Array.from({ length: 32768 }, mulberry32(977))), i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), u = x - i, v = y - j, w = z - k, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), c = w * w * (3 - 2 * w);
  const i0 = i & 31, i1 = (i + 1) & 31, j0 = (j & 31) << 5, j1 = ((j + 1) & 31) << 5, k0 = (k & 31) << 10, k1 = ((k + 1) & 31) << 10, p = d[i0 + j0 + k0], q = d[i0 + j1 + k0], r = d[i0 + j0 + k1], s = d[i0 + j1 + k1];
  const e = p + (d[i1 + j0 + k0] - p) * a, f = q + (d[i1 + j1 + k0] - q) * a, g = r + (d[i1 + j0 + k1] - r) * a, h = s + (d[i1 + j1 + k1] - s) * a, near = e + (f - e) * b; return near + (g + (h - g) * b - near) * c;
}
const ramp = (v: number, lo: number, hi: number) => { const t = Math.min(1, Math.max(0, (v - lo) / (hi - lo))); return t * t * (3 - 2 * t); };
// the color of the dot that is being painted
let R = 0, G = 0, B = 0;
const to = (r: number, g: number, b: number, k: number) => { if (k <= 0) return; R += (r - R) * k; G += (g - G) * k; B += (b - B) * k; };

const painted = new Map<string, THREE.Material>();
/** The material of this blade with a finish on it, and with a new edge or not. The same kind as its own, so nothing new is built for it. */
export function bladePaint(id: MeleeId, mesh: THREE.Mesh, finish: ModId | undefined, ground: boolean): THREE.Material {
  const own = mesh.material as THREE.MeshStandardMaterial, key = `${id} ${finish ?? ''} ${ground}`, had = painted.get(key); if (had) return had; if (!own.map?.image) return own;
  const picture = own.map.image as ImageBitmap, canvas = document.createElement('canvas'), W = (canvas.width = picture.width), H = (canvas.height = picture.height), g = canvas.getContext('2d', { willReadFrequently: true })!; g.drawImage(picture, 0, 0); const img = g.getImageData(0, 0, W, H), d = img.data, done = new Uint8Array(W * H);
  const geometry = mesh.geometry, p = geometry.getAttribute('position'), uv = geometry.getAttribute('uv'), index = geometry.index, n = index ? index.count : p.count, P = PARTS_OF[id], at = (t: number) => (index ? index.getX(t) : t);
  // where the edge runs: the lowest place of the blade, step by step along it, found on the sides of its triangles
  const STEP = 0.001, FROM = -0.24, low = new Float32Array(260).fill(9), edge = (x: number) => { const f = (x - FROM) / STEP, k = Math.min(258, Math.max(0, Math.floor(f))); return low[k] + (low[k + 1] - low[k]) * (f - k); };
  for (let t = 0; t < n; t++) { const i = at(t), j = at(t % 3 === 2 ? t - 2 : t + 1), x0 = p.getX(i), x1 = p.getX(j); if (Math.min(x0, x1) > P.steel) continue; for (let k = Math.ceil((Math.min(x0, x1) - FROM) / STEP); k <= Math.floor((Math.max(x0, x1) - FROM) / STEP); k++) { const s = Math.abs(x1 - x0) < 1e-9 ? 0 : (FROM + k * STEP - x0) / (x1 - x0); low[k] = Math.min(low[k], p.getY(i) + (p.getY(j) - p.getY(i)) * s); } }
  for (let k = 1; k < 260; k++) if (low[k] > 8) low[k] = low[k - 1]; for (let k = 258; k >= 0; k--) if (low[k] > 8) low[k] = low[k + 1];
  const blued = finish === 'gunBlue', scrubbed = finish === 'steelWool', rusty = finish === 'rustWater', green = finish === 'greenPaint', paint = green || finish === 'whitePaint', steel = blued || scrubbed || rusty, r0 = green ? 64 : 196, g0 = green ? 82 : 194, b0 = green ? 47 : 183;
  const over = (x: number, y: number, z: number) => {
    const blade = x < P.steel, away = blade ? y - edge(x) : 1, sharp = blade && ground && away < P.ground + 0.004; if (!((steel && blade) || (paint && (!blade || P.bit)) || sharp)) return;
    const light = (R + G + B) / 3, l = light / 255, fine = noise(x * 900, y * 900, z * 900), big = noise(x * 60, y * 60, z * 60), mid = noise(x * 210 + 9, y * 210, z * 210);
    if (blade && blued) { const worn = ramp(mid * 0.55 + fine * 0.25 + big * 0.2, 0.6, 0.8) * 0.35 + ramp(0.0032 - away + (fine - 0.5) * 0.002, 0, 0.0025) * 0.85, warm = ramp(big, 0.45, 0.8); R = 30 + 26 * l + 12 * warm; G = 34 + 27 * l + 4 * warm; B = 45 + 33 * l - 6 * warm; to(light * 0.5 + 58, light * 0.5 + 59, light * 0.5 + 60, Math.min(1, worn)); }
    else if (blade && scrubbed) { const s = light * 0.42 + 91 + noise(x * 90, y * 2600, z * 90) * 26 + (fine - 0.5) * 14, r = R, g = G, b = B; R = s; G = B = s + 1; to(r * 0.7 + 30, g * 0.62 + 24, b * 0.55 + 18, ramp(mid * 0.7 + big * 0.3, 0.72, 0.86) * 0.55); }
    else if (blade && rusty) { R = light * 0.45 + 52; G = light * 0.3 + 24; B = light * 0.2 + 10; to(light * 0.5 + 84, light * 0.36 + 42, light * 0.22 + 14, ramp(mid * 0.7 + fine * 0.3, 0.35, 0.72)); to(light * 0.5 + 18, light * 0.42 + 14, light * 0.38 + 12, ramp(big, 0.55, 0.82) * 0.7); }
    else if (paint) { // the handle, and the head of a hatchet down to the bit, as they do with axes
      const here = blade ? (P.bit ? ramp(away + (big - 0.5) * 0.012, P.bit - 0.003, P.bit + 0.003) : 0) : ramp(x, P.wood, P.wood + 0.002);
      if (here > 0) { const k = (0.72 + l * 0.55) * (0.88 + 0.2 * noise(x * 45, y * 900, z * 900) + 0.08 * fine), chip = Math.max(ramp(mid * 0.42 + fine * 0.3 + noise(x * 420, y * 420, z * 420) * 0.34, 0.66, 0.7), ramp(big * 0.6 + noise(x * 130, y * 420, z * 420) * 0.55, 0.8, 0.84)); to(r0 * k, g0 * k, b0 * k, here * (1 - chip)); }
    }
    if (sharp) {
      const from = away + (big - 0.5) * 0.0028, s = id === 'stone' ? 101 + noise(x * 2600, y * 120, z * 120) * 34 + fine * 40 : 151 + noise(x * 2600, y * 120, z * 120) * 34 + fine * 16; to(s, s, id === 'stone' ? s * 0.96 : s + 2, 1 - ramp(from, P.ground - 0.0016, P.ground));
      if (id !== 'stone') { const k = 1 - 0.27 * ramp(from, P.ground - 0.0004, P.ground + 0.0002) * (1 - ramp(from, P.ground + 0.0004, P.ground + 0.0016)); R *= k; G *= k; B *= k; } // the line where the new edge starts
    }
  };
  const PAD = 1.6; // every triangle, dot by dot, and a little over its rim so that no old color shows at a seam
  for (let t = 0; t < n; t += 3) {
    const i = at(t), j = at(t + 1), k = at(t + 2), xa = p.getX(i), xb = p.getX(j), xc = p.getX(k), near = Math.min(xa, xb, xc), far = Math.max(xa, xb, xc); if (paint ? !P.bit && far < P.wood && !ground : near > P.steel) continue; // nothing changes here
    const ya = p.getY(i), yb = p.getY(j), yc = p.getY(k), za = p.getZ(i), zb = p.getZ(j), zc = p.getZ(k), ua = uv.getX(i) * W - 0.5, ub = uv.getX(j) * W - 0.5, uc = uv.getX(k) * W - 0.5, va = uv.getY(i) * H - 0.5, vb = uv.getY(j) * H - 0.5, vc = uv.getY(k) * H - 0.5, area = (ub - ua) * (vc - va) - (vb - va) * (uc - ua); if (Math.abs(area) < 1e-9) continue;
    const x0 = Math.floor(Math.min(ua, ub, uc) - PAD), x1 = Math.ceil(Math.max(ua, ub, uc) + PAD), y0 = Math.floor(Math.min(va, vb, vc) - PAD), y1 = Math.ceil(Math.max(va, vb, vc) + PAD), rim = PAD / Math.abs(area), s0 = -rim * Math.hypot(uc - ub, vc - vb), s1 = -rim * Math.hypot(ua - uc, va - vc), s2 = -rim * Math.hypot(ub - ua, vb - va);
    for (let py = y0; py <= y1; py++) for (let px = x0; px <= x1; px++) {
      let w0 = ((ub - px) * (vc - py) - (vb - py) * (uc - px)) / area, w1 = ((uc - px) * (va - py) - (vc - py) * (ua - px)) / area, w2 = 1 - w0 - w1; if (w0 < s0 || w1 < s1 || w2 < s2) continue;
      const o = (((py % H) + H) % H) * W + (((px % W) + W) % W); if (done[o]) continue; done[o] = 1;
      if (w0 < 0) w0 = 0; if (w1 < 0) w1 = 0; if (w2 < 0) w2 = 0; const s = 1 / (w0 + w1 + w2), q = o * 4; w0 *= s; w1 *= s; w2 *= s; R = d[q]; G = d[q + 1]; B = d[q + 2]; over(xa * w0 + xb * w1 + xc * w2, ya * w0 + yb * w1 + yc * w2, za * w0 + zb * w1 + zc * w2); d[q] = R; d[q + 1] = G; d[q + 2] = B;
    }
  }
  g.putImageData(img, 0, 0);
  const map = new THREE.CanvasTexture(canvas), from = own.map; map.flipY = from.flipY; map.wrapS = from.wrapS; map.wrapT = from.wrapT; map.magFilter = from.magFilter; map.minFilter = from.minFilter; map.anisotropy = from.anisotropy; map.colorSpace = from.colorSpace; map.channel = from.channel;
  const m = own.clone(); m.map = map; painted.set(key, m); return m;
}
