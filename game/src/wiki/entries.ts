/**
 * The catalog in the wiki at /wiki: everything there is in the game, read out of the game's own lists, so a new item, recipe or piece of furniture is on the page without anybody writing it down a second time.
 * Pure rules, no page (`page.ts` draws it). What is planned and not in the game yet stands in `planned.json`, and goes from there by itself once the game has something of that name.
 * No story in here, and nothing about things that are hidden: only what the game's own lists say about shops, kitchens, cars, animals and plants.
 */
import { cutsOf } from '../animals/cutting';
import { KINDS as ANIMALS, NATURE, TEMPER } from '../animals/kinds';
import { ABOUT } from '../build/catalogue';
import { COMFORTS, FURN_IDS, PAGES, furn } from '../build/furnish';
import { KINDS, NAMES, costOf, skinsOf, type Kind } from '../build/pieces';
import { COVERS, FLOORS, LININGS, PAINTS, WALLS } from '../build/skins';
import { WHERE, lines, wordFor, type Cost, type Stuff } from '../build/stuff';
import { RECIPES as MAKES, RECIPE_IDS as MAKE_IDS, SAID, STANDS, STAND_IDS, type Recipe as Make } from '../camp/craft';
import { DRIES, DRY_IDS, dryN } from '../camp/dryRack';
import { PREPS, PREP_IDS, prep } from '../camp/prep';
import { PARTS, PART_NAMES, RECIPES, RECIPE_IDS, goodText, type Part, type Recipe } from '../camp/recipes';
import { WILD, WILD_IDS, type Wild } from '../camp/wild';
import { CROPS, CROP_IDS } from '../farm/garden';
import { BUILDING } from '../life/goals';
import { MADE, PARTS as MODS, SLOT_NAMES, SLOTS, changes, goesOn, isMod } from '../gun/parts';
import { GUNS, GUN_IDS, MELEE, MELEE_IDS, type GunId, type MeleeId } from '../gun/rules';
import { GEAR_IN, ITEMS, ITEM_IDS, MODS_IN, SPOTS, item, pounds, seedOf, type ItemId, type Kind as Sort, type Spot } from '../loot/loot';
import { SOLD } from '../loot/shops';
import plans from './planned.json';

/** A text can have links in it: `[[id|words]]`. */
export type Entry = { id: string; name: string; tab: Tab; group: string; about: string; /** Short numbers: what it is called, and how much. */ facts: [string, string][]; /** Every way to get it. */ get: string[]; /** What it goes into. */ use: string[]; planned?: true; /** In the game, and switched off for now. */ off?: true };
export const TABS = { food: 'Food', things: 'Things', weapons: 'Weapons', building: 'Building', nature: 'Nature' } as const;
export type Tab = keyof typeof TABS;
export type Planned = { name: string; tab: Tab; group: string; about: string; needs?: string; does?: string; keeps?: string };

const link = (id: string, text: string) => `[[${id}|${text}]]`, small = (s: string) => s.charAt(0).toLowerCase() + s.slice(1), big = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const and = (all: string[]) => (all.length > 1 ? `${all.slice(0, -1).join(', ')} and ${all.at(-1)}` : (all[0] ?? ''));
/** What was put down and picked up again whole has no page of its own: it is the furniture. */
const shown = (id: ItemId) => !id.startsWith('whole_');
const named = (id: ItemId) => (shown(id) ? link(id, small(ITEMS[id].name)) : small(ITEMS[id].name));
/** "3 nails", "1 branch", and no number before one of what only has a name for many. */
const some = (id: ItemId, n: number) => { const text = id in WHERE ? wordFor(id as Stuff, n) : small(ITEMS[id].name); return `${n === 1 && text.endsWith('s') ? '' : `${n} `}${shown(id) ? link(id, text) : text}`; };
const counted = (needs: Partial<Record<ItemId, number>>) => (Object.entries(needs) as [ItemId, number][]).map(([id, n]) => some(id, n));
const costs = (c: Cost) => and(lines(c).map(([s, n]: [Stuff, number]) => `${n} ${shown(s) ? link(s, wordFor(s, n)) : wordFor(s, n)}`));
/** A day in the game has 24 hours, and each of them is a real minute. */
export const hoursText = (h: number) => (h >= 48 ? `${Math.round(h / 24)} days` : h === 24 ? '1 day' : h === 1 ? '1 hour' : `${h} hours`);

