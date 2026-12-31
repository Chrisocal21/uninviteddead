/**
 * The line of cars out of town. In 2019 everybody who did not go to the field took the highway down the river. It was closed where our map ends. The line stood until the tanks were dry, and then people walked on and carried what they could.
 * Where each car stands, and what lies along the road further on: the big suitcases first, then the small ones. Pure rules, no drawing (`cars/carsView.ts` and `leftView.ts` draw them).
 * All of it has luck of its own, so nothing that was in the streets before has moved.
 */
import { sdPolygon } from '../land/valley/geom';
import type { Pt, Road } from '../land/valley/types';
import { luck, town } from './age';
import { MODELS, COLOR_NAMES, FITTING, type Look } from './cars/models';
import { corners, make, yawAlong, type Item } from './clutter';
import { street } from './plots';

/** Where the line ends, at the corner by the field, and which way it goes from there. */
const TAIL = { x: -292, z: 235 }, WEST = -1;
/** How many cars, how far right of the middle of the road they stand, and how much of the road stays free beside them (m). */
const CARS = 17, LANE = 2.15; export const FREE = 3.2;
/** The highway from the end of the line on, one spot every half metre: `ux, uz` where it goes. */
export type Step = Pt & { ux: number; uz: number };
export function wayOut(roads: readonly Road[]): Step[] {
  let best: { r: Road; k: number; d: number } | null = null;
  for (const r of roads) if (r.paint === 2) r.points.forEach((p, k) => { const d = Math.hypot(p.x - TAIL.x, p.z - TAIL.z); if (!best || d < best.d) best = { r, k, d }; });
  if (!best) return []; const { r, k } = best as { r: Road; k: number }, back = r.points[Math.max(0, k - 1)].x < r.points[Math.min(r.points.length - 1, k + 1)].x === WEST < 0, line = back ? r.points.slice(0, k + 1).reverse() : r.points.slice(k), out: Step[] = []; let left = 0;
  for (let i = 1; i < line.length; i++) { const a = line[i - 1], b = line[i], L = Math.hypot(b.x - a.x, b.z - a.z); if (L < 1e-6) continue; const ux = (b.x - a.x) / L, uz = (b.z - a.z) / L; for (; left < L; left += 0.5) out.push({ x: a.x + ux * left, z: a.z + uz * left, ux, uz }); left -= L; }
  return out;
}
const lot = (k: number, about: string) => luck(k * 13.7, 2019, `queue ${about}`), one = <T,>(all: readonly T[], v: number) => all[Math.min(all.length - 1, Math.floor(v * all.length))];
/** Every car in the line, from the last one to the first. `taken`: what stands there already. */
export function queueOf(roads: readonly Road[], taken: readonly Item[]): Item[] {
  if (town.age <= 0) return []; const way = wayOut(roads), out: Item[] = [], own = roads.filter((r) => r.paint === 2), others = roads.filter((r) => !own.includes(r)); let m = 0;
  for (let k = 0; k < CARS; k++) {
    // most bumper to bumper, some with room to walk through, never so little that somebody gets stuck
    const kind = one(['sedan', 'wagon', 'pickup', 'sedan', 'wagon'] as const, lot(k, 'kind')), last = out.slice(-3).map((c) => c.look!), model = one(FITTING[kind].filter((n) => !last.some((l) => l.model === n)), lot(k, 'model')), had = [...taken, ...out].filter((c) => c.look?.model === model).map((c) => c.look!.color), fresh = COLOR_NAMES.filter((n) => n !== 'gold' && !last.some((l) => l.color === n)), look: Look = { model, color: one(fresh.some((n) => !had.includes(n)) ? fresh.filter((n) => !had.includes(n)) : fresh, lot(k, 'color')) }, { long, wide, high } = MODELS[model];
    m += (lot(k, 'gap') < 0.5 ? 0.35 + 0.25 * lot(k, 'near') : 1.05 + 2.2 * lot(k, 'far')) + (k % 5 === 3 ? 2.6 : 0); // now and then somebody turned round and left a hole
    for (; ; m += 1) {
      const at = way[Math.round((m + long / 2) * 2)]; if (!at) return out;
      // a few lost their patience: one pulled out to see, one gave up on the shoulder
      const odd = k > 1 && k % 6 === 4 ? 'out' : k > 1 && k % 9 === 7 ? 'off' : null, side = odd === 'out' ? LANE - 1.05 : odd === 'off' ? LANE + 1.5 : LANE + (lot(k, 'side') - 0.5) * 0.5, turn = odd === 'out' ? 0.16 + 0.1 * lot(k, 'turn') : odd === 'off' ? -0.1 - 0.12 * lot(k, 'turn') : (lot(k, 'turn') - 0.5) * 0.07;
      const x = at.x - at.uz * side, z = at.z + at.ux * side, yaw = yawAlong(at.ux, at.uz) + turn, it: Item = { ...make(kind, { x, z }, yaw, Math.floor(lot(k, 'seed') * 1e9)), long, wide, high, points: corners(x, z, yaw, long, wide), look, saveAt: { x, z }, line: { bare: lot(k, 'searched') < 0.78 } };
      if (it.points.some((p) => street(p, others as Road[]).d < 1.5) || taken.some((o) => o.kind !== 'paper' && Math.hypot(o.x - x, o.z - z) < 9 && (it.points.some((p) => sdPolygon(p, o.points) < 0.95) || o.points.some((p) => sdPolygon(p, it.points) < 0.95)))) continue;
      out.push(it); m += long + (odd ? 0.7 : 0); break;
    }
  }
  return out;
}

