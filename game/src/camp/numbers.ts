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
