/**
 * The school over the road, the way it stands south of town: one long low house on a terrace, and the road runs up through a cut in the edge of it, under the house. And its field.
 * Made after photos, the aerial photo and the survey of the land (`docs/REAL_PLACES.md`): how long, how high, where the windows are. What stops you, and what has to go from the ground there. Pure rules, no drawing (`schoolView.ts`).
 * Each is built round its own middle: x and z here count from there, and `grounds.ts` puts it where it belongs. The road runs along z through x 0, and climbs toward +z.
 */
import type { Bare } from '../land/index';
import { sdPolygon } from '../land/valley/geom';
import type { Pt } from '../land/valley/types';
import type { Solid } from '../gun/cast';

/** Where it really stands, in the meters of the map (x east, z south). */
export const SCHOOL_AT = { x: -937, z: 892, yaw: 0 };
/** The long house: from `west` to `east`, its back (`z0`) to the north, its front (`z1`) to the south. East of `notch` it is only half as deep (to `half`): the gym stands there. */
export const SCHOOL = { west: -72, east: 47, z0: -10.6, z1: 10, notch: 27.5, half: 1, /** Over its floor: the eaves, and the ridge of the roof. */ eaves: 3.5, ridge: 7.1, /** The part over the road: from here to here, standing out by `out` at the back and higher there. */ a: -10, b: 8, out: 0.5, top: 4.25, /** The middle of the posts on both sides of the road. */ posts: [-6.4, 4.4], /** Under its floor: the ceiling over the road, the lowest beam at the back, and at the front. */ ceil: 0.35, back: 0.45, front: 1.3 } as const;
/** Something this high gets through under it (m): a loot truck with a man on its bed is under 3.4. */
export const CLEAR = 4.2;
/** Where the posts stand along the road, and how thick those of a row are. */
export const ROWS = [{ z: -10.7, t: 0.72 }, { z: -2.4, t: 0.46 }, { z: 4.4, t: 0.46 }, { z: 9.65, t: 0.62 }] as const;
const box = (x0: number, x1: number, z0: number, z1: number): Pt[] => [{ x: x0, z: z0 }, { x: x1, z: z0 }, { x: x1, z: z1 }, { x: x0, z: z1 }];
const { west, east, z0, z1, notch, half, a, b, out, eaves, front, back, posts } = SCHOOL;
type Land = (x: number, z: number) => number;
/** How high the floor is: a step over the terrace, and never too low over the road. */
export function floorOf(groundAt: Land): number {
  let road = -Infinity; for (let v = z0 - 1; v <= z1 + 1; v += 0.5) for (let u = posts[0]; u <= posts[1]; u += 0.6) road = Math.max(road, groundAt(u, v));
  const on = [[-55, 14], [-35, 14], [-20, 14], [18, 13], [-40, -12.5], [22, -12.5]].map(([x, z]) => groundAt(x, z)).sort((p, q) => p - q); return Math.max((on[2] + on[3]) / 2 + 0.7, road + CLEAR + front);
}
/** The two wings on the terrace, and the part over the road. */
export const WINGS: readonly Pt[][] = [box(west, a, z0, z1), box(b, notch, z0, z1), box(notch, east, z0, half)], OVER = box(a, b, z0 - out, z1);
/** The porch with its gable, in the middle of the west wing's front. */
export const PORCH = { x: -25, half: 2.9, out: 3.1, pier: 0.95 };
/** All of it, for whoever must keep off. */
export const SCHOOL_ROUND = box(west, east, z0 - out, z1 + PORCH.out);
/** The stairs under it, up along both walls to a door: from `z0` at the foot to `z1` at the landing, which runs on to `end`. Beyond that the walls are thick, and round toward the road. `y`: the landing, under the floor. */
export const STAIRS = { z0: 8.3, z1: 2, end: -1.2, wide: 1.55, y: -2.75, steps: 22, tower: -7.6, deep: 2.7 };
/** Walls of big blocks along the sidewalk, east of the road, against the terrace: where they stand, from the house to `z`, and how high over the floor at most. */
export const HOLD = { x: 6.35, thick: 0.45, runs: [{ from: z0 - out, to: -31 }, { from: z1, to: 55 }] } as const;
const lowest = (groundAt: Land) => (points: readonly Pt[]) => Math.min(...points.map((p) => groundAt(p.x, p.z))) - 1;
/** The top of such a wall at `z`: as high as the land behind it, evened out, and a hand over it. */
export const holdTop = (groundAt: Land, floor: number, z: number) => { let s = 0; for (let k = -3; k <= 3; k++) s += Math.max(groundAt(HOLD.x + 4.4, z + k), groundAt(HOLD.x + 2.6, z + k)); return Math.min(floor - 0.55, s / 7 + 0.25); };
/** It is in pieces this long: its foot, and its top at both ends (`a` at `z0`, `b` at `z1`). */
const PIECE = 2;
export function holds(groundAt: Land, floor: number): { z0: number; z1: number; y0: number; a: number; b: number }[] {
  const list: { z0: number; z1: number; y0: number; a: number; b: number }[] = [];
  for (const { from, to } of HOLD.runs) { const n = Math.round(Math.abs(to - from) / PIECE), d = (to - from) / n; for (let i = 0; i < n; i++) { const p = Math.min(from + i * d, from + i * d + d), q = p + Math.abs(d), low = Math.min(groundAt(HOLD.x - 0.6, p), groundAt(HOLD.x - 0.6, q)), a = holdTop(groundAt, floor, p), b = holdTop(groundAt, floor, q); if (Math.min(a, b) > low + 0.35) list.push({ z0: p, z1: q, y0: low - 0.8, a, b }); } }
  return list;
}
/** The stairs on one side: how high they are at a spot (over the floor), or null beside them. `s`: -1 west, 1 east. */
export function stairAt(foot: number, s: -1 | 1, x: number, z: number): number | null {
  const { z0: f, z1: t, end, wide, y } = STAIRS, wall = s < 0 ? a : b, d = (wall - x) * s; if (d < 0 || d > wide || z > f || z < end) return null; return z < t ? y : foot + (y - foot) * ((f - z) / (f - t));
}
/** How high the road is at the foot of the stairs, over the floor. */
export const footOf = (groundAt: Land, floor: number, s: -1 | 1) => groundAt((s < 0 ? a : b) - s * (STAIRS.wide / 2), STAIRS.z0 + 0.2) - floor + 0.05;

