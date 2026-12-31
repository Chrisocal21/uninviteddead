/** Draws what was set up on the school's field in 2019, eighteen years later (`zone.ts` says where), in the town's own meshes and worn material. The bus and the helicopter have files of their own. */
import { mulberry32 } from '../land/util/rng';
import { bus } from './busView';
import { shaded, type Crew, type V } from './facade';
import { look } from './fronts';
import { helicopter } from './heliView';
import type { Kit, Look } from './kit';
import { FENCE_HIGH, TENT, bedsOf, spotOf, type Part } from './zone';

type Land = (x: number, z: number) => number;
const STEEL = look('plain', 0.3, 0.3, 0.28, 0.6), RUST = look('plain', 0.17, 0.08, 0.04, 0.95), DARK = look('plain', 0.03, 0.03, 0.032, 0.8), WOOD = look('wood', 0.8, 0.74, 0.64), PLY = look('plywood', 0.62, 0.56, 0.46), PAPER = look('plain', 0.6, 0.57, 0.48, 0.95), INK = look('plain', 0.2, 0.19, 0.18, 0.95), RAW = look('concrete', 0.8, 0.8, 0.76), CASE = look('plain', 0.34, 0.29, 0.12, 0.7), MAT = look('steel', 0.62, 0.5, 0.4), FADED = look('paint', 0.72, 0.7, 0.6);
/** The cloth of a tent: olive, a bleached gray, and sand. */
const CLOTHS = [look('cloth', 0.3, 0.33, 0.2), look('cloth', 0.62, 0.61, 0.52), look('cloth', 0.2, 0.25, 0.16), look('cloth', 0.52, 0.45, 0.31)].map((l): Look => ({ ...l, span: 1.1 }));
const BLANKETS = [look('cloth', 0.32, 0.33, 0.35), look('cloth', 0.3, 0.12, 0.1), look('cloth', 0.13, 0.19, 0.3), look('cloth', 0.34, 0.31, 0.22)];

/** Cloth over a net of points (rows of the same length), soft from corner to corner. `both`: one sees it from inside too. The outside is where the first row lies left of the second, seen along the rows. */
export function sheet(k: Kit, p: V[][], l: Look, both = true, torn?: (i: number, j: number) => boolean, dark = 0.55) {
  const n = p.length, m = p[0].length, inside = shaded(l, dark), way = p.map((row, i) => row.map((_, j): V => {
    const a = p[Math.min(n - 1, i + 1)][j], b = p[Math.max(0, i - 1)][j], c = p[i][Math.min(m - 1, j + 1)], d = p[i][Math.max(0, j - 1)], u = [a[0] - b[0], a[1] - b[1], a[2] - b[2]], v = [c[0] - d[0], c[1] - d[1], c[2] - d[2]], q: V = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], len = Math.hypot(...q) || 1; return [q[0] / len, q[1] / len, q[2] / len]; }));
  for (let i = 0; i + 1 < n; i++) for (let j = 0; j + 1 < m; j++) {
    if (torn?.(i, j)) continue; const at = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]] as const, q = at.map(([a, b]) => p[a][b]), w = at.map(([a, b]) => way[a][b]);
    for (const f of [[0, 1, 2], [0, 2, 3]]) { k.face(f.map((c) => q[c]), l, p[0][0], f.map((c) => w[c])); if (both) k.face([f[2], f[1], f[0]].map((c) => q[c]), inside, p[0][0], [f[2], f[1], f[0]].map((c) => w[c].map((v) => -v) as V)); }
  }
}
/** Something round standing on end, `r` wide and `h` high; `flat`: how much of its height is left when it lies on a dead tire. */
export function round(k: Kit, x: number, y: number, z: number, r: number, h: number, l: Look, n = 10) {
  const ring = (up: number): V[] => Array.from({ length: n }, (_, i) => [x + Math.cos((-i / n) * 2 * Math.PI) * r, y + up, z + Math.sin((-i / n) * 2 * Math.PI) * r]), a = ring(0), b = ring(h);
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; k.face([a[i], a[j], b[j], b[i]], l); } k.face(b, l);
}
/** A wheel on a flat tire: its axle runs along z, its foot is pressed wide on the ground at `y`. */
export function flatTire(k: Kit, x: number, y: number, z: number, r: number, w: number, side: 1 | -1) {
  const n = 12, up = r * 0.78, pt = (i: number, q: number, out: number): V => { const a = (i / n) * 2 * Math.PI, h = Math.sin(a) * r * q, low = Math.max(h, -up); return [x + Math.cos(a) * r * q * (h < -up ? 1.12 : 1), y + up + low, z + out * (h < -r * 0.45 ? 1.25 : 1)]; }, tire = look('plain', 0.045, 0.045, 0.043, 0.95), rim = shaded(STEEL, 0.75);
  for (let i = 0; i < n; i++) { const o = (side * w) / 2, a = pt(i, 1, -o), b = pt(i + 1, 1, -o), c = pt(i + 1, 1, o), d = pt(i, 1, o), e = pt(i, 0.58, o), f = pt(i + 1, 0.58, o); k.face(side > 0 ? [b, a, d, c] : [a, b, c, d], tire).face(side > 0 ? [d, e, f, c].reverse() : [d, e, f, c], tire); }
  const hub = Array.from({ length: n }, (_, i) => pt(i, 0.58, (side * w) / 2 - side * 0.03)); k.face(side > 0 ? hub : hub.reverse(), rim);
}

