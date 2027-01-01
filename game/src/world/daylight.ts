/**
 * How daylight gets into a room: in through its windows and doors, past the walls between the rooms, and a little from wall to wall.
 * Every opening is worked out once, on a grid over the room; opening a door or boarding a window only adds them up again. Pure rules, no drawing.
 */
import { baysOf } from './bays';
import type { Block, Hole, Inside } from './inside';
import { INNER, THICK } from './thick';

/** Squares across the front, into the building, and heights: at the floor, at the chest, under the ceiling. */
export const NX = 48, ND = 48, NY = 3;
const AREA = NX * ND;
/** It is worked out on that grid and drawn from one this many times as fine: a wall is thinner than a square, and so each half of it has the light of its own side. */
const FINE = 2;
export const GX = NX * FINE, GD = ND * FINE;
/** One way for light to get in. `nx`, `nd`: straight out of it, in the building's own frame. */
export type Opening = { x: number; d: number; half: number; y0: number; y1: number; nx: number; nd: number; door: boolean };
/** For each opening how much of its light gets to each square (`much`, three heights one after the other) and where it comes from; `shade`: how hidden each square is by walls and furniture. `takes`: which four squares each fine one is mixed from, and how much of each. */
export type Lit = { openings: Opening[]; much: Float32Array[]; fromX: Float32Array[]; fromD: Float32Array[]; shade: Float32Array; takes: { from: Uint16Array; part: Float32Array } };

/** The windows and outside doors of a room, one wall after another: along the front, up the right side, along the back, down the left side. */
export function openingsOf(s: Bare): Opening[] {
  // the two rows of small panes in the doors for engines: together about half as wide as the door. Under the one that stands open there is room for as much, past what stands in it
  const bays = baysOf(s).map((h, i): Opening => ({ x: (h.from + h.to) / 2, d: 0, nx: 0, nd: -1, half: (h.to - h.from) / 4, ...(s.ajar && !i ? { y0: 0.4, y1: s.ajar } : { y0: h.y1 * 0.42, y1: h.y1 * 0.78 }), door: false }));
  return [...s.outer.flatMap(({ side: { L }, windows, doors }, n) => [...windows.map((h) => ({ h, door: false })), ...doors.map((h) => ({ h, door: true }))].map(({ h, door }) => {
    const t = (h.from + h.to) / 2, base = { half: (h.to - h.from) / 2, y0: h.y0, y1: h.y1, door };
    return n === 0 ? { ...base, x: t, d: 0, nx: 0, nd: -1 } : n === 1 ? { ...base, x: s.W, d: t, nx: 1, nd: 0 } : n === 2 ? { ...base, x: L - t, d: s.D, nx: 0, nd: 1 } : { ...base, x: 0, d: L - t, nx: -1, nd: 0 };
  })), ...bays];
}
/** The middle of a square, in the building's own frame. */
export const middle = (s: { W: number; D: number }, i: number, j: number) => ({ x: THICK + ((i + 0.5) / NX) * (s.W - 2 * THICK), d: THICK + ((j + 0.5) / ND) * (s.D - 2 * THICK) });

type Box = { x0: number; x1: number; d0: number; d1: number };
/** Does the line from (ax, ad) to (bx, bd) go through this box? */
function cuts(ax: number, ad: number, bx: number, bd: number, w: Box): boolean {
  let t0 = 0, t1 = 1; const vx = bx - ax, vd = bd - ad;
  if (Math.abs(vx) < 1e-9) { if (ax <= w.x0 || ax >= w.x1) return false; } else { const p = (w.x0 - ax) / vx, q = (w.x1 - ax) / vx; t0 = Math.max(t0, Math.min(p, q)); t1 = Math.min(t1, Math.max(p, q)); }
  if (Math.abs(vd) < 1e-9) { if (ad <= w.d0 || ad >= w.d1) return false; } else { const p = (w.d0 - ad) / vd, q = (w.d1 - ad) / vd; t0 = Math.max(t0, Math.min(p, q)); t1 = Math.min(t1, Math.max(p, q)); }
  return t1 - t0 > 1e-6;
}
const off = (v: number, lo: number, hi: number) => Math.max(lo - v, v - hi, 0);
/** How much of the light a tall shelf lets past. */
const PAST = 0.4;

