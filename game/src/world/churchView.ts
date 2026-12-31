/** Draws the two churches of Concrete after their real ones (`own.ts` has their measures): the low one on Main Street with its tower in sea-green shakes, and the white one on the hill with its spire. */
import { happened, luck, since } from './age';
import { boardsOver, doorIn, downpipe, louver, quad, shaded, wallFace, wallLamp, type Crew, type V, type WindowLook } from './facade';
import { look, type Site } from './fronts';
import type { Hole } from './inside';
import type { Kit, Look } from './kit';
import { GREEN } from './own';
import { BASE, Frame, METAL, bare, room, row, saddle, windows, writing } from './ownParts';
import type { Plot } from './plots';
import { dice } from './shards';

const BLACK = look('plain', 0.025, 0.025, 0.027, 0.85), PIPE = look('plain', 0.55, 0.57, 0.58, 0.45);

/** Shakes nailed up in rows, from `y0` to `y1`, each a little different, and some of them gone after the years. `ends`: from where to where the wall reaches at that height. The wall behind them is drawn elsewhere. */
function shakes(k: Kit, y0: number, y1: number, ends: (y: number) => [number, number], l: Look, age: number, seed: number, holes: readonly Hole[] = [], gone = 0.09) {
  const rnd = dice(seed, 0, 'shakes'), high = 0.3, rows = Math.round((y1 - y0) / high), h = (y1 - y0) / rows;
  for (let j = 0; j < rows; j++) {
    const a = y0 + j * h, b = a + h, [l0, r0] = ends(a + 0.01), [l1, r1] = ends(b), lo = Math.max(l0, l1 - 0.5), hi = Math.min(r0, r1 + 0.5); for (let x = lo; x < hi - 0.02;) {
      const w = 0.13 + rnd() * 0.17, e = hi - x - w < 0.08 ? hi : x + w, tone = 0.86 + rnd() * 0.2, slip = rnd() * 0.02, lot = rnd(), swing = lot > 0.97 ? (rnd() - 0.5) * 0.1 * age : 0; const [u, v] = [Math.max(x, l1) + 0.006, Math.min(e, r1) - 0.006];
      const over = holes.some((o) => (u + v) / 2 > o.from && (u + v) / 2 < o.to && (a + b) / 2 > o.y0 && (a + b) / 2 < o.y1);
      if (!over && !happened(age, lot, gone) && v > u) { const p: V[] = [[x + 0.006 + swing, a - slip, 0.034], [e - 0.006 + swing, a - slip, 0.034], [v, b, 0.012], [u, b, 0.012]]; k.face(p, shaded(l, tone), undefined, undefined, [1, 0, 0]).face([[x + 0.006 + swing, a - slip, 0], [e - 0.006 + swing, a - slip, 0], p[1], p[0]], shaded(l, 0.35)); } x = e;
    }
  }
}
/** Round battens on the boards of a wall, side by side. */
function ribs(k: Kit, a: number, b: number, y0: number, y1: (x: number) => number, holes: readonly Hole[], l: Look) {
  const n = Math.round((b - a) / 0.24); for (let i = 0; i <= n; i++) { const x = a + ((b - a) * i) / n, top = y1(x); let y = y0; for (const h of holes.filter((o) => x > o.from - 0.06 && x < o.to + 0.06).sort((p, q) => p.y0 - q.y0)) { if (h.y0 - y > 0.05) k.slab(x - 0.045, x + 0.045, y, h.y0, 0, 0.045, l); y = h.y1; } if (top - y > 0.05) k.slab(x - 0.045, x + 0.045, y, top, 0, 0.045, l); }
}
/** A rail of pipe from spot to spot, on posts. */
function pipes({ trim }: Pick<Crew, 'trim'>, line: V[], high = 0.95) { for (let i = 0; i < line.length; i++) { const p = line[i]; trim.beam([p[0], p[1] - 0.05, p[2]], [p[0], p[1] + high, p[2]], 0.05, 0.05, PIPE, [0, 0, 1]); if (i) { const o = line[i - 1]; for (const h of [high, high * 0.52]) trim.beam([o[0], o[1] + h, o[2]], [p[0], p[1] + h, p[2]], 0.045, 0.045, PIPE); } } }

