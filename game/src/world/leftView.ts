/** Draws what people let go of (`queue.ts` and `yards.ts` say where), in the town's own worn material, so none of it is a drawing of its own. */
import { mulberry32 } from '../land/util/rng';
import { look, type Pair, type V } from './fronts';
import type { Kit, Look } from './kit';
import type { InYard } from './backyards';
import type { Dropped } from './queue';

/** Everything of this kind there is. */
export type Left = Dropped | InYard;
const DARK = look('plain', 0.03, 0.03, 0.032, 0.7), METAL = look('plain', 0.3, 0.3, 0.29, 0.5), LINING = look('plain', 0.27, 0.24, 0.2, 0.95);
/** Suitcases, bags and clothes as they were sold. The years take the color out. */
const SHELLS = [look('plain', 0.03, 0.055, 0.14, 0.6), look('plain', 0.17, 0.02, 0.025, 0.6), look('plain', 0.02, 0.12, 0.12, 0.6), look('plain', 0.11, 0.115, 0.12, 0.6), look('plain', 0.2, 0.11, 0.05, 0.8), look('plain', 0.045, 0.045, 0.05, 0.6), look('plain', 0.36, 0.3, 0.2, 0.8), look('plain', 0.15, 0.045, 0.065, 0.6)], CLOTH = [look('plain', 0.42, 0.4, 0.35, 0.98), look('plain', 0.07, 0.11, 0.2, 0.98), look('plain', 0.3, 0.06, 0.05, 0.98), look('plain', 0.1, 0.16, 0.1, 0.98), look('plain', 0.33, 0.25, 0.12, 0.98), look('plain', 0.12, 0.12, 0.13, 0.98), look('plain', 0.25, 0.3, 0.36, 0.98)];
const dim = (l: Look, k: number): Look => ({ ...l, tint: (l.tint ?? [1, 1, 1]).map((v) => v * k) as V });

