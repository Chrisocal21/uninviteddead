/** Draws the school over the road, and the stand, the goals and the scoreboard on its field (`school.ts` says where). All of it goes into the town's own meshes. */
import { mulberry32 } from '../land/util/rng';
import { luck, town } from './age';
import { look } from './fronts';
import { boardsOver, doorIn, downpipe, louver, meter, quad, shaded, wallFace, wallLamp, windowIn, type Crew, type V, type WindowLook } from './facade';
import { letters } from './letters';
import type { Behind } from './panes';
import type { Block } from './ledge';
import { BOARD, GOALS_, HOLD, PORCH, ROWS, SCHOOL, STAIRS, STAND, floorOf, footOf, holds, rocksOf } from './school';

type Hole = Parameters<typeof wallFace>[4][number];
type PairAt = (x: number, z: number) => Crew;
type Land = (x: number, z: number) => number;
const RAW = look('plain', 0.45, 0.44, 0.4), DARK = look('plain', 0.03, 0.03, 0.032, 0.8), STEEL = look('plain', 0.33, 0.33, 0.31, 0.6), WHITE = look('paint', 0.86, 0.85, 0.8), PLANK = look('wood', 0.9, 0.86, 0.78), TIN = look('seam', 0.3, 0.2, 0.15), GREEN = look('boards', 0.12, 0.19, 0.14);
// the school is painted a gray with green in it, over plaster and over the concrete under the road part; bricks under the windows, brown shingles
const PALE = look('plain', 0.5, 0.52, 0.435), SAGE = look('plain', 0.47, 0.505, 0.415), UNDER = look('plain', 0.53, 0.54, 0.46), BASE = look('plain', 0.5, 0.52, 0.48), BRICK = look('brick', 1, 0.94, 1), GUTTER = look('plain', 0.055, 0.075, 0.07, 0.5), SHINGLE = look('shingle', 1, 0.9, 0.78), FRAME = look('plain', 0.93, 0.93, 0.9, 0.5), BLOCK = look('block', 0.88, 0.8, 0.66), CAP = look('plain', 0.66, 0.6, 0.48), REDDOOR = look('panel', 0.36, 0.1, 0.085), GLASSDOOR = look('paint', 0.3, 0.42, 0.42), LETTER = look('plain', 0.035, 0.05, 0.07, 0.55), YELLOW = look('plain', 0.72, 0.43, 0.045, 0.55), STONE = look('concrete', 0.92, 0.9, 0.86), MOSS = look('concrete', 0.8, 0.63, 0.36), TURF = look('concrete', 0.46, 0.54, 0.2);
const WINDOW: WindowLook = { deep: 0.13, lining: shaded(PALE, 0.95), sill: FRAME, frame: FRAME, sash: { across: 2, up: 3, slides: null }, bar: 0.024, round: 'none', trim: PALE }, TALL: WindowLook = { ...WINDOW, sash: { across: 2, up: 3, slides: null } };
const { west, east, z0, z1, notch, half, eaves, ridge, a: A, b: B, out, top, posts, ceil, back, front } = SCHOOL, MID = (A + B) / 2, /** The ridge runs a little south of the middle: the eaves are wider there. */ LID = 0.5, HANG = 1.3, HANG_N = z0 + z1 + HANG - LID * 2, OVERHANG = 0.95, SLOPE = (ridge - eaves) / (z1 + HANG - LID), /** The bricks: from here up to the windows. */ FOOT = 0.03, SILL = 1.17, SOFFIT = 3.2, LIFT = 0.22;
/** East of the notch only the north half of the roof goes on, to here and as high as this; behind it is a flat one. */
const CUT = -1.9, CREST = ridge - (LID - CUT) * SLOPE, FLAT = 4.85;
const behind = (L: number, n: number): Behind => ({ x0: 0.3, x1: L - 0.3, y0: 0, y1: 3.6, deep: 5.6, kind: 'work', luck: n % 1023 });
/** Seen from the other side of a middle line, the corners go round the other way. */
const facing = (s: number, p: V[]): V[] => (s > 0 ? p : [...p].reverse());
/** The windows of a wing stand in pairs: where their middles are, from the road. */
const PAIRS = { south: [-65.35, -61, -44.47, -37.3, -12.4, 14.6], north: [-67.5, -59, -50.5, -42, -33.5, -25, -17.2, 12.85, 21.4, 30, 38.5] };
const pair = (m: number): Hole[] => [-1, 1].map((k) => ({ from: m + k * 1.16 - 0.98, to: m + k * 1.16 + 0.98, y0: SILL, y1: SILL + 1.87 }));

/** One long stretch of a wing's wall, seen from outside: `L` long, its left end at 0, the floor at 0. `dug`: how far down it goes. `boxes`: where the box under the eaves runs. `brick`: from here to here it is all bricks, up to there. */
function stretch(c: Crew, L: number, dug: number, glass: Hole[], rnd: () => number, n: number, boxes: [number, number][] = [[0, L]], brick: [number, number, number][] = [], hang = HANG) {
  const { shell, trim } = c, old = town.age; shell.top = trim.top = eaves;
  wallFace(shell, L, dug, FOOT, [], BASE); wallFace(shell, L, FOOT, SILL - 0.06, [], BRICK); wallFace(shell, L, SILL - 0.06, eaves, glass, PALE); trim.slab(0, L, SILL - 0.1, SILL - 0.03, 0, 0.05, FRAME);
  for (const [p, q, up] of brick) shell.slab(p, q, FOOT, up, 0, 0.06, BRICK);
  for (const [p, q] of boxes) shell.slab(p, q, SOFFIT, eaves - 0.12, 0, hang - 0.1, PALE); shell.slab(0, L, eaves - 0.16, eaves + 0.02, 0, hang, GUTTER);
  for (const h of glass) windowIn(c, h, WINDOW, behind(L, n), old && rnd() < 0.12 * old ? 1 : 0, rnd);
}
/** One rock of the bank: six sides that lean in twice, every corner somewhere else, moss on top. `lean`: how much higher its far side is, for one that lies on a slope. */
function rock({ shell }: Crew, x: number, y: number, z: number, w: number, h: number, d: number, yaw: number, rnd: () => number, slope: [number, number] = [0, 0], green = 0.5) {
  const c = Math.cos(yaw), s = Math.sin(yaw), N = 6, off = rnd(), turn = Array.from({ length: N }, (_, i) => ((i + off + (rnd() - 0.5) * 0.55) / N) * Math.PI * 2), wide = turn.map(() => 0.86 + rnd() * 0.3), k = 0.72 + rnd() * 0.34, mossy = rnd() < green;
  const ring = [[1.02, -0.6], [0.94, h * 0.58], [0.6, h]].map(([m, up], r) => turn.map((a, i): V => { const u = Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.7 * w * 0.5 * m * wide[i], v = Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** 0.7 * d * 0.5 * m * wide[(i + 2) % N], p = x + u * c + v * s, q = z - u * s + v * c; return [p, y + up * (r ? 0.88 + rnd() * 0.24 : 1) + (p - x) * slope[0] + (q - z) * slope[1], q]; }));
  for (let r = 0; r < 2; r++) for (let i = 0; i < N; i++) { const j = (i + 1) % N, l = shaded(r && mossy && rnd() < 0.4 ? MOSS : STONE, k * (0.82 + rnd() * 0.3)); shell.face([ring[r][j], ring[r][i], ring[r + 1][i], ring[r + 1][j]], l); }
  shell.face([...ring[2]].reverse(), shaded(mossy ? MOSS : STONE, k * 1.1));
}

