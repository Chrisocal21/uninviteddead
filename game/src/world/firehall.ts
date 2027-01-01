/**
 * What makes the fire station look like one, from the street and from the end of it: the high hall beside the low office, two doors for engines, the tower the hoses dried in with the siren on top,
 * the bell, the flag pole and the ramp. Poured concrete, as such towns built after their wooden streets had burned. It follows no real station and says no real name. The rules are in `station.ts`.
 */
import { mulberry32 } from '../land/util/rng';
import { look } from '../build/skins';
import { casing, louver, quad, shaded, sides, wallFace, windowIn, type Crew, type Pair, type V, type WindowLook } from './facade';
import { disc } from './fittings';
import { lid, tube } from './goods';
import type { Hole, Inside } from './inside';
import type { Kit, Look } from './kit';
import { BELL, POLE, RAMP, STEPS, cheeksOf, rampHeight, stepsOf } from './station';

/** Where the hall begins along the front, how high its walls go over the floor, and the step in the middle of its front. */
const HALL = { from: 8.6, high: 6.35, step: { from: 11.4, to: 20, up: 0.6 } };
/** The tower stands where the office meets the hall and reaches the ground in front of both. */
const TOWER = { x0: 6.8, x1: 9.1, front: 0.16, back: -2.2, high: 11.7 };
const CAST = look('concrete', 0.98, 0.93, 0.83), GONE = look('paint', 0.74, 0.71, 0.62), GONE_EDGE = look('plain', 0.12, 0.11, 0.095), DULL = shaded(CAST, 0.84), JOINT = look('concrete', 0.4, 0.37, 0.33), FELT = look('bitumen', 0.85), RED = look('paint', 0.5, 0.115, 0.075), RUST = look('steel', 0.36, 0.19, 0.11, 0.8), IRON = look('plain', 0.07, 0.07, 0.072, 0.5), POLED = look('steel', 0.62, 0.62, 0.6, 0.5);
const WHITE = look('paint', 0.86, 0.83, 0.74), GLOBE = look('plain', 0.42, 0.03, 0.025, 0.2), BRONZE = look('plain', 0.2, 0.17, 0.085, 0.45), YELLOW = look('paint', 0.72, 0.52, 0.13), GRIME = look('plain', 0.2, 0.21, 0.19, 0.5), BLACK = look('plain', 0.03, 0.03, 0.03), HORN = look('paint', 0.4, 0.13, 0.09);

// Everything above is how it was when it was new, and every shape here can be drawn clean. What the eighteen years did is put on top of it, in these few functions.
/** Paint the sun has bleached: paler, grayer, and a little darker. */
const faded = (l: Look, k = 1): Look => { const [r, g, b] = l.tint ?? [1, 1, 1], gray = r * 0.3 + g * 0.6 + b * 0.1; return { ...l, tint: [r, g, b].map((v) => v * (1 - 0.56 * k) + gray * 0.4 * k) as V }; };
const MOSS = look('carpet', 0.075, 0.1, 0.03), EATEN = look('steel', 0.13, 0.055, 0.03, 0.95), RUN = look('concrete', 0.5, 0.33, 0.2);
/** Rust that eats its way up from the foot of something painted: a ragged edge along it, facing +z. */
function eaten(k: Kit, a: number, b: number, foot: number, high: number, z: number, rnd: () => number) {
  const n = Math.max(3, Math.round((b - a) / 0.15)); let was = high * rnd(); for (let i = 0; i < n; i++) { const now = rnd() < 0.24 ? high * (0.7 + rnd() * 0.5) : high * rnd() * 0.55, u = a + ((b - a) * i) / n, v = a + ((b - a) * (i + 1)) / n; k.face([[u, foot, z], [v, foot, z], [v, foot + now + 0.012, z], [u, foot + was + 0.012, z]], shaded(EATEN, 0.75 + rnd() * 0.5)); was = now; }
}
/** Cushions of moss along the edge of a ledge at `y`, that runs from here to there and sticks out to `z`. */
function mossy(k: Kit, a: number, b: number, y: number, z: number, rnd: () => number) { for (let x = a + rnd() * 0.5; x < b - 0.2; ) { const l = 0.18 + rnd() * 0.75, to = Math.min(b, x + l); if (rnd() < 0.62) { const h = 0.014 + rnd() * 0.03, back = z - 0.07 - rnd() * 0.08; k.face([[x, y, z + 0.006], [to, y - rnd() * 0.05, z + 0.006], [to - 0.04, y + h, z - 0.02], [x + 0.04, y + h, z - 0.02]], shaded(MOSS, 0.7 + rnd() * 0.5)).face([[x + 0.04, y + h, z - 0.02], [to - 0.04, y + h, z - 0.02], [to - 0.06, y + 0.004, back], [x + 0.06, y + 0.004, back]], shaded(MOSS, 0.8 + rnd() * 0.5)); } x = to + rnd() * 0.3; } }
/** Rust that ran out of a bolt or a bar, down the wall from `y`. */
const run = (k: Kit, x: number, y: number, h: number, w: number, z = 0.005) => k.face([[x - w * 0.3, y - h, z], [x + w * 0.3, y - h, z], [x + w, y, z], [x - w, y, z]], RUN);

