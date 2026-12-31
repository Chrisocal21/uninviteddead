/**
 * What stands on an open shelf is settled by the place itself, long before anybody looks through it: so a shelf with nothing for you is drawn bare, and one with goods on it has something. Chris (Dec 31, 2026): no goods on
 * a shelf if there is nothing on it to take. Pure rules, no drawing.
 * The odds are those of a shelf you search (`Pockets.in`), with the same help after a bad run, only handed out beforehand: never more than two bare ones in a row, in the order they stand in the building.
 * It does not ask how hungry you are or how few rounds you have, or a shelf would change while you look at it, and two players would see two different shops. That help stays with what is shut: cupboards, drawers, fridges.
 */
import { mulberry32 } from '../land/util/rng';
import type { Fit } from '../world/lay';
import { DRY, Pockets, ofWorth, type Spot, type Stack } from './loot';
import type { Goods } from './shops';

/** What you see from outside what is on it. A drawer, a till, a chest freezer or a wall of lockers keeps it to itself. */
const OPEN: ReadonlySet<Fit> = new Set<Fit>(['gondola', 'rack', 'racks', 'tiers', 'spinner', 'clothes', 'cooler', 'case', 'backbar', 'checkout']);
export const isOpen = (fit: Fit | null | undefined): boolean => !!fit && OPEN.has(fit);

/** A number out of words, always the same one. */
export function numberOf(words: string): number { let h = 2166136261; for (let i = 0; i < words.length; i++) h = Math.imul(h ^ words.charCodeAt(i), 16777619); h = Math.imul(h ^ (h >>> 15), 2246822507); return (h ^ (h >>> 13)) >>> 0; }

/** `key`: its name in the save. */
export type Shelf = { key: string; spot: Spot; goods?: Goods };
/** What is on each open shelf of one building, by name; nothing at all for a bare one. `plenty`: how much this level has to find. `game`: the number of this playthrough, the same for everybody in it. */
export function onShelves(shelves: readonly Shelf[], plenty: number, game: number | string): Map<string, Stack[]> {
  let rnd = () => 0, dry = 0; const pockets = Object.assign(new Pockets(() => rnd()), { plenty }), out = new Map<string, Stack[]>();
  for (const { key, spot, goods } of shelves) {
    rnd = mulberry32(numberOf(`${game}|${key}`)); let on = pockets.in(spot, 0, 0, goods); if (!ofWorth(on) && dry >= DRY) on = pockets.sure(spot, 0, 0, goods);
    dry = ofWorth(on) ? 0 : dry + 1; out.set(key, on);
  }
  return out;
}
