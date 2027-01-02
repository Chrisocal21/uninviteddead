/** What is kept between visits: one save in this browser, made at a bedroll or a bed. Old saves always load: whatever is missing or makes no sense falls back to how a new game has it. */
import { isWood } from '../camp/circle';
import { WOOD } from '../camp/numbers';
import { CROPS, type CropId } from '../farm/garden';
import { GUN_IDS, HELD_IDS, type GunId, type HeldId } from '../gun/rules';
import { HAD } from '../loot/sawedoff';
import { fittedOf, gunWith, looseOf, type Fitted } from '../gun/parts';
import { firstLoads, gameOf, restow, type Game, type Stowed } from '../car/bed';
import { PARKED, type Pose } from '../car/car';
import { firstBoxes, tuck, type Place } from '../car/glovebox';
import { RACK, firstParts, partsOf, type Rig } from '../car/parts';
import type { Roll } from '../camp/bedroll';
import { CANDLE, GREASE, REST } from '../camp/numbers';
import { WAKES, type Wake } from '../camp/tent';
import { WAITING } from '../build/plans';
import { SITES, siteOf, type Site } from '../camp/site';
import { MANY as BOXES, written, type KeptBox } from '../camp/boxes';
import type { Fire } from '../camp/camping';
import { trunksOf, type Trunk } from '../camp/felling';
import { baitsOf, type Bait } from '../camp/bait';
import { FIT } from '../life/fit';
import { readMix } from '../camp/mix';
import { dishesOf, recipesOf, type Dish, type RecipeId } from '../camp/recipes';
import { whoOf, type Who } from '../friend/duo';
import { FIRST, keptOf, type Kept } from '../friend/companion';
import { doneOf, type GoalId } from '../life/goals';
import { OLDEST } from '../life/boards';
import type { KeptHomes } from '../life/homes';
import { tierOf } from '../life/raid';
import { levelOf, type Bag, type LevelId } from '../life/level';
import { BOARD, DOOR, FULL, type KeptWay } from '../world/ways';
import { pack as packed, unpack, type Worn } from '../build/pieces';
import { halfOf, placeOf, type PlaceId } from '../world/places';
import { generatorOf, type Generator } from '../life/power';
import { seenOf, type SeenAll } from '../menu/fog';
import { foundOf } from '../phone/found';
import { batteryOf } from '../phone/rules';
import { FURNISH, MOST, furn, keepThings, thingOf, type FurnId, type KeptThing } from '../build/furnish';
import { spaceOf, wornOf, type Worn as Carried } from '../loot/bags';
import { ITEMS, placesIn, type ItemId, type Stack } from '../loot/loot';
import { lasts } from '../loot/wear';
import { isWhole, type Kept as AsItWas } from '../loot/whole';

