/**
 * The buildings of Concrete that are drawn after their real ones and not from the usual parts, and the few things that stand round them. Pure rules, no drawing (`ownView.ts`, `fixturesView.ts`).
 * Their plots keep their number, outline and door, so nothing in an old save moves. Every measure is in meters, taken from public photos and the public aerial photo.
 */
import { sdPolygon } from '../land/valley/geom';
import type { Pt, Walk } from '../land/valley/types';
import { FIELD, FIELD_KINDS, FIELD_OPEN, SCHOOL_FIELD, fieldParts, type FieldKind, type Part } from './ballfield';
import type { Solid } from '../gun/cast';
import type { Climb } from './climbs';
import type { Plot } from './plots';

export const OWNS = ['hall', 'green', 'white'] as const;
/** And one drawing for the six of one kind, the hangars by the runway. */
export type Own = (typeof OWNS)[number] | 'hangar';
/** Where a building's own middle is, and how it is turned. Its x runs along the street, its z to the south. */
export type Base = { x: number; z: number; yaw: number };
export const spotOf = (b: Base, x: number, z: number): Pt => { const c = Math.cos(b.yaw), s = Math.sin(b.yaw); return { x: b.x + x * c + z * s, z: b.z - x * s + z * c }; };

/**
 * The town hall: a wooden schoolhouse of 1908. The old schoolroom has its gable on the street; a wing runs across behind it and sticks out to the east, and the porch is in the corner between them.
 * Heights over the floor.
 */
export const HALL = {
  base: { x: -406.75, z: 176.2, yaw: 0.016 } satisfies Base,
  west: -6.7, east: 3.92, wing: 6.55, north: -10.83, corner: 1.88, south: 10.9,
  eave: 4.3, ridge: 8.55, low: 7.5,
  /** From the corner of the two walls to the edge of its roof. */
  porch: { out: 2.9, deep: 3.2, high: 2.75 },
} as const;
export const hallOutline = (): Pt[] => { const { base, west, east, wing, north, corner, south } = HALL; return ([[east, north], [west, north], [west, south], [wing, south], [wing, corner], [east, corner]] as const).map(([x, z]) => spotOf(base, x, z)); };

/**
 * The first church, of 1908, on Main Street, built of logs under its boards: wide and low, with a square tower in sea-green shakes. Its floor is a good storey over the street, so stairs climb along the front to a landing before the door.
 * `floor` is over the sea; the other heights are over that floor.
 */
export const GREEN = {
  base: { x: -340.65, z: 126.83, yaw: -0.044 } satisfies Base, floor: 23.8,
  half: 6, back: -9.7, front: 4.6, eave: 2.15, ridge: 4.7,
  tower: { half: 1.85, back: 2, front: 5.6, skirt: 2.4, eave: 6.15, ridge: 7.5 },
  landing: { x0: -1.95, x1: 2.4, z1: 7.15 }, stairs: { n: 12, rise: 0.185, run: 0.3 }, /** The flower bed behind its low wall. */ bed: { x0: -5.9, x1: 4.1, z1: 9.6, top: -2.05 },
} as const;
/**
 * The white church of 1913 on the hill: a steep gable with a pointed window in three lights, and in front of its right half a low block with the tower on it. Its back half stands in the slope.
 * The door is in an open corner of the block, at the top of a flight of stairs.
 */
