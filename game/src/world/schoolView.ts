/** Draws the school over the street, and the stand, the goals and the scoreboard on its field (`school.ts` says where). All of it goes into the town's own meshes. */
import { mulberry32 } from '../land/util/rng';
import { town } from './age';
import { boardsOver, doorIn, downpipe, louver, quad, shaded, wallFace, windowIn, type Crew, type V, type WindowLook } from './facade';
import { look } from './fronts';
import type { Behind } from './panes';
import { BOARD, GOALS_, ROWS, SCHOOL, STAND, floorOf } from './school';

type Hole = Parameters<typeof wallFace>[4][number];
type PairAt = (x: number, z: number) => Crew;
type Land = (x: number, z: number) => number;
const RAW = look('concrete', 0.8, 0.8, 0.76), PALE = look('concrete', 1, 1, 0.96), EDGE = look('stucco', 0.52, 0.52, 0.48), DIM = look('concrete', 0.5, 0.5, 0.48), BAND = look('brick', 0.95, 0.72, 0.66), FRAME = look('plain', 0.46, 0.5, 0.45, 0.75), DARK = look('plain', 0.03, 0.03, 0.032, 0.8), RUST = look('plain', 0.17, 0.08, 0.04, 0.95), STEEL = look('plain', 0.33, 0.33, 0.31, 0.6), DOOR = look('panel', 0.42, 0.62, 0.52), GRAVEL = look('bitumen', 0.85, 0.85, 0.82), WHITE = look('paint', 0.86, 0.85, 0.8), PLANK = look('wood', 0.9, 0.86, 0.78), TIN = look('seam', 0.3, 0.2, 0.15), GREEN = look('boards', 0.12, 0.19, 0.14);
const WINDOW: WindowLook = { deep: 0.2, lining: shaded(PALE, 0.9), sill: EDGE, frame: FRAME, sash: { across: 3, up: 3, slides: null }, round: 'none', trim: EDGE };
const { x: X, west, east, z0, z1, gate, post, high: H, out, rise, beam } = SCHOOL, WIDE = gate + 0.45;
const behind = (L: number, y: number, luck: number): Behind => ({ x0: 0.3, x1: L - 0.3, y0: y, y1: y + 3.3, deep: 5.6, kind: 'work', luck: luck % 1023 });
/** The joints where one day's concrete met the next. */
const joints = (c: Crew, L: number, dug: number) => { for (let y = -1.96; y > dug + 0.5; y -= 1.22) c.trim.slab(0, L, y - 0.025, y + 0.025, 0, 0.03, DIM); };
/** Seen from the other side of a middle line, the corners go round the other way. */
const facing = (s: number, p: V[]): V[] => (s > 0 ? p : [p[1], p[0], p[3], p[2]]);

