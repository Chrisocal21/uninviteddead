/** Draws the ball field on Main Street and the playground behind it (`ballfield.ts` says where and how big): backstop, dugouts, stand, shed, bases, and swings, slide and roundabout. */
import { happened, luck, since, town } from './age';
import { BACKSTOP, BASE_LINE, DUGOUT, GEAR, HOME, MOUND, SLIDE, SPINNER, STAND, SWINGS, type FieldKind } from './ballfield';
import { quad, shaded, type V } from './facade';
import type { Put } from './fixturesView';
import { look } from './fronts';
import type { Kit, Look } from './kit';
import type { Fixture } from './own';
import { BASE, seen, writing } from './ownParts';
import { dice } from './shards';

const lot = (f: Fixture, about: string) => luck(f.x, f.z, about);
/** Paint that has had `age` years of sun: it goes pale and gray. */
const paint = (age: number, r: number, g: number, b: number): Look => { const k = 0.55 * age, m = (r + g + b) / 3 * 0.7 + 0.1; return look('paint', r + (m - r) * k, g + (m - g) * k, b + (m - b) * k); };
const wood = (age: number, k = 1): Look => look('planks', (1.5 - 0.35 * age) * k, (1.45 - 0.15 * age) * k, (1.35 + 0.15 * age) * k);
const pipe = (age: number, l: Look, on: boolean): Look => (age > 0 && on ? look('steel', 0.42, 0.24, 0.15) : l), STEEL = look('steel', 0.6, 0.62, 0.64);

/** Chain link between two posts, as thin bands both ways. `top`: its height at each end. `holes`: where it is torn, as circles on it. */
export function wire(k: Kit, a: V, b: V, y0: number, top: [number, number], l: Look, step = 0.3, holes: readonly { u: number; v: number; r: number }[] = []) {
  const L = Math.hypot(b[0] - a[0], b[2] - a[2]), ux = (b[0] - a[0]) / L, uz = (b[2] - a[2]) / L, H = Math.max(...top) - y0, slope = (top[1] - top[0]) / L, w = 0.009, at = (u: number, v: number): V => [a[0] + ux * u, y0 + v, a[2] + uz * u];
  for (const s of [1, -1]) for (let c = s > 0 ? -H + step / 2 : step / 2; c < (s > 0 ? L : L + H); c += step) { // v = s * (u - c)
    let from = Math.max(0, s > 0 ? c : c - H), to = Math.min(L, s > 0 ? c + H : c); const edge = (s * c + top[0] - y0) / (s - slope); if (s > 0) to = Math.min(to, edge); else from = Math.max(from, edge); if (to - from < 0.02) continue; // under its top rail
    let parts: [number, number][] = [[from, to]]; for (const h of holes) { const m = (h.u + c + s * h.v) / 2, near = Math.hypot(m - h.u, s * (m - c) - h.v); if (near >= h.r) continue; const half = Math.sqrt((h.r ** 2 - near ** 2) / 2); parts = parts.flatMap(([p, q]) => [[p, Math.min(q, m - half)], [Math.max(p, m + half), q]] as [number, number][]).filter(([p, q]) => q - p > 0.02); }
    for (const [p, q] of parts) { const [g, h] = [at(p, s * (p - c)), at(q, s * (q - c))], band: V[] = [[g[0], g[1] - w, g[2]], [h[0], h[1] - w, h[2]], [h[0], h[1] + w, h[2]], [g[0], g[1] + w, g[2]]]; k.face(band, l).face([...band].reverse(), l); }
  }
}