/** One block of the rock the road was cut through (`ledge.ts`): a rough front that leans back at its upper edge, brown moss where the rain stays, and grass or needles on the last one. */
function block({ shell }: Crew, b: Block) {
  const [p, q, r, s] = b.points, rnd = mulberry32(b.lot + 17), high = b.y1 - b.y0, wide = Math.hypot(q.x - p.x, q.z - p.z), n = wide > 2 ? 3 : 2, tone = 0.7 + rnd() * 0.42, ux = (q.x - p.x) / wide, uz = (q.z - p.z) / wide, dx = s.x - p.x, dz = s.z - p.z, deep = Math.hypot(dx, dz) || 1, ix = dx / deep, iz = dz / deep; shell.top = null;
  // rows of corners: how high, how far in from the front, how far in from the two ends
  const rows = [[0, -0.05, 0], [0.62, 0, 0.02], [0.9, 0.13, 0.09], [1, 0.42, 0.13]].map(([up, back, ends], k) => Array.from({ length: n + 1 }, (_, i): V => { const end = i === 0 ? ends : i === n ? -ends : 0, u = (wide * i) / n + end + (i && i < n ? (rnd() - 0.5) * 0.3 : 0), o = back + (k ? (rnd() - 0.45) * (k === 1 ? 0.26 : 0.2) : 0); return [p.x + ux * u + ix * o, b.y0 + high * up + (k ? (rnd() - 0.5) * 0.14 : 0), p.z + uz * u + iz * o]; }));
  const back: [V, V] = [[s.x, b.y2, s.z], [r.x, b.y2, r.z]], tint = (l: Parameters<typeof shaded>[0], k: number) => shaded(l, Math.min(1.2, tone * k * (0.86 + rnd() * 0.28)));
  for (let k = 0; k < 3; k++) for (let i = 0; i < n; i++) shell.face([rows[k][i], rows[k][i + 1], rows[k + 1][i + 1], rows[k + 1][i]], tint(rnd() < [0.3, 0.45, 0.8][k] ? MOSS : STONE, k ? 1.05 : 0.9));
  for (let i = 0; i < n; i++) { const t0 = i / n, t1 = (i + 1) / n, m = (t: number): V => [back[0][0] + (back[1][0] - back[0][0]) * t, back[0][1] + (back[1][1] - back[0][1]) * t, back[0][2] + (back[1][2] - back[0][2]) * t]; shell.face([rows[3][i], rows[3][i + 1], m(t1), m(t0)], tint(b.last ? TURF : MOSS, 1.05)); }
  const foot = (v: V): V => [v[0], b.y0, v[2]]; if (b.open) shell.face([foot(back[1]), foot(back[0]), back[0], back[1]], tint(STONE, 0.75)); shell.face([foot(back[0]), rows[0][0], rows[1][0], rows[2][0], rows[3][0], back[0]], tint(STONE, 0.8)).face([rows[0][n], foot(back[1]), back[1], rows[3][n], rows[2][n], rows[1][n]], tint(STONE, 0.8));
}