/** One long wall of a wing, seen from outside: `L` long, its left end at 0, the upper floor at 0. `ground`: how high the land is at a spot of it, over that floor. `door`, `blind`: the part with the door in it, and the one without windows. */
function wing(c: Crew, L: number, bays: number, ground: (u: number) => number, rnd: () => number, luck: number, door: number, blind: number) {
  const { shell, trim } = c, w = L / bays, glass: Hole[] = [], low: Hole[] = [], dug = Math.min(...Array.from({ length: 9 }, (_, i) => ground((i / 8) * L))) - 0.8, old = town.age > 0;
  for (let b = 0; b < bays; b++) { const m = (b + 0.5) * w; if (b !== blind) for (const k of [-1, 0, 1]) glass.push({ from: m + k * 1.62 - 0.75, to: m + k * 1.62 + 0.75, y0: 1.02, y1: 2.72 }); if (b !== door) for (const k of b === blind ? [0] : [-1, 1]) low.push({ from: m + k * 1.3 - 0.8, to: m + k * 1.3 + 0.8, y0: -1.75, y1: -1.05 }); }
  const d = (door + 0.5) * w, step = ground(d) + 0.12, way: Hole = { from: d - 0.95, to: d + 0.95, y0: step, y1: step + 2.15 };
  shell.top = trim.top = H; wallFace(shell, L, 0.08, 0.96, [], BAND); wallFace(shell, L, 0.96, H, glass, PALE); wallFace(shell, L, dug, -0.32, [...low, way], RAW);
  shell.slab(0, L, -0.34, 0.1, 0, 0.12, EDGE); trim.slab(0, L, 0.94, 1.03, 0, 0.09, EDGE); joints(c, L, dug);
  for (let b = 0; b <= bays; b++) { const u = Math.min(L - 0.2, Math.max(0.2, b * w)); shell.slab(u - 0.2, u + 0.2, dug, H, 0, 0.24, PALE); }
  for (const h of glass) windowIn(c, h, WINDOW, behind(L, 0, luck), old && rnd() < 0.1 ? 1 + Number(rnd() < 0.5) : 0, rnd);
  for (const h of low) windowIn(c, h, { ...WINDOW, lining: shaded(RAW, 0.85), sash: { across: 3, up: 1, slides: null } }, behind(L, -3.4, luck + 1), old && rnd() < 0.3 ? 1 : 0, rnd);
  if (blind >= 0) louver(c, (blind + 0.5) * w, 1.3, 2.2, 1.1, FRAME);
  doorIn(c, way, 'half', DOOR, FRAME, behind(L, -3.4, luck + 1), 0.24, 0.05, true, EDGE); if (old) boardsOver(trim, way, rnd);
  shell.slab(way.from - 0.5, way.to + 0.5, way.y1 + 0.12, way.y1 + 0.32, 0, 1.15, EDGE); shell.slab(way.from - 0.5, way.to + 0.5, dug, step - 0.01, 0, 1.3, RAW);
  for (let b = 1; b < bays; b += 2) downpipe(c, b * w + 0.42, ground(b * w) + 0.1, H, shaded(STEEL, 0.8));
}
/** The part over the street, seen from outside: 2 x `WIDE` with its middle at `WIDE`, standing out from the wings by `out`. */
function middle(c: Crew, ground: (u: number) => number, rnd: () => number, luck: number) {
  const { shell, trim } = c, W = WIDE, top = H + rise, glass: Hole[] = [-6.1, -1.75, 0, 1.75, 6.1].map((m) => ({ from: W + m - 0.8, to: W + m + 0.8, y0: 1.5, y1: 3.1 }));
  shell.top = trim.top = top; wallFace(shell, 2 * W, -beam, 1.2, [], EDGE); wallFace(shell, 2 * W, 1.2, top, glass, PALE);
  // the band where letters hung: only what held them is left
  trim.slab(0, 2 * W, 1.14, 1.26, 0, 0.1, EDGE).slab(0, 2 * W, -beam, -beam + 0.12, 0, 0.1, EDGE).slab(-0.05, 2 * W + 0.05, top - 0.22, top, 0, 0.14, EDGE);
  for (let u = 3.2; u < 2 * W - 3; u += 0.62) if (rnd() < 0.8) trim.slab(u - 0.02, u + 0.02, 0.42, 0.46, 0, 0.05, RUST).slab(u - 0.02, u + 0.02, -0.12, -0.08, 0, 0.05, RUST);
  for (const h of glass) windowIn(c, h, WINDOW, behind(2 * W, 0.4, luck), town.age > 0 && rnd() < 0.16 ? 1 : 0, rnd);
  // the legs on both sides, wider at the foot
  for (const s of [-1, 1]) {
    const a = W + s * gate, g = ground(s * (gate + 1)) - 0.8, foot = W + s * (gate + 1.9), head = W + s * W;
    shell.face(facing(s, [[a, g, 0], [foot, g, 0], [head, -beam, 0], [a, -beam, 0]]), PALE).face(facing(s, [[foot, g, 0], [foot, g, -out], [head, -beam, -out], [head, -beam, 0]]), PALE).face(facing(s, [[head, -beam, 0], [head, -beam, -out], [head, top, -out], [head, top, 0]]), PALE);
  }
}