/** Block letters: each a few bars, as parts of its width and height. */
const BARS: Record<string, [number, number, number, number][]> = {
  F: [[0, 0.26, 0, 1], [0.26, 1, 0.82, 1], [0.26, 0.82, 0.42, 0.6]], I: [[0.37, 0.63, 0, 1]], R: [[0, 0.26, 0, 1], [0.26, 0.9, 0.82, 1], [0.26, 0.9, 0.42, 0.6], [0.74, 1, 0.55, 0.88], [0.7, 0.98, 0, 0.42]], E: [[0, 0.26, 0, 1], [0.26, 1, 0.82, 1], [0.26, 0.84, 0.41, 0.59], [0.26, 1, 0, 0.18]],
  H: [[0, 0.26, 0, 1], [0.74, 1, 0, 1], [0.26, 0.74, 0.41, 0.59]], A: [[0, 0.26, 0, 0.9], [0.74, 1, 0, 0.9], [0.1, 0.9, 0.82, 1], [0.26, 0.74, 0.34, 0.5]], L: [[0, 0.26, 0, 1], [0.26, 1, 0, 0.18]],
  1: [[0.4, 0.66, 0, 1], [0.2, 0.4, 0.72, 0.88], [0.2, 0.86, 0, 0.14]], 2: [[0.05, 0.95, 0.85, 1], [0.7, 0.95, 0.5, 0.85], [0.05, 0.95, 0.42, 0.57], [0.05, 0.3, 0.14, 0.42], [0.05, 0.95, 0, 0.15]],
};
/** `n`: which letter came loose, from 0. `turn`: how far it swung round the one bolt that still holds it, at its top (radians, to the left). `lean`: how far it stands off the wall for each metre it hangs down. */
type Loose = { n: number; turn: number; lean: number };
function letters(k: Kit, text: string, x: number, y: number, w: number, h: number, gap: number, z: number, t: number, l: Look, loose?: Loose) {
  let at = x - (text.length * (w + gap) - gap) / 2; for (const [n, c] of [...text].entries()) {
    const bars = (BARS[c] ?? []).map(([a, b, u, v]) => [at + a * w, at + b * w, y + u * h, y + v * h] as const); if (loose?.n === n) hanging(k, bars, [at + 0.13 * w, y + 0.93 * h], z, t, l, loose); else for (const b of bars) k.slab(...b, z, z + t, l); at += w + gap;
  }
}
/** A letter that hangs by its last bolt, and the mark it left: clean wall, a dark edge round it, and the holes of the bolts that broke. */
function hanging(k: Kit, bars: (readonly [number, number, number, number])[], [px, py]: [number, number], z: number, t: number, l: Look, { turn, lean }: Loose) {
  const e = 0.02, c = Math.cos(turn), s = Math.sin(turn), p = (x: number, y: number, d: number): V => { const dy = (x - px) * s + (y - py) * c; return [px + (x - px) * c - (y - py) * s, py + dy, z + 0.02 + Math.max(0, -dy) * lean + d]; };
  for (const [x0, x1, y0, y1] of bars) quad(k, x0 - e, x1 + e, y0 - e, y1 + e, z + 0.006, GONE_EDGE); for (const [x0, x1, y0, y1] of bars) quad(k, x0, x1, y0, y1, z + 0.01, GONE);
  for (const [x0, x1, y0, y1] of bars) { for (const [x, y] of [[(x0 + x1) / 2, y1 - 0.09], [(x0 + x1) / 2, y0 + 0.09]]) quad(k, x - 0.018, x + 0.018, y - 0.018, y + 0.018, z + 0.014, BLACK); const q = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]] as const; k.face(q.map(([a, b]) => p(a, b, t)), l); q.forEach(([a, b], i) => { const [m, n] = q[(i + 1) % 4]; k.face([p(a, b, 0), p(m, n, 0), p(m, n, t), p(a, b, t)], l); }); }
  k.beam([px, py, z], [px, py, z + 0.02 + t + 0.03], 0.05, 0.05, IRON);
}

