/** The buildings you can go into: their walls with real openings, and what stands in them (`plans.ts` lays out the rooms). Pure rules, no drawing. */
import type { Kit } from './kit';
import type { Spot } from '../loot/loot';
import type { Pt } from '../land/valley/types';
import { browsed } from '../loot/shops';
import type { Decor, Fit, Row, Stock, Zone } from './lay';
import { PLANS, type PlanName } from './plans';
import { along, type Plot, type Side } from './plots';
import { INNER, THICK } from './thick';
import type { ThingName } from './things';

/** Things from the pack that stand on the floor (`dressing.ts`). */
export type Stood = 'plant' | 'chair' | 'boxes' | 'drum' | 'tires';
export type What = 'wall' | 'inner' | 'counter' | 'shelf' | 'crate' | 'bench' | 'boards' | 'sofa' | 'table' | 'screen' | 'books' | 'bed' | 'dresser' | 'cabinet' | 'fridge' | 'stove' | 'tub' | 'toilet' | 'stool' | 'desk' | 'tools' | 'armchair' | 'nightstand' | 'seat' | 'rack' | /** Part of the fire engine: solid, and drawn with the cars (`cars/rigs.ts`). */ 'rig' | Stood | /** Something from the pack: which one is in `thing`. */ 'thing' | /** Made in code: which one is in `fit`. */ 'fitting';
/** A solid box in the building's own frame: `x` along the front, `d` into the building, `y` over the floor. */
export type Block = {
  what: What; x0: number; x1: number; d0: number; d1: number; y0: number; y1: number;
  /** Which way its front looks. */ to?: 'x+' | 'x-' | 'd+' | 'd-';
  /** What sort of place it is to search, if it is one. */ spot?: Spot;
  thing?: ThingName; /** Against its own size. */ size?: number; /** How it is made, if not the usual way. */ fit?: Fit; /** What was on its shelves. */ stock?: Stock;
  /** One section of a long row: how many of them the row has. */ parts?: number;
  /** Taken apart: it is not there any more. It keeps its place in the list, so the others keep their luck. */ gone?: boolean;
};
export type Hole = { from: number; to: number; y0: number; y1: number; /** Draws the bars between its panes, for a window you can go through (`fronts.ts` knows how they look): whole, or snapped by `rnd`. */ bars?(k: Kit, rnd: (() => number) | null): void };
/** One outside wall, looked at from outside: its pieces as [from, to, bottom, top], and its openings. */
export type Outer = { side: Side; pieces: number[][]; windows: Hole[]; doors: Hole[] };
export type Inside = {
  plan: PlanName; front: Side; W: number; D: number; floor: number; ceiling: number; /** Top of the walls over the floor. */ top: number; blocks: Block[]; outer: Outer[];
  doors: { d: number; out: -1 | 1; hole: Hole }[];
  /** Its rooms and how they are done up, the walls between them, and what hangs and lies about. */ zones?: Zone[]; inner?: Row[]; decor?: Decor[]; /** A door on the street that rolls up, shut for good. */ roll?: Hole; /** One more beside it. */ roll2?: Hole; /** And a third. */ roll3?: Hole; /** The first of them stands open this far, with something in it that keeps you out (m). */ ajar?: number;
  at(x: number, d: number): Pt; into(x: number, z: number): { x: number; d: number }; outline(b: Block): Pt[];
  /** The floor or the doorstep here, or -Infinity. */
  floorAt(x: number, z: number): number;
  roofAt(x: number, z: number, feet: number): number;
};
export { INNER, THICK };
export const PARAPET = 4.35;
/** How far a doorstep slopes out from a door (m). */
const STEP = 1.3;
/** A wall, not something standing in the room. */
export const isWall = (b: { what: What }) => b.what === 'wall' || b.what === 'inner';

/** A wall from 0 to `length` with holes in it, as pieces: [from, to, bottom, top]. */
export function pierced(length: number, holes: Hole[], top: number, start = 0): number[][] {
  const out: number[][] = []; let at = start;
  for (const h of [...holes].sort((a, b) => a.from - b.from)) {
    out.push([at, h.from, 0, top]);
    if (h.y0 > 0) out.push([h.from, h.to, 0, h.y0]);
    out.push([h.from, h.to, h.y1, top]);
    at = h.to;
  }
  return [...out, [at, length, 0, top]].filter(([a, b, y0, y1]) => b - a > 1e-3 && y1 - y0 > 1e-3);
}