/** Which squares each fine one is mixed from: those round it, but none in a wall and none on the wall's other side. */
function* mixed(walls: Uint8Array, solid: Box[], X: Float32Array, D: Float32Array): Generator<void, Lit['takes']> {
  const from = new Uint16Array(GX * GD * 4), part = new Float32Array(GX * GD * 4), wide = X[1] - X[0], deep = D[1] - D[0];
  // what counts is which side of a wall's middle something is on
  const middles = solid.map((w): Box => { const x = (w.x0 + w.x1) / 2, d = (w.d0 + w.d1) / 2; return w.x1 - w.x0 > w.d1 - w.d0 ? { ...w, d0: d - 1e-4, d1: d + 1e-4 } : { ...w, x0: x - 1e-4, x1: x + 1e-4 }; });
  for (let q = 0; q < GD; q++) {
    for (let p = 0; p < GX; p++) {
      const u = (p + 0.5) / FINE - 0.5, v = (q + 0.5) / FINE - 0.5, i = Math.min(NX - 2, Math.max(0, Math.floor(u))), j = Math.min(ND - 2, Math.max(0, Math.floor(v))), a = Math.min(1, Math.max(0, u - i)), b = Math.min(1, Math.max(0, v - j));
      const c = j * NX + i, f = (q * GX + p) * 4, near = walls[c] || walls[c + 1] || walls[c + NX] || walls[c + NX + 1], x = X[0] + u * wide, d = D[0] + v * deep;
      const open = (ci: number, cj: number) => !walls[cj * NX + ci] && !middles.some((w) => cuts(x, d, X[ci], D[cj], w));
      let sum = 0; for (let k = 0; k < 4; k++) { const ci = i + (k & 1), cj = j + (k >> 1), w = (k & 1 ? a : 1 - a) * (k >> 1 ? b : 1 - b); from[f + k] = cj * NX + ci; part[f + k] = w > 0 && (!near || open(ci, cj)) ? w : 0; sum += part[f + k]; }
      if (sum > 0.02) { for (let k = 0; k < 4; k++) part[f + k] /= sum; continue; }
      // in the wall, or close to it: the nearest square on this side
      let best = Infinity, to = c; for (let cj = Math.max(0, j - 3); cj <= Math.min(ND - 1, j + 4); cj++) for (let ci = Math.max(0, i - 3); ci <= Math.min(NX - 1, i + 4); ci++) { const far = (X[ci] - x) ** 2 + (D[cj] - d) ** 2; if (far < best && open(ci, cj)) { best = far; to = cj * NX + ci; } }
      from[f] = to; part[f] = 1; part[f + 1] = part[f + 2] = part[f + 3] = 0;
    }
    if (q % 6 === 5) yield;
  }
  return { from, part };
}