const SHOPS: Record<keyof typeof SOLD, string> = {
  feed: 'the feed store', florist: 'the flower shop', hardware: 'the hardware store', workshop: 'workshops', fire: 'the fire station', auto: 'the auto parts store', sports: 'the sporting goods store', drugs: 'the drugstore', clinic: 'the clinic', grocery: 'the grocery store', store: 'small stores',
  diner: 'the diner', bakery: 'the bakery', tavern: 'the tavern', theatre: 'the theater', shoes: 'the shoe store', thrift: 'the thrift store', laundry: 'the laundromat', barber: 'the barber shop', bank: 'the bank', books: 'the bookstore',
} as Record<keyof typeof SOLD, string>;
const SPOT_WORDS: Record<Spot, string> = { fridge: 'fridges', cupboard: 'kitchen cupboards', dresser: 'dressers', medicine: 'medicine cabinets', shelf: 'shelves', desk: 'desks', tools: 'tool shelves', till: 'behind counters', trunk: 'car trunks', bed: 'truck beds', chest: 'chests', glovebox: 'gloveboxes', locker: '', ambulance: '' };
const GROWS: Record<Wild, string> = { huckle: 'on top of old stumps and mossy logs', baneberry: 'in the shade beside spruces', oyster: 'on dead trees that still stand', nettle: 'in damp ground beside alder and willow', cattail: 'in still, shallow water', yarrow: 'in the sun, in meadows and beside roads', miner: 'in the shade where the woods end', nodding: 'in the open, between rocks', strawberry: 'beside trails and round clearings' };
const WILD_NAMES: Partial<Record<Wild, string>> = { miner: 'Miner’s lettuce', nodding: 'Nodding onions', strawberry: 'Wild strawberries' };
const best = <K extends string>(all: [K, number][], most = 4) => all.filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]).slice(0, most).map(([k]) => k);

/** Where the lists say nothing, because it happens somewhere else in the game. A gun says only that you have to find it. */
const NOTES: Partial<Record<ItemId, string>> = {
  river: 'Fill an empty bottle at the river', berries: 'Pick them in the woods', grate: 'Take it out of a barbecue', propaneTank: 'Unhook it from a barbecue', scorched: 'Any food that was on the fire a bit too long', burnt: 'Any food that was on the fire far too long', pink: 'Patties taken off the fire too early', redSkewers: 'Skewers taken off the fire too early',
  fiber: 'Look down at a bush in the woods and pull it out. Nettles have some too', generator: 'You have to find one', gas: 'Fill an empty gas can out of the tank of a car', gascan: 'Left over when the gas is in the generator', sleepbag: 'Each of you brought one', can: 'Left over from beans, soda and beer, and in kitchens', bottle: 'Left over from water, and in kitchens', sap: 'Now and then, when you cut branches with a hatchet', wetRags: 'Dip 2 rags into a pot of boiled water',
  rifle: 'You have to find one', shotgun: 'You have to find one', pump: 'Now and then somebody left one in the back of a truck',
};
/** In which shops, and in what in houses and cars, the best places first. */
function foundIn(id: ItemId): string[] {
  const shops = best((Object.entries(SOLD) as [keyof typeof SOLD, { of: Partial<Record<ItemId, number>>; luck: number }][]).map(([p, g]) => [p, (g.of[id] ?? 0) * g.luck / Object.values(g.of).reduce((s, n) => s + n, 0)])).map((p) => SHOPS[p] ?? p);
  const sort = ITEMS[id].kind, never: Sort[] = ['makings', 'gear', 'crop', 'meat', 'gun'], extra = { ...MODS_IN, ...GEAR_IN };
  const spots = best((Object.keys(SPOTS) as Spot[]).filter((s) => SPOT_WORDS[s]).map((s) => [s, (never.includes(sort) || sort === 'mod' ? 0 : ((SPOTS[s].only as Partial<Record<Sort, number>>)[sort] ?? 0) * SPOTS[s].luck) + (MODS_IN[s]?.of[id] ?? 0) * (extra[s]?.luck ?? 0) + (GEAR_IN[s]?.of[id] ?? 0)])).map((s) => SPOT_WORDS[s]);
  return [...(shops.length ? [`Shops: ${and(shops)}`] : []), ...(spots.length ? [`Look in ${and(spots)}`] : [])];
}