/** `plot.front` is the street side. */
export function insideOf(plot: Plot, plan: PlanName, groundAt: (x: number, z: number) => number): Inside {
  const side = plot.front, front = plot.sides[side], n = plot.sides.length, W = front.L, D = Math.min(plot.sides[(side + 1) % n].L, plot.sides[(side + n - 1) % n].L);
  const at = (x: number, d: number) => along(front, x, -d), T = THICK;
  let high = -Infinity;
  for (let x = 0; x <= W; x += 0.5) for (let d = 0; d <= D; d += 0.5) { const p = at(x, d); high = Math.max(high, groundAt(p.x, p.z)); }
  const floor = high + 0.06, tall = plot.measured ? plot.top - floor : plot.storey * plot.floors, top = plot.roof === 'flat' && !plot.measured ? PARAPET : tall, { door, back, shown, lights, high: panes = [], roll, roll2, roll3, ceiling, rows, things, zones, decor, ajar } = PLANS[plan](W, D, plot.door, tall / plot.floors);
  const blocks: Block[] = [], row = (what: 'wall' | 'inner', d0: number, d1: number, pieces: number[][]) => { for (const [x0, x1, y0, y1] of pieces) blocks.push({ what, x0, x1, d0, d1, y0, y1 }); };
  // no windows where another building stands
  const right = plot.blind.includes((side + 1) % n) ? [] : lights, left = plot.blind.includes((side + n - 1) % n) ? [] : lights;
  row('wall', 0, T, pierced(W, [door, ...shown], top));
  row('wall', D - T, D, pierced(W, [back, ...panes], top));
  for (const x of [0, W - T]) for (const [d0, d1, y0, y1] of pierced(D, x ? right : left, top)) blocks.push({ what: 'wall', x0: x, x1: x + T, d0, d1, y0, y1 });
  for (const r of rows) {
    if (r.along === 'x') row('inner', r.at, r.at + INNER, pierced(r.to, r.holes, ceiling, r.from));
    else for (const [d0, d1, y0, y1] of pierced(r.to, r.holes, ceiling, r.from)) blocks.push({ what: 'inner', x0: r.at, x1: r.at + INNER, d0, d1, y0, y1 });
  }
  blocks.push(...things.map((b) => (browsed(b) ? { ...b, spot: 'shelf' as const } : b)));
  const doors: Inside['doors'] = [{ d: 0, out: -1, hole: door }, { d: D, out: 1, hole: back }];
  // the same walls again from outside, each from its own left end
  const turned = (h: Hole, L: number): Hole => ({ ...h, from: L - h.to, to: L - h.from }), wall = (a: Pt, c: Pt, L: number, windows: Hole[], ways: Hole[]): Outer => ({ side: { a, c, L, ux: (c.x - a.x) / L, uz: (c.z - a.z) / L }, pieces: pierced(L, [...windows, ...ways], top), windows, doors: ways });
  const outer = [wall(at(0, 0), at(W, 0), W, shown, [door]), wall(at(W, 0), at(W, D), D, right, []), wall(at(W, D), at(0, D), W, panes.map((h) => turned(h, W)), [turned(back, W)]), wall(at(0, D), at(0, 0), D, left.map((h) => turned(h, D)), [])];
  const into = (x: number, z: number) => { const dx = x - front.a.x, dz = z - front.a.z; return { x: dx * front.ux + dz * front.uz, d: dx * front.uz - dz * front.ux }; };
  const inside = (p: { x: number; d: number }) => p.x >= 0 && p.x <= W && p.d >= 0 && p.d <= D;
  return {
    plan, front, W, D, floor, ceiling, top, blocks, outer, at, into, doors, zones, inner: rows, decor, roll, roll2, roll3, ajar,
    outline: (b) => [at(b.x0, b.d0), at(b.x1, b.d0), at(b.x1, b.d1), at(b.x0, b.d1)],
    floorAt(x, z) {
      const p = into(x, z);
      if (inside(p)) return floor;
      if (p.d < -STEP || p.d > D + STEP) return -Infinity;
      for (const { d, out, hole } of doors) {
        const off = (p.d - d) * out;
        if (off >= 0 && off < STEP && p.x > hole.from - 0.3 && p.x < hole.to + 0.3) return floor + (groundAt(x, z) - floor) * (off / STEP);
      }
      return -Infinity;
    },
    roofAt: (x, z, feet) => (feet > floor - 1 && feet < floor + ceiling && inside(into(x, z)) ? floor + ceiling : Infinity),
  };
}

