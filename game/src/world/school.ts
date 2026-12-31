/**
 * The school, poured in concrete around 1952 and built right over a street: its upper floor runs across, and you drive through under it. And its field: a cinder track, a stand, two goals.
 * Both were there in 2019 and still are. What stops you, and what has to go from the ground there. Pure rules, no drawing (`schoolView.ts`).
 * Each is built round its own middle: x and z here count from there, and `grounds.ts` puts it where it belongs. The street runs along z under the school at x 0, and the field's long side along x.
 */
import type { Bare } from '../land/index';
import { sdPolygon } from '../land/valley/geom';
import type { Pt } from '../land/valley/types';
import type { Solid } from '../gun/cast';

/** Along the street that runs under it at `x`: from `west` to `east`, and from its back (`z0`) to its front (`z1`). `high`: from the upper floor to the roof. `gate`: from the middle of the street to the walls on both sides, `post`: to the posts. */
export const SCHOOL = { x: 0, west: -45, east: 34, z0: -6, z1: 6, high: 3.5, gate: 8.5, post: 5.4, /** The middle part stands out by this, and is higher by this. */ out: 0.6, rise: 0.9, /** From the upper floor down to the lowest thing over the street. */ beam: 0.9 };
/** Something this high gets through under it, wherever the street is (m): a loot truck with a man on its bed is under 3.4. */
export const CLEAR = 4.2;
/** Where the four posts stand on each side of the street (z). */
export const ROWS = [0, 1, 2, 3].map((i) => SCHOOL.z0 + 0.35 + (i * (SCHOOL.z1 - SCHOOL.z0 - 0.7)) / 3);
const box = (x0: number, x1: number, z0: number, z1: number): Pt[] => [{ x: x0, z: z0 }, { x: x1, z: z0 }, { x: x1, z: z1 }, { x: x0, z: z1 }];
const { x: X, west, east, z0, z1, gate, post, high, out, rise, beam } = SCHOOL;
type Land = (x: number, z: number) => number;
/** How high the upper floor is: as high as it must be over the highest spot of the street under it. */
export function floorOf(groundAt: Land): number { let y = -Infinity; for (let v = z0 - 1; v <= z1 + 1; v += 0.5) for (let u = -post; u <= post; u += 0.6) y = Math.max(y, groundAt(X + u, v)); return y + CLEAR + beam + 0.2; }
/** The two wings on the ground, and the part over the street. */
export const WINGS = [box(west, X - gate, z0, z1), box(X + gate, east, z0, z1)] as const, OVER = box(X - gate, X + gate, z0 - out, z1 + out);
/** All of it, for whoever must keep off. */
export const SCHOOL_ROUND = box(west, east, z0 - out, z1 + out);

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

const lowest = (groundAt: Land) => (points: readonly Pt[]) => Math.min(...points.map((p) => groundAt(p.x, p.z))) - 1;
/** What stops you, trucks, bullets and the dead: of the school, */
export function schoolSolids(groundAt: Land): Solid[] {
  const floor = floorOf(groundAt), low = lowest(groundAt), all: Solid[] = WINGS.map((points) => ({ points: [...points], y0: low([...points]), y1: floor + high + 0.3 }));
  all.push({ points: OVER, y0: floor - beam, y1: floor + high + rise });
  for (const s of [-1, 1]) for (const z of ROWS) { const points = spot(X + s * post, z, 0.27); all.push({ points, y0: low(points), y1: floor - 0.3 }); }
  return all;
}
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
const half = (side: 1 | -1): Pt[] => {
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
  ...([1, -1] as const).map((s): Bare => { const p = half(s); return { ...round(p, 0), inside: (x, z) => outOfTrack(x, z) < 0 && outOfTrack(x, z, true) > 0, gravel: p }; }), under([...UNDER_STAND]),
];
export const schoolGround = (): Bare[] => [
  ...WINGS.map((p) => under([...p])),
  { ...round(SCHOOL_ROUND, 5), inside: (x, z) => sdPolygon({ x, z }, SCHOOL_ROUND) < 4, grass: true },
];
/** Nothing that somebody built or left in an old save may end up inside: then it is not there for them. */
export const schoolFits = (stood: readonly Pt[]) => stood.every((p) => sdPolygon(p, SCHOOL_ROUND) > 1.5), fieldFits = (stood: readonly Pt[]) => stood.every((p) => sdPolygon(p, UNDER_STAND) > 1);