/** What stops you, trucks, bullets and the dead: of the school, */
export function schoolSolids(groundAt: Land): { solids: Solid[]; mesh: Solid[] } {
  const floor = floorOf(groundAt), low = lowest(groundAt), solids: Solid[] = WINGS.map((points) => ({ points: [...points], y0: low(points), y1: floor + eaves + 0.3 })), mesh: Solid[] = [], put = (points: Pt[], y1: number, y0 = low(points)) => solids.push({ points, y0, y1 });
  put(box(a, b, z0 - out, z1 - 0.5), floor + eaves + 0.3, floor - back); put(box(a, b, z1 - 0.5, z1), floor + eaves + 0.3, floor - front);
  for (const r of ROWS) for (const x of posts) put(box(x - r.t / 2, x + r.t / 2, r.z - r.t / 2, r.z + r.t / 2), floor - back);
  for (const s of [-1, 1] as const) {
    const wall = s < 0 ? a : b, inner = wall - s * STAIRS.wide, foot = footOf(groundAt, floor, s), span = (p: number, q: number) => [Math.min(p, q), Math.max(p, q)] as const;
    { const [p, q] = span(wall, wall - s * STAIRS.deep); put(box(p, q, STAIRS.tower, STAIRS.end), floor); }
    // the rail beside the stairs, higher as they go up, so nobody walks in under them or falls off
    { const [p, q] = span(inner, inner - s * 0.12), n = 5, d = (STAIRS.z0 - 0.6 - STAIRS.end) / n; for (let i = 0; i < n; i++) { const from = STAIRS.end + i * d, points = box(p, q, from, from + d); put(points, floor + (stairAt(foot, s, wall - s * 0.5, from) ?? 0) + 0.95); } }
  }
  for (const h of holds(groundAt, floor)) { solids.push({ points: box(HOLD.x, HOLD.x + HOLD.thick, h.z0, h.z1), y0: h.y0, y1: Math.max(h.a, h.b) }); mesh.push({ points: box(HOLD.x + 0.1, HOLD.x + 0.22, h.z0, h.z1), y0: Math.min(h.a, h.b), y1: Math.max(h.a, h.b) + 1.5 }); }
  for (const s of [-1, 1]) { const x = PORCH.x + s * (PORCH.half - PORCH.pier / 2), z = z1 + PORCH.out - PORCH.pier / 2; put(box(x - PORCH.pier / 2, x + PORCH.pier / 2, z - PORCH.pier / 2, z + PORCH.pier / 2), floor + eaves); }
  return { solids, mesh };
}
/** How high its own floors are, for feet this high: the stairs and their landings, and the step in front of the door. */
export function schoolFloor(groundAt: Land): (x: number, z: number, feet: number) => number {
  const floor = floorOf(groundAt), foot = ([-1, 1] as const).map((s) => footOf(groundAt, floor, s)); return (x, z, feet) => {
    if (Math.abs(x - PORCH.x) < PORCH.half && z > z1 && z < z1 + PORCH.out + 0.9) { const y = floor - 0.08 - (z > z1 + PORCH.out + 0.45 ? 0.36 : z > z1 + PORCH.out ? 0.18 : 0); return feet > y - 0.45 ? y : -Infinity; }
    for (const [i, s] of ([-1, 1] as const).entries()) { const h = stairAt(foot[i], s, x, z); if (h !== null) return feet > floor + h - 0.6 ? floor + h : -Infinity; }
    return -Infinity;
  };
}