const COOKED = { fire: 'In a pan over a fire', pot: 'In a pot over a fire', grate: 'On a grate over a fire' } as const, TABLE = { board: 'Cut up at a prep table', grinder: 'In the grinder of a prep table', mortar: 'In the mortar of a prep table', bowl: 'In the bowl of a prep table' } as const;
const partWords = (p: Part, n: number) => { const of = PARTS[p] as readonly ItemId[]; return of.length === 1 ? some(of[0], n) : p === 'water' ? 'water' : `${n} ${small(PART_NAMES[p].name)}`; };
const making = (r: Omit<Make, 'label' | 'gives'> & { gives?: Make['gives'] }, where: string) => { const w = [...counted(r.needs), ...(r.any ? [r.any.name] : [])], n = r.gives?.n ?? 1; return `${where}: ${and(w)}${n > 1 ? `. Makes ${n}` : ''}${r.tool ? `. Tool: ${named(r.tool)}` : ''}`; };

/** Every way to make it. */
function madeBy(id: ItemId): string[] {
  const cooked = RECIPE_IDS.filter((r) => RECIPES[r].makes === id).map((q) => { const r = RECIPES[q] as Recipe; return `${COOKED[r.where]}: ${and((Object.entries(r.needs) as [Part, number][]).map(([p, n]) => partWords(p, n)))}. ${r.secs} seconds${r.gives && r.gives > 1 ? `, makes ${r.gives}` : ''}${r.known === false ? '. You learn it from a recipe book' : ''}`; });
  const prepped = PREP_IDS.filter((p) => PREPS[p].gives.id === id || (prep(p).also ?? []).some((a) => a.id === id)).map((p) => { const q = prep(p), n = q.gives.id === id ? q.gives.n : q.also!.find((a) => a.id === id)!.n; return `${TABLE[q.at]}: ${and(counted(q.needs))}${q.wet ? ' and water' : ''}${n > 1 ? `. Makes ${n}` : ''}`; });
  const made = MAKE_IDS.filter((m) => MAKES[m].gives.id === id).map((m) => { const r = MAKES[m] as Make; return making(r, r.table ? 'At a crafting table' : 'By hand'); });
  const dried = DRY_IDS.filter((d) => DRIES[d].to === id).map((d) => `On a drying rack: ${named(d)}, ${hoursText(DRIES[d].hours)}${dryN(d) > 1 ? `. Makes ${dryN(d)}` : ''}`);
  return [...cooked, ...prepped, ...made, ...dried, ...(isMod(id) && MADE[id] ? [making(MADE[id]!, 'By hand')] : [])];
}
/** Out of an animal, out of the ground, or off a plant. */
function natural(id: ItemId): string[] {
  const cut = ANIMALS.filter((a) => a !== 'rabbit').flatMap((a) => { const n = cutsOf(a, 'hunting', true).filter((s) => s.id === id).reduce((t, s) => t + s.n, 0); return n ? [`${link(`a-${a}`, big(NATURE[a].name))}: ${n}${id === 'antlers' ? ', only from a buck' : ''}`] : []; });
  return [...(cut.length ? [`Cut up an animal. ${cut.join('. ')}`] : []), ...CROP_IDS.filter((c) => (c as string) === id).map((c) => `Grow it: ${link(`p-${c}`, CROPS[c].name)}`), ...CROP_IDS.filter((c) => seedOf(c) === id).map((c) => `Comes with every harvest of ${link(`p-${c}`, CROPS[c].name)}`), ...WILD_IDS.filter((w) => WILD[w].id === id).map((w) => `Grows wild ${link(`w-${w}`, GROWS[w])}`)];
}
/** With the build menu switched off, only what is made by hand or at a table. */
const byHand = (f: (typeof FURN_IDS)[number]) => !!furn(f).made || (STAND_IDS as readonly string[]).includes(f), madeNow = (f: (typeof FURN_IDS)[number]) => !furn(f).found && (BUILDING || byHand(f));
const goes = (c: Cost | Partial<Record<ItemId, number>>, id: ItemId) => ((c as Partial<Record<ItemId, number>>)[id] ?? 0) > 0;
/** What it goes into. */
function usedFor(id: ItemId): string[] {
  const out = (xs: string[]) => [...new Set(xs)], item_ = (to: ItemId) => (shown(to) && to !== id ? [named(to)] : []);
  const cook = out(RECIPE_IDS.filter((r) => (Object.keys(RECIPES[r].needs) as Part[]).some((p) => (PARTS[p] as readonly ItemId[]).includes(id))).flatMap((r) => item_(RECIPES[r].makes))), ready = out(PREP_IDS.filter((p) => goes(prep(p).needs, id)).flatMap((p) => item_(PREPS[p].gives.id)));
  const made = out([...MAKE_IDS.filter((m) => goes(MAKES[m].needs, id) || ((MAKES[m] as Make).any?.of as readonly ItemId[] | undefined)?.includes(id)).flatMap((m) => item_(MAKES[m].gives.id)), ...(Object.entries(MADE) as [ItemId, Make][]).filter(([, r]) => goes(r.needs, id) || r.any?.of.includes(id)).flatMap(([to]) => item_(to))]);
  const dry = DRY_IDS.filter((d) => d === id).flatMap((d) => item_(DRIES[d].to)), built = FURN_IDS.filter((f) => madeNow(f) && goes(furn(f).cost, id)), pieces = BUILDING && KINDS.some((k) => skinsOf(k).some((_, m) => goes(costOf(k, m), id)));
  return [...(cook.length ? [`Cooking: ${and(cook)}`] : []), ...(ready.length ? [`Prep table: ${and(ready)}`] : []), ...(made.length ? [`Crafting: ${and(made)}`] : []), ...(dry.length ? [`Drying rack: ${and(dry)}`] : []), ...(pieces ? ['Building: walls, floors and roofs'] : []), ...(built.length ? [`For your place: ${built.length > 12 ? `${built.length} pieces` : and(built.map((f) => link(`f-${f}`, small(furn(f).name))))}`] : [])];
}