/** All that the light needs to know of a building: plain numbers and words, so that it can be sent to the worker. */
export type Bare = Pick<Inside, 'plan' | 'W' | 'D' | 'ceiling' | 'ajar' | 'roll' | 'roll2' | 'roll3'> & { outer: { side: { L: number }; windows: Hole[]; doors: Hole[] }[]; blocks: Pick<Block, 'what' | 'x0' | 'x1' | 'd0' | 'd1' | 'y0' | 'y1' | 'gone'>[] };
export function bare(s: Inside): Bare {
  const hole = ({ from, to, y0, y1 }: Hole): Hole => ({ from, to, y0, y1 });
  return { plan: s.plan, W: s.W, D: s.D, ceiling: s.ceiling, ajar: s.ajar, roll: s.roll && hole(s.roll), roll2: s.roll2 && hole(s.roll2), roll3: s.roll3 && hole(s.roll3), outer: s.outer.map((o) => ({ side: { L: o.side.L }, windows: o.windows.map(hole), doors: o.doors.map(hole) })), blocks: s.blocks.map(({ what, x0, x1, d0, d1, y0, y1, gone }) => ({ what, x0, x1, d0, d1, y0, y1, gone })) };
}
/** Works it out a bit at a time: stops after every opening, so it can be spread over frames. */
export function* spread(s: Bare): Generator<void, Lit> {
  const openings = openingsOf(s), solid = s.blocks.filter((b) => b.what === 'inner' && b.y0 < 0.1), tall = s.blocks.filter((b) => !b.gone && b.what !== 'inner' && b.what !== 'wall' && b.what !== 'boards' && b.y0 < 0.1 && b.y1 > 1.45);
  const walls = new Uint8Array(AREA), heights = [0.12, 1.25, Math.max(1.6, s.ceiling - 0.2)], X = new Float32Array(NX), D = new Float32Array(ND);
  for (let i = 0; i < NX; i++) X[i] = middle(s, i, 0).x;
  for (let j = 0; j < ND; j++) D[j] = middle(s, 0, j).d;
  const wide = (X[1] - X[0]) / 2, deep = (D[1] - D[0]) / 2;
  for (const w of solid) for (let j = 0; j < ND; j++) for (let i = 0; i < NX; i++) { // thin walls still take up a whole row of squares
    const mx = (w.x0 + w.x1) / 2, md = (w.d0 + w.d1) / 2, across = w.x1 - w.x0 > w.d1 - w.d0;
    if (across ? Math.abs(D[j] - md) <= Math.max(deep, INNER / 2) + 1e-6 && X[i] > w.x0 - wide * 0.5 && X[i] < w.x1 + wide * 0.5 : Math.abs(X[i] - mx) <= Math.max(wide, INNER / 2) + 1e-6 && D[j] > w.d0 - deep * 0.5 && D[j] < w.d1 + deep * 0.5) walls[j * NX + i] = 1;
  }
  const much: Float32Array[] = [], fromX: Float32Array[] = [], fromD: Float32Array[] = [];
  for (const o of openings) {
    const a = new Float32Array(AREA * NY), fx = new Float32Array(AREA * NY), fd = new Float32Array(AREA * NY), mean = new Float32Array(AREA), n = o.half > 0.9 ? 5 : 3, part = ((o.half * 2) / n) * (o.y1 - o.y0), sill = o.y0 + (o.y1 - o.y0) * 0.5;
    for (let j = 0; j < ND; j++) for (let i = 0; i < NX; i++) {
      const c = j * NX + i, x = X[i], d = D[j]; if (walls[c]) continue;
      for (let k = 0; k < n; k++) {
        const t = ((k + 0.5) / n - 0.5) * 2 * o.half, px = o.x + (o.nd ? t : 0) - o.nx * THICK, pd = o.d + (o.nx ? t : 0) - o.nd * THICK, dx = px - x, dd = pd - d, face = dx * o.nx + dd * o.nd;
        if (face <= 0 || solid.some((w) => cuts(x, d, px, pd, w))) continue;
        let left = 1; for (const w of tall) if (cuts(x, d, px, pd, w)) left *= PAST;
        for (let h = 0; h < NY; h++) {
          const dy = Math.max(0, Math.abs(sill - heights[h]) - (o.y1 - o.y0) * 0.25), r2 = dx * dx + dd * dd + dy * dy + 0.12, r = Math.sqrt(r2), v = (part * (face / r) * left) / r2 / 6.28, q = h * AREA + c;
          a[q] += v; fx[q] += (v * dx) / r; fd[q] += (v * dd) / r; mean[c] += v / NY;
        }
      }
    }
    // from wall to wall, and round the corners into the next room: four sweeps, each from another corner
    const glow = new Float32Array(AREA), KEEP = 0.988, FEED = 0.05;
    for (let turn = 0; turn < 10; turn++) for (const [si, sj] of [[1, 1], [-1, -1], [1, -1], [-1, 1]]) for (let jj = 0; jj < ND; jj++) for (let ii = 0; ii < NX; ii++) {
      const i = si > 0 ? ii : NX - 1 - ii, j = sj > 0 ? jj : ND - 1 - jj, c = j * NX + i; if (walls[c]) continue;
      let sum = 0, m = 0; if (i > 0 && !walls[c - 1]) { sum += glow[c - 1]; m++; } if (i < NX - 1 && !walls[c + 1]) { sum += glow[c + 1]; m++; } if (j > 0 && !walls[c - NX]) { sum += glow[c - NX]; m++; } if (j < ND - 1 && !walls[c + NX]) { sum += glow[c + NX]; m++; }
      glow[c] = mean[c] * FEED + (m ? (sum / m) * KEEP : 0);
    }
    for (let j = 0; j < ND; j++) for (let i = 0; i < NX; i++) {
      const c = j * NX + i, g = glow[c]; if (walls[c] || g <= 0) continue;
      const at = (k: number, ok: boolean) => (ok && !walls[k] ? glow[k] : g), gx = (at(c + 1, i < NX - 1) - at(c - 1, i > 0)) / wide, gd = (at(c + NX, j < ND - 1) - at(c - NX, j > 0)) / deep, L = Math.hypot(gx, gd) + g * 0.35;
      for (let h = 0; h < NY; h++) { const q = h * AREA + c; a[q] += g; fx[q] += (g * 0.6 * gx) / L; fd[q] += (g * 0.6 * gd) / L; }
    }
    much.push(a); fromX.push(fx); fromD.push(fd); yield;
  }
  const shade = new Float32Array(AREA * NY), standing = s.blocks.filter((b) => !b.gone && b.what !== 'wall' && b.what !== 'boards' && b.y0 < 0.3);
  for (let j = 0; j < ND; j++) for (let i = 0; i < NX; i++) {
    const c = j * NX + i, x = X[i], d = D[j], edge = Math.min(x - THICK, s.W - THICK - x, d - THICK, s.D - THICK - d);
    let low = 1 - 0.4 * Math.exp(-edge / 0.28), mid = 1 - 0.18 * Math.exp(-edge / 0.35); const high = 1 - 0.34 * Math.exp(-edge / 0.32);
    for (const b of standing) { const far = Math.hypot(off(x, b.x0, b.x1), off(d, b.d0, b.d1)); if (far > 1.4) continue; const k = Math.min(1, b.y1 / 0.8); low *= 1 - (far ? 0.42 : 0.68) * k * Math.exp(-far / 0.24); if (b.y1 > 1.2) mid *= 1 - 0.3 * Math.exp(-far / 0.3); }
    shade[c] = low; shade[AREA + c] = mid; shade[2 * AREA + c] = high;
  }
  return { openings, much, fromX, fromD, shade, takes: yield* mixed(walls, solid, X, D) };
}
/** All of it at once. */
export function lightOf(s: Bare): Lit { const g = spread(s); for (let r = g.next(); ; r = g.next()) if (r.done) return r.value; }