/** The two doors for engines: boards across, and two rows of small panes you can see through. `HINGE`: how far they stand back in the wall, and how thick they are (m). */
const ROWS = 5, PANES = 6, HINGE = { back: 0.1, thick: 0.045 };
/** The panes of a door, from the left end of its wall. */
export function panesOf({ from, to, y0, y1 }: Hole): Hole[] {
  const high = (y1 - y0) / ROWS, w = (to - from - 0.16) / PANES; return [2, 3].flatMap((r) => Array.from({ length: PANES }, (_, i) => ({ from: from + 0.08 + i * w + 0.045, to: from + 0.08 + (i + 1) * w - 0.045, y0: y0 + r * high + 0.075, y1: y0 + (r + 1) * high - 0.075 })));
}
/** One side of a door at `z`, facing +z in the frame it is drawn in. `up`: so far it stands open. What of it is over the opening then lies under the ceiling. */
function leaf(shell: Kit, trim: Kit, h: Hole, z: number, l: Look, rnd: () => number, up = 0) {
  const high = (h.y1 - h.y0) / ROWS, all = panesOf(h).map((p) => ({ ...p, y0: p.y0 + up, y1: p.y1 + up })).filter((p) => p.y1 < h.y1), dark = shaded(l, 0.45), old = mulberry32(Math.round(h.from * 97) + 5), was = l;
  for (let r = 0; r < ROWS; r++) {
    l = shaded(was, 0.84 + old() * 0.26); // each board bleached in its own way
    const y0 = h.y0 + r * high + up, y1 = y0 + high; if (y1 > h.y1 + 0.02) break; const row = all.filter((p) => p.y0 > y0 && p.y1 < y1);
    if (row.length) { quad(shell, h.from, h.to, y0, row[0].y0, z, l, [0, 0, 0]); quad(shell, h.from, h.to, row[0].y1, y1, z, l, [0, 0, 0]); let at = h.from; for (const p of row) { quad(shell, at, p.from, p.y0, p.y1, z, l, [0, 0, 0]); at = p.to; } quad(shell, at, h.to, row[0].y0, row[0].y1, z, l, [0, 0, 0]); }
    else { quad(shell, h.from, h.to, y0, y1, z, l, [0, 0, 0]); const w = (h.to - h.from - 0.16) / (PANES / 2); for (let i = 0; i < PANES / 2; i++) { const a = h.from + 0.08 + i * w + 0.06, b = a + w - 0.12; quad(trim, a, b, y0 + 0.09, y0 + 0.102, z + 0.002, dark); quad(trim, a, b, y1 - 0.102, y1 - 0.09, z + 0.002, dark); quad(trim, a, a + 0.012, y0 + 0.09, y1 - 0.09, z + 0.002, dark); quad(trim, b - 0.012, b, y0 + 0.09, y1 - 0.09, z + 0.002, dark); } }
    if (r) quad(trim, h.from, h.to, y0 - 0.008, y0 + 0.008, z + 0.003, dark);
  }
  // eighteen years without a cloth: some panes are too dirty to see through
  for (const p of all) { sides(trim, p, z, z - HINGE.thick / 2, dark); if (rnd() < 0.3) quad(trim, p.from, p.to, p.y0, p.y1, z - 0.015, shaded(GRIME, 0.7 + rnd() * 0.6)); }
}
/** A door from the street. */
export function bayDoor({ shell, trim }: Pair, h: Hole, seed: number, up = 0) {
  sides(trim, h, 0, -0.22, DULL, null); leaf(shell, trim, h, -HINGE.back, faded(RED), mulberry32(seed), up); const m = (h.from + h.to) / 2, foot = h.y0 + up, z = -HINGE.back, rnd = mulberry32(seed ^ 0x71);
  eaten(trim, h.from, h.to, foot + 0.05, 0.2, z + 0.004, rnd); for (const y of [1, 2, 3, 4].map((r) => h.y0 + (r * (h.y1 - h.y0)) / ROWS + up)) if (y < h.y1 - 0.1) { const a = h.from + rnd() * 1.6, b = Math.min(h.to, a + 0.7 + rnd() * 1.6); eaten(trim, a, b, y + 0.009, 0.05, z + 0.004, rnd); }
  shell.face([[h.from, 0, 0], [h.to, 0, 0], [h.to, 0, -0.22], [h.from, 0, -0.22]], DULL);
  trim.slab(m - 0.1, m + 0.1, foot + 0.55, foot + 0.59, z, z + 0.05, IRON).slab(h.from, h.to, foot, foot + 0.05, z, z + 0.02, IRON); if (up) shell.face([[h.from, foot, z - HINGE.thick], [h.to, foot, z - HINGE.thick], [h.to, foot, z], [h.from, foot, z]], shaded(faded(RED), 0.5));
}
/** The same door from the hall, in the frame of that wall, whose face is at 0. `high`: up to the ceiling. */
export function bayInside(shell: Kit, trim: Kit, h: Hole, high: number, seed: number, up = 0) {
  const back = shaded(faded(RED, 0.7), 0.8); leaf(shell, trim, h, HINGE.back + HINGE.thick - 0.22, back, mulberry32(seed), up);
  if (up) { // the upper half of it lies on its rails under the ceiling
    const y = h.y1 + 0.06, flat = (a: number, b: number, u: number, v: number, at: number, l: Look) => shell.face([[a, at, u], [b, at, u], [b, at, v], [a, at, v]], l); flat(h.from, h.to, 0.12, 0.12 + up, y, back);
    for (const p of panesOf(h)) if (p.y0 + up > h.y1) flat(p.from, p.to, 0.12 + p.y0 + up - h.y1, 0.12 + p.y1 + up - h.y1, y - 0.004, GRIME);
    for (const x of [h.from - 0.04, h.to + 0.04]) { shell.beam([x, y, 0.05], [x, y, 0.4 + up], 0.05, 0.07, RUST); shell.beam([x, y, 0.3 + up], [x, high, 0.3 + up], 0.03, 0.03, RUST); }
  }
  for (const x of [h.from - 0.07, h.to - 0.01]) shell.slab(x, x + 0.08, 0, Math.min(high, h.y1 + 0.3), 0, 0.07, RUST); // the rails it runs in
}