const COOKS = new Set<ItemId>(RECIPE_IDS.map((r) => RECIPES[r].makes)), TOOLS: readonly ItemId[] = ['knife', 'hammer', 'bat', 'wrench'];
const KEPT_FOOD: readonly ItemId[] = ['dried', 'driedFish', 'jerky', 'herbs'], BAD: readonly ItemId[] = ['scorched', 'burnt', 'pink', 'redSkewers'], COOK_WITH: readonly ItemId[] = ['grounds', 'rub', 'flour', 'dough', 'river', 'skillet', 'cookpot', 'grate'];
/** Where it stands on the page. */
function placeOf(id: ItemId): [Tab, string] {
  const k = ITEMS[id].kind as Sort;
  if (KEPT_FOOD.includes(id)) return ['food', 'Keeps long']; if (BAD.includes(id)) return ['food', 'Gone wrong']; if (COOK_WITH.includes(id)) return ['food', 'To cook with'];
  if (k === 'water') return ['food', 'Drinks']; if (k === 'food') return ['food', 'Out of a can or a bag']; if (k === 'crop') return ['food', 'Fruit, vegetables and wild food'];
  if (k === 'meat') return ['food', item(id).feeds || COOKS.has(id) ? (id === 'coffee' || id === 'berryTea' ? 'Drinks' : 'Cooked') : 'Meat and fish, raw'];
  if (k === 'gun' || k === 'handgun') return ['weapons', 'Guns']; if (k === 'melee') return TOOLS.includes(id) ? ['things', 'Tools'] : ['weapons', 'To hit with']; if (k === 'ammo') return ['weapons', 'Ammo']; if (k === 'mod') return ['weapons', 'Parts for weapons'];
  return ['things', ({ build: 'Materials', makings: 'Materials', seeds: 'Seeds', medic: 'First aid', clothes: 'Clothes', tool: 'Tools', part: 'For your truck', gear: 'Camp and gear' } as Partial<Record<Sort, string>>)[k] ?? 'Camp and gear'];
}
const gunFacts = (id: GunId): [string, string][] => { const g = GUNS[id]; return [['Damage', g.pellets > 1 ? `${g.pellets} x ${g.damage}` : `${g.damage}`], ['Shots', `${g.magazine}`], ['Range', `${g.range} m`], ['Reload', `${g.reload} s`]]; };
const bladeFacts = (id: MeleeId): [string, string][] => { const m = MELEE[id]; return [['Damage', `${m.damage}`], ['Reach', `${m.reach} m`], ['Swing', `${m.seconds} s`]]; };
const isGunId = (id: string): id is GunId => (GUN_IDS as string[]).includes(id), isBlade = (id: string): id is MeleeId => (MELEE_IDS as string[]).includes(id);