/** How bright a square looks for how much of the sky it sees: eyes get used to a dark room. */
export const seen = (much: number) => 1 - Math.exp(-9 * much);
const plain = new Float32Array(AREA * NY * 4), all_ = [new Float32Array(AREA * NY), new Float32Array(AREA * NY), new Float32Array(AREA * NY), new Float32Array(AREA * NY)] as const;
/** Adds the openings up into four bytes for each square of the fine grid: how bright (its root), where from (across and in), and how much of it is the sun's. `through`: how much each lets in, 0 to 1. `sun`: how much brighter each is for the sun shining in at it. */
export function blend(lit: Lit, through: number[], sun: number[], out: Uint8Array, at = 0): void {
  const { openings, much, fromX, fromD, shade, takes: { from, part } } = lit, n = openings.length;
  // one opening after the other, so each row of numbers is read from front to back
  const [sums, warms, xs, ds] = all_; for (const a of all_) a.fill(0);
  for (let k = 0; k < n; k++) { const w = through[k]; if (!w) continue; const more = w * (1 + sun[k]), sunny = w * sun[k], m = much[k], fx = fromX[k], fd = fromD[k]; for (let q = 0; q < AREA * NY; q++) { sums[q] += m[q] * more; warms[q] += m[q] * sunny; xs[q] += fx[q] * more; ds[q] += fd[q] * more; } }
  for (let q = 0; q < AREA * NY; q++) {
    const sum = sums[q], x = xs[q], d = ds[q], warm = warms[q], e = q * 4, t = sum || 1;
    plain[e] = Math.sqrt(seen(sum) * shade[q]) * 255; plain[e + 1] = (Math.max(-1, Math.min(1, x / t)) * 0.5 + 0.5) * 255; plain[e + 2] = (Math.max(-1, Math.min(1, d / t)) * 0.5 + 0.5) * 255; plain[e + 3] = Math.min(1, warm / t) * 255;
  }
  for (let h = 0, e = at; h < NY; h++) for (let f = 0, base = h * AREA; f < from.length; f += 4) {
    const p = (base + from[f]) * 4, q = (base + from[f + 1]) * 4, r = (base + from[f + 2]) * 4, s = (base + from[f + 3]) * 4, a = part[f], b = part[f + 1], g = part[f + 2], i = part[f + 3];
    for (let c = 0; c < 4; c++) out[e++] = 0.5 + plain[p + c] * a + plain[q + c] * b + plain[r + c] * g + plain[s + c] * i;
  }
}
/** How bright it is at a spot on the floor (0 to 1), for the rules and the tests. */
export function brightAt(s: Inside, lit: Lit, x: number, d: number, through: number[], height = 1): number {
  const i = Math.min(NX - 1, Math.max(0, Math.floor(((x - THICK) / (s.W - 2 * THICK)) * NX))), j = Math.min(ND - 1, Math.max(0, Math.floor(((d - THICK) / (s.D - 2 * THICK)) * ND))), q = height * AREA + j * NX + i;
  return seen(lit.much.reduce((m, a, k) => m + a[q] * through[k], 0));
}
export type { Block };