/** The cloth roof of a tent, one side: `s` which one. Between its poles it hangs through. */
const slope = (s: number, h: number, w: number, sag: number): V[][] => { const row = (j: number): V[] => Array.from({ length: 7 }, (_, i) => { const t = i / 6, q = j / 3, low = Math.sin(t * Math.PI) * 0.1 + Math.abs(Math.sin(t * Math.PI * 2)) * Math.sin(q * Math.PI) * sag; return [s * h * q * 1.05, TENT.ridge - (TENT.ridge - TENT.wall) * q * 1.05 - low, (t - 0.5) * 2 * (w + 0.08)]; }), all = [0, 1, 2, 3].map(row); return s > 0 ? all.reverse() : all; };
function tent({ shell, trim }: Crew, p: Part, rnd: () => number) {
  const h = p.long / 2, w = p.wide / 2, l = shaded(CLOTHS[(p.state * 3 + (p.state >> 2)) % CLOTHS.length], 0.88 + rnd() * 0.24), bare = p.kind === 'ribs', gone = Array.from({ length: 40 }, () => rnd());
  for (const s of [-1, 1]) {
    sheet(shell, slope(s, h, w, 0.12 + rnd() * 0.12), l, true, bare ? (i, j) => gone[(i * 6 + j + (s > 0 ? 18 : 0)) % 40] < 0.5 : undefined);
    const wall = [TENT.wall, TENT.wall / 2, 0].map((y, k): V[] => Array.from({ length: 9 }, (_, i) => [s * (h + (k ? Math.sin(i * 2.1 + p.state) * 0.05 * k : 0)), y - (k === 2 ? 0.1 : 0), ((i / 8) * 2 - 1) * w])); if (!bare || s < 0) sheet(shell, s > 0 ? wall.reverse() : wall, shaded(l, 0.92), true, bare ? (_, j) => gone[(j * 5) % 40] < 0.45 : undefined);
    for (const v of [-w, 0, w]) trim.beam([s * h * 1.04, TENT.wall - 0.05, v], [s * (h + 1), 0.02, v * 1.05], 0.014, 0.014, DARK).beam([s * (h + 1), -0.1, v * 1.05], [s * (h + 1.04), 0.16, v * 1.05], 0.03, 0.03, WOOD);
    // the front stands open: each half of it is tied back, or hangs
    const tied = rnd() < 0.6, edge = tied ? 0.5 : 0.2, roof = (u: number) => TENT.ridge - (TENT.ridge - TENT.wall) * u - 0.02; if (!bare) { const f = [1, 0.75, edge].map((u): V[] => [0, 0.5, 1].map((q) => [s * h * (u + (tied && u === edge ? q * 0.28 : 0)), roof(u) * (1 - q), w + (u < 1 ? Math.sin(q * 3 + u * 5) * 0.06 : 0)])); sheet(shell, s > 0 ? f : f.reverse(), shaded(l, 0.95)); const b = [1, 0.5, 0].map((u): V[] => [0, 1].map((q) => [s * h * u, roof(u) * (1 - q), -w])); sheet(shell, s > 0 ? b.reverse() : b, shaded(l, 0.9)); }
  }
  for (const v of [-w, w]) shell.post(0, -0.2, v, 0.07, TENT.ridge + 0.32, WOOD); shell.beam([0, TENT.ridge - 0.05, -w], [0, TENT.ridge - 0.05, w], 0.06, 0.06, WOOD); if (bare) for (const s of [-1, 1]) for (const v of [-w, 0, w]) shell.post(s * h, -0.2, v, 0.05, TENT.wall + 0.2, WOOD).beam([s * h, TENT.wall, v], [0, TENT.ridge - 0.04, v], 0.045, 0.045, WOOD);
  trim.box(0, -0.35, 0, p.long - 0.1, 0.42, p.wide - 0.1, PLY);
  for (const b of bedsOf(p)) { // camp beds: cloth between two rails on crossed legs, what lay on it, and some on their side
    const c = BLANKETS[Math.floor(rnd() * BLANKETS.length)], y = b.over ? 0.08 : 0.4, turn = (u: number, up: number, v: number): V => (b.over ? [b.u * 0.8 - Math.sign(b.u) * up, 0.42 + u, b.v + v] : [b.u + u, up, b.v + v]), rail = shaded(STEEL, 0.9);
    for (const s of [-1, 1]) { trim.beam(turn(s * 0.34, 0.42, -0.95), turn(s * 0.34, 0.42, 0.95), 0.04, 0.04, rail); for (const v of [-0.8, 0, 0.8]) trim.beam(turn(s * 0.34, 0.42, v), turn(-s * 0.3, 0.07, v), 0.03, 0.03, rail); }
    const bed = [-0.34, 0.34].map((u) => [-0.95, 0, 0.95].map((v) => turn(u, 0.41 - (v ? 0 : 0.04), v))); sheet(trim, b.over === b.u > 0 ? bed.reverse() : bed, look('cloth', 0.3, 0.32, 0.22)); if (!b.over) { const heap = [-0.36, -0.1, 0.16, 0.38].map((u, i): V[] => [-0.3, 0.05, 0.4, 0.75, 1].map((v, j) => [b.u + u, y + (i % 3 && j % 4 ? 0.09 + rnd() * 0.08 : i === 3 ? -0.12 : 0.03), b.v + v * 0.92])); sheet(trim, heap.reverse(), c, false); }
  }
}
/** A tent that fell in: the cloth lies over one pole that still stands, and over whatever was in there. */
function sunk({ shell, trim }: Crew, p: Part, rnd: () => number) {
  const h = p.long / 2 + 0.5, w = p.wide / 2 + 0.5, l = shaded(CLOTHS[(p.state * 3 + (p.state >> 2)) % CLOTHS.length], 0.85 + rnd() * 0.2), a = rnd() * 6, pole = p.wide * 0.275, N = 12, M = 14, rows: V[][] = [];
  for (let i = 0; i <= N; i++) rows.push(Array.from({ length: M + 1 }, (_, j) => {
    const x = ((i / N) * 2 - 1) * h, z = ((j / M) * 2 - 1) * w, d = Math.hypot(x * 1.15, z - pole), edge = Math.min(1, 3.2 * Math.min(1 - Math.abs((i / N) * 2 - 1), 1 - Math.abs((j / M) * 2 - 1)));
    const up = Math.max(1.95 - 1.5 * d ** 0.72, 0) + 0.42 * Math.exp(-((Math.abs(x) - 1.7) ** 2) / 0.12) * (0.6 + 0.4 * Math.sin(z * 1.7 + a)) + 0.38 * Math.exp(-(x * x) / 0.1) * Math.max(0, 0.7 - z / 8) + 0.09 * (1 + Math.sin(x * 4.1 + a) * Math.sin(z * 3.3 - a)); return [x + Math.sin(j * 1.9 + a) * 0.12, up * edge - 0.06 + 0.05 * edge, z + Math.sin(i * 2.3 + a) * 0.12]; }));
  sheet(shell, rows.reverse(), l, false); shell.beam([0, 1.75, pole], [0.06, 2.35, pole + 0.05], 0.07, 0.07, WOOD); trim.beam([-0.4, 0.2, -w - 0.7], [0.1, 0.5, -w * 0.4], 0.07, 0.07, WOOD);
}
function canopy({ shell, trim }: Crew, p: Part, rnd: () => number) {
  const h = p.long / 2, w = p.wide / 2, l = look('cloth', 0.6, 0.6, 0.52); for (const s of [-1, 1]) for (const t of [-1, 1]) shell.post(s * (h - 0.05), -0.2, t * (w - 0.05), 0.05, 2.5, STEEL); for (const t of [-1, 1]) shell.beam([-h, 2.28, t * w], [h, 2.28, t * w], 0.04, 0.04, STEEL); for (const u of [-h, 0, h]) shell.beam([u, 2.28, -w], [u, 2.85, 0], 0.04, 0.04, STEEL).beam([u, 2.85, 0], [u, 2.28, w], 0.04, 0.04, STEEL);
  // the cloth has let go at one corner and hangs down there
  const rows = Array.from({ length: 7 }, (_, j): V[] => Array.from({ length: 9 }, (_, i) => { const u = (i / 8) * 2 - 1, v = (j / 6) * 2 - 1, loose = Math.max(0, u - 0.35) * Math.max(0, v - 0.1) * 2.6, belly = Math.abs(Math.sin(((u + 1) / 2) * Math.PI * 2)) * Math.sin(Math.min(1, Math.abs(v)) * Math.PI) * 0.16; return [u * (h + 0.1) - loose * 0.25, 2.9 - 0.57 * Math.abs(v) - belly - loose, v * (w + 0.1) - loose * 0.35]; })); sheet(shell, rows, { ...l, span: 1.1 }, true, (i, j) => (i === 1 && j === 2) || (i === 1 && j === 3) || rnd() < 0.03);
  trim.box(0.4, 0, 1, 0.5, 0.35, 0.4, look('plain', 0.32, 0.24, 0.15, 0.95));
}
/** A list pinned up or lying about: a sheet with lines on it. Its lower left corner and which way right and up run. */
function list(k: Kit, at: V, r: V, u: V, rnd: () => number, w = 0.22, h = 0.3) {
  const n: V = [r[1] * u[2] - r[2] * u[1], r[2] * u[0] - r[0] * u[2], r[0] * u[1] - r[1] * u[0]], q = (a: number, b: number, o = 0): V => [0, 1, 2].map((i) => at[i] + r[i] * a + u[i] * b + n[i] * o) as V, l = shaded(PAPER, 0.8 + rnd() * 0.35), cut = rnd() < 0.3 ? 0.4 + rnd() * 0.4 : 1; k.face([q(0, 0), q(w, 0), q(w, h * cut), q(0, h)], l);
  for (let y = h - 0.05; y > 0.03; y -= 0.032) { if (rnd() < 0.18 || y > h * cut - 0.03) continue; const e = w * (0.4 + rnd() * 0.48); k.face([q(0.025, y, 0.004), q(e, y, 0.004), q(e, y + 0.011, 0.004), q(0.025, y + 0.011, 0.004)], INK); }
}
function table({ trim }: Crew, p: Part, rnd: () => number) {
  const h = p.long / 2, w = p.wide / 2, top = look('plain', 0.42, 0.4, 0.34, 0.8); if (p.state === 2) { trim.beam([-h, 0.38, 0], [h, 0.38, 0], 0.04, p.wide, top, [0, 1, 0]); for (const s of [-1, 1]) for (const y of [0.1, 0.66]) trim.beam([s * (h - 0.25), y, 0], [s * (h - 0.2), y + 0.04, -0.68], 0.03, 0.03, STEEL); for (let i = 0; i < 7; i++) { const a = rnd() * 6; list(trim, [-1 + rnd() * 2, 0.03 + i * 0.002, 0.2 + rnd() * 1.1], [Math.cos(a), 0, Math.sin(a)], [Math.sin(a), 0, -Math.cos(a)], rnd); } return; }
  trim.box(0, 0.7, 0, p.long, 0.04, p.wide, top); for (const s of [-1, 1]) for (const t of [-1, 1]) trim.beam([s * (h - 0.2), 0.7, t * (w - 0.06)], [s * (h - 0.12), -0.05, t * (w - 0.04)], 0.03, 0.03, STEEL);
  for (let i = 0; i < 6; i++) { const a = (rnd() - 0.5) * 0.9; list(trim, [-h + 0.12 + i * 0.27, 0.744 + i * 0.001, w - 0.12 - rnd() * 0.15], [Math.cos(a), 0, Math.sin(a)], [Math.sin(a), 0, -Math.cos(a)], rnd); } trim.box(h - 0.35, 0.74, -0.15, 0.3, 0.09, 0.24, look('plain', 0.12, 0.17, 0.13, 0.7)).box(-0.2, 0.74, -0.24, 0.09, 0.1, 0.09, STEEL);
}
function board({ shell, trim }: Crew, p: Part, rnd: () => number) {
  const h = p.long / 2; for (const s of [-1, 1]) shell.post(s * (h - 0.12), -0.4, -0.05, 0.09, 2.4, WOOD).beam([s * (h - 0.12), 1.4, -0.08], [s * (h - 0.12), -0.1, -0.85], 0.07, 0.07, WOOD); shell.box(0, 0.75, 0.02, p.long, 1.15, 0.05, shaded(PLY, 1.1));
  for (let i = 0; i < 10; i++) { if (rnd() < 0.22) continue; const u = -h + 0.12 + (i % 5) * 0.47 + rnd() * 0.06, y = (i < 5 ? 1.36 : 0.84) + rnd() * 0.08, a = (rnd() - 0.5) * 0.16; list(trim, [u, y, 0.052], [Math.cos(a), Math.sin(a), 0], [-Math.sin(a), Math.cos(a), 0], rnd, 0.32, 0.45); } trim.slab(-h, h, 1.86, 1.96, 0.02, 0.12, WOOD);
}
/** One piece of the fence: a frame of pipe with wire in it, on two feet of concrete. */
function panel({ shell, trim }: Crew, p: Part, rnd: () => number) {
  const h = p.long / 2, lean = p.state === 2 ? (rnd() < 0.5 ? -1 : 1) * (Math.PI / 2 - 0.035) : p.state ? (rnd() < 0.5 ? -1 : 1) * (0.25 + rnd() * 0.3) : (rnd() - 0.5) * 0.06, q = (u: number, y: number, o = 0): V => [u, 0.05 + y * Math.cos(lean) - o * Math.sin(lean), y * Math.sin(lean) + o * Math.cos(lean)], T = FENCE_HIGH, wire = shaded(STEEL, 0.85), pipe = shaded(rnd() < 0.3 ? RUST : STEEL, 0.9);
  for (const s of [-1, 1]) shell.beam(q(s * (h - 0.03), -0.05), q(s * (h - 0.03), T), 0.045, 0.045, pipe, [0, 0, 1]); for (const y of [0.12, T - 0.03]) shell.beam(q(-h + 0.03, y), q(h - 0.03, y), 0.04, 0.04, pipe); if (p.state < 2) for (const s of [-1, 1]) shell.box(s * h * 0.98, -0.12, 0, 0.24, 0.24, 0.62, RAW);
  const strip = (a: [number, number], b: [number, number]) => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = (-(b[1] - a[1]) / d) * 0.006, ny = ((b[0] - a[0]) / d) * 0.006, f: V[] = [q(a[0] - nx, a[1] - ny), q(b[0] - nx, b[1] - ny), q(b[0] + nx, b[1] + ny), q(a[0] + nx, a[1] + ny)]; trim.face(f, wire).face([...f].reverse(), wire); };
  const y0 = 0.14, H = T - 0.17 - 0.0, W = p.long - 0.06; for (let c = -H + 0.18; c < W; c += 0.21) for (const s of [1, -1]) { const a = Math.max(0, c), b = Math.min(W, c + H); if (b - a < 0.05) continue; strip([s * (a - W / 2), y0 + a - c], [s * (b - W / 2), y0 + b - c]); }
  // cloth was tied to some of it, against looking in: what the wind left of it
  if (rnd() < 0.42) { const n = 6, low = Array.from({ length: n + 1 }, () => 0.25 + rnd() ** 2 * 1.1), rows = [T - 0.06, T * 0.6, 0].map((y, i): V[] => low.map((e, j) => { const u = -h + 0.06 + (j / n) * (p.long - 0.12), at = i === 2 ? e : i === 1 ? Math.max(e + 0.1, y) : y; return q(u, at, 0.03 + (i ? Math.sin(j * 2.3 + i) * 0.05 : 0)); })); sheet(shell, rows, { ...look('cloth', 0.13, 0.22, 0.17), span: 1.1 }, true, (_, j) => j === 2 && rnd() < 0.4, 0.8); }
}
function mast({ shell, trim }: Crew, p: Part) {
  const down = p.state === 1; if (!down) { shell.box(0, 0.32, 0, 1.7, 0.72, 1.05, CASE).box(0, 1.04, 0, 1.74, 0.05, 1.1, shaded(CASE, 0.7)); trim.slab(-0.6, 0.6, 0.45, 0.9, 0.525, 0.545, DARK); for (const s of [-1, 1] as const) flatTire(shell, 0.1, 0, s * 0.62, 0.3, 0.17, s); shell.beam([-0.85, 0.36, 0], [-1.7, 0.18, 0], 0.08, 0.08, STEEL); for (const s of [-1, 1]) shell.beam([0, 0.3, s * 0.5], [0.05, 0.05, s * 1.25], 0.06, 0.06, STEEL); }
  else { shell.box(0, 0, 0.1, 1.7, 1.05, 0.72, CASE); trim.slab(-0.6, 0.6, 0.2, 0.8, 0.46, 0.475, DARK); for (const s of [0.18, 1]) round(trim, 0.2, s - 0.12, 0.72, 0.3, 0.17, look('plain', 0.045, 0.045, 0.043, 0.95)); }
  // it slides out of itself in three steps, and carries four lamps
  const q = (y: number, u: number, o: number): V => (down ? [u, 0.5 + (o > 0 ? o : o * 0.3) * 0.6 - Math.max(0, y - 1) * 0.045, -0.3 - y] : [u, y, o]); for (const [a, b, t] of [[0.9, 3.4, 0.17], [3.3, 6, 0.13], [5.9, 8.35, 0.09]]) shell.beam(q(a, 0, 0), q(b, 0, 0), t, t, STEEL, [1, 0, 0]);
  shell.beam(q(8.3, -1.05, 0), q(8.3, 1.05, 0), 0.08, 0.08, STEEL, down ? [0, 0, 1] : [0, 1, 0]); for (const [i, u] of [-0.85, -0.3, 0.3, 0.85].entries()) { if (i === 1) { trim.beam(q(8.25, u, 0), q(7.7, u + 0.08, 0.05), 0.015, 0.015, DARK); continue; } shell.beam(q(8.38, u - 0.21, 0.1), q(8.38, u + 0.21, 0.1), 0.2, 0.34, shaded(STEEL, 0.55), down ? [0, 0, 1] : [0, 1, 0]).beam(q(8.38, u - 0.17, 0.215), q(8.38, u + 0.17, 0.215), 0.02, 0.27, look('plain', 0.52, 0.54, 0.48, 0.25), down ? [0, 0, 1] : [0, 1, 0]); }
}
function crates({ shell, trim }: Crew, p: Part, rnd: () => number) {
  const one = (x: number, y: number, z: number, w: number, h: number, d: number, open: boolean) => { const l = shaded(look('planks', 0.62, 0.56, 0.42), 0.8 + rnd() * 0.35), b = shaded(WOOD, 0.8); shell.box(x, y, z, w, h, d, l); for (const s of [-1, 1]) for (const v of [y + 0.05, y + h - 0.05]) trim.box(x, v - 0.045, z + (s * d) / 2, w, 0.09, 0.05, b); for (const s of [-1, 1]) for (const t of [-1, 1]) trim.box(x + s * (w / 2 - 0.05), y, z + (t * d) / 2, 0.09, h, 0.06, b); if (open) trim.box(x, y + h - 0.02, z, w - 0.12, 0.03, d - 0.12, DARK).beam([x + w / 2 + 0.05, y, z - d / 2 + 0.1], [x + w / 2 + 0.32, y + h + 0.1, z + 0.1], 0.03, d * 0.8, l, [0, 0, 1]); };
  one(-0.48, -0.05, 0, 1.1, 0.72, 0.95, false); one(0.62, -0.05, 0.12, 0.85, 0.62, 0.8, p.state === 1); if (p.state !== 1) one(-0.42, 0.67, 0.04, 0.8, 0.5, 0.7, p.state === 2); shell.box(-0.4, 0.62 + (p.state === 1 ? 0.05 : 0.55), 0, 0.01, 0.01, 0.01, WOOD);
}
function drums({ shell }: Crew, p: Part) { const C = [look('plain', 0.09, 0.14, 0.09, 0.7), look('plain', 0.24, 0.1, 0.05, 0.85), look('plain', 0.06, 0.1, 0.17, 0.7)]; round(shell, -0.62, -0.05, -0.28, 0.29, 0.9, C[p.state]); round(shell, -0.58, -0.05, 0.36, 0.29, 0.9, C[1]); round(shell, 0.04, -0.05, 0.02, 0.29, 0.9, C[2 - p.state]); shell.beam([0.66, 0.27, -0.42], [0.74, 0.27, 0.46], 0.52, 0.52, C[p.state]).beam([0.66, 0.27, -0.4], [0.74, 0.27, 0.44], 0.38, 0.6, C[p.state]).beam([0.66, 0.27, -0.4], [0.74, 0.27, 0.44], 0.6, 0.38, C[p.state]); }
/** Steel mats laid over the grass, and what is left of the white circle on them. */
function pad({ shell, trim }: Crew, p: Part, rnd: () => number) {
  const n = 5, w = p.long / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const corner = (i === 0 || i === n - 1) && (j === 0 || j === n - 1); if (corner && rnd() < 0.6) continue; shell.box(-p.long / 2 + (i + 0.5) * w, -0.4, -p.wide / 2 + (j + 0.5) * w, w - 0.03, 0.44 + rnd() * 0.012, w - 0.03, shaded(MAT, 0.78 + rnd() * 0.44)); }
  const flat = (x: number, z: number, a: number, long: number, wide: number) => { const c = Math.cos(a), s = Math.sin(a), q = (u: number, v: number): V => [x + u * c + v * s, 0.06, z - u * s + v * c]; if (rnd() < 0.2) return; trim.face([q(-long / 2, wide / 2), q(long / 2, wide / 2), q(long / 2, -wide / 2), q(-long / 2, -wide / 2)], shaded(FADED, 0.62 + rnd() * 0.5)); };
  const r = 6.1, m = 84; for (let i = 0; i < m; i++) { const a = (i / m) * Math.PI * 2; flat(Math.cos(a) * r, Math.sin(a) * r, -a + Math.PI / 2, (r * 2 * Math.PI) / m + 0.01, 0.55); } for (const s of [-1, 1]) for (let i = 0; i < 9; i++) flat(s * 1.35, -2.2 + i * 0.55, Math.PI / 2, 0.56, 0.6); for (let i = 0; i < 4; i++) flat(-0.8 + i * 0.54, 0, 0, 0.55, 0.6);
}