function itemEntry(id: ItemId): Entry {
  const i = item(id), [tab, group] = placeOf(id), facts: [string, string][] = [], say = (k: string, v: string | false | undefined) => { if (v) facts.push([k, v]); };
  if (isGunId(id)) facts.push(...gunFacts(id)); if (isBlade(id)) facts.push(...bladeFacts(id));
  say('Food', i.feeds ? `${i.feeds}` : undefined); say('Drink', i.wets ? `${i.wets}` : undefined); say('Heals', i.heals ? `${i.heals}` : undefined); say('Energy', i.lifts ? `+${i.lifts}` : undefined); say('Makes you sick', i.ills ? hoursText(i.ills) : undefined);
  say('Keeps', i.keeps ? hoursText(i.keeps) : tab === 'food' && i.feeds ? 'Always' : undefined); const lb = pounds([{ id, n: 1 }]); say('Weight', lb >= 0.05 ? `${Math.round(lb * 10) / 10} lb` : undefined);
  const r = RECIPE_IDS.map((q) => RECIPES[q] as Recipe).find((q) => q.makes === id), m = MAKE_IDS.find((q) => MAKES[q].gives.id === id), mod = isMod(id) ? id : null, use = usedFor(id), does = r ? goodText(r) : '';
  if (mod) { const on = goesOn(mod), one = on[0], slot = one && SLOTS[one].find((s) => MODS[mod].slots.includes(s)), c = one && slot ? changes(one, slot, mod) : { better: [], worse: [] }; facts.unshift(['Place', SLOT_NAMES[MODS[mod].slots[0]]]); if (on.length) use.push(`Goes on: ${and(on.map((h) => link(h, small(isGunId(h) ? GUNS[h].name : MELEE[h].name))))}`); if (c.better.length) use.push(`Better: ${c.better.join(', ')}`); if (c.worse.length) use.push(`Worse: ${c.worse.join(', ')}`); }
  const get = [...madeBy(id), ...natural(id), ...foundIn(id)], where = (WHERE as Partial<Record<ItemId, string>>)[id]; if (where) get.push(where); if (NOTES[id]) get.push(NOTES[id]!); if (id === 'fish') get.push(`Stand at deep water with a ${link('rod', 'fishing rod')}`); if (id === 'hare') get.push(`Hunt a ${link('a-rabbit', 'rabbit')}, or catch one in a ${link('f-snare', 'snare')}`);
  return { id, name: i.name, tab, group, about: [r?.about ?? (m ? SAID[m].about : mod ? MODS[mod].about : ''), does && `${does}.`].filter(Boolean).join(' '), facts, get, use };
}