/** The whole school. */
export function raiseSchool(pairAt: PairAt, groundAt: Land) {
  const rnd = mulberry32(1952), F = floorOf(groundAt), over: Land = (x, z) => groundAt(x, z) - F, old = town.age, at = (c: Crew, x: number, z: number, yaw = 0) => { for (const k of [c.shell, c.trim, c.panes]) { k.at(x, F, z, yaw); } return c; };
  const dug = (x0: number, x1: number, z: number) => Math.min(...Array.from({ length: 13 }, (_, i) => over(x0 + ((x1 - x0) * i) / 12, z))) - 0.7, shift = (l: Hole[], by: number, turn = 1): Hole[] => l.map((h) => (turn > 0 ? { ...h, from: h.from - by, to: h.to - by } : { ...h, from: by - h.to, to: by - h.from }));

  // the front, to the south: from the left, seen from outside
  const south = (x0: number, x1: number, boxes: [number, number][] = [[x0, x1]], brick: [number, number, number][] = []) => { const c = at(pairAt((x0 + x1) / 2, z1), x0, z1), glass = shift(PAIRS.south.filter((m) => m > x0 && m < x1).flatMap(pair), x0); stretch(c, x1 - x0, dug(x0, x1, z1 + 0.4), glass, rnd, Math.round(x1 * 7 + 900), boxes.map(([p, q]) => [p - x0, q - x0]), brick.map(([p, q, up]) => [p - x0, q - x0, up])); return c; };
  { const c = south(west, -48, undefined, [[-54, -49.2, SOFFIT]]), d: Hole = { from: -53.5 - west, to: -52.4 - west, y0: -0.05, y1: 2.15 }; doorIn(c, d, 'panels', REDDOOR, REDDOOR, null, -0.08, 0.04, false, RAW); quad(c.trim, d.from - 0.12, d.to + 0.12, -0.1, 2.3, 0.066, DARK); wallLamp(c, d.to + 0.42, 2.25); downpipe(c, 2, -0.8, SOFFIT, PALE); downpipe(c, 8.9, -0.8, SOFFIT, PALE); }
  { const c = south(-48, -20, [[-48, -32], [-21.7, -20]], [[-31.95, -21.8, eaves - 0.16]]); downpipe(c, 7.2, -0.8, SOFFIT, PALE); } { const c = south(-20, A); downpipe(c, 2.1, -0.8, SOFFIT, PALE); }
  { const c = south(B, notch); downpipe(c, 11.5, -0.8, SOFFIT, PALE); }
  // the part over the road, from the south: the same bricks run on, under them a white beam, over them three high windows
  { const c = at(pairAt(MID, z1), A, z1), L = B - A, { shell, trim } = c, glass: Hole[] = [-2.42, 0, 2.42].map((m) => ({ from: L / 2 + m - 1.03, to: L / 2 + m + 1.03, y0: SILL, y1: SILL + 2.4 })); shell.top = trim.top = eaves;
    wallFace(shell, L, -front, FOOT, [], SAGE); wallFace(shell, L, FOOT, SILL - 0.06, [], BRICK); wallFace(shell, L, SILL - 0.06, eaves, glass, PALE); trim.slab(0, L, SILL - 0.1, SILL - 0.03, 0, 0.05, FRAME); for (const [p, q] of [[0, L / 2 - 3.8], [L / 2 + 3.8, L]]) shell.slab(p, q, SOFFIT, eaves - 0.12, 0, HANG - 0.1, PALE); shell.slab(L / 2 - 3.8, L / 2 + 3.8, eaves - 0.5, eaves - 0.12, 0, HANG - 0.1, PALE).slab(0, L, eaves - 0.16, eaves + 0.02, 0, HANG, GUTTER);
    for (const h of glass) windowIn(c, h, TALL, behind(L, 501), 0, rnd); shell.face([[0, -front, 0], [0, -front, -0.5], [L, -front, -0.5], [L, -front, 0]], UNDER).face([[L, -front, -0.5], [0, -front, -0.5], [0, -ceil, -0.5], [L, -ceil, -0.5]], UNDER); }
  // the back, to the north, where the road comes up from the town: the name of the school over the road
  const north = (x0: number, x1: number, box: (L: number) => [number, number]) => { const L = x1 - x0, c = at(pairAt((x0 + x1) / 2, z0), x1, z0, Math.PI), glass = shift(PAIRS.north.filter((m) => m > x0 && m < x1).flatMap(pair), x1, -1); stretch(c, L, dug(x0, x1, z0 - 0.5), glass, rnd, Math.round(500 - x0 * 5), [box(L)], [], HANG_N); return c; };
  { const c = north(west, -46, (L) => [0, L]); downpipe(c, 11, -1.5, SOFFIT, SAGE); } { const c = north(-46, A, (L) => [1.1, L]); downpipe(c, 3.6, -5, SOFFIT, SAGE); downpipe(c, 19, -1.5, SOFFIT, SAGE); } { const c = north(B, east, (L) => [0, L - 1.1]); downpipe(c, east - B - 3.1, -5, SOFFIT, SAGE); downpipe(c, 14, -1.5, SOFFIT, SAGE); }
  { const c = at(pairAt(MID, z0), B, z0 - out, Math.PI), L = B - A, { shell, trim } = c, m = L / 2, glass: Hole[] = [-7.17, -2.42, 0, 2.42, 7.17].map((u) => ({ from: m + u - 1.03, to: m + u + 1.03, y0: SILL + 0.04, y1: SILL + 2.4 })); shell.top = trim.top = top;
    wallFace(shell, L, -back, 1.13, [], SAGE, 0.05); shell.slab(0, L, 1.08, 1.135, 0, 0.075, FRAME).face([[0, -back, 0.05], [0, -back, -0.02], [L, -back, -0.02], [L, -back, 0.05]], UNDER); wallFace(shell, L, 1.13, top, glass, PALE); shell.slab(-0.02, L + 0.02, 3.68, top - 0.1, 0, 0.12, PALE).slab(-0.12, L + 0.12, top - 0.14, top + 0.04, 0, 0.3, GUTTER);
    for (const h of glass) windowIn(c, h, TALL, behind(L, 733), 0, rnd); letters(trim, 'VALLEY HIGH SCHOOL', m, 0.02, 0.64, 0.075, LETTER, 0.145, (n) => old > 0 && [3, 8, 14].includes(n) && luck(n, 7, 'letter') < old, 0.46);
    // the two corners that stand out, and the wedges that hold the walls beside the road
    for (const s of [-1, 1]) { const x = s < 0 ? 0 : L; shell.face(facing(s, [[x, -back, 0], [x, -back, -out], [x, top, -out], [x, top, 0]]), PALE); const g = over(s < 0 ? B - 1.4 : A + 1.4, z0 - out) - 0.5, i = -s, w = 3.4, e = 0.4, h = -5.1;
      shell.face(facing(-s, [[x, g, 0.02], [x + i * w, g, 0.02], [x + i * (w - 0.35), g + 0.5, 0.02], [x, h, 0.02]]), SAGE).face(facing(s, [[x, g, -e], [x + i * w, g, -e], [x + i * (w - 0.35), g + 0.5, -e], [x, h, -e]]), UNDER).face(facing(-s, [[x + i * (w - 0.35), g + 0.5, 0.06], [x + i * (w - 0.35), g + 0.5, -e], [x, h, -e], [x, h, 0.06]]), shaded(SAGE, 1.15));
      // the front edge of the wall itself
      shell.face(facing(-s, [[x, h - 0.4, 0.03], [x + i * 0.6, h - 0.95, 0.03], [x + i * 0.6, -back, 0.03], [x, -back, 0.03]]), SAGE); }
    // the pole with the flag, on a bracket under the middle window
    trim.top = 12; trim.box(m, 0.78, 0.28, 0.46, 0.4, 0.42, shaded(PALE, 0.8)).post(m, 1.1, 0.3, 0.09, 9.95, WHITE).box(m, 11.05, 0.3, 0.16, 0.14, 0.16, shaded(YELLOW, 0.7)); for (const y of [2.4, top - 0.1]) trim.beam([m, y, 0], [m, y, 0.3], 0.05, 0.05, WHITE); flag(trim, m, 10.85, 0.3, old); }
  // the west end, under its gable, and the east end, where the gym is built on
  { const c = at(pairAt(west, 0), west, z0, -Math.PI / 2), D = z1 - z0, u = LID - z0; stretch(c, D, dug(west - 0.4, west - 0.4, 0) - 0.4, [D / 2 - 5, D / 2 + 5].flatMap(pair), rnd, 811, [], [], 0.06); c.shell.top = ridge; c.shell.face([[-HANG_N, eaves, 0], [D + HANG, eaves, 0], [u, ridge - 0.05, 0]], PALE); for (const [p, s] of [[-HANG_N, 1], [D + HANG, -1]] as const) c.shell.beam([p, eaves - 0.09, OVERHANG - 0.06], [u, ridge - 0.09, OVERHANG - 0.06], 0.1, 0.24, GUTTER, [0, 1, 0]).face(facing(s, [[p, eaves - 0.03, 0], [u, ridge - 0.03, 0], [u, ridge - 0.03, OVERHANG], [p, eaves - 0.03, OVERHANG]]), PALE); louver(c, u, eaves + 1, 1.1, 0.9, shaded(PALE, 0.8)); meter(c, 1.3, 0.35, eaves - 0.05); } { const D = half - z0, c = at(pairAt(east, 0), east, half, Math.PI / 2), { shell } = c; shell.top = FLAT + 0.2; const low = dug(east + 0.4, east + 0.4, -5); wallFace(shell, D, low, FOOT, [], BASE); wallFace(shell, D, FOOT, SILL - 0.06, [], BRICK); wallFace(shell, D, SILL - 0.06, eaves, [], PALE); c.trim.top = eaves; c.trim.slab(0, D, SILL - 0.1, SILL - 0.03, 0, 0.05, FRAME); louver(c, D * 0.3, 2.1, 1.5, 0.8, shaded(PALE, 0.8)); louver(c, D * 0.3 + 1.9, 2.1, 1.5, 0.8, shaded(PALE, 0.8)); wallLamp(c, D * 0.62, 2.7); downpipe(c, D - 0.5, low + 0.75, eaves - 0.1, SAGE); shell.face([[0, eaves, 0], [half - CUT, eaves, 0], [half - CUT, FLAT + 0.2, 0], [0, FLAT + 0.2, 0]], PALE).face([[half - CUT, eaves, 0], [D, eaves, 0], [half - CUT, CREST - 0.03, 0]], PALE); }
  // there only the north half of the roof goes on; behind it is a flat one, up to the gym
  { const c = at(pairAt(37, half), notch, half), L = east - notch, y = ridge - (half - LID) * SLOPE; c.shell.top = FLAT + 0.2; const lower = (w: number, low: number, up: number, glass: Hole[]) => { wallFace(c.shell, w, low, FOOT, [], BASE); wallFace(c.shell, w, FOOT, SILL - 0.06, [], BRICK); wallFace(c.shell, w, SILL - 0.06, up, glass, PALE); c.trim.top = up; c.trim.slab(0, w, SILL - 0.1, SILL - 0.03, 0, 0.05, FRAME); for (const h of glass) windowIn(c, h, WINDOW, behind(w, 377), 0, rnd); }; lower(L, dug(notch, east, half + 0.4), FLAT + 0.2, [L * 0.3, L * 0.72].flatMap(pair)); c.shell.slab(0, L, FLAT + 0.06, FLAT + 0.24, 0, 0.12, GUTTER); downpipe(c, L * 0.51, dug(notch, east, half + 0.4) + 0.75, FLAT + 0.1, PALE); at(c, notch, CUT); c.shell.face([[0, FLAT, 0], [L, FLAT, 0], [L, CREST, 0], [0, CREST, 0]], PALE).face([[0, FLAT, half - CUT], [L, FLAT, half - CUT], [L, FLAT, 0], [0, FLAT, 0]], RAW); at(c, notch, z1, Math.PI / 2); lower(z1 - half, dug(notch + 0.4, notch + 0.4, 5), eaves, []); c.shell.face([[0, eaves, 0], [z1 - half, eaves, 0], [z1 - half, y - 0.05, 0]], PALE).face([[z1 - half, eaves, 0], [z1 - CUT, eaves, 0], [z1 - CUT, CREST - 0.05, 0], [z1 - LID, ridge - 0.05, 0], [z1 - half, y - 0.05, 0]], PALE); }

  // the roof: low, brown, one ridge from end to end, and a step up over the road
  const slope = (x0: number, x1: number, lift: number, south = true) => { const c = at(pairAt((x0 + x1) / 2, LID), 0, 0), { shell } = c, y = eaves + lift, r = ridge + lift; shell.top = null; const n = Math.max(1, Math.round((x1 - x0) / 24)); for (let i = 0; i < n; i++) { const p = x0 + ((x1 - x0) * i) / n, q = x0 + ((x1 - x0) * (i + 1)) / n; if (south) shell.face([[p, y, z1 + HANG], [q, y, z1 + HANG], [q, r, LID], [p, r, LID]], SHINGLE); if (!lift) shell.face([[q, y, z0 - HANG_N], [p, y, z0 - HANG_N], ...(south ? [[p, r, LID], [q, r, LID]] : [[p, CREST, CUT], [q, CREST, CUT]]) as V[]], SHINGLE); } return c; };
  slope(west - OVERHANG, A, 0); slope(B, notch, 0); slope(notch, east + 0.4, 0, false);
  { const { shell } = slope(A, B, LIFT), n = z0 - out - 0.3, low = top + 0.04, r = ridge + LIFT, main = (z: number) => eaves + (z - z0 + HANG_N) * SLOPE; shell.face([[B, low, n], [A, low, n], [A, r, LID], [B, r, LID]], SHINGLE);
    for (const [x, s] of [[A, -1], [B, 1]] as const) shell.face(facing(-s, [[x, low, n], [x, main(z0 - HANG_N), z0 - HANG_N], [x, ridge, LID], [x, r, LID]]), GUTTER).face(facing(-s, [[x, eaves, z1 + HANG], [x, eaves + LIFT, z1 + HANG], [x, r, LID], [x, ridge, LID]]), GUTTER); }
  for (const [x, y, w, h] of [[-58, 1.4, 0.5, 0.7], [-39, 2.2, 0.5, 0.7], [14, 1.8, 0.55, 0.8], [22, 0.8, 1.5, 1.1]]) { const c = at(pairAt(x, 0), x, LID + 2); c.shell.box(0, ridge - y, 0, w, h + y * 0.4, w, w > 1 ? PALE : STEEL); }
  // and what stands on such a roof: thin pipes from the washrooms, two fans under round lids, and on the flat part a box with its duct
  for (const [x, v, h] of [[-62, 3.1, 0.45], [-48.5, 2.4, 0.5], [-47.6, 2.6, 0.4], [-30.5, 3.4, 0.5], [-13, 2.2, 0.45], [12, 3, 0.5], [18.5, 2.5, 0.4]]) { const c = at(pairAt(x, 0), x, LID + v); c.trim.top = null; c.trim.post(0, ridge - v * SLOPE - 0.05, 0, 0.1, h, shaded(STEEL, 0.8)).box(0, ridge - v * SLOPE - 0.02, 0, 0.26, 0.05, 0.26, DARK); }
  for (const x of [-52, -22.5]) { const c = at(pairAt(x, 0), x, LID + 1.9), y = ridge - 1.9 * SLOPE - 0.15; c.shell.top = null; c.shell.box(0, y, 0, 0.72, 0.4, 0.72, shaded(STEEL, 1.1)).box(0, y + 0.4, 0, 0.5, 0.16, 0.5, DARK).box(0, y + 0.54, 0, 0.92, 0.1, 0.92, STEEL).box(0, y + 0.64, 0, 0.56, 0.08, 0.56, STEEL); }
  { const x = (notch + east) / 2, c = at(pairAt(x, half), x, (CUT + half) / 2); c.shell.top = null; c.shell.box(0, FLAT, 0, 1.9, 0.14, 1.3, DARK).box(0, FLAT + 0.14, 0, 1.8, 1.05, 1.2, shaded(STEEL, 1.25)).beam([0.9, FLAT + 0.55, 0], [3.4, FLAT + 0.55, 0], 0.5, 0.42, STEEL).box(3.5, FLAT, 0, 0.56, 0.78, 0.56, STEEL); quad(c.trim, -0.7, 0.7, FLAT + 0.35, FLAT + 1, 0.606, DARK); }

  { const c = pairAt(MID, LID); under_(c, over, rnd, (x, z, yaw = 0) => at(c, x, z, yaw)); } porch(at(pairAt(PORCH.x, z1), PORCH.x, z1), over(PORCH.x, z1 + 5), rnd); held(at, pairAt, groundAt, F);
  // the rock the road was cut through, west of it: steps of blocks toward the town, long slabs that lie on the bank on the other side
  for (const b of rocksOf(over, 0)) block(at(pairAt((b.points[0].x + b.points[1].x) / 2, (b.points[0].z + b.points[1].z) / 2), 0, 0), b);
  for (let i = 0, from = z1 + 0.8, to = 47, n = 13; i < n; i++) for (let t = 0; t < 3; t++) {
    const z = from + ((to - from) * (i + 0.5 + (rnd() - 0.5) * 0.7)) / n, u = -8.1 - t * 1.9 - rnd() * 0.5 - Math.max(0, z - 26) * 0.05, g = over(u, z), high = over(-14, z) - over(-5.5, z); if (high < 0.9 || g > over(-15, z) - 0.12 || rnd() < 0.16) continue;
    const c = at(pairAt(u, z), 0, 0), k = Math.min(1, 0.4 + high * 0.11), up = Math.min(0.9, Math.max(0, (over(u - 0.8, z) - over(u + 0.8, z)) / 1.6)); c.shell.top = null;
    rock(c, u, g - 0.12, z, (2.6 + rnd() * 1.2) * k, (0.55 + rnd() * 0.45) * k, (3.2 + rnd() * 2) * k, (rnd() - 0.5) * 0.5, rnd, [-up * 0.85, 0], 0.85);
  }
}
/** The stars and stripes, in a light wind. After eighteen years a rag is left. */
function flag(k: Crew['trim'], x: number, y: number, z: number, old: number) {
  const W = old ? 0.5 : 1.7, H = 0.95, n = old ? 1 : 4, RED = look('cloth', 0.62, 0.06, 0.07), CREAM = look('cloth', 0.86, 0.85, 0.8), BLUE = look('cloth', 0.05, 0.08, 0.24), p = (i: number, v: number): V => [x + 0.06 + (i / n) * W, y - v * H - (i / n) * 0.16, z + Math.sin((i / n) * 5.2) * 0.13]; if (old >= 1) { k.face([p(0, 0), p(0, 0.6), p(1, 0.45)], shaded(CREAM, 0.4)).face([p(1, 0.45), p(0, 0.6), p(0, 0)], shaded(CREAM, 0.4)); return; }
  for (let i = 0; i < n; i++) for (let s = 0; s < 13; s++) { const v = s / 13, w = (s + 1) / 13, l = i < n * 0.45 && s < 7 ? BLUE : s % 2 ? CREAM : RED, q: V[] = [p(i, w), p(i + 1, w), p(i + 1, v), p(i, v)]; k.face(q, l).face([q[1], q[0], q[3], q[2]], l); }
}