/** The first church, of 1908. */
export function green(c: Crew, q: Plot, { groundAt }: Site) {
  const { base, floor, half, back, front, eave: T, ridge, tower: t, landing, stairs, bed } = GREEN, { shell, trim } = c, f = new Frame(c, base, floor, q.low), age = c.years?.age ?? 0;
  const PALE = look('boards', 0.86, 0.88, 0.86), RIB = shaded(PALE, 0.93), SEA = look('boards', 0.3, 0.72, 0.58), STONE = look('stucco', 0.86, 0.88, 0.87), SLATE = look('paint', 0.42, 0.47, 0.54), ROOF = look('shingles', 1), WHITE_ = look('house_trim', 0.95), BLOCK = look('block', 0.62, 0.62, 0.6), WOOD = look('wood', 0.3, 0.17, 0.12), slope = (ridge - T) / half;
  const win: WindowLook = { deep: 0.1, lining: SLATE, sill: SLATE, frame: WHITE_, sash: { across: 3, up: 2, slides: 'up' }, round: 'boards', trim: SLATE }, small: WindowLook = { ...win, sash: { across: 1, up: 1, slides: 'up' } };
  // front: battens over a painted foot, shakes in the gable, and the tower in the middle of it
  let L = f.wall([-half, front], [half, front], ridge); const rise = (x: number) => T + slope * (half - Math.abs(x - half)), low = -2.7;
  { const wins: Hole[] = [{ from: 0.92, to: 2.02, y0: 0.45, y1: 1.85 }, { from: 2.2, to: 3.3, y0: 0.45, y1: 1.85 }, { from: 8.68, to: 9.78, y0: 0.45, y1: 1.85 }, { from: 9.96, to: 11.06, y0: 0.45, y1: 1.85 }], cellar: Hole[] = [{ from: 8.75, to: 9.55, y0: low, y1: -0.75 }], under: Hole = { from: 9.95, to: 10.8, y0: -2.5, y1: -0.85 };
    wallFace(shell, L, -0.95, T, wins, PALE); wallFace(shell, L, low, -0.95, [...cellar, under].map((h) => ({ ...h, y1: Math.min(h.y1, -0.95) })), STONE); quad(shell, 0, L, q.low - floor, low, 0, STONE); shell.face([[0, T, 0], [L, T, 0], [L / 2, ridge, 0]], SEA, [0, 0, 0]);
    trim.slab(0, L, -1.02, -0.92, 0, 0.06, STONE); ribs(trim, 0.05, L - 0.05, -0.92, (x) => Math.min(T, rise(x)), wins.map((h) => ({ ...h, from: h.from - 0.1, to: h.to + 0.1, y0: h.y0 - 0.15, y1: h.y1 + 0.15 })), RIB); trim.slab(0, L, T - 0.05, T + 0.08, 0, 0.07, SLATE); shakes(trim, T + 0.08, ridge - 0.1, (y) => [(y - T) / slope, L - (y - T) / slope], SEA, age, 58);
    windows(c, wins, win, L); windows(c, [under], small, L, false, 'work', 2.4); doorIn(c, cellar[0], 'half', SLATE, SLATE, room(0.2, L - 0.2, low, 2.4, 5, 'work', 77), 0.1, 0.03); }
  // the long sides, with the windows of the cellar in the foot
  for (const s of [-1, 1]) {
    L = s < 0 ? f.wall([-half, back], [-half, front], T) : f.wall([half, front], [half, back], T); const at = (x: number) => (s < 0 ? x : L - x), h = row([1.9, 4.7, 7.5, 11.3].map(at), 1, 0.35, 1.7), lower = row([5.2, 8.4, 11.6].map(at), 0.72, -1.55, -0.75);
    wallFace(shell, L, -0.35, T, h, PALE); wallFace(shell, L, low, -0.35, lower, STONE); quad(shell, 0, L, q.low - floor, low, 0, STONE); trim.slab(0, L, -0.42, -0.33, 0, 0.05, STONE); for (let x = 0.4; x < L; x += 0.42) if (!h.some((o) => x > o.from - 0.16 && x < o.to + 0.16)) trim.slab(x - 0.02, x + 0.02, -0.33, T, 0, 0.018, RIB); else { trim.slab(x - 0.02, x + 0.02, -0.33, 0.2, 0, 0.018, RIB); }
    windows(c, h, { ...win, sash: { across: 3, up: 2, slides: 'up' } }, L); windows(c, lower, small, L, false, 'work', 1.6); downpipe(c, s < 0 ? L - 0.25 : 0.25, Math.max(low, groundAt(shell.spot(0, 0, 0.3).x, shell.spot(0, 0, 0.3).z) - floor), T - 0.05, METAL);
  }
  L = f.wall([half, back], [-half, back], ridge); { const h = row([2.6, 9.4], 1, 0.35, 1.7); wallFace(shell, L, -0.35, T, h, PALE); quad(shell, 0, L, q.low - floor, -0.35, 0, STONE); shell.face([[0, T, 0], [L, T, 0], [L / 2, ridge, 0]], PALE, [0, 0, 0]); windows(c, h, win, L); }
  f.home(); saddle(c, { x0: -half, x1: half, z0: back, z1: front, eave: T, ridge, out: 0.8, ends: [0.5, 0.75] }, ROOF, SLATE); for (let i = 0; i < 5; i++) for (const s of [-1, 1]) { const x = s * (t.half + 0.7 + i * 0.95); if (Math.abs(x) < half + 0.6) trim.beam([x, T + slope * (half - Math.abs(x)) - 0.09, front], [x, T + slope * (half - Math.abs(x)) - 0.09, front + 0.72], 0.07, 0.13, SLATE); }
  shell.box(-2.4, 1.5, -3.6, 0.72, 4.9, 0.72, look('brick', 1, 0.62, 0.55)); trim.box(-2.4, 6.4, -3.6, 0.86, 0.12, 0.86, look('brick', 0.9, 0.55, 0.5));
  // the tower: battens round the door, shakes above, two pairs of louvers and the cross
  const sides_: [readonly [number, number], readonly [number, number], number][] = [[[-t.half, t.front], [t.half, t.front], 0], [[t.half, t.front], [t.half, t.back], 1], [[t.half, t.back], [-t.half, t.back], 2], [[-t.half, t.back], [-t.half, t.front], 3]], tilt = (t.ridge - t.eave) / t.half;
  const vents = (n: number, wide: number): Hole[] => (n === 0 ? [[5.2, 0.62, 0.95], [3.35, 0.62, 1.2]] : n === 2 ? [[5.1, 0.8, 0.9]] : [[4.95, 1.15, 0.95]]).map(([y, w, h]) => ({ from: wide / 2 - w / 2, to: wide / 2 + w / 2, y0: y, y1: y + h }));
  for (const [a, b, n] of sides_) {
    L = f.wall(a, b, n % 2 ? t.eave : t.ridge); const end = n % 2 ? t.eave : t.ridge, door: Hole = { from: L / 2 - 0.8, to: L / 2 + 0.8, y0: 0, y1: 2.05 }, top = (y: number): [number, number] => (n % 2 || y < t.eave ? [0, L] : [(y - t.eave) / tilt, L - (y - t.eave) / tilt]);
    if (!n) wallFace(shell, L, q.low - floor, t.skirt, [door], PALE); else quad(shell, 0, L, n === 2 ? T : q.low - floor, t.skirt, 0, PALE); quad(shell, 0, L, t.skirt, t.eave, 0, SEA); if (!(n % 2)) shell.face([[0, t.eave, 0], [L, t.eave, 0], [L / 2, t.ridge, 0]], SEA, [0, 0, 0]); shakes(trim, n === 2 ? ridge - 0.4 : t.skirt, end - (n % 2 ? 0 : 0.08), top, SEA, age, 600 + n, vents(n, L));
    for (const h of vents(n, L)) louver(c, L / 2, h.y0, h.to - h.from, h.y1 - h.y0, n ? SLATE : SEA); if (n) continue;
    ribs(trim, 0.05, L - 0.05, 0, () => t.skirt, [{ ...door, from: door.from - 0.08, to: door.to + 0.08, y1: t.skirt }], RIB); trim.slab(-0.03, L + 0.03, t.skirt - 0.04, t.skirt + 0.08, 0, 0.09, SEA);
    doorIn(c, door, 'planks', look('boards', 0.8, 0.82, 0.8), SLATE, null, 0.12, 0.03, true, BASE); trim.slab(door.from, door.to, 2.05, t.skirt - 0.04, 0, 0.02, BLACK); for (let i = 1; i < 14; i++) trim.slab(door.from + (i * 1.6) / 14 - 0.012, door.from + (i * 1.6) / 14 + 0.012, 2.07, t.skirt - 0.05, 0.02, 0.032, SLATE); for (const y of [2.14, 2.24]) trim.slab(door.from, door.to, y - 0.01, y + 0.01, 0.02, 0.034, SLATE);
    if (age > 0) boardsOver(trim, { ...door, y0: 0.5, y1: 1.75 }, dice(q.p[0].x, q.p[0].z, 'church door')); for (const x of [door.from - 0.36, door.to + 0.36]) wallLamp(c, x, 1.95);
    shell.slab(L / 2 - 0.09, L / 2 + 0.09, 2.95, 6.12, 0.07, 0.24, WOOD).slab(L / 2 - 1.1, L / 2 + 1.1, 5.06, 5.23, 0.1, 0.26, WOOD);
  }
  f.home(); saddle(c, { x0: -t.half, x1: t.half, z0: t.back, z1: t.front, eave: t.eave, ridge: t.ridge, out: 0.66, ends: [0.5, 0.6] }, ROOF, SLATE); for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const z = t.back + 0.3 + i * 0.75; trim.beam([s * t.half, t.eave - 0.08, z], [s * (t.half + 0.62), t.eave - 0.08 - tilt * 0.62, z], 0.07, 0.13, SLATE); }
  // the landing of blocks, the stairs along the front, the bed behind its wall
  const deep = q.low - floor - 0.2, block = (x0: number, x1: number, z0: number, z1: number, y1: number, l: Look, y0 = deep) => { const [w, d] = [x1 - x0, z1 - z0]; shell.box((x0 + x1) / 2, y0, (z0 + z1) / 2, w, y1 - y0, d, l); };
  block(landing.x0, landing.x1, front, landing.z1, -0.1, BLOCK); block(landing.x0 - 0.06, landing.x1 + 0.06, front, landing.z1 + 0.06, 0, BASE, -0.1);
  for (let i = 0; i < stairs.n; i++) { const x = landing.x0 - (i + 1) * stairs.run, y = -(i + 1) * stairs.rise; block(x, x + stairs.run + 0.02, t.front, landing.z1, y - 0.07, BLOCK); block(x - 0.03, x + stairs.run + 0.02, t.front, landing.z1 + 0.02, y, BASE, y - 0.07); }
  { const z = landing.z1 - 0.06, x = landing.x0, foot = -stairs.n * stairs.rise, end = x - stairs.n * stairs.run; pipes(c, [[landing.x1 - 0.06, 0, t.front + 0.1], [landing.x1 - 0.06, 0, z], [0.2, 0, z], [x, 0, z], [x - 1.8, foot * 0.5, z], [end, foot, z], [end - 0.45, foot, z]]); pipes(c, [[x, 0, t.front + 0.06], [x - 1.8, foot * 0.5, t.front + 0.06], [end, foot, t.front + 0.06]]); }
  { const e = 0.2, { x0, x1, z1, top } = bed; block(x0, x1, z1 - e, z1, top + 0.08, BLOCK); block(x1 - e, x1, landing.z1, z1 - e, top + 0.08, BLOCK); block(x0, x0 + e, landing.z1, z1 - e, top + 0.08, BLOCK); block(x0 + e, x1 - e, landing.z1, z1 - e, top - 0.06, look('planks', 0.24, 0.2, 0.16)); block(x0 - 0.02, x1 + 0.02, z1 - e - 0.03, z1 + 0.03, top + 0.12, shaded(BLOCK, 0.85), top + 0.04);
    const rnd = dice(base.x, base.z, 'bed'); for (let i = 0; i < 46; i++) { const x = x0 + 0.4 + rnd() * (x1 - x0 - 0.8), z = landing.z1 + 0.25 + rnd() * (z1 - landing.z1 - 0.7), r = rnd() * 6.3, h = 0.35 + rnd() * 0.45, y = top - 0.06, tone = 0.7 + rnd() * 0.5, lean = 0.12 + rnd() * 0.25; for (let b = 0; b < 4; b++) { const a = r + b * 1.6, dx = Math.cos(a), dz = Math.sin(a), w = 0.022, tip: V = [x + dx * lean, y + h * (0.75 + 0.1 * b), z + dz * lean], u: V[] = [[x - dz * w, y, z + dx * w], [x + dz * w, y, z - dx * w], tip], g = look('plain', 0.14 * tone, 0.2 * tone, 0.07 * tone); trim.face(u, g, undefined, [0, 1, 0]).face([u[1], u[0], u[2]], g, undefined, [0, 1, 0]); } } }
  // the case with the week's letters in it, on the front of the landing. Some have dropped off.
  for (const k of [shell, trim]) k.at(0, floor, landing.z1);
  { const x0 = -0.2, x1 = 0.95, y0 = -1.95, y1 = -0.45, m = (x0 + x1) / 2; shell.slab(x0, x1, y0, y1, 0, 0.1, SLATE); trim.slab(x0 + 0.09, x1 - 0.09, y0 + 0.09, y1 - 0.09, 0.1, 0.105, BLACK).slab(x0 - 0.08, x1 + 0.08, y1, y1 + 0.24, 0, 0.13, look('paint', 0.62, 0.5, 0.2)).face([[x0 - 0.08, y1 + 0.24, 0.13], [x1 + 0.08, y1 + 0.24, 0.13], [m, y1 + 0.42, 0.13]], look('paint', 0.18, 0.4, 0.56)); writing(c, 'CHURCH', m, y1 + 0.12, 0.14, 0.14, 0.134, look('paint', 0.07, 0.08, 0.1)); const lost = (s: string, n: number) => [...s].map((ch, i) => (happened(age, luck(base.x + i, base.z + n, 'letter'), 0.45) ? ' ' : ch)).join(''); ['COME IN', 'ALL ARE', 'WELCOME'].forEach((s, n) => writing(c, lost(s, n), m, y1 - 0.32 - n * 0.24, 0.12, 0.118, 0.108, look('paint', 1, 1, 0.95))); }
  f.home(); const winters = since(age, 0.3); if (winters > 0) { const n = Math.hypot(1, slope); bare(trim, [-3.7, ridge - 3.7 * slope, 1.2], [0, 0, 1], [1 / n, slope / n, 0], 0.4 + 0.6 * winters, 581); bare(trim, [3.9, ridge - 3.9 * slope, -5], [0, 0, 1], [-1 / n, slope / n, 0], 0.4 + 0.5 * winters, 582); }
  f.done();
}
