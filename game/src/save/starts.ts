/** Places to start from by name, for tests and pictures: `?start=evening`. Only while we work on it (`world/here.ts` asks for `import.meta.env.DEV`): what players get does not have them. They live in a store that goes with the page. */
import type { Stack } from '../loot/loot';
import { brief } from './brief';
import { keep, restore } from './save';

/** The house by the old bridge: the room at its front door, beside its bed, and every way into it. */
const HOUSE = '85.0,60.8', ROOM = { x: 82, z: 57.4, yaw: Math.PI / 2 }, BED = { x: 79.3, z: 56, yaw: Math.PI / 2 };
const DOORS = ['85.2,57.3', '76.7,58.4'], WINDOWS = ['85.1,59.3', '85.2,55.7', '83.3,54.4', '78.9,54.2', '83.0,60.7', '78.6,60.5'];
const at = (day: number, hour: number) => (day - 1) * 24 + hour, shut = Object.fromEntries(DOORS.map((k) => [k, false]));
/** `old`: how many days ago they went up. The three `late` ones came a week after the others. */
const LATE = ['85.1,59.3', '83.3,54.4', '78.6,60.5'], boarded = (n: number, old = 0, late = old) => Object.fromEntries([...DOORS, ...WINDOWS].map((k) => [k, { boards: n, hurt: 0, glass: WINDOWS.includes(k), broken: false, old: LATE.includes(k) ? late : old }]));
const wes = { x: 81, z: 58.6, yaw: 0, health: 100, order: 'follow', met: true, pack: [{ id: 'hatchet', n: 1 }], weapon: 'hatchet' };
const some = (o: Record<string, number>): Stack[] => Object.entries(o).map(([id, n]) => ({ id, n }) as Stack);
const common = { home: BED, at: { ...ROOM, car: null, stay: 'still' }, friend: wes, doors: shut, health: 100, energy: 100, held: 'pistol', ammo: { pistol: 12, shotgun: 2 } };

const STARTS = {
  /** The first day, two hours before dark, with what it takes to shut the house. */
  evening: () => ({ ...common, saw: true, hours: at(1, 18.4), food: 55, water: 60, done: ['search', 'fire', 'boil', 'hammer'], pack: some({ rounds: 24, hunting: 1, hammer: 1, plank: 8, nails: 24, branch: 6, water: 1, jerky: 1 }) }),
  /** The fifth night, half a minute before they come. */
  horde: () => ({ ...common, hours: at(5, 20), food: 80, water: 80, done: ['search', 'fire', 'boil', 'hammer', 'bedroll', 'boards', 'house'], ways: boarded(2), homes: { [HOUSE]: some({ beans: 2, water: 2 }) }, pack: some({ rounds: 72, shells: 16, bat: 1, hunting: 1, hammer: 1, plank: 6, nails: 20, bandage: 3 }) }),
  /** The third week: a house of your own, with stock in it and boards from the first days. */
  base: () => ({ ...common, hours: at(17, 10), food: 80, water: 80, done: ['search', 'fire', 'boil', 'hammer', 'bedroll', 'boards', 'house', 'horde1', 'horde2', 'horde3'], stood: 15, tier: 3, hordes: 3, ways: boarded(3, 15, 8), homes: { [HOUSE]: some({ beans: 6, corn: 4, water: 8, cloth: 12, plank: 10, nails: 40, scrap: 12, rounds: 60, bandage: 4, flour: 3 }) }, pack: some({ rounds: 48, shells: 10, hatchet: 1, hunting: 1, hammer: 1, plank: 6, nails: 20, water: 2, jerky: 2 }) }),
} satisfies Record<string, () => object>;
export type StartId = keyof typeof STARTS;
export const START_IDS = Object.keys(STARTS) as StartId[];
/** The one the address asks for, or null. */
export const startOf = (search: string): StartId | null => START_IDS.find((id) => id === new URLSearchParams(search).get('start')) ?? null;
/** A store with that start in it as the last save. */
export function shelfWith(id: StartId): Storage { const s = brief(), it = restore({ v: 1, ...STARTS[id]() }); if (it) keep(s, it); return s; }
