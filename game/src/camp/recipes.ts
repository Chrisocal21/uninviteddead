/** The recipe book: what goes in, where it is cooked, how long, and what comes off the fire. Pure rules, no page. The page is `menu/cooking.ts`, the pots and pans are in `cookingView.ts`. */
import { ITEMS, leaves, type ItemId, type Pack, type Stack } from '../loot/loot';
import { blend, extrasOf, mixOf, readMix, type Extra } from './mix';
import { COLD, EXTRA, MIXES, PIECES } from './numbers';
import { OURS } from '../world/names';

/** Any one of these will do for one part of a dish. The least worth having comes first. */
export const PARTS = {
  grounds: ['grounds'], river: ['river'], meat: ['raw'], fish: ['fish'], flesh: ['fish', 'cubes', 'raw', 'rabbit', 'dried', 'saltJerky', 'driedFish', 'grilled', 'cooked'], root: ['carrot', 'potato', 'onion'], green: ['nettle', 'cattail', 'oyster', 'onion', 'lettuce', 'carrot', 'tomato', 'potato', 'corn'], fruit: ['berries', 'huckle', 'strawberry'], huckle: ['huckle'], nettle: ['nettle'], oyster: ['oyster'], cattail: ['cattail'], board: ['plank'], patty: ['pink', 'patty'], skewer: ['redSkewers', 'skewer'], dough: ['dough'], cubes: ['cubes'], mince: ['ground', 'cubes', 'raw'], chopped: ['chopped'], rub: ['rub'], beans: ['beans'], corn: ['corn'], potato: ['potato'], onion: ['onion'], tomato: ['tomato'], crackers: ['crackers'], water: ['river', 'water'], roast: ['cooked', 'roastLeg', 'roastRibs', 'roastRabbit'], leg: ['leg'], ribs: ['ribs'], rabbit: ['rabbit'], fat: ['fat'], campSalt: ['campSalt'], tallow: ['tallow'], sausage: ['sausage'], stewMix: ['stewMix'], meal: ['flour', 'cornmeal'], salt: ['salt'], dryCorn: ['dryCorn'], broth: ['vegBroth', 'broth', 'boneBroth'], bones: ['bones'], carrot: ['carrot'], jerky: ['dried', 'saltJerky'], dryVeg: ['dryVeg'], smoky: ['sausage', 'friedSausage', 'dried', 'saltJerky'], cornmeal: ['cornmeal'], tips: ['firTips'], hardtack: ['hardtack'], sweet: ['berries', 'huckle', 'strawberry', 'dryBerries'],
} as const satisfies Record<string, readonly ItemId[]>;
export type Part = keyof typeof PARTS;
/** What the page calls each part, and where you get it. */
export const PART_NAMES: Record<Part, { name: string; from: string }> = {
  grounds: { name: 'Coffee', from: 'In kitchens, the diner and the grocery store' }, river: { name: 'River water', from: 'Fill a bottle at the river or a tank' }, meat: { name: 'Raw steak', from: 'Hunt deer or boar, or cut up a leg, ribs or a rabbit' }, fish: { name: 'Trout', from: 'Make a rod and fish in deep water' }, flesh: { name: 'Meat or fish', from: 'Hunt, or fish in deep water' },
  root: { name: 'Carrot, potato or onion', from: 'Grow them, or look in old gardens' }, green: { name: 'Any vegetable or wild green', from: 'Grow them, or look in the woods' }, fruit: { name: 'Berries', from: 'Pick them in the woods, or grow strawberries' },
  huckle: { name: 'Red huckleberries', from: 'They grow out of old stumps and logs' }, nettle: { name: 'Stinging nettles', from: 'Under alders, where it is damp, or grow them' }, oyster: { name: 'Oyster mushrooms', from: 'On dead trees that still stand' }, cattail: { name: 'Cattail roots', from: 'In still, shallow water' }, board: { name: 'A plank', from: 'Take wooden things apart, or cut up logs' }, patty: { name: 'Raw patties', from: 'Make them at a prep table: meat, nettles and onions' }, skewer: { name: 'Raw skewers', from: 'Make them at a prep table: cut meat, onion and a branch' }, dough: { name: 'Flatbread dough', from: 'Make it at a prep table: cattail roots and water' },
  cubes: { name: 'Cut meat', from: 'Cut raw steaks up at a prep table' }, mince: { name: 'Meat, ground, cut or whole', from: 'Hunt deer, boar or rabbits' }, chopped: { name: 'Chopped onion', from: 'Cut an onion up at a prep table' }, rub: { name: 'Nettle and onion rub', from: 'Crush nettles and onions at a prep table' },
  beans: { name: 'Can of beans', from: 'Search kitchens and shops' }, corn: { name: 'Corn', from: 'Grow it, or look in old gardens' }, potato: { name: 'Potatoes', from: 'Grow them, or look in old gardens' }, onion: { name: 'Onion', from: 'Grow them, or look in old gardens' },
  tomato: { name: 'Tomato', from: 'Grow them, or look in old gardens' }, crackers: { name: 'Crackers', from: 'Search kitchens and shops' }, water: { name: 'Water, any kind', from: 'Fill a bottle at the river' }, roast: { name: 'Cooked meat', from: 'Cook a steak, a leg, ribs or a rabbit over a fire' },
  leg: { name: 'Deer leg', from: 'Cut up a deer' }, ribs: { name: 'Rack of ribs', from: 'Cut up a deer' }, rabbit: { name: 'Skinned rabbit', from: 'Cut up a rabbit, or catch one in a snare' }, fat: { name: 'Fat', from: 'Cut up a deer, a boar or a bear' }, campSalt: { name: 'Camp salt', from: 'Crush salt, dried herbs or old pepper, and an onion' }, tallow: { name: 'Tallow', from: 'Melt fat in a pan' }, sausage: { name: 'Raw sausage', from: 'Mix ground meat, fat and camp salt' }, stewMix: { name: 'Bag of stew mix', from: 'Mix dried vegetables and camp salt' }, meal: { name: 'Flour or cornmeal', from: 'Crush cattail roots or dried corn at a prep table' }, salt: { name: 'Salt', from: 'In kitchens, the diner, the grocery and the feed store' }, dryCorn: { name: 'Dried corn', from: 'Hang corn on the drying rack' },
  broth: { name: 'Broth, any kind', from: 'Boil bones, cooked meat or vegetables in a pot' }, bones: { name: 'Bones', from: 'Cut up an animal' }, carrot: { name: 'Carrot', from: 'Grow them, or look in old gardens' }, jerky: { name: 'Dried meat', from: 'Hang meat on the drying rack' }, dryVeg: { name: 'Dried vegetables', from: 'Hang vegetables on the drying rack' }, smoky: { name: 'Sausage or dried meat', from: 'Make sausage at a prep table, or hang meat on the drying rack' }, cornmeal: { name: 'Cornmeal', from: 'Crush dried corn at a prep table' }, tips: { name: 'Fir tips', from: 'Pick them off young firs' }, hardtack: { name: 'Hardtack', from: 'Bake it on the grate: flour or cornmeal, salt and water' }, sweet: { name: 'Berries, fresh or dried', from: 'Pick them in the woods' },
};
/** In a pan over the flames, in a pot that hangs over them, or straight on the grate. */
export type Where = 'fire' | 'pot' | 'grate';
/** Few, and easy to feel. `full`: you do not get hungry. `rested`: you tire slower. `warm`: you heal faster. `strong`: your blows land harder. Hours of the game's clock. */
export type Good = 'full' | 'rested' | 'warm' | 'strong' | 'awake';
export const GOOD_IDS: readonly Good[] = ['full', 'warm', 'strong', 'rested', 'awake'];
export type Buff = { what: Good; hours: number };
export const GOODS: Record<Good, { name: string; does: string }> = {
  full: { name: 'Full', does: 'you do not get hungry' }, rested: { name: 'Rested', does: 'you run longer and heal faster' }, warm: { name: 'Warm', does: 'you heal twice as fast' }, strong: { name: 'Strong', does: 'your blows land harder' }, awake: { name: 'Awake', does: 'you tire slower' },
};
export type Recipe = { name: string; about: string; needs: Partial<Record<Part, number>>; where: Where; /** Until it is done (s). */ secs: number; makes: ItemId; buff: Buff | null; /** What it does besides, from what it is seasoned with. */ also?: Buff; /** What it is when you take it off too early. Without it, it stays on until it is done. */ early?: ItemId; /** How many come off the fire for each that went on. */ gives?: number; /** One big piece: never two in one place, or in one pan. */ big?: true; /** It lies across two places. */ wide?: true; /** Too big for a pan: it takes a grate. */ grated?: true; /** What else may go in, if you have it and want it. */ may?: readonly Extra[]; /** You see in the bowl what went in. */ shows?: true; /** So many bowls come of what goes in once. */ bowls?: number; /** You know it from the start. The others you find on cards in kitchens. */ known: boolean };
export const RECIPES = {
  steak: { name: 'Fire-grilled meat', about: 'Nothing but meat and a hot pan.', needs: { meat: 1 }, where: 'fire', secs: 12, makes: 'cooked', buff: null, may: ['salt'], known: true },
  trout: { name: 'Grilled fish', about: 'Fresh from the river, crisp skin.', needs: { fish: 1 }, where: 'fire', secs: 9, makes: 'grilled', buff: null, may: ['salt'], known: true },
  potatoes: { name: 'Pan potatoes', about: 'Cut in halves, brown on both sides.', needs: { potato: 2 }, where: 'fire', secs: 14, makes: 'potatoes', buff: null, may: ['tallow'], known: true },
  corn: { name: 'Roasted corn', about: 'Turned over the fire until it is spotted black.', needs: { corn: 2 }, where: 'fire', secs: 8, makes: 'roastCorn', buff: null, known: true },
  stew: { name: 'Camp stew', about: 'Meat, and two of whatever grows. With any broth in the place of the water it keeps you full for 8 hours and not 6.', needs: { flesh: 1, green: 2, water: 1 }, where: 'pot', secs: 20, makes: 'stew', may: ['broth'], shows: true, buff: { what: 'full', hours: 6 }, known: true },
  coffee: { name: 'Hot coffee', about: 'Eighteen years in the can, and it still smells like morning.', needs: { grounds: 1, water: 1 }, where: 'pot', secs: 8, makes: 'coffee', buff: { what: 'awake', hours: 6 }, known: true },
  berryTea: { name: 'Hot berry tea', about: 'Sour, hot, and good for whatever hurts.', needs: { fruit: 2, water: 1 }, where: 'pot', secs: 8, makes: 'berryTea', buff: { what: 'warm', hours: 3 }, known: true },
  hash: { name: 'Meat and potato hash', about: 'A logger\'s breakfast.', needs: { meat: 1, potato: 1, onion: 1 }, where: 'fire', secs: 15, makes: 'hash', buff: { what: 'strong', hours: 6 }, may: ['tallow', 'salt'], known: false },
  chowder: { name: 'River chowder', about: 'Thick and sweet, with corn in it.', needs: { fish: 1, potato: 1, corn: 1, water: 1 }, where: 'pot', secs: 20, makes: 'chowder', buff: { what: 'rested', hours: 6 }, known: false },
  chili: { name: 'Bean chili', about: 'The one everybody in town had their own way of making.', needs: { mince: 1, beans: 1, tomato: 1 }, where: 'pot', secs: 18, makes: 'chili', buff: { what: 'strong', hours: 8 }, known: false },
  beanSoup: { name: 'Bean soup', about: 'A can of beans goes twice as far.', needs: { beans: 1, root: 1, water: 1 }, where: 'pot', secs: 14, makes: 'beanSoup', shows: true, buff: { what: 'full', hours: 4 }, known: false },
  fishCakes: { name: 'Fish cakes', about: 'Crushed crackers hold them together.', needs: { fish: 1, crackers: 1, onion: 1 }, where: 'fire', secs: 12, makes: 'fishCakes', buff: { what: 'rested', hours: 4 }, may: ['tallow', 'salt'], known: false },
  cobbler: { name: 'Berry cobbler', about: 'Dessert. You had nearly forgotten.', needs: { fruit: 3, crackers: 1 }, where: 'pot', secs: 16, makes: 'cobbler', buff: { what: 'warm', hours: 6 }, known: false },
  nettleSoup: { name: 'Nettle soup', about: 'The sting is gone as soon as they are hot. The first green thing of the year here, always was.', needs: { nettle: 2, potato: 1, water: 1 }, where: 'pot', secs: 14, makes: 'nettleSoup', buff: { what: 'warm', hours: 8 }, known: false },
  skillet: { name: 'Mushrooms and onions', about: 'Off a dead tree and into the pan.', needs: { oyster: 2, onion: 1 }, where: 'fire', secs: 11, makes: 'mushrooms', buff: { what: 'rested', hours: 6 }, may: ['tallow'], known: false },
  cattailCakes: { name: 'Cattail cakes', about: 'The roots are mostly flour, once you have washed the mud off.', needs: { cattail: 2, onion: 1 }, where: 'fire', secs: 12, makes: 'cattailCakes', buff: { what: 'full', hours: 5 }, known: false },
  venison: { name: 'Huckleberry venison', about: 'Sour red berries over a good piece of deer.', needs: { meat: 1, huckle: 2 }, where: 'fire', secs: 14, makes: 'venison', buff: { what: 'strong', hours: 10 }, may: ['salt'], known: false },
  plankFish: { name: 'Cedar plank trout', about: 'Set beside the flames on a board, the way it has been done on this river for longer than anybody can say.', needs: { fish: 1, board: 1 }, where: 'fire', secs: 15, makes: 'plankFish', buff: { what: 'rested', hours: 10 }, may: ['salt'], known: false },
  patties: { name: 'Venison patties', about: 'Ground, seasoned with nettle and onion, shaped by hand, and straight onto the hot iron.', needs: { patty: 1 }, where: 'grate', secs: 45, makes: 'patties', buff: { what: 'strong', hours: 6 }, also: { what: 'warm', hours: 4 }, early: 'pink', known: true },
  skewers: { name: 'Meat skewers', about: 'Meat and onion on a stick, over the open fire.', needs: { skewer: 1 }, where: 'grate', secs: 38, makes: 'skewers', buff: { what: 'strong', hours: 4 }, early: 'redSkewers', may: ['salt'], known: true },
  bread: { name: 'Flatbread', about: 'Cattail flour and water. It blows up a little, gets brown spots, and tastes better than anything out of a can.', needs: { dough: 1 }, where: 'grate', secs: 28, makes: 'bread', buff: null, early: 'dough', known: true },
  hunterStew: { name: 'Hunter’s stew', about: 'Cut meat, roots and a spoon of the rub, and then time. A pot of it feeds a camp for days.', needs: { cubes: 1, root: 2, rub: 1, water: 1 }, where: 'pot', secs: 32, makes: 'hunterStew', shows: true, buff: { what: 'full', hours: 8 }, also: { what: 'warm', hours: 5 }, known: true },
  mushroomSoup: { name: 'Mushroom soup', about: 'Thick, brown and quiet. Good after a long day.', needs: { oyster: 2, chopped: 1, potato: 1, water: 1 }, where: 'pot', secs: 22, makes: 'mushroomSoup', buff: { what: 'rested', hours: 8 }, also: { what: 'full', hours: 3 }, known: false },
  tomatoSoup: { name: 'Tomato soup', about: 'Red, hot and a little sweet from the onion.', needs: { tomato: 3, chopped: 1, water: 1 }, where: 'pot', secs: 18, makes: 'tomatoSoup', buff: { what: 'warm', hours: 6 }, also: { what: 'full', hours: 4 }, known: false },
  boiled: { name: 'Boiled water', about: 'River water makes you sick. Once it has boiled it is safe, and you fill your bottles out of the pot.', needs: { river: 1 }, where: 'pot', secs: 15, makes: 'water', buff: null, known: true },
  broth: { name: 'Meat broth', about: 'Cooked meat you have too much of, boiled until the water tastes of it. Safe to drink, and it fills you too.', needs: { roast: 1, water: 1 }, where: 'pot', secs: 16, makes: 'broth', shows: true, buff: { what: 'warm', hours: 4 }, known: true },
  vegBroth: { name: 'Vegetable broth', about: 'Whatever is green, or came out of the ground, boiled until the water tastes of it. Safe to drink.', needs: { green: 2, water: 1 }, where: 'pot', secs: 14, makes: 'vegBroth', shows: true, buff: { what: 'warm', hours: 3 }, known: true },
  roastLeg: { name: 'Roast leg', about: 'A whole leg over the fire. It takes its time and half the grate, and then it feeds you four times.', needs: { leg: 1 }, where: 'grate', secs: PIECES.leg.roasts, makes: 'roastLeg', gives: PIECES.leg.helpings, big: true, wide: true, grated: true, buff: null, may: ['salt'], known: true },
  ribs: { name: 'Grilled ribs', about: 'Bones down on the hot iron, until the meat comes off by itself.', needs: { ribs: 1 }, where: 'grate', secs: PIECES.ribs.roasts, makes: 'roastRibs', big: true, wide: true, grated: true, buff: null, may: ['salt'], known: true },
  rabbit: { name: 'Roast rabbit', about: 'Whole, on its back, over the fire or in a pan. Enough for one hungry person.', needs: { rabbit: 1 }, where: 'grate', secs: PIECES.rabbit.roasts, makes: 'roastRabbit', big: true, wide: true, buff: null, may: ['salt'], known: true },
  tallow: { name: 'Tallow', about: 'Fat, melted slowly in a pan and left to set. It keeps for a month, and half of what follows is made with it.', needs: { fat: 1 }, where: 'fire', secs: 40, makes: 'tallow', buff: null, known: true },
  sausage: { name: 'Fried sausage', about: 'Turned in the pan until the skin is dark and it spits.', needs: { sausage: 1 }, where: 'fire', secs: 16, makes: 'friedSausage', buff: { what: 'strong', hours: 3 }, known: true },
  bagStew: { name: 'Stew out of a bag', about: 'A bag of your own mix, water and any meat. Nothing fresh needed, and nothing left to cut.', needs: { stewMix: 1, flesh: 1, water: 1 }, where: 'pot', secs: 20, makes: 'stew', shows: true, buff: { what: 'full', hours: 6 }, known: true },
  hardtack: { name: 'Hardtack', about: 'Flour, salt and water, baked until it is as hard as a board. It keeps for two months, and it is good in soup.', needs: { meal: 1, salt: 1, water: 1 }, where: 'grate', secs: 34, makes: 'hardtack', gives: MIXES.hardtack, buff: null, known: true },
  parched: { name: 'Parched corn', about: 'Dried corn in a dry pan, until it swells and turns brown. Light to carry.', needs: { dryCorn: 1 }, where: 'fire', secs: 10, makes: 'parched', buff: { what: 'awake', hours: 2 }, known: true },
  boneBroth: { name: 'Bone broth', about: 'Bones, boiled for a long time until the water turns gold. Three of them make four bowls, and it is safe to drink.', needs: { bones: 3, water: 2 }, where: 'pot', secs: 36, makes: 'boneBroth', bowls: 4, may: ['onion'], shows: true, buff: { what: 'warm', hours: 6 }, known: true },
  rabbitStew: { name: 'Rabbit stew', about: 'A whole rabbit in broth, with a carrot and a potato. The bones come out by themselves.', needs: { rabbit: 1, carrot: 1, potato: 1, broth: 1 }, where: 'pot', secs: 28, makes: 'rabbitStew', buff: { what: 'full', hours: 8 }, also: { what: 'warm', hours: 4 }, known: true },
  jerkySoup: { name: 'Jerky soup', about: 'All of it dry, all of it light to carry, and nothing fresh needed. Hardtack makes it thicker.', needs: { jerky: 1, dryVeg: 1, water: 1 }, where: 'pot', secs: 18, makes: 'jerkySoup', may: ['hardtack'], shows: true, buff: { what: 'warm', hours: 5 }, known: true },
  campBeans: { name: 'Camp beans', about: 'A can of beans, an onion, and sausage or dried meat cut into it.', needs: { beans: 1, smoky: 1, onion: 1 }, where: 'pot', secs: 18, makes: 'campBeans', shows: true, buff: { what: 'strong', hours: 8 }, known: true },
  mush: { name: 'Corn mush', about: 'Cornmeal and water, stirred until it is thick. With berries in it, it is sweet.', needs: { cornmeal: 1, water: 1 }, where: 'pot', secs: 14, makes: 'mush', may: ['berries'], shows: true, buff: { what: 'full', hours: 4 }, known: true },
  cornCakes: { name: 'Corn cakes', about: 'Cornmeal and water, fried in tallow until the rims are crisp.', needs: { cornmeal: 1, water: 1, tallow: 1 }, where: 'fire', secs: 13, makes: 'cornCakes', buff: { what: 'full', hours: 5 }, known: true },
  friedTrout: { name: 'Fried trout', about: 'Rolled in cornmeal and fried in tallow. You hear it before you see it.', needs: { fish: 1, cornmeal: 1, tallow: 1 }, where: 'fire', secs: 13, makes: 'friedTrout', may: ['salt'], buff: { what: 'rested', hours: 8 }, known: true },
  panBread: { name: 'Pan bread', about: 'The same dough as flatbread, fried thick in tallow.', needs: { dough: 1, tallow: 1 }, where: 'fire', secs: 15, makes: 'panBread', buff: { what: 'full', hours: 4 }, known: true },
  sausagePotatoes: { name: 'Sausage and potatoes', about: 'Cut up together in one pan, with an onion.', needs: { sausage: 1, potato: 1, onion: 1 }, where: 'fire', secs: 17, makes: 'sausagePotatoes', buff: { what: 'strong', hours: 8 }, known: true },
  firTea: { name: 'Fir tip tea', about: 'The soft green ends of young firs in hot water. When you are sick, you are well 3 hours sooner.', needs: { tips: 2, water: 1 }, where: 'pot', secs: 9, makes: 'firTea', buff: { what: 'warm', hours: 3 }, known: true },
} as const satisfies Record<string, Recipe>;
export type RecipeId = keyof typeof RECIPES;
export const RECIPE_IDS = Object.keys(RECIPES) as RecipeId[];
/** "Full for 6 hours: you do not get hungry". '' if it does nothing more than fill you. */
const inWords = (b: Buff) => `${GOODS[b.what].name} for ${b.hours} hours: ${GOODS[b.what].does}`;
export const goodsText = (all: readonly Buff[]): string => all.map(inWords).join('. ');
export const goodText = (r: Pick<Recipe, 'buff' | 'also'>): string => goodsText([r.buff, r.also].filter((b) => !!b));
/** Meals that are put together, or dried, and never on a fire. */
const PUT_TOGETHER: Partial<Record<ItemId, readonly Buff[]>> = { burger: [{ what: 'strong', hours: 8 }, { what: 'full', hours: 6 }], pemmican: [{ what: 'full', hours: COLD.pemmican.full }, { what: 'strong', hours: COLD.pemmican.strong }], drySausage: [{ what: 'strong', hours: COLD.drySausage.strong }], trailMix: [{ what: 'awake', hours: COLD.trailMix.awake }] };
/** What a good meal does for you, whoever cooked it: the dish itself first, and then what it is seasoned with. */
export function goodsOf(id: ItemId, mix?: string): Buff[] {
  const cold = PUT_TOGETHER[id], r = cold ? undefined : RECIPE_IDS.map((q) => RECIPES[q] as Recipe).find((q) => q.makes === id), all: Buff[] = (cold ?? [r?.buff, r?.also].filter((b) => !!b)).map((b) => ({ ...b }));
  const more = extrasOf(mix).map((e): { what?: Good; hours: number } => EXTRA[e]); for (const e of more) if (!e.what) { if (all[0]) all[0].hours += e.hours; else all.push({ what: 'full', hours: e.hours }); }
  for (const e of more) if (e.what) { const had = all.find((b) => b.what === e.what); if (had) had.hours = Math.max(had.hours, e.hours); else all.push({ what: e.what, hours: e.hours }); }
  return all;
}