/** How long and wide the field is with its track, how round at its ends, and how wide the track is (m). */
export const TRACK = { long: 92, wide: 56, round: 24, track: 4.6 };
/** How far a spot is out of it (below 0: in it), to the outer edge of the track (`inner`: to its inner edge). */
export function outOfTrack(x: number, z: number, inner = false): number { const cut = inner ? TRACK.track : 0, r = TRACK.round - cut, u = Math.abs(x) - TRACK.long / 2 + cut + r, v = Math.abs(z) - TRACK.wide / 2 + cut + r; return Math.hypot(Math.max(u, 0), Math.max(v, 0)) + Math.min(Math.max(u, v), 0) - r; }
/** The stand, north of the field with its back to the hill: steps going up to the back, `step` high and `deep` each. Its front is at `z`. */
export const STAND = { x: 0, z: -30.6, long: 26, rows: 5, step: 0.42, deep: 0.8, roof: 4.6 };
/** The two goals: the middle between the posts, how far those are apart, and which way it looks. */
export const GOALS_ = [{ x: -37, z: 0, apart: 5.64, lean: 0.03 }, { x: 37, z: 0, apart: 5.64, lean: -0.13 }] as const;
/** The board for the score, and which way it looks. */
export const BOARD = { x: 38.5, z: -26, yaw: -0.98, wide: 5.2 };
const spot = (x: number, z: number, r: number) => box(x - r, x + r, z - r, z + r);

