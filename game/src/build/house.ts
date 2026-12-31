/** Whole houses made of the kit: one of the town's on its real outline, or a cabin for testing. Pure rules, no drawing. */
import { mulberry32 } from '../land/util/rng';
import type { Pt } from '../land/valley/types';
import type { Block, Hole, Inside, Outer } from '../world/inside';
import type { Fate } from '../world/age';
import { lost } from '../world/broken';
import { along, type Plot, type Side } from '../world/plots';
import { CELL, DECK, SLOPE, STOREY, THICK, type Kind, type Piece } from './pieces';
import { furnish, roomsOf, wallsIn, type Shape, type Storey, type Up } from './home';
import { HOUSE_SKINS, TOWN_COVERS } from './skins';

type Looks = { wall: [number, number]; roof: number; floor: number };
/** Can this outline be made of square pieces? */
export const fits = (q: Plot) => q.p.length === 4 && q.sides.every((s, i) => { const n = q.sides[(i + 1) % 4]; return Math.abs(s.ux * n.ux + s.uz * n.uz) < 0.03 && s.L > 2.2; });

/** How a house is cut into squares, and where its doors and stairs are. */
export function shapeOf(W: number, D: number, floors: number, door: number): Shape & { w: number; d: number } {
  const nx = Math.max(1, Math.round(W / CELL)), nd = Math.max(1, Math.round(D / CELL)), w = W / nx, d = D / nd, way = Math.min(nx - 1, Math.floor(door / w));
  /** Where the stairs go up, if there is room for them and for getting on and off. */
  const up: Up | null = floors > 1 ? (nd > 2 ? { i: nx - 1 === way ? 0 : nx - 1, j: 1, turn: 0 } : nx > 2 ? { i: 1, j: nd - 1, turn: 3 } : null) : null;
  return { nx, nd, w, d, way, back: nd > 1 ? (way + 1) % nx : null, up, floors };
}
/** `front`: the wall the door is in. The squares are cut a little so a whole number of them fits. */
export function houseOf(front: Side, D: number, floor: number, floors: number, door: number, looks: Looks, rnd: () => number, town: boolean, rooms: Storey[] = []): Piece[] {
  const W = front.L, { nx, nd, w, d, way, back, up } = shapeOf(W, D, floors, door), yaw = Math.atan2(-front.uz, front.ux), out: Piece[] = [], at = (x: number, deep: number): Pt => along(front, x, -deep), Q = Math.PI / 2;
  const [mat, paint] = looks.wall, put = (kind: Kind, p: Pt, y: number, turn: number, more: Partial<Piece> = {}) => { const odd = turn % 2 !== 0; out.push({ kind, ...p, y, yaw: yaw + turn * Q, w: odd ? d : w, d: odd ? w : d, mat: 0, paint: 0, up: 0, open: false, ...(town ? { town } : {}), ...more }); };
  const middle = (i: number, j: number) => at((i + 0.5) * w, (j + 0.5) * d);
  for (let f = 0; f <= floors; f++) for (let i = 0; i < nx; i++) for (let j = 0; j < nd; j++) if (!(up && f > 0 && f < floors && up.i === i && up.j === j)) put(f ? 'floor' : 'foundation', middle(i, j), floor + f * STOREY, 0, { mat: looks.floor });
  for (let f = 0; f < floors; f++) {
    const y = floor + f * STOREY, kind = (): Kind => (rnd() < 0.16 ? 'wall' : 'window'), wall = (k: Kind, p: Pt, turn: number, more: Partial<Piece> = {}) => put(k, p, y, turn, { w: turn % 2 ? d : w, d: THICK, mat, paint, ...more });
    for (let i = 0; i < nx; i++) { wall(f === 0 && i === way ? 'door' : kind(), at((i + 0.5) * w, 0), 0, f === 0 && i === way ? { open: true } : {}); wall(f === 0 && i === back ? 'door' : kind(), at((i + 0.5) * w, D), 2); }
    for (let j = 0; j < nd; j++) { wall(kind(), at(W, (j + 0.5) * d), 1); wall(kind(), at(0, (j + 0.5) * d), 3); }
    for (const e of rooms[f]?.inner ?? []) if (e.way !== 'open') wall(e.way ? 'door' : 'wall', e.row ? at((e.i + 0.5) * w, e.j * d) : at(e.i * w, (e.j + 0.5) * d), e.row ? 0 : 1, { mat: 7, paint: 0, open: true });
    if (up && f < floors - 1) put('stairs', middle(up.i, up.j), y, up.turn, { mat: 1 });
  }
  // the ridge runs the longer way
  const eave = floor + floors * STOREY, deep = W >= D, n = deep ? nd : nx, one = deep ? d : w;
  for (let a = 0; a < n; a++) for (let b = 0; b < (deep ? nx : nd); b++) {
    const back = n - 1 - a, high = Math.min(a, back) * one * SLOPE, c = deep ? middle(b, a) : middle(a, b);
    put(a === back ? 'ridge' : 'slope', c, eave + high, deep ? (a < back ? 0 : 2) : a < back ? 3 : 1, { up: high, mat: looks.roof });
  }
  return out;
}
/** One of the town's own houses, in the colors it always had, and its rooms, one storey after another. */
export function townHouse(q: Plot, /** `world/age.ts` */ age?: number, /** What it tells: then its windows are as the years left them (`world/broken.ts`). */ fate?: Fate): { pieces: Piece[]; rooms: Inside[] } {
  const rnd = mulberry32(q.seed ^ 0x2b5); rnd(); // the same luck as `raise`
  const wall = HOUSE_SKINS[Math.floor(rnd() * HOUSE_SKINS.length)], roof = Math.floor(rnd() * TOWN_COVERS), front = q.sides[q.front], W = front.L, D = q.sides[(q.front + 1) % 4].L, shape = shapeOf(W, D, q.floors, q.door), luck = mulberry32(q.seed ^ 0x91a), storeys = roomsOf(shape, luck);
  const pieces = houseOf(front, D, q.floor, q.floors, q.door, { wall, roof, floor: 0 }, rnd, true, storeys);
  if (age !== undefined) for (const p of pieces) { p.age = age; if (fate && p.kind === 'window' && lost({ age, fate }, p.x, p.z, p.y - q.floor)) p.gone = p.lost = true; }
  return { pieces, rooms: storeys.map((s, f) => roomIn(q, pieces, D, shape, s, f, luck)) };
}
/** One storey as a place to be in: what stands in it, with the walls between the rooms, so nobody reaches through them. */
function roomIn(q: Plot, pieces: Piece[], D: number, { nx, nd, w, d, way, back, up }: ReturnType<typeof shapeOf>, s: Storey, f: number, rnd: () => number): Inside {
  const front = q.sides[q.front], W = front.L, floor = q.floor + f * STOREY, at = (x: number, deep: number) => along(front, x, -deep), windows = new Set<string>();
  const outer: Outer[] = [[at(0, 0), at(W, 0), nx], [at(W, 0), at(W, D), nd], [at(W, D), at(0, D), nx], [at(0, D), at(0, 0), nd]].map(([a, c, n], side) => {
    const p = a as Pt, e = c as Pt, count = n as number, L = side % 2 ? D : W, one = L / count, wall: Side = { a: p, c: e, L, ux: (e.x - p.x) / L, uz: (e.z - p.z) / L }, holes: Hole[] = [], doors: Hole[] = [];
    for (let k = 0; k < count; k++) { const m = along(wall, (k + 0.5) * one), piece = pieces.find((v) => (v.kind === 'window' || v.kind === 'wall' || v.kind === 'door') && Math.abs(v.y - floor) < 0.1 && Math.hypot(v.x - m.x, v.z - m.z) < 0.3); if (piece?.kind === 'door') doors.push({ from: (k + 0.5) * one - 0.65, to: (k + 0.5) * one + 0.65, y0: 0, y1: 2.1 }); if (piece?.kind !== 'window') continue; windows.add(`${side}:${side < 2 ? k : count - 1 - k}`); holes.push({ from: (k + 0.5) * one - 0.5, to: (k + 0.5) * one + 0.5, y0: 0.9, y1: 2.1 }); }
    return { side: wall, pieces: [], windows: holes, doors };
  });
  const walls: Block[] = wallsIn(s, { w, d }).map((r) => ({ what: 'inner', ...r, y0: 0, y1: STOREY - DECK }));
  const things = furnish(s, { w, d, nx, nd, way: f ? null : way, back: f ? null : back, up, top: f > 0, windows }, rnd), into = (x: number, z: number) => { const dx = x - front.a.x, dz = z - front.a.z; return { x: dx * front.ux + dz * front.uz, d: dx * front.uz - dz * front.ux }; };
  return { plan: 'house', front, W, D, floor, ceiling: STOREY - DECK, top: STOREY, blocks: [...walls, ...things], outer, doors: [], at, into, outline: (b) => [at(b.x0, b.d0), at(b.x1, b.d0), at(b.x1, b.d1), at(b.x0, b.d1)], floorAt: () => -Infinity, roofAt: () => Infinity };
}
/** A cabin standing at `c`, its door looking the way `yaw` does: what a player might build. */
export function cabin(c: Pt, yaw: number, floor: number, nx = 2, nd = 2, looks: Looks = { wall: [1, 0], roof: 5, floor: 0 }, floors = 1): Piece[] {
  const W = nx * CELL, D = nd * CELL, ux = Math.cos(yaw), uz = -Math.sin(yaw), a = { x: c.x - (ux * W) / 2 - (uz * D) / 2, z: c.z - (uz * W) / 2 + (ux * D) / 2 };
  return houseOf({ a, c: { x: a.x + ux * W, z: a.z + uz * W }, L: W, ux, uz }, D, floor, floors, 0.5 * CELL, looks, mulberry32(9), false);
}