/** What can go in on top: which part that is, what it takes the place of, and how it is said. `auto`: it goes in by itself when you have it, and you can leave it out. */
export const WITH: Partial<Record<Extra, { part: Part; instead?: Part; auto?: true; say: string }>> = { salt: { part: 'campSalt', say: 'camp salt' }, tallow: { part: 'tallow', say: 'tallow' }, broth: { part: 'broth', instead: 'water', auto: true, say: 'broth, not water' }, hardtack: { part: 'hardtack', say: 'hardtack' }, onion: { part: 'onion', auto: true, say: 'an onion' }, berries: { part: 'sweet', say: 'berries' } };
/** What can go into this one on top. */
export const mayHave = (id: RecipeId): readonly Extra[] => (RECIPES[id] as Recipe).may ?? [];
/** All it takes then. */
export function needsWith(id: RecipeId, extras: readonly Extra[] = []): [Part, number][] {
  const needs = new Map(Object.entries(RECIPES[id].needs) as [Part, number][]); for (const e of extras) { const w = mayHave(id).includes(e) ? WITH[e] : undefined; if (!w) continue; if (w.instead) needs.delete(w.instead); needs.set(w.part, (needs.get(w.part) ?? 0) + 1); } return [...needs];
}
/** What comes out of your pack for so many portions, and which parts are short. */
export function gather(id: RecipeId, p: Pick<Pack, 'count'>, portions = 1, extras: readonly Extra[] = []): { use: Stack[]; short: Partial<Record<Part, number>> } {
  const used = new Map<ItemId, number>(), short: Partial<Record<Part, number>> = {}, needs = needsWith(id, extras);
  for (const [part, n] of needs.sort((a, b) => PARTS[a[0]].length - PARTS[b[0]].length)) { // the choosy ones first, so nothing they need goes into another part
    let left = n * portions;
    for (const i of PARTS[part]) { const take = Math.min(left, p.count(i) - (used.get(i) ?? 0)); if (take > 0) { used.set(i, (used.get(i) ?? 0) + take); left -= take; } }
    if (left) short[part] = left;
  }
  return { use: [...used].map(([i, n]) => ({ id: i, n })), short };
}
/** As much as goes over one fire at once. */
export const MOST = 4;
/** A pot is bigger. It can stand at your camp for days, and you take a bowl out of it when you are hungry (Chris, Dec 30, 2026). */
export const POT = 8;
/** How many bowls come of one portion. */
export const bowlsOf = (id: RecipeId): number => (RECIPES[id] as Recipe).bowls ?? 1;
/** How many more portions fit in this pot. */
export const roomIn = (d: Pick<Dish, 'id' | 'n'>): number => Math.floor((POT - d.n) / bowlsOf(d.id));
/** What goes straight on the grate lies there one by one, one on each place. On a stove it needs a pan, and two fit in that. */
export const perPlace = (id: RecipeId, stove: boolean): number => (RECIPES[id].where === 'pot' ? Math.floor(POT / bowlsOf(id)) : RECIPES[id].where !== 'grate' ? MOST : stove && !(RECIPES[id] as Recipe).big ? 2 : 1);
/** How many portions there is enough for, up to `most`. */
export function portions(id: RecipeId, p: Pick<Pack, 'count'>, most = MOST, extras: readonly Extra[] = []): number { let n = 0; while (n < most && !Object.keys(gather(id, p, n + 1, extras).short).length) n++; return n; }

