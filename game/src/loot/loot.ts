/** What the dead have on them: cloth, one useful thing that fits who they were, and now and then more. Pure rules, no page. */
import { FOODS, RAGS, SODA, YARROW } from '../camp/numbers';
import { nameOf } from '../camp/mix';
import { CROP_IDS, type CropId } from '../farm/garden';
import { pileOf, type Goods } from './shops';
import { GUN_IDS, MELEE_IDS, YOURS, type GunId, type MeleeId } from '../gun/rules';
import { WHOLE, type Kept } from './whole';
/** `part`: bolts on to a vehicle, from truck beds, trunks and tool shelves. */
/** `crop`, `meat` (raw, and everything cooked), `makings` and `gear`: only ever grown, hunted, gathered and made, never found. */
/** `build`: what a house is shut up with. */
/** `gun`: a long gun. It takes up a place, and it is found where somebody kept one, never by chance among the rest (`GUNS_IN`). */
/** `mod`: goes on one of your weapons (`gun/parts.ts`). It goes in the side pockets, so it takes up no place. */
export type Kind = 'build' | 'makings' | 'gear' | 'crop' | 'meat' | 'seeds' | 'ammo' | 'food' | 'water' | 'medic' | 'clothes' | 'melee' | 'handgun' | 'gun' | 'tool' | 'part' | 'mod';
type Item = { name: string; kind: Kind; /** Energy it gives back at once. Soon after another one only half. */ lifts?: number; /** And then you tire faster for so many game hours. */ drains?: number; /** After so many game hours it takes this much energy. */ crash?: { readonly after: number; readonly costs: number }; /** Made for the road. The eating key takes it last, when you have nothing else. */ spare?: true; /** Goes bad after this many game hours (`spoil.ts`). Without it, it never does. */ keeps?: number; /** Eating it makes you sick for this many game hours. */ ills?: number; /** What one weighs (lb), if not what its kind does. */ lb?: number; /** How many turn up at once. */ few?: [number, number]; /** How much health it gives back. */ heals?: number; /** How much food and water it gives back, out of 100. */ feeds?: number; wets?: number };
export const ITEMS = {
  riflerounds: { name: 'Rifle rounds', kind: 'ammo', few: [2, 5] }, rifle: { name: 'Hunting rifle', kind: 'gun', lb: 7.5 },
  rounds: { name: 'Pistol rounds', kind: 'ammo', few: [3, 8] }, shells: { name: 'Shotgun shells', kind: 'ammo', few: [2, 4] },
  beans: { name: 'Can of beans', kind: 'food', feeds: 35 }, jerky: { name: 'Jerky', kind: 'food', feeds: 20 }, candy: { name: 'Candy bar', kind: 'food', feeds: 10, lifts: 15 }, crackers: { name: 'Crackers', kind: 'food', feeds: 15 },
  corn: { name: 'Corn', kind: 'crop', feeds: 16, keeps: 120 }, carrot: { name: 'Carrot', kind: 'crop', feeds: 9 }, potato: { name: 'Potato', kind: 'crop', feeds: 14 }, tomato: { name: 'Tomato', kind: 'crop', feeds: 9, wets: 6, keeps: 96 }, onion: { name: 'Onion', kind: 'crop', feeds: 6 }, lettuce: { name: 'Lettuce', kind: 'crop', feeds: 6, wets: 5, keeps: 72 }, strawberry: { name: 'Strawberries', kind: 'crop', feeds: 9, wets: 7, keeps: 48 },
  raw: { name: 'Raw steak', kind: 'meat', keeps: 24 }, cooked: { name: 'Cooked steak', kind: 'meat', feeds: 45, keeps: 72 },
  berries: { name: 'Wild berries', kind: 'crop', feeds: 5, wets: 4, lb: 0.2, keeps: 48 },
  huckle: { name: 'Red huckleberries', kind: 'crop', feeds: 5, wets: 4, lb: 0.2, keeps: 48 }, baneberry: { name: 'Baneberries', kind: 'crop', feeds: 1, lb: 0.2, keeps: 96, ills: 8 }, bait: { name: 'Poisoned bait', kind: 'gear', lb: 6, keeps: 72 }, oyster: { name: 'Oyster mushrooms', kind: 'crop', lb: 0.3, keeps: 48 }, nettle: { name: 'Stinging nettles', kind: 'crop', lb: 0.2, keeps: 48 }, cattail: { name: 'Cattail roots', kind: 'crop', lb: 0.5, keeps: 120 },
  nettleSoup: { name: 'Nettle soup', kind: 'meat', feeds: 42, wets: 30, lb: 2, keeps: 72 }, mushrooms: { name: 'Mushrooms and onions', kind: 'meat', feeds: 40, lb: 1, keeps: 72 }, cattailCakes: { name: 'Cattail cakes', kind: 'meat', feeds: 48, lb: 1, keeps: 72 }, venison: { name: 'Huckleberry venison', kind: 'meat', feeds: 82, wets: 6, lb: 2, keeps: 72 }, plankFish: { name: 'Cedar plank trout', kind: 'meat', feeds: 62, lb: 2, keeps: 72 }, fish: { name: 'Rainbow trout', kind: 'meat', lb: 2, keeps: 24 }, grilled: { name: 'Grilled trout', kind: 'meat', feeds: 35, lb: 2, keeps: 72 }, stew: { name: 'Stew', kind: 'meat', feeds: 70, wets: 25, lb: 2, keeps: 72 },
  potatoes: { name: 'Pan potatoes', kind: 'meat', feeds: 36, lb: 1, keeps: 72 }, roastCorn: { name: 'Roasted corn', kind: 'meat', feeds: 38, lb: 1, keeps: 72 }, coffee: { name: 'Hot coffee', kind: 'meat', feeds: 2, wets: 30, lb: 1 }, berryTea: { name: 'Hot berry tea', kind: 'meat', feeds: 12, wets: 55, lb: 1 }, hash: { name: 'Meat and potato hash', kind: 'meat', feeds: 75, lb: 2, keeps: 72 }, chowder: { name: 'River chowder', kind: 'meat', feeds: 78, wets: 28, lb: 2, keeps: 72 },
  chili: { name: 'Bean chili', kind: 'meat', feeds: 95, wets: 10, lb: 2, keeps: 72 }, beanSoup: { name: 'Bean soup', kind: 'meat', feeds: 58, wets: 30, lb: 2, keeps: 72 }, fishCakes: { name: 'Fish cakes', kind: 'meat', feeds: 66, lb: 1.5, keeps: 72 }, cobbler: { name: 'Berry cobbler', kind: 'meat', feeds: 48, wets: 8, lb: 1.5, keeps: 72 }, scorched: { name: 'Scorched food', kind: 'meat', feeds: 25, lb: 1 }, burnt: { name: 'Burnt food', kind: 'meat', feeds: 6, lb: 1 },
  cubes: { name: 'Cut meat', kind: 'meat', keeps: 36 }, chopped: { name: 'Chopped onion', kind: 'crop', lb: 0.4, keeps: 48 }, ground: { name: 'Ground meat', kind: 'meat', keeps: 24 }, rub: { name: 'Nettle and onion rub', kind: 'makings', lb: 0.1 }, patty: { name: 'Raw patties', kind: 'meat', lb: 1, keeps: 24 },
  flour: { name: 'Cattail flour', kind: 'makings', lb: 0.3 }, dough: { name: 'Flatbread dough', kind: 'crop', lb: 0.4, keeps: 24 }, bread: { name: 'Flatbread', kind: 'meat', feeds: 24, lb: 0.3, keeps: 96 },
  skewer: { name: 'Raw skewers', kind: 'meat', lb: 0.8, keeps: 24 }, skewers: { name: 'Meat skewers', kind: 'meat', feeds: 44, lb: 0.7, keeps: 48 }, redSkewers: { name: 'Undercooked skewers', kind: 'meat', feeds: 16, lb: 0.8, keeps: 24, ills: 5 }, burger: { name: 'Venison burger', kind: 'meat', feeds: 76, lb: 1.2, keeps: 24 },
  hunterStew: { name: 'Hunter’s stew', kind: 'meat', feeds: 110, wets: 15, lb: 2, keeps: 72 }, mushroomSoup: { name: 'Mushroom soup', kind: 'meat', feeds: 56, wets: 30, lb: 2, keeps: 72 }, tomatoSoup: { name: 'Tomato soup', kind: 'meat', feeds: 48, wets: 34, lb: 2, keeps: 72 },
  patties: { name: 'Venison patties', kind: 'meat', feeds: 34, lb: 0.8, keeps: 72 }, pink: { name: 'Undercooked patties', kind: 'meat', feeds: 14, lb: 1, keeps: 24, ills: 5 }, hare: { name: 'Rabbit', kind: 'gear', lb: 4, keeps: 48 },
  fertilizer: { name: 'Bag of fertilizer', kind: 'gear', lb: 5 },
  generator: { name: 'Generator', kind: 'gear', lb: 50 }, gas: { name: 'Can of gas', kind: 'gear', lb: 18 }, gascan: { name: 'Empty gas can', kind: 'gear', lb: 3 },
  rod: { name: 'Fishing rod', kind: 'gear', lb: 1.5 }, log: { name: 'Logs', kind: 'makings', lb: 15 }, bottle: { name: 'Empty bottles', kind: 'makings', lb: 0.1 }, river: { name: 'River water', kind: 'makings', lb: 1 },
  branch: { name: 'Branches', kind: 'makings' }, fiber: { name: 'Plant fiber', kind: 'makings', lb: 0.4 }, can: { name: 'Empty cans', kind: 'makings', lb: 0.1 }, bedroll: { name: 'Makeshift bedroll', kind: 'gear' },
  plank: { name: 'Planks', kind: 'build', lb: 4 }, nails: { name: 'Nails', kind: 'build', lb: 0.02, few: [6, 14] },
  scrap: { name: 'Scrap metal', kind: 'build', lb: 2, few: [1, 3] }, cloth: { name: 'Cloth', kind: 'build', lb: 0.4, few: [1, 3] }, parts: { name: 'Spare parts', kind: 'build', lb: 0.6, few: [1, 2] }, stones: { name: 'Stones', kind: 'makings', lb: 3 },
  cornSeed: { name: 'Corn seeds', kind: 'seeds' }, carrotSeed: { name: 'Carrot seeds', kind: 'seeds' }, potatoSeed: { name: 'Seed potatoes', kind: 'seeds' }, tomatoSeed: { name: 'Tomato seeds', kind: 'seeds' }, onionSeed: { name: 'Onion seeds', kind: 'seeds' }, lettuceSeed: { name: 'Lettuce seeds', kind: 'seeds' }, strawberrySeed: { name: 'Strawberry seeds', kind: 'seeds' },
  water: { name: 'Bottle of water', kind: 'water', wets: 50 }, soda: { name: 'Warm soda', kind: 'water', ...SODA }, energyDrink: { name: 'Energy drink', kind: 'water', wets: 12, lifts: 50, drains: 3 }, beer: { name: 'Can of beer', kind: 'water', wets: 20, feeds: 5 },
  bandage: { name: 'Bandage', kind: 'medic', heals: 35 }, pills: { name: 'Painkillers', kind: 'medic', heals: 20 }, kit: { name: 'First aid kit', kind: 'medic', heals: 80 },
  shirt: { name: 'Work shirt', kind: 'clothes' }, jeans: { name: 'Jeans', kind: 'clothes' }, boots: { name: 'Boots', kind: 'clothes' }, jacket: { name: 'Rain jacket', kind: 'clothes' }, cap: { name: 'Ball cap', kind: 'clothes' }, gloves: { name: 'Work gloves', kind: 'clothes' },
  knife: { name: 'Kitchen knife', kind: 'melee' }, hammer: { name: 'Hammer', kind: 'melee' }, hunting: { name: 'Hunting knife', kind: 'melee' }, stone: { name: 'Stone knife', kind: 'melee' }, hatchet: { name: 'Hatchet', kind: 'melee' }, bat: { name: 'Baseball bat', kind: 'melee' }, wrench: { name: 'Pipe wrench', kind: 'melee' },
  screwdriver: { name: 'Screwdriver', kind: 'tool' }, crowbar: { name: 'Crowbar', kind: 'tool', lb: 4 },
  bullbar: { name: 'Bull bar', kind: 'part', lb: 45 }, rambar: { name: 'Ram bumper', kind: 'part', lb: 120 }, hoodrack: { name: 'Hood rack', kind: 'part', lb: 30 }, roofrack: { name: 'Roof rack', kind: 'part', lb: 50 },
  revolver: { name: 'Broken revolver', kind: 'handgun' }, target: { name: 'Broken target pistol', kind: 'handgun' }, pump: { name: 'Pump shotgun', kind: 'gun' },
  dotSight: { name: 'Dot sight', kind: 'mod' }, whiteSight: { name: 'White front sight', kind: 'mod', lb: 0.05 }, muffler: { name: 'Homemade muffler', kind: 'mod', lb: 0.8 }, brake: { name: 'Muzzle brake', kind: 'mod' }, gunLight: { name: 'Weapon light', kind: 'mod' }, railWeight: { name: 'Rail weight', kind: 'mod', lb: 0.8 },
  longMag: { name: 'Long magazine', kind: 'mod' }, tapedMags: { name: 'Taped magazines', kind: 'mod', lb: 0.6 }, clothWrap: { name: 'Cloth wrap', kind: 'mod', lb: 0.1 }, rubberSleeve: { name: 'Rubber sleeve', kind: 'mod', lb: 0.1 },
  slottedBarrels: { name: 'Slotted barrel', kind: 'mod', lb: 2.6 }, handStop: { name: 'Wooden hand stop', kind: 'mod' }, buttPad: { name: 'Rubber butt pad', kind: 'mod' }, shellLoops: { name: 'Shell loops', kind: 'mod', lb: 0.2 }, shellCard: { name: 'Shell holder', kind: 'mod', lb: 0.2 },
  cordWrap: { name: 'Cord wrap', kind: 'mod', lb: 0.1 }, wristLoop: { name: 'Wrist loop', kind: 'mod', lb: 0.1 }, longHandle: { name: 'Longer handle', kind: 'mod', lb: 1 }, whetstone: { name: 'Whetstone', kind: 'mod', lb: 0.5 }, backWeight: { name: 'Weighted back', kind: 'mod', lb: 0.7 },
  gunBlue: { name: 'Gun blue', kind: 'mod' }, steelWool: { name: 'Steel wool', kind: 'mod', lb: 0.1 }, greenPaint: { name: 'Green paint', kind: 'mod', lb: 0.6 }, whitePaint: { name: 'White paint', kind: 'mod', lb: 0.6 }, burlap: { name: 'Burlap strips', kind: 'mod' }, rustWater: { name: 'Rust water', kind: 'mod', lb: 0.4 },
  fishline: { name: 'Fishing line', kind: 'makings', lb: 0.1 }, grounds: { name: 'Coffee', kind: 'makings', lb: 0.8 },
  fireaxe: { name: 'Fire axe', kind: 'melee', lb: 6 }, propaneTank: { name: 'Propane tank', kind: 'gear', lb: 28 }, shotgun: { name: 'Sawed-off shotgun', kind: 'gun', lb: 4.5 },
  rope: { name: 'Rope', kind: 'makings', lb: 0.5 }, rag: { name: 'Rags', kind: 'makings', lb: 0.2 }, rough: { name: 'Rough bandage', kind: 'medic', lb: 0.3, heals: RAGS.heals }, stoneaxe: { name: 'Stone axe', kind: 'melee', lb: 3.5 }, pickaxe: { name: 'Stone pickaxe', kind: 'melee', lb: 4 },
  sleepbag: { name: 'Sleeping bag', kind: 'gear', lb: 4 }, tarp: { name: 'Tarps', kind: 'makings', lb: 3 },
  skillet: { name: 'Cast iron pan', kind: 'gear', lb: 5 }, cookpot: { name: 'Iron pot', kind: 'gear', lb: 4 }, grate: { name: 'Barbecue grate', kind: 'gear', lb: 4 },
  dried: { name: 'Dried meat', kind: 'meat', feeds: 30, lb: 0.5, keeps: 168 }, driedFish: { name: 'Dried fish', kind: 'meat', feeds: 24, lb: 0.5, keeps: 168 }, hide: { name: 'Raw hide', kind: 'makings', lb: 4, keeps: 72 }, rawhide: { name: 'Rawhide', kind: 'makings', lb: 1.5 }, herbs: { name: 'Dried herbs', kind: 'medic', lb: 0.1, heals: 12 },
  drywood: { name: 'Dry firewood', kind: 'makings', lb: 1 }, wetRags: { name: 'Boiled rags', kind: 'makings', lb: 0.5 }, sap: { name: 'Tree sap', kind: 'makings', lb: 0.2 }, pitch: { name: 'Pitch', kind: 'makings', lb: 0.3 }, bones: { name: 'Bones', kind: 'makings', lb: 0.8 },
  yarrow: { name: 'Yarrow', kind: 'crop', lb: 0.1, keeps: 96 }, nettleSeed: { name: 'Nettle seeds', kind: 'seeds' }, yarrowSeed: { name: 'Yarrow seeds', kind: 'seeds' },
  broth: { name: 'Meat broth', kind: 'meat', feeds: 48, wets: 40, lb: 2, keeps: 72 }, vegBroth: { name: 'Vegetable broth', kind: 'meat', feeds: 34, wets: 40, lb: 2, keeps: 72 }, salad: { name: 'Garden salad', kind: 'meat', feeds: 32, wets: 18, lb: 1, keeps: 48 }, yarrowWrap: { name: 'Yarrow bandage', kind: 'medic', lb: 0.2, heals: YARROW.heals },
  /** The big pieces of a deer and a rabbit, raw and roasted. */ leg: { name: 'Deer leg', kind: 'meat', lb: 10, keeps: 24 }, ribs: { name: 'Rack of ribs', kind: 'meat', lb: 4, keeps: 24 }, rabbit: { name: 'Skinned rabbit', kind: 'meat', lb: 2.5, keeps: 24 }, pelt: { name: 'Rabbit pelt', kind: 'makings', lb: 0.4, keeps: 72 }, antlers: { name: 'Antlers', kind: 'makings', lb: 4 }, dryPelt: { name: 'Dried rabbit pelt', kind: 'makings', lb: 0.2 },
  roastLeg: { name: 'Slices of roast leg', kind: 'meat', feeds: 55, lb: 1.5, keeps: 72 }, roastRibs: { name: 'Grilled ribs', kind: 'meat', feeds: 60, lb: 2, keeps: 72 }, roastRabbit: { name: 'Roast rabbit', kind: 'meat', feeds: 65, lb: 1.5, keeps: 72 },
  /** For roughing it (Chris, Jan 1, 2027): how long each keeps and what it gives is in `camp/numbers.ts`. */
  fat: { name: 'Fat', kind: 'makings', ...FOODS.fat }, tallow: { name: 'Tallow', kind: 'makings', ...FOODS.tallow }, salt: { name: 'Salt', kind: 'makings', ...FOODS.salt }, saltBlock: { name: 'Salt block', kind: 'gear', ...FOODS.saltBlock }, pepper: { name: 'Old pepper', kind: 'makings', ...FOODS.pepper }, dryVeg: { name: 'Dried vegetables', kind: 'crop', ...FOODS.dryVeg }, dryBerries: { name: 'Dried berries', kind: 'crop', ...FOODS.dryBerries }, dryCorn: { name: 'Dried corn', kind: 'makings', ...FOODS.dryCorn }, cornmeal: { name: 'Cornmeal', kind: 'makings', ...FOODS.cornmeal }, firTips: { name: 'Fir tips', kind: 'crop', ...FOODS.firTips },
  campSalt: { name: 'Camp salt', kind: 'makings', ...FOODS.campSalt }, stewMix: { name: 'Bag of stew mix', kind: 'makings', ...FOODS.stewMix }, sausage: { name: 'Raw sausage', kind: 'meat', ...FOODS.sausage }, friedSausage: { name: 'Fried sausage', kind: 'meat', ...FOODS.friedSausage },
  pemmican: { name: 'Pemmican', kind: 'meat', spare: true, ...FOODS.pemmican }, salted: { name: 'Salted meat', kind: 'meat', ...FOODS.salted }, saltJerky: { name: 'Salted jerky', kind: 'meat', ...FOODS.saltJerky }, drySausage: { name: 'Dry sausage', kind: 'meat', spare: true, ...FOODS.drySausage }, hardtack: { name: 'Hardtack', kind: 'meat', ...FOODS.hardtack }, parched: { name: 'Parched corn', kind: 'meat', ...FOODS.parched }, trailMix: { name: 'Trail mix', kind: 'meat', spare: true, ...FOODS.trailMix },
  boneBroth: { name: 'Bone broth', kind: 'meat', ...FOODS.boneBroth }, rabbitStew: { name: 'Rabbit stew', kind: 'meat', ...FOODS.rabbitStew }, jerkySoup: { name: 'Jerky soup', kind: 'meat', ...FOODS.jerkySoup }, campBeans: { name: 'Camp beans', kind: 'meat', ...FOODS.campBeans }, mush: { name: 'Corn mush', kind: 'meat', ...FOODS.mush }, cornCakes: { name: 'Corn cakes', kind: 'meat', ...FOODS.cornCakes }, friedTrout: { name: 'Fried trout', kind: 'meat', ...FOODS.friedTrout }, panBread: { name: 'Pan bread', kind: 'meat', ...FOODS.panBread }, sausagePotatoes: { name: 'Sausage and potatoes', kind: 'meat', ...FOODS.sausagePotatoes }, firTea: { name: 'Fir tip tea', kind: 'meat', ...FOODS.firTea },
  /** What you put down and picked up again whole. Always the last ones. */ ...WHOLE,
} as const satisfies Record<string, Item>;
export type ItemId = keyof typeof ITEMS;
export const ITEM_IDS = Object.keys(ITEMS) as ItemId[];
export const item = (id: ItemId): Item => ITEMS[id];
export const seedOf = (c: CropId) => `${c}Seed` as const;
/** Something to eat or drink, rather than something to put on a wound. */
export const eaten = (id: ItemId) => !!(item(id).feeds || item(id).wets);
/** What is left in your hand when it is finished. */
export const leaves = (id: ItemId): ItemId | null => (id === 'beans' || id === 'soda' || id === 'beer' || id === 'energyDrink' ? 'can' : id === 'water' ? 'bottle' : null);
export type Stack = { id: ItemId; n: number; /** The game hour this goes bad (`spoil.ts`). */ by?: number; /** What something you picked up whole was like. */ kept?: Kept; /** How it was made (`camp/mix.ts`). */ mix?: string; /** Which bag of yours it is in (`bags.ts`). */ in?: 'pockets' | 'back' | 'satchel' | 'duffel' };