/** The whole school. */
export function raiseSchool(pairAt: PairAt, groundAt: Land) {
  const rnd = mulberry32(1952), F = floorOf(groundAt), at = (c: Crew, x: number, z: number, yaw: number) => { for (const k of [c.shell, c.trim, c.panes]) k.at(x, F, z, yaw); }, W = X - gate - west, E = east - X - gate, cw = pairAt((west + X) / 2, z1), ce = pairAt((east + X) / 2, z1), cm = pairAt(X, z1), over: Land = (x, z) => groundAt(x, z) - F;
  at(cw, west, z1, 0); wing(cw, W, 5, (u) => over(west + u, z1 + 0.6), rnd, 11, 1, 3); at(cw, X - gate, z0, Math.PI); wing(cw, W, 5, (u) => over(X - gate - u, z0 - 0.6), rnd, 23, 3, -1);
  at(ce, X + gate, z1, 0); wing(ce, E, 3, (u) => over(X + gate + u, z1 + 0.6), rnd, 37, 2, -1); at(ce, east, z0, Math.PI); wing(ce, E, 3, (u) => over(east - u, z0 - 0.6), rnd, 41, 0, 1);
  // the two ends
  for (const [c, x, z, yaw, wall] of [[cw, west, z0, -Math.PI / 2, west - 0.6], [ce, east, z1, Math.PI / 2, east + 0.6]] as const) {
    at(c, x, z, yaw); const D = z1 - z0, g = Math.min(over(wall, z0), over(wall, z1)) - 0.8, h: Hole[] = [{ from: D / 2 - 1.7, to: D / 2 - 0.1, y0: 1.02, y1: 2.72 }, { from: D / 2 + 0.1, to: D / 2 + 1.7, y0: 1.02, y1: 2.72 }]; c.shell.top = c.trim.top = H;
    wallFace(c.shell, D, 0.08, 0.96, [], BAND); wallFace(c.shell, D, 0.96, H, h, PALE); wallFace(c.shell, D, g, -0.32, [], RAW); c.shell.slab(0, D, -0.34, 0.1, 0, 0.12, EDGE); joints(c, D, g); for (const o of h) windowIn(c, o, WINDOW, behind(D, 0, 53), 0, rnd); for (const u of [0.2, D - 0.2]) c.shell.slab(u - 0.2, u + 0.2, g, H, 0, 0.24, PALE);
  }
  // the roofs: a thick edge standing out all round, gravel on top, and what has to come up through it
  for (const [c, a, b] of [[cw, west - 0.8, X - WIDE], [ce, X + WIDE, east + 0.8]] as const) { at(c, (a + b) / 2, (z0 + z1) / 2, 0); const D = z1 - z0 + 1.6; c.shell.top = c.trim.top = H + 0.3; c.shell.box(0, H, 0, b - a, 0.3, D, EDGE).box(0, H + 0.3, 0, b - a - 0.5, 0.05, D - 0.5, GRAVEL); for (let u = (a - b) / 2 + 5; u < (b - a) / 2 - 3; u += 7.3) c.trim.box(u, H + 0.35, 1.2, 1.3, 0.35, 1.3, STEEL).box(u + 2.4, H + 0.35, -2.6, 0.36, 0.8, 0.36, RUST).box(u + 2.4, H + 1.15, -2.6, 0.56, 0.1, 0.56, RUST); }
  at(cw, west + 7, z0 + 3, 0); cw.shell.top = 7.2; cw.shell.box(0, H + 0.3, 0, 1.5, 3.4, 1.5, BAND).box(0, H + 3.7, 0, 1.8, 0.22, 1.8, EDGE);
  // over the street: both faces, the roof between them, and the ceiling one drives under
  at(cm, X - WIDE, z1 + out, 0); middle(cm, (u) => over(X + u, z1 + out), rnd, 61); at(cm, X + WIDE, z0 - out, Math.PI); middle(cm, (u) => over(X - u, z0 - out), rnd, 67);
  at(cm, X, (z0 + z1) / 2, 0); const { shell, trim } = cm, d = (z1 - z0) / 2 + out, ceil = -0.36, roof = H + rise - 0.3; shell.top = trim.top = H + rise; shell.face([[-WIDE, roof, d], [WIDE, roof, d], [WIDE, roof, -d], [-WIDE, roof, -d]], GRAVEL); shell.top = trim.top = 0;
  shell.face([[-gate, ceil, -d], [gate, ceil, -d], [gate, ceil, d], [-gate, ceil, d]], DIM);
  for (const s of [-1, 1]) { const a = s * (d - 0.3), n = Math.min(s * d, a), m = Math.max(s * d, a); shell.face(facing(-s, [[-gate, -beam, a], [gate, -beam, a], [gate, ceil, a], [-gate, ceil, a]]), DIM).face([[-WIDE, -beam, n], [WIDE, -beam, n], [WIDE, -beam, m], [-WIDE, -beam, m]], RAW); }
  for (const zz of ROWS) {
    const z = zz - (z0 + z1) / 2, mid = (ceil - beam) / 2; shell.beam([-gate, mid, z], [gate, mid, z], 0.36, beam + ceil, RAW, [0, 1, 0], false);
    for (const s of [-1, 1]) { const g = over(X + s * post, zz) - 0.8; shell.box(s * post, g, z, 0.54, -beam - g, 0.54, PALE); for (const t of [-1, 1]) shell.beam([s * post + t * 0.2, -beam - 0.85, z], [s * post + t * 1.15, -beam + 0.04, z], 0.3, 0.26, RAW, [0, 0, 1], false); }
  }
  for (const s of [-1, 1]) shell.beam([s * post, (ceil - beam) / 2 + 0.05, -d + 0.3], [s * post, (ceil - beam) / 2 + 0.05, d - 0.3], 0.3, beam + ceil - 0.1, RAW, [0, 1, 0], false);
  // a diamond on the posts one drives toward, faded, and the lamps under the ceiling: one hangs by its wire
  for (const [z, face] of [[ROWS[0], -1], [ROWS[3], 1]] as const) for (const s of [-1, 1]) { const zz = z - (z0 + z1) / 2 + face * 0.29, y = -2.9, r = 0.42, p = (k: number, e: number): V[] => [[s * post, y - r * k, e], [s * post + face * r * k, y, e], [s * post, y + r * k, e], [s * post - face * r * k, y, e]]; trim.face(p(1, zz), DARK).face(p(0.86, zz + face * 0.008), look('plain', 0.55, 0.36, 0.06, 0.8)); }
  for (const [i, x] of [-2.6, 2.6].entries()) { const y = town.age > 0 && i ? -1 : -0.75, u = x + (i ? 0.1 : 0); trim.beam([x, ceil, 0.4], [u, y + 0.12, 0.4], 0.02, 0.02, DARK).box(u, y, 0.4, 0.42, 0.12, 0.42, STEEL).box(u, y - 0.13, 0.4, 0.26, 0.13, 0.26, look('plain', 0.5, 0.48, 0.4, 0.4)); }
  // the walls beside the street, with a steel door in one of them, and a flagpole up on top
  for (const s of [-1, 1]) {
    const zz = s < 0 ? z1 + out : z0 - out, L = z1 - z0 + 2 * out, g = (u: number) => over(X + s * gate, zz + (s < 0 ? -u : u)), dug = Math.min(...Array.from({ length: 5 }, (_, i) => g((i / 4) * L))) - 0.8, y = g(L * 0.62) + 0.14, way: Hole = { from: L * 0.62 - 0.52, to: L * 0.62 + 0.52, y0: y, y1: y + 2.1 };
    at(cm, X + s * gate, zz, (-s * Math.PI) / 2); shell.top = trim.top = 0; wallFace(shell, L, dug, ceil, s > 0 ? [way] : [], RAW); joints(cm, L, dug); if (s > 0) { doorIn(cm, way, 'panels', RUST, FRAME, null, 0.16, 0.04, false, EDGE); quad(shell, way.from, way.to, way.y0, way.y1, -0.3, DARK); }
  }
  at(cm, X, z1 - 0.6, 0); shell.top = trim.top = 12; trim.post(0, roof, 0, 0.1, 6.6, STEEL).box(0, roof + 6.6, 0, 0.2, 0.14, 0.2, RUST).beam([0.09, roof + 6.3, 0], [0.2, roof + 0.9, 0.02], 0.012, 0.012, DARK);
}