/** A box with its long edges broken, lying from (x0, z0) to (x1, z1): what is made of cloth or bent plastic has no sharp ones. */
function soft(k: Kit, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, l: Look, r: number) {
  const ring = (x: number, i: number): V[] => [[x, y0 + i, z0 + r], [x, y0 + i, z1 - r], [x, y0 + r, z1 - i], [x, y1 - r, z1 - i], [x, y1 - i, z1 - r], [x, y1 - i, z0 + r], [x, y1 - r, z0 + i], [x, y0 + r, z0 + i]], a = ring(x0, r * 0.7), b = ring(x0 + r, 0), c = ring(x1 - r, 0), d = ring(x1, r * 0.7);
  for (const [p, q] of [[a, b], [b, c], [c, d]] as const) for (let i = 0; i < 8; i++) { const j = (i + 1) % 8; if (i === 0) continue; k.face([p[i], q[i], q[j], p[j]], l); } // nobody sees its foot
  k.face([...d].reverse(), l); k.face(a, l);
}
/** Something soft that was dropped: a heap with a ragged edge, `r` wide and `h` high. */
function heap(k: Kit, x: number, y: number, z: number, r: number, h: number, l: Look, rnd: () => number) {
  const n = 9, long = 0.65 + rnd() * 0.5, turn = rnd() * 6, ring = (m: number, up: number): V[] => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2, q = r * m * (0.72 + rnd() * 0.5), u = Math.cos(a) * q, v = Math.sin(a) * q * long; return [x + u * Math.cos(turn) - v * Math.sin(turn), y + up * (0.5 + rnd() * 0.9), z + u * Math.sin(turn) + v * Math.cos(turn)]; }), a = ring(1, 0.006), b = ring(0.62, h * 0.8), c: V = [x + (rnd() - 0.5) * r * 0.4, y + h, z + (rnd() - 0.5) * r * 0.3];
  for (let i = 0; i < n; i++) { const j = (i + 1) % n, s = dim(l, 0.78 + rnd() * 0.4); k.face([a[j], a[i], b[i]], s).face([a[j], b[i], b[j]], s).face([b[j], b[i], c], dim(l, 0.85 + rnd() * 0.35)); }
}
/** A shirt or trousers dropped on the road: flat, with folds in it, one arm or leg under or thrown out. Its middle is 0. */
function garment(k: Kit, long: number, l: Look, rnd: () => number) {
  const w = long * 0.62, legs = rnd() < 0.4, bend = (rnd() - 0.5) * 0.7, wave = rnd() * 6, high = (x: number, z: number) => 0.012 + 0.03 * (0.5 + 0.5 * Math.sin(x * 21 + z * 13 + wave)) * (0.5 + 0.5 * Math.sin(z * 24 - x * 9 + wave * 2)) + 0.012 * rnd();
  const strip = (from: [number, number], to: [number, number], wide: number, end: number, n: number, m: number) => {
    const dx = to[0] - from[0], dz = to[1] - from[1], q = Math.hypot(dx, dz), px = -dz / q, pz = dx / q, rows = Array.from({ length: n + 1 }, (_, i) => Array.from({ length: m + 1 }, (_, j): V => { const t = i / n, c = Math.sin(t * Math.PI) * bend * 0.1, half = (wide + (end - wide) * t) * (0.92 + 0.16 * rnd()), v = (j / m - 0.5) * half + c, x = from[0] + dx * t + px * v, z = from[1] + dz * t + pz * v; return [x, j === 0 || j === m || (i === n && n > 1) ? 0.004 : high(x, z), z]; }));
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const p = [rows[i][j], rows[i][j + 1], rows[i + 1][j + 1], rows[i + 1][j]]; k.face([p[0], p[1], p[2]], dim(l, 0.8 + rnd() * 0.36)).face([p[0], p[2], p[3]], dim(l, 0.8 + rnd() * 0.36)); }
  };
  if (legs) { strip([-long * 0.55, 0], [-long * 0.3, 0], w * 0.7, w * 0.8, 1, 4); for (const s of [-1, 1]) strip([-long * 0.32, s * w * 0.2], [long * 0.6, s * w * (0.24 + rnd() * 0.3)], w * 0.42, w * 0.3, 4, 2); return; }
  strip([-long * 0.45, 0], [long * 0.5, bend * 0.1], w * 0.9, w * 0.96, 4, 4); for (const s of [-1, 1]) { const out = 0.3 + rnd() * 0.5; strip([-long * 0.34, s * w * 0.4], [-long * 0.34 + long * (rnd() * 0.7 - 0.1), s * (w * 0.4 + long * out * 0.7)], w * 0.36, w * 0.24, 2, 2); }
}
function suitcase(shell: Kit, trim: Kit, d: Dropped, rnd: () => number) {
  const L = d.long, W = L * 0.66, T = 0.16 + L * 0.14, l = SHELLS[Math.floor(rnd() * SHELLS.length)], half = L / 2, w = W / 2;
  if (d.open) { // the two halves flat on the road, and what was in it pulled out
    for (const s of [-1, 1]) {
      const z0 = s < 0 ? -W - 0.01 : 0.01, z1 = z0 + W, h = T * (s < 0 ? 0.62 : 0.38); shell.box(0, 0, (z0 + z1) / 2, L, 0.02, W, LINING);
      for (const [x0, x1, a, b] of [[-half, half, z0, z0 + 0.02], [-half, half, z1 - 0.02, z1], [-half, -half + 0.02, z0, z1], [half - 0.02, half, z0, z1]]) shell.beam(x1 - x0 > b - a ? [x0, h / 2, (a + b) / 2] : [(x0 + x1) / 2, h / 2, a], x1 - x0 > b - a ? [x1, h / 2, (a + b) / 2] : [(x0 + x1) / 2, h / 2, b], 0.02, h, l);
    }
    heap(shell, -0.08, 0.03, -w, w * 0.86, T * 0.7, CLOTH[Math.floor(rnd() * CLOTH.length)], rnd); heap(shell, 0.14, 0.03, w * 0.4, w * 0.7, T * 0.6, CLOTH[Math.floor(rnd() * CLOTH.length)], rnd); return;
  }
  // lying it is as thick as T, standing on its side it is as high as it was wide
  const [high, deep] = d.up ? [W, T] : [T, W], z = deep / 2, belt = SHELLS[4]; soft(shell, -half, half, 0.015, high, -z, z, l, Math.min(0.05, T * 0.22));
  if (d.up) { trim.slab(-half + 0.05, half - 0.05, high * 0.46, high * 0.54, z, z + 0.012, dim(l, 0.6)); trim.beam([-0.1, high + 0.035, 0], [0.1, high + 0.035, 0], 0.025, 0.02, DARK); for (const x of [-0.1, 0.1]) trim.post(x, high - 0.01, 0, 0.02, 0.05, DARK); }
  else {
    // the seam round it, ribs or two straps over the lid, a handle on the long side, wheels at one end
    trim.box(0, high * 0.5, 0, L + 0.012, 0.018, W + 0.012, METAL); const straps = rnd() < 0.4;
    for (const x of straps ? [-L * 0.27, L * 0.27] : [-0.34, -0.17, 0, 0.17, 0.34].map((v) => v * L)) trim.box(x, high - 0.004, 0, straps ? 0.045 : 0.03, 0.014, W - 0.1, straps ? belt : dim(l, 0.72));
    trim.beam([-0.09, high * 0.55, z + 0.035], [0.09, high * 0.55, z + 0.035], 0.02, 0.025, DARK); for (const x of [-0.09, 0.09]) trim.beam([x, high * 0.55, z - 0.01], [x, high * 0.55, z + 0.04], 0.02, 0.02, DARK); for (const v of [-1, 1]) trim.box(half + 0.015, 0.02, v * (z - 0.07), 0.05, 0.07, 0.035, DARK);
  }
}
function bag(shell: Kit, trim: Kit, d: Dropped, rnd: () => number) {
  const L = d.long, r = 0.12 + L * 0.12, l = [SHELLS[0], SHELLS[5], SHELLS[1], SHELLS[2], CLOTH[3]][Math.floor(rnd() * 5)], sag = 0.72 + rnd() * 0.2, ring = (x: number, m: number): V[] => Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * Math.PI * 2 + 0.39; return [x, Math.max(0.01, r * sag * (1 + Math.sin(a) * m)) - (1 - m) * 0.04, Math.cos(a) * r * m]; });
  const rows = [ring(-L / 2, 0.55), ring(-L / 2 + 0.07, 0.95), ring(L * 0.05, 1.04 - rnd() * 0.16), ring(L / 2 - 0.07, 0.95), ring(L / 2, 0.55)]; for (let j = 1; j < 5; j++) for (let i = 0; i < 8; i++) shell.face([rows[j - 1][i], rows[j][i], rows[j][(i + 1) % 8], rows[j - 1][(i + 1) % 8]], l);
  shell.face([...rows[4]].reverse(), l).face(rows[0], l); trim.box(0, r * sag * 1.92, 0, L - 0.12, 0.012, 0.025, METAL);
  for (const s of [-1, 1]) trim.beam([-L * 0.2, r * sag * 1.7, s * r * 0.6], [-L * 0.12, r * sag * 2 + 0.07, s * r * 0.35], 0.03, 0.008, DARK).beam([-L * 0.12, r * sag * 2 + 0.07, s * r * 0.35], [L * 0.12, r * sag * 2 + 0.07, s * r * 0.35], 0.03, 0.008, DARK).beam([L * 0.12, r * sag * 2 + 0.07, s * r * 0.35], [L * 0.2, r * sag * 1.7, s * r * 0.6], 0.03, 0.008, DARK);
}
/** Turns a thing over before it is drawn: `roll` about its length (x), then `lift` up. Everything made of tubes goes through it. */
const over = (roll: number, lift = 0, tip = 0) => { const c = Math.cos(roll), s = Math.sin(roll), e = Math.cos(tip), t = Math.sin(tip); return ([x, y, z]: V): V => { const h = y * c - z * s, v = y * s + z * c; return [x * e - h * t, x * t + h * e + lift, v]; }; };
type Turn = ReturnType<typeof over>;
const tube = (k: Kit, f: Turn, line: V[], w: number, l: Look, up: V = [0, 0, 1]) => { for (let i = 1; i < line.length; i++) k.beam(f(line[i - 1]), f(line[i]), w, w, l, up, false); };
/** A wheel about z: a tire of `n` pieces, a rim, and a few spokes. */
function wheel(shell: Kit, trim: Kit, f: Turn, x: number, y: number, r: number, thick: number, n: number, spokes: number, tire: Look, rim: Look, z = 0) {
  const at = (i: number, q: number): V => { const a = (i / n) * Math.PI * 2; return [x + Math.cos(a) * q, y + Math.sin(a) * q, z]; }; for (let i = 0; i < n; i++) { shell.beam(f(at(i, r)), f(at(i + 1, r)), thick, thick, tire, f([0, 0, 1]).map((v, k) => v - f([0, 0, 0])[k]) as V, false); if (spokes) trim.beam(f(at(i, r - thick * 0.7)), f(at(i + 1, r - thick * 0.7)), thick * 0.6, thick * 0.5, rim, [0, 1, 0], false); }
  for (let i = 0; i < spokes; i++) { const a = at((i * n) / spokes, r - thick), b = at((i * n) / spokes + n / 2, r - thick); trim.beam(f(a), f(b), 0.006, 0.006, rim, [0, 1, 0], false); } trim.beam(f([x, y, z - 0.045]), f([x, y, z + 0.045]), 0.035, 0.035, rim, [0, 1, 0], false);
}
const RUST = look('plain', 0.15, 0.065, 0.03, 0.95), TIN = look('plain', 0.26, 0.26, 0.25, 0.7), PAINTS = [look('plain', 0.2, 0.03, 0.025, 0.7), look('plain', 0.03, 0.1, 0.17, 0.7), look('plain', 0.03, 0.13, 0.08, 0.7), look('plain', 0.34, 0.33, 0.3, 0.7), look('plain', 0.3, 0.17, 0.02, 0.7)];
/** A bicycle, along x, on its wheels at 0. */
function bike(shell: Kit, trim: Kit, f: Turn, l: Look, rnd: () => number) {
  const r = 0.33, a: V = [-0.52, r, 0], b: V = [0.53, r, 0], crank: V = [-0.08, 0.28, 0], seat: V = [-0.24, 0.8, 0], head: V = [0.36, 0.84, 0], low: V = [0.4, 0.66, 0], tire = look('plain', 0.028, 0.028, 0.03, 0.95);
  wheel(shell, trim, f, a[0], r, r, 0.036, 14, 7, tire, TIN); wheel(shell, trim, f, b[0], r, r, 0.036, 14, 7, tire, TIN);
  tube(shell, f, [head, seat], 0.034, l); tube(shell, f, [low, crank, seat], 0.036, l); for (const z of [-0.05, 0.05]) { tube(trim, f, [[a[0], a[1], z], [crank[0], crank[1], z * 0.6]], 0.02, l); tube(trim, f, [[a[0], a[1], z], [seat[0], seat[1] - 0.06, 0]], 0.018, l); tube(trim, f, [[b[0], b[1], z], [low[0], low[1], z * 0.6]], 0.024, l); }
  tube(shell, f, [low, head, [0.33, 0.98, 0]], 0.032, l); const turn = (rnd() - 0.5) * 0.7, bar = (z: number, x: number): V => [0.35 + x * Math.cos(turn) - z * Math.sin(turn), 0.99, z * Math.cos(turn) + x * Math.sin(turn)]; tube(shell, f, [bar(-0.29, -0.16), bar(-0.27, -0.04), bar(-0.1, 0.04), bar(0.1, 0.04), bar(0.27, -0.04), bar(0.29, -0.16)], 0.026, TIN);
  tube(trim, f, [seat, [-0.27, 0.93, 0]], 0.026, TIN); shell.beam(f([-0.4, 0.95, 0]), f([-0.13, 0.96, 0]), 0.12, 0.05, DARK, [f([0, 1, 0])[0] - f([0, 0, 0])[0], f([0, 1, 0])[1] - f([0, 0, 0])[1], f([0, 1, 0])[2] - f([0, 0, 0])[2]]);
  tube(trim, f, [[crank[0] + 0.12, crank[1] - 0.12, 0.09], [crank[0], crank[1], 0.05], [crank[0], crank[1], -0.05], [crank[0] - 0.12, crank[1] + 0.12, -0.09]], 0.022, TIN); for (const s of [-1, 1]) trim.beam(f([crank[0] + s * 0.12 - 0.04, crank[1] - s * 0.12, s * 0.12]), f([crank[0] + s * 0.12 + 0.04, crank[1] - s * 0.12, s * 0.12]), 0.08, 0.02, DARK, [0, 1, 0], false);
}
/** A folding garden chair with a seat and a back of bands. Its front is +x. */
function chair(shell: Kit, trim: Kit, f: Turn, l: Look, rnd: () => number) {
  for (const z of [-0.27, 0.27]) { tube(shell, f, [[0.26, 0, z], [-0.2, 0.62, z], [-0.34, 0.98, z]], 0.026, TIN); tube(shell, f, [[-0.28, 0, z], [0.24, 0.42, z], [0.24, 0.62, z], [-0.2, 0.64, z]], 0.026, TIN); } tube(shell, f, [[-0.34, 0.98, -0.27], [-0.34, 0.98, 0.27]], 0.026, TIN); tube(trim, f, [[0.26, 0.02, -0.27], [0.26, 0.02, 0.27]], 0.024, TIN); tube(trim, f, [[-0.28, 0.02, -0.27], [-0.28, 0.02, 0.27]], 0.024, TIN);
  const band = (a: V, b: V, sag: number) => { const m = a.map((v, i) => (v + b[i]) / 2) as V; m[1] -= sag; for (const [p, q] of [[a, m], [m, b]]) { trim.beam(f(p), f(q), 0.05, 0.006, l, f([0.3, 1, 0]).map((v, i) => v - f([0, 0, 0])[i]) as V, false); } };
  for (let i = 0; i < 5; i++) { if (rnd() < 0.2) continue; const x = 0.2 - i * 0.09; band([x, 0.41 - i * 0.012, -0.26], [x, 0.41 - i * 0.012, 0.26], rnd() < 0.2 ? 0.16 : 0.02); } for (let i = 0; i < 5; i++) { if (rnd() < 0.2) continue; const t = i / 4; band([-0.21 - 0.12 * t, 0.52 + 0.42 * t, -0.26], [-0.21 - 0.12 * t, 0.52 + 0.42 * t, 0.26], 0.015); }
}
/** A wheelbarrow: its wheel is at +x. */
function barrow(shell: Kit, trim: Kit, f: Turn, l: Look) {
  const lip: V[] = [[-0.36, 0.6, -0.33], [0.42, 0.62, -0.3], [0.42, 0.62, 0.3], [-0.36, 0.6, 0.33]], foot: V[] = [[-0.24, 0.33, -0.21], [0.16, 0.33, -0.19], [0.16, 0.33, 0.19], [-0.24, 0.33, 0.21]];
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; shell.face([f(foot[j]), f(foot[i]), f(lip[i]), f(lip[j])], l).face([f(foot[i]), f(foot[j]), f(lip[j]), f(lip[i])], dim(l, 0.6)); tube(trim, f, [lip[i], lip[j]], 0.02, l); } shell.face([f(foot[0]), f(foot[1]), f(foot[2]), f(foot[3])], l).face([f(foot[3]), f(foot[2]), f(foot[1]), f(foot[0])], RUST);
  for (const z of [-1, 1]) { tube(shell, f, [[0.62, 0.2, z * 0.06], [0.1, 0.31, z * 0.16], [-0.46, 0.42, z * 0.24], [-0.86, 0.5, z * 0.28]], 0.036, look('wood', 0.55, 0.48, 0.4)); tube(trim, f, [[-0.12, 0.33, z * 0.2], [-0.24, 0, z * 0.22], [-0.42, 0.4, z * 0.22]], 0.024, RUST); } wheel(shell, trim, f, 0.6, 0.19, 0.17, 0.06, 10, 3, DARK, RUST);
}
/** A round grill on three legs, its lid beside it. */
function kettle(shell: Kit, trim: Kit, f: Turn, lid: V, l: Look) {
  const bowl = (g: (p: V) => V, y: number, way: number) => { const row = (k: number): V[] => { const a = (k / 3) * Math.PI * 0.46, r = Math.cos(a) * 0.28, h = y + way * Math.sin(a) * 0.23; return Array.from({ length: 10 }, (_, i) => g([Math.cos((i / 10) * Math.PI * 2) * r, h, Math.sin((i / 10) * Math.PI * 2) * r])); }, rows = [0, 1, 2, 3].map(row); for (let k = 1; k < 4; k++) for (let i = 0; i < 10; i++) { const j = (i + 1) % 10, p = [rows[k - 1][i], rows[k - 1][j], rows[k][j], rows[k][i]]; shell.face(way > 0 ? [...p].reverse() : p, l).face(way > 0 ? p : [...p].reverse(), RUST); } };
  bowl(f, 0.66, -1); for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2 + 0.4; tube(shell, f, [[Math.cos(a) * 0.16, 0.5, Math.sin(a) * 0.16], [Math.cos(a) * 0.3, 0, Math.sin(a) * 0.3]], 0.024, TIN); } tube(trim, f, [[-0.27, 0.66, 0], [0.27, 0.66, 0]], 0.012, RUST); for (const z of [-0.14, 0, 0.14]) tube(trim, f, [[-0.23, 0.66, z], [0.23, 0.66, z]], 0.01, RUST); for (const z of [-0.09, 0.09]) wheel(shell, trim, f, -0.27, 0.08, 0.08, 0.03, 8, 0, DARK, RUST, z);
  const put = over(2.75, 0.2); bowl((p) => { const q = put([p[0], p[1] - 0.66, p[2]]); return [q[0] + lid[0], q[1] + lid[1] + 0.02, q[2] + lid[2]]; }, 0.66, 1);
}
const WASH: V[] = [[0.74, 0.72, 0.64], [0.46, 0.55, 0.66], [0.64, 0.38, 0.33], [0.74, 0.7, 0.6], [0.66, 0.56, 0.36], [0.36, 0.42, 0.55]], POST = look('plain', 0.2, 0.19, 0.175, 0.85);
/** Something that has hung here for eighteen years: torn off below, and thin. `wide` at the pegs, `high` down to its longest rag. Its shape: a sheet or towel, a shirt, trousers. */
function wash(k: Kit, [x, y, z]: V, wide: number, high: number, shape: 'sheet' | 'shirt' | 'legs', l: Look, one: boolean, rnd: () => number) {
  const n = Math.max(4, Math.round(wide / 0.13)), wind = (rnd() - 0.4) * 0.2, turn = rnd() * 6, foot = Array.from({ length: n + 1 }, () => high * (0.62 + 0.38 * rnd())), rows = 4;
  const at = (i: number, j: number): V => { const u = i / n, t = j / rows, drop = foot[i] * t, pinch = one ? 1 - t * 0.55 : 1 - 0.1 * Math.sin(t * Math.PI), sag = one ? u * wide * 0.8 : Math.sin(u * Math.PI) * 0.045; return [x + (one ? u * wide * 0.55 : (u - 0.5) * wide * pinch + wide / 2), y - sag * (1 - t * 0.5) - drop, z + Math.sin(u * 9 + turn + t * 1.4) * 0.035 * t + wind * t * t]; };
  for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) {
    const u = (i + 0.5) / n, t = (j + 0.5) / rows; if (shape === 'legs' && t > 0.35 && Math.abs(u - 0.5) < 0.5 / n + 0.02) continue; if (shape === 'shirt' && t > 0.42 && (u < 0.2 || u > 0.8)) continue; if (j === rows - 1 && rnd() < 0.24) continue; if (j > 0 && rnd() < 0.035) continue;
    const p = [at(i, j + 1), at(i + 1, j + 1), at(i + 1, j), at(i, j)], s = dim(l, 0.82 + 0.3 * rnd() - 0.12 * t); k.face(p, s).face([p[1], p[0], p[3], p[2]], dim(s, 0.86));
  }
}
function washing(shell: Kit, trim: Kit, d: InYard, rnd: () => number, low: (x: number, z: number) => number) {
  const half = d.long / 2 - 0.1, H = 1.92, tilt = [-0.05 - rnd() * 0.1, 0.03 + rnd() * 0.12], end = (s: number, z: number): V => [s * half + tilt[s < 0 ? 0 : 1] * H, H + low(s * half, 0), z], sag = 0.13 + rnd() * 0.09;
  for (const s of [-1, 1]) { const g = low(s * half, 0), top = end(s, 0); shell.beam([s * half, g - 0.3, 0], [top[0], top[1] + 0.03, 0], 0.075, 0.075, POST, [0, 0, 1]).beam([top[0], top[1], -0.48], [top[0], top[1], 0.48], 0.06, 0.06, POST); }
  const line = (z: number, u: number): V => { const a = end(-1, z), b = end(1, z); return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - 4 * sag * u * (1 - u), z]; }, lines = [-0.42, 0, 0.42], torn = Math.floor(rnd() * 5);
  lines.forEach((z, i) => { if (i === torn) return; for (let k = 0; k < 6; k++) trim.beam(line(z, k / 6), line(z, (k + 1) / 6), 0.008, 0.008, DARK, [0, 1, 0], false); });
  let hung = 0; for (const [i, z] of lines.entries()) { if (i === torn) continue; let u = 0.06 + rnd() * 0.14; while (u < 0.84 && hung < 6) { const pick = rnd(), shape = pick < 0.36 ? 'sheet' : pick < 0.74 ? 'shirt' : 'legs', wide = shape === 'sheet' ? 0.8 + rnd() * 0.75 : shape === 'shirt' ? 0.6 : 0.42, share = wide / d.long; if (u + share > 0.95) break; const p = line(z, u), color = WASH[Math.floor(rnd() * WASH.length)]; wash(shell, p, wide, shape === 'sheet' ? 1.05 + rnd() * 0.3 : shape === 'shirt' ? 0.72 : 0.95, shape, look('plain', ...color, 0.98), rnd() < 0.2, rnd); hung++; u += share + 0.05 + rnd() * 0.22; } }
  heap(shell, (rnd() - 0.5) * half, low(0, 0.5), 0.55, 0.3, 0.07, look('plain', ...WASH[Math.floor(rnd() * WASH.length)], 0.98), rnd);
}
function yard(shell: Kit, trim: Kit, d: InYard, rnd: () => number, low: (x: number, z: number) => number) {
  const paint = PAINTS[Math.floor(rnd() * PAINTS.length)];
  if (d.kind === 'line') return washing(shell, trim, d, rnd, low);
  if (d.kind === 'bike') return bike(shell, trim, d.lies ? over(1.285, 0.03, 0) : over(-0.2, 0, 0), paint, rnd); // against the wall behind it, or on its side: on its bars and pedals, not flat
  if (d.kind === 'chair') return chair(shell, trim, rnd() < 0.6 ? over(1.5, 0.27, 0) : over(0, 0.29, 1.63), [PAINTS[1], PAINTS[2], PAINTS[3], PAINTS[4]][Math.floor(rnd() * 4)], rnd);
  if (d.kind === 'barrow') return barrow(shell, trim, d.lies ? over(1.25, 0.14, 0) : over(0), [PAINTS[2], PAINTS[0], TIN, RUST][Math.floor(rnd() * 4)]);
  if (d.kind === 'grill') return kettle(shell, trim, over(1.6, 0.3), [0.5, 0, 0.45 + rnd() * 0.3], DARK);
  // a hose: from the tap on the wall down, and in loops through the grass
  const l = [look('plain', 0.05, 0.2, 0.08, 0.7), look('plain', 0.3, 0.26, 0.05, 0.7), look('plain', 0.03, 0.03, 0.035, 0.7)][Math.floor(rnd() * 3)], a = rnd() * 6, way: V[] = [[-1.4, 0.55, -d.wide / 2 - 0.02], [-1.4, 0.35, -d.wide / 2 + 0.06], [-1.36, 0.03, -d.wide / 2 + 0.14]]; trim.box(-1.4, 0.52, -d.wide / 2 - 0.03, 0.05, 0.09, 0.12, RUST);
  for (let i = 1; i <= 34; i++) { const t = i / 34, turns = t * 9 + a, r = 0.42 + 0.12 * Math.sin(t * 7 + a), x = -1.36 + t * 2.6 + Math.cos(turns) * r - Math.cos(a) * 0.4 * (1 - t), z = -0.95 + Math.min(1, t * 4) * 1.1 + Math.sin(turns) * r * 0.8; way.push([x, low(x, z) + 0.03 + 0.012 * (i % 3), z]); }
  for (let i = 1; i < way.length; i++) shell.beam(way[i - 1], way[i], 0.03, 0.03, l, [0, 1, 0], false); trim.beam(way[way.length - 1], [way[way.length - 1][0] + 0.09, way[way.length - 1][1], way[way.length - 1][2]], 0.04, 0.04, look('plain', 0.3, 0.2, 0.06, 0.5));
}
/** Draws one, lying on the ground as it slopes there. */
export function putLeft({ shell, trim }: Pair, d: Left, groundAt: (x: number, z: number) => number): void {
  const c = Math.cos(d.yaw), s = Math.sin(d.yaw), e = 0.3, rx = (groundAt(d.x + e * c, d.z - e * s) - groundAt(d.x - e * c, d.z + e * s)) / (2 * e), rz = (groundAt(d.x + e * s, d.z + e * c) - groundAt(d.x - e * s, d.z - e * c)) / (2 * e), rnd = mulberry32(d.seed);
  for (const k of [shell, trim]) k.at(d.x, groundAt(d.x, d.z) + 0.012, d.z, d.yaw, rx, rz);
  if ('plot' in d) return yard(shell, trim, d, rnd, (x, z) => groundAt(d.x + x * c + z * s, d.z - x * s + z * c) - groundAt(d.x, d.z) - 0.012 - x * rx - z * rz);
  if (d.kind === 'case') suitcase(shell, trim, d, rnd); else if (d.kind === 'bag') bag(shell, trim, d, rnd); else { const l = CLOTH[Math.floor(rnd() * CLOTH.length)]; if (rnd() < 0.7) garment(shell, d.long, l, rnd); else heap(shell, 0, 0, 0, d.long / 2, 0.05 + rnd() * 0.04, l, rnd); }
}
