/** A house of your own: shut its doors, sleep through the night there, and it is yours. Its cupboards then keep your things. Pure rules, no page. */
import { Pack, type Stack } from '../loot/loot';
import type { Inside } from '../world/inside';
import { gapes, type Way } from '../world/ways';

/** How many places your things have in one house. */
export const SHELVES = 30;
/** Every house of yours and what you keep there, named by where it stands, so a save still fits when more buildings open. */
export type Homes = Map<string, Pack>;
export type KeptHomes = Record<string, Stack[]>;
type Vec = { x: number; z: number };
export const homeKey = (s: Inside) => `${s.front.a.x.toFixed(1)},${s.front.a.z.toFixed(1)}`;
const NAMES: Record<Inside['plan'], string> = {
  house: 'house', store: 'shop', diner: 'diner', clinic: 'clinic', workshop: 'workshop', hardware: 'hardware store', sports: 'sporting goods store', bakery: 'bakery', barber: 'barber shop', theatre: 'theatre', drugs: 'drugstore', tavern: 'tavern',
  shoes: 'shoe store', thrift: 'thrift store', bank: 'bank', books: 'bookstore', grocery: 'grocery', auto: 'garage', feed: 'feed store', laundry: 'laundromat', florist: 'flower shop', fire: 'fire station',
};
export const homeName = (s: Inside) => `Your ${NAMES[s.plan]}`;
/** A house is only yours with every door shut or boarded. Broken windows are up to you. */
export const shut = (ways: Way[]) => !ways.some((w) => w.door && gapes(w));

/** You slept here through the night. True if it has just become yours. */
export function settle(homes: Homes, s: Inside, ways: Way[]): boolean {
  const key = homeKey(s); if (homes.has(key) || !shut(ways)) return false;
  homes.set(key, new Pack(SHELVES)); return true;
}
/** The nearest of yours, or null with none. */
export const nearestHome = (homes: Homes, insides: Inside[], from: Vec): Inside | null => insides.filter((s) => homes.has(homeKey(s))).reduce<Inside | null>((best, s) => (!best || away(s, from) < away(best, from) ? s : best), null);
/** The middle of it. */
export const heart = (s: Inside) => s.at(s.W / 2, s.D / 2);
const away = (s: Inside, from: Vec) => { const p = heart(s); return Math.hypot(p.x - from.x, p.z - from.z); };

export const keepHomes = (homes: Homes): KeptHomes => Object.fromEntries([...homes].map(([k, p]) => [k, p.stacks]));
/** Anything that no longer fits is left out. */
export const homesOf = (kept: KeptHomes = {}): Homes => new Map(Object.entries(kept).map(([k, all]) => { const p = new Pack(SHELVES); for (const s of all) p.add(s); return [k, p]; }));
