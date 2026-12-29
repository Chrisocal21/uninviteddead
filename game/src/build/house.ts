/** Whole houses made of the kit: one of the town's on its real outline, or a cabin for testing. Pure rules, no drawing. */
import { mulberry32 } from '../land/util/rng';
import type { Pt } from '../land/valley/types';
import { along, type Plot, type Side } from '../world/plots';
import { CELL, SLOPE, STOREY, THICK, type Kind, type Piece } from './pieces';
import { COVERS, HOUSE_SKINS } from './skins';

type Looks = { wall: [number, number]; roof: number; floor: number };
/** Can this outline be made of square pieces? */
export const fits = (q: Plot) => q.p.length === 4 && q.sides.every((s, i) => { const n = q.sides[(i + 1) % 4]; return Math.abs(s.ux * n.ux + s.uz * n.uz) < 0.03 && s.L > 2.2; });

/** `front`: the wall the door is in. The squares are cut a little so a whole number of them fits. */
export function houseOf(front: Side, D: number, floor: number, floors: number, door: number, looks: Looks, rnd: () => number, town: boolean): Piece[] {
  const W = front.L, nx = Math.max(1, Math.round(W / CELL)), nd = Math.max(1, Math.round(D / CELL)), w = W / nx, d = D / nd, yaw = Math.atan2(-front.uz, front.ux), out: Piece[] = [], at = (x: number, deep: number): Pt => along(front, x, -deep), Q = Math.PI / 2;
  const [mat, paint] = looks.wall, put = (kind: Kind, p: Pt, y: number, turn: number, more: Partial<Piece> = {}) => { const odd = turn % 2 !== 0; out.push({ kind, ...p, y, yaw: yaw + turn * Q, w: odd ? d : w, d: odd ? w : d, mat: 0, paint: 0, up: 0, open: false, ...(town ? { town } : {}), ...more }); };
  const middle = (i: number, j: number) => at((i + 0.5) * w, (j + 0.5) * d), way = Math.min(nx - 1, Math.floor(door / w));
  /** Where the stairs go up, if there is room for them and for getting on and off. */
  const up = floors > 1 ? (nd > 2 ? { i: nx - 1 === way ? 0 : nx - 1, j: 1, turn: 0 } : nx > 2 ? { i: 1, j: nd - 1, turn: 3 } : null) : null;
  for (let f = 0; f <= floors; f++) for (let i = 0; i < nx; i++) for (let j = 0; j < nd; j++) if (!(up && f > 0 && f < floors && up.i === i && up.j === j)) put(f ? 'floor' : 'foundation', middle(i, j), floor + f * STOREY, 0, { mat: looks.floor });
  for (let f = 0; f < floors; f++) {
    const y = floor + f * STOREY, kind = (): Kind => (rnd() < 0.16 ? 'wall' : 'window'), wall = (k: Kind, p: Pt, turn: number, more: Partial<Piece> = {}) => put(k, p, y, turn, { w: turn % 2 ? d : w, d: THICK, mat, paint, ...more });
    for (let i = 0; i < nx; i++) { wall(f === 0 && i === way ? 'door' : kind(), at((i + 0.5) * w, 0), 0, f === 0 && i === way ? { open: true } : {}); wall(f === 0 && nd > 1 && i === (way + 1) % nx ? 'door' : kind(), at((i + 0.5) * w, D), 2); }
    for (let j = 0; j < nd; j++) { wall(kind(), at(W, (j + 0.5) * d), 1); wall(kind(), at(0, (j + 0.5) * d), 3); }
    if (nd > 1 && nx > 1 && f === 0 && town) for (let i = 0; i < nx; i++) { const past = up?.i === i && up.j === 1 && up.turn === 0; if (!past) wall(i === way ? 'door' : 'wall', at((i + 0.5) * w, d), 0, { mat: 7, paint: 0, open: true }); } // the front room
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
/** One of the town's own houses, in the colors it always had. */
export function townHouse(q: Plot): Piece[] {
  const rnd = mulberry32(q.seed ^ 0x2b5); rnd(); // the same luck as `raise`
  const wall = HOUSE_SKINS[Math.floor(rnd() * HOUSE_SKINS.length)], roof = Math.floor(rnd() * COVERS.length), front = q.sides[q.front];
  return houseOf(front, q.sides[(q.front + 1) % 4].L, q.floor, q.floors, q.door, { wall, roof, floor: 0 }, rnd, true);
}
/** A cabin standing at `c`, its door looking the way `yaw` does: what a player might build. */
export function cabin(c: Pt, yaw: number, floor: number, nx = 2, nd = 2, looks: Looks = { wall: [1, 0], roof: 5, floor: 0 }, floors = 1): Piece[] {
  const W = nx * CELL, D = nd * CELL, ux = Math.cos(yaw), uz = -Math.sin(yaw), a = { x: c.x - (ux * W) / 2 - (uz * D) / 2, z: c.z - (uz * W) / 2 + (ux * D) / 2 };
  return houseOf({ a, c: { x: a.x + ux * W, z: a.z + uz * W }, L: W, ux, uz }, D, floor, floors, 0.5 * CELL, looks, mulberry32(9), false);
}