/** What one drives under: posts, joists, brackets, the walls on both sides with their stairs, lamps and signs. The frame is the piece's own, the floor of the school at 0. */
function under_(c: Crew, over: Land, rnd: () => number, place: (x: number, z: number, yaw?: number) => void) {
  place(0, 0); const { shell, trim } = c, n = z0 - out, s_ = z1 - 0.5, old = town.age; shell.top = trim.top = 0;
  shell.face([[A, -ceil, n + 0.35], [B, -ceil, n + 0.35], [B, -ceil, s_], [A, -ceil, s_]], shaded(UNDER, 0.85)).face([[A, -back, n], [B, -back, n], [B, -back, n + 0.35], [A, -back, n + 0.35]], UNDER).face([[A, -back, n + 0.35], [B, -back, n + 0.35], [B, -ceil, n + 0.35], [A, -ceil, n + 0.35]], UNDER);
  // four long joists, and across them the beams on the inner posts with a bracket on each side
  const step = (posts[1] - posts[0]) / 3; for (let i = 0; i < 4; i++) shell.beam([posts[0] + i * step, -ceil - 0.11, n + 0.35], [posts[0] + i * step, -ceil - 0.11, s_], 0.26, 0.24, UNDER, [0, 1, 0], false);
  for (const [k, r] of ROWS.slice(1, 3).entries()) { shell.beam([A, -ceil - 0.16, r.z], [B, -ceil - 0.16, r.z], r.t, 0.34, UNDER, [0, 1, 0], false);
    // only the first row from the town has brackets toward the road, and beside them the wall that hides the landing of the stairs
    if (!k) for (const s of [-1, 1]) { const x = s < 0 ? posts[0] : posts[1], wall = s < 0 ? A : B, y0 = -ceil - 0.3, t = r.t * 0.42; for (const [to, deep] of [[x - s * 2.4, 1.6], [wall, 2.55]] as const) { const w = Math.sign(to - x), p: V[] = [[x, y0 - deep, r.z + t], [to, w === s ? y0 - deep : y0, r.z + t], [to, y0 + 0.05, r.z + t], [x, y0 + 0.05, r.z + t]], q = p.map(([a, b]): V => [a, b, r.z - t]); shell.face(facing(w, p), UNDER).face(facing(-w, q), UNDER).face(facing(-w, [p[0], p[1], q[1], q[0]]), UNDER); } } }
  // the posts: thick ones in the two outer rows, with a sign to go slow on those
  for (const [i, r] of ROWS.entries()) for (const x of posts) { const g = over(x, r.z), y1 = i === 0 ? -back : i === 3 ? -front : -ceil; shell.box(x, g - 0.6, r.z, r.t, y1 - g + 0.62, r.t, i % 3 ? UNDER : SAGE); if (i % 3 === 0) { place(x, r.z + (i ? 1 : -1) * (r.t / 2 + 0.02), i ? 0 : Math.PI); slow(trim, g + (i ? 2.3 : 3.1)); place(0, 0); } }
  for (const z of [-6.6, 1, 7]) trim.box(MID, -ceil - 0.12, z, 0.5, 0.12, 0.34, DARK).box(MID, -ceil - 0.17, z, 0.4, 0.05, 0.26, look('plain', 0.75, 0.74, 0.66, 0.35));
  for (const s of [-1, 1] as const) {
    const wall = s < 0 ? A : B, i = -s, foot = footOf(over, 0, s), inner = wall + i * STAIRS.wide, deep = wall + i * STAIRS.deep, { z0: zf, z1: zt, end: ze, tower, y: ly, steps } = STAIRS, dug = Math.min(over(wall + i, n), over(wall + i, z1)) - 0.8, flat = (p: V[], l = UNDER) => shell.face(facing(-s, p), l);
    // the walls beside the road
    flat([[wall, dug, n], [wall, dug, s_ + 0.5], [wall, -ceil, s_ + 0.5], [wall, -ceil, n]].reverse() as V[]); for (const y of [-3.1, -4.85]) trim.beam([wall + i * 0.004, y, n + 0.4], [wall + i * 0.004, y, s_], 0.014, 0.035, shaded(UNDER, 0.55));
    // where the wall is thick, it comes round toward the road
    const curve: [number, number][] = [[deep, ze], [deep, ze - 1.1], ...Array.from({ length: 8 }, (_, k): [number, number] => { const a = ((k + 1) / 8) * (Math.PI / 2); return [wall + i * STAIRS.deep * Math.cos(a), ze - 1.1 - (ze - 1.1 - tower) * Math.sin(a)]; })];
    for (let k = 1; k < curve.length; k++) { const [x0, za] = curve[k - 1], [x1, zb] = curve[k], g = Math.min(over(x0, za), over(x1, zb)) - 0.6, nor = (j: number): V => { const p = curve[Math.max(0, j - 1)], q = curve[Math.min(curve.length - 1, j + 1)], d = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [(-(q[1] - p[1]) / d) * i, 0, ((q[0] - p[0]) / d) * i]; }, p: V[] = [[x0, g, za], [x1, g, zb], [x1, -ceil, zb], [x0, -ceil, za]], f = [nor(k - 1), nor(k), nor(k), nor(k - 1)]; shell.face(facing(i, p), UNDER, [x0, g, za], i > 0 ? f : [...f].reverse()); }
    // the stairs up to a door that is shut, with a rail
    const tread = shaded(UNDER, 0.9), run = (zf - zt) / steps, rise = (ly - foot) / steps; for (let k = 0; k < steps; k++) { const z = zf - k * run, y = foot + k * rise, u = y + rise, g = over(inner, z) - 0.4; flat([[wall, y, z], [inner, y, z], [inner, u, z], [wall, u, z]], shaded(tread, 0.8)); flat([[wall, u, z], [inner, u, z], [inner, u, z - run], [wall, u, z - run]], tread); flat([[inner, g, z], [inner, g, z - run], [inner, u, z - run], [inner, u, z]]); }
    flat([[wall, ly, zt], [inner, ly, zt], [inner, ly, ze], [wall, ly, ze]], tread); flat([[inner, over(inner, zt) - 0.5, zt], [inner, over(inner, ze) - 0.5, ze], [inner, ly, ze], [inner, ly, zt]]);
    const rail = (z: number, y: number): V => [inner - i * 0.06, y, z], h = 0.95; for (const v of [h, h * 0.5]) trim.beam(rail(zf - 0.1, foot + v), rail(zt, ly + v), 0.045, 0.045, DARK).beam(rail(zt, ly + v), rail(ze, ly + v), 0.045, 0.045, DARK); for (let k = 0; k <= 6; k++) { const t = k / 6, z = zf - 0.1 - t * (zf - 0.1 - zt), y = foot + t * (ly - foot); trim.post(inner - i * 0.06, y, z, 0.045, h, DARK); } trim.post(inner - i * 0.06, ly, (zt + ze) / 2, 0.045, h, DARK).beam([wall + i * 0.09, foot + h, zf - 0.6], [wall + i * 0.09, ly + h, zt], 0.045, 0.045, DARK);
    // the paving beside the road, a hand higher where the sidewalk runs
    const p0 = s < 0 ? A : 3.6, p1 = s < 0 ? -3.55 : B, up = s < 0 ? 0.045 : 0.15; for (let z = n; z < z1 - 0.01; z += 2.1) { const q = Math.min(z1, z + 2.1), e = (v: number) => over(s < 0 ? -4 : 3, v) + up; shell.face([[p0, e(q), q], [p1, e(q), q], [p1, e(z), z], [p0, e(z), z]], s < 0 ? shaded(RAW, 0.62) : RAW); if (s > 0) shell.face([[p0, e(z) - 0.3, z], [p0, e(q) - 0.3, q], [p0, e(q), q], [p0, e(z), z]], shaded(RAW, 0.85)); }
    // the wall over the landing, with the door in it, and a red double door for the cellar at the foot of the thick part
    { const z = ze, x0 = Math.min(wall, deep), L = STAIRS.deep, door: Hole = s < 0 ? { from: 0.32, to: 1.34, y0: ly, y1: ly + 2.05 } : { from: L - 1.34, to: L - 0.32, y0: ly, y1: ly + 2.05 }, g = over((wall + deep) / 2, z) - 0.5;
      place(x0, z); wallFace(shell, L, g, -ceil, [door], UNDER); doorIn(c, door, 'panels', REDDOOR, shaded(REDDOOR, 0.8), null, 0.14, 0.04, false, RAW); if (old > 0) boardsOver(trim, door, rnd); place(0, 0); }
  }
}
/** A yellow sign on its corner, on a wall that faces +z: go slow. */
function slow(k: Crew['trim'], y: number) {
  const p = (r: number, z: number): V[] => [[0, y - r, z], [r, y, z], [0, y + r, z], [-r, y, z]]; k.top = null; k.face(p(0.68, 0.004), YELLOW).face(p(0.63, 0.008), LETTER).face(p(0.59, 0.012), YELLOW); letters(k, 'SLOW', 0, y - 0.13, 0.26, 0.018, LETTER, 0.2);
}

