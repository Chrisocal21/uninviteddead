/** The day and what it asks of you: food, water, sleep, and how many of the dead are about. Pure rules. An hour here is a game hour: one real minute. */
import { GOOD_IDS, type Buff } from '../camp/recipes';
import { BODY, FIRST_DAY } from '../camp/numbers';
import { FIT, fitter, restsFit, runsFit } from './fit';

/** Hours from full to empty. */
export const FED = 30, WATERED = 20;
/** Energy: seconds of running from full to nothing, and of standing from nothing to full: about four minutes (Chris, Jan 1). A jump or a climb, and a swing, cost this much. */
export const RUNS = 170, RESTS = 240, /** Sitting you get it back so much faster. */ SITS = 2, LEAP = 2.5, SWUNG = 1.5, KICKED = 4;
/** Out of breath, you cannot run again until you have this much back. */
export const BREATH = 6;
/** Rested, running costs you this much of what it does otherwise, and you heal this many times as fast. */
export const RESTED = { runs: 0.7, mends: 1.5 };
/** What lifts you works half as well again within so many hours. Awake from coffee you tire this much slower, and after an energy drink this much faster. */
export const SUGAR = 3, AWAKE = 0.65, DRAINED = 1.6;
/** Warm from the inside, you heal this many times as fast, and begin to after so long (s). Strong, a blow does this much more. */
export const WARM = { mends: 2, waits: 2 }, STRONG = 1.35;
/** Asleep you need this much of what you need awake. */
const ASLEEP = 0.4;
/** Where you sit: how much it gives back is in `camp/numbers.ts`. */
export type Sits = keyof typeof BODY.sits;
/** How fast you get hungry, thirsty and tired at this hour since the game began: slower on the first day. */
export const firstDay = (hours: number) => { const { slower, until, over } = FIRST_DAY; return hours <= until ? slower : hours >= until + over ? 1 : slower + ((1 - slower) * (hours - until)) / over; };
export class Needs {
  /** The red end of the energy bar, 0 to 100: you were up so long that energy does not go that high until you rest. */
  tired = 0; /** How much of it you won back by sitting since you slept. */ private won = 0; /** Where you sit right now. */ private seat: Sits | null = null;
  /** How fast all of it goes: slower on the first day (`firstDay`). */
  pace = 1;
  /** What a soda still takes back: in so many hours, so much. */
  private crash = { after: 0, costs: 0 };
  get top() { return 100 - this.tired; }
  /** You slept: so much of the red is left. */
  slept(left: number = BODY.bed) { this.tired *= left; this.won = 0; this.energy = this.top; this.winded = false; }
  /** You slept a few hours, and not the night. */
  napped(hours: number) { this.tired = Math.max(0, this.tired - hours * BODY.nap); this.spend(-hours * 11); this.winded = false; }
  /** 0 to 100. */
  food = 80; water = 80; energy = 100;
  /** Ran until nothing was left, and still getting your breath back. */
  winded = false;
  /** Hours of being sick still to go, from bad water: you thirst twice as fast, tire easily and hardly heal. */
  sick = 0;
  /** How fit you are, 0 to 100 (`fit.ts`), and how long you ran since it was last looked at (s). */
  fit: number = FIT; private ran = 0;
  /** Hours you are still rested, after a night somewhere good or a good meal: running takes less out of you and you heal faster. */
  rested = 0;
  /** Hours of what else a good meal does (`GOODS` in `camp/recipes.ts`): you do not get hungry, you heal sooner and faster, your blows land harder. */
  full = 0; warm = 0; strong = 0; awake = 0;
  /** Hours until something sweet works fully again, and how long you still tire faster after an energy drink. */
  sugar = 0; drained = 0;
  /** A meal like that. A second one does not add up: the longer one counts. */
  good({ what, hours }: Buff) { this[what] = Math.max(this[what], hours); }
  /** `dt` seconds go by, running or not. Hungry or thirsty, you get your breath back at half the rate. */
  breathe(dt: number, running: boolean, sits: Sits | null = null) { this.seat = running ? null : sits; if (running) this.ran += dt; this.spend(running ? ((dt * 100) / RUNS) * this.pace * (this.rested ? RESTED.runs : 1) * (this.awake ? AWAKE : 1) * (this.drained ? DRAINED : 1) * runsFit(this.fit) : ((-dt * 100 * (sits ? SITS : 1)) / RESTS / (Math.min(this.food, this.water) < 20 || this.sick ? 2 : 1)) * restsFit(this.fit)); }
  spend(n: number) { this.energy = Math.min(this.top, Math.max(0, this.energy - n)); if (this.energy <= 0) this.winded = true; else if (this.energy >= BREATH) this.winded = false; }
  /** So many hours go by. True if what you drank lets you down just now. */
  pass(hours: number, asleep = false): boolean {
    const h = Math.max(0, hours); if (!asleep) { if (this.seat) { const back = Math.min(h * BODY.sits[this.seat], this.tired, BODY.wins - this.won); this.tired -= back; this.won += back; } else this.tired = Math.min(Math.max(BODY.most, this.tired), this.tired + h * BODY.tires * this.pace); }
    this.spend(0); this.go(h, asleep); const { crash } = this; if (!crash.costs || (crash.after -= h) > 0) return false;
    this.spend(Math.min(crash.costs, Math.max(0, this.energy - BREATH))); crash.costs = 0; return !asleep;
  }
  private go(hours: number, asleep: boolean) { this.fit = fitter(this.fit, { hours: Math.max(0, hours), food: this.food, water: this.water, sick: this.sick > 0, ran: this.ran, asleep }); this.ran = 0; const k = Math.max(0, hours) * 100 * (asleep ? ASLEEP : 1) * this.pace; this.food = Math.max(0, this.food - (k * Math.max(0, 1 - this.full / Math.max(1e-9, hours))) / FED); this.water = Math.max(0, this.water - (k + Math.min(this.sick, Math.max(0, hours)) * 100 * (asleep ? ASLEEP : 1)) / WATERED); this.sick = Math.max(0, this.sick - Math.max(0, hours)); for (const w of [...GOOD_IDS, 'sugar', 'drained'] as const) this[w] = Math.max(0, this[w] - Math.max(0, hours)); }
  take(what: { feeds?: number; wets?: number; lifts?: number; drains?: number; crash?: { after: number; costs: number } }) { if (what.crash) { const { crash } = this; if (!crash.costs) crash.after = what.crash.after; crash.costs += what.crash.costs; } if (what.lifts) { this.spend(-what.lifts * (this.sugar ? 0.5 : 1)); this.sugar = SUGAR; } this.drained = Math.max(this.drained, what.drains ?? 0); this.food = Math.min(100, this.food + (what.feeds ?? 0)); this.water = Math.min(100, this.water + (what.wets ?? 0)); }
  /** You throw up: what was in you is gone, and it takes it out of you. */
  heave() { this.food = Math.max(0, this.food - HEAVES.food); this.water = Math.max(0, this.water - HEAVES.water); this.spend(Math.min(HEAVES.energy, this.energy - BREATH)); this.fit = Math.max(0, this.fit - HEAVES.fit); this.full = 0; }
  /** Health a second when nothing has hurt you for a while: slow when you are low on either, and below nothing when you have run out. */
  get mends() { const least = Math.min(this.food, this.water); return least <= 0 ? -0.5 : (least < 20 || this.sick ? 3 : 12) * (this.rested ? RESTED.mends : 1) * (this.warm ? WARM.mends : 1); }
  /** How long nothing may have hurt you before you begin to heal (s). */
  get waits() { return this.warm ? WARM.waits : 5; }
}
/** What throwing up costs you, out of 100. */
export const HEAVES = { food: 16, water: 14, energy: 35, fit: 1.5 } as const;
/** When you are sick you throw up now and then: the first time soon, then after so many game hours. `rnd`: 0 to 1. */
export const FIRST_HEAVE = 0.35, heavesIn = (rnd: number) => 1 + 1.6 * rnd;
/** Straight from the river: how likely it makes you sick, and for how long (game hours). Boiled, it never does. */
export const FOUL = 0.3, ILL = 5;
export const isNight = (hour: number) => hour >= NIGHTFALL || hour < DAWN;
/** Hours until it changes: to nightfall by day, to first light by night. An hour is a real minute, so this reads as minutes and seconds too. */
export const NIGHTFALL = 20.5, DAWN = 4.75;
export const turn = (hour: number) => { const night = isNight(hour); return { night, left: ((night ? DAWN : NIGHTFALL) - hour + 24) % 24 }; };
/** 5.5 is 5:30. Rounded up, so it only says 0:00 once it is over. */
export const leftText = (left: number) => { const m = Math.ceil(left * 60 - 1e-6); return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`; };
/** When you may lie down, and when you get up. */
export const sleepy = (hour: number) => hour >= 19 || hour < 4.75;
export const MORNING = 6;
/** How many of the dead are about, and how many of those run. Every night is a little worse than the last. `day` counts from 1. */
export const MOST = 12;
export const crowd = (hour: number, day: number) => (isNight(hour) ? Math.min(MOST, 7 + day) : 5);
/** How many are about on one level of play: never more than the level's own ceiling, or than the horde can draw. */
export const crowdOn = (hour: number, day: number, l: { dead: number; most: number }) => Math.min(MOST, l.most, Math.round(crowd(hour, day) * l.dead));
export const runners = (hour: number, day: number) => (isNight(hour) ? Math.min(0.6, 0.3 + 0.05 * day) : 0.12);
/** 14.5 is 14:30. */
export const clockText = (hour: number) => { const m = Math.floor(hour * 60 + 1e-6) % 1440; return [Math.floor(m / 60), m % 60].map((n) => String(n).padStart(2, '0')).join(':'); };