/** Somebody nailed boards across the first door, left and right of the engine and over its hood. Nothing gets through there, neither in nor out. */
export function barred(k: Kit, h: Hole, up: number, seed: number) {
  const rnd = mulberry32(seed ^ 0xb4), wood = look('wood', 0.62, 0.54, 0.43), half = 1.12, x = (h.from + h.to) / 2, put = (a: number, b: number, y: number) => { const t = (rnd() - 0.5) * 0.07, l = shaded(wood, 0.8 + rnd() * 0.35); k.beam([a, y - t, -0.15], [b, y + t, -0.15], 0.03, 0.17 + rnd() * 0.05, l); };
  for (const [a, b] of [[h.from, x - half], [x + half, h.to]]) { for (let y = 0.16; y < up - 0.4; y += 0.27 + rnd() * 0.06) put(a, b, y); k.beam([(a + b) / 2, 0, -0.18], [(a + b) / 2 + 0.03, up + 0.1, -0.18], 0.09, 0.04, shaded(wood, 0.7)); }
  put(h.from, h.to, 1.72);
}

/** The front from the top of the ground floor up, and what hangs on it. In the frame of the front, whose left end is at 0 and whose floor is at 0. */
export function fireFront({ shell, trim }: Crew, L: number, T: number, door: Hole, doors: Hole[], seed: number) {
  const { from, high: H, step: s } = HALL, up = H + s.up; shell.top = trim.top = H;
  // the high wall, with its step
  quad(shell, from, L, T, H, 0, CAST, [0, 0, 0]); quad(shell, s.from, s.to, H, up, 0, CAST, [0, 0, 0]);
  for (const [x, w] of [[s.from, -1], [s.to, 1]] as const) shell.face(w < 0 ? [[x, H, -0.3], [x, H, 0], [x, up, 0], [x, up, -0.3]] : [[x, H, 0], [x, H, -0.3], [x, up, -0.3], [x, up, 0]], CAST);
  shell.face([[s.to, H - 0.4, -0.3], [s.from, H - 0.4, -0.3], [s.from, up, -0.3], [s.to, up, -0.3]], DULL);
  for (const [a, b, y] of [[from - 0.04, s.from - 0.05, H], [s.from - 0.05, s.to + 0.05, up], [s.to + 0.05, L + 0.05, H]]) shell.slab(a, b, y, y + 0.13, -0.34, 0.09, DULL);
  // the office keeps its low roof behind a plain edge
  shell.slab(0, TOWER.x0, T, T + 0.42, -0.26, 0, CAST).slab(-0.04, TOWER.x0, T + 0.42, T + 0.53, -0.3, 0.07, DULL);
  // piers beside the doors, a band over them all, and the seams between one day's pour and the next
  const mid = (doors[0].to + doors[1].from) / 2; for (const [a, b] of [[mid - 0.42, mid + 0.42], [doors[1].to + 0.12, doors[1].to + 0.72], [L - 0.62, L + 0.02]]) shell.slab(a, b, -0.9, T - 0.2, 0, 0.13, CAST).slab(a - 0.05, b + 0.05, -0.9, 0.22, 0, 0.18, DULL).slab(a - 0.04, b + 0.04, T - 0.42, T - 0.2, 0, 0.17, DULL);
  shell.slab(TOWER.x1, L + 0.04, T - 0.2, T + 0.06, 0, 0.15, DULL).slab(0, TOWER.x0, T - 0.1, T + 0.06, 0, 0.1, DULL);
  for (const [a, b, y] of [[from, L, 5.62], [0, TOWER.x0, 1.05], [0, TOWER.x0, 2.72], [doors[1].to + 0.72, L - 0.62, 1.05], [doors[1].to + 0.72, L - 0.62, 2.35]]) quad(trim, a, b, y, y + 0.014, 0.004, JOINT);
  // what it says, in painted letters bolted to the wall. The last one hangs by one bolt
  letters(shell, 'FIRE', (s.from + s.to) / 2 - 2.05, T + 0.36, 0.66, 0.98, 0.22, 0, 0.075, faded(RED, 0.6)); letters(shell, 'HALL', (s.from + s.to) / 2 + 2.05, T + 0.36, 0.66, 0.98, 0.22, 0, 0.075, faded(RED, 0.6), { n: 3, turn: -0.56, lean: 0.1 });
  doors.forEach((h, i) => { const x = (h.from + h.to) / 2; shell.slab(h.from - 0.12, h.to + 0.12, h.y1, h.y1 + 0.16, 0, 0.07, DULL); disc(trim, x, h.y1 + 0.53, 0.012, 0.36, RED, 18); disc(trim, x, h.y1 + 0.53, 0.016, 0.31, WHITE, 18); letters(trim, String(i + 1), x, h.y1 + 0.34, 0.26, 0.38, 0, 0.016, 0.008, RED); });
  // red lamps: by the office door and between the engines
  for (const [x, y, z] of [[door.to + 0.5, 2.3, 0], [mid, 3.05, 0.13]]) redLamp(trim, x, y, z);
  // rust that ran out of the wall
  const rnd = mulberry32(seed ^ 0x51); for (let i = 0; i < 7; i++) run(trim, from + 1 + rnd() * (L - from - 2), [T - 0.2, 5.62, H][Math.floor(rnd() * 3)], 0.3 + rnd() * 0.7, 0.02 + rnd() * 0.04);
  for (let i = 0; i < 8; i++) for (const w of [-0.2, 0.2]) if (rnd() < 0.75) run(trim, (s.from + s.to) / 2 + (i < 4 ? -2.05 : 2.05) + ((i % 4) - 1.5) * 0.88 + w, T + 0.36, 0.14 + rnd() * 0.5, 0.012 + rnd() * 0.02); // and out of the bolts of the letters
  mossy(trim, TOWER.x1, L, T + 0.06, 0.15, rnd); mossy(trim, 0, TOWER.x0, T + 0.53, 0.07, rnd); mossy(trim, s.from, s.to, up + 0.13, 0.09, rnd); for (const [a, b] of [[mid - 0.47, mid + 0.47], [L - 0.67, L]]) mossy(trim, a, b, 0.22, 0.18, rnd);
}
function redLamp(k: Kit, x: number, y: number, z: number) {
  k.slab(x - 0.06, x + 0.06, y - 0.05, y + 0.12, z, z + 0.03, IRON).beam([x, y + 0.04, z], [x, y - 0.02, z + 0.22], 0.03, 0.03, IRON); tube(k, x, y - 0.03, z + 0.22, 0.06, 0.09, 0.05, IRON); tube(k, x, y + 0.02, z + 0.22, 0.1, 0.135, 0.09, GLOBE); tube(k, x, y + 0.11, z + 0.22, 0.135, 0.09, 0.1, GLOBE); tube(k, x, y + 0.21, z + 0.22, 0.1, 0.02, 0.05, IRON);
}

