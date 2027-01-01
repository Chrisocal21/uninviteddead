/** Draws the few things that stand round the real places by themselves (`own.ts` says where): the town hall's flag and its board, and the glass shelter for the bus. */
import { happened, luck, since, town } from './age';
import { quad, shaded, type Crew, type V } from './facade';
import { look } from './fronts';
import { BOARD, FLAG, NOTICE, SHELTER, WALK, WHITE as CHURCH, alongWalk, levelOf, type Fixture } from './own';
import { BASE, seen, smooth, writing } from './ownParts';
import { PUT_FIELD } from './ballfieldView';
import { dice } from './shards';

export type Put = (c: Crew, f: Fixture, groundAt: (x: number, z: number) => number) => void;
const WHITE = look('plain', 0.8, 0.8, 0.77, 0.5), POST = look('paint', 0.22, 0.29, 0.23), SAGE = look('paint', 0.55, 0.68, 0.58), INK = look('paint', 0.1, 0.14, 0.11);
const lot = (f: Fixture, about: string) => luck(f.x, f.z, about);

/** A white pole with the flag on it. It was never taken down: what is left of it are threads and a rag of the blue. */
const flag: Put = ({ shell, trim }, f) => {
  const age = town.age, { high, wide, tall } = FLAG, n = 7, worn = since(age, 0.05, 0.7), fade = (r: number, g: number, b: number): ReturnType<typeof look> => look('cloth', ...([r, g, b].map((v) => (v + (0.42 - v) * 0.45 * worn) * 1.6) as V)), RED = fade(0.42, 0.035, 0.045), PALE = fade(0.62, 0.6, 0.56), BLUE = fade(0.03, 0.05, 0.16);
  shell.beam([0, -0.4, 0], [0, high, 0], 0.11, 0.11, WHITE, [0, 0, 1]).box(0, high, 0, 0.17, 0.17, 0.17, look('plain', 0.3, 0.12, 0.07, 0.4)).box(0, -0.02, 0, 0.5, 0.1, 0.5, BASE); trim.beam([0.085, 1.1, 0], [0.085, high - 0.1, 0], 0.012, 0.012, WHITE).slab(-0.05, 0.12, 1.1, 1.24, 0.05, 0.08, look('plain', 0.3, 0.3, 0.29, 0.5));
  // it hangs in folds: `u` runs away from the pole, `v` down it
  const droop = 0.35 + 0.5 * worn, at = (u: number, v: number): V => { const far = u * wide * (1 - 0.38 * worn), wave = Math.sin(u * 7.5 + v * 1.3) * 0.13 * Math.min(1, u * 3); return [0.09 + far * 0.93, high - 0.16 - v * tall * (1 - 0.12 * worn) - u * u * droop * wide * 0.55, wave + far * 0.1]; };
  const piece = (u0: number, u1: number, v0: number, v1: number, l: ReturnType<typeof look>, off = 0) => { for (const s of [1, -1]) { const p = [at(u0, v1), at(u1, v1), at(u1, v0), at(u0, v0)].map(([x, y, z]): V => [x, y, z + s * (0.004 + off)]); trim.face(s > 0 ? p : [p[1], p[0], p[3], p[2]], l); } };
  for (let i = 0; i < 13; i++) { const end = 1 - worn * (0.28 + 0.62 * lot(f, `stripe ${i}`)), v0 = i / 13, v1 = (i + 1) / 13; if (happened(age, lot(f, `lost stripe ${i}`), 0.3) && i > 6) continue; for (let k = 0; k < n; k++) { const a = k / n, b = Math.min(end, (k + 1) / n); if (b > a + 1e-3) piece(a, b, v0, v1, i % 2 ? PALE : RED); } }
  for (let k = 0; k < 3; k++) for (const [v0, v1] of [[0, 0.27], [0.27, 0.54]]) if (!(k === 2 && worn > 0.6)) piece((k * 0.4) / 3, ((k + 1) * 0.4) / 3, v0, v1, BLUE, 0.004);
  for (let r = 0; r < 5; r++) for (let q = 0; q < 6; q++) { const u = 0.035 + q * 0.062, v = 0.05 + r * 0.1; if (u < 0.4 - 0.14 * worn) piece(u, u + 0.018, v, v + 0.032, PALE, 0.008); }
};
/** The board on two posts by the walk: who sits in the building. */
const board: Put = ({ shell, trim }, f) => {
  const { wide, high } = BOARD, w = wide / 2, old = town.age; for (const s of [-1, 1]) shell.beam([s * (w - 0.05), -0.4, 0], [s * (w - 0.05), high - 0.12, 0], 0.11, 0.11, POST, [0, 0, 1]).box(s * (w - 0.05), high - 0.12, 0, 0.14, 0.05, 0.14, POST);
  const plate = (y0: number, y1: number, l: ReturnType<typeof look>, tight = 0.1) => shell.slab(-w + tight, w - tight, y0, y1, -0.03, 0.03, l).face([[w - tight, y0, -0.03], [-w + tight, y0, -0.03], [-w + tight, y1, -0.03], [w - tight, y1, -0.03]], l);
  plate(1.86, high - 0.22, SAGE); plate(1.6, 1.82, SAGE); plate(0.86, 1.56, look('paint', 0.05, 0.06, 0.09));
  for (const s of [-1, 1]) shell.beam([s * (w - 0.1), high - 0.2, 0], [0, high - 0.06, 0], 0.06, 0.05, POST);
  const words = (l: ReturnType<typeof look>) => { writing({ trim }, 'TOWN HALL', 0, 2.07, 0.19, 0.156, 0.034, l); writing({ trim }, 'COUNCIL CHAMBERS', 0, 1.71, 0.1, 0.088, 0.034, l); const GOLD = look('paint', 0.95, 0.72, 0.22); writing({ trim }, 'SHERIFF', 0.2, 1.2, 0.17, 0.142, 0.034, GOLD); for (let i = 0; i < 3; i++) { const a = (i * 2 * Math.PI) / 3 + Math.PI / 6, r = 0.16, p = (t: number): V => [-w + 0.36 + Math.cos(t) * r, 1.21 + Math.sin(t) * r, 0.034 + i * 0.001]; trim.face(seen([p(a), p(a + (2 * Math.PI) / 3), p(a + (4 * Math.PI) / 3)], [0, 0, 1]), GOLD); } };
  words(INK); const g = trim.spot(0, 0, 0); trim.at(g.x, g.y, g.z, f.yaw + Math.PI); words(INK); trim.at(g.x, g.y, g.z, f.yaw); if (old > 0.5) shell.slab(-w + 0.1, -w + 0.42, 0.86, 1.02, 0.031, 0.036, look('steel', 0.4, 0.26, 0.18));
};
/** Green posts, a round roof of milky panels, a bench, and what is left of the glass. */
const shelter: Put = ({ shell, trim }, f) => {
  const { wide, deep, high, bays } = SHELTER, age = town.age, GREEN = look('paint', 0.03, 0.3, 0.12, 0.5), MILK = look('plain', 0.74 - 0.3 * age, 0.76 - 0.26 * age, 0.72 - 0.34 * age, 0.5), x = (i: number) => (i / bays - 0.5) * wide, B = -deep / 2, F = deep / 2, R = 6;
  const arc = (t: number, out = 0): V => { const a = Math.PI * (1 - t); return [0, high + Math.sin(a) * (0.42 + out), Math.cos(a) * (deep / 2 + 0.12 + out)]; }, on = (i: number, t: number, out = 0): V => { const p = arc(t, out); return [i, p[1], p[2]]; };
  shell.slab(-wide / 2 - 0.15, wide / 2 + 0.15, -0.35, 0.03, B - 0.15, F + 0.15, BASE);
  for (let i = 0; i <= bays; i++) { shell.beam([x(i), -0.2, B], [x(i), high, B], 0.07, 0.07, GREEN, [0, 0, 1]); for (let k = 0; k < R; k++) shell.beam(on(x(i), k / R, 0.02), on(x(i), (k + 1) / R, 0.02), 0.07, 0.05, GREEN); }
  for (const s of [-1, 1]) { const e = (s * wide) / 2; shell.beam([e, -0.2, F], [e, high, F], 0.07, 0.07, GREEN, [0, 0, 1]); trim.beam([e, 0.35, B], [e, 0.35, F], 0.05, 0.05, GREEN); }
  for (const z of [B - 0.06, F + 0.06]) shell.beam([-wide / 2 - 0.06, high, z], [wide / 2 + 0.06, high, z], 0.08, 0.11, GREEN); trim.beam([-wide / 2, 0.35, B], [wide / 2, 0.35, B], 0.05, 0.05, GREEN).beam([-wide / 2, 0.92, B], [wide / 2, 0.92, B], 0.04, 0.05, GREEN);
  for (let i = 0; i < bays; i++) { if (happened(age, lot(f, `roof ${i}`), 0.3)) continue; for (let k = 0; k < R; k++) { const p = [on(x(i), (k + 1) / R), on(x(i + 1), (k + 1) / R), on(x(i + 1), k / R), on(x(i), k / R)], q = [...p].reverse(); shell.face(p[0][2] > p[3][2] ? [p[3], p[0], p[1], p[2]].reverse() : p, MILK).face(p[0][2] > p[3][2] ? [p[3], p[0], p[1], p[2]] : q, MILK); } }
  const [b0, b1] = [wide * -0.075, wide * 0.475]; shell.slab(b0, b1, 0.41, 0.46, B + 0.1, B + 0.46, GREEN).beam([b0, 0.78, B + 0.1], [b1, 0.78, B + 0.1], 0.04, 0.16, GREEN); for (const u of [b0 + 0.12, b1 - 0.12]) trim.beam([u, 0, B + 0.28], [u, 0.42, B + 0.28], 0.05, 0.05, GREEN);
  if (age > 0) { // the glass is on the ground, and some of it still in the corners
    const rnd = dice(f.x, f.z, 'shelter'), GLASS = look('plain', 0.3, 0.36, 0.34, 0.1); for (let i = 0; i < bays; i++) for (const [px, s] of [[x(i) + 0.035, 1], [x(i + 1) - 0.035, -1]]) { const w = 0.05 + rnd() * 0.2, h = 0.1 + rnd() * 0.5; for (const d of [1, -1]) { const p: V[] = [[px, 0.38, B], [px + s * w, 0.38, B], [px, 0.38 + h, B]]; trim.face(d * s > 0 ? p : [p[0], p[2], p[1]], GLASS); } }
    for (let i = 0; i < 46; i++) { const u = (rnd() - 0.5) * wide, z = B + (rnd() - 0.4) * 1.3, r = rnd() * 6.3, w = 0.012 + rnd() * 0.03, y = 0.036 + rnd() * 0.004; trim.face([0, 2.1, 4.2].map((t): V => [u + Math.cos(r + t) * w, y, z - Math.sin(r + t) * w]), GLASS); }
  } else for (let i = 0; i < bays; i++) quad(trim, x(i) + 0.3, x(i + 1) - 0.3, 1.45, 1.5, B, look('plain', 0.7, 0.75, 0.72, 0.4));
};
/** White wooden stairs along the front of a church, with a rail of thin bars. Zero is the floor they lead up to, and they go down to the west. */
const steps: Put = ({ shell, trim, close = trim }, f) => {
  const { n, rise, run, z0, z1 } = CHURCH.stairs, age = town.age, d = z1 - z0, PAINT = age > 0.45 ? look('stucco', 0.95 - 0.12 * age, 0.96 - 0.12 * age, 0.97 - 0.14 * age) : smooth(0.92, 0.93, 0.92), TREAD = look('planks', 1.5 - 0.5 * age, 1.6 - 0.5 * age, 1.75 - 0.5 * age), end = -n * run, foot = -n * rise;
  for (let i = 0; i < n; i++) { const x = -(i + 1) * run, y = -(i + 1) * rise; shell.slab(x - 0.03, x + run, y - 0.045, y, 0, d + 0.02, TREAD); trim.face(seen([[x + run, y, 0.02], [x + run, y, d], [x + run, y + rise - 0.045, d], [x + run, y + rise - 0.045, 0.02]], [-1, 0, 0]), PAINT); }
  shell.beam([0, -0.16, d], [end, foot - 0.16, d], 0.05, 0.26, PAINT).face(seen([[0, -0.2, d - 0.03], [end, foot - 0.2, d - 0.03], [end, foot - 0.7, d - 0.03], [0, foot - 0.7, d - 0.03]], [0, 0, 1]), PAINT);
  for (let x = -0.15; x > end + 0.1; x -= 0.15) quad(close, x - 0.005, x + 0.005, foot - 0.65, (x * rise) / run - 0.3, d - 0.024, shaded(PAINT, 0.58)); // the boards that close it from the side
  const z = d - 0.04, y = (x: number) => (x * rise) / run; for (const x of [-0.04, end / 2, end + 0.05]) shell.beam([x, y(x) - 0.2, z], [x, y(x) + 1.02, z], 0.09, 0.09, PAINT, [0, 0, 1]);
  trim.beam([0, 0.94, z], [end, foot + 0.94, z], 0.07, 0.07, PAINT).beam([0, 0.1, z], [end, foot + 0.1, z], 0.05, 0.05, PAINT); const all = Math.round(-end / 0.13); for (let i = 1; i < all; i++) { const x = (end * i) / all; if (!happened(age, lot(f, `bar ${i}`), 0.24)) trim.beam([x, y(x) + 0.1, z], [x, y(x) + 0.94, z], 0.028, 0.028, PAINT, [0, 0, 1]); }
};
/** The long flight up the hill, between two low walls of concrete, with a black pipe to hold on to on its outer side. */
const walk: Put = ({ trim }, f, groundAt) => {
  const age = town.age, g = groundAt(f.x, f.z), on = (x: number, z: number, up = 0): V => [x - f.x, groundAt(x, z) - g + up, z - f.z], w = WALK.wide / 2, e = 0.16, all = alongWalk(0.55), dim = 1 - 0.32 * age, WALLS = look('concrete', 2.2 * dim, 2.2 * dim, 2.1 * dim), PIPE = look('plain', 0.03, 0.03, 0.035, 0.5), RUST = look('plain', 0.13, 0.06, 0.035);
  const side = (p: (typeof all)[number], o: number, up: number) => on(p.x - p.dz * o, p.z + p.dx * o, up); // to the right of the way down
  for (let i = 0; i + 1 < all.length; i++) {
    const p = all[i], q = all[i + 1], m = { ...p, x: (p.x + q.x) / 2, z: (p.z + q.z) / 2 }, worn = 1.6 * (dim - 0.16 * age * lot({ ...f, x: m.x }, 'tread')), TREAD = look('concrete', worn, worn, worn * (1 - 0.12 * age)), [r, l] = [w, -w].map((o) => Math.max(side(p, o, 0.03)[1], side(q, o, 0.03)[1])), at = (s: typeof p, o: number, y: number): V => { const v = side(s, o, 0); return [v[0], y, v[2]]; };
    trim.face(seen([at(p, w, r), at(p, -w, l), at(q, -w, l), at(q, w, r)], [0, 1, 0]), TREAD); const n = all[Math.min(all.length - 1, i + 2)], k = { ...q, x: (q.x + n.x) / 2, z: (q.z + n.z) / 2 }; if (i + 2 < all.length) trim.face(seen([at(q, w, r), at(q, -w, l), at(q, -w, side(k, -w, -0.12)[1]), at(q, w, side(k, w, -0.12)[1])], [q.dx, 0, q.dz]), shaded(TREAD, 0.7));
    for (const s of [1, -1]) { const o = [side(p, s * (w + e), 0.26), side(q, s * (w + e), 0.26)], n_ = [side(p, s * w, 0.26), side(q, s * w, 0.26)], low = (v: V, by = 0.5): V => [v[0], v[1] - by, v[2]], out: V = [-p.dz * s, 0, p.dx * s]; trim.face(seen([o[0], n_[0], n_[1], o[1]], [0, 1, 0]), WALLS).face(seen([o[0], o[1], low(o[1]), low(o[0])], out), shaded(WALLS, 0.85)).face(seen([n_[0], n_[1], low(n_[1], 0.34), low(n_[0], 0.34)], [-out[0], 0, -out[2]]), shaded(WALLS, 0.8)); }
  }
  const post = 5, last = all.length - 1; { const a = side(all[last], w + e / 2, 0.2), old = happened(age, lot({ ...f, z: all[last].z }, 'rail'), 0.4); trim.beam(a, [a[0], a[1] + 0.86, a[2]], 0.045, 0.045, old ? RUST : PIPE, [0, 0, 1]); } // the pipe ends in a post at both ends
  for (let i = 0; i < last; i += post) { const p = all[i], old = happened(age, lot({ ...f, z: p.z }, 'rail'), 0.4), a = side(p, w + e / 2, 0.2), b: V = [a[0], a[1] + 0.86, a[2]]; trim.beam(a, b, 0.045, 0.045, old ? RUST : PIPE, [0, 0, 1]); if (happened(age, lot({ ...f, z: p.z }, 'gone'), 0.22)) continue; for (let k = i; k < Math.min(all.length - 1, i + post); k++) trim.beam(side(all[k], w + e / 2, 1.06), side(all[k + 1], w + e / 2, 1.06), 0.045, 0.045, old ? RUST : PIPE); }
};
/** A white board with a small gable, on two posts in the grass. */
const notice: Put = ({ shell, trim }, f) => {
  const { wide, high } = NOTICE, w = wide / 2, age = town.age, PAINT = age > 0.45 ? look('stucco', 0.95 - 0.2 * age, 0.95 - 0.2 * age, 0.94 - 0.24 * age) : smooth(0.92, 0.93, 0.92), INK_ = look('paint', 0.12 + 0.12 * age, 0.1 + 0.12 * age, 0.1 + 0.12 * age), y0 = 0.62, y1 = 1.62, gone = (s: string, n: number) => [...s].map((ch, i) => (happened(age, lot(f, `${n} ${i}`), 0.2) ? ' ' : ch)).join('');
  for (const s of [-1, 1]) shell.beam([s * (w - 0.05), -0.4, 0], [s * (w - 0.05), y1 + 0.06, 0], 0.09, 0.09, PAINT, [0, 0, 1]);
  for (const s of [1, -1]) { const p: V[] = [[-w + 0.05, y0, s * 0.03], [w - 0.05, y0, s * 0.03], [w - 0.05, y1, s * 0.03], [0, high - 0.06, s * 0.03], [-w + 0.05, y1, s * 0.03]]; shell.face(s > 0 ? p : [...p].reverse(), PAINT, undefined, [0, 0, s], [s, 0, 0]); } shell.slab(-w + 0.05, w - 0.05, y0 - 0.03, y0, -0.04, 0.04, PAINT);
  for (const s of [-1, 1]) shell.beam([s * (w + 0.08), y1 - 0.02, 0], [0, high, 0], 0.16, 0.05, PAINT);
  ['HILL', 'CHURCH', 'SUNDAYS', 'ALL WELCOME'].forEach((s, n) => writing({ trim }, gone(s, n), 0, [1.55, 1.3, 1.03, 0.78][n], [0.17, 0.17, 0.12, 0.1][n], [0.17, 0.165, 0.115, 0.086][n], 0.034, INK_));
};
const PUT: Record<Fixture['what'], Put> = { flag, board, shelter, steps, walk, notice, ...PUT_FIELD };
export const putFixtures = (all: readonly Fixture[], groundAt: (x: number, z: number) => number) => (pairAt: (x: number, z: number) => Crew) => { for (const f of all) { const c = pairAt(f.x, f.z), g = levelOf(f, groundAt); for (const k of c.close ? [c.shell, c.trim, c.close] : [c.shell, c.trim]) { k.at(f.x, g, f.z, f.yaw); k.top = null; } PUT[f.what](c, f, groundAt); } };
