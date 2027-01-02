/** Draws furniture and what else you put down: the models of `things.ts`, and what is simple enough to make in code. All of it in the houses' own material, a few meters of ground at a time. */
import { BufferGeometry, Float32BufferAttribute, Group, LineSegments, LineBasicNodeMaterial, Mesh, MeshBasicNodeMaterial, type Material, type Object3D, type Vector3 } from 'three/webgpu';
import { shaded } from '../world/facade';
import { fronts, lathe, metal, solid } from '../world/fittings';
import { lid, tube } from '../world/goods';
import { Kit, type Look } from '../world/kit';
import type { Shapes } from '../world/things';
import { BENCH_TOP, BOARD_AT, LUMBER } from '../camp/bench';
import { TABLE } from '../camp/prep';
import { furn, spotAt, type FurnId, type Placed, type Spot } from './furnish';
import { look } from './skins';

type V = [number, number, number];
/** Draws one from its left end (x 0), its back (z 0) and its foot (y 0). `turn` works in a frame of its own at a spot of it. */
type Maker = (k: Kit, W: number, H: number, D: number, turn: (x: number, y: number, z: number, yaw: number) => Kit, shapes: Shapes) => void;
const TOP = look('plywood', 0.47, 0.35, 0.25), BODY = look('plywood', 0.38, 0.275, 0.195), LEGS = look('plywood', 0.3, 0.215, 0.15), PINE = look('plywood', 0.7, 0.57, 0.43), PAINT = look('boards', 0.5, 0.56, 0.48), INSIDE = look('wood', 0.7, 0.55, 0.4), SHEET = look('cloth', 0.86, 0.84, 0.78), IRON = metal(0.2, 0.2, 0.2, 0.5), KNOB = metal(0.42, 0.33, 0.18, 0.4), CREAM = look('boards', 0.92, 0.88, 0.78);
const STICK = look('wood', 0.78, 0.6, 0.44), LOG = look('wood', 1.0, 0.76, 0.56), SPLIT = look('plywood', 0.66, 0.5, 0.35), CORD = look('cloth', 0.5, 0.42, 0.27);
const still = () => 0.5;
/** Something soft: a box whose upper edges are rounded off. */
function soft(k: Kit, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, l: Look, r = 0.05) {
  const rings: [number, number][] = [[0, y0], [0, y1 - r], [r * 0.3, y1 - r * 0.3], [r, y1]];
  for (let i = 1; i < rings.length; i++) {
    const [a, y] = rings[i - 1], [b, h] = rings[i], t = i === 1 ? l : shaded(l, i === 2 ? 1.02 : 1.05);
    k.face([[x0 + a, y, z1 - a], [x1 - a, y, z1 - a], [x1 - b, h, z1 - b], [x0 + b, h, z1 - b]], t).face([[x1 - a, y, z0 + a], [x0 + a, y, z0 + a], [x0 + b, h, z0 + b], [x1 - b, h, z0 + b]], t);
    k.face([[x1 - a, y, z1 - a], [x1 - a, y, z0 + a], [x1 - b, h, z0 + b], [x1 - b, h, z1 - b]], t).face([[x0 + a, y, z0 + a], [x0 + a, y, z1 - a], [x0 + b, h, z1 - b], [x0 + b, h, z0 + b]], t);
  }
  k.face([[x0 + r, y1, z1 - r], [x1 - r, y1, z1 - r], [x1 - r, y1, z0 + r], [x0 + r, y1, z0 + r]], shaded(l, 1.05));
}
/** Something filled: a bag, rounded all over and thinner at both ends. */
function filled(k: Kit, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, l: Look, lean = 0) {
  const N = 6, M = 10, X = (x0 + x1) / 2, Y = (y0 + y1) / 2, Z = (z0 + z1) / 2, bend = (v: number) => Math.sign(v) * Math.abs(v) ** 0.62;
  const at = (i: number, j: number): V => { const a = -1 + (2 * i) / N, t = (j * 2 * Math.PI) / M, h = 0.28 + 0.72 * Math.sqrt(1 - Math.abs(a) ** 3), d = 0.8 + 0.2 * (1 - Math.abs(a) ** 4); return [X + (a * (x1 - x0)) / 2, Y + ((bend(Math.sin(t)) * (y1 - y0)) / 2) * h - lean * a * a, Z + ((bend(Math.cos(t)) * (z1 - z0)) / 2) * d]; };
  const way = (i: number, j: number): V => { const p = at(Math.min(N, i + 1), j), q = at(Math.max(0, i - 1), j), r = at(i, j + 1), s = at(i, j - 1), a = [p[0] - q[0], p[1] - q[1], p[2] - q[2]], b = [r[0] - s[0], r[1] - s[1], r[2] - s[2]], n = [b[1] * a[2] - b[2] * a[1], b[2] * a[0] - b[0] * a[2], b[0] * a[1] - b[1] * a[0]], m = Math.hypot(...n) || 1; return [-n[0] / m, -n[1] / m, -n[2] / m]; };
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) k.face([at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)], l, undefined, [way(i, j), way(i + 1, j), way(i + 1, j + 1), way(i, j + 1)]);
  const end = Array.from({ length: M }, (_, j) => at(N, j)), other = Array.from({ length: M }, (_, j) => at(0, M - j)); k.face(end, shaded(l, 0.9), end[0], [1, 0, 0]).face(other, shaded(l, 0.9), other[0], [-1, 0, 0]);
}
/** Something turned on a wheel, round and smooth: its outline as [how thick, how high], from the middle of its foot up the outside, over the rim and down the inside. */
function thrown(k: Kit, x: number, z: number, line: readonly (readonly [number, number])[], ls: Look | readonly Look[], n = 18) {
  const way = (i: number): [number, number] => { const p = line[Math.max(0, i - 1)], q = line[Math.min(line.length - 1, i + 1)], dr = q[0] - p[0], dy = q[1] - p[1], m = Math.hypot(dr, dy) || 1; return [dy / m, -dr / m]; };
  for (let i = 1; i < line.length; i++) for (let j = 0; j < n; j++) {
    const at = (q: number, t: number): V => { const a = (t / n) * 2 * Math.PI; return [x + Math.sin(a) * line[q][0], line[q][1], z + Math.cos(a) * line[q][0]]; }, out = (q: number, t: number): V => { const a = (t / n) * 2 * Math.PI, [r, y] = way(q); return [Math.sin(a) * r, y, Math.cos(a) * r]; };
    const all: [number, number][] = [[i - 1, j], [i - 1, j + 1], [i, j + 1], [i, j]], keep = all.filter(([q, t]) => line[q][0] > 1e-4 || t === j); k.face(keep.map(([q, t]) => at(q, t)), Array.isArray(ls) ? (ls as readonly Look[])[i - 1] : (ls as Look), undefined, keep.map(([q, t]) => out(q, t)));
  }
}
const legs = (k: Kit, W: number, D: number, h: number, t: number, l: Look, e = 0.02) => { for (const x of [e, W - e - t]) for (const z of [e, D - e - t]) solid(k, x, x + t, 0, h, z, z + t, l); };
/** A top of boards that run along it. */
const planked = (k: Kit, W: number, y: number, t: number, z0: number, z1: number, n: number, l: Look) => { const w = (z1 - z0) / n; for (let i = 0; i < n; i++) solid(k, 0, W, y, y + t, z0 + i * w + 0.003, z0 + (i + 1) * w - 0.003, shaded(l, [1, 0.9, 1.06, 0.95, 1.02][i % 5])); };