export const WHITE = {
  base: { x: -494.3, z: 5.2, yaw: 0.063 } satisfies Base, floor: 32.9,
  half: 4.47, back: -9.8, front: 9.8, eave: 3.1, ridge: 7.5,
  block: { x0: 1.3, x1: 7.15, z0: 5.56, z1: 12.5, /** The open corner. */ door: 2.7 }, tower: { x0: 3.35, x1: 6.35, z0: 6.7, z1: 9.7, eave: 7.7, top: 10.7 },
  window: { half: 1.45, sill: 0.3, spring: 1.7 }, stairs: { n: 10, rise: 0.19, run: 0.3, z0: 9.95, z1: 11.3 },
} as const;
/** What was planted at its foot: a hedge before the block, a big one at the corner, and two at the other corner, clear of the flight. In the church's own frame, and how big. */
export const HEDGE: readonly (readonly [number, number, number])[] = [[2.5, 13.5, 0.62], [3.45, 13.55, 0.7], [4.4, 13.5, 0.72], [5.35, 13.55, 0.7], [6.3, 13.5, 0.62], [8.15, 8.5, 0.85], [-4.9, 10.45, 0.8], [-4.15, 10.3, 0.42]];
/** The rope of its bell hangs in the open corner by the door. It only hangs there so far. */
export const ROPE = { x: 2.2, z: 11.85 } as const;
type Box3 = { x0: number; x1: number; z0: number; z1: number; /** Over the floor. */ y1: number; stair?: true };
const round = (b: Base, { x0, x1, z0, z1 }: Omit<Box3, 'y1'>): Pt[] => [spotOf(b, x0, z0), spotOf(b, x1, z0), spotOf(b, x1, z1), spotOf(b, x0, z1)];
/** The stairs up to the green church's door and what is at their top, as boxes you can climb. */
export function greenSteps(): Box3[] {
  const { landing: l, stairs: s, front, bed } = GREEN; return [{ x0: l.x0, x1: l.x1, z0: front, z1: l.z1, y1: 0, stair: true }, /* the rail of pipe at its far end and along its front */ { x0: l.x1 - 0.09, x1: l.x1, z0: front, z1: l.z1, y1: 0.95 }, { x0: l.x0, x1: l.x1, z0: l.z1 - 0.09, z1: l.z1, y1: 0.95 }, ...Array.from({ length: s.n }, (_, i) => ({ x0: l.x0 - (i + 1) * s.run, x1: l.x0 - i * s.run, z0: GREEN.tower.front, z1: l.z1, y1: -(i + 1) * s.rise, stair: true as const })), { x0: bed.x0, x1: bed.x1, z0: l.z1, z1: bed.z1, y1: bed.top }];
}
/** What of such a building is solid where it is not simply its outline. `walls` keep you out, `tops` can be climbed. */
export function ownSolids(q: Plot): { walls: Pt[][]; tops: Climb[] } | null {
  if (q.own === 'white') { // you can stand in the corner by the door
    const { base, half, back, front, block: b, stairs: s, floor } = WHITE, tops: Box3[] = [{ x0: b.x0, x1: b.door, z0: front, z1: b.z1, y1: 0, stair: true }, { x0: b.x0, x1: b.x0 + 0.08, z0: s.z1, z1: b.z1, y1: 0.95 }];
    return { walls: [round(base, { x0: -half, x1: half, z0: back, z1: front }), round(base, { x0: b.door, x1: b.x1, z0: b.z0, z1: b.z1 }), round(base, { x0: b.x0, x1: b.door, z0: b.z1 - 0.1, z1: b.z1 })], tops: tops.map((t) => ({ points: round(base, t), y0: q.low, y1: floor + t.y1, ...(t.stair ? { stair: t.stair } : {}) })) };
  }
  if (q.own !== 'green') return null; const { base, half, back, front, tower, floor } = GREEN;
  return { walls: [round(base, { x0: -half, x1: half, z0: back, z1: front }), round(base, { x0: -tower.half, x1: tower.half, z0: tower.back, z1: tower.front })], tops: greenSteps().map((b) => ({ points: round(base, b), y0: q.low, y1: floor + b.y1, ...(b.stair ? { stair: b.stair } : {}) })) };
}