/** Nothing that stood there in an old save (`stood`: trucks, walls, boxes) may end up inside one of these cars. */
export const clearOf = (it: Item, stood: readonly Pt[]) => !it.line || stood.every((p) => Math.abs(p.x - it.x) > 9 || Math.abs(p.z - it.z) > 9 || sdPolygon(p, it.points) > 2.9);

/** What people let go of on foot. `open`: it burst, and the clothes lie round it. */
export type Dropped = Pt & { kind: 'case' | 'bag' | 'clothes'; yaw: number; /** How long it is (m). */ long: number; /** On its side, or still standing. */ up: boolean; open: boolean; seed: number };
/** From the first car on so far (m), and how many. */
const WALKED = 300, DROPS = 26;
export function droppedOf(roads: readonly Road[], cars: readonly Item[], taken: readonly Item[]): Dropped[] {
  if (town.age <= 0 || !cars.length) return []; const way = wayOut(roads), head = cars[cars.length - 1], from = way.reduce((b, p, i) => (Math.hypot(p.x - head.x, p.z - head.z) < Math.hypot(way[b].x - head.x, way[b].z - head.z) ? i : b), 0), others = roads.filter((r) => r.paint !== 2), out: Dropped[] = [];
  const put = (m: number, side: number, d: Omit<Dropped, 'x' | 'z' | 'yaw'>, yaw: number) => { const p = way[from + Math.round(m * 2)]; if (!p) return; const x = p.x - p.uz * side, z = p.z + p.ux * side; if (street({ x, z }, others as Road[]).d < 0.5 || taken.some((o) => o.kind !== 'paper' && sdPolygon({ x, z }, o.points) < d.long)) return; out.push({ x, z, yaw: yaw + yawAlong(p.ux, p.uz), ...d }); };
  for (let k = 0; k < DROPS; k++) {
    const l = (about: string) => lot(k + 100, about), t = (k + l('along') * 0.8) / DROPS, m = 5 + WALKED * t ** 1.35, long = Math.max(0.3, 0.84 - 0.5 * t + (l('size') - 0.5) * 0.16), side = l('shoulder') < 0.62 ? 4.4 + l('off') * 1.5 : 0.6 + l('off') * 3.2, open = k === 5 || k === 14 || k === 19;
    put(m, side, { kind: t > 0.25 && l('soft') < 0.38 ? 'bag' : 'case', long, up: !open && l('stands') < 0.22, open, seed: Math.floor(l('seed') * 1e9) }, l('yaw') * 6.28);
    if (open) for (let j = 0; j < 4; j++) put(m + 0.5 + j * 0.65 * (0.6 + l(`cloth ${j}`)), side + (l(`beside ${j}`) - 0.5) * 1.6, { kind: 'clothes', long: 0.45 + 0.3 * l(`wide ${j}`), up: false, open: false, seed: Math.floor(l(`cut ${j}`) * 1e9) }, l(`lies ${j}`) * 6.28);
  }
  // a few did not even carry theirs past the last cars
  for (const c of cars) if (luck(c.x, c.z, 'left beside it') < 0.28) { const s = Math.sin(c.yaw), q = Math.cos(c.yaw), u = (luck(c.x, c.z, 'where') - 0.5) * c.long * 0.7, v = c.wide / 2 + 0.5 + 0.3 * luck(c.x, c.z, 'how far'); out.push({ kind: 'case', x: c.x + u * q + v * s, z: c.z - u * s + v * q, yaw: luck(c.x, c.z, 'turn') * 6.28, long: 0.72 + 0.12 * luck(c.x, c.z, 'size'), up: luck(c.x, c.z, 'stands') < 0.5, open: false, seed: Math.floor(luck(c.x, c.z, 'seed') * 1e9) }); }
  return out;
}