const bed = (blanket: Look, pillows: number): Maker => (k, W, H, D) => {
  const t = 0.06; for (const x of [0, W - t]) { solid(k, x, x + t, 0, H, 0, t, LEGS); solid(k, x, x + t, 0, 0.52, D - t, D, LEGS); solid(k, x + 0.01, x + t - 0.01, 0.2, 0.37, t, D - t, BODY); }
  for (const [y, h] of [[0.4, 0.15], [0.58, 0.15], [0.76, 0.15]]) solid(k, t, W - t, y, y + h, 0.014, 0.046, shaded(TOP, y > 0.7 ? 1.05 : 0.95)); solid(k, 0, W, H, H + 0.03, -0.004, t + 0.008, TOP); solid(k, t, W - t, 0.24, 0.48, D - 0.046, D - 0.014, TOP); solid(k, 0, W, 0.52, 0.545, D - t - 0.008, D + 0.004, TOP);
  soft(k, t + 0.005, W - t - 0.005, 0.3, 0.56, t + 0.01, D - t - 0.01, SHEET, 0.05); soft(k, t - 0.012, W - t + 0.012, 0.31, 0.6, 0.66, D - t - 0.004, blanket, 0.06); soft(k, t - 0.014, W - t + 0.014, 0.4, 0.612, 0.6, 0.8, shaded(SHEET, 0.94), 0.05);
  const w = (W - 2 * t) / pillows; for (let i = 0; i < pillows; i++) soft(k, t + i * w + 0.07, t + (i + 1) * w - 0.07, 0.55, 0.69, 0.1, 0.5, shaded(SHEET, i ? 0.97 : 1), 0.09);
};
const rug = (a: Look, b: Look): Maker => (k, W, H, D) => {
  const flat = (i: number, y: number, l: Look) => k.face([[0.05 + i, y, D - i], [W - 0.05 - i, y, D - i], [W - 0.05 - i, y, i], [0.05 + i, y, i]], l); solid(k, 0.05, W - 0.05, 0, H - 0.003, 0, D, a); flat(0.05, H - 0.001, shaded(b, 1.5)); flat(0.08, H + 0.001, a); flat(0.17, H + 0.003, b); flat(0.2, H + 0.005, shaded(a, 0.8)); if (D > 1) { flat(0.36, H + 0.007, shaded(b, 1.25)); flat(0.39, H + 0.009, a); }
  const n = Math.round(D / 0.045); for (let i = 0; i < n; i++) { const z = ((i + 0.5) * D) / n, w = 0.009; k.face([[0.055, 0.007, z + w], [0.055, 0.007, z - w], [0, 0.004, z - w * 0.6], [0, 0.004, z + w * 0.6]], SHEET).face([[W - 0.055, 0.007, z - w], [W - 0.055, 0.007, z + w], [W, 0.004, z + w * 0.6], [W, 0.004, z - w * 0.6]], SHEET); }
};
/** How high a workbench's top is, and where the board behind it begins (m). */
const SOCKETS = [8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19];
/** Legs, rails, a thick top, and two sleepers under it where the lumber lies. */
function benchBody(k: Kit, W: number, D: number, l: Look) {
  legs(k, W, D, BENCH_TOP - 0.05, 0.09, l, 0.04); planked(k, W, BENCH_TOP - 0.05, 0.05, 0, D, 4, l); for (const z of [0.05, D - 0.09]) { solid(k, 0.05, W - 0.05, BENCH_TOP - 0.17, BENCH_TOP - 0.05, z, z + 0.04, shaded(l, 0.85)); }
  for (const x of [0.05, W - 0.11]) solid(k, x, x + 0.06, 0.16, 0.24, 0.12, D - 0.12, shaded(l, 0.8)); const s = LUMBER.x; for (const x of [s + 0.12, s + LUMBER.long - 0.2]) solid(k, x, x + 0.08, 0, LUMBER.y, 0.1, D - 0.08, shaded(l, 0.75));
}
/** The board behind it: with holes all over if it was bought, and out of planks if you made it. */
function pegged(k: Kit, x0: number, x1: number, y0: number, y1: number, holes: boolean) {
  for (const x of [x0 + 0.02, x1 - 0.08]) solid(k, x, x + 0.06, BENCH_TOP - 0.3, y1 - 0.02, 0, 0.02, shaded(PINE, 0.8)); const tan = look('plywood', 0.5, 0.36, 0.24);
  if (!holes) { const n = 5, h = (y1 - y0) / n; for (let i = 0; i < n; i++) solid(k, x0 + ((i * 7) % 3) * 0.008, x1 - ((i * 5) % 3) * 0.009, y0 + i * h + 0.003, y0 + (i + 1) * h - 0.003, 0.018, 0.034, shaded(PINE, [0.9, 1, 0.84, 0.96, 0.88][i])); return; }
  solid(k, x0, x1, y0, y1, 0.018, 0.03, tan); const hole = look('plain', 0.05, 0.035, 0.025), r = 0.0035, step = 0.076; for (let y = y0 + 0.04; y < y1 - 0.02; y += step) for (let x = x0 + 0.04; x < x1 - 0.02; x += step) k.face([[x - r, y - r, 0.0306], [x + r, y - r, 0.0306], [x + r, y + r, 0.0306], [x - r, y + r, 0.0306]], hole);
  for (const y of [y0 - 0.006, y1 - 0.02]) solid(k, x0 - 0.01, x1 + 0.01, y, y + 0.026, 0.014, 0.036, shaded(PINE, 0.75));
}
/** A cardboard box with its lid torn off, full of nails or screws. */
function nailBox(k: Kit, x: number, y: number, z: number, steel: Look) {
  const card = look('plain', 0.42, 0.3, 0.18), w = 0.055, d = 0.07, h = 0.062; for (const s of [-1, 1]) { solid(k, x + s * w - 0.0015, x + s * w + 0.0015, y, y + h, z - d, z + d, card); solid(k, x - w, x + w, y, y + h, z + s * d - 0.0015, z + s * d + 0.0015, card); } k.face([[x - w, y + 0.044, z + d], [x + w, y + 0.044, z + d], [x + w, y + 0.044, z - d], [x - w, y + 0.044, z - d]], shaded(steel, 0.45));
  for (let i = 0; i < 16; i++) { const a = i * 2.4, u = x + Math.sin(i * 5.1) * 0.032, v = z + Math.cos(i * 3.7) * 0.045; k.beam([u - Math.cos(a) * 0.017, y + 0.046 + (i % 4) * 0.003, v - Math.sin(a) * 0.017], [u + Math.cos(a) * 0.017, y + 0.05 + (i % 3) * 0.004, v + Math.sin(a) * 0.017], 0.0035, 0.0035, steel); }
}
function tape(k: Kit, x: number, y: number, z: number) { solid(k, x - 0.036, x + 0.036, y, y + 0.066, z - 0.019, z + 0.019, look('plain', 0.74, 0.52, 0.06, 0.5)); solid(k, x - 0.037, x + 0.02, y + 0.012, y + 0.056, z - 0.0195, z + 0.0195, look('plain', 0.06, 0.06, 0.06, 0.5)); solid(k, x + 0.036, x + 0.13, y + 0.004, y + 0.0055, z - 0.012, z + 0.012, look('plain', 0.8, 0.68, 0.2)); }
/** A drill or an impact driver, standing on its battery. `nose`: how long what it holds is. */
function power(k: Kit, l: Look, nose: number) {
  const black = look('plain', 0.06, 0.06, 0.065, 0.5), steel = metal(0.4, 0.4, 0.4, 0.35); solid(k, -0.042, 0.042, 0, 0.055, -0.036, 0.036, black); k.beam([-0.012, 0.05, 0], [0.004, 0.17, 0], 0.036, 0.046, black, [1, 0, 0]);
  lathe(k, 0.19, 0, [[-0.085, 0.001], [-0.085, 0.026], [-0.06, 0.034], [0.03, 0.034], [0.05, 0.028]], l, 12); lathe(k, 0.19, 0, [[0.05, 0.026], [0.07, 0.022], [0.092, nose > 0.06 ? 0.02 : 0.011], [0.097, 0.002]], black, 12); lathe(k, 0.19, 0, [[0.095, 0.0034], [0.095 + nose, 0.0034], [0.1 + nose, 0.0005]], steel, 6);
}
const MADE: Partial<Record<FurnId, Maker>> = {
  bed: bed(look('cloth', 0.3, 0.37, 0.48), 1), bed_double: bed(look('cloth', 0.5, 0.24, 0.17), 2),
  cot(k, W, H, D) {
    for (const x of [0.02, W - 0.05]) solid(k, x, x + 0.03, H - 0.07, H - 0.04, 0, D, IRON); for (const z of [0.18, D / 2 - 0.015, D - 0.21]) { k.beam([0.04, 0, z], [W - 0.04, H - 0.06, z], 0.025, 0.025, IRON).beam([W - 0.04, 0, z + 0.03], [0.04, H - 0.06, z + 0.03], 0.025, 0.025, IRON); }
    const l = look('cloth', 0.27, 0.3, 0.19); for (let i = 0; i < 4; i++) { const a = 0.02 + ((W - 0.04) * i) / 4, b = 0.02 + ((W - 0.04) * (i + 1)) / 4, y = (x: number) => H - 0.036 - 0.03 * Math.sin((x / W) * Math.PI); k.face([[a, y(a), D], [b, y(b), D], [b, y(b), 0], [a, y(a), 0]], l).face([[a, y(a) - 0.006, 0], [b, y(b) - 0.006, 0], [b, y(b) - 0.006, D], [a, y(a) - 0.006, D]], shaded(l, 0.7)); }
    soft(k, 0.12, W - 0.12, H - 0.075, H + 0.03, 0.06, 0.38, SHEET, 0.07); soft(k, 0.07, W - 0.07, H - 0.07, H + 0.025, D - 0.5, D - 0.12, look('cloth', 0.36, 0.33, 0.24), 0.04);
  },
  table(k, W, H, D) { planked(k, W, H - 0.035, 0.035, 0, D, 5, TOP); solid(k, 0.09, W - 0.09, H - 0.13, H - 0.035, 0.08, 0.105, BODY); solid(k, 0.09, W - 0.09, H - 0.13, H - 0.035, D - 0.105, D - 0.08, BODY); for (const x of [0.08, W - 0.105]) solid(k, x, x + 0.025, H - 0.13, H - 0.035, 0.1, D - 0.1, BODY); legs(k, W, D, H - 0.035, 0.075, LEGS, 0.06); },
  nightstand(k, W, H, D) { legs(k, W, D, 0.14, 0.045, LEGS, 0); k.slab(0, W, 0.12, H - 0.025, 0, D - 0.018, BODY).face([[W, 0.12, 0], [0, 0.12, 0], [0, H - 0.025, 0], [W, H - 0.025, 0]], INSIDE); fronts(k, 0.012, W - 0.012, 0.13, H - 0.035, 1, 2, D - 0.018, TOP, still, KNOB, 0); solid(k, -0.008, W + 0.008, H - 0.025, H, 0, D + 0.012, TOP); },
  dresser(k, W, H, D) { legs(k, W, D, 0.12, 0.05, LEGS, 0); k.slab(0, W, 0.1, H - 0.03, 0, D - 0.018, BODY).face([[W, 0.1, 0], [0, 0.1, 0], [0, H - 0.03, 0], [W, H - 0.03, 0]], INSIDE); fronts(k, 0.014, W - 0.014, 0.115, H - 0.04, 2, 3, D - 0.018, TOP, still, KNOB, 0); solid(k, -0.012, W + 0.012, H - 0.03, H, 0, D + 0.014, TOP); },
  wardrobe(k, W, H, D) {
    solid(k, 0.01, W - 0.01, 0, 0.09, 0.01, D - 0.04, LEGS); k.slab(0, W, 0.09, H - 0.05, 0, D - 0.022, BODY).face([[W, 0.09, 0], [0, 0.09, 0], [0, H - 0.05, 0], [W, H - 0.05, 0]], INSIDE); solid(k, -0.02, W + 0.02, H - 0.05, H, 0, D + 0.02, TOP);
    for (const [a, b, h] of [[0.015, W / 2 - 0.004, W / 2 - 0.05], [W / 2 + 0.004, W - 0.015, W / 2 + 0.03]]) { k.slab(a, b, 0.11, H - 0.07, D - 0.022, D, TOP); for (const [y0, y1] of [[0.19, 0.82], [0.92, H - 0.15]]) { k.slab(a + 0.07, b - 0.07, y0, y1, D, D + 0.005, shaded(BODY, 0.8)); k.slab(a + 0.095, b - 0.095, y0 + 0.025, y1 - 0.025, D + 0.005, D + 0.013, shaded(TOP, 1.05)); } k.slab(h, h + 0.02, 0.98, 1.1, D, D + 0.03, KNOB); }
  },
  counter(k, W, H, D) { solid(k, 0, W, 0, 0.09, 0.02, D - 0.07, IRON); k.slab(0, W, 0.09, H - 0.04, 0, D - 0.022, PAINT).face([[W, 0, 0], [0, 0, 0], [0, H - 0.04, 0], [W, H - 0.04, 0]], INSIDE); fronts(k, 0.01, W - 0.01, H - 0.22, H - 0.05, 2, 1, D - 0.022, shaded(PAINT, 1.12), still, KNOB, 0); fronts(k, 0.01, W - 0.01, 0.1, H - 0.23, 2, 1, D - 0.022, shaded(PAINT, 1.12), still, KNOB, 0); planked(k, W, H - 0.04, 0.04, 0, D, 4, PINE); },
  wall_cabinet(k, W, H, D) { solid(k, 0, W, 0, H, 0, D - 0.02, PAINT); for (const [a, b, h] of [[0.012, W / 2 - 0.004, W / 2 - 0.05], [W / 2 + 0.004, W - 0.012, W / 2 + 0.03]]) { k.slab(a, b, 0.014, H - 0.04, D - 0.02, D, shaded(PAINT, 1.12)); k.slab(a + 0.055, b - 0.055, 0.07, H - 0.095, D, D + 0.004, shaded(PAINT, 0.86)); k.slab(a + 0.075, b - 0.075, 0.09, H - 0.115, D + 0.004, D + 0.009, shaded(PAINT, 1.18)); k.slab(h, h + 0.02, 0.06, 0.15, D, D + 0.026, KNOB); } k.slab(-0.012, W + 0.012, H - 0.03, H + 0.01, 0, D + 0.012, shaded(PAINT, 1.12)); },
  stove(k, W, H, D) {
    const iron = metal(0.075, 0.073, 0.07, 0.55), dull = metal(0.115, 0.11, 0.105, 0.72), nickel = metal(0.42, 0.4, 0.36, 0.35), m = W / 2, y0 = 0.17, y1 = 0.68, z0 = 0.1, z1 = D - 0.03, wide = 0.17, low = 0.27, high = 0.52;
    solid(k, 0, W, 0, 0.018, 0, D, look('stone', 0.9, 0.86, 0.8)); for (const x of [0.07, W - 0.13]) for (const z of [z0 + 0.03, z1 - 0.09]) { k.beam([x + 0.03, 0.018, z + 0.03], [x + 0.03 + (x < m ? 0.02 : -0.02), y0, z + 0.03], 0.045, 0.045, iron); }
    solid(k, 0.05, W - 0.05, y0, y0 + 0.03, z0, z1, iron); solid(k, 0.05, W - 0.05, y1 - 0.02, y1, z0, z1 - 0.004, iron); solid(k, 0.05, W - 0.05, y0, y1, z0, z0 + 0.02, dull); for (const x of [0.05, W - 0.08]) solid(k, x, x + 0.03, y0, y1, z0, z1 - 0.02, dull);
    for (const [a, b, c, d] of [[0.05, m - wide, y0, y1], [m + wide, W - 0.05, y0, y1], [m - wide, m + wide, y0, low], [m - wide, m + wide, high, y1]]) solid(k, a, b, c, d, z1 - 0.03, z1 - 0.012, dull); // round the fire
    k.face([[m - wide, low, z0 + 0.03], [m + wide, low, z0 + 0.03], [m + wide, high, z0 + 0.03], [m - wide, high, z0 + 0.03]], look('plain', 0.03, 0.022, 0.018)).face([[m - wide, low, z1 - 0.03], [m + wide, low, z1 - 0.03], [m + wide, low, z0 + 0.03], [m - wide, low, z0 + 0.03]], look('plain', 0.06, 0.045, 0.035)); lathe(k, low + 0.035, z0 + 0.22, [[m - 0.13, 0.001], [m - 0.13, 0.035], [m + 0.13, 0.035], [m + 0.13, 0.001]], look('wood', 0.5, 0.4, 0.32), 7); lathe(k, low + 0.035, z0 + 0.3, [[m - 0.12, 0.001], [m - 0.12, 0.032], [m + 0.13, 0.032], [m + 0.13, 0.001]], look('wood', 0.42, 0.33, 0.26), 7);
    for (const [a, b, c, d] of [[m - wide - 0.03, m + wide + 0.03, high, high + 0.035], [m - wide - 0.03, m + wide + 0.03, low - 0.035, low], [m - wide - 0.035, m - wide, low - 0.035, high + 0.035], [m + wide, m + wide + 0.035, low - 0.035, high + 0.035]]) solid(k, a, b, c, d, z1 - 0.012, z1 + 0.012, iron); for (let i = 1; i < 5; i++) solid(k, m - wide + (i * 2 * wide) / 5 - 0.006, m - wide + (i * 2 * wide) / 5 + 0.006, low, high, z1 - 0.008, z1 + 0.004, iron);
    k.beam([m + wide + 0.02, 0.42, z1 + 0.012], [m + wide + 0.02, 0.42, z1 + 0.05], 0.014, 0.014, nickel).beam([m + wide + 0.02, 0.36, z1 + 0.045], [m + wide + 0.02, 0.45, z1 + 0.045], 0.02, 0.02, nickel, [0, 0, 1], true); solid(k, 0.02, W - 0.02, y1, y1 + 0.028, z0 - 0.02, z1 + 0.02, iron); for (const [x, r] of [[0.2, 0.082], [W - 0.2, 0.07]]) { tube(k, x, y1 + 0.028, z1 - 0.17, r, r, 0.006, nickel); lid(k, x, y1 + 0.034, z1 - 0.17, r, dull, 8); }
    const pz = z0 + 0.12, top = H - 0.11; tube(k, m, y1 + 0.028, pz, 0.1, 0.085, 0.05, iron); tube(k, m, y1 + 0.07, pz, 0.07, 0.07, top - y1 - 0.09, dull); tube(k, m, y1 + 0.5, pz, 0.076, 0.076, 0.03, iron); tube(k, m, top - 0.03, pz, 0.078, 0.078, 0.14, iron); lid(k, m, H, pz, 0.078, iron); for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4, b = ((i + 1) * Math.PI) / 4, y = H - 0.075, r = 0.07; k.face([[m + Math.cos(a) * r, y + Math.sin(a) * r, 0], [m + Math.cos(b) * r, y + Math.sin(b) * r, 0], [m + Math.cos(b) * r, y + Math.sin(b) * r, pz], [m + Math.cos(a) * r, y + Math.sin(a) * r, pz]], dull); }
  },
  workbench(k, W, H, D) {
    legs(k, W, D, H - 0.05, 0.09, PINE, 0.05); planked(k, W, H - 0.05, 0.05, 0, D, 4, PINE); solid(k, 0.05, W - 0.05, H - 0.17, H - 0.05, D - 0.1, D - 0.06, shaded(PINE, 0.85)); solid(k, 0.05, W - 0.05, H - 0.17, H - 0.05, 0.06, 0.1, shaded(PINE, 0.85)); solid(k, 0, W, H, H + 0.11, 0, 0.025, shaded(PINE, 0.9));
    for (const x of [0.06, W - 0.12]) solid(k, x, x + 0.06, 0.16, 0.24, 0.12, D - 0.12, shaded(PINE, 0.85)); for (let i = 0; i < 4; i++) solid(k, 0.04, W - 0.04, 0.24, 0.262, 0.09 + i * 0.14, 0.09 + i * 0.14 + 0.132, shaded(PINE, [0.95, 0.85, 1, 0.9][i])); k.beam([0.12, 0.3, 0.045], [W - 0.12, H - 0.12, 0.045], 0.022, 0.08, shaded(PINE, 0.8));
  },
  prep(k, W, H) {
    const iron = metal(0.2, 0.2, 0.2, 0.45), dull = metal(0.13, 0.13, 0.128, 0.6), stone = look('stone', 0.62, 0.6, 0.57), oak = look('wood', 0.86, 0.66, 0.44), { grinder: g, mortar: m, bowl: b, board: c, tray: t } = TABLE;
    // the board, with a groove round it
    solid(k, c.x - c.long / 2, c.x + c.long / 2, H, H + c.up, c.z - c.deep / 2, c.z + c.deep / 2, oak); for (const [x0, x1, z0, z1] of [[-c.long / 2 + 0.02, c.long / 2 - 0.02, -c.deep / 2 + 0.02, -c.deep / 2 + 0.026], [-c.long / 2 + 0.02, c.long / 2 - 0.02, c.deep / 2 - 0.026, c.deep / 2 - 0.02], [-c.long / 2 + 0.02, -c.long / 2 + 0.026, -c.deep / 2 + 0.02, c.deep / 2 - 0.02], [c.long / 2 - 0.026, c.long / 2 - 0.02, -c.deep / 2 + 0.02, c.deep / 2 - 0.02]]) k.face([[c.x + x0, H + c.up + 0.0008, c.z + z1], [c.x + x1, H + c.up + 0.0008, c.z + z1], [c.x + x1, H + c.up + 0.0008, c.z + z0], [c.x + x0, H + c.up + 0.0008, c.z + z0]], shaded(oak, 0.5));
    // the grinder: screwed to the table, a barrel that lies along it, a hopper on top and a ring with holes at its left end
    const y = H + g.up; solid(k, g.x - 0.035, g.x + 0.035, H, H + 0.014, g.z - 0.045, g.z + 0.045, dull); thrown(k, g.x, g.z, [[0.027, H + 0.012], [0.021, H + 0.03], [0.017, H + 0.09], [0.021, H + g.up - 0.035]], iron, 14); lathe(k, y, g.z, [[g.x - 0.085, 0.001], [g.x - 0.085, 0.041], [g.x - 0.066, 0.043], [g.x - 0.064, 0.036], [g.x + 0.045, 0.031], [g.x + 0.055, 0.02], [g.x + 0.075, 0.018], [g.x + 0.075, 0.001]], iron, 18);
    for (let i = 0; i < 12; i++) { const a = i * 2.4, r = 0.031 * Math.sqrt((i + 0.5) / 12), n = 6; k.face(Array.from({ length: n }, (_, j): V => { const q = (-j * 2 * Math.PI) / n; return [g.x - 0.0858, y + r * Math.sin(a) + 0.0044 * Math.sin(q), g.z + r * Math.cos(a) + 0.0044 * Math.cos(q)]; }).reverse(), look('plain', 0.02, 0.018, 0.017)); }
    const hx = g.x + 0.005, dark = look('plain', 0.02, 0.018, 0.017); thrown(k, hx, g.z, [[0.024, y + 0.02], [0.025, y + 0.055], [0.034, y + 0.066], [0.06, y + 0.088], [0.0635, y + 0.104], [0.061, y + 0.105], [0.057, y + 0.09], [0.03, y + 0.07], [0.021, y + 0.05], [0, y + 0.05]], [iron, iron, iron, iron, iron, dull, dull, dull, dark]);
    // a tin tray under it, a stone mortar and a wooden bowl
    const tin = metal(0.42, 0.42, 0.41, 0.4); thrown(k, t.x, t.z, [[0.064, H], [0.078, H + 0.013], [0.08, H + 0.0145], [0.0775, H + 0.0145], [0.064, H + 0.003], [0, H + 0.003]], tin);
    thrown(k, m.x, m.z, [[0.047, H], [0.048, H + 0.01], [0.041, H + 0.018], [0.05, H + 0.034], [0.063, H + 0.066], [0.067, H + m.up], [0.0645, H + m.up + 0.0025], [0.057, H + m.up - 0.002], [0.05, H + m.up - 0.03], [0.034, H + m.up - 0.05], [0, H + m.up - 0.055]], [stone, stone, stone, stone, stone, shaded(stone, 1.12), shaded(stone, 1.05), shaded(stone, 0.8), shaded(stone, 0.62), shaded(stone, 0.55)]);
    const bowl = look('wood', 0.7, 0.5, 0.32); thrown(k, b.x, b.z, [[0.062, H], [0.063, H + 0.007], [0.075, H + 0.012], [0.104, H + 0.034], [0.124, H + 0.062], [0.13, H + b.up], [0.1275, H + b.up + 0.003], [0.122, H + b.up], [0.112, H + b.up - 0.028], [0.085, H + b.up - 0.054], [0.045, H + b.up - 0.066], [0, H + b.up - 0.068]], [bowl, bowl, bowl, bowl, bowl, shaded(bowl, 1.2), shaded(bowl, 1.2), shaded(bowl, 0.85), shaded(bowl, 0.72), shaded(bowl, 0.62), shaded(bowl, 0.6)], 24);
  },
  craft_table(k, W, H, D, turn, shapes) { k.thing(shapes('vice'), 0.2, H, D - 0.2, 0, 1); k.thing(shapes('toolbox'), W - 0.34, H, 0.2, 0.12, 0.9); solid(k, 0.62, 0.98, H, H + 0.012, 0.34, 0.58, shaded(PINE, 0.8)); k.beam([0.66, H + 0.024, 0.66], [0.98, H + 0.024, 0.62], 0.02, 0.018, look('wood', 0.5, 0.36, 0.24), [0, 1, 0], true); solid(k, 0.95, 1.03, H + 0.004, H + 0.036, 0.598, 0.644, IRON); void turn; },
  /** Bent sticks round stakes, tied at the rim. */
  stick_basket(k, W, H, D) {
    const n = 14, rx = W / 2 - 0.012, rz = D / 2 - 0.012, rows = 7, at = (i: number, y: number, out: number): V => { const a = (i / n) * 2 * Math.PI, g = 0.84 + 0.16 * (y / H) + out; return [W / 2 + Math.sin(a) * rx * g, y, D / 2 + Math.cos(a) * rz * g]; };
    for (let i = 0; i < n; i++) k.beam(at(i, 0.005, 0), at(i, H - 0.01 - ((i * 5) % 3) * 0.006, 0), 0.014, 0.014, shaded(STICK, 0.75 + ((i * 7) % 5) * 0.06), [Math.sin((i / n) * 2 * Math.PI), 0, Math.cos((i / n) * 2 * Math.PI)]);
    for (let j = 0; j < rows; j++) { const y = 0.022 + (j * (H - 0.06)) / (rows - 1), l = shaded(STICK, [0.95, 1.15, 0.85, 1.05][j % 4]); for (let i = 0; i < n; i++) { const a = (i + j) % 2 ? 0.05 : -0.05; k.beam(at(i, y, a), at(i + 1, y + 0.003, -a), 0.012, 0.03, l); } }
    for (let i = 0; i < n; i++) k.beam(at(i, H - 0.018, 0.03), at(i + 1, H - 0.018, 0.03), 0.02, 0.016, CORD); k.face(Array.from({ length: n }, (_, i) => at(i, 0.012, -0.03)), shaded(STICK, 0.5), undefined, [0, 1, 0]);
  },
  /** Sticks laid crosswise, one pair on the other, and tied at the corners. */
  stick_crate(k, W, H, D) {
    const t = 0.036, rows = 10, h = (H - 0.01) / rows, e = 0.035; for (let j = 0; j < rows; j++) { const y = j * h + h / 2, l = shaded(STICK, [1, 0.84, 1.12, 0.92, 1.04][j % 5]), s = ((j * 31) % 5) * 0.003; if (j % 2) for (const x of [e, W - e]) k.beam([x, y, 0.002 + s], [x + s, y, D - 0.002], t, t, l, [0, 1, 0], true); else for (const z of [e, D - e]) k.beam([0.002 + s, y, z], [W - 0.002, y, z - s], t, t, l, [0, 1, 0], true); }
    for (let i = 0; i < 9; i++) k.beam([0.06 + (i * (W - 0.12)) / 8, 0.05, 0.02], [0.06 + (i * (W - 0.12)) / 8, 0.05, D - 0.02], 0.05, 0.02, shaded(STICK, 0.7 + ((i * 3) % 4) * 0.08));
    for (const x of [e, W - e]) for (const z of [e, D - e]) for (const y of [0.06, H * 0.52, H - 0.05]) solid(k, x - 0.025, x + 0.025, y - 0.014, y + 0.014, z - 0.025, z + 0.025, CORD);
  },
  /** Its body is the chest the camps have (`camp/boxesView.ts`). */
  wood_box() {},
  /** Four posts out of split logs, rails tied to them, and split wood to stand things on. */
  storage_rack(k, W, H, D, _turn, _shapes) {
    const tops = furn('storage_rack').tops!, p = 0.034; for (const x of [p, W - p]) for (const z of [p, D - p]) k.beam([x, 0, z], [x + 0.004, H, z], 0.062, 0.062, shaded(LOG, x < 0.5 === z < 0.3 ? 1 : 0.86), [0, 0, 1], true);
    for (const y of tops) {
      for (const z of [p, D - p]) k.beam([0.01, y - 0.062, z], [W - 0.01, y - 0.058, z], 0.04, 0.044, shaded(LOG, 0.9), [0, 1, 0], true); for (let i = 0; i < 6; i++) { const z = 0.05 + (i * (D - 0.1)) / 5; solid(k, 0.006, W - 0.006, y - 0.036, y - ((i * 7) % 3) * 0.002, z - 0.04, z + 0.04, shaded(SPLIT, [1, 0.88, 1.08, 0.94, 1.03, 0.9][i])); }
      for (const x of [p, W - p]) for (const z of [p, D - p]) solid(k, x - 0.038, x + 0.038, y - 0.09, y - 0.045, z - 0.038, z + 0.038, CORD);
    }
    k.beam([p, 0.2, 0.012], [W - p, H - 0.14, 0.012], 0.03, 0.03, shaded(LOG, 0.8));
  },
  /** Two legs, a thick top, a shelf for the lumber and a board of planks behind it for the tools. */
  home_bench(k, W, _H, D, _turn, shapes) { benchBody(k, W, D, PINE); pegged(k, 0.03, W - 0.03, BOARD_AT, BOARD_AT + 0.92, false); k.thing(shapes('vice'), 0.2, BENCH_TOP, D - 0.2, 0, 1); nailBox(k, W - 0.34, BENCH_TOP, 0.14, metal(0.3, 0.3, 0.3, 0.4)); tape(k, W - 0.5, BENCH_TOP, 0.5); },
  /** Somebody's pride: a tool chest under it, a board for everything, little drawers, and nothing on it has moved for years. */
  big_bench(k, W, _H, D, turn, shapes) {
    benchBody(k, W, D, look('plywood', 0.62, 0.47, 0.33)); pegged(k, 0.03, W - 0.03, BOARD_AT, BOARD_AT + 1.02, true); k.thing(shapes('vice'), 0.24, BENCH_TOP, D - 0.2, 0, 1.15);
    // the tool chest: seven drawers, on wheels
    const red = metal(0.36, 0.05, 0.035, 0.4), dark = metal(0.05, 0.05, 0.05, 0.6), x0 = 1.4, x1 = 2.46, y0 = 0.11, y1 = 0.8, z0 = 0.1, z1 = D - 0.05; solid(k, x0, x1, y0, y1, z0, z1, red); solid(k, x0 - 0.008, x1 + 0.008, y1, y1 + 0.022, z0, z1 + 0.01, dark);
    for (const x of [x0 + 0.07, x1 - 0.07]) for (const z of [z0 + 0.07, z1 - 0.07]) { lathe(k, 0.045, z, [[x - 0.018, 0.001], [x - 0.018, 0.045], [x + 0.018, 0.045], [x + 0.018, 0.001]], dark, 12); solid(k, x - 0.026, x + 0.026, 0.07, y0, z - 0.03, z + 0.03, dark); }
    let y = y1 - 0.016; for (const h of [0.07, 0.07, 0.07, 0.09, 0.09, 0.115, 0.13]) { y -= h; k.slab(x0 + 0.02, x1 - 0.02, y + 0.005, y + h - 0.005, z1, z1 + 0.012, shaded(red, 1.1)); k.slab(x0 + 0.05, x1 - 0.05, y + h - 0.026, y + h - 0.012, z1 + 0.012, z1 + 0.026, metal(0.5, 0.5, 0.48, 0.3)); }
    // on top of it: a box of nails, one of screws, a drill, an impact driver and a tape
    nailBox(k, 0.62, BENCH_TOP, 0.17, metal(0.32, 0.32, 0.31, 0.4)); nailBox(k, 0.78, BENCH_TOP, 0.17, metal(0.42, 0.33, 0.12, 0.4)); power(turn(1.02, BENCH_TOP, 0.34, 0.5), look('plain', 0.72, 0.5, 0.06, 0.5), 0.1); power(turn(1.3, BENCH_TOP, 0.36, -0.35), look('plain', 0.72, 0.5, 0.06, 0.5), 0.045); turn(0, 0, 0, 0); tape(k, 1.58, BENCH_TOP, 0.46);
    solid(k, 1.7, 1.94, BENCH_TOP, BENCH_TOP + 0.004, 0.36, 0.56, look('plain', 0.66, 0.64, 0.56)); k.beam([1.74, BENCH_TOP + 0.01, 0.5], [1.9, BENCH_TOP + 0.01, 0.44], 0.007, 0.007, look('plain', 0.75, 0.55, 0.1)); k.thing(shapes('desk_lamp'), 1.88, BENCH_TOP, 0.24, Math.PI, 0.66);
    // the little plastic cabinet: ten drawers, two across
    const X0 = 2.03, X1 = 2.49, Y0 = 1.5, Y1 = 1.98, clear = look('plain', 0.55, 0.62, 0.66, 0.5), frame = look('plain', 0.13, 0.14, 0.16, 0.5); solid(k, X0, X1, Y0, Y1, 0.035, 0.16, frame);
    for (let i = 0; i < 2; i++) for (let j = 0; j < 5; j++) { const a = X0 + 0.014 + i * 0.222, b = a + 0.21, u = Y0 + 0.014 + j * 0.0925, v = u + 0.082; k.slab(a, b, u, v, 0.16, 0.172, shaded(clear, [1, 0.86, 1.1, 0.94, 1.04][(i * 3 + j) % 5])); k.slab(a + 0.012, b - 0.012, u + 0.008, u + 0.04, 0.172, 0.174, shaded([metal(0.4, 0.33, 0.14, 0.4), metal(0.32, 0.32, 0.32, 0.4), look('plain', 0.3, 0.07, 0.05)][(i + j * 2) % 3], 0.8)); k.slab((a + b) / 2 - 0.02, (a + b) / 2 + 0.02, v - 0.022, v - 0.014, 0.172, 0.184, clear); }
    // the socket rail: from 8 to 19, and the 10 is not there
    solid(k, X0, X1, 1.38, 1.402, 0.035, 0.05, metal(0.5, 0.5, 0.48, 0.3)); SOCKETS.forEach((mm, i) => { const x = X0 + 0.022 + i * 0.038, r = 0.006 + mm * 0.00052; solid(k, x - 0.004, x + 0.004, 1.384, 1.398, 0.05, 0.062, metal(0.2, 0.2, 0.2, 0.5)); if (mm !== 10) { tube(k, x, 1.358, 0.05 + r + 0.004, r, r, 0.03 + mm * 0.0009, metal(0.55, 0.55, 0.54, 0.25)); lid(k, x, 1.358 + 0.03 + mm * 0.0009, 0.05 + r + 0.004, r, metal(0.12, 0.12, 0.12, 0.5)); } });
  },
  /** Steel, as big as a coffin, and it has been dropped off more than one truck. */
  big_crate(k, W, H, D) {
    const coat = metal(0.13, 0.15, 0.1, 0.72), bare = metal(0.2, 0.13, 0.085, 0.85), edge = metal(0.1, 0.11, 0.08, 0.65), y0 = 0.09, lip = H - 0.13; for (const x of [0.16, W - 0.28]) solid(k, x, x + 0.12, 0, y0, 0.02, D - 0.02, edge);
    solid(k, 0.02, W - 0.02, y0, lip, 0.02, D - 0.02, coat); k.face([[W, H, 0.02], [0, H, 0.02], [0, lip, 0], [W, lip, 0]], coat); // the lid hangs over on all four sides, and is a little hollow
    solid(k, 0, W, lip, H - 0.018, 0, D, shaded(coat, 1.08)); const dip = (x: number, z: number) => H - 0.018 + 0.018 * Math.min(1, Math.hypot((x - W * 0.42) / 0.5, (z - D * 0.5) / 0.3)), nx = 8, nz = 4; for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const p = (a: number, b: number): V => { const x = (a / nx) * W, z = (b / nz) * D; return [x, dip(x, z), z]; }; k.face([p(i, j + 1), p(i + 1, j + 1), p(i + 1, j), p(i, j)], shaded(coat, 0.95 + ((i * 7 + j * 5) % 5) * 0.06)); }
    for (let i = 0; i < 6; i++) { const x = 0.1 + (i * (W - 0.2)) / 5, bent = [0, 0.01, -0.008, 0.004, 0.012, -0.006][i]; for (const z of [D - 0.02, 0.008]) solid(k, x - 0.022 + bent, x + 0.022 + bent, y0 + 0.01, lip - 0.012, z, z + 0.014, shaded(edge, 1.1)); } for (const x of [0.004, W - 0.02]) for (const z of [0.16, D / 2, D - 0.16]) solid(k, x, x + 0.016, y0 + 0.01, lip - 0.012, z - 0.02, z + 0.02, shaded(edge, 1.1));
    for (const [x, w, y, h] of [[0.2, 0.15, 0.12, 0.1], [0.52, 0.2, 0.44, 0.07], [0.84, 0.13, 0.11, 0.16], [1.13, 0.16, 0.32, 0.12], [1.32, 0.09, 0.15, 0.09]] as const) { const z = D - 0.0185; k.face([[x, y, z], [x + w * 0.9, y + 0.01, z], [x + w, y + h * 0.7, z], [x + w * 0.5, y + h, z], [x + 0.01, y + h * 0.6, z]], bare); } // where the paint is gone
    for (const x of [0.3, W - 0.3]) { solid(k, x - 0.035, x + 0.035, lip - 0.085, lip + 0.05, D, D + 0.014, metal(0.3, 0.29, 0.26, 0.45)); solid(k, x - 0.018, x + 0.018, lip - 0.06, lip - 0.022, D + 0.014, D + 0.036, metal(0.4, 0.34, 0.16, 0.4)); }
    for (const x of [0.01, W - 0.01]) { k.beam([x, 0.48, D / 2 - 0.1], [x, 0.48, D / 2 + 0.1], 0.02, 0.02, bare); for (const z of [-0.1, 0.1]) solid(k, x - 0.012, x + 0.012, 0.465, 0.53, D / 2 + z - 0.012, D / 2 + z + 0.012, bare); } solid(k, 0.005, W - 0.005, y0, y0 + 0.03, 0.006, D - 0.006, shaded(bare, 0.8));
  },
  /** An old soldier's: painted boards, tin corners and a hasp. */
  /** One round, its bark still on. */
  log_stool(k, W, H, D) {
    const R = W / 2, bark = (n: number) => shaded(LOG, n), cut = shaded(SPLIT, 1.02); thrown(k, W / 2, D / 2, [[R - 0.012, 0], [R - 0.002, 0.03], [R - 0.01, H * 0.34], [R - 0.003, H * 0.66], [R - 0.008, H - 0.02], [R - 0.02, H], [R * 0.72, H + 0.001], [R * 0.68, H + 0.001], [R * 0.4, H + 0.002], [R * 0.36, H + 0.002], [0, H + 0.002]], [bark(0.8), bark(0.95), bark(0.86), bark(1), bark(0.9), cut, shaded(SPLIT, 0.84), cut, shaded(SPLIT, 0.84), cut], 14);
  },
  /** A model of its own (`camp/tentView.ts`). */
  tent() {},
  /** A model of its own (`camp/rainBarrelView.ts`). */
  rain_barrel() {},
  /** And this one (`camp/dryRackView.ts`). */
  drying_rack() {},
  /** The same box as in the back yards (`farm/gardenView.ts`). */
  planter_box() {},
  /** Sticks and rope (`camp/snareView.ts`). */
  snare() {},
  /** Tallow, a little crooked, with a black wick, in the lid of a tin. */
  candle(k, W, H, D) {
    const R = W / 2, x = W / 2, z = D / 2, tin = metal(0.42, 0.43, 0.43, 0.4), fat = look('plain', 0.86, 0.76, 0.52, 0.55); thrown(k, x, z, [[R - 0.006, 0], [R, 0.014], [R - 0.003, 0.014], [R - 0.009, 0.004], [0, 0.004]], tin, 20);
    thrown(k, x, z, [[0.034, 0.004], [0.027, 0.012], [0.025, 0.05], [0.0235, H - 0.02], [0.022, H - 0.006], [0.017, H - 0.003], [0.008, H - 0.01], [0, H - 0.01]], [fat, fat, shaded(fat, 1.04), fat, shaded(fat, 1.1), shaded(fat, 1.15), shaded(fat, 1.15)], 16);
    for (const [a, h] of [[0.7, 0.05], [2.9, 0.075], [4.6, 0.035]] as const) k.beam([x + 0.0245 * Math.sin(a), H - 0.008, z + 0.0245 * Math.cos(a)], [x + 0.0265 * Math.sin(a), H - h, z + 0.0265 * Math.cos(a)], 0.007, 0.006, shaded(fat, 1.08)); // where it ran down
    k.beam([x, H - 0.012, z], [x + 0.002, H + 0.01, z], 0.003, 0.003, look('plain', 0.05, 0.04, 0.035));
  },
  /** Blue plastic, chalky from the sun, with two rings round it and its lid on. */
  empty_barrel(k, W, H, D) {
    const R = W / 2 - 0.006, blue = look('plain', 0.1, 0.22, 0.42), pale = shaded(blue, 1.18), ring = (y: number): [number, number][] => [[R - 0.012, y - 0.03], [R, y - 0.014], [R, y + 0.014], [R - 0.012, y + 0.03]];
    thrown(k, W / 2, D / 2, [[0, 0.012], [R - 0.05, 0.012], [R - 0.035, 0], [R - 0.014, 0.02], ...ring(H * 0.34), ...ring(H * 0.67), [R - 0.012, H - 0.05], [R - 0.03, H - 0.012], [R - 0.045, H], [R - 0.06, H - 0.02], [0, H - 0.02]], Array.from({ length: 18 }, (_, i) => (i > 13 ? pale : blue)), 22);
    for (const [a, r] of [[0.6, 0.036], [3.5, 0.024]] as const) thrown(k, W / 2 + Math.sin(a) * (R - 0.1), D / 2 + Math.cos(a) * (R - 0.1), [[r, H - 0.02], [r, H - 0.004], [0, H - 0.004]], look('plain', 0.62, 0.6, 0.55), 10);
  },
  footlocker(k, W, H, D) {
    const green = look('boards', 0.27, 0.31, 0.2), tin = metal(0.3, 0.28, 0.22, 0.55), lip = H - 0.1; solid(k, 0.006, W - 0.006, 0.012, lip, 0.006, D - 0.006, green); solid(k, 0, W, lip + 0.004, H, 0, D, shaded(green, 1.1));
    for (const x of [-0.002, W - 0.038]) for (const z of [-0.002, D - 0.038]) { solid(k, x, x + 0.04, 0, 0.06, z, z + 0.04, tin); solid(k, x, x + 0.04, H - 0.05, H + 0.002, z, z + 0.04, tin); } for (const y of [lip - 0.018, lip + 0.006]) solid(k, 0.04, W - 0.04, y, y + 0.014, D - 0.006, D + 0.002, tin);
    solid(k, W / 2 - 0.03, W / 2 + 0.03, lip - 0.06, lip + 0.05, D, D + 0.01, tin); solid(k, W / 2 - 0.014, W / 2 + 0.014, lip - 0.05, lip - 0.02, D + 0.01, D + 0.026, shaded(tin, 0.7)); for (const x of [0.17, W - 0.17]) solid(k, x - 0.018, x + 0.018, 0, H + 0.003, D - 0.004, D + 0.003, shaded(tin, 0.85));
    for (const x of [0, W]) { const o = x ? 0.014 : -0.014; k.beam([x + o, H * 0.5, D / 2 - 0.07], [x + o, H * 0.5, D / 2 + 0.07], 0.018, 0.022, look('leather', 0.3, 0.2, 0.12)); }
  },
  sawhorse(k, W, H, D) { solid(k, 0, W, H - 0.09, H, D / 2 - 0.05, D / 2 + 0.05, PINE); for (const x of [0.14, W - 0.14]) { for (const [a, b] of [[0.03, D / 2 - 0.03], [D - 0.03, D / 2 + 0.03]]) k.beam([x, 0, a], [x, H - 0.02, b], 0.08, 0.04, shaded(PINE, 0.9)); k.beam([x, 0.26, 0.12], [x, 0.26, D - 0.12], 0.025, 0.09, shaded(PINE, 0.8)); } },
  firewood(k, W, H, D, turn) {
    for (const x of [0, W - 0.07]) for (const z of [0.03, D - 0.1]) solid(k, x, x + 0.07, 0, H, z, z + 0.07, PINE); for (const z of [0.03, D - 0.1]) { solid(k, 0, W, 0.08, 0.15, z, z + 0.07, shaded(PINE, 0.85)); solid(k, 0, W, H - 0.07, H, z, z + 0.07, shaded(PINE, 0.9)); }
    const bark = look('wood', 1.1, 0.82, 0.6), cut = look('plywood', 0.72, 0.5, 0.3); for (let j = 0, i = 0; j < 5; j++) for (let x = 0.15 + (j % 2) * 0.07; x < W - 0.13; x += 0.142, i++) { const r = 0.058 + ((i * 37) % 11) * 0.0014, s = ((i * 53) % 7) * 0.006, q = turn(x, 0.15 + r + j * 0.122, 0.01 + s, -Math.PI / 2), L = D - 0.04; lathe(q, 0, 0, [[0, 0.001], [0.001, r], [L, r], [L + 0.001, 0.001]], [cut, shaded(bark, 0.8 + ((i * 29) % 9) * 0.05), cut], 7); }
  },
  shelf_wall(k, W, H, D) { solid(k, 0, W, H - 0.028, H, 0, D, TOP); for (const x of [0.14, W - 0.17]) { solid(k, x, x + 0.03, 0, H - 0.028, 0, 0.02, IRON); k.beam([x + 0.015, 0.03, 0.02], [x + 0.015, H - 0.035, D - 0.06], 0.018, 0.018, IRON); solid(k, x, x + 0.03, H - 0.038, H - 0.028, 0, D - 0.03, IRON); } },
  quilt(k, W, H, D) {
    const c = [look('cloth', 0.5, 0.2, 0.15), look('cloth', 0.78, 0.7, 0.55), look('cloth', 0.24, 0.32, 0.44), look('cloth', 0.36, 0.42, 0.28), look('cloth', 0.66, 0.46, 0.2)], y1 = H - 0.05, n = 7, m = 6, e = 0.05, w = (W - 0.12 - 2 * e) / n, h = (y1 - 2 * e) / m; lathe(k, H - 0.03, 0.028, [[0, 0.02], [0.02, 0.012], [W - 0.02, 0.012], [W, 0.02]], LEGS, 6); solid(k, 0.06, W - 0.06, 0, H - 0.02, 0.012, 0.024, c[2]);
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const x = 0.06 + e + i * w, y = e + j * h, z = D * 0.6, a = c[(i + j) % 2 ? 1 : [0, 3, 4][(i * 2 + j) % 3]]; k.face([[x, y, 0.025], [x + w, y, 0.025], [x + w * 0.5, y + h * 0.5, z]], a).face([[x + w, y, 0.025], [x + w, y + h, 0.025], [x + w * 0.5, y + h * 0.5, z]], a).face([[x + w, y + h, 0.025], [x, y + h, 0.025], [x + w * 0.5, y + h * 0.5, z]], shaded(a, 0.86)).face([[x, y + h, 0.025], [x, y, 0.025], [x + w * 0.5, y + h * 0.5, z]], shaded(a, 0.86)); }
  },
  curtains(k, W, H, D) {
    const l = look('cloth', 0.62, 0.55, 0.42), z = D * 0.55; lathe(k, H - 0.03, z, [[0, 0.024], [0.04, 0.012], [W - 0.04, 0.012], [W, 0.024]], LEGS, 7); for (const x of [0.07, W - 0.085]) solid(k, x, x + 0.015, H - 0.05, H - 0.01, 0, z, IRON);
    for (const g of [0, 1]) { const wide = 0.46, n = 12, x = (i: number) => (g ? W - 0.06 - (i * wide) / n : 0.06 + (i * wide) / n), out = (i: number) => z + 0.032 * Math.sin(i * 1.9 + g), f = (i: number): [V, V, V, V] => { const a = g ? i + 1 : i, b = g ? i : i + 1; return [[x(a), 0.01, out(a) + 0.008], [x(b), 0.01, out(b) + 0.008], [x(b), H - 0.02, out(b)], [x(a), H - 0.02, out(a)]]; }; for (let i = 0; i < n; i++) { const q = f(i), t = shaded(l, 0.86 + 0.14 * Math.cos(i * 1.9 + g)); k.face(q, t).face([q[1], q[0], q[3], q[2]], shaded(t, 0.8)); } }
  },
  coat_rack(k, W, H, D) { solid(k, 0, W, H - 0.13, H, 0, 0.022, TOP); for (let i = 0; i < 5; i++) { const x = 0.09 + (i * (W - 0.18)) / 4; k.beam([x, H - 0.07, 0.02], [x, H - 0.085, D - 0.05], 0.016, 0.016, KNOB).beam([x, H - 0.085, D - 0.055], [x, H - 0.05, D - 0.045], 0.016, 0.016, KNOB); } for (const [x, w, c, h] of [[0.09, 0.3, look('cloth', 0.24, 0.28, 0.2), 0], [0.09 + (3 * (W - 0.18)) / 4, 0.24, look('leather', 0.36, 0.24, 0.15), 0.1]] as const) { const a = Math.max(0, x - w / 2), b = x + w / 2, y1 = H - 0.1; k.face([[a, h, 0.075], [b, h, 0.075], [b - w * 0.18, y1, 0.05], [a + w * 0.18, y1, 0.05]], c).face([[b, h, 0.075], [b, h, 0.01], [b - w * 0.18, y1, 0.02], [b - w * 0.18, y1, 0.05]], shaded(c, 0.8)).face([[a, h, 0.01], [a, h, 0.075], [a + w * 0.18, y1, 0.05], [a + w * 0.18, y1, 0.02]], shaded(c, 0.8)).face([[a, h, 0.01], [b, h, 0.01], [b, h, 0.075], [a, h, 0.075]], shaded(c, 0.5)); k.slab(x - 0.006, x + 0.006, h, y1, 0.062, 0.078, shaded(c, 0.7)); } },
  rug_red: rug(look('carpet', 0.36, 0.09, 0.08), look('carpet', 0.42, 0.34, 0.2)), rug_blue: rug(look('carpet', 0.13, 0.19, 0.3), look('carpet', 0.44, 0.38, 0.27)), rug_green: rug(look('carpet', 0.15, 0.22, 0.13), look('carpet', 0.4, 0.33, 0.2)),
  mat(k, W, H, D) { const l = look('carpet', 0.24, 0.16, 0.09); solid(k, 0, W, 0, H, 0, D, l); k.face([[0.04, H + 0.002, D - 0.04], [W - 0.04, H + 0.002, D - 0.04], [W - 0.04, H + 0.002, 0.04], [0.04, H + 0.002, 0.04]], shaded(l, 1.7)).face([[0.06, H + 0.004, D - 0.06], [W - 0.06, H + 0.004, D - 0.06], [W - 0.06, H + 0.004, 0.06], [0.06, H + 0.004, 0.06]], l); },
  bottles(k, W, H, D, _turn, shapes) { k.thing(shapes('wine_a'), 0.055, 0, D * 0.4, 0.4); k.thing(shapes('wine_b'), W * 0.52, 0, D * 0.68, 1.9); k.thing(shapes('wine_c'), W - 0.055, 0, D * 0.36, 3.2, Math.min(1, H / 0.33)); },
  sandbags(k, W, H, D) { const rows = 5, h = H / rows, w = W / 3; for (let j = 0, i = 0; j < rows; j++) for (let x = j % 2 ? -w / 2 : 0; x < W - 0.05; x += w, i++) { const a = Math.max(0, x), b = Math.min(W, x + w), l = look('cloth', ...([0.44, 0.37, 0.26].map((v, n) => v * (0.78 + ((i * 41) % 9) * 0.04) * (n === 2 && i % 3 === 0 ? 1.12 : 1)) as V)), e = ((i * 23) % 5) * 0.006; filled(k, a - 0.004, b + 0.004, j * h - 0.014, (j + 1) * h + 0.012, e, D - 0.024 + e, l, ((i * 7) % 3) * 0.004); } },
  fence(k, W, H, D) { for (const x of [0, W - 0.045]) solid(k, x, x + 0.045, 0, H - 0.06, 0.012, 0.062, shaded(CREAM, 0.92)); for (const y of [0.2, 0.68]) solid(k, 0.045, W - 0.045, y, y + 0.07, 0.022, 0.052, shaded(CREAM, 0.86)); const n = 12, s = (W - 0.09) / n; for (let i = 0; i < n; i++) { const a = 0.045 + i * s + s * 0.19, b = a + s * 0.62, m = (a + b) / 2, z0 = 0.054, z1 = D - 0.014, h = H - 0.09 + ((i * 31) % 5) * 0.004, l = shaded(CREAM, 0.9 + ((i * 17) % 7) * 0.02); k.face([[a, 0.05, z1], [b, 0.05, z1], [b, h, z1], [m, H, z1], [a, h, z1]], l).face([[b, 0.05, z0], [a, 0.05, z0], [a, h, z0], [m, H, z0], [b, h, z0]], l); for (const [p, q] of [[[b, 0.05], [b, h]], [[b, h], [m, H]], [[m, H], [a, h]], [[a, h], [a, 0.05]]]) k.face([[p[0], p[1], z1], [p[0], p[1], z0], [q[0], q[1], z0], [q[0], q[1], z1]], shaded(l, 0.8)); } },
  mailbox(k, W, H, D) { const l = metal(0.14, 0.18, 0.17, 0.5), r = W / 2 - 0.015, y = H - r - 0.004, m = W / 2, n = 8; solid(k, m - 0.045, m + 0.045, 0, y - 0.12, D / 2 - 0.045, D / 2 + 0.045, PINE); solid(k, m - 0.07, m + 0.07, y - 0.135, y - 0.115, 0.06, D - 0.06, PINE); const line: [number, number][] = [[m + r, y - 0.115], ...Array.from({ length: n + 1 }, (_, i): [number, number] => [m + r * Math.cos((i * Math.PI) / n), y + r * Math.sin((i * Math.PI) / n)]), [m - r, y - 0.115]]; for (let i = 1; i < line.length; i++) { const [a, b] = line[i - 1], [c, d] = line[i]; k.face([[a, b, D - 0.01], [a, b, 0.01], [c, d, 0.01], [c, d, D - 0.01]], l); } k.face(line.map(([a, b]): V => [a, b, D - 0.01]), shaded(l, 1.25)).face([...line].reverse().map(([a, b]): V => [a, b, 0.01]), l); k.slab(m - 0.02, m + 0.02, y + 0.04, y + 0.055, D - 0.01, D + 0.006, KNOB); solid(k, m + r, m + r + 0.012, y - 0.06, y - 0.03, D * 0.35, D * 0.72, metal(0.5, 0.08, 0.06, 0.6)); },
};
/** Draws one where it stands. */
export function drawFurn(k: Kit, id: FurnId, at: { x: number; y: number; z: number; yaw: number }, shapes: Shapes) {
  const q = furn(id), make = MADE[id]; k.top = null;
  if (make) { const c = spotAt(at, q.x0, q.z0); make(k.at(c.x, at.y + q.y0, c.z, at.yaw), q.x1 - q.x0, q.y1 - q.y0, q.z1 - q.z0, (x, y, z, yaw) => { const p = spotAt(at, q.x0 + x, q.z0 + z); return k.at(p.x, at.y + q.y0 + y, p.z, at.yaw + yaw); }, shapes); }
  else { const s = shapes(q.of!); k.at(at.x, at.y, at.z, at.yaw + (q.turn ?? 0)).thing(s, 0, 0, q.fit === 'wall' ? -s.lo[2] * (q.scale ?? 1) : 0, 0, q.scale ?? 1); }
}
/** One by itself, to take a picture of. */
export function furnMesh(id: FurnId, material: Material, shapes: Shapes): Mesh { const k = new Kit(), q = furn(id); k.indoors = true; drawFurn(k, id, { x: 0, y: -(q.y0 + q.y1) / 2, z: 0, yaw: 0 }, shapes); return new Mesh(k.geometry(), material); }

