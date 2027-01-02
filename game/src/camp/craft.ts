/** Things you make: in your hands anywhere, and the better ones at a crafting table. Pure rules. What stands on the ground (fires, bedrolls, boxes) has its own rules. What only a special bench makes is not in here (docs/CRAFTING.md). */
import { ITEMS, told, type ItemId, type Pack, type Stack } from '../loot/loot';
import { has, pay, soFar, type Need } from './camping';
import { BY_HAND, MIXES, PIECES, PLANTER, RAGS, SALT, SNARE, TENT } from './numbers';

export type Recipe = { label: string; needs: Need; /** Any one of these will do as well. */ any?: { of: readonly ItemId[]; name: string }; /** This one does for all of that one, and it is used first. */ instead?: Partial<Record<ItemId, ItemId>>; /** You need to have it, and you keep it. */ tool?: ItemId; gives: Stack; /** Makes as many as you have the makings for. */ all?: true; /** Only at a crafting table. */ table?: true };
export const RECIPES = {
  planks: { label: 'Planks', needs: { log: 1 }, tool: 'hatchet', gives: { id: 'plank', n: 2 }, all: true },
  rope: { label: 'Rope', needs: BY_HAND.rope, gives: { id: 'rope', n: 1 } },
  rags: { label: 'Rags', needs: {}, any: { of: ['shirt', 'jeans', 'jacket'], name: 'a shirt, jeans or jacket' }, gives: { id: 'rag', n: RAGS.each } },
  rough: { label: 'Rough bandage', needs: BY_HAND.rough, gives: { id: 'rough', n: 1 } },
  yarrowWrap: { label: 'Yarrow bandage', needs: BY_HAND.yarrowWrap, gives: { id: 'yarrowWrap', n: 1 } },
  salad: { label: 'Garden salad', needs: BY_HAND.salad, gives: { id: 'salad', n: 1 } },
  salt: { label: 'Salt off the block', needs: { saltBlock: 1 }, gives: { id: 'salt', n: SALT.block } },
  campSalt: { label: 'Camp salt', needs: { salt: 1, onion: 1 }, any: { of: ['pepper', 'herbs'], name: 'old pepper or dried herbs' }, gives: { id: 'campSalt', n: MIXES.campSalt } },
  stewMix: { label: 'Stew mix', needs: { dryVeg: 2, campSalt: 1 }, gives: { id: 'stewMix', n: MIXES.stewMix } },
  sausage: { label: 'Sausage', needs: { ground: 1, fat: 1, campSalt: 1 }, gives: { id: 'sausage', n: MIXES.sausage } },
  salted: { label: 'Salted meat', needs: { cubes: 1, salt: 1 }, gives: { id: 'salted', n: 1 } },
  pemmican: { label: 'Pemmican', needs: { tallow: 1, dryBerries: 1 }, any: { of: ['dried', 'saltJerky'], name: 'dried meat' }, gives: { id: 'pemmican', n: MIXES.pemmican } },
  trailMix: { label: 'Trail mix', needs: { parched: 1, dryBerries: 1 }, gives: { id: 'trailMix', n: 1 } },
  candle: { label: 'Candle', needs: { tallow: 1, fiber: 1 }, gives: { id: 'whole_candle', n: 1 } },
  pitch: { label: 'Pitch', needs: { sap: 2, drywood: 1 }, gives: { id: 'pitch', n: 1 } },
  strips: { label: 'Rope from rawhide', needs: { rawhide: 1 }, gives: { id: 'rope', n: 3 } },
  pelts: { label: 'Rawhide from pelts', needs: { dryPelt: PIECES.pelts }, gives: { id: 'rawhide', n: 1 } },
  stoneaxe: { label: 'Stone axe', needs: BY_HAND.stone, gives: { id: 'stoneaxe', n: 1 } },
  pickaxe: { label: 'Stone pickaxe', needs: BY_HAND.stone, gives: { id: 'pickaxe', n: 1 } },
  hatchet: { label: 'Hatchet', needs: { scrap: 3, branch: 1, fiber: 2 }, tool: 'hammer', gives: { id: 'hatchet', n: 1 }, table: true },
  crowbar: { label: 'Crowbar', needs: { scrap: 6 }, tool: 'hammer', gives: { id: 'crowbar', n: 1 }, table: true },
  wrench: { label: 'Pipe wrench', needs: { scrap: 4, parts: 2 }, tool: 'hammer', gives: { id: 'wrench', n: 1 }, table: true },
  screwdriver: { label: 'Screwdriver', needs: { scrap: 1, branch: 1 }, tool: 'hammer', gives: { id: 'screwdriver', n: 1 }, table: true },
  nails: { label: 'Nails', needs: { scrap: 1 }, tool: 'hammer', gives: { id: 'nails', n: 10 }, table: true },
  flattened: { label: 'Flattened cans', needs: { can: 5 }, tool: 'hammer', gives: { id: 'scrap', n: 1 }, table: true },
  dressing: { label: 'Cloth bandage', needs: { cloth: 4 }, gives: { id: 'bandage', n: 1 }, table: true },
  rod: { label: 'Fishing rod', needs: { branch: 2, fiber: 4, nails: 1 }, instead: { fiber: 'fishline' }, gives: { id: 'rod', n: 1 }, table: true },
  fertilizer: { label: 'Fish fertilizer', needs: { fish: 1, nettle: 3 }, gives: { id: 'fertilizer', n: 1 }, table: true },
  bonemeal: { label: 'Bone meal', needs: { bones: 3 }, tool: 'hammer', gives: { id: 'fertilizer', n: 1 }, table: true },
  bait: { label: 'Poisoned bait', needs: { raw: 1, baneberry: 2 }, gives: { id: 'bait', n: 1 }, table: true },
} as const satisfies Record<string, Recipe>;
export type RecipeId = keyof typeof RECIPES;
export const RECIPE_IDS = Object.keys(RECIPES) as RecipeId[];
/** Where each stands on the page, and what it is for, in a sentence or two. */
export const SAID: Record<RecipeId, { group: string; about: string }> = {
  planks: { group: 'For building', about: 'Split your logs into boards. It cuts every log you carry.' }, rope: { group: 'For camp', about: 'Plant fiber, twisted. Most of what you build at camp is tied with it.' },
  rags: { group: 'For you', about: 'Old clothes, torn into strips.' }, rough: { group: 'For you', about: 'Two rags, tied tight. Not clean, but it stops a wound from getting worse.' },
  yarrowWrap: { group: 'For you', about: 'A rag with crushed yarrow on it. Better than a rough bandage, not as good as a clean one.' }, salad: { group: 'For food', about: 'Lettuce, a tomato and an onion, cut up. No fire needed.' },
  salt: { group: 'For food', about: 'A block for cattle from the feed store, broken up. It is enough for twenty times.' },
  campSalt: { group: 'For food', about: 'Put it on meat or fish before it goes on the fire, and the meal keeps you warm for 3 hours as well.' },
  stewMix: { group: 'For food', about: 'With water and any meat it is a stew, wherever you are. It keeps for three weeks.' },
  sausage: { group: 'For food', about: 'Ground meat, fat and camp salt. Fry it, put it in beans, or hang it on the drying rack.' },
  salted: { group: 'For food', about: 'Cut meat rubbed with salt. Hang it on the drying rack: it keeps twice as long as dried meat without salt.' },
  pemmican: { group: 'For food', about: 'Dried meat, tallow and dried berries, pressed into two bars. It keeps for 45 days and fills you for 8 hours.' },
  trailMix: { group: 'For food', about: 'Parched corn and dried berries. A handful, and you tire slower for 5 hours.' },
  candle: { group: 'For camp', about: 'A small light for one night. Nobody sees it from far away. Pick it in your pack to put it down.' },
  pitch: { group: 'For camp', about: 'Seals a rain barrel, so that it holds more. Sap comes along now and then when you cut branches with a hatchet.' },
  strips: { group: 'For camp', about: 'One dried hide, cut into long strips, makes three ropes.' },
  pelts: { group: 'For camp', about: 'Two dried rabbit pelts, scraped and sewn together, are as good as one rawhide.' },
  stoneaxe: { group: 'Tools', about: 'Cuts a tree down, slowly, and you lose some of the wood. It breaks after a handful of trees.' },
  pickaxe: { group: 'Tools', about: 'Swing it at a rock and the stones come loose, far more than by hand. It breaks in the end.' },
  hatchet: { group: 'Tools', about: 'A steel head tied to a branch. For trees, logs and the dead.' },
  crowbar: { group: 'Tools', about: 'Wood comes apart in about half the time, and quietly.' },
  wrench: { group: 'Tools', about: 'For cars, fridges and whatever is bolted. Most of the metal is there.' },
  screwdriver: { group: 'Tools', about: 'Opens televisions and machines. Spare parts are in there.' },
  nails: { group: 'For your place', about: 'Cut from sheet metal. One piece makes ten.' }, flattened: { group: 'For your place', about: 'Five empty cans, hammered flat, are one piece of scrap metal.' },
  dressing: { group: 'For you', about: 'Cloth from couches, beds and the dead, cut into strips.' },
  rod: { group: 'For food', about: 'A straight branch, a cord and a bent nail. Fishing line from a shop does for the cord. Stand at deep water to use it.' },
  fertilizer: { group: 'For food', about: 'A trout and nettles, chopped up. Dig it in, and your crop is ready sooner.' },
  bonemeal: { group: 'For food', about: 'Bones, pounded to a powder. Dig it in like the fish, and your crop is ready sooner.' },
  bait: { group: 'Against the dead', about: 'Meat with the wrong berries in it. Lay it down where the dead walk: whatever eats from it does not get up again.' },
};
/** The two tables you can make, out of what you bring home. They stand in front of you afterwards. */
export const TABLES = {
  prep: { label: 'Prep table', needs: { plank: 4, nails: 6, scrap: 3, stones: 1 } }, craft_table: { label: 'Crafting table', needs: { plank: 6, nails: 10, scrap: 5, parts: 2 } },
} as const satisfies Record<string, { label: string; needs: Need }>;
/** Made, and it stands in front of you as well: with a hammer at a crafting table, or tied together by hand. It costs what it does as furniture, so taking it apart gives back what went in. */
export type Stand = { label: string; needs: Need; group: string; about: string; /** It takes no table and no hammer. */ hand?: true; /** It takes a hammer, but no table. */ anywhere?: true };
export const STANDS = {
  stick_basket: { label: 'Stick basket', needs: { branch: 8, rope: 2 }, group: 'For your place', about: 'Holds 6 kinds of things. Write on it what is in there. It stands on the ground, on a table or on a rack.', hand: true },
  stick_crate: { label: 'Stick crate', needs: { branch: 12, rope: 3 }, group: 'For your place', about: 'Holds 12 kinds of things, with a label you write yourself.', hand: true },
  tent: { label: 'Tent', needs: TENT, group: 'For camp', about: 'A bed for the two of you: a tarp on the ground, one over it, and both your sleeping bags under it. The bags can be picked up whenever you want.', hand: true },
  drying_rack: { label: 'Drying rack', needs: { branch: 4, rope: 2 }, group: 'For camp', about: 'Meat goes bad in a day, dried it keeps a week. Fish, hides, pelts, nettles, boiled rags and branches dry on it too. Beside a burning fire it goes twice as fast.', hand: true },
  rain_barrel: { label: 'Rain barrel', needs: { whole_empty_barrel: 1, parts: 1, cloth: 1 }, group: 'For camp', about: 'Cut open on top, with a tap at the bottom. It fills when it rains, fastest at the edge of a roof, and you can drink out of it. Empty barrels are at the swap meet, behind the self storage and behind the gas station.', hand: true },
  planter_box: { label: 'Planter box', needs: PLANTER.needs, group: 'For your place', about: 'Soil in a wooden frame, a yard wide. Put it outdoors, plant your seeds and water them. It is heavy to carry.', anywhere: true },
  log_stool: { label: 'Log stool', needs: { log: 1 }, group: 'For camp', about: 'A round to sit on. Beside a campfire there are four spots for one: look at a spot and it goes right there.', hand: true },
  storage_rack: { label: 'Storage rack', needs: { log: 4, rope: 4 }, group: 'For your place', about: 'Three boxes or six baskets stand on it. Pick a box up and look at the rack to put it there.', hand: true },
  wood_box: { label: 'Wood box', needs: { plank: 8, nails: 8 }, group: 'For your place', about: 'Holds 18 kinds of things under a lid, with a label you write yourself.' },
  home_bench: { label: 'Workbench', needs: { plank: 12, nails: 20 }, group: 'For your place', about: 'Put it in a house and that is your home: a ring of 40 metres, and it keeps the place up as long as there is material in it. Tools hang on its board.', anywhere: true },
  snare: { label: 'Snare', needs: SNARE.needs, group: 'For camp', about: 'For rabbits. Put it on the ground outdoors, close to where they eat or on their way to the bushes. Come back after half a day.', hand: true },
  barrel: { label: 'Fire barrel', needs: { scrap: 3 }, group: 'For your place', about: 'An old drum with a fire in it. Cook on it, and see at night. It burns branches.' },
} as const satisfies Record<string, Stand>;
export type StandId = keyof typeof STANDS;
export const STAND_IDS = Object.keys(STANDS) as StandId[];
export type TableId = keyof typeof TABLES;
export const TABLE_IDS = Object.keys(TABLES) as TableId[];
/** One of these, or one from another list (`gun/parts.ts`). */
type Which = RecipeId | Recipe;
const of = (r: Which): Recipe => (typeof r === 'string' ? RECIPES[r] : r);