/** Things that stand by themselves next to the real places. `yaw` 0 faces south. */
export type Fixture = { what: 'flag' | 'board' | 'shelter' | 'steps' | 'walk' | 'notice' | FieldKind; x: number; z: number; yaw: number };
export const FIXTURES: readonly Fixture[] = [
  { what: 'board', x: -401.3, z: 158.6, yaw: Math.PI }, { what: 'flag', x: -403.5, z: 160.3, yaw: Math.PI }, { what: 'shelter', x: -409.5, z: 158.2, yaw: Math.PI },
  // the white church: the wooden stairs to its door, the long curved flight up the hill, and the board at its foot
  { what: 'steps', ...spotOf(WHITE.base, WHITE.block.x0, WHITE.stairs.z0), yaw: WHITE.base.yaw }, { what: 'walk', x: -495.6, z: 16.4, yaw: 0 }, { what: 'notice', x: -494.4, z: 31.6, yaw: 0 },
  ...(FIELD_OPEN ? [...FIELD, ...SCHOOL_FIELD] : []),
];
/** The curved flight, from the foot of the stairs down to the street. */
export const WALK = { wide: 1.5, line: [[-495.6, 16.4], [-497.4, 17.8], [-498.4, 20.2], [-497.9, 23.2], [-495.6, 25.7], [-492, 27.6], [-489, 30], [-487.5, 33.2], [-487.3, 37.4]].map(([x, z]) => ({ x, z })) } as const;
/** The same line in short pieces, rounded off: where each is, which way it runs, and how far along. */
export function alongWalk(piece = 0.5): (Pt & { dx: number; dz: number; s: number })[] {
  const p = WALK.line, at = (i: number) => p[Math.max(0, Math.min(p.length - 1, i))], fine: Pt[] = [];
  for (let i = 0; i < p.length - 1; i++) for (let k = 0; k < 12; k++) { const t = k / 12, [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)], on = (u: 'x' | 'z') => 0.5 * (2 * b[u] + (c[u] - a[u]) * t + (2 * a[u] - 5 * b[u] + 4 * c[u] - d[u]) * t * t + (3 * b[u] - a[u] - 3 * c[u] + d[u]) * t ** 3); fine.push({ x: on('x'), z: on('z') }); } fine.push(p[p.length - 1]);
  const out: (Pt & { dx: number; dz: number; s: number })[] = []; let gone = 0, next = 0;
  for (let i = 1; i < fine.length; i++) { const [a, b] = [fine[i - 1], fine[i]], l = Math.hypot(b.x - a.x, b.z - a.z); while (next <= gone + l) { const t = (next - gone) / l; out.push({ x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, dx: (b.x - a.x) / l, dz: (b.z - a.z) / l, s: next }); next += piece; } gone += l; }
  return out;
}
/** The ground it covers: no grass grows through it. */
export const walkGround = (out = 0): Pt[] => { const all = alongWalk(1), w = WALK.wide / 2 + out; return [...all.map((p) => ({ x: p.x - p.dz * w, z: p.z + p.dx * w })), ...[...all].reverse().map((p) => ({ x: p.x + p.dz * w, z: p.z - p.dx * w }))]; };
/** What of the ground round the white church came later than the land: the flight and the slab before its wooden stairs are concrete, and round its walls there is earth and no slab. Only what is drawn changes (`Walk.drawn`). */
export function churchGround(walks: readonly Walk[], white: Plot): Walk[] {
  const { base, stairs: s, block } = WHITE, x = block.x0 - s.n * s.run, slab = (points: Pt[]): Walk => ({ half: 0, points, solid: true, drawn: 'only' }), [o] = white.p;
  return [...walks.map((w): Walk => (w.solid && w.points.some((p) => p.x === o.x && p.z === o.z) ? { ...w, drawn: 'no' } : w)), slab(walkGround(0.16)), slab(round(base, { x0: x - 0.9, x1: block.x0, z0: s.z0 - 0.15, z1: s.z1 + 0.1 }))];
}
export const churchHedge = (): { x: number; z: number; size: number; grows: 'bush' }[] => HEDGE.map(([x, z, size]) => ({ ...spotOf(WHITE.base, x, z), size, grows: 'bush' }));
export const SHELTER = { wide: 4.2, deep: 1.5, high: 2.35, bays: 5 } as const, BOARD = { wide: 1.72, high: 2.5 } as const, NOTICE = { wide: 1.2, high: 2 } as const, FLAG = { high: 8, wide: 2.1, tall: 1.25 } as const;
/** What of it is solid, each a box in its own frame: x, z, how wide and deep, and from where to where over the ground. */
export function partsOf({ what }: Fixture): Part[] {
  if ((FIELD_KINDS as readonly string[]).includes(what)) return fieldParts(what as FieldKind);
  if (what === 'flag') return [{ x: 0, z: 0, w: 0.16, d: 0.16, y0: -0.3, y1: FLAG.high }];
  if (what === 'board') return [{ x: 0, z: 0, w: BOARD.wide, d: 0.14, y0: -0.3, y1: BOARD.high }];
  if (what === 'notice') return [{ x: 0, z: 0, w: NOTICE.wide, d: 0.12, y0: -0.3, y1: NOTICE.high }];
  if (what === 'walk') return []; // it lies on the ground
  if (what === 'steps') { const { n, rise, run, z0, z1 } = WHITE.stairs; return [...Array.from({ length: n }, (_, i): Part => ({ x: -(i + 0.5) * run, z: (z1 - z0) / 2, w: run, d: z1 - z0, y0: -2.6, y1: -(i + 1) * rise, stair: true })), ...Array.from({ length: n }, (_, i): Part => ({ x: -(i + 0.5) * run, z: z1 - z0 - 0.04, w: run, d: 0.08, y0: -(i + 1) * rise, y1: 0.92 - (i + 1) * rise, wire: true }))]; } // the steps, and the thin bars of their rail
  const { wide, deep, high, bays } = SHELTER, posts = Array.from({ length: bays + 1 }, (_, i) => ({ x: (i / bays - 0.5) * wide, z: -deep / 2, w: 0.09, d: 0.09, y0: -0.3, y1: high }));
  return [...posts, ...[-1, 1].map((s) => ({ x: (s * wide) / 2, z: deep / 2, w: 0.09, d: 0.09, y0: -0.3, y1: high })), { x: wide * 0.2, z: -deep / 2 + 0.28, w: wide * 0.55, d: 0.36, y0: 0.38, y1: 0.46 }];
}
const boxAt = (f: Fixture, p: Part): Pt[] => ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as const).map(([u, v]) => { const q = spotOf({ x: p.x, z: p.z, yaw: p.yaw ?? 0 }, (u * p.w) / 2, (v * p.d) / 2); return spotOf(f, q.x, q.z); });
/** What its heights are counted from: the ground, or the floor it leads up to. */
export const levelOf = (f: Fixture, groundAt: (x: number, z: number) => number) => (f.what === 'steps' ? WHITE.floor : groundAt(f.x, f.z));
export function fixtureSolids(f: Fixture, groundAt: (x: number, z: number) => number): (Solid & Climb)[] { const g = levelOf(f, groundAt); return partsOf(f).map((p) => ({ points: boxAt(f, p), y0: g + p.y0, y1: g + p.y1, ...(p.wire ? { wire: p.wire } : {}), ...(p.stair ? { stair: p.stair } : {}) })); }
/** What you put down in an old save comes first: the thing makes way for it. */
const APART = 2.9;
export const stays = (f: Fixture, stood: readonly Pt[]) => { const all = partsOf(f).map((p) => ({ ...spotOf(f, p.x, p.z), r: Math.max(p.w, p.d) / 2 })); return stood.every((q) => all.every((p) => Math.hypot(p.x - q.x, p.z - q.z) > APART + p.r)); };
const WALKED = walkGround();
/** Nothing that came up by itself stands in these: the hall's porch and its ramp, the flight up to the white church, and what stands around. */
export function keptFree(p: Pt): boolean {
  const { base, east, corner, porch } = HALL; if (sdPolygon(p, round(base, { x0: east, x1: east + porch.out + 4, z0: corner - porch.deep, z1: corner })) < 1) return true;
  return FIXTURES.some((f) => Math.hypot(f.x - p.x, f.z - p.z) < 40 && (f.what === 'walk' ? sdPolygon(p, WALKED) < 0.9 : Math.hypot(f.x - p.x, f.z - p.z) < 1.5 || partsOf(f).some((b) => sdPolygon(p, boxAt(f, b)) < 0.9)));
}
/** The plots that have a drawing of their own. */
export const markOwn = (plots: Plot[], at: (x: number, z: number) => number) => { plots[at(-408, 176)].own = 'hall'; plots[at(-341, 127)].own = 'green'; plots[at(-494, 5)].own = 'white'; };