function pieceEntry(k: Kind): Entry {
  const skins = skinsOf(k), one = (sort: string) => skins.findIndex((s) => s.sort === sort), get = (['wood', 'stone', 'metal'] as const).flatMap((s) => { const m = one(s); return m < 0 ? [] : [`In ${s}: ${costs(costOf(k, m))}`]; });
  return { id: `b-${k}`, name: NAMES[k], tab: 'building', group: 'Pieces of a house', about: ABOUT[k], facts: [['Looks', `${skins.length}`]], get, use: [], ...(BUILDING ? {} : { off: true }) };
}
const DOES = { bed: 'Sleep here and save', stove: 'Cook here', clock: 'Tells the time', seat: 'Sit here', prep: 'Get food ready here', craft: 'Make things here' } as const;
function furnEntry(id: (typeof FURN_IDS)[number]): Entry {
  const q = furn(id), stand = STAND_IDS.find((s) => (s as string) === id), facts: [string, string][] = []; if (q.does) facts.push(['Use', DOES[q.does]]); if (q.holds) facts.push(['Holds', `${q.holds} kinds of things`]); if (q.cosy) facts.push(['Comfort', `Counts as ${COMFORTS[q.cosy]}`]); if (q.lamp) facts.push(['Light', q.lamp.wired ? 'Needs a generator' : 'Yes']);
  const s = stand ? STANDS[stand] as (typeof STANDS)[typeof stand] & { hand?: true; anywhere?: true } : null, where = q.found ? '' : s ? (s.hand ? 'By hand' : s.anywhere ? 'With a hammer, anywhere' : 'At a crafting table') : q.made ? 'With a hammer' : 'From the build menu';
  return { id: `f-${id}`, name: q.name, tab: 'building', group: byHand(id) ? 'Make it yourself' : q.page, about: s?.about ?? q.about, facts, get: q.found ? ['You find it, and carry it home'] : [`${where}: ${costs(q.cost) || 'nothing'}`], use: [], ...(madeNow(id) || q.found ? {} : { off: true }) };
}
/** What walls, roofs and floors can look like, on one page each. */
const looks = (id: string, name: string, about: string, all: readonly { name: string; tough?: number }[]): Entry => ({ id, name, tab: 'building', group: 'Looks', about, facts: [['How many', `${all.length}`]], get: [], use: [all.map((s) => s.name).join(', ')], ...(BUILDING ? {} : { off: true }) });

function animalEntry(k: (typeof ANIMALS)[number]): Entry {
  const n = NATURE[k], t = TEMPER[k], all = k === 'rabbit' ? [`Carry it home whole: ${named('hare')}`] : [`Cut it up with a hunting knife: ${and(cutsOf(k, 'hunting').map((s) => some(s.id, s.n)))}`];
  return { id: `a-${k}`, name: big(n.name), tab: 'nature', group: 'Animals', about: t ? 'It does not run from you. It faces you first, and then you have a moment to back away.' : 'It runs when it sees or hears you. Go slowly, and crouch.', facts: [['Health', `${n.health}`], ['Runs', `${Math.round(n.run * 2.237)} mph`], ...(t ? [['Hits for', `${t.bite}`] as [string, string]] : [])], get: [], use: all };
}
const cropEntry = (c: (typeof CROP_IDS)[number]): Entry => { const q = CROPS[c] as (typeof CROPS)[typeof c] & { again?: number; fiber?: number }; return { id: `p-${c}`, name: big(q.name), tab: 'nature', group: 'What you can grow', about: q.again ? 'Keeps bearing: you can pick it again and again.' : 'One harvest, and then you plant it again.', facts: [['Ripe after', hoursText(q.ripe)], ['You pick', `${q.food}`], ['Seeds back', `${q.seeds}`], ...(q.again ? [['Again after', hoursText(q.again)] as [string, string]] : [])], get: [`Plant ${named(seedOf(c))} in a ${link('f-planter_box', 'planter box')} outdoors, and water it. Fertilizer makes it faster`], use: [`Gives you ${named(c)}`] }; };
const wildEntry = (w: Wild): Entry => { const q = WILD[w]; return { id: `w-${w}`, name: WILD_NAMES[w] ?? ITEMS[q.id].name, tab: 'nature', group: 'What grows wild', about: w === 'baneberry' ? 'Not food. Its leaves have teeth, and every berry has a black dot. In a game it is good for one thing: bait.' : 'The same plant always grows in the same place, so a good spot is worth remembering.', facts: [['You pick', `${q.n}`], ['Back after', hoursText(q.back)]], get: [`Grows ${GROWS[w]}`], use: [`Gives you ${and([named(q.id), ...(q.more ? [named(q.more.id)] : [])])}${q.seed ? `, and now and then ${named(q.seed)}` : ''}`] }; };