/** What it takes out of this pack: the short way where you have what that takes. */
export const needsOf = (p: Pack, r: Recipe): Need => Object.fromEntries((Object.entries(r.needs) as [ItemId, number][]).map(([id, n]) => { const o = r.instead?.[id]; return o && p.count(o) ? [o, 1] : [id, n]; }));
const cloth = (p: Pack, r: Recipe) => r.any?.of.find((i) => p.count(i)) ?? null;
export const canCraft = (p: Pack, id: Which) => { const r = of(id); return has(p, needsOf(p, r)) && (!r.any || cloth(p, r) !== null) && (!r.tool || hasTool(p, r.tool)); };
/** A fire axe cuts whatever a hatchet does. */
export const hasTool = (p: Pack, id: ItemId) => p.count(id) > 0 || (id === 'hatchet' && p.count('fireaxe') > 0);
/** What it takes, and what there is of it. */
export const lacks = (p: Pack, id: Which): string => { const r = of(id), own = Object.entries(needsOf(p, r)).map(([i, n]) => { const o = r.instead?.[i as ItemId]; return `${soFar(p, { [i]: n })}${o ? ` or ${ITEMS[o].name.toLowerCase()}` : ''}`; }).join(', '); return [own, r.any && (cloth(p, r) ? `One ${ITEMS[cloth(p, r)!].name.toLowerCase()}` : `Takes ${r.any.name}`), r.tool && !hasTool(p, r.tool) && `and a ${ITEMS[r.tool].name.toLowerCase()}`].filter(Boolean).join(', '); };
/** Makes it. What came of it, in words. Nothing is lost when there is no room. */
export function craft(p: Pack, id: Which): { made: number; say: string } {
  const r = of(id); if (!canCraft(p, id)) return { made: 0, say: `${r.label}: ${lacks(p, id)}` };
  let made = 0;
  do {
    const one = cloth(p, r), needs = needsOf(p, r); pay(p, needs); if (one) p.take(one);
    const over = p.add(r.gives);
    if (over) { p.spend(r.gives.id, r.gives.n - over); for (const [i, n] of Object.entries(needs) as [ItemId, number][]) p.add({ id: i, n }); if (one) p.add({ id: one, n: 1 }); break; }
    made += r.gives.n;
  } while (r.all && canCraft(p, id));
  return { made, say: made ? `Made: ${told({ id: r.gives.id, n: made })}` : 'Your pack is full' };
}