/** Is there a bed within reach here? */
export const bedNear = (all: Inside[], at: { x: number; y: number; z: number }, reach = 1.1) => all.some((s) => { if (Math.abs(at.y - s.floor) > 0.9) return false; const p = s.into(at.x, at.z); return p.x > 0 && p.x < s.W && p.d > 0 && p.d < s.D && s.blocks.some((b) => b.what === 'bed' && !b.gone && Math.hypot(Math.min(b.x1, Math.max(b.x0, p.x)) - p.x, Math.min(b.d1, Math.max(b.d0, p.d)) - p.d) < reach); });
/** The place to search (or whatever else `is` lets through) that somebody at (x, z) is standing at and facing, if any. Of two within reach it is the one they look at. */
export function spotBy(all: Inside[], at: { x: number; y: number; z: number; yaw: number }, reach = 1.3, is: (b: Block) => boolean = (b) => !!b.spot): { inside: Inside; block: Block } | null {
  let best: { inside: Inside; block: Block } | null = null, least = Infinity;
  for (const s of all) {
    if (Math.abs(at.y - s.floor) > 0.6) continue;
    const p = s.into(at.x, at.z);
    if (p.x < 0 || p.x > s.W || p.d < 0 || p.d > s.D) continue;
    const q = s.into(at.x - Math.sin(at.yaw), at.z - Math.cos(at.yaw)), look = { x: q.x - p.x, d: q.d - p.d };
    for (const b of s.blocks) {
      if (b.gone || !is(b)) continue;
      const x = Math.min(b.x1, Math.max(b.x0, p.x)) - p.x, d = Math.min(b.d1, Math.max(b.d0, p.d)) - p.d, far = Math.hypot(x, d), to = far > 1e-6 ? (x * look.x + d * look.d) / far : 1, off = far + 1.2 * (1 - to);
      if (far >= reach || to < 0.5 || off >= least) continue;
      if (s.blocks.some((w) => w.what === 'inner' && w.y0 < 1.2 && crosses(p, { x: p.x + x, d: p.d + d }, w))) continue; // on the other side of a wall
      least = off; best = { inside: s, block: b };
    }
  }
  return best;
}
/** Every place to search indoors: where it is, and where to stand for it. */
export const roomPlaces = (all: Inside[]): { place: Block; at: Pt; stands: Pt[] }[] => all.flatMap((s) => s.blocks.filter((b) => b.spot).map((b) => {
  const x = (b.x0 + b.x1) / 2, d = (b.d0 + b.d1) / 2, off = 0.5;
  return { place: b, at: s.at(x, d), stands: ([[x, b.d1 + off], [x, b.d0 - off], [b.x1 + off, d], [b.x0 - off, d]] as const).filter(([p, q]) => p > 0.3 && p < s.W - 0.3 && q > 0.3 && q < s.D - 0.3 && !s.blocks.some((w) => w.what === 'inner' && w.y0 < 1.2 && crosses({ x: p, d: q }, { x, d }, w))).map(([p, q]) => s.at(p, q)) };
}));
/** Does the line from `a` to `b` go through this box? */
function crosses(a: { x: number; d: number }, b: { x: number; d: number }, w: Block): boolean {
  let t0 = 0, t1 = 1;
  for (const [o, v, lo, hi] of [[a.x, b.x - a.x, w.x0, w.x1], [a.d, b.d - a.d, w.d0, w.d1]]) {
    if (Math.abs(v) < 1e-9) { if (o <= lo || o >= hi) return false; continue; }
    const p = (lo - o) / v, q = (hi - o) / v; t0 = Math.max(t0, Math.min(p, q)); t1 = Math.min(t1, Math.max(p, q));
  }
  return t1 - t0 > 1e-6;
}
