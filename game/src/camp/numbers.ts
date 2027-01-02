/**
 * Every number of camp living, in one place, for tuning (docs/CAMP_AND_CRAFTING.md). Change one here and the whole game follows.
 * An hour is an hour on the game's clock: one real minute while you play.
 */

/** How you tire over a day. The energy bar goes from 0 to 100, and its right end turns red while you are up: energy never climbs into the red. */
export const BODY = {
  /** How much of the bar turns red in each hour on your feet, and the most that ever does. */ tires: 4, most: 65,
  /** How much of the red goes again in each hour you sit: by a burning fire, on anything else, in a car. And the most you win back that way until you sleep. */ sits: { fire: 12, chair: 7, car: 3 }, wins: 20,
  /** How near a burning fire you sit by it (m). */ near: 3.2,
  /** What is left of the red after a night in a bed, and after one on a bedroll: half the rest. */ bed: 0, roll: 0.5,
  /** How much of the red goes in each hour asleep, when you are woken up early or lie down for just an hour. */ nap: 9,
} as const;
/** The first day is easier: you get hungry, thirsty and tired this much slower until so many hours after the start of it, and then it goes over into the usual by and by. */
export const FIRST_DAY = { slower: 0.5, until: 24, over: 6 } as const;
/** A soda: about half the thirst of a bottle of water, a little energy at once, and after so many hours a crash that costs more than it gave. */
export const SODA = { wets: 25, feeds: 6, lifts: 12, crash: { after: 1.5, costs: 22 } } as const;
/** A campfire: how many pieces of wood fit on it, and for how many hours each burns. */
export const WOOD = { slots: 4, burns: { branch: 1.5, log: 4 }, /** A piece that is at least this much of itself yet comes back into your pack when you take the wood out. */ whole: 0.6 } as const;
/** The circle round it that is your camp (m): while it burns, and while only the coals are left. And how many hours the coals last after the flames. */
export const CIRCLE = { burns: 8, coals: 4.5, lasts: 12 } as const;
/** A big fire at night: with so many pieces of wood on it, it draws whoever wanders within so many metres, one look every so many seconds, and each of them only now and then. */
export const DRAWS = { wood: 3, far: 55, every: 20, each: 0.25 } as const;
/** What you make with nothing but your hands: what goes in. */
export const BY_HAND = { rope: { fiber: 3 }, roll: { fiber: 6, rope: 4 }, rough: { rag: 2 }, stone: { branch: 1, stones: 1, rope: 2 } } as const;
/** Rags out of one piece of clothing, and how much health a bandage tied out of them gives back. A proper one gives 35. */
export const RAGS = { each: 2, heals: 18 } as const;
/** What a tool does to a tree: how many blows it takes, against a hatchet, and how much of the wood you get out of it. */
export const ON_WOOD = { hatchet: { blows: 1, share: 1 }, fireaxe: { blows: 0.65, share: 1 }, stoneaxe: { blows: 1.6, share: 0.6 } } as const;
/** What a pickaxe does to a rock: stones for each blow. And how many there are in one that is so thick (m, from its middle): from the smallest to the biggest. */
export const ON_ROCK = { each: 2, least: 6, most: 50, small: 0.2, big: 1.35 } as const;
/** How many blows what is made of stone is good for. */
export const LASTS = { stoneaxe: 70, pickaxe: 80 } as const;
