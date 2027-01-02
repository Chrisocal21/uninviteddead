/**
 * Every number of camp living, in one place, for tuning (docs/CAMP_AND_CRAFTING.md). Change one here and the whole game follows.
 * An hour is an hour on the game's clock: one real minute while you play.
 */

/** How you tire over a day. The energy bar goes from 0 to 100, and its right end turns red while you are up: energy never climbs into the red. */
export const BODY = {
  /** How much of the bar turns red in each hour on your feet, and the most that ever does. */ tires: 4, most: 65,
  /** How much of the red goes again in each hour you sit: by a burning fire, on anything else, in a car. And the most you win back that way until you sleep. */ sits: { fire: 12, chair: 7, car: 3 }, wins: 20,
  /** How near a burning fire you sit by it (m). */ near: 3.2,
  /** How much of the red goes in each hour asleep, when you are woken up early or lie down for just an hour. */ nap: 9,
} as const;
/** How much rest a night gives you, of all there is: in a real bed, in your own sleeping bag, on a makeshift bedroll, and on the bare ground. */
export const REST = { bed: 1, bag: 0.75, roll: 0.5, ground: 0.25 } as const;
/** A tent for two. The tarps are yours and your companion's, so what you look for is the sticks and the rope. */
export const TENT = { branch: 10, rope: 4, tarp: 2 } as const;
/** The first day is easier: you get hungry, thirsty and tired this much slower until so many hours after the start of it, and then it goes over into the usual by and by. */
export const FIRST_DAY = { slower: 0.5, until: 24, over: 6 } as const;
/** A soda: about half the thirst of a bottle of water, a little energy at once, and after so many hours a crash that costs more than it gave. */
export const SODA = { wets: 25, feeds: 6, lifts: 12, crash: { after: 1.5, costs: 22 } } as const;
/** A campfire: how many pieces of wood fit on it, and for how many hours each burns. */
export const WOOD = { slots: 4, burns: { branch: 1.5, drywood: 3, log: 4 }, /** A piece that is at least this much of itself yet comes back into your pack when you take the wood out. */ whole: 0.6 } as const;
/** How many hours the coals last after the flames. */
export const COALS = { lasts: 12 } as const;
/**
 * The ring that is your camp. These can be moved in the Mods menu, and go back to what stands here.
 * `open`, `coals`: how far across it is round a fire in the open, while it burns and on the coals. `yard`: how much room it leaves round a house (m), if the fire is in its yard.
 * `bench`: how far across it is with a workbench. `days`: for how many days one load keeps a place up.
 */
export const RING = { open: 16, coals: 9, yard: 1.4, bench: 40, days: 5 };
/** What each can be set to: least, most and by how much, and what it is called. */
export const RING_ROWS = {
  open: [6, 40, 1, 'Ring round a campfire', 'm across'], coals: [4, 30, 1, 'Ring on the coals', 'm across'], yard: [0, 6, 0.2, 'Room round a house', 'm'], bench: [20, 80, 2, 'Ring of a workbench', 'm across'], days: [1, 20, 1, 'One load of upkeep lasts', 'days'],
} as const satisfies Record<keyof typeof RING, readonly [number, number, number, string, string]>;
/**
 * Keeping a home up. `share`: how much of what it is built of one load is. `house`: what a house that stood there before counts as, for each square metre of ground.
 * `bad`: after so many days without, it is as bad as it gets, and `least`: that much of it is left then. `mends`: how much of it gets better in a day that is paid for.
 */