/** Turns to one side of something square: 0 its front, 1 its right side as you stand before it, 2 its back, 3 its left. How long that side is. */
function turnTo(c: Crew, s: Inside, yaw: number, b: { x0: number; x1: number; front: number; back: number }, n: number): number {
  const [x, z] = [[b.x0, b.front], [b.x1, b.front], [b.x1, b.back], [b.x0, b.back]][n], p = s.at(x, -z); for (const k of [c.shell, c.trim, c.panes]) k.at(p.x, s.floor, p.z, yaw + (n * Math.PI) / 2); return n % 2 ? b.front - b.back : b.x1 - b.x0;
}
const STEEL_WINDOW: WindowLook = { deep: 0.12, lining: shaded(CAST, 0.7), sill: DULL, frame: look('paint', 0.3, 0.3, 0.28), sash: { across: 4, up: 3, slides: null }, round: 'none', trim: DULL };
/** All that stands up over the roof: the rest of the hall, the tower and its siren. `yaw`: which way the front looks. */
export function fireTop(c: Crew, s: Inside, yaw: number, seed: number) {
  const { shell, trim } = c, T = s.top, { from, high: H } = HALL, block = { x0: from, x1: s.W, front: 0, back: -s.D }, rnd = mulberry32(seed ^ 0x9e);
  for (const n of [1, 2, 3]) {
    const L = turnTo(c, s, yaw, block, n), low = n === 3 ? T - 0.5 : T, wins: Hole[] = n === 2 ? [] : (n === 1 ? [3.2, 6.9, 10.6] : [4.4, 8.4]).map((x) => ({ from: x - 0.75, to: x + 0.75, y0: 4.75, y1: 5.65 })); shell.top = trim.top = H;
    wallFace(shell, L, low, H, wins, DULL); for (const h of wins) { windowIn(c, h, STEEL_WINDOW, { x0: 0.2, x1: L - 0.2, y0: 0, y1: H - 0.5, deep: 9, kind: 'work', luck: Math.floor(rnd() * 1023) }, 0, rnd); trim.slab(h.from - 0.1, h.to + 0.1, h.y0 - 0.09, h.y0, 0, 0.08, DULL); }
    shell.slab(-0.05, L + 0.05, H, H + 0.13, -0.3, 0.06, DULL); shell.face([[L, H - 0.4, -0.22], [0, H - 0.4, -0.22], [0, H, -0.22], [L, H, -0.22]], shaded(CAST, 0.7));
  }
  turnTo(c, s, yaw, block, 0); shell.top = trim.top = null; shell.face([[from, H - 0.35, 0], [s.W, H - 0.35, 0], [s.W, H - 0.35, -s.D], [from, H - 0.35, -s.D]], FELT);
  tower(c, s, yaw);
}
function tower(c: Crew, s: Inside, yaw: number) {
  const { shell, trim } = c, { x0, x1, front, back, high } = TOWER, T = s.top; shell.top = trim.top = high;
  for (let n = 0; n < 4; n++) {
    const L = turnTo(c, s, yaw, TOWER, n); quad(shell, 0, L, n ? T - 0.5 : -0.95, high, 0, n ? DULL : CAST, [0, 0, 0]);
    for (const a of [0, L - 0.3]) shell.slab(a, a + 0.3, n ? T - 0.5 : -0.95, high, 0, 0.06, n ? DULL : CAST); // its corners stand out a little
    for (const y of [6.1, 8.35]) quad(trim, 0.3, L - 0.3, y, y + 0.016, 0.004, JOINT);
    shell.slab(-0.06, L + 0.06, 8.75, 8.95, 0, 0.12, DULL); louver(c, L / 2, 9.35, L - 1, 1.75, look('paint', 0.42, 0.38, 0.32));
    if (n === 0 || n === 1) for (const y of n ? [6.9] : [5.1, 7]) { const h: Hole = { from: L / 2 - 0.16, to: L / 2 + 0.16, y0: y, y1: y + 1.05 }; quad(trim, h.from, h.to, h.y0, h.y1, 0.006, BLACK); casing(trim, h, 0.07, 0.04, DULL, true); }
  }
  turnTo(c, s, yaw, { x0: 0, x1: s.W, front: 0, back: -s.D }, 0); shell.top = trim.top = null; const x = (x0 + x1) / 2, z = (front + back) / 2, w = x1 - x0;
  shell.box(x, high, z, w + 0.44, 0.2, w + 0.5, DULL).box(x, high + 0.2, z, w + 0.16, 0.12, w + 0.2, CAST); siren(shell, x, high + 0.32, z);
}
/** An old electric siren on its frame: a round head with slots, a motor, and another head below. It has not turned for eighteen years. */
function siren(k: Kit, x: number, y: number, z: number) {
  const leg = 0.52, up = 0.85; for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) k.beam([x + u * leg, y, z + v * leg], [x + u * leg * 0.55, y + up, z + v * leg * 0.55], 0.07, 0.07, RUST);
  for (const [u, v, a, b] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]]) k.beam([x + u * leg * 0.8, y + up * 0.45, z + v * leg * 0.8], [x + a * leg * 0.8, y + up * 0.45, z + b * leg * 0.8], 0.045, 0.045, RUST);
  const b = y + up; k.box(x, b, z, 0.72, 0.06, 0.72, RUST); const part = (r0: number, r1: number, h: number, l: Look, v: number) => { tube(k, x, v, z, r0, r1, h, l); return v + h; };
  let v = part(0.36, 0.52, 0.14, HORN, b + 0.06); const slots = (at: number) => { for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4, r = 0.485, p = (t: number, h: number): V => [x + Math.sin(a + t) * r, h, z + Math.cos(a + t) * r]; k.face([p(-0.13, at + 0.06), p(0.13, at + 0.06), p(0.13, at + 0.26), p(-0.13, at + 0.26)], BLACK); } };
  slots(v); v = part(0.47, 0.47, 0.32, HORN, v); lid(k, x, v, z, 0.47, HORN); v = part(0.24, 0.24, 0.34, RUST, v); slots(v); v = part(0.47, 0.47, 0.32, HORN, v); v = part(0.6, 0.62, 0.05, HORN, v); part(0.62, 0.05, 0.24, HORN, v);
}