/** How likely each kind is against the others, once there is anything at all. */
const USUAL: Record<Kind, number> = { build: 1.1, makings: 0, gear: 0, crop: 0, meat: 0, seeds: 6, ammo: 24, food: 23, water: 15, medic: 11, clothes: 21, melee: 4, handgun: 2, gun: 0, tool: 1.5, part: 0, mod: 0 };
/** Who they were. `luck`: how often they have anything on them; `more`: what they are likelier to have. */
export const LIVES = {
  neighbor: { share: 40, luck: 0.26, more: { food: 1.4, clothes: 1.3, seeds: 1.6 } }, hiker: { share: 20, luck: 0.36, more: { water: 2.5, food: 1.5, medic: 1.5, ammo: 0.4 } }, hunter: { share: 14, luck: 0.38, more: { ammo: 3, melee: 2, handgun: 1.5, medic: 0.5 } },
  worker: { share: 18, luck: 0.3, more: { melee: 3, clothes: 1.6, water: 1.3, ammo: 0.5 } }, nurse: { share: 8, luck: 0.42, more: { medic: 6, ammo: 0.3, melee: 0.3, handgun: 0.3 } },
  partygoer: { share: 10, luck: 0.26, more: { water: 2.5, food: 1.5, ammo: 0.4, melee: 0.3 } },
} as const satisfies Record<string, { share: number; luck: number; more: Partial<Record<Kind, number>> }>;
export type Life = keyof typeof LIVES;
/** The one useful thing each of them had in a pocket, and how likely each is against the others. Chris (Dec 30, 2026): all of them have cloth, and something useful that depends on who they are. */
export const ON_THEM: Record<Life, Partial<Record<ItemId, number>>> = {
  neighbor: { candy: 3, crackers: 2, soda: 1.5, water: 1, pills: 1, nails: 1, tomatoSeed: 0.5, carrotSeed: 0.5 }, hiker: { water: 3, jerky: 3, candy: 2, bandage: 1.5, crackers: 1 }, hunter: { jerky: 4, beer: 1.5, water: 1, bandage: 1, riflerounds: 1 },
  worker: { nails: 3, crackers: 2, soda: 1.5, parts: 1.5, water: 1, scrap: 1, screwdriver: 0.5 }, nurse: { bandage: 4, pills: 3, candy: 1.5, water: 1 }, partygoer: { candy: 4, beer: 2.5, soda: 2, crackers: 2 },
};
/** Places in a building to look through, once each. `only`: nothing else turns up there. */
export const SPOTS = {
  fridge: { name: 'the fridge', luck: 0.5, only: { food: 1, water: 1.4 } }, cupboard: { name: 'the cupboards', luck: 0.45, only: { food: 5, water: 1, melee: 0.8, seeds: 0.9 } },
  dresser: { name: 'the drawers', luck: 0.5, only: { clothes: 6, ammo: 1, handgun: 0.25 } }, medicine: { name: 'the medicine', luck: 0.5, only: { medic: 1 } },
  shelf: { name: 'the shelves', luck: 0.4, only: { food: 3, water: 2, ammo: 1.2, medic: 0.6, clothes: 1, seeds: 1.4 } }, desk: { name: 'the shelf and drawers', luck: 0.3, only: { ammo: 2, food: 1, medic: 0.6, handgun: 0.2 } },
  tools: { name: 'the tools', luck: 0.5, only: { melee: 2.5, clothes: 1, ammo: 1, seeds: 1.8, tool: 2, part: 1, build: 6 } }, till: { name: 'behind the counter', luck: 0.5, only: { ammo: 3, food: 1.5, melee: 0.8, handgun: 0.3 } },
  trunk: { name: 'the trunk', luck: 0.34, only: { part: 0.6, tool: 1.2, melee: 2, clothes: 1.5, water: 1.4, food: 1, medic: 0.8, ammo: 0.8, build: 1.8 } }, bed: { name: 'the truck bed', luck: 0.34, only: { part: 2, tool: 1.5, melee: 3, clothes: 1, water: 1, ammo: 0.8, build: 3 } },
  chest: { name: 'the chest', luck: 0.75, only: { seeds: 1.2, food: 3, water: 2, medic: 1.6, ammo: 1.6, clothes: 1, melee: 1.2, handgun: 0.15 } },
  glovebox: { name: 'the glovebox', luck: 0.3, only: { tool: 1, ammo: 2, food: 1.6, medic: 1.2, clothes: 0.4, handgun: 0.3 } },
  // the fire engine and the ambulance: one of each, and what is in them is always the same (`KEPT`)
  locker: { name: 'the bent locker', luck: 1, only: { build: 1, clothes: 1, melee: 1 } }, ambulance: { name: 'the ambulance', luck: 1, only: { medic: 1, build: 1 } },
} as const satisfies Record<string, { name: string; luck: number; only: Partial<Record<Kind, number>> }>;
export type Spot = keyof typeof SPOTS;
/** What goes on a weapon turns up on top of the rest, and rarely: who had a bench, who kept a gun in the car, who died with one. `of`: how likely each is there, against the others. */
export const MODS_IN: Partial<Record<Spot | Life, { luck: number; of: Partial<Record<ItemId, number>> }>> = {
  tools: { luck: 0.3, of: { whetstone: 3, steelWool: 2.5, greenPaint: 2.5, whitePaint: 2, gunBlue: 1.5, buttPad: 1.5, rubberSleeve: 1.2, slottedBarrels: 1, brake: 1, gunLight: 0.8 } },
  till: { luck: 0.25, of: { longMag: 2, gunLight: 1.5, brake: 1, dotSight: 0.6, gunBlue: 1 } }, chest: { luck: 0.15, of: { shellCard: 2, whetstone: 2, dotSight: 0.8, greenPaint: 1 } },
  trunk: { luck: 0.035, of: { shellCard: 1.6, buttPad: 1.4, gunLight: 1, dotSight: 0.5, greenPaint: 1, whitePaint: 0.8 } }, bed: { luck: 0.05, of: { whetstone: 1.5, steelWool: 1.2, greenPaint: 1.2, buttPad: 1, shellCard: 1, slottedBarrels: 0.7 } }, glovebox: { luck: 0.022, of: { gunLight: 2, longMag: 1.5, whetstone: 0.8, dotSight: 0.4 } },
  dresser: { luck: 0.035, of: { longMag: 2, rubberSleeve: 1.5, gunLight: 1.4, gunBlue: 1, brake: 0.8, dotSight: 0.5 } }, desk: { luck: 0.035, of: { gunBlue: 1.5, longMag: 1.4, brake: 1, gunLight: 1, dotSight: 0.6 } }, shelf: { luck: 0.08, of: { steelWool: 2.5, whitePaint: 2, greenPaint: 2, gunLight: 0.8, rubberSleeve: 0.6 } }, cupboard: { luck: 0.03, of: { steelWool: 2, whetstone: 2 } },
  hunter: { luck: 0.045, of: { shellCard: 3, buttPad: 1.5, whetstone: 2, dotSight: 0.6, gunBlue: 1 } }, worker: { luck: 0.015, of: { steelWool: 1.5, gunLight: 1.5, greenPaint: 1, whetstone: 1 } }, hiker: { luck: 0.008, of: { whetstone: 2, gunLight: 1.5 } }, neighbor: { luck: 0.006, of: { longMag: 1.5, gunLight: 1.5, rubberSleeve: 1 } },
};
/** What people left where they used it: pans and pots in kitchens, fishing gear in garages (Chris, Jan 1, 2027). On top of the rest too. */
export const GEAR_IN: Partial<Record<Spot | Life, { luck: number; of: Partial<Record<ItemId, number>> }>> = { cupboard: { luck: 0.34, of: { skillet: 3, cookpot: 2.4 } }, tools: { luck: 0.2, of: { fishline: 3, rod: 1.6 } } };
/** Salt and pepper in a kitchen, on top of the rest as well. */
export const SPICE_IN: typeof GEAR_IN = { cupboard: { luck: 0.3, of: { salt: 3, pepper: 2 } } };
/** What is still lying about where there is nothing of worth: small, and always good for something. The same on every level, so a hard game has less in it without being drawer after drawer of nothing (Chris, Dec 30, 2026). */
const LEFTOVERS: Record<Spot, Partial<Record<ItemId, number>>> = {
  fridge: { bottle: 2, can: 1 }, cupboard: { can: 2, bottle: 1, cloth: 1 }, dresser: { cloth: 1 }, medicine: { cloth: 2, bottle: 1 }, shelf: { bottle: 1, can: 1, nails: 1 }, desk: { nails: 2, cloth: 1 }, tools: { nails: 3, scrap: 1, cloth: 1 },
  till: { nails: 1, can: 1, bottle: 1 }, trunk: { cloth: 2, bottle: 1, can: 1, nails: 1 }, bed: { nails: 2, scrap: 1, can: 1 }, chest: { cloth: 1, nails: 1 }, glovebox: { cloth: 2, bottle: 1, nails: 1 }, locker: { scrap: 1 }, ambulance: { cloth: 1 },
};
/** Everybody who came by in eighteen years went through both. The locker on the engine nobody got open: the wrench for the pump, gloves and brass fittings. In the ambulance there is the blanket, an empty bottle, and one first aid kit that slid under the bench. */
export const KEPT: Partial<Record<Spot, readonly Stack[]>> = { locker: [{ id: 'wrench', n: 1 }, { id: 'gloves', n: 1 }, { id: 'parts', n: 2 }, { id: 'scrap', n: 2 }], ambulance: [{ id: 'kit', n: 1 }, { id: 'cloth', n: 2 }, { id: 'bottle', n: 1 }] };
/** Between a shop's own goods: what people left there. */
const IN_SHOPS: Partial<Record<ItemId, number>> = { bottle: 1, can: 1, cloth: 1 };
/** How often, where there would be nothing. */
export const LITTER = 0.45;
const SMALL: ReadonlySet<ItemId> = new Set<ItemId>(['bottle', 'can', 'cloth', 'nails', 'scrap']);
/** More than leftovers: a place that had only those still counts towards `DRY`. */
export const ofWorth = (all: Stack[]) => all.some((s) => !SMALL.has(s.id));
/** So many places in a row with nothing of worth, and the next one has something. */
export const DRY = 2;
/** How often a hunter left a gun behind in the back of a truck or a trunk, with a few shells beside it. The first one is always in the sporting goods store (`main.ts`). */
export const GUNS_IN: Partial<Record<Spot, number>> = { bed: 0.03, trunk: 0.02 };
/** The chance of a second thing, for one that has a first. */
const SECOND = 0.12, /** and in a shop. */ MORE = 0.3;
/** How likely one is against the others of its kind, if not the same. */
const RARE: Partial<Record<ItemId, number>> = { riflerounds: 0.3, kit: 0.2, scrap: 0.6, cloth: 0.5, parts: 0.4, /** Only on the wall of the fire station. */ fireaxe: 0, /** Only ever made. */ stoneaxe: 0, pickaxe: 0, yarrowWrap: 0, /** Only from the plants themselves. */ nettleSeed: 0, yarrowSeed: 0 };