/** How wide a patch of ground is drawn together, from how far off small and big things are seen (m), and what counts as big. */
const PATCH = 9, SMALL = 36, BIG = 85, LARGE = 0.55;
/** Where the fire is in what burns branches, and how big (m). */
const FIRE: Partial<Record<FurnId, { y: number; z: number; size: number }>> = { stove: { y: 0.27, z: 0.03, size: 0.42 }, barrel: { y: 0.42, z: 0, size: 1 } };
export function createFurnishView(material: Material, shapes: Shapes, roofed: (p: Placed) => boolean, flames: () => Object3D) {
  const object = new Group(), blocks = new Map<string, { group: Group; x: number; z: number; small: Mesh | null }>(), keyOf = (p: { x: number; z: number }) => `${Math.floor(p.x / PATCH)},${Math.floor(p.z / PATCH)}`; object.name = 'furnished';
  const bad = new MeshBasicNodeMaterial({ color: '#d8553f', transparent: true, opacity: 0.5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 }), ink = (color: string) => new LineBasicNodeMaterial({ color, transparent: true, opacity: 0.9, depthWrite: false }), ghost = new Group(), body = new Mesh(new BufferGeometry(), material), veil = new Mesh(new BufferGeometry(), bad), foot = new LineSegments(new BufferGeometry(), ink('#f3ead6')), no = new LineSegments(foot.geometry, ink('#d8553f')); let drawn = '';
  for (const m of [body, veil, foot, no]) m.frustumCulled = false; body.receiveShadow = true; veil.renderOrder = 3; foot.renderOrder = no.renderOrder = 4; ghost.add(body, veil, foot, no); ghost.visible = false; ghost.name = 'furnish ghost';
  const make = (all: Placed[], key: string) => {
    const old = blocks.get(key); if (old) { object.remove(old.group); old.group.traverse((o) => { if (o instanceof Mesh) o.geometry.dispose(); }); blocks.delete(key); } const mine = all.filter((p) => keyOf(p) === key); if (!mine.length) return;
    const big = new Kit(), small = new Kit(), group = new Group(); for (const p of mine) { const q = furn(p.id), k = Math.max(q.x1 - q.x0, q.z1 - q.z0, q.y1 - q.y0) > LARGE && !q.flat && q.fit !== 'wall' ? big : small; k.indoors = roofed(p); drawFurn(k, p.id, p, shapes); }
    const mesh = (k: Kit, shadow: boolean) => { if (!k.triangles) return null; const m = new Mesh(k.geometry(), material); m.name = shadow ? 'furnished big' : 'furnished small'; m.castShadow = shadow; m.receiveShadow = true; group.add(m); return m; }; mesh(big, true);
    const [i, j] = key.split(',').map(Number); blocks.set(key, { group, x: (i + 0.5) * PATCH, z: (j + 0.5) * PATCH, small: mesh(small, false) }); object.add(group);
  };
  const fires = new Map<Placed, Object3D>();
  return {
    object, ghost,
    /** Draws the patches these are in again, or all of them. */
    show(all: Placed[], changed?: { x: number; z: number }[]) { for (const [p, f] of fires) if (!all.includes(p)) { object.remove(f); fires.delete(p); } for (const p of all) { const at = FIRE[p.id]; if (!at) continue; let f = fires.get(p); if (!f) { f = flames(); f.scale.setScalar(at.size); f.visible = false; fires.set(p, f); object.add(f); } const { x, z } = spotAt(p, 0, at.z); f.position.set(x, p.y + at.y, z); } const keys = new Set((changed ?? all).map(keyOf)); if (!changed) for (const k of blocks.keys()) keys.add(k); for (const k of keys) make(all, k); },
    /** `hours`: what the clock says, for the fires. */
    update({ x, z }: Vector3, hours: number) { for (const [p, f] of fires) f.visible = (p.until ?? 0) > hours && Math.hypot(p.x - x, p.z - z) < BIG; for (const b of blocks.values()) { const far = Math.hypot(b.x - x, b.z - z); b.group.visible = far < BIG; if (b.small) b.small.visible = far < SMALL; } },
    /** The one in your hands, where it would stand. */
    hold(id: FurnId | null, s: Spot | null, on: { id: FurnId; x: number; y: number; z: number; yaw: number }[] = []) {
      ghost.visible = !!id && !!s; if (!id || !s) return; const q = furn(id), key = id + on.map((r) => ` ${r.id} ${r.x} ${r.z}`).join('');
      if (drawn !== key) { drawn = key; const k = new Kit(); k.indoors = true; drawFurn(k, id, { x: 0, y: 0, z: 0, yaw: 0 }, shapes); for (const r of on) drawFurn(k, r.id, r, shapes); body.geometry.dispose(); body.geometry = veil.geometry = k.geometry(); foot.geometry.dispose(); const y = q.fit === 'wall' ? 0 : 0.012, z = q.fit === 'wall' ? 0.012 : 0; const round: [number, number, number][] = q.fit === 'wall' ? [[q.x0, q.y0, z], [q.x1, q.y0, z], [q.x1, q.y1, z], [q.x0, q.y1, z]] : [[q.x0, y, q.z0], [q.x1, y, q.z0], [q.x1, y, q.z1], [q.x0, y, q.z1]]; foot.geometry = no.geometry = new BufferGeometry().setAttribute('position', new Float32BufferAttribute(round.flatMap((p, i) => [...p, ...round[(i + 1) % 4]]), 3)); }
      ghost.position.set(s.x, s.y, s.z); ghost.rotation.y = s.yaw; veil.visible = no.visible = !!s.no; foot.visible = !s.no;
    },
  };
}