export type Spot = { x: number; z: number; yaw: number };
/** Where somebody stood, and how high: there can be more than one floor. No height in saves from before it was kept. */
export type Stood = Spot & { y?: number };
export type Save = {
  v: 1; /** How hard this playthrough is. */ level: LevelId; /** Bags you dropped when you died. */ bags: Bag[]; /** Game hours since midnight before the first day. */ hours: number; /** Where you slept: you start here, and wake up here. */ home: Stood; /** You have not slept anywhere yet: `home` is only where you began. */ unslept?: true; /** You began at the grocery store, as new games do. None in saves from before. */ store?: true; /** You both have your tarp and your sleeping bag. */ kitted?: true; /** The beds you slept in, the last one first: you choose one when you die. */ wakes?: Wake[]; /** The workbenches in town were put there. */ furnished?: true;
  health: number; /** A bad wound that nobody has seen to. */ wound?: true; food: number; water: number; energy: number; /** How much of the energy bar is red, from being up so long. */ tired?: number; pack: Stack[]; /** The bags on you, and what you have on. */ worn: Carried; held: HeldId; ammo: Record<GunId, number>; /** Saved since there is a pump shotgun to be found. */ pump?: true; /** And a hunting rifle. */ rifle?: true; /** And since the sawed-off is not yours from the start. */ saw?: true; /** What is on your weapons. None in saves from before there was anything to put on them. */ fitted?: Fitted;
  /** In the order the garden has them. */ beds: { wet: number; crop: CropId | null; grown: number; fed?: true }[];
  rolls: Roll[]; /** Campfires of your own. */ fires: Fire[]; /** What is cooking over a fire here. None in saves from before you could. */ dishes?: Dish[]; /** Trees you cut down that still lie there. None in saves from before they stayed. */ /** Poisoned bait you laid out, and how much of it is left. */ baits?: Bait[]; /** What you marked out out of the crafting menu, and the parts that are in it already. */ sites?: Site[]; trunks?: Trunk[]; /** Places looked through, and what was left there. */ looked: Record<string, Stack[]>; /** Trees and bushes picked, and the hour they have more. */ picked: Record<string, number>;
  /** Every El Cajon: where it stands and what is in its bed. */ cars: Car[]; /** Animals you laid down somewhere. */ laid: Laid[]; /** Your companion: where they are, how they are, and what you told them. */ friend: Kept; /** Which of the two you play. */ who: Who; /** Doors and windows of the houses made of the kit that are not as they were. */ houses: Worn; /** Doors you left another way than they were: is it open? */ doors: Record<string, boolean>; /** Boards, glass and broken doors. Empty in saves from before there were any. */ ways: Record<string, KeptWay>; /** The last big night you got through. */ stood: number; /** Places on your phone's map. Yours, not the world's. None in saves from before you had to find them. */ found?: string[]; /** What you have uncovered of the towns you do not know, for the big map. Yours as well. */ seen?: SeenAll; /** How many hordes you have cleared. */ tier: number; /** Houses of yours, and what you keep there. */ homes: KeptHomes; /** What you built, piece by piece. */ built: number[][]; /** Marked out, but not built yet. */ plans: number[][]; /** Your storage boxes, and what is in them. */ boxes: KeptBox[]; /** Furniture and whatever else you put somewhere. */ things: KeptThing[]; /** Hours you are still rested. */ rested: number; /** Hours of what else a good meal does. */ goods?: { full: number; warm: number; strong: number; awake?: number }; /** The recipes you know, once you have found one. */ recipes?: RecipeId[];
  /** Percent left in your phone. */ phone: number; /** Hours of being sick to go. */ sick: number; /** How fit you are, 0 to 100. */ fit: number; /** The goals you have reached. */ done: GoalId[]; /** How many hordes you got through alive. */ hordes: number; /** The number of this playthrough: what stands on the shelves of the shops hangs on it (`loot/shelves.ts`). None in saves from before it did. */ stocked?: number;
  /** The generator, and the place it is in. None in saves from before there was one: then it is where a new game has it. */ power?: Generator & { place: PlaceId };
  /** Where you are. */ place: PlaceId; /** The places you have been in and left, as you left them. */ away: Partial<Record<PlaceId, Left>>; /** You have only just come in by the road: here, in this one of the cars or on foot. */ at?: Stood & { car: number | null; mate: boolean; /** You did not come by the road: the game kept itself, before a horde or after it. Whether the truck was running. */ stay?: 'running' | 'still' };
};
/** What stays behind when you go to another place. `hours`: when you left. `home`: where you would wake up there, if anywhere. */
export type Left = Pick<Save, 'hours' | 'bags' | 'beds' | 'rolls' | 'fires' | 'dishes' | 'trunks' | 'baits' | 'looked' | 'picked' | 'cars' | 'laid' | 'doors' | 'ways' | 'homes' | 'built' | 'plans' | 'sites' | 'houses' | 'boxes' | 'things'> & { home: Spot | null };
/** `box`: what is in the glovebox. `wired`: you have started it without its key once, so it is quick from now on. */
export type Car = Pose & Rig & { bed: Stowed[]; box: Stack[]; wired: boolean };
/** What lies on a roof rack. */
export const ROOF: Place = { name: 'the roof rack', on: 'on', holds: RACK, fits: () => true };
export type Laid = Game & { x: number; y: number; z: number; yaw: number };