/** How it is coming along: take it off while it is `done`. A bit of char is still a meal, and a burnt one is hardly any. */
export type Stage = 'raw' | 'nearly' | 'done' | 'charred' | 'burnt';
/** From 0 to 1 it cooks, and from then on it waits for you, until it burns at `burnsAt`. */
export function stageAt(id: RecipeId, secs: number): Stage {
  const k = secs / RECIPES[id].secs, end = burnsAt(id);
  return k < 0.7 ? 'raw' : k < 1 ? 'nearly' : k < (1 + end) / 2 ? 'done' : k < end ? 'charred' : 'burnt';
}
export const burnsAt = (id: RecipeId) => (RECIPES[id].where === 'pot' ? 3.4 : 2.4);

/** It has been on for so much longer. A pot only simmers once it is done, however long you are away: it never burns. What lies on a grate or in a pan does. */
export const cook = (d: Dish, secs: number) => { const { where, secs: long } = RECIPES[d.id]; d.secs = where === 'pot' ? Math.min(d.secs + secs, long * 1.01) : d.secs + secs; };
/** More of the same into a pot. It has to cook for a while again, the longer the more is new. How many portions went in. */
export function addTo(d: Dish, n: number, p: Pack, extras: readonly Extra[] = []): number {
  const more = Math.min(n, roomIn(d)), one = RECIPES[d.id].where === 'pot' && more > 0 ? putOn(d, d.id, more, p, undefined, extras) : null; if (!one) return 0;
  d.secs = (Math.min(d.secs, RECIPES[d.id].secs) * d.n) / (d.n + one.n); d.n += one.n; const mix = blend(d.mix, one.mix); if (mix) d.mix = mix; else delete d.mix; for (const u of one.used) { const was = d.used.find((s) => s.id === u.id); if (was) was.n += u.n; else d.used.push(u); } return more;
}
/** One bowl out of a pot that is done, and with the first one the empty bottles and cans of what went in. Null: it is not done. */
export function bowlOf(d: Dish): Stack[] | null { if (d.id === 'boiled' || RECIPES[d.id].where !== 'pot' || stageAt(d.id, d.secs) !== 'done' || d.n < 1) return null; const all = takeOff({ ...d, n: 1, iron: d.n > 1 ? undefined : d.iron })!; d.n--; d.used = []; return all; }
/** Before this much of its time it is as raw as it went on. */
export const STILL_RAW = 0.3;
/** Something over a fire. `used`: what went in. */
export type Dish = { x: number; y: number; z: number; id: RecipeId; n: number; secs: number; used: Stack[]; /** Its place on the fire (`hobs.ts`). An old save has none: it gets one when it is loaded. */ slot?: number; /** The pan or the pot is your own, and comes off with it. */ iron?: true; /** How it was made (`mix.ts`). */ mix?: string };
/** The pan or pot of yours it is in. */
export const ironOf = (d: Dish): Stack[] => (d.iron ? [{ id: RECIPES[d.id].where === 'pot' ? 'cookpot' : 'skillet', n: 1 }] : []);
/** Takes it all out of the pack and puts it on, or null if there is not enough. */
export function putOn(at: { x: number; y: number; z: number }, id: RecipeId, n: number, p: Pack, slot?: number, extras: readonly Extra[] = []): Dish | null {
  const { use, short } = gather(id, p, n, extras); if (n < 1 || Object.keys(short).length) return null;
  for (const s of use) p.spend(s.id, s.n); if (id === 'boiled') { const over = p.add({ id: 'bottle', n }); return { x: at.x, y: at.y, z: at.z, id, n, secs: 0, used: over ? [{ id: 'bottle', n: over }] : [], ...(slot === undefined ? {} : { slot }) }; } // you pour them out, and have them back empty
  const mix = mixOf(extras.filter((e) => mayHave(id).includes(e)), (RECIPES[id] as Recipe).shows ? use.map((s) => s.id) : []);
  return { x: at.x, y: at.y, z: at.z, id, n: n * bowlsOf(id), secs: 0, used: use, ...(mix ? { mix } : {}), ...(slot === undefined ? {} : { slot }) };
}
/** What comes off, and the empty bottles and cans of what went in. Null: it is not done yet, and has to stay on. */
export function takeOff(d: Dish): Stack[] | null {
  if (d.id === 'boiled') return [...d.used, ...ironOf(d)]; // what is still in it you pour out
  const stage = stageAt(d.id, d.secs), { early, secs } = RECIPES[d.id] as Recipe; if (stage === 'raw' || stage === 'nearly') return !early ? null : d.secs / secs < STILL_RAW ? [...d.used, ...ironOf(d)] : [{ id: early, n: d.n }, ...ironOf(d)];
  const empty = new Map<ItemId, number>(); for (const s of d.used) { const rest = s.id === 'river' ? 'bottle' : leaves(s.id); if (rest) empty.set(rest, (empty.get(rest) ?? 0) + s.n); }
  return [{ id: stage === 'done' ? RECIPES[d.id].makes : stage === 'charred' ? 'scorched' : 'burnt', n: d.n * ((RECIPES[d.id] as Recipe).gives ?? 1), ...(stage === 'done' && d.mix ? { mix: d.mix } : {}) }, ...[...empty].map(([id, n]) => ({ id, n })), ...ironOf(d)];
}
/** What was kept in a save, and only what makes sense. */
export function dishesOf(kept: unknown): Dish[] {
  if (!Array.isArray(kept)) return [];
  return kept.flatMap((d: Partial<Dish> | null): Dish[] => {
    if (!d || !Object.hasOwn(RECIPES, String(d.id)) || ![d.x, d.y, d.z, d.secs, d.n].every((v) => typeof v === 'number' && Number.isFinite(v))) return [];
    const used = Array.isArray(d.used) ? d.used.filter((s) => s && Object.hasOwn(ITEMS, String(s.id)) && Number.isInteger(s.n) && s.n > 0 && s.n < 100).map(({ id, n }) => ({ id, n })) : [];
    return [{ x: d.x!, y: d.y!, z: d.z!, id: d.id!, n: Math.min(RECIPES[d.id!].where === 'pot' ? POT : MOST, Math.max(1, Math.floor(d.n!))), secs: Math.max(0, d.secs!), used, ...(Number.isInteger(d.slot) && d.slot! >= 0 && d.slot! <= 4 ? { slot: d.slot! } : {}), ...(d.iron === true ? { iron: true as const } : {}), ...readMix(d.mix) }];
  }).slice(0, 48);
}