const draw = <T>(from: [T, number][], rnd: () => number): T => { let r = rnd() * from.reduce((s, [, w]) => s + w, 0); for (const [v, w] of from) if ((r -= w) < 0) return v; return from[from.length - 1][0]; };
/** Decides what each one carries, and remembers the last few finds so the same thing does not keep turning up. */
export class Pockets {
  private recent: ItemId[] = [];
  /** How often there is anything, against usual. */ plenty = 1;
  constructor(private rnd: () => number = Math.random) {}
  /** `like`: who somebody who looks like that could have been. */
  life(like?: Partial<Record<Life, number>>): Life { return draw(like ? (Object.entries(like) as [Life, number][]) : (Object.keys(LIVES) as Life[]).map((l) => [l, LIVES[l].share]), this.rnd); }
  /** `short`: 0 to 1, how badly you need rounds. The dead have them more often then, so a bad run is not the end. */
  of(life: Life, short = 0): Stack[] {
    const { luck, more } = LIVES[life] as { luck: number; more: Partial<Record<Kind, number>> };
    const all: Stack[] = []; for (const s of [...this.pocket(life), { id: 'cloth' as const, n: 1 }, ...this.find(luck, (k) => USUAL[k] * (more[k] ?? 1), short), ...this.rare(life)]) { const had = all.find((q) => q.id === s.id); if (had) had.n += s.n; else all.push(s); }
    return all;
  }
  /** What is left in a cupboard, a fridge and so on. `empty`: 0 to 1, how badly you need to eat. Kitchens and shelves are kinder then, so a bad run is not the end. */
  in(spot: Spot, short = 0, empty = 0, /** What the place sold (`shops.ts`). */ goods?: Goods): Stack[] { const kept = KEPT[spot]; if (kept) return kept.map((s) => ({ ...s })); if (goods && this.rnd() < goods.own) { const had = [...(this.rnd() < Math.min(0.95, goods.luck * this.plenty) ? this.sold(goods, short, empty) : []), ...(goods.parts && this.rnd() * goods.parts >= 1 ? [] : this.rare(spot))]; return had.length ? had : this.leftovers(IN_SHOPS); } const { luck, only } = SPOTS[spot] as { luck: number; only: Partial<Record<Kind, number>> }; const got = [...this.find(luck * (only.food ? 1 + 0.6 * empty : 1), Pockets.feeding(only, empty), short), ...this.rare(spot), ...this.left(spot)]; return got.length ? got : this.leftovers(LEFTOVERS[spot]); }
  private leftovers(of: Partial<Record<ItemId, number>>): Stack[] { if (this.rnd() >= LITTER) return []; const id = draw(Object.entries(of) as [ItemId, number][], this.rnd); return [{ id, n: id === 'nails' ? 2 + Math.floor(this.rnd() * 3) : 1 }]; }
  private static feeding(only: Partial<Record<Kind, number>>, empty: number) { return (k: Kind) => (only[k] ?? 0) * (k === 'food' ? 1 + 2 * empty : 1); }
  private left(at: Spot): Stack[] { const often = GUNS_IN[at]; return often && this.rnd() < often * this.plenty ? [{ id: 'pump', n: 1 }, { id: 'shells', n: 2 + Math.floor(this.rnd() * 3) }] : []; }
  /** The same for a place that is sure to have something. */
  sure(spot: Spot, short = 0, empty = 0, goods?: Goods): Stack[] { if (goods) return this.sold(goods, short, empty); const { only } = SPOTS[spot] as { only: Partial<Record<Kind, number>> }; for (let i = 0; i < 60; i++) { const got = this.find(1 / this.plenty, Pockets.feeding(only, empty), short); if (got.length) return got; } return []; }
  /** One or two of the things the place sold, a handful of each. */
  private sold(goods: Goods, short: number, empty: number): Stack[] {
    const from = (Object.entries(goods.of) as [ItemId, number][]).map(([i, w]): [ItemId, number] => [i, w * (ITEMS[i].kind === 'ammo' ? 1 + 2 * short : eaten(i) ? 1 + 2 * empty : 1) * (this.recent.includes(i) ? 0.35 : 1)]), out: Stack[] = [];
    do { const id = draw(from, this.rnd); if (out.some((s) => s.id === id)) break; const [a, b] = pileOf(id, goods.few, goods.parts); out.push({ id, n: a + Math.floor(this.rnd() * (b - a + 1)) }); this.recent.push(id); if (this.recent.length > 8) this.recent.shift(); } while (out.length < 2 && goods.few !== 'one' && !goods.parts && this.rnd() < MORE);
    return out;
  }
  /** What nearly everybody has on them. Where there is less to find, some of them had nothing. */
  private pocket(life: Life): Stack[] {
    if (this.rnd() >= this.plenty) return [];
    const id = draw((Object.entries(ON_THEM[life]) as [ItemId, number][]).map(([i, w]) => [i, w * (i === this.last ? 0.25 : 1)]), this.rnd), [a, b] = item(id).few ?? [1, 1]; this.last = id;
    return [{ id, n: a + Math.floor(this.rnd() * (b - a + 1)) }];
  }
  /** What the one before had in a pocket. */ private last: ItemId | null = null;
  /** Drawn apart from the rest, so nothing else gets rarer for it. */
  private rare(at: Spot | Life): Stack[] { return [MODS_IN[at], GEAR_IN[at], SPICE_IN[at]].flatMap((r) => (!r || this.rnd() >= Math.min(0.9, r.luck * this.plenty) ? [] : [{ id: draw(Object.entries(r.of) as [ItemId, number][], this.rnd), n: 1 }])); }
  private find(luck: number, share: (k: Kind) => number, short: number): Stack[] {
    const out: Stack[] = [];
    if (this.rnd() >= Math.min(0.95, luck * this.plenty)) return out;
    do {
      const kind = draw((Object.keys(USUAL) as Kind[]).map((k) => [k, share(k) * (k === 'ammo' ? 1 + 2.5 * short : 1)]), this.rnd), id = draw(ITEM_IDS.filter((i) => ITEMS[i].kind === kind).map((i) => [i, (RARE[i] ?? 1) * (this.recent.includes(i) ? 0.15 : 1)]), this.rnd);
      if (out.some((s) => s.id === id)) break;
      const [a, b] = item(id).few ?? [1, 1];
      out.push({ id, n: a + Math.floor(this.rnd() * (b - a + 1)) });
      this.recent.push(id); if (this.recent.length > 8) this.recent.shift();
    } while (out.length < 2 && this.rnd() < SECOND);
    return out;
  }
}

