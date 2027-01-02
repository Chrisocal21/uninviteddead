/** Your own bedroll: what it takes to make, where the makings come from, and where it can lie. A bedroll is where you save and where you wake up. Pure rules, no drawing (`bedrollView.ts` draws it). */
import { INSTANCE_STRIDE, TILE_SIZE, tileStart, tilesOf, type Pt, type ValleyData } from '../land/valley/types';
import { thinned } from '../land/plants/solid';
import { PLANT_KINDS } from '../land/plants/species';
import { ITEMS, type Pack } from '../loot/loot';
import { BY_HAND as HAND } from './numbers';

export const NEEDS = HAND.roll;
/** How many you get at once: from a tree by hand or with a hatchet, and from a bush or a fern. */
export const BY_HAND = 2, BY_HATCHET = 4, FIBER = 2;
/** Stones off a rock, by hand and with a hammer, and out of the gravel by the water. */
export const CHIPS = 3, CHIPPED = 5, PEBBLES = 3;
/** Game hours before the same tree or bush has more. */
export const GROWS = 24;

const PARTS = Object.entries(NEEDS) as [keyof typeof NEEDS, number][];
export const canMake = (p: Pack) => PARTS.every(([id, n]) => p.count(id) >= n);
export const makings = (p: Pack) => PARTS.map(([id, n]) => `${Math.min(p.count(id), n)} of ${n} ${ITEMS[id].name.toLowerCase()}`).join(', ');
/** Turns the makings into a bedroll. Changes nothing if there is not enough, or no room for it. */
export function make(p: Pack): boolean {
  if (!canMake(p)) return false;
  for (const [id, n] of PARTS) p.spend(id, n);
  if (!p.add({ id: 'bedroll', n: 1 })) return true;
  for (const [id, n] of PARTS) p.add({ id, n });
  return false;
}

/** One lying on the ground. It is long along `yaw`, the way you lie on it. */
export type Roll = { x: number; y: number; z: number; yaw: number; /** Cans on a string all round it. */ cans?: boolean; /** Your own sleeping bag, and not something made out of fiber. */ bag?: true };
export const LONG = 1.9, WIDE = 0.8;
const STEEP = 0.45;
/** A spot on it, on the map: `u` along it and `v` across it, from its middle. */
export const onRoll = (r: { x: number; z: number; yaw: number }, u: number, v: number): Pt => ({ x: r.x + v * Math.cos(r.yaw) + u * Math.sin(r.yaw), z: r.z - v * Math.sin(r.yaw) + u * Math.cos(r.yaw) });
export type Ground = { floorAt(x: number, z: number): number; wet(x: number, z: number): boolean; blocked(x: number, z: number, r: number): boolean };
/** Where it would lie in front of somebody, or why it cannot. */
export function lay(at: { x: number; z: number; yaw: number }, others: Roll[], g: Ground): Roll | string {
  const spot = { x: at.x - Math.sin(at.yaw) * 1.25, z: at.z - Math.cos(at.yaw) * 1.25, yaw: at.yaw }, under: number[] = [];
  for (const u of [-LONG / 2, 0, LONG / 2]) for (const v of [-WIDE / 2, WIDE / 2]) {
    const p = onRoll(spot, u, v);
    if (g.wet(p.x, p.z)) return 'It would get wet there';
    if (g.blocked(p.x, p.z, 0.1)) return 'No room for it here';
    under.push(g.floorAt(p.x, p.z));
  }
  if (others.some((o) => Math.hypot(o.x - spot.x, o.z - spot.z) < LONG)) return 'There is one here already';
  if (Math.max(...under) - Math.min(...under) > STEEP) return 'The ground is too steep here';
  return { ...spot, y: g.floorAt(spot.x, spot.z) };
}
/** The one somebody is standing at. */
export function rollBy(rolls: Roll[], at: { x: number; y: number; z: number }, reach = 1.5): Roll | null {
  let best: Roll | null = null, near = reach;
  for (const r of rolls) { const d = Math.hypot(r.x - at.x, r.z - at.z); if (d < near && Math.abs(r.y - at.y) < 1.2) { near = d; best = r; } }
  return best;
}

const kinds = (...k: (typeof PLANT_KINDS)[number][]) => new Set(k.map((q) => PLANT_KINDS.indexOf(q))), SOFT = kinds('bush', 'juniper', 'blueberry', 'fern', 'bramble');
export const ROCKS = kinds('boulder');
/** A bush or a fern as it stands: `high` is how tall it is (m). */
export type Bush = Pt & { y: number; kind: string; high: number };
/** Finds the nearest bush or fern in front of somebody, out of those that are drawn at this quality, or the nearest of other `these`. `skip`: not this one. */
export function undergrowth({ tiles, size }: Pick<ValleyData, 'tiles' | 'size'>, density: number, tall: (kind: number, variant: number) => number = () => 1, these: ReadonlySet<number> = SOFT) {
  const by = new Map<number, Bush[]>(), TILES = tilesOf(size), first = tileStart(size, 0);
  for (const { tx, tz, plants: { kind, variant, data } } of tiles) {
    const out: Bush[] = [];
    for (let i = 0; i < kind.length; i++) { const s = i * INSTANCE_STRIDE; if (these.has(kind[i]) && data[s + 1] > -90 && (data[s + 9] > 1 || !thinned(data[s + 7], i, density))) out.push({ x: data[s], y: data[s + 1], z: data[s + 2], kind: PLANT_KINDS[kind[i]], high: tall(kind[i], variant[i]) * data[s + 4] }); }
    by.set(tz * TILES + tx, out);
  }
  const t = (v: number) => Math.floor((v - first) / TILE_SIZE);
  /** All of them this near. */
  const all = (x0: number, z0: number, r: number): Bush[] => { const out: Bush[] = []; for (let z = t(z0 - r); z <= t(z0 + r); z++) for (let x = t(x0 - r); x <= t(x0 + r); x++) for (const p of by.get(z * TILES + x) ?? []) if (Math.hypot(p.x - x0, p.z - z0) < r) out.push(p); return out; };
  const nearest = (at: { x: number; z: number; yaw: number }, skip: (p: Bush) => boolean, reach = 1.4): Bush | null => {
    let best: Bush | null = null, near = reach;
    for (let z = t(at.z - reach); z <= t(at.z + reach); z++) for (let x = t(at.x - reach); x <= t(at.x + reach); x++) for (const p of by.get(z * TILES + x) ?? []) {
      const d = facing(at, p, near, 0.4);
      if (d !== null && !skip(p)) { near = d; best = p; }
    }
    return best;
  };
  return Object.assign(nearest, { all });
}
/** How far off it is, if it is within `reach` and in front. */
export function facing(at: { x: number; z: number; yaw: number }, p: Pt, reach: number, most = 0.7): number | null {
  const x = p.x - at.x, z = p.z - at.z, d = Math.hypot(x, z);
  return d < reach && (d < 0.35 || (-Math.sin(at.yaw) * x - Math.cos(at.yaw) * z) / d > most) ? d : null;
}