/** The stand with its roof, two goals, and the board for the score. */
export function raiseField(pairAt: PairAt, groundAt: Land) {
  const rnd = mulberry32(1910), old = town.age, { x, z, long, rows, step, deep, roof } = STAND, { shell, trim } = pairAt(x, z), y = groundAt(x, z - 2), half = long / 2, back = -rows * deep, high = rows * step;
  for (const k of [shell, trim]) { k.at(x, y, z, 0); k.top = roof; }
  for (let i = 0; i < rows; i++) { const top = (i + 1) * step, a = -i * deep, b = a - deep; shell.face([[-half, i ? i * step : -1, a], [half, i ? i * step : -1, a], [half, top, a], [-half, top, a]], RAW).face([[-half, top, a], [half, top, a], [half, top, b], [-half, top, b]], RAW); for (const s of [-1, 1]) shell.face(facing(s, [[s * half, -1, a], [s * half, -1, b], [s * half, top, b], [s * half, top, a]]), RAW); }
  // the seats: two boards on each step, some gone, some hanging
  for (let i = 0; i < rows; i++) for (let k = 0; k < 7; k++) { const w = (long - 0.4) / 7, a = -half + 0.2 + k * w, b = a + w - 0.03, top = (i + 1) * step, v = -i * deep; for (const u of [0.16, 0.34]) { if (rnd() < 0.16 * old) continue; const sag = rnd() < 0.12 * old ? 0.05 : 0; trim.beam([a, top + 0.075, v - u], [b, top + 0.075 - sag, v - u - sag], 0.15, 0.045, shaded(PLANK, 0.8 + rnd() * 0.4)); } for (const u of [a + 0.3, b - 0.3]) trim.box(u, top, v - 0.25, 0.08, 0.05, 0.34, RAW); }
  // the back wall of boards, the posts, and a tin roof that the wind has been at
  const up = high + 1.1; for (let k = 0; k < 34; k++) { if (rnd() < 0.07 * old) continue; const a = -half + (k * long) / 34, b = a + long / 34 - 0.02; shell.face([[a, high - 0.1, back], [b, high - 0.1, back], [b, up, back], [a, up, back]], GREEN).face([[b, -0.6, back - 0.05], [a, -0.6, back - 0.05], [a, up, back - 0.05], [b, up, back - 0.05]], GREEN); }
  for (let k = 0; k <= 5; k++) { const a = -half + 0.2 + (k * (long - 0.4)) / 5; shell.post(a, up - 1.2, back + 0.1, 0.13, roof - 0.35 - up + 1.2, PLANK).post(a, step - 0.02, -deep * 0.5, 0.13, roof + 0.3 - step, PLANK).beam([a, roof - 0.4, back - 0.5], [a, roof + 0.36, 0.7], 0.1, 0.18, PLANK).beam([a, roof - 0.75, -deep * 0.5], [a, roof + 0.2, -deep * 0.5 - 0.95], 0.08, 0.08, PLANK); }
  for (let k = 0; k < 13; k++) { if (old > 0 && (k === 4 || k === 5 || k === 11)) continue; const a = -half - 0.4 + (k * (long + 0.8)) / 13, b = a + (long + 0.8) / 13, bent = old > 0 && k === 6 ? 0.34 : 0, p: V[] = [[a, roof + 0.47 + bent, 0.8], [b, roof + 0.47, 0.8], [b, roof - 0.3, back - 0.6], [a, roof - 0.3, back - 0.6]], l = shaded(TIN, 0.75 + rnd() * 0.45); shell.face(p, l).face([p[1], p[0], p[3], p[2]], shaded(l, 0.6)); }
  // the goals: two posts and a bar, pads round their feet
  for (const g of GOALS_) { const k = pairAt(g.x, g.z).shell, lean = g.lean * old, at = (h: number, v: number): V => [lean * h, h, v]; k.at(g.x, groundAt(g.x, g.z), g.z, 0); k.top = 7; for (const s of [-1, 1]) { const v = (s * g.apart) / 2; k.beam(at(-0.5, v), at(6.4, v + lean * s * 0.6), 0.13, 0.13, WHITE, [0, 0, 1]).beam(at(0, v), at(1.9, v), 0.34, 0.34, look('cloth', 0.25, 0.3, 0.42), [0, 0, 1]); } k.beam(at(3.05, -g.apart / 2), at(3.05 - Math.abs(lean) * 1.5, g.apart / 2), 0.13, 0.13, WHITE); }
  // the board for the score, with the squares where the numbers hung
  const b = pairAt(BOARD.x, BOARD.z), w = BOARD.wide / 2; for (const k of [b.shell, b.trim]) { k.at(BOARD.x, groundAt(BOARD.x, BOARD.z), BOARD.z, BOARD.yaw); k.top = 4.9; }
  for (const s of [-1, 1]) { b.shell.post(s * (w - 0.4), -0.8, -0.1, 0.16, 5.6, PLANK); for (const u of [0, 0.62]) b.trim.slab(s * 1.45 - 0.56 + u, s * 1.45 - 0.06 + u, 3, 3.75, 0.07, 0.085, DARK); b.trim.slab(s * 1.45 - 0.7, s * 1.45 + 0.7, 3.95, 4.2, 0.07, 0.082, WHITE); }
  b.shell.box(0, 2.2, 0.03, BOARD.wide, 2.4, 0.08, GREEN); for (let u = 0; u < 4; u++) b.trim.slab(-0.72 + u * 0.38, -0.42 + u * 0.38, 2.4, 2.8, 0.07, 0.085, DARK); for (const [v0, v1] of [[2.2, 2.28], [4.52, 4.6]]) b.trim.slab(-w, w, v0, v1, 0.07, 0.11, WHITE);
}