/** How many of one thing fit in one place, and how many places there are. */
const STACK: Record<Kind, number> = { build: 12, makings: 12, gear: 1, crop: 8, meat: 6, seeds: 4, ammo: 60, food: 4, water: 3, medic: 3, clothes: 1, melee: 1, handgun: 1, gun: 1, tool: 1, part: 1, mod: 4 };
/** What one of each weighs (lb). */
const POUNDS: Record<Kind, number> = { build: 4, makings: 2, gear: 6, crop: 0.5, meat: 6, seeds: 0.1, ammo: 0.05, food: 0.8, water: 1, medic: 0.6, clothes: 1.8, melee: 2.5, handgun: 2.5, gun: 7, tool: 0.4, part: 60, mod: 0.3 };
export const pounds = (s: Stack[]) => s.reduce((t, k) => t + k.n * (item(k.id).lb ?? POUNDS[ITEMS[k.id].kind]), 0);
const OWN: Partial<Record<ItemId, number>> = { hare: 4, leg: 2, ribs: 4, rabbit: 4, antlers: 2, nails: 60, plank: 20, scrap: 20, cloth: 20, parts: 20, stones: 20, log: 6, river: 3, salt: 40 };
export const PLACES = 16, most = (id: ItemId) => OWN[id] ?? STACK[ITEMS[id].kind];
/** It goes in the side pockets and takes up no place. */
export const pocketed = (id: ItemId) => ITEMS[id].kind === 'mod';
/** Small game hangs off the side of the pack by its feet, two on the left and two on the right. It takes up no place either, but there is no more room for it than that. */
export const hung = (id: ItemId) => id === 'hare';
/** Places taken up by these. */
export const placesIn = (stacks: Stack[]) => stacks.reduce((n, s) => n + (pocketed(s.id) || hung(s.id) ? 0 : 1), 0);
export class Pack {
  readonly stacks: Stack[] = [];
  constructor(public places: number = PLACES) {}
  /** No place is left. */
  get full(): boolean { return placesIn(this.stacks) >= this.places; }
  /** Puts in what fits. How many did not. */
  add({ id, n, by, kept, mix }: Stack): number {
    const full = most(id);
    for (const s of this.stacks) if (s.id === id && s.mix === mix) { const k = Math.min(n, full - s.n); if (k > 0 && by !== undefined) s.by = s.by === undefined ? by : (s.by * s.n + by * k) / (s.n + k); s.n += k; n -= k; }
    while (n > 0 && (pocketed(id) || (hung(id) ? !this.count(id) : !this.full))) { const k = Math.min(n, full); this.stacks.push({ id, n: k, ...(by !== undefined ? { by } : {}), ...(kept ? { kept } : {}), ...(mix ? { mix } : {}) }); n -= k; }
    return n;
  }
  /** All that a save says you had, even when that is more than fits now. */
  load(all: readonly Stack[]) { for (const s of all) { const n = this.add(s); if (n) this.stacks.push({ ...s, n }); } }
  /** How many more of this would fit. */
  room(id: ItemId): number { const full = most(id); return (pocketed(id) ? 99 : hung(id) ? Number(!this.count(id)) : this.places - placesIn(this.stacks)) * full + this.stacks.reduce((n, s) => n + (s.id === id ? full - s.n : 0), 0); }
  /** What there is to plant. */
  seeds(): CropId[] { return CROP_IDS.filter((c) => this.count(seedOf(c)) > 0); }
  /** `mix`: one made like that if there is one, and '' for a plain one. */ take(id: ItemId, mix?: string): boolean { const own = mix === undefined ? -1 : this.stacks.findIndex((s) => s.id === id && (s.mix ?? '') === mix), i = own < 0 ? this.stacks.findIndex((s) => s.id === id) : own; if (i < 0) return false; if (--this.stacks[i].n <= 0) this.stacks.splice(i, 1); return true; }
  /** Takes this many, or none if there are not so many. */
  spend(id: ItemId, n: number): boolean { if (this.count(id) < n) return false; while (n-- > 0) this.take(id); return true; }
  count(id: ItemId): number { return this.stacks.reduce((n, s) => n + (s.id === id ? s.n : 0), 0); }
  /** What there is to hit with that you can hold. */
  blades(): MeleeId[] { return MELEE_IDS.filter((id) => this.count(id) > 0); }
  /** The guns you have. */
  guns(): GunId[] { return GUN_IDS.filter((id) => YOURS.includes(id) || this.count(id as ItemId) > 0); }
  /** Rounds beyond what is loaded: what the guns reload from. Taking some out empties the smallest stack first. */
  spare(): Record<GunId, number> {
    const count = (id: ItemId) => this.count(id), set = (id: ItemId, to: number) => {
      let out = this.count(id) - to;
      if (out < 0) this.add({ id, n: -out });
      for (const s of this.stacks.filter((s) => s.id === id).sort((a, b) => a.n - b.n)) { const k = Math.min(s.n, Math.max(0, out)); s.n -= k; out -= k; if (!s.n) this.stacks.splice(this.stacks.indexOf(s), 1); }
    };
    return { get pistol() { return count('rounds'); }, set pistol(n) { set('rounds', n); }, get shotgun() { return count('shells'); }, set shotgun(n) { set('shells', n); }, get pump() { return count('shells'); }, set pump(n) { set('shells', n); }, get rifle() { return count('riflerounds'); }, set rifle(n) { set('riflerounds', n); } };
  }
  /** 0 with plenty of rounds, 1 with none. */
  short(loaded = 0): number { return Math.min(1, Math.max(0, 1 - (loaded + this.count('rounds') + this.count('shells') * 4) / 40)); }
  /** The best thing to use on this much missing health: the smallest that is enough, or else the biggest. */
  remedy(missing: number): ItemId | null { return this.best('heals', missing); }
  private best(what: 'heals' | 'feeds' | 'wets', missing: number): ItemId | null {
    const all = this.stacks.map((s) => s.id).filter((i) => item(i)[what]).sort((a, b) => item(a)[what]! - item(b)[what]!);
    const now = all.some((i) => !item(i).spare) ? all.filter((i) => !item(i).spare) : all; return now.find((i) => item(i)[what]! >= missing) ?? now.at(-1) ?? null;
  }
  /** What you need most, out of what you have: a bad wound first, then thirst or hunger, then a scratch. */
  useful(at: { health: number; food: number; water: number }): ItemId | null {
    const wound = 100 - at.health, wants = ([['feeds', 100 - at.food], ['wets', 100 - at.water]] as const).filter(([, m]) => m >= 8).sort((a, b) => b[1] - a[1]);
    if (wound >= 30) { const it = this.best('heals', wound); if (it) return it; }
    for (const [what, m] of wants) { const it = this.best(what, m); if (it) return it; }
    return wound >= 1 ? this.best('heals', wound) : null;
  }
}
/** Hands over what is in one place, all of it or just one, as far as it fits. How many went. */
export function hand(from: Pack, to: Pack, at: number, all = true): number {
  const s = from.stacks[at]; if (!s) return 0;
  const n = all ? s.n : 1, went = n - to.add({ id: s.id, n, by: s.by, kept: s.kept, mix: s.mix }); s.n -= went; if (!s.n) from.stacks.splice(at, 1);
  return went;
}
/** What it is called: a broth after what went in. */
export const called = (s: Pick<Stack, 'id' | 'mix'>): string => nameOf(s.id, s.mix) ?? ITEMS[s.id].name;
export const told = (s: Stack) => (s.n > 1 ? `${called(s)} x${s.n}` : called(s));