/** and of the field. */
export function fieldSolids(groundAt: Land): Solid[] {
  const low = lowest(groundAt), all: Solid[] = [];
  const { x, z, long, rows, step, deep } = STAND, y = groundAt(x, z - 2);
  for (let i = 0; i < rows; i++) { const points = box(x - long / 2, x + long / 2, z - (i + 1) * deep, z - i * deep); all.push({ points, y0: low(points), y1: y + (i + 1) * step }); }
  const back = z - rows * deep; all.push({ points: box(x - long / 2, x + long / 2, back - 0.12, back), y0: y - 1, y1: y + rows * step + 1.1, wood: true });
  for (const g of GOALS_) for (const s of [-1, 1]) { const points = spot(g.x, g.z + (s * g.apart) / 2, 0.08); all.push({ points, y0: low(points), y1: groundAt(g.x, g.z) + 6 }); }
  for (const s of [-1, 1]) { const points = spot(BOARD.x + s * Math.cos(BOARD.yaw) * (BOARD.wide / 2 - 0.4), BOARD.z - s * Math.sin(BOARD.yaw) * (BOARD.wide / 2 - 0.4), 0.09); all.push({ points, y0: low(points), y1: groundAt(BOARD.x, BOARD.z) + 5 }); }
  return all;
}

/** The outer and the inner edge of one half of the track, as one outline. */
const bend = (side: 1 | -1): Pt[] => {
  const edge = (cut: number): Pt[] => { const hl = TRACK.long / 2 - cut, hw = TRACK.wide / 2 - cut, r = TRACK.round - cut, p: Pt[] = [{ x: 0, z: -hw }]; for (const [cz, from] of [[-hw + r, -Math.PI / 2], [hw - r, 0]] as const) for (let i = 0; i <= 8; i++) { const a = from + (i / 8) * (Math.PI / 2); p.push({ x: hl - r + Math.cos(a) * r, z: cz + Math.sin(a) * r }); } p.push({ x: 0, z: hw }); return p; };
  return [...edge(0), ...edge(TRACK.track).reverse()].map((p) => ({ x: side * p.x, z: p.z }));
};
const round = (p: Pt[], out_: number) => ({ x0: Math.min(...p.map((v) => v.x)) - out_, x1: Math.max(...p.map((v) => v.x)) + out_, z0: Math.min(...p.map((v) => v.z)) - out_, z1: Math.max(...p.map((v) => v.z)) + out_ });
const { x: sx, z: sz, long: sl, rows: sr, deep: sd } = STAND, UNDER_STAND = box(sx - sl / 2, sx + sl / 2, sz - sr * sd - 0.2, sz + 0.3);
/** No grass in under a building. */
const under = (p: Pt[]): Bare => ({ ...round(p, 1), inside: (x, z) => sdPolygon({ x, z }, p) < 0.5, gravel: false });
/** What has to be off the ground: no tree on the field, cinders on the track, no grass under what stands there. */
export const fieldGround = (): Bare[] => [
  { x0: -TRACK.long / 2 - 2, x1: TRACK.long / 2 + 2, z0: -TRACK.wide / 2 - 2, z1: TRACK.wide / 2 + 2, inside: (x, z) => outOfTrack(x, z) < 1.5, grass: true },
  ...([1, -1] as const).map((s): Bare => { const p = bend(s); return { ...round(p, 0), inside: (x, z) => outOfTrack(x, z) < 0 && outOfTrack(x, z, true) > 0, gravel: p }; }), under([...UNDER_STAND]),
];
export const schoolGround = (): Bare[] => [
  ...WINGS.map((p) => under([...p])),
  under(OVER), under(box(PORCH.x - PORCH.half, PORCH.x + PORCH.half, z1, z1 + PORCH.out + 1)),
  { ...round(SCHOOL_ROUND, 6), inside: (x, z) => sdPolygon({ x, z }, SCHOOL_ROUND) < 5, grass: true },
  // the banks of the cut are rock, and the walls of blocks hold the rest
  { x0: -21, x1: 9, z0: -34, z1: 58, inside: (x, z) => x < 9 && x > -21 + Math.max(0, z - 30) * 0.3, grass: true },
];
/** Nothing that somebody built or left in an old save may end up inside: then it is not there for them. */
export const schoolFits = (stood: readonly Pt[]) => stood.every((p) => sdPolygon(p, SCHOOL_ROUND) > 1.5), fieldFits = (stood: readonly Pt[]) => stood.every((p) => sdPolygon(p, UNDER_STAND) > 1);
