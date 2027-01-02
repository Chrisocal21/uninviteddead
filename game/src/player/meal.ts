/** Eating and drinking with your hands, and which hand has the flashlight. Pure rules, no drawing. */
import { lamp } from '../gun/parts';
import { twoHands } from '../gun/rules';
import { eaten, item, type ItemId } from '../loot/loot';
import type { PlayerState } from './state';
import type { Using } from './use';

/** `tip`: the top goes to your mouth. `bite`: it gets smaller. `long`: its real length (m). `crisp`: how it sounds. */
type Meal = { way: 'tip' | 'bite'; long: number; crisp?: boolean; /** It hisses when it opens. */ fizz?: boolean; /** Held the other way up. */ flip?: boolean };
export const MEALS: Partial<Record<ItemId, Meal>> = {
  water: { way: 'tip', long: 0.23 }, soda: { way: 'tip', long: 0.122, fizz: true }, energyDrink: { way: 'tip', long: 0.157, fizz: true }, beer: { way: 'tip', long: 0.122, fizz: true }, beans: { way: 'tip', long: 0.11 },
  jerky: { way: 'bite', long: 0.15 }, candy: { way: 'bite', long: 0.13 }, crackers: { way: 'bite', long: 0.15, crisp: true }, cooked: { way: 'bite', long: 0.14 }, dried: { way: 'bite', long: 0.15 }, driedFish: { way: 'bite', long: 0.15 },
  corn: { way: 'bite', long: 0.18, crisp: true }, carrot: { way: 'bite', long: 0.18, crisp: true, flip: true }, potato: { way: 'bite', long: 0.1, crisp: true }, tomato: { way: 'bite', long: 0.075 },
  berries: { way: 'bite', long: 0.05 }, huckle: { way: 'bite', long: 0.05 }, baneberry: { way: 'bite', long: 0.05 }, grilled: { way: 'bite', long: 0.24, crisp: true }, stew: { way: 'tip', long: 0.14 },
  chowder: { way: 'tip', long: 0.15 }, nettleSoup: { way: 'tip', long: 0.15 }, chili: { way: 'tip', long: 0.15 }, beanSoup: { way: 'tip', long: 0.15 }, cobbler: { way: 'tip', long: 0.15 }, berryTea: { way: 'tip', long: 0.09 }, coffee: { way: 'tip', long: 0.09 },
  bread: { way: 'bite', long: 0.16 }, skewers: { way: 'bite', long: 0.24 }, redSkewers: { way: 'bite', long: 0.24 }, burger: { way: 'bite', long: 0.14 }, hunterStew: { way: 'tip', long: 0.15 }, mushroomSoup: { way: 'tip', long: 0.15 }, tomatoSoup: { way: 'tip', long: 0.15 }, patties: { way: 'bite', long: 0.12 }, pink: { way: 'bite', long: 0.12 }, hash: { way: 'bite', long: 0.18 }, mushrooms: { way: 'bite', long: 0.18 }, cattailCakes: { way: 'bite', long: 0.18 }, venison: { way: 'bite', long: 0.18 }, plankFish: { way: 'bite', long: 0.18 }, fishCakes: { way: 'bite', long: 0.18, crisp: true }, potatoes: { way: 'bite', long: 0.18, crisp: true }, roastCorn: { way: 'bite', long: 0.18, crisp: true }, scorched: { way: 'bite', long: 0.18, crisp: true }, burnt: { way: 'bite', long: 0.18, crisp: true },
  roastLeg: { way: 'bite', long: 0.15 }, roastRibs: { way: 'bite', long: 0.4 }, roastRabbit: { way: 'bite', long: 0.45 }, broth: { way: 'tip', long: 0.15 }, vegBroth: { way: 'tip', long: 0.15 }, salad: { way: 'tip', long: 0.15 },
  boneBroth: { way: 'tip', long: 0.15 }, rabbitStew: { way: 'tip', long: 0.15 }, jerkySoup: { way: 'tip', long: 0.15 }, campBeans: { way: 'tip', long: 0.15 }, mush: { way: 'tip', long: 0.15 }, firTea: { way: 'tip', long: 0.09 }, cornCakes: { way: 'bite', long: 0.18 }, friedTrout: { way: 'bite', long: 0.18, crisp: true }, panBread: { way: 'bite', long: 0.18 }, sausagePotatoes: { way: 'bite', long: 0.18 },
  pemmican: { way: 'bite', long: 0.12 }, saltJerky: { way: 'bite', long: 0.15 }, drySausage: { way: 'bite', long: 0.16 }, hardtack: { way: 'bite', long: 0.08, crisp: true }, parched: { way: 'bite', long: 0.07, crisp: true }, trailMix: { way: 'bite', long: 0.1, crisp: true },
  friedSausage: { way: 'bite', long: 0.15 }, dryVeg: { way: 'bite', long: 0.07, crisp: true }, dryBerries: { way: 'bite', long: 0.06 },
  onion: { way: 'bite', long: 0.085, crisp: true }, lettuce: { way: 'bite', long: 0.11, crisp: true }, strawberry: { way: 'bite', long: 0.05 },
};
/** What your hands do with this. */
export const useFor = (id: ItemId): Using => (id === 'pills' ? 'pills' : !eaten(id) ? 'bandage' : item(id).kind === 'water' ? 'drink' : 'eat');

const ramp = (k: number, from: number, to: number) => { const t = Math.min(1, Math.max(0, (k - from) / (to - from))); return t * t * (3 - 2 * t); };
/** When each swallow or bite comes, 0 to 1 through it, and how much is left after each bite. */
const TIMES = { tip: [0.42, 0.55, 0.68], bite: [0.27, 0.5, 0.73] }, LEFT = [1, 0.7, 0.42, 0];
/** `up`: 0 out of sight, 1 at your mouth. `over`: how far it is tipped up, 0 to 1. `left`: how much of it is left. */
export function motion(way: Meal['way'], k: number): { up: number; over: number; left: number } {
  const held = ramp(k, 0, 0.2) * (1 - ramp(k, 0.84, 1));
  if (way === 'tip') return { up: held, over: ramp(k, 0.18, 0.38) * (1 - ramp(k, 0.74, 0.9)), left: 1 };
  const near = Math.max(...TIMES.bite.map((t) => ramp(k, t - 0.1, t - 0.02) * (1 - ramp(k, t + 0.03, t + 0.12))));
  return { up: held * (0.72 + 0.28 * near), over: 0.35 * near, left: LEFT[TIMES.bite.filter((t) => k >= t).length] };
}
/** Did a bite or a swallow come between these two moments? */
export const mouthful = (way: Meal['way'], from: number, to: number) => TIMES[way].some((t) => t > from && t <= to);

/** Where the flashlight is: in the left hand, strapped to a gun that needs both hands, or out of sight while that hand is busy. */
export function lightIn(s: Pick<PlayerState, 'light' | 'gun' | 'parts' | 'use' | 'deed' | 'reload' | 'climbing' | 'down' | 'prone' | 'speed'>): 'hand' | 'gun' | null {
  if (!s.light || s.down || s.climbing !== null) return null;
  if (twoHands(s.gun) || lamp(s.parts)) return 'gun';
  return s.use || s.deed || s.reload !== null || (s.prone > 0.5 && s.speed > 0.3) ? null : 'hand';
}