/** The entrance: a porch of brick with a gable, and doors of glass. The frame is the wall's, its middle at 0. */
function porch(c: Crew, ground: number, rnd: () => number) {
  const { shell, trim } = c, { half: w, out: d, pier: p } = PORCH, y0 = 5.75, y1 = 7.35, W = w + 0.16, g = Math.min(ground, -0.4) - 0.5, lintel = 2.82, over = 3.95, main = (y: number) => HANG - (y - eaves) / SLOPE; shell.top = trim.top = y1;
  // doors, set back in the wall
  const door: Hole = { from: -1.7, to: 1.7, y0: 0, y1: 2.75 }; quad(shell, -w, w, -0.14, y0, 0.07, BRICK); quad(shell, door.from, door.to, 0, door.y1, 0.075, DARK); for (const k of [-1, 1]) doorIn({ shell, trim, panes: c.panes }, { from: k < 0 ? -1.62 : 0.02, to: k < 0 ? -0.02 : 1.62, y0: 0, y1: 2.7 }, 'glass', GLASSDOOR, GLASSDOOR, behind(3.2, 77), -0.08, 0.04, true, RAW);
  for (const s of [-1, 1]) {
    const x = s * (w - p / 2); shell.box(x, g, d - p / 2, p, y0 - g, p, BRICK).box(x, g, d - p / 2, p + 0.14, -0.05 - g, p + 0.14, RAW).box(x, 0.85, d - p / 2, p + 0.05, 0.09, p + 0.05, shaded(BRICK, 0.75));
    // the sides: brick over the opening
    shell.face(facing(s, [[s * w, over, d], [s * w, over, 0], [s * w, y0, 0], [s * w, y0, d]]), BRICK).face(facing(-s, [[s * (w - 0.35), over, d], [s * (w - 0.35), over, 0], [s * (w - 0.35), y0, 0], [s * (w - 0.35), y0, d]]), BRICK); shell.beam([s * (w - 0.17), lintel + 0.12, d - p], [s * (w - 0.17), lintel + 0.12, 0], 0.34, 0.25, FRAME).beam([s * (w - 0.17), over - 0.09, d - p], [s * (w - 0.17), over - 0.09, 0], 0.36, 0.2, FRAME);
    // over the big roof its side is plaster
    shell.face(facing(s, [[s * w, eaves + 0.25, 0], [s * w, y0, main(y0)], [s * w, y0, 0]]), PALE);
  }
  // the front: a gable of brick on two white beams, with panes between them
  shell.face([[-w + p, over, d - 0.12], [w - p, over, d - 0.12], [w - p, y0, d - 0.12], [-w + p, y0, d - 0.12]], BRICK).face([[w - p, over, d - 0.5], [-w + p, over, d - 0.5], [-w + p, y0, d - 0.5], [w - p, y0, d - 0.5]], BRICK).face([[-w, y0, d], [w, y0, d], [0, y0 + (y1 - y0) * (w / W), d]], BRICK).face([[-w, y0 - 0.08, d], [w, y0 - 0.08, d], [w, y0, d], [-w, y0, d]], BRICK).face([[-w, y0 - 0.08, d], [-w, y0 - 0.08, d - 0.14], [w, y0 - 0.08, d - 0.14], [w, y0 - 0.08, d]], BRICK).face([[-0.07, y1 + 0.012, d + 0.426], [0, y1 - 0.12, d + 0.426], [0.07, y1 + 0.012, d + 0.426], [0, y1 + 0.051, d + 0.426]], FRAME);
  shell.beam([-w + p, lintel + 0.12, d - 0.3], [w - p, lintel + 0.12, d - 0.3], 0.44, 0.25, FRAME, [0, 1, 0]).beam([-w + p, over - 0.09, d - 0.3], [w - p, over - 0.09, d - 0.3], 0.44, 0.2, FRAME, [0, 1, 0]); for (let k = 0; k <= 8; k++) trim.box(-w + p + 0.03 + (k / 8) * (2 * (w - p) - 0.06), lintel + 0.24, d - 0.3, 0.05, 0.72, 0.06, FRAME); trim.beam([-w + p, lintel + 0.6, d - 0.3], [w - p, lintel + 0.6, d - 0.3], 0.05, 0.05, FRAME);
  // its own small roof runs back into the big one
  for (const s of [-1, 1]) { const e: V[] = [[s * W, y0 - 0.02, d + 0.4], [s * W, y0 - 0.02, main(y0)], [0, y1, main(y1)], [0, y1, d + 0.4]]; shell.face(facing(s, e), SHINGLE).beam([s * W, y0 - 0.12, d + 0.38], [0, y1 - 0.1, d + 0.38], 0.09, 0.26, FRAME, [0, 1, 0]).beam([s * W, y0 - 0.1, d + 0.4], [s * W, y0 - 0.1, main(y0)], 0.1, 0.18, GUTTER); shell.face(facing(-s, [[s * W, y0 - 0.03, d + 0.38], [s * W, y0 - 0.03, 0], [0, y1 - 0.04, 0], [0, y1 - 0.04, d + 0.38]]), PALE); }
  shell.face([[-w, y0 - 0.03, d], [-w, y0 - 0.03, 0], [w, y0 - 0.03, 0], [w, y0 - 0.03, d]], PALE);
  // the floor, the steps, a ramp with a rail, and low walls on both sides
  shell.slab(-w, w, g, -0.08, 0, d, RAW);
  for (let k = 1; k <= PORCH.steps; k++) shell.slab(-w + 0.2, w - 0.2, g, PORCH.y - k * PORCH.rise, d + (k - 1) * PORCH.run, d + k * PORCH.run, RAW); for (const s of [-1, 1]) shell.slab(s < 0 ? -w - 3.4 : w + 0.1, s < 0 ? -w - 0.1 : w + 3.4, g, -0.12, d - 0.35, d, RAW); letters(trim, 'HIGH SCHOOL', w + 1.75, -0.5, 0.2, d + 0.01, FRAME, 0.17);
  for (const y of [0.45, 0.9]) trim.beam([-w - 0.1, y - 0.1, 1.9], [-w - 8.2, y - 0.6, 1.9], 0.045, 0.045, FRAME); for (let k = 0; k <= 5; k++) { const t = k / 5; trim.post(-w - 0.15 - t * 8, -0.9, 1.9, 0.045, 1.7 - t * 0.5, FRAME); }
  void rnd;
}
/** The walls of blocks east of the road, with a fence on top. */
function held(at: (c: Crew, x: number, z: number, yaw?: number) => Crew, pairAt: PairAt, groundAt: Land, F: number) {
  const wire = look('plain', 0.05, 0.055, 0.055, 0.6), H = 1.5;
  for (const h of holds(groundAt, F)) {
    const L = h.z1 - h.z0, c = at(pairAt(HOLD.x, (h.z0 + h.z1) / 2), HOLD.x, h.z0, -Math.PI / 2), { shell, trim } = c, ya = h.a - F, yb = h.b - F, y0 = h.y0 - F, t = HOLD.thick, y = (u: number) => ya + ((yb - ya) * u) / L; shell.top = trim.top = Math.max(ya, yb);
    shell.face([[0, y0, 0], [L, y0, 0], [L, yb, 0], [0, ya, 0]], BLOCK).face([[0, ya, 0.04], [L, yb, 0.04], [L, yb, -t], [0, ya, -t]], CAP).face([[0, ya - 0.13, 0.04], [L, yb - 0.13, 0.04], [L, yb, 0.04], [0, ya, 0.04]], CAP).face([[L, yb - 1.2, -t], [0, ya - 1.2, -t], [0, ya, -t], [L, yb, -t]], CAP); for (const u of [0, L]) shell.face(facing(u ? 1 : -1, [[u, y0, 0], [u, y0, -t], [u, y(u), -t], [u, y(u), 0]]), BLOCK);
    // a row of blocks is a hand and a half high, and each has a dark joint under it
    for (let v = Math.ceil((y0 + 0.5) / 0.203) * 0.203; v < Math.max(ya, yb) - 0.15; v += 0.203) { const cut = Math.abs(yb - ya) < 0.01 ? L : Math.min(L, Math.max(0, ((v + 0.15 - ya) / (yb - ya)) * L)), [p, q] = v < Math.min(ya, yb) - 0.15 ? [0, L] : yb > ya ? [cut, L] : [0, cut]; if (q - p > 0.05) trim.face([[p, v - 0.012, 0.006], [q, v - 0.012, 0.006], [q, v + 0.012, 0.006], [p, v + 0.012, 0.006]], shaded(BLOCK, 0.55)); }
    trim.top = null; trim.post(0.02, ya, -0.16, 0.06, H + 0.05, wire).beam([0, ya + H, -0.16], [L, yb + H, -0.16], 0.045, 0.045, wire).beam([0, ya + 0.06, -0.16], [L, yb + 0.06, -0.16], 0.02, 0.02, wire);
    for (let u = -H + 0.12; u < L; u += 0.17) for (const s of [1, -1]) { const a = Math.max(0, u), b = Math.min(L, u + H); if (b - a < 0.05) continue; const m = L / 2, p = m + s * (a - m), q = m + s * (b - m), e = 0.006, f: V[] = [[p, y(p) + a - u - e, -0.16], [q, y(q) + b - u - e, -0.16], [q, y(q) + b - u + e, -0.16], [p, y(p) + a - u + e, -0.16]]; if (s < 0) f.reverse(); trim.face(f, wire).face([...f].reverse(), wire); }
  }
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