/** Recipe cards lie about in kitchens. `rnd`: 0 to 1, twice. The one you find, or null. Every kitchen without one makes the next likelier. */
export const cardIn = (known: ReadonlySet<RecipeId>, looked: number, rnd: () => number): RecipeId | null => {
  const left = RECIPE_IDS.filter((r) => !known.has(r)); return left.length && rnd() < 0.18 + 0.1 * looked ? left[Math.min(left.length - 1, Math.floor(rnd() * left.length))] : null;
};
export const knownAtFirst = (): RecipeId[] => RECIPE_IDS.filter((r) => RECIPES[r].known);
/** The ones you know, from a save. The first ones are always among them. */
export const recipesOf = (kept: unknown): RecipeId[] => { const all = Array.isArray(kept) ? kept : []; return RECIPE_IDS.filter((r) => RECIPES[r].known || all.includes(r)); };

/** Books and binders that lie on the counter in some places. Each teaches you all that is in it, at once. */
export type BookId = 'diner' | 'tavern' | 'bakery' | 'books';
export const BOOKS: Record<BookId, { title: string; /** Its cover. */ color: string; teaches: readonly RecipeId[] }> = {
  diner: { title: 'The diner’s recipe binder', color: '#a63a2c', teaches: ['hash', 'chili', 'venison', 'tomatoSoup'] },
  tavern: { title: 'The tavern’s kitchen notebook', color: '#3d5a44', teaches: ['chowder', 'fishCakes', 'plankFish'] },
  bakery: { title: 'The bakery’s recipe book', color: '#d9b45c', teaches: ['cobbler', 'beanSoup'] },
  books: { title: `Wild Food of the Upper ${OURS.Skagit}`, color: '#4c6b7d', teaches: ['nettleSoup', 'skillet', 'cattailCakes', 'mushroomSoup'] },
};
export const BOOK_IDS = Object.keys(BOOKS) as BookId[];
/** What it says when you read one. The book stays on its counter and what you learn is yours alone, so nobody can bring you a recipe: you have to go there. */
export const learned = (id: BookId, known: ReadonlySet<RecipeId>): { fresh: RecipeId[]; say: string } => {
  const fresh = BOOKS[id].teaches.filter((r) => !known.has(r)), names = fresh.map((r) => RECIPES[r].name.toLowerCase());
  return { fresh, say: fresh.length ? `${BOOKS[id].title}. You learn: ${names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names[0]}` : `${BOOKS[id].title}. You know all of these already` };
};
