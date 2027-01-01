/** What people left in the streets: cars, bins, fences, mailboxes, poles. Where each thing stands, and what of it you bump into. Pure rules, no drawing (`junk.ts` draws it). */
import type { Crew } from './facade';
import { STEEP, spotName } from './steep';
import { mulberry32 } from '../land/util/rng';
import { BEGAN } from './places';
import { sdPolygon } from '../land/valley/geom';
import { HIGHWAY_LANE, type Pt, type Road, type Walk } from '../land/valley/types';
import type { Spot } from '../loot/loot';
import { STRETCHER, leftAt } from './breakdown';
import { MODELS, looksOf, type Look, type ModelName } from './cars/models';
import { RIGS, type RigName } from './cars/rigs';
import type { Climb } from './climbs';
import type { Left } from './leftView';
import { along, sidesOf, street, type Plot } from './plots';
import { HEAP, HEAPS, LONE, laidOf, solidTires } from './tires';

export type Kind = 'sedan' | 'wagon' | 'pickup' | 'bin' | 'bags' | 'dumpster' | 'pallets' | 'bench' | 'mailbox' | 'fence' | 'pole' | 'paper' | 'tires' | 'tire' | /** The one ambulance (`station.ts`). */ 'ambulance' | /** Not in the lists of the streets: it stands in its hall. */ 'engine';
/** `long` runs along its own x, which `yaw` turns. */
export type Item = { kind: Kind; x: number; z: number; yaw: number; long: number; wide: number; high: number; seed: number; points: Pt[]; /** Original parking spot for loot in old saves. */ saveAt?: Pt; /** Knocked over. */ down?: boolean; /** A car: which one, and its color. */ look?: Look; /** In the line of cars that never got out (`queue.ts`): its tank ran dry. `bare`: searched long ago. */ line?: { bare: boolean }; /** A pole: from its foot to the middle of the road it stands at. */ road?: Pt; /** Indoors: how high the floor is that it stands on. */ level?: number };
export type Clutter = { items: Item[]; /** Pairs of poles with wires between them. */ wires: [Item, Item][]; parking?: Pt[][]; /** What people let go of when they fled: nothing one could use or bump into. */ left?: Left[]; /** Big things of their own that go into the town's meshes (`grounds.ts`). */ more?: (pairAt: (x: number, z: number) => Crew, groundAt: (x: number, z: number) => number) => void };
export const CARS: Kind[] = ['sedan', 'wagon', 'pickup'];
const SIZE: Record<Kind, readonly [number, number, number]> = { sedan: [4.5, 1.8, 1.42], wagon: [4.7, 1.82, 1.5], pickup: [5.2, 1.9, 1.75], bin: [0.6, 0.65, 1.05], bags: [0.9, 0.6, 0.5], dumpster: [1.9, 1.2, 1.25], pallets: [1.2, 1.05, 0.75], bench: [1.6, 0.5, 0.85], mailbox: [0.25, 0.5, 1.2], fence: [2, 0.1, 1.15], pole: [0.3, 0.3, 8.4], paper: [0.3, 0.22, 0], tires: HEAP, tire: LONE, ambulance: [RIGS.ambulance.long, RIGS.ambulance.wide, RIGS.ambulance.high], engine: [RIGS.engine.long, RIGS.engine.wide, RIGS.engine.high] };
export const isCar = (k: Kind) => CARS.includes(k);
export const TOWN_LANE = 3, PARKING = 2.25;
export const laneWidth = (r: Road) => r.paint === 2 ? HIGHWAY_LANE : TOWN_LANE;

/** How far everything keeps from the way to a door, and solid things from each other, so nobody gets pinched (m). */
const DOORWAY = 1.1, GAP = 0.95;
export const corners = (x: number, z: number, yaw: number, long: number, wide: number): Pt[] => { const c = Math.cos(yaw), s = Math.sin(yaw); return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => ({ x: x + (i * long * c + j * wide * s) / 2, z: z + (-i * long * s + j * wide * c) / 2 })); };
export const make = (kind: Kind, p: Pt, yaw: number, seed: number, down = false): Item => { const [long, wide, high] = SIZE[kind], lying = down && kind === 'bin'; return { kind, x: p.x, z: p.z, yaw, long: lying ? high : long, wide, high: lying ? 0.62 : high, seed, down, points: corners(p.x, p.z, yaw, lying ? high : long, wide) }; };
/** Spots all along an outline, no further apart than half a metre or so. */
const edge = (p: Pt[]) => sidesOf(p).flatMap((s) => Array.from({ length: Math.max(1, Math.ceil(s.L / 0.6)) }, (_, k, n = Math.max(1, Math.ceil(s.L / 0.6))) => along(s, (s.L * k) / n)));
const apart = (a: Item, b: Item) => Math.min(...edge(a.points).map((p) => sdPolygon(p, b.points)), ...edge(b.points).map((p) => sdPolygon(p, a.points)));
export const yawAlong = (ux: number, uz: number) => Math.atan2(-uz, ux);