const have = (): Entry[] => [
  ...ITEM_IDS.filter(shown).map(itemEntry),
  { id: 'pistol', name: GUNS.pistol.name, tab: 'weapons', group: 'Guns', about: 'Yours from the start.', facts: gunFacts('pistol'), get: ['You have it from the first day'], use: [] },
  ...KINDS.map(pieceEntry), looks('l-walls', 'Walls', 'What a wall can be made of.', WALLS), looks('l-roofs', 'Roofs', 'What a roof can be covered with.', COVERS), looks('l-floors', 'Floors', 'What a floor can be made of.', FLOORS), looks('l-paint', 'Paint', 'The color of a wall outside.', PAINTS), looks('l-inside', 'Inside walls', 'What the room sees of a wall.', LININGS),
  ...FURN_IDS.map(furnEntry), ...ANIMALS.map(animalEntry), ...CROP_IDS.map(cropEntry), ...WILD_IDS.map(wildEntry),
];
const same = (s: string) => s.toLowerCase().replace(/[^a-z]/g, '');
/** All of it: what is in the game, and then what is planned. */
export function entries(planned: readonly Planned[] = plans as Planned[]): Entry[] {
  const all = have(), names = new Set(all.map((e) => same(e.name)));
  return [...all, ...planned.filter((p) => !names.has(same(p.name))).map((p): Entry => ({ id: `n-${same(p.name)}`, name: p.name, tab: p.tab, group: p.group, about: p.about, facts: p.keeps ? [['Keeps', p.keeps]] : [], get: p.needs ? [p.needs] : [], use: p.does ? [p.does] : [], planned: true }))];
}
/** In the order they stand on the page. */
export const groupsOf = (all: readonly Entry[], tab: Tab): string[] => { const own = [...new Set(all.filter((e) => e.tab === tab).map((e) => e.group))], first = tab === 'building' ? (BUILDING ? ['Make it yourself', 'Pieces of a house', 'Looks', ...PAGES] : ['Make it yourself', ...PAGES, 'Pieces of a house', 'Looks']) : tab === 'food' ? ['Cooked', 'Keeps long', 'Mixes', 'To cook with', 'Meat and fish, raw', 'Fruit, vegetables and wild food', 'Out of a can or a bag', 'Drinks', 'Gone wrong'] : []; return [...first.filter((g) => own.includes(g)), ...own.filter((g) => !(first as readonly string[]).includes(g))]; };
/** A text in pieces: words, and links. */
export const pieces = (text: string): { text: string; to?: string }[] => text.split(/(\[\[[^\]]+\]\])/).filter(Boolean).map((t) => { const m = /^\[\[([^|]+)\|([^\]]+)\]\]$/.exec(t); return m ? { text: m[2], to: m[1] } : { text: t }; });
/** What fits what somebody typed, the names first. */
export function search(all: readonly Entry[], q: string, most = 60): Entry[] {
  const words = q.toLowerCase().split(/\s+/).filter(Boolean); if (!words.length) return [];
  const plain = (e: Entry) => [e.about, ...e.get, ...e.use, e.group].map((t) => pieces(t).map((p) => p.text).join('')).join(' ').toLowerCase(), score = (e: Entry) => { const n = e.name.toLowerCase(); return n === words.join(' ') ? -1 : words.every((w) => n.includes(w)) ? (n.startsWith(words[0]) ? 0 : 1) : words.every((w) => n.includes(w) || plain(e).includes(w)) ? 2 : 9; };
  return all.map((e) => ({ e, s: score(e) })).filter((x) => x.s < 9).sort((a, b) => a.s - b.s).slice(0, most).map((x) => x.e);
}