const KEY = 'uninvited-dead:save', BEFORE = `${KEY}:before`;
type Loose = Record<string, unknown>;
const bag = (v: unknown): Loose => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Loose) : {}), list = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const num = (v: unknown, or: number, lo: number, hi: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : or);
const has = <T extends object>(o: T, k: unknown): k is keyof T => typeof k === 'string' && Object.hasOwn(o, k);
/** Reads a spot, or null if it is not on the land of that place. */
const spotIn = (place: PlaceId) => (v: unknown): Spot | null => { const { x, z, yaw } = bag(v); return [x, z].every((n) => typeof n === 'number' && Math.abs(n) < halfOf(place)) ? { x: x as number, z: z as number, yaw: num(yaw, 0, -1e6, 1e6) } : null; };
const stoodIn = (place: PlaceId, v: unknown): Stood | null => { const p = spotIn(place)(v), { y } = bag(v); return p && typeof y === 'number' && Math.abs(y) < 3000 ? { ...p, y } : p; };
/** What is written on a box you carry whole, and whether the lamp was out. */
const asItWas = (id: string, v: unknown): { kept?: AsItWas } => { const good = lasts(id), worn = good === null ? 0 : Math.floor(num(bag(v).worn, 0, 0, good - 1)); const grease = good === null ? 0 : Math.floor(num(bag(v).grease, 0, 0, GREASE.blows)); if (!isWhole(id)) return worn || grease ? { kept: { ...(worn ? { worn } : {}), ...(grease ? { grease } : {}) } } : {}; const { label, off } = bag(v), wax = id === 'whole_candle' ? num(bag(v).wax, 0, 0, CANDLE.burns) : 0, says = typeof label === 'string' ? written(label) : ''; return says || off === true || wax ? { kept: { ...(wax ? { wax } : {}), ...(says ? { label: says } : {}), ...(off === true ? { off } : {}) } } : {}; };
/** Your pack, and the bags it is in. */
const kitOf = (pack: Stack[], worn: unknown) => ({ pack, worn: wornOf(worn, placesIn(pack)) });
const stacks = (v: unknown, /** It is yours, so it says which bag it is in. */ yours = false): Stack[] => list(v).flatMap((s) => { const { id, n, by, kept, mix } = bag(s), at = yours ? spaceOf(bag(s).in) : undefined, k = Math.floor(num(n, 0, 0, 999)); return has(ITEMS, id) && k > 0 ? [{ id: id as ItemId, n: k, ...(typeof by === 'number' && Number.isFinite(by) ? { by } : {}), ...asItWas(id, kept), ...readMix(mix), ...(at ? { in: at } : {}) }] : []; });

/** The El Cajons as a new game has them. */
export const newCars = (place: PlaceId = 'concrete'): Car[] => { if (place !== 'concrete') return []; const loads = firstLoads(), boxes = firstBoxes(), parts = firstParts(); return PARKED.map((p, i) => ({ ...p, bed: loads[i], box: boxes[i], wired: false, parts: parts[i], roof: [], hood: null })); };
/** The parts on a saved one, and what is on them. Saves from before there were any have what a new game has. */
function rigOf(c: Loose, i: number): Rig {
  const parts = c.parts === undefined ? firstParts()[i] ?? {} : partsOf(c.parts), roof: Stack[] = [];
  if (parts.roof) for (const k of stacks(c.roof)) tuck(roof, k, ROOF);
  return { parts, roof, hood: parts.hood ? gameOf(c.hood) : null };
}
/** Saves from when there was only one, parked where you started, have `car`: what was in it is now in the nearest one. */
function carsOf(s: Loose, place: PlaceId): Car[] {
  const spot = spotIn(place);
  if (Array.isArray(s.cars)) return s.cars.slice(0, 20).flatMap((c, i) => { const p = spot(c), { box, wired } = bag(c), kept: Stack[] = []; for (const k of Array.isArray(box) ? stacks(box) : firstBoxes()[i] ?? []) tuck(kept, k); return p ? [{ ...p, bed: restow(bag(c).bed, stacks), box: kept, wired: wired === true, ...rigOf(bag(c), i) }] : []; });
  const cars = newCars(place); if (cars.length && s.car !== undefined) cars[0].bed = restow(bag(s.car).bed, stacks);
  return cars;
}