/** How likely somebody is to have old tires about, and how far apart they lie (m). */
const TIRED = { works: 1, shop: 0.16, home: 0.07 }, SPREAD = 45;

/** The car's own numbers. Its spot was measured for the kind, and no model is longer or wider than that. */
const specOf = (it: Item) => MODELS[it.look!.model as ModelName];
/** `gold`: where you start: the wagon nearest to it is the gold one. `decks`: bridges. `keep`: spots to leave empty. `backs`: ways out at the back of buildings you can go into. `garages`: plots that always have old tires about, as every works does. */
export function clutterOf(plots: Plot[], roads: Road[], decks: Pt[][], keep: { x: number; z: number; r: number }[], backs: { from: Pt; to: Pt }[], walks: Walk[], garages: ReadonlySet<number> = new Set(), gold?: { x: number; z: number }, /** How far out anything may stand (m). */ reach = BEGAN): Clutter {
  const rnd = mulberry32(60217), items: Item[] = [], wires: Clutter['wires'] = [], parking: Pt[][] = [];
  const ways = [
    ...backs,
    ...walks.filter((w) => w.doorstep !== undefined).map(({ points }) => ({ from: points[0], to: points[points.length - 1] })),
    ...plots.map((q) => { const s = q.sides[q.front]; return { from: along(s, q.door, 0.1), to: along(s, q.door, 3) }; }),
  ];
  const toWay = (p: Pt, w: { from: Pt; to: Pt }) => { const dx = w.to.x - w.from.x, dz = w.to.z - w.from.z, t = Math.min(1, Math.max(0, ((p.x - w.from.x) * dx + (p.z - w.from.z) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(p.x - w.from.x - dx * t, p.z - w.from.z - dz * t); };
  /** `off`: how far it must be from the road's edge; cars may stand on it. */
  const fits = (it: Item, off: number | null, wall = 0.12) => {
    const spots = [...edge(it.points), { x: it.x, z: it.z }], close = (p: Pt, m: number) => Math.abs(p.x - it.x) < m && Math.abs(p.z - it.z) < m;
    if (spots.some((p) => Math.abs(p.x) > reach - 20 || Math.abs(p.z) > reach - 20) || keep.some((k) => Math.hypot(k.x - it.x, k.z - it.z) < k.r + it.long / 2)) return false;
    for (const q of plots) if (close(q.p[0], 90) && spots.some((p) => sdPolygon(p, q.p) < wall)) return false;
    for (const d of decks) if (spots.some((p) => sdPolygon(p, d) < 3)) return false;
    for (const w of ways) if (close(w.from, 40) && spots.some((p) => toWay(p, w) < DOORWAY)) return false;
    if (off !== null && spots.some((p) => street(p, roads).d < off)) return false;
    return !items.some((o) => close(o, 8) && o.kind !== 'paper' && !(o.kind === 'fence' && it.kind === 'fence') && apart(it, o) < GAP);
  };
  const add = (it: Item, off: number | null, wall?: number) => { if (!fits(it, off, wall)) return null; items.push(it); return it; };
  const seed = () => Math.floor(rnd() * 1e9), near = (p: Pt, m: number) => plots.some((q) => Math.abs(q.p[0].x - p.x) < m && Math.abs(q.p[0].z - p.z) < m);
  /** A spot every `step` metres along a road. */
  const each = (r: Road, step: number, first: number, go: (at: Pt, ux: number, uz: number) => void) => {
    let next = first;
    for (let i = 1; i < r.points.length; i++) { const a = r.points[i - 1], b = r.points[i], L = Math.hypot(b.x - a.x, b.z - a.z); if (L < 1e-6) continue; const ux = (b.x - a.x) / L, uz = (b.z - a.z) / L; for (; next < L; next += step) go({ x: a.x + ux * next, z: a.z + uz * next }, ux, uz); next -= L; }
  };

  // poles first, since they were there first
  roads.forEach((r, i) => {
    if (r.kind !== 'paved' || r.paint === 2 || r.half < 2.5) return;
    const k = i % 2 ? 1 : -1, off = (r.half + 2.1) * k; let last: Item | null = null;
    each(r, 34, 12, (p, ux, uz) => {
      if (!near(p, 45)) { last = null; return; }
      if (items.some((o) => o !== last && Math.hypot(o.x - p.x, o.z - p.z) < 18)) return; // another street's pole is near enough
      const it = add(make('pole', { x: p.x - uz * off, z: p.z + ux * off }, yawAlong(ux, uz), seed()), 0.6, 0.5);
      if (!it) return; it.road = { x: uz * off, z: -ux * off };
      const from = last; last = it;
      if (!from || Math.hypot(from.x - it.x, from.z - it.z) > 75) return;
      const over = Array.from({ length: 30 }, (_, n) => ({ x: from.x + ((it.x - from.x) * n) / 30, z: from.z + ((it.z - from.z) * n) / 30 }));
      if (!plots.some((q) => over.some((p) => sdPolygon(p, q.p) < 1))) wires.push([from, it]);
    });
  });
  // Keep both travel lanes free. Most local roads need an off-street pad to accommodate a parked car.
  roads.forEach((r) => {
    if (r.kind !== 'paved' || r.half < 2.6) return;
    const highway = r.paint === 2;
    each(r, highway ? 60 : 15, 7, (p, ux, uz) => {
      const chance = rnd(), side = rnd() < 0.5 ? -1 : 1, askew = rnd() < 0.22, turn = askew ? (rnd() - 0.5) * 0.7 : (rnd() - 0.5) * 0.06, kind = CARS[Math.floor(rnd() * 3)], back = rnd() < 0.15 ? Math.PI : 0;
      if (chance > (highway ? 0.3 : near(p, 32) ? 0.34 : 0)) return;
      const old = (r.half - (askew ? 0.45 : 0.8)) * side, id = { x: p.x - uz * old, z: p.z + ux * old }, paint = seed();
      if (highway && !near(p, 32)) return;
      const others = roads.filter((o) => o !== r);
      for (const k of [side, -side]) {
        const wide = r.half >= laneWidth(r) + PARKING;
        const offset = wide ? r.half - PARKING / 2 : r.half + (highway ? 1.65 : 3.05);
        const at = { x: p.x - uz * offset * k, z: p.z + ux * offset * k };
        if (STEEP.has(spotName(at))) continue; // the other side of the road, or nothing at all
        const yaw = yawAlong(ux * k, uz * k) + turn * 0.15 + back;
        const it = make(kind, at, yaw, paint);
        const spots = edge(it.points);
        if (spots.some((q) => street(q, [r]).d < (wide ? laneWidth(r) - r.half : highway ? 0.45 : 1.85) || street(q, others).d < 2.5)) continue;
        if (!add(it, null, 0.9)) continue;
        it.saveAt = id;
        if (!wide) {
          const entrance = highway ? 0.45 : 0.15;
          const depth = offset + 1.35 - r.half - entrance;
          const center = r.half + entrance + depth / 2;
          parking.push(corners(p.x - uz * center * k, p.z + ux * center * k, yawAlong(ux, uz), it.long + 2.4, depth));
        }
        break;
      }
    });
  });
  for (const q of plots) {
    const s = q.sides[q.front], n = q.sides.length, home = q.kind === 'house' || q.kind === 'other', yaw = yawAlong(s.ux, s.uz);
    if (home) {
      const step = along(s, q.door, 1.2), { d, at, road } = street(step, roads);
      if (rnd() < 0.6 && d > 3 && d < 26) { const m = d + road.half, ux = (step.x - at.x) / m, uz = (step.z - at.z) / m, o = road.half + 0.5; add(make('mailbox', { x: at.x + ux * o - uz * 1.7, z: at.z + uz * o + ux * 1.7 }, yaw, seed()), 0.05); }
      if (rnd() < 0.55) { // by the wall, away from the door
        const far = q.door > s.L / 2 ? 0.6 : s.L - 0.6, down = rnd() < 0.35, bin = add(make('bin', along(s, far, down ? 1.1 : 0.5), yaw + (down ? 0.4 + rnd() : (rnd() - 0.5) * 0.3), seed(), down), 0.3);
        if (bin && rnd() < 0.5) add(make('bags', along(s, far + (q.door > s.L / 2 ? 1.75 : -1.75), 0.55), yaw + rnd(), seed()), 0.3);
      }
      if (n === 4 && rnd() < 0.42) { // a back yard, with a way out of it and boards gone here and there
        const b = q.sides[(q.front + 2) % 4], deep = 6, across = Math.floor((b.L + 1) / 2) * 2, x0 = (b.L - across) / 2, gate = Math.floor((rnd() * across) / 2);
        for (let k = 0; k < across / 2; k++) { const gone = rnd() < 0.12; if (k !== gate && !gone) add(make('fence', along(b, x0 + k * 2 + 1, deep), yawAlong(b.ux, b.uz), seed()), 0.4); }
        for (const x of [x0, x0 + across]) for (let k = 0; k < deep / 2; k++) if (rnd() > 0.12) add(make('fence', along(b, x, k * 2 + 1), yawAlong(b.ux, b.uz) + Math.PI / 2, seed()), 0.4);
      }
    } else {
      const wall = q.sides[(q.front + 1 + Math.floor(rnd() * (n - 1))) % n], at = wall.L * (0.25 + 0.5 * rnd()), face = yawAlong(wall.ux, wall.uz);
      if (rnd() < 0.7 && wall.L > 4) { const box = add(make('dumpster', along(wall, at, 0.85), face + (rnd() - 0.5) * 0.12, seed()), 0.3); if (box && rnd() < 0.7) add(make('bags', along(wall, at + 2.5, 0.6), face + rnd(), seed()), 0.3); }
      if (rnd() < 0.4 && wall.L > 9) add(make('pallets', along(wall, at > wall.L / 2 ? 1.2 : wall.L - 1.2, 0.8), face + (rnd() - 0.5) * 0.3, seed()), 0.3);
      if (rnd() < 0.45 && s.L > 6) add(make('bench', along(s, q.door + (rnd() < 0.5 ? -1 : 1) * Math.min(2.4, s.L / 2 - 0.9), 0.45), yaw, seed()), 0.3);
      for (let k = 0; k < 5; k++) { const p = along(s, rnd() * s.L, 0.6 + rnd() * 7); if (!plots.some((o) => Math.abs(o.p[0].x - p.x) < 90 && sdPolygon(p, o.p) < 0.4)) items.push(make('paper', p, rnd() * 6, seed())); }
    }
  }
  // old tires last, with luck of their own: everything before them stays where it always was
  const luck = mulberry32(40213), heaps: Item[] = [], paths = walks.filter((w) => w.sidewalk);
  const onPath = (it: Item) => paths.some((w) => w.points.some((b, k) => k > 0 && Math.abs(b.x - it.x) < 5 && Math.abs(b.z - it.z) < 5 && [...it.points, it].some((p) => toWay(p, { from: w.points[k - 1], to: b }) < w.half + 0.1)));
  plots.forEach((q, i) => {
    const garage = q.kind === 'works' || garages.has(i), home = !garage && (q.kind === 'house' || q.kind === 'other'), chance = garage ? TIRED.works : home ? TIRED.home : TIRED.shop; let its = Math.floor(luck() * 6e6);
    if (luck() >= chance) return;
    const kind = home ? 'tire' : 'tires', [long, wide] = SIZE[kind], n = q.sides.length, away = (p: Pt, m: number) => heaps.every((h) => Math.hypot(h.x - p.x, h.z - p.z) > m);
    for (const k of [1, n - 1, ...Array.from({ length: Math.max(0, n - 3) }, (_, j) => j + 2)]) { // beside the front first, where the street sees it, then round the back
      const w = q.sides[(q.front + k) % n];
      for (let m = long / 2 + (home ? 1.5 : 0.5); m < w.L - long / 2 - 0.3; m += 1.3) {
        const p = along(w, k === n - 1 ? w.L - m : m, wide / 2 + 0.14); if (!away(p, SPREAD) || Math.max(Math.abs(p.x), Math.abs(p.z)) > reach - 110) continue;
        while (!home && heaps.some((h) => h.kind === kind && h.seed % HEAPS.length === its % HEAPS.length && Math.hypot(h.x - p.x, h.z - p.z) < SPREAD * 2) && its % 12 < 11) its++; // not the same heap twice in a row
        const it = make(kind, p, yawAlong(w.ux, w.uz), its); if (onPath(it) || !add(it, 0.4)) continue;
        heaps.push(it); return;
      }
    }
  });
  for (const [it, look] of looksOf(items.filter((i) => isCar(i.kind)), gold)) { const { long, wide, high } = MODELS[look.model as ModelName]; Object.assign(it, { look, long, wide, high, points: corners(it.x, it.z, it.yaw, long, wide) }); }
  return { items, wires, parking };
}

/** What of it is solid, to bump into, climb and shoot. */
export function solidOf(it: Item, groundAt: (x: number, z: number) => number): (Climb & { wood: boolean })[] {
  if (it.kind === 'paper' || it.kind === 'tire') return [];
  const y = Math.min(...it.points.map((p) => groundAt(p.x, p.z))) - 0.1, base = groundAt(it.x, it.z), c = Math.cos(it.yaw), s = Math.sin(it.yaw), wood = it.kind === 'fence' || it.kind === 'pallets' || it.kind === 'pole' || it.kind === 'bench';
  if (it.kind === 'tires') return solidTires(laidOf('tires', it.seed), (u, v) => ({ x: it.x + u * c + v * s, z: it.z - u * s + v * c }), y, base).map((b) => ({ ...b, wood }));
  if (it.kind === 'ambulance') { const pose = parkedPose(it, groundAt), bed = leftAt(it, 'stretcher'), low = groundAt(bed.x, bed.z), [l, w, high] = STRETCHER; return [...RIGS.ambulance.parts.map(([a, b, top]) => ({ points: corners(it.x + ((a + b) / 2) * c, it.z - ((a + b) / 2) * s, it.yaw, b - a, it.wide), y0: y, y1: pose.y + ((a + b) / 2) * pose.pitch + top, wood })), { points: corners(bed.x, bed.z, bed.yaw, l, w), y0: low - 0.1, y1: low + high, wood }]; }
  if (!isCar(it.kind)) return [{ points: it.points, y0: y, y1: base + (it.kind === 'bench' ? 0.45 : it.high), wood }];
  const { belt, back, cowl } = specOf(it), from = back + 0.1, to = cowl - 0.25, mid = (from + to) / 2;
  const pose = parkedPose(it, groundAt);
  return [{ points: it.points, y0: y, y1: pose.y + belt, wood }, { points: corners(it.x + mid * c, it.z - mid * s, it.yaw, to - from, it.wide * 0.8), y0: pose.y + belt - 0.05, y1: pose.y + mid * pose.pitch + it.high, wood }];
}
/** Where you can still reach into the ambulance: so far behind the middle of it (m). */
const BEHIND = 4.8;
/** Where its front doors are along it (the front is at +x). */
export const frontDoor = (it: Item): readonly [number, number] => { const { seams, doors } = specOf(it); return [seams[seams.length - 2] ?? doors[0], doors[1]]; };

/** Fit a plane through the four tyre contact heights. X is forward and Z is across the car. */
export function parkedPose(it: Item, groundAt: (x: number, z: number) => number) {
  if (it.level !== undefined) return { y: it.level, pitch: 0, roll: 0 };
  const c = Math.cos(it.yaw), s = Math.sin(it.yaw), [b, a] = (RIGS[it.look!.model as RigName] ?? specOf(it)).axles, w = it.wide / 2 - 0.08;
  const at = (x: number, z: number) => groundAt(it.x + x * c + z * s, it.z - x * s + z * c);
  const fl = at(a, -w), fr = at(a, w), rl = at(b, -w), rr = at(b, w);
  const pitch = (fl + fr - rl - rr) / (2 * (a - b)), roll = (fr + rr - fl - rl) / (4 * w);
  return { y: (fl + fr + rl + rr) / 4 - pitch * (a + b) / 2, pitch, roll };
}

/** Behind the wheel of one: the top of the seat, and the way you look, over the hood. Low cars are low: your head stays under the roof. */
export function behindWheel(it: Item, groundAt: (x: number, z: number) => number, eye: number): { x: number; y: number; z: number; yaw: number } {
  const { seat, sitting, sill, high, wide } = specOf(it), pose = parkedPose(it, groundAt), c = Math.cos(it.yaw), s = Math.sin(it.yaw), u = seat - 0.12, v = -wide * 0.22, y = Math.min(sill + 0.1 + sitting, high - 0.2 - eye);
  return { x: it.x + u * c + v * s, y: pose.y + y + u * pose.pitch + v * pose.roll, z: it.z - u * s + v * c, yaw: Math.atan2(-c, s) };
}

/** Every place to search in the cars: where it is, and where to stand for it. */
export const carPlaces = (items: Item[]): { place: CarSpot; at: Pt; stands: Pt[] }[] => items.filter((i) => isCar(i.kind) || i.kind === 'ambulance').flatMap((car) => {
  const c = Math.cos(car.yaw), s = Math.sin(car.yaw), on = (u: number, v: number): Pt => ({ x: car.x + u * c + v * s, z: car.z - u * s + v * c }), L = car.long / 2, W = car.wide / 2;
  if (car.kind === 'ambulance') return [{ place: parkedSpot(car, 'ambulance'), at: on(-L, 0), stands: [on(-L - 0.95, 0), on(-L - 0.5, 0.8), on(-L - 0.5, -0.8)] }]; const [from, to] = frontDoor(car), door = (from + to) / 2;
  return [{ place: parkedSpot(car, car.kind === 'pickup' ? 'bed' : 'trunk'), at: on(-L, 0), stands: [on(-L - 0.5, 0)] }, { place: parkedSpot(car, 'glovebox'), at: on(door, 0), stands: [on(door, W + 0.5), on(door, -W - 0.5)] }];
});

/** Places to search in a car: the trunk or bed from behind, and the glovebox through either front door. */
export type CarSpot = { spot: Spot; /** Stable location used as the loot key. */ car: Pt; vehicle: Item };
const parkedSpot = (vehicle: Item, spot: Spot): CarSpot => ({ spot, car: vehicle.saveAt ?? vehicle, vehicle });
export function carSpots(items: Item[]) {
  const box = items.find((i) => i.kind === 'ambulance'), inBox = box && parkedSpot(box, 'ambulance');
  const cars = items.filter((i) => isCar(i.kind)).map((car) => ({ car, back: parkedSpot(car, car.kind === 'pickup' ? 'bed' : 'trunk'), front: parkedSpot(car, 'glovebox') }));
  /** The one somebody at (x, z) is standing at and facing. */
  return (at: { x: number; z: number; yaw: number }, reach = 0.95): CarSpot | null => {
    let best: CarSpot | null = null, least = reach;
    if (box && Math.hypot(at.x - box.x, at.z - box.z) < 6) { // from behind it, where its doors stand open
      const dx = at.x - box.x, dz = at.z - box.z, c = Math.cos(box.yaw), s = Math.sin(box.yaw), u = dx * c - dz * s, v = dx * s + dz * c, ahead = -Math.sin(at.yaw) * c + Math.cos(at.yaw) * s;
      if (u < -box.long / 2 && u > -BEHIND && Math.abs(v) < box.wide / 2 + 0.2 && ahead > 0.4) return inBox!;
    }
    for (const { car, back, front } of cars) {
      const dx = at.x - car.x, dz = at.z - car.z;
      if (Math.abs(dx) > 5 || Math.abs(dz) > 5) continue;
      const c = Math.cos(car.yaw), s = Math.sin(car.yaw), u = dx * c - dz * s, v = dx * s + dz * c, L = car.long / 2, W = car.wide / 2, [from, to] = frontDoor(car);
      const nu = Math.min(L, Math.max(-L, u)) - u, nv = Math.min(W, Math.max(-W, v)) - v, far = Math.hypot(nu, nv);
      if (far < 1e-6 || far >= least) continue; // up on it
      const fx = -Math.sin(at.yaw), fz = -Math.cos(at.yaw), facing = ((fx * c - fz * s) * nu + (fx * s + fz * c) * nv) / far;
      const here = facing < 0.5 ? null : u < -L && Math.abs(v) < W + 0.3 ? back : Math.abs(v) > W && u > from - 0.1 && u < to + 0.45 ? front : null;
      if (here) { best = here; least = far; }
    }
    return best;
  };
}
