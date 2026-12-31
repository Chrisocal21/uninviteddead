/** What things are worth to the trader on the river, and which of them she deals in. First guesses from BEST_SURVIVOR_GAME.md, with a fresh trout as 4. Pure rules. */
import { item, type ItemId } from '../loot/loot';

/** What she asks for a lot of it, and how many are in a lot. Planks and nails are not here: there are far too many of them, so she does not want any. */
type Worth = { ask: number; lot?: number };
const WORTH: Partial<Record<ItemId, Worth>> = {
  fish: { ask: 4 }, raw: { ask: 4 }, hare: { ask: 5 }, corn: { ask: 1 }, carrot: { ask: 1 }, potato: { ask: 1 }, tomato: { ask: 1 }, onion: { ask: 1 }, lettuce: { ask: 1 }, strawberry: { ask: 1 }, huckle: { ask: 1 }, oyster: { ask: 1 }, flour: { ask: 1 },
  beans: { ask: 3 }, jerky: { ask: 3 }, crackers: { ask: 2 }, candy: { ask: 2 }, soda: { ask: 2 }, beer: { ask: 3 }, pills: { ask: 6 }, kit: { ask: 14 }, bandage: { ask: 4 },
  rounds: { ask: 8, lot: 6 }, shells: { ask: 8, lot: 2 }, riflerounds: { ask: 9, lot: 3 }, gas: { ask: 12 }, propaneTank: { ask: 14 }, parts: { ask: 2 }, scrap: { ask: 1, lot: 2 },
  cornSeed: { ask: 5 }, carrotSeed: { ask: 5 }, potatoSeed: { ask: 5 }, tomatoSeed: { ask: 5 }, onionSeed: { ask: 5 }, lettuceSeed: { ask: 5 }, strawberrySeed: { ask: 6 }, fertilizer: { ask: 6 }, fishline: { ask: 6 },
  steelWool: { ask: 4 }, whitePaint: { ask: 7 }, greenPaint: { ask: 7 }, whetstone: { ask: 10 }, gunBlue: { ask: 9 }, buttPad: { ask: 12 }, longMag: { ask: 18 }, gunLight: { ask: 20 }, dotSight: { ask: 26 }, boots: { ask: 5 }, jacket: { ask: 5 },
};
/** A cooked meal is worth more than what went into it, and what would make her sick is worth nothing. */
const meal = (id: ItemId): Worth | null => { const { kind, feeds = 0, ills } = item(id); return kind === 'meat' && !ills && feeds >= 20 && id !== 'scorched' ? { ask: Math.round(feeds / 7) } : null; };
export const worthOf = (id: ItemId): Worth | null => WORTH[id] ?? meal(id);
export const lotOf = (id: ItemId) => worthOf(id)?.lot ?? 1;
/** What she asks for one. */
export const asks = (id: ItemId): number => { const w = worthOf(id); return w ? w.ask / (w.lot ?? 1) : Infinity; };
/** Medicine from her comes in packs, and clothes she has enough of: from a jacket you could cut more bandages than it costs. */
const ENOUGH: ReadonlySet<ItemId> = new Set(['bandage', 'boots', 'jacket']);
export const wants = (id: ItemId) => !!worthOf(id) && !ENOUGH.has(id);

/** What she can have on deck: how many, and from which step of trust on. The good things are for people she knows. */
export type Ware = { id: ItemId; few: [number, number]; step: number; /** She always has one of these. */ sure?: 'medicine' | 'seeds' };
export const WARES: readonly Ware[] = [
  { id: 'pills', few: [1, 3], step: 0, sure: 'medicine' }, { id: 'bandage', few: [2, 4], step: 0, sure: 'medicine' }, { id: 'potatoSeed', few: [1, 3], step: 0, sure: 'seeds' }, { id: 'onionSeed', few: [1, 3], step: 0, sure: 'seeds' }, { id: 'cornSeed', few: [1, 3], step: 0, sure: 'seeds' },
  { id: 'fishline', few: [1, 2], step: 0 }, { id: 'beer', few: [2, 4], step: 0 }, { id: 'candy', few: [1, 4], step: 0 }, { id: 'crackers', few: [1, 3], step: 0 }, { id: 'steelWool', few: [1, 2], step: 0 }, { id: 'boots', few: [1, 1], step: 0 }, { id: 'jacket', few: [1, 1], step: 0 },
  { id: 'rounds', few: [6, 12], step: 1 }, { id: 'shells', few: [2, 4], step: 1 }, { id: 'tomatoSeed', few: [1, 3], step: 1 }, { id: 'carrotSeed', few: [1, 3], step: 1 }, { id: 'lettuceSeed', few: [1, 2], step: 1 }, { id: 'fertilizer', few: [1, 2], step: 1 }, { id: 'propaneTank', few: [1, 1], step: 1 }, { id: 'whitePaint', few: [1, 1], step: 1 },
  { id: 'kit', few: [1, 1], step: 2 }, { id: 'riflerounds', few: [3, 6], step: 2 }, { id: 'strawberrySeed', few: [1, 2], step: 2 }, { id: 'greenPaint', few: [1, 1], step: 2 }, { id: 'whetstone', few: [1, 1], step: 2 }, { id: 'gunBlue', few: [1, 1], step: 2 },
];
/** What she keeps under the bench for somebody who brought what she was short of. One of them, the next time she comes. */
export const KEPT: readonly ItemId[] = ['kit', 'whetstone', 'buttPad', 'longMag', 'gunLight', 'dotSight'];
/** What she can be short of: things you grow, catch or find around here. */
export const SHORT: readonly ItemId[] = ['fish', 'corn', 'potato', 'onion', 'tomato', 'raw', 'oyster', 'huckle', 'gas', 'parts', 'beans'];