const backstop: Put = ({ shell, trim }, f) => {
  const age = town.age, { half, wing, high, low, boards } = BACKSTOP, d = wing * Math.SQRT1_2, WIRE = look('steel', 0.5 - 0.14 * age, 0.5 - 0.22 * age, 0.5 - 0.27 * age), POST = wood(age, 0.8), GREEN = paint(age, 0.07, 0.24, 0.14), line: V[] = [[-half - d, 0, d], [-half, 0, 0], [half, 0, 0], [half + d, 0, d]], tops = [low, high, high, low];
  line.forEach(([x, , z], i) => shell.beam([x, -0.5, z], [x, tops[i] + 0.12, z], 0.17, 0.17, POST, [0, 0, 1])); shell.beam([0, -0.5, -0.05], [0, high + 0.05, -0.05], 0.14, 0.14, POST, [0, 0, 1]);
  for (let i = 1; i < 4; i++) {
    const [a, b] = [line[i - 1], line[i]], [ta, tb] = [tops[i - 1], tops[i]], L = Math.hypot(b[0] - a[0], b[2] - a[2]), mid = i === 2; if (!mid) { const m: V = [(a[0] + b[0]) / 2, 0, (a[2] + b[2]) / 2]; shell.beam([m[0], -0.5, m[2]], [m[0], (ta + tb) / 2, m[2]], 0.12, 0.12, POST, [0, 0, 1]); }
    shell.beam([a[0], ta - 0.05, a[2]], [b[0], tb - 0.05, b[2]], 0.05, 0.06, pipe(age, STEEL, lot(f, `top ${i}`) < 0.5)); trim.beam([a[0], 2.05, a[2]], [b[0], 2.05, b[2]], 0.045, 0.045, STEEL);
    for (let r = 0; r < 4; r++) { if (happened(age, lot(f, `board ${i} ${r}`), 0.22)) continue; const y = 0.1 + r * 0.235, sag = happened(age, lot(f, `loose ${i} ${r}`), 0.2) ? -0.16 : 0; shell.beam([a[0], y, a[2]], [b[0], y + sag, b[2]], 0.04, 0.2, shaded(GREEN, 0.85 + 0.3 * lot(f, `tone ${i} ${r}`))); }
    wire(trim, a, b, boards, [ta - 0.06, tb - 0.06], WIRE, 0.28, age > 0.4 ? (mid ? [{ u: 4.9, v: 0.5, r: 0.85 }] : i === 3 ? [{ u: L - 0.5, v: 1.2, r: 0.7 }] : []) : []);
  }
  if (age > 0.4) trim.beam([1.8, 0.96, 0.05], [1.35, 1.8, 0.42], 0.02, 0.5, WIRE, [0, 1, 0.4]); // the torn piece curls out
};
const dugout: Put = ({ shell, trim }, f) => {
  const age = town.age, { wide: w, deep: d, high, way } = DUGOUT, x = w / 2, home = f.x < HOME.x, GREEN = paint(age, 0.07, 0.24, 0.14), WALL = look('block', 0.95 - 0.22 * age, 0.95 - 0.2 * age, 0.9 - 0.24 * age), LOW = look('block', 0.2, 0.36 - 0.05 * age, 0.26), PLANK = wood(age), back = -d / 2;
  for (const [y0, y1, l] of [[-0.6, 1.05, LOW], [1.05, high, WALL]] as const) { shell.box(0, y0, back + 0.1, w, y1 - y0, 0.2, l); for (const s of [-1, 1]) shell.box(s * (x - 0.1), y0, 0.1, 0.2, y1 - y0, d - 0.2, l); }
  shell.slab(-x, x, -0.5, 0.04, back, d / 2, BASE); for (const u of [-x + 0.08, -x + way, x - way, x - 0.08]) shell.beam([u, -0.3, d / 2 - 0.08], [u, high, d / 2 - 0.08], 0.1, 0.1, GREEN, [0, 0, 1]);
  // the roof falls to the back; whole bays of it are gone after so many winters
  const front: V = [0, high + 0.14, d / 2 + 0.38], rear: V = [0, high + 0.02, back - 0.18], bays = 8, W = w + 0.4, on = (u: number, p: V, up = 0): V => [u, p[1] + up, p[2]]; for (const p of [front, rear]) shell.beam(on(-W / 2, p, -0.06), on(W / 2, p, -0.06), 0.06, 0.14, GREEN); for (let i = 0; i <= bays; i += 2) { const u = -W / 2 + 0.05 + (i * (W - 0.1)) / bays; trim.beam(on(u, front, -0.05), on(u, rear, -0.05), 0.06, 0.1, PLANK); }
  for (let i = 0; i < bays; i++) { if (happened(age, lot(f, `roof ${i}`), 0.26)) continue; const a = -W / 2 + (i * W) / bays, b = a + W / bays, l = look('shingles', 1 + 0.5 * lot(f, `moss ${i}`)); shell.face(seen([on(a, front, 0.03), on(b, front, 0.03), on(b, rear, 0.03), on(a, rear, 0.03)], [0, 1, 0]), l).face(seen([on(a, front), on(b, front), on(b, rear), on(a, rear)], [0, -1, 0]), shaded(PLANK, 0.7)); }
  if (!happened(age, lot(f, 'bench'), 0.3)) trim.slab(-x + 0.5, x - 0.5, 0.43, 0.48, back + 0.24, back + 0.64, PLANK); else trim.slab(-x + 0.5, 0.4, 0.43, 0.48, back + 0.24, back + 0.64, PLANK).beam([0.45, 0.42, back + 0.44], [x - 0.6, 0.08, back + 0.5], 0.4, 0.05, PLANK); for (let i = 0; i < 4; i++) trim.box(-x + 0.8 + (i * (w - 1.6)) / 3, 0, back + 0.44, 0.09, 0.43, 0.34, PLANK);
  trim.slab(-1.1, 1.1, 1.32, 1.42, back + 0.2, back + 0.3, GREEN); for (let i = 0; i < 9; i++) trim.slab(-0.98 + i * 0.245 - 0.02, -0.98 + i * 0.245 + 0.02, 1.34, 1.4, back + 0.3, back + 0.38, PLANK); // where the bats stood
  for (const y of [0.06, 1]) trim.beam([-x + way, y, d / 2 - 0.08], [x - way, y, d / 2 - 0.08], 0.04, 0.04, STEEL); wire(trim, [-x + way, 0, d / 2 - 0.08], [x - way, 0, d / 2 - 0.08], 0.06, [1, 1], look('steel', 0.46, 0.4, 0.36), 0.2, age > 0.5 && !home ? [{ u: 2.6, v: 0.4, r: 0.45 }] : []);
  shell.slab(-1.35, 1.35, high + 0.16, high + 0.62, d / 2 + 0.34, d / 2 + 0.39, GREEN); const at = trim.spot(0, 0, d / 2 + 0.39); trim.at(at.x, at.y, at.z, f.yaw); writing({ trim }, home ? 'HOME' : 'GUESTS', 0, high + 0.39, 0.27, home ? 0.27 : 0.25, 0.004, paint(age, 0.85, 0.85, 0.78));
};
const stand: Put = ({ shell, trim }, f) => {
  const age = town.age, { wide, rows, run, first, rise } = STAND, x = wide / 2, PLANK = paint(age, 0.42, 0.46, 0.4), BARE = wood(age), high = (i: number) => first + i * rise, z = (i: number) => -i * run;
  for (const u of [-x + 0.4, -x / 3, x / 3, x - 0.4]) { const l = pipe(age, STEEL, lot(f, `frame ${u}`) < 0.6); shell.beam([u, -0.3, run / 2], [u, high(rows - 1) - 0.05, z(rows - 1) + 0.05], 0.06, 0.06, l); for (let i = 0; i < rows; i++) shell.beam([u, -0.4, z(i)], [u, high(i) - 0.05, z(i)], 0.055, 0.055, l, [0, 0, 1]); trim.beam([u, 0.05, run / 2], [u, 0.05, z(rows - 1)], 0.05, 0.05, l); }
  for (let i = 0; i < rows; i++) for (const [off, y] of [[0.1, 0], [-0.13, 0], [-0.27, -0.24]] as const) { const lost = happened(age, lot(f, `plank ${i} ${off}`), 0.18), l = lot(f, `bare ${i} ${off}`) < 0.6 * age ? BARE : PLANK, at = z(i) + off, up = high(i) + y - 0.025; if (lost) trim.beam([-x + 0.1, up, at], [-0.4, up, at], 0.21, 0.05, l).beam([-0.1, up - 0.05, at], [x - 1, up - high(i) + 0.1, at + 0.3], 0.21, 0.05, l); else shell.beam([-x, up, at], [x, up, at], 0.21, 0.05, l); }
  const b = z(rows - 1) - run / 2 + 0.04, y = high(rows - 1); for (const u of [-x + 0.05, 0, x - 0.05]) shell.beam([u, y - 0.4, b], [u, y + 1, b], 0.05, 0.05, STEEL, [0, 0, 1]); for (const h of [0.5, 1]) trim.beam([-x + 0.05, y + h, b], [x - 0.05, y + h, b], 0.05, 0.05, pipe(age, STEEL, h > 0.8)); shell.slab(-x - 0.1, x + 0.1, -0.4, 0.02, z(rows - 1) - run / 2, run / 2 + 0.1, BASE);
};
/** The shed: what nobody wanted is still in it. */
const gear: Put = (c, f) => {
  const { shell, trim } = c, age = town.age, { wide: w, deep: d, high, door, floor } = GEAR, x = w / 2, z = d / 2, WALL = look('boards', 0.3 - 0.02 * age, 0.42 - 0.08 * age, 0.32 - 0.02 * age), IN = wood(age, 0.8), side = (w - door) / 2, T = 0.1;
  shell.box(0, -0.4, 0, w - 0.1, floor + 0.4, d - 0.05, IN);
  const wall = (a: [number, number], b: [number, number], y0 = -0.35) => { const g = shell.spot(0, 0, 0), L = Math.hypot(b[0] - a[0], b[1] - a[1]), turn = Math.atan2(-(b[1] - a[1]), b[0] - a[0]), p = shell.spot(a[0], 0, a[1]); shell.at(p.x, p.y, p.z, f.yaw + turn); quad(shell, 0, L, y0, high, 0, WALL, [0, 0, 0]); quad(shell, L, 0, y0, high, -T, IN, [0, 0, 0]); shell.at(g.x, g.y, g.z, f.yaw); };
  wall([-x, z], [-x + side, z]); wall([x - side, z], [x, z]); wall([-door / 2, z], [door / 2, z], 2.05); wall([x, z], [x, -z]); wall([x, -z], [-x, -z]); wall([-x, -z], [-x, z]);
  for (const s of [-1, 1]) shell.box((s * door) / 2, -0.1, z - T / 2, 0.08, 2.15, T + 0.04, shaded(WALL, 1.5)).box(s * x, -0.3, z, 0.1, high + 0.3, 0.1, shaded(WALL, 1.5)).box(s * x, -0.3, -z, 0.1, high + 0.3, 0.1, shaded(WALL, 1.5));
  shell.beam([0, high + 0.17, z + 0.35], [0, high + 0.02, -z - 0.2], w + 0.4, 0.07, look('seam', 0.42 + 0.1 * age, 0.4 - 0.1 * age, 0.38 - 0.16 * age), [0, 1, 0], true); for (const s of [-1, 1]) shell.face(seen([[s * x, high, z], [s * x, high, -z], [s * x, high + 0.13, z]], [s, 0, 0]), WALL); shell.slab(-x, x, high - 0.02, high + 0.13, z - 0.03, z, WALL);
  { const a = -1.9 - 0.3 * age, h: V = [-door / 2, 0, z + 0.03], e: V = [h[0] - Math.cos(a) * -1 * door, 0, h[2] - Math.sin(a) * door], tilt = -0.05 * age; shell.beam([(h[0] + e[0]) / 2, 0.02, (h[2] + e[2]) / 2], [(h[0] + e[0]) / 2, 2.02 + tilt, (h[2] + e[2]) / 2], 0.04, door - 0.06, shaded(WALL, 1.15), [e[0] - h[0], 0, e[2] - h[2]], true); }
  // inside: a shelf, balls in a crate, a few bats, the bases for next Saturday, and the mask
  trim.slab(-x + 0.12, x - 0.12, 1.28, 1.32, -z + 0.1, -z + 0.44, IN).slab(-x + 0.12, x - 0.12, 1.78, 1.82, -z + 0.1, -z + 0.44, IN); const rnd = dice(f.x, f.z, 'gear'), BALL = look('plain', 0.62, 0.58, 0.48), ASH = look('wood', 1.1, 0.85, 0.55);
  for (let i = 0; i < 7; i++) trim.box(-0.95 + (i % 4) * 0.1, 1.32 + Math.floor(i / 4) * 0.07, -z + 0.22 + (i % 2) * 0.08, 0.072, 0.072, 0.072, BALL); for (let i = 0; i < 3; i++) trim.box(0.7 + i * 0.02, 1.32 + i * 0.09, -z + 0.27, 0.34, 0.08, 0.3, look('cloth', 0.75, 0.72, 0.64));
  for (let i = 0; i < 4; i++) { const u = x - 0.2, v = -z + 0.65 + i * 0.16, lean = 0.1 + rnd() * 0.12; trim.beam([u - 0.02 - lean, floor + 0.02, v], [u - lean * 0.45, floor + 0.46, v], 0.066, 0.066, ASH).beam([u - lean * 0.45, floor + 0.46, v], [u, floor + 0.86, v], 0.034, 0.034, ASH); }
  { const [mx, my, mz] = [0.1, 1.98, -z + 0.27], DARK = look('steel', 0.2, 0.2, 0.22); for (let i = 0; i < 5; i++) trim.beam([mx - 0.1 + i * 0.05, my - 0.13, mz + 0.05 + 0.05 * Math.sin((i * Math.PI) / 4)], [mx - 0.1 + i * 0.05, my + 0.13, mz + 0.05 + 0.05 * Math.sin((i * Math.PI) / 4)], 0.012, 0.012, DARK, [0, 0, 1]); for (const y of [-0.12, -0.04, 0.04, 0.12]) trim.beam([mx - 0.11, my + y, mz + 0.07], [mx + 0.11, my + y, mz + 0.07], 0.012, 0.012, DARK); trim.box(mx, my - 0.16, mz, 0.24, 0.32, 0.09, look('cloth', 0.24, 0.16, 0.11)); }
};
/** What lies on the ground: home plate, the three bags, the pitcher's mound, and the white lines while somebody still draws them. */
const bases: Put = ({ trim }, f, groundAt) => {
  const age = town.age, g = groundAt(f.x, f.z), c = Math.cos(f.yaw), s = Math.sin(f.yaw), up = (x: number, z: number) => groundAt(f.x + x * c + z * s, f.z - x * s + z * c) - g, h = Math.SQRT1_2, WHITE = look('plain', 0.82 - 0.3 * age, 0.82 - 0.32 * age, 0.8 - 0.38 * age), DIRT = look('plain', 0.3, 0.2, 0.12);
  { const y = up(0, 0) + 0.035; trim.face(seen([[-0.215, y, 0.22], [0.215, y, 0.22], [0.215, y, 0], [0, y, -0.215], [-0.215, y, 0]], [0, 1, 0]), WHITE); }
  for (const [x, z] of [[-BASE_LINE * h, BASE_LINE * h], [0, BASE_LINE * 2 * h], [BASE_LINE * h, BASE_LINE * h]]) { const y = up(x, z), r = 0.27, a = y + 0.085, p: V[] = [[x - r, a, z], [x, a, z + r], [x + r, a, z], [x, a, z - r]]; trim.face(seen(p, [0, 1, 0]), WHITE); p.forEach((v, i) => { const w = p[(i + 1) % 4]; trim.face(seen([v, w, [w[0], y - 0.05, w[2]], [v[0], y - 0.05, v[2]]], [v[0] + w[0] - 2 * x, 0, v[2] + w[2] - 2 * z]), shaded(WHITE, 0.8)); }); }
  const y = up(0, MOUND); trim.box(0, y - 0.05, MOUND, 0.61, 0.2, 0.15, WHITE);
  if (age < 0.4) { const n = 14, R = 2.7; for (let i = 0; i < n; i++) { const [a, b] = [i, i + 1].map((k): V => { const t = (k * 2 * Math.PI) / n; return [Math.cos(t) * R, up(Math.cos(t) * R, MOUND + Math.sin(t) * R) + 0.01, MOUND + Math.sin(t) * R]; }), p = ([x, v, z]: V): V => [x * 0.35, v + (y + 0.13 - v), MOUND + (z - MOUND) * 0.35]; trim.face(seen([a, b, p(b), p(a)], [0, 1, 0]), DIRT).face(seen([p(a), p(b), [0, y + 0.13, MOUND]], [0, 1, 0]), DIRT); } }
  if (age < 0.15) { const strip = (x0: number, z0: number, x1: number, z1: number, w = 0.07) => { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / 1.5)), dx = (x1 - x0) / L, dz = (z1 - z0) / L; for (let i = 0; i < n; i++) { const p = (t: number, o: number): V => { const x = x0 + (x1 - x0) * t - dz * o, z = z0 + (z1 - z0) * t + dx * o; return [x, up(x, z) + 0.03, z]; }; trim.face(seen([p(i / n, -w / 2), p((i + 1) / n, -w / 2), p((i + 1) / n, w / 2), p(i / n, w / 2)], [0, 1, 0]), look('plain', 0.9, 0.9, 0.88)); } };
    for (const q of [-1, 1]) { strip(q * 0.9, 0.9, q * 42, 42); strip(q * 0.36, -0.9, q * 0.36, 0.95); strip(q * 1.58, -0.9, q * 1.58, 0.95); strip(q * 0.36, -0.9, q * 1.58, -0.9); strip(q * 0.36, 0.95, q * 1.58, 0.95); } }
};
const swings: Put = ({ shell, trim }, f) => {
  const age = town.age, { wide, high, foot, seats } = SWINGS, x = wide / 2, FRAME = paint(age, 0.5, 0.09, 0.06), RUST = look('steel', 0.4, 0.24, 0.16), CHAIN = look('steel', 0.36, 0.33, 0.3), SEAT = look('plain', 0.04, 0.045, 0.06, 0.6), swung = since(age, 0.2);
  for (const s of [-1, 1]) for (const t of [-1, 1]) shell.beam([s * (x + 0.12), -0.3, t * foot], [s * x, high, 0], 0.07, 0.07, age > 0.5 && t > 0 ? RUST : FRAME, [0, 0, 1]); shell.beam([-x - 0.08, high, 0], [x + 0.08, high, 0], 0.08, 0.08, FRAME);
  for (let i = 0; i < seats; i++) { const m = (i - (seats - 1) / 2) * (wide / seats), y = 0.5, broken = happened(age, lot(f, `swing ${i}`), 0.4), w = 0.24, drift = swung * 0.12 * (lot(f, `drift ${i}`) - 0.5); trim.beam([m - w, high, 0], [m - w, y, drift], 0.018, 0.018, CHAIN, [0, 0, 1]); if (broken) trim.beam([m - w, y, drift], [m - w - 0.03, 0.06, drift + 0.05], 0.03, 0.2, SEAT, [0, 0, 1], true).beam([m + w, high, 0], [m + w, high - 0.5, 0], 0.018, 0.018, CHAIN, [0, 0, 1]); else trim.beam([m + w, high, 0], [m + w, y, drift], 0.018, 0.018, CHAIN, [0, 0, 1]).beam([m - w - 0.02, y, drift], [m + w + 0.02, y, drift], 0.18, 0.03, SEAT, [0, 1, 0], true); }
};
const slide: Put = ({ shell, trim }, f) => {
  const age = town.age, { half: w, deck, steps, run, long } = SLIDE, YELLOW = paint(age, 0.62, 0.4, 0.04), BLUE = paint(age, 0.05, 0.16, 0.42), METAL = look('steel', 0.75 - 0.25 * age, 0.75 - 0.36 * age, 0.76 - 0.44 * age);
  for (const s of [-1, 1]) for (const t of [-1, 1]) shell.beam([s * w, -0.3, t * w], [s * w, deck + 1.35, t * w], 0.08, 0.08, BLUE, [0, 0, 1]); shell.slab(-w, w, deck - 0.06, deck, -w, w, wood(age));
  for (const s of [-1, 1]) for (const y of [0.4, 0.85]) shell.beam([s * w, deck + y, -w], [s * w, deck + y, w], 0.045, 0.045, YELLOW); const e = w + 0.16, top = deck + 1.9; for (const [a, b] of [[-e, 0], [0, e]] as const) { const p: V[] = [[a, a < 0 ? deck + 1.32 : top, e], [b, b > 0 ? deck + 1.32 : top, e], [b, b > 0 ? deck + 1.32 : top, -e], [a, a < 0 ? deck + 1.32 : top, -e]]; shell.face(seen(p, [0, 1, 0]), YELLOW).face(seen(p, [0, -1, 0]), shaded(YELLOW, 0.6)); }
  for (const s of [-1, 1]) trim.beam([s * w * 0.68, 0, -w - steps * run], [s * w * 0.68, deck, -w], 0.05, 0.09, BLUE).beam([s * w * 0.68, 0.8, -w - steps * run + 0.1], [s * w * 0.68, deck + 0.8, -w], 0.04, 0.04, YELLOW).beam([s * w * 0.68, 0, -w - steps * run + 0.1], [s * w * 0.68, 0.8, -w - steps * run + 0.1], 0.04, 0.04, YELLOW, [0, 0, 1]); for (let i = 1; i < steps; i++) trim.slab(-w * 0.68, w * 0.68, deck - (i * deck) / steps - 0.04, deck - (i * deck) / steps, -w - i * run, -w - i * run + 0.2, METAL);
  const at = (t: number): V => [0, 0.24 + (deck - 0.22) * (1 - t) ** 1.12, w + long * t], n = 6, r = 0.27; for (let i = 0; i < n; i++) { const [a, b] = [at(i / n), at((i + 1) / n)], p: V[] = [[-r, a[1], a[2]], [r, a[1], a[2]], [r, b[1], b[2]], [-r, b[1], b[2]]]; trim.face(seen(p, [0, 1, 0]), METAL).face(seen(p, [0, -1, 0]), shaded(METAL, 0.6)); for (const s of [-1, 1]) trim.beam([s * r, a[1] + 0.07, a[2]], [s * r, b[1] + 0.07, b[2]], 0.03, 0.16, YELLOW); } trim.beam([0, -0.2, w + long - 0.25], [0, 0.26, w + long - 0.25], 0.06, 0.06, BLUE, [0, 0, 1]).beam([0, -0.2, w + long * 0.5], [0, 0.85, w + long * 0.5], 0.06, 0.06, BLUE, [0, 0, 1]);
};
/** A steel roundabout. It stopped with one edge in the dirt. */
const spinner: Put = ({ shell, trim }, f) => {
  const age = town.age, { r, high } = SPINNER, n = 12, tip = since(age, 0.3) * 0.09, RED = paint(age, 0.5, 0.08, 0.05), PLATE = look('steel', 0.55 - 0.1 * age, 0.52 - 0.2 * age, 0.5 - 0.27 * age), at = (k: number, q: number, y: number): V => { const a = (k * 2 * Math.PI) / n; return [Math.cos(a) * q, y + Math.cos(a) * (q / r) * tip, Math.sin(a) * q]; };
  for (let i = 0; i < n; i++) { shell.face(seen([at(i, r, high), at(i + 1, r, high), at(0, 0, high)], [0, 1, 0]), shaded(PLATE, i % 2 ? 0.9 : 1.05)); const p = [at(i, r, high), at(i + 1, r, high), at(i + 1, r, high - 0.07), at(i, r, high - 0.07)]; shell.face(seen(p, [p[0][0] + p[1][0], 0, p[0][2] + p[1][2]]), RED); }
  shell.box(0, -0.2, 0, 0.3, high + 0.15, 0.3, PLATE); for (let i = 0; i < 6; i++) { const k = i * 2; if (happened(age, lot(f, `bar ${i}`), 0.14)) continue; const p = [at(k, r - 0.08, high), at(k, r - 0.08, high + 0.62), at(k, r - 0.3, high + 0.74), at(k, 0.14, high + 0.74), at(k, 0.1, high)]; for (let j = 1; j < p.length; j++) trim.beam(p[j - 1], p[j], 0.035, 0.035, RED, j === 1 || j === 4 ? [0, 0, 1] : [0, 1, 0]); }
};
export const PUT_FIELD: Record<FieldKind, Put> = { backstop, dugout, stand, gear, bases, swings, slide, spinner };