export const KEEPS = { share: 0.1, house: { plank: 0.4, nails: 0.6 }, bad: 14, least: 0.35, mends: 0.25 } as const;
/** A fire this near a house (m) is in its yard. What is wider than this (m across) is no home, and the ring stays round the fire. */
export const YARD = 6, WIDEST = 30;
/** A big fire at night: with so many pieces of wood on it, it draws whoever wanders within so many metres, one look every so many seconds, and each of them only now and then. */
export const DRAWS = { wood: 3, far: 55, every: 20, each: 0.25 } as const;
/** What you make with nothing but your hands: what goes in. */
export const BY_HAND = { rope: { fiber: 3 }, roll: { fiber: 6, rope: 4 }, rough: { rag: 2 }, yarrowWrap: { rag: 1, yarrow: 1 }, salad: { lettuce: 1, tomato: 1, onion: 1 }, stone: { branch: 1, stones: 1, rope: 2 } } as const;
/** Rags out of one piece of clothing, and how much health a bandage tied out of them gives back. A proper one gives 35. */
export const RAGS = { each: 2, heals: 18 } as const;
/** What a rag with yarrow on it heals: more than a rough bandage, less than a clean one (35). */
export const YARROW = { heals: 26 } as const;
/** What a tool does to a tree: how many blows it takes, against a hatchet, and how much of the wood you get out of it. */
export const ON_WOOD = { hatchet: { blows: 1, share: 1 }, fireaxe: { blows: 0.65, share: 1 }, stoneaxe: { blows: 1.6, share: 0.6 } } as const;
/** What a pickaxe does to a rock: stones for each blow. And how many there are in one that is so thick (m, from its middle): from the smallest to the biggest. */
export const ON_ROCK = { each: 2, least: 6, most: 50, small: 0.2, big: 1.35 } as const;
/** How many blows what is made of stone is good for. */
export const LASTS = { stoneaxe: 70, pickaxe: 80 } as const;
/** Tallow on a blade: for so many blows it wears half as fast. */
export const GREASE = { blows: 40 } as const;
/** A candle: how many game hours it burns. Put out, it keeps what is left. */
export const CANDLE = { burns: 10 } as const;
/** The rain barrel: how many bottles it holds, how many hours of hard rain fill it at the edge of a roof, and how much of that reaches it under the open sky. */
export const RAIN = { holds: 20, /** Until somebody seals it with pitch. */ leaky: 12, hours: 5, open: 0.25 } as const;
/** A planter box of your own, and what is left of it when you take it apart. A guess. */
export const PLANTER = { needs: { plank: 6, nails: 8 }, back: { plank: 4 } } as const;
/** The drying rack: how many things hang on it, and how many times faster they dry beside a fire. */
export const DRYING = { hooks: 8, fire: 2, /** How close that fire has to be (m). */ near: 3.5 } as const;
/**
 * Cutting up an animal. `takes`: seconds with the hunting knife. `with`: what each blade does to that, and to how much meat comes off it: under 1 is quicker, over 1 is more.
 * `parts`: what comes off whole, whatever you cut it with. `steaks`: how many of those, with the hunting knife; `extra` is what each blade does to that. An animal without `steaks` gives plain meat.
 * `hide`, `fat`, `bones`: what else there is to get.
 */
export const CUTTING = {
  takes: { deer: 7, rabbit: 2.4, boar: 7, bear: 11 }, hide: { deer: 1, rabbit: 0, boar: 1, bear: 1 }, fat: { deer: 1, rabbit: 0, boar: 2, bear: 5 }, bones: { deer: 3, rabbit: 1, boar: 3, bear: 5 },
  parts: { deer: { leg: 2, ribs: 2 }, rabbit: { rabbit: 1, pelt: 1 } }, steaks: { deer: 2 },
  with: { knife: { slow: 0.55, more: 1.25, extra: 1 }, hunting: { slow: 1, more: 1, extra: 0 }, stone: { slow: 1.3, more: 0.75, extra: -1 }, hatchet: { slow: 1.35, more: 0.75, extra: -1 }, fireaxe: { slow: 1.35, more: 0.75, extra: -1 }, stoneaxe: { slow: 1.5, more: 0.75, extra: -1 } },
} as const;
/**
 * The big pieces of an animal. `steaks`, `bones`: what you get when you cut one up further. `roasts`: seconds over the fire until it is done. `helpings`: how often a roast leg feeds you.
 * `dries`: hours on the drying rack, and how much dried meat that is. `pelts`: so many dried ones are worth one rawhide.
 */
export const PIECES = {
  leg: { steaks: 3, bones: 0, roasts: 120, helpings: 4, dries: 20, dried: 3 }, ribs: { steaks: 1, bones: 1, roasts: 50, helpings: 1, dries: 10, dried: 1 }, rabbit: { steaks: 1, bones: 1, roasts: 45, helpings: 1, dries: 10, dried: 1 }, pelt: { dries: 24 }, pelts: 2,
} as const;
/**
 * A deer you hit but did not bring down. `runs`: how far it gets (m, from and to). `steps`: how far one hit in the heart or the lungs gets before it drops. `again`: how far it gets when you come running at it (`fright`, m).
 * `speed`: how fast it runs, and `tired` for the last `tires` metres (m/s). `every`: from one spot of blood to the next (m). `dies`: game hours until it does if nobody comes. `dries`: game hours until the spots are gone.
 * `near`: how close you crouch by a spot to see the next (m), and `first`: how close to where you hit it for the first one. `shows`: how long it stays once you stand up again (s).
 */
export const HURT = { runs: [80, 150], steps: [4, 9], again: [30, 40], fright: 15, speed: 6.5, tired: 2.2, tires: 16, every: [3, 5], dies: 2, dries: 24, near: 1.9, first: 9, shows: 4, finish: 0.9 } as const;
/**
 * A snare. `needs`: what goes in. `hours`: after so long there is a rabbit in it or not: `good` is how likely close to where rabbits eat or to their way to cover (`near`, m), `poor` further off than `far`.
 * `spoils`: a rabbit left in it goes bad after so many hours, and from `safe` hours on something may be there first (`robbed`, each hour). `wears`: so many rabbits and the rope is worn through.
 * `camp`: your companion looks after those this close to your drying rack (m).
 */