/** What belongs to one place. */
const localOf = (s: Loose, place: PlaceId, half = halfOf(place), spot = spotIn(place)) => ({
  bags: list(s.bags).slice(0, 200).flatMap((b) => { const p = spot(b), y = bag(b).y, all = stacks(bag(b).stacks); return p && all.length && typeof y === 'number' && Number.isFinite(y) ? [{ x: p.x, y, z: p.z, stacks: all, ...(bag(b).spare === true ? { spare: true as const } : {}) }] : []; }),
  beds: list(s.beds).map((b) => { const { wet, crop, grown, fed } = bag(b), c = has(CROPS, crop) ? crop : null; return { wet: num(wet, 0, 0, 1), crop: c, grown: c ? num(grown, 0, 0, CROPS[c].ripe) : 0, ...(c && fed === true ? { fed: true as const } : {}) }; }),
  rolls: list(s.rolls).flatMap((r): Roll[] => { const p = spot(r), y = bag(r).y; return p && typeof y === 'number' && Number.isFinite(y) ? [{ ...p, y, ...(bag(r).cans === true ? { cans: true } : {}), ...(bag(r).bag === true ? { bag: true as const } : {}) }] : []; }),
  fires: list(s.fires).slice(0, 20).flatMap((f) => { const p = spot(f), { y, until, wood, cold } = bag(f); return p && [y, until].every((n) => typeof n === 'number' && Number.isFinite(n)) ? [{ x: p.x, y: y as number, z: p.z, until: until as number, ...(Array.isArray(wood) && wood.length ? { wood: wood.filter(isWood).slice(-WOOD.slots) } : {}), ...(cold === true ? { cold: true as const } : {}), ...(bag(f).grate === true ? { grate: true as const } : {}) }] : []; }),
  ...((all) => (all.length ? { dishes: all } : {}))(dishesOf(s.dishes)), ...((all) => (all.length ? { trunks: all } : {}))(trunksOf(s.trunks, half)), ...((all) => (all.length ? { baits: all } : {}))(baitsOf(s.baits, half)),
  looked: Object.fromEntries(Object.entries(bag(s.looked)).map(([k, v]) => [k, stacks(v)])),
  picked: Object.fromEntries(Object.entries(bag(s.picked)).filter((e): e is [string, number] => typeof e[1] === 'number' && Number.isFinite(e[1]))),
  doors: Object.fromEntries(Object.entries(bag(s.doors)).filter((e): e is [string, boolean] => typeof e[1] === 'boolean')),
  ways: Object.fromEntries(Object.entries(bag(s.ways)).map(([k, v]) => { const { boards, hurt, glass, broken, old } = bag(v), age = boards ? num(old, 0, 0, OLDEST) : 0; return [k, { ...(age ? { old: age } : {}), boards: Math.floor(num(boards, 0, 0, FULL)), hurt: num(hurt, 0, 0, Math.max(DOOR, BOARD) - 1), glass: glass === true, broken: broken === true }]; })),
  homes: Object.fromEntries(Object.entries(bag(s.homes)).slice(0, 200).map(([k, v]) => [k, stacks(v)])),
  built: packed(unpack(s.built, half)), plans: packed(unpack(s.plans, half)).slice(0, WAITING), ...((all) => (all.length ? { sites: all } : {}))(list(s.sites).slice(0, SITES).flatMap((v) => { const p = spot(v), q = p && siteOf({ ...bag(v), ...p }); return q ? [q] : []; })), houses: Object.fromEntries(Object.entries(bag(s.houses)).filter((e): e is [string, number[]] => Array.isArray(e[1]) && e[1].length === 3 && e[1].every((n) => typeof n === 'number' && Number.isFinite(n)))),
  boxes: list(s.boxes).slice(0, BOXES).flatMap((b): KeptBox[] => { const p = spot(b), { y, label, shut } = bag(b); return p && typeof y === 'number' && Number.isFinite(y) ? [{ ...p, y, label: typeof label === 'string' ? written(label) : '', stacks: stacks(bag(b).stacks), ...(shut === true ? { shut } : {}) }] : []; }),
  things: keepThings(list(s.things).slice(0, MOST).flatMap((t) => { const p = spot(t), { id, y, label, until, off, shut, more, rain, tight, dry, wax, soil, trap } = bag(t), m = bag(more); return p && has(FURNISH, id) && typeof y === 'number' && Number.isFinite(y) ? [thingOf(id as FurnId, { ...p, y }, furn(id as FurnId).holds && typeof label === 'string' ? written(label) : '', stacks(bag(t).stacks), num(until, 0, 0, 1e6), off === true, shut === true, { upkeep: stacks(m.upkeep), tools: stacks(m.tools), small: stacks(m.small), due: num(m.due, 0, -1, 1) }, { rain: num(rain, 0, 0, 1e3), tight: tight === true, dry, wax: num(wax, 0, 0, CANDLE.burns), soil, trap })] : []; })),
  cars: carsOf(s, place),
  laid: list(s.laid).flatMap((l) => { const p = spot(l), g = gameOf(l), y = bag(l).y; return p && g && typeof y === 'number' && Number.isFinite(y) ? [{ ...g, ...p, y }] : []; }),
});