/** Everything that stands there. */
export function raiseZone(parts: readonly Part[], pairAt: (x: number, z: number) => Crew, groundAt: Land) {
  for (const p of parts) {
    const c = pairAt(p.x, p.z), rnd = mulberry32(Math.round(Math.abs(p.x * 31 + p.z * 17))), h = p.long / 2, w = p.wide / 2, [a, b, f, g] = [spotOf(p, -h, 0), spotOf(p, h, 0), spotOf(p, 0, -w), spotOf(p, 0, w)].map((s) => groundAt(s.x, s.z)), level = p.kind === 'panel' || p.kind === 'pad' || p.kind === 'heli' || p.kind === 'bus' || p.kind === 'sunk', y = p.kind === 'panel' ? (a + b) / 2 : p.kind === 'pad' ? (a + b + f + g) / 4 : groundAt(p.x, p.z);
    for (const k of [c.shell, c.trim]) { k.at(p.x, y + (p.kind === 'heli' ? 0.05 : 0), p.z, p.yaw, level ? (b - a) / p.long : 0, level && w > 0.5 ? (g - f) / p.wide : 0); k.top = null; }
    if (p.kind === 'tent' || p.kind === 'ribs') tent(c, p, rnd); else if (p.kind === 'sunk') sunk(c, p, rnd); else if (p.kind === 'canopy') canopy(c, p, rnd); else if (p.kind === 'table') table(c, p, rnd); else if (p.kind === 'board') board(c, p, rnd); else if (p.kind === 'panel') panel(c, p, rnd); else if (p.kind === 'mast') mast(c, p); else if (p.kind === 'crates') crates(c, p, rnd); else if (p.kind === 'drums') drums(c, p); else if (p.kind === 'pad') pad(c, p, rnd); else if (p.kind === 'bus') bus(c, rnd); else helicopter(c, rnd);
  }
}
