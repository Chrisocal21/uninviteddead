/** What a place sold is what you find in it. Chris (Dec 30, 2026): the feed store has the seeds, so there is a point in going there, and every place is worth a look for a reason of its own. Pure rules, no drawing. */
import type { Block } from '../world/inside';
import type { Fit, Stock } from '../world/lay';
import type { PlanName } from '../world/plans';
import type { ItemId } from './loot';

/** `of`: how likely each is against the others. `luck`: how often there is anything. `own`: how much of it is what the place sold, the rest is what such a shelf has anywhere. */
export type Goods = { of: Partial<Record<ItemId, number>>; luck: number; own: number };
type Of = Goods['of'];
const SEEDS: Of = { cornSeed: 3, carrotSeed: 3, potatoSeed: 3, tomatoSeed: 2.5, onionSeed: 2.5, lettuceSeed: 2.5, strawberrySeed: 1.6 };

/** By the shop: what lies behind its counter, in its drawers and in the back. */
export const SOLD: Partial<Record<PlanName, Goods>> = {
  feed: { luck: 0.85, own: 0.95, of: { ...SEEDS, fertilizer: 9, gloves: 1.5, boots: 0.8, burlap: 1.2, nails: 1 } },
  florist: { luck: 0.7, own: 0.85, of: { tomatoSeed: 2, lettuceSeed: 2.5, strawberrySeed: 3, fertilizer: 3, gloves: 2, fiber: 2 } },
  hardware: { luck: 0.75, own: 0.9, of: { nails: 7, plank: 2.5, scrap: 2.5, parts: 2, hammer: 1.2, screwdriver: 1.2, wrench: 0.8, crowbar: 0.5, gloves: 1.4, steelWool: 1.4, whetstone: 0.8 } },
  workshop: { luck: 0.7, own: 0.85, of: { nails: 4, scrap: 4, parts: 4, wrench: 1.2, screwdriver: 1.2, gascan: 1, gloves: 1.2, steelWool: 1 } },
  auto: { luck: 0.75, own: 0.9, of: { parts: 6, scrap: 4, gascan: 2, gas: 0.7, wrench: 1.4, screwdriver: 1.4, bullbar: 0.8, hoodrack: 0.9, roofrack: 0.7, rambar: 0.4, rubberSleeve: 0.8, gloves: 1 } },
  sports: { luck: 0.7, own: 0.9, of: { rounds: 4, shells: 4, riflerounds: 1.6, rod: 1.6, hunting: 1.6, jerky: 2.5, jacket: 1.5, boots: 1.4, cap: 1.4, bat: 1, bedroll: 0.8, shellCard: 0.7, buttPad: 0.7, whetstone: 0.8 } },
  drugs: { luck: 0.75, own: 0.85, of: { bandage: 6, pills: 6, kit: 1.4, candy: 2, soda: 2, water: 1.5 } }, clinic: { luck: 0.75, own: 0.95, of: { bandage: 6, pills: 5, kit: 2, cloth: 1.2 } },
  grocery: { luck: 0.7, own: 0.9, of: { beans: 6, crackers: 4, jerky: 3, candy: 3, water: 4, soda: 3, onion: 0.8, potato: 1 } }, store: { luck: 0.65, own: 0.75, of: { beans: 4, crackers: 4, candy: 3, jerky: 2, water: 3.5, soda: 3, beer: 1.5 } },
  diner: { luck: 0.65, own: 0.8, of: { beans: 4, crackers: 2.5, soda: 3, water: 3, potato: 1.5, onion: 1.5, knife: 1.2 } }, bakery: { luck: 0.6, own: 0.8, of: { crackers: 5, water: 2, candy: 2, knife: 1.4, cloth: 1.5 } },
  tavern: { luck: 0.65, own: 0.85, of: { beer: 7, soda: 2, crackers: 2.5, jerky: 1.5, bottle: 1.5, bat: 0.7, shells: 0.8 } }, theatre: { luck: 0.65, own: 0.85, of: { candy: 6, soda: 4, water: 1.5, gunLight: 0.5 } },
  shoes: { luck: 0.7, own: 0.9, of: { boots: 6, cloth: 2.5, rubberSleeve: 0.6 } }, thrift: { luck: 0.75, own: 0.9, of: { shirt: 3, jeans: 3, jacket: 3, boots: 2, cap: 2, gloves: 2, cloth: 3, bedroll: 1.6, bat: 0.6 } },
  laundry: { luck: 0.65, own: 0.85, of: { cloth: 6, shirt: 3, jeans: 3, water: 1 } }, barber: { luck: 0.5, own: 0.7, of: { cloth: 4, bandage: 2, soda: 1.5, candy: 1 } },
  bank: { luck: 0.55, own: 0.7, of: { rounds: 5, revolver: 0.4, candy: 1.5, water: 1 } }, books: { luck: 0.45, own: 0.6, of: { candy: 2, crackers: 1.5, water: 1.5, cloth: 1 } },
};
/** By what stood on the shelf: that wins over the shop, so a rack of seed packets has seeds and the paint is paint. */
const STOCKED: Partial<Record<Stock, Of>> = {
  seed: SEEDS, pots: { ...SEEDS, fertilizer: 4, gloves: 2 }, hardware: { nails: 8, parts: 2, scrap: 2, screwdriver: 1, hammer: 0.8, steelWool: 1.4, whetstone: 0.7 }, paint: { greenPaint: 3, whitePaint: 3, steelWool: 2, scrap: 1.5, cloth: 1.5 },
  auto: { parts: 5, scrap: 2, gascan: 1.4, gas: 0.3, rubberSleeve: 0.8, wrench: 0.7, gloves: 1 }, house: { cloth: 4, steelWool: 3, water: 1, bandage: 0.6 }, food: { crackers: 5, beans: 3, candy: 2, jerky: 2 }, tins: { beans: 1 }, drinks: { water: 4, soda: 5, beer: 1.5 },
  pets: { burlap: 3, jerky: 1.5, cloth: 1 }, drug: { bandage: 6, pills: 6, kit: 1 }, shoes: { boots: 5, cloth: 1.5 }, ammo: { rounds: 4, shells: 4, riflerounds: 2 }, spirits: { beer: 5, bottle: 1.5 }, bread: { crackers: 1 }, mags: { candy: 2, gunLight: 0.3 },
};
/** What you can look through when it had something for sale on it, and how often there is anything left on one. */
const OPEN: readonly Fit[] = ['gondola', 'rack', 'racks', 'spinner', 'cooler', 'tiers', 'produce', 'freezer'], SHELF = 0.6;
/** Racks of clothes have no stock of their own. */
const RAILS: Of = { shirt: 3, jeans: 3, jacket: 2.5, cap: 1, cloth: 2 };
/** Is there something to look through on it, for all that its plan does not say so? */
export const browsed = (b: Pick<Block, 'fit' | 'stock' | 'spot'>): boolean => !b.spot && !!b.fit && (b.fit === 'clothes' || (OPEN.includes(b.fit) && !!b.stock && b.stock in STOCKED));
/** What turns up in this one, in a building like this. Undefined: what such a thing has anywhere, as in a home. */
export function goodsIn(plan: PlanName, b: Pick<Block, 'fit' | 'stock' | 'spot'>): Goods | undefined {
  const on = b.fit === 'clothes' ? RAILS : b.stock && STOCKED[b.stock], shop = SOLD[plan];
  if (on && b.spot !== 'till') return { of: on, luck: SHELF, own: 1 };
  return b.spot === 'fridge' || b.spot === 'medicine' ? undefined : shop; // a fridge is a fridge
}
/** How many lie together in a shop: whole handfuls, where one of the dead had a single one. */
export const PILE: Partial<Record<ItemId, readonly [number, number]>> = { cornSeed: [2, 4], carrotSeed: [2, 4], potatoSeed: [2, 4], tomatoSeed: [2, 3], onionSeed: [2, 4], lettuceSeed: [2, 4], strawberrySeed: [1, 3], nails: [14, 30], plank: [2, 5], rounds: [8, 16], shells: [4, 8], riflerounds: [4, 8], bandage: [1, 3], pills: [1, 2], cloth: [2, 4], parts: [2, 4], scrap: [2, 4], beer: [2, 4], beans: [1, 2], water: [1, 2], candy: [1, 3] };
/** What it is called on the screen: "Search the seed packets". */
const CALLED: Partial<Record<Stock, string>> = { seed: 'the seed packets', pots: 'the garden shelves', hardware: 'the hardware', paint: 'the paint', auto: 'the car parts', house: 'the soap and paper', food: 'the food shelves', tins: 'the cans', drinks: 'the drinks', pets: 'the pet food', drug: 'the medicine', shoes: 'the shoes', ammo: 'the ammo case', spirits: 'the bottles', bread: 'the bread racks', mags: 'the magazines' };
export const shelfName = (b: Pick<Block, 'fit' | 'stock' | 'spot'>): string | undefined => (b.fit === 'clothes' ? 'the clothes racks' : b.spot === 'shelf' && b.stock ? CALLED[b.stock] : undefined);