/** A save from what was kept, or null if it is not one. Saves from before there was anywhere else to go are in Concrete. */
export function restore(kept: unknown): Save | null {
  const s = bag(kept), place = placeOf(s.place), home = stoodIn(place, s.home), power = generatorOf(s.power, halfOf(placeOf(bag(s.power).place)));
  if (!home || typeof s.hours !== 'number' || !Number.isFinite(s.hours) || s.hours < 0) return null;
  const stood = Math.floor(num(s.stood, 0, 0, 1e6)), ammo = bag(s.ammo), fitted = fittedOf(s.fitted), here = localOf(s, place), at = stoodIn(place, s.at), { car, mate, stay } = bag(s.at), in_ = typeof car === 'number' && Number.isInteger(car) && car >= 0 && car < here.cars.length ? car : null;
  const away = Object.fromEntries(Object.entries(bag(s.away)).flatMap(([k, v]) => (placeOf(k) === k && k !== place ? [[k, { ...localOf(bag(v), placeOf(k)), hours: num(bag(v).hours, s.hours as number, 0, s.hours as number), home: spotIn(placeOf(k))(bag(v).home) }]] : [])));
  return {
    v: 1, ...here, ...(s.saw === true ? {} : { picked: { ...here.picked, [HAD]: 1e9 } }), saw: true, place, away, ...(power ? { power: { ...power, place: placeOf(bag(s.power).place) } } : {}), ...(at ? { at: { ...at, car: in_, mate: in_ !== null && mate === true, ...(stay === 'running' || stay === 'still' ? { stay } : {}) } } : {}),
    level: levelOf(s.level), hours: s.hours, home, ...(s.unslept === true ? { unslept: true as const } : {}), ...(s.store === true ? { store: true as const } : {}), ...(s.kitted === true ? { kitted: true as const } : {}), ...((w) => (w.length ? { wakes: w } : {}))(list(s.wakes).slice(0, WAKES).flatMap((w): Wake[] => { const p = spotIn(place)(w), { y, on } = bag(w); return p && typeof y === 'number' && Number.isFinite(y) && has(REST, on) ? [{ ...p, y, on: on as Wake['on'] }] : []; })), ...(s.furnished === true ? { furnished: true as const } : {}), health: num(s.health, 100, 1, 100), ...(s.wound === true ? { wound: true as const } : {}), food: num(s.food, 80, 0, 100), water: num(s.water, 80, 0, 100), energy: num(s.energy, 100, 0, 100), ...(s.tired ? { tired: num(s.tired, 0, 0, 100) } : {}),
    ...kitOf([...(s.saw === true ? [] : [{ id: 'shotgun' as const, n: 1 }]), ...stacks(s.pack, true), ...looseOf(s.fitted)], s.worn), held: HELD_IDS.includes(s.held as HeldId) ? (s.held as HeldId) : 'pistol',
    ammo: Object.fromEntries(GUN_IDS.map((g) => [g, Math.floor(num(ammo[g], 0, 0, gunWith(g, fitted[g]).magazine))])) as Record<GunId, number>, ...(s.pump === true ? { pump: true as const } : {}), ...(s.rifle === true ? { rifle: true as const } : {}), ...(Object.keys(fitted).length ? { fitted } : {}),
    phone: batteryOf(s.phone), sick: num(s.sick, 0, 0, 24), fit: num(s.fit, FIT, 0, 100), rested: num(s.rested, 0, 0, 48), ...(s.goods ? { goods: { full: num(bag(s.goods).full, 0, 0, 48), warm: num(bag(s.goods).warm, 0, 0, 48), strong: num(bag(s.goods).strong, 0, 0, 48), awake: num(bag(s.goods).awake, 0, 0, 48) } } : {}), ...(Array.isArray(s.recipes) ? { recipes: recipesOf(s.recipes) } : {}), ...(Array.isArray(s.found) ? { found: foundOf(s.found) } : {}), ...(s.seen ? { seen: seenOf(s.seen) } : {}), ...(typeof s.stocked === 'number' && Number.isFinite(s.stocked) ? { stocked: Math.floor(num(s.stocked, 0, 0, 4294967295)) } : {}), done: doneOf(s.done), hordes: Math.floor(num(s.hordes, num(s.stood, 0, 0, 1e6) / 5, 0, 1e6)), stood, tier: Math.floor(num(s.tier, tierOf(stood), 0, 1e6)), who: whoOf(s.who), friend: keptOf(s.friend, FIRST, halfOf(place)),
  };
}

type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
const get = (store: Store, key: string): Save | null => { try { return restore(JSON.parse(store.getItem(key) ?? 'null')); } catch { return null; } };
/** The last save, or the one before it if that one is damaged. */
export const load = (store: Store): Save | null => get(store, KEY) ?? get(store, BEFORE);
/** False if the browser would not keep it. The save before this one is held on to. */
export function keep(store: Store, s: Save): boolean {
  try { const was = store.getItem(KEY); if (was && get(store, KEY)) store.setItem(BEFORE, was); store.setItem(KEY, JSON.stringify(s)); return true; } catch { return false; }
}
export function erase(store: Store): void { try { store.removeItem(KEY); store.removeItem(BEFORE); } catch { /* nothing was kept */ } }