export const SNARE = { needs: { branch: 2, rope: 1 }, hours: 12, good: 0.5, poor: 0.1, near: 8, far: 45, spoils: 24, safe: 8, robbed: 0.03, wears: 4, camp: 60 } as const;
/** Food for roughing it, and what you make it out of: how long each keeps (game hours), what it gives back, and what one weighs (lb). What has no `keeps` never goes bad. */
const DAY = 24;
export const FOODS = {
  fat: { keeps: 2 * DAY, lb: 0.5 }, tallow: { keeps: 30 * DAY, lb: 0.4 }, salt: { lb: 0.1 }, saltBlock: { lb: 4 }, pepper: { lb: 0.1 }, dryVeg: { keeps: 14 * DAY, feeds: 6, lb: 0.1 }, dryBerries: { keeps: 14 * DAY, feeds: 7, lb: 0.1 }, dryCorn: { keeps: 30 * DAY, lb: 0.3 }, cornmeal: { keeps: 30 * DAY, lb: 0.3 }, firTips: { keeps: 3 * DAY, lb: 0.1 },
  campSalt: { lb: 0.1 }, stewMix: { keeps: 21 * DAY, lb: 0.4 }, sausage: { keeps: 2 * DAY, lb: 0.5 }, friedSausage: { keeps: 3 * DAY, feeds: 42, lb: 0.5 },
  pemmican: { keeps: 45 * DAY, feeds: 55, lb: 0.3 }, salted: { keeps: 2 * DAY, lb: 0.5 }, saltJerky: { keeps: 14 * DAY, feeds: 30, lb: 0.5 }, drySausage: { keeps: 14 * DAY, feeds: 38, lb: 0.4 }, hardtack: { keeps: 60 * DAY, feeds: 14, lb: 0.2 }, parched: { keeps: 21 * DAY, feeds: 12, lb: 0.2 }, trailMix: { keeps: 14 * DAY, feeds: 22, lb: 0.3 },
  boneBroth: { keeps: 3 * DAY, feeds: 26, wets: 45, lb: 2 }, rabbitStew: { keeps: 3 * DAY, feeds: 100, wets: 20, lb: 2 }, jerkySoup: { keeps: 3 * DAY, feeds: 54, wets: 35, lb: 2 }, campBeans: { keeps: 3 * DAY, feeds: 88, wets: 8, lb: 2 }, mush: { keeps: 2 * DAY, feeds: 42, wets: 12, lb: 1.5 }, cornCakes: { keeps: 3 * DAY, feeds: 46, lb: 1 }, friedTrout: { keeps: 3 * DAY, feeds: 64, lb: 1.5 }, panBread: { keeps: 4 * DAY, feeds: 38, lb: 0.5 }, sausagePotatoes: { keeps: 3 * DAY, feeds: 84, lb: 1.5 }, firTea: { feeds: 12, wets: 52, lb: 1 },
} as const;
/** How long each hangs on the drying rack (hours). */
export const DRIED = { veg: 10, berries: 12, corn: 14, salted: 8, sausage: 24 } as const;
/** What you mix: how many it makes. */
export const MIXES = { campSalt: 4, stewMix: 2, sausage: 2, pemmican: 2, hardtack: 2 } as const;
/** What food that is put together and not cooked does for you (game hours). */
export const COLD = { pemmican: { full: 8, strong: 4 }, drySausage: { strong: 5 }, trailMix: { awake: 5 } } as const;
/** What goes into a dish on top, and what that does. With `what`: that as well, for so many hours. Without: what the dish does lasts so much longer, and one that did nothing keeps you full that long. */
export const EXTRA = { salt: { what: 'warm', hours: 3 }, tallow: { hours: 1 }, broth: { hours: 2 }, hardtack: { what: 'full', hours: 2 }, onion: { hours: 1 }, berries: { hours: 1 } } as const satisfies Record<string, { what?: 'warm' | 'full'; hours: number }>;
/** So much salt comes off a block. */
export const SALT = { block: 20 } as const;
/** Fir tips: how many off one tree, after how many hours there are more, and how thick the trunk of a young one is at most (m). */
export const FIR = { tips: 3, back: 48, young: 0.3, /** So much sooner you are well again after a mug of the tea (game hours). */ eases: 3 } as const;
/** What your companion does by themselves near you. */
export const HELPS = {
  /** An animal you shot is left to you for so long (s), and longer while you stand beside it. */ leaves: 6, beside: 20,
  /** They look for it, for a rack and for what you marked out this near them (m). */ near: 30,
  /** The most logs they get you for planks at one time: the sawing is yours. */ logs: 6,
} as const;