/** What stands and lies in front: the ramp with what is left of its yellow lines, the bell and the flag pole. In the frame of the front. */
export function fireYard({ shell, trim }: Pair, s: Inside, groundAt: (x: number, z: number) => number, seed: number) {
  const { from, to, out, side } = RAMP, xs = [from - side, from, 11.9, 14.6, 17.3, to, to + side], ds = [0, 0.13, 0.26, 0.4, 0.55, 0.7, 0.85, 1].map((t) => t * out), y = (x: number, d: number) => rampHeight(s, groundAt, x, d), at = (x: number, d: number, up = 0): V => [x, y(x, d) + up, d], rnd = mulberry32(seed ^ 0x3d);
  for (let i = 1; i < xs.length; i++) for (let j = 1; j < ds.length; j++) { const [a, b, u, v] = [xs[i - 1], xs[i], ds[j - 1], ds[j]], l = shaded(CAST, 0.62 + rnd() * 0.1); shell.face([at(a, v), at(b, v), at(b, u)], l, [0, 0, 0]).face([at(a, v), at(b, u), at(a, u)], l, [0, 0, 0]); }
  /** A stripe on the ramp, a little over it, in short pieces: some are worn away. */
  const stripe = (a: V, b: V, w: number, l: Look, worn: number) => { const n = Math.ceil(Math.hypot(b[0] - a[0], b[2] - a[2]) / 0.8), dx = b[0] - a[0], dz = b[2] - a[2], len = Math.hypot(dx, dz), px = (-dz / len) * (w / 2), pz = (dx / len) * (w / 2); for (let i = 0; i < n; i++) { if (rnd() < worn) continue; const p = (t: number, g: number) => at(a[0] + dx * t + px * g, a[2] + dz * t + pz * g, 0.014), q = [p(i / n, -1), p((i + 1) / n, -1), p((i + 1) / n, 1), p(i / n, 1)], up = (q[1][2] - q[0][2]) * (q[3][0] - q[0][0]) - (q[1][0] - q[0][0]) * (q[3][2] - q[0][2]); trim.face(up > 0 ? q : q.reverse(), shaded(l, 0.75 + rnd() * 0.3)); } };
  for (const x of xs.slice(1, -1)) stripe([x, 0, 0], [x, 0, out], 0.025, JOINT, 0); for (const d of ds.slice(1, -1)) stripe([from, 0, d], [to, 0, d], 0.025, JOINT, 0);
  for (const h of [s.roll, s.roll2]) if (h) { for (const x of [h.from + 0.45, h.to - 0.45]) stripe([x, 0, 0.25], [x, 0, out - 0.15], 0.13, YELLOW, 0.16); for (let x = h.from + 0.45; x < h.to - 1.2; x += 0.62) stripe([x, 0, out - 0.3], [x + 0.9, 0, out - 1.5], 0.12, YELLOW, 0.3); }
  behind(shell, s, groundAt);
  bell(shell, trim, BELL.x, at0(s, groundAt, BELL), BELL.out); pole(shell, trim, POLE.x, at0(s, groundAt, POLE), POLE.out);
}
/** The steps down at the back, each a block that reaches into the ground, and the walls beside them. In the frame of the front, so the back lies at -D. */
function behind(k: Kit, s: Inside, groundAt: (x: number, z: number) => number) {
  const st = stepsOf(s, groundAt); if (!st) return; const { x0, x1, n } = st, { land, run, rise } = STEPS, low = -n * rise - 0.9, block = (a: number, b: number, from: number, to: number, top: number, l: Look) => k.box((a + b) / 2, low, -s.D - (from + to) / 2, b - a, top - low, to - from, l);
  block(x0, x1, 0, land, -0.02, DULL); for (let i = 1; i <= n; i++) block(x0, x1, land + (i - 1) * run, land + i * run, -0.02 - i * rise + rise * 0.5, shaded(CAST, i % 2 ? 0.72 : 0.78));
  for (const c of cheeksOf(st)) { block(c.x0, c.x1, c.from, c.to, c.top - 0.07, CAST); k.box((c.x0 + c.x1) / 2, c.top - 0.07, -s.D - (c.from + c.to) / 2, c.x1 - c.x0 + 0.08, 0.07, c.to - c.from + 0.04, DULL); }
}
const at0 = (s: Inside, groundAt: (x: number, z: number) => number, { x, out }: { x: number; out: number }) => { const p = s.at(x, -out); return groundAt(p.x, p.z) - s.floor; };
function bell(k: Kit, trim: Kit, x: number, y: number, z: number) {
  k.box(x, y - 0.3, z, 0.6, 0.62, 0.6, DULL).box(x, y + 0.32, z, 0.42, 0.62, 0.42, CAST).box(x, y + 0.94, z, 0.54, 0.09, 0.54, DULL); const b = y + 1.03;
  for (const g of [-1, 1]) k.beam([x + g * 0.33, b - 0.06, z], [x + g * 0.33, b + 0.7, z], 0.06, 0.07, IRON); k.beam([x - 0.4, b + 0.66, z], [x + 0.4, b + 0.66, z], 0.07, 0.08, IRON);
  let v = b + 0.1; for (const [r0, r1, h] of [[0.3, 0.275, 0.04], [0.275, 0.2, 0.14], [0.2, 0.165, 0.2], [0.165, 0.07, 0.1]]) { tube(k, x, v, z, r0, r1, h, BRONZE); v += h; } trim.beam([x, v, z], [x, b + 0.66, z], 0.05, 0.05, IRON).beam([x, b + 0.02, z], [x, b + 0.2, z], 0.05, 0.05, IRON).beam([x + 0.4, b + 0.66, z], [x + 0.52, b + 0.3, z + 0.02], 0.03, 0.03, IRON);
}
/** The rope is still there, and a rag where the flag was. */
function pole(k: Kit, trim: Kit, x: number, y: number, z: number) {
  const h = POLE.high; k.box(x, y - 0.3, z, 0.5, 0.42, 0.5, DULL); tube(k, x, y + 0.12, z, 0.062, 0.05, h * 0.5, POLED); tube(k, x, y + 0.12 + h * 0.5, z, 0.05, 0.03, h * 0.5 - 0.12, POLED); tube(k, x, y + h, z, 0.05, 0.07, 0.06, BRONZE); tube(k, x, y + h + 0.06, z, 0.07, 0.01, 0.07, BRONZE);
  trim.beam([x + 0.09, y + 1.1, z], [x + 0.06, y + h - 0.1, z], 0.012, 0.012, look('cloth', 0.6, 0.57, 0.5)); const l = look('cloth', 0.5, 0.47, 0.42), t = y + h - 0.3, p: V[] = [[x + 0.06, t - 0.75, z], [x + 0.24, t - 1.05, z + 0.1], [x + 0.33, t - 0.62, z + 0.05], [x + 0.5, t - 0.7, z - 0.06], [x + 0.38, t - 0.12, z + 0.04], [x + 0.06, t, z]];
  for (const f of [[p[0], p[1], p[2], p[5]], [p[2], p[3], p[4], p[5]]]) k.face(f, l).face([...f].reverse(), shaded(l, 0.7));
}
