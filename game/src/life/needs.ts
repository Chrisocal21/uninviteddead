/** The day and what it asks of you: food, water, sleep, and how many of the dead are about. Pure rules. An hour here is a game hour: one real minute. */
/** Hours from full to empty. */
export const FED = 30, WATERED = 20;
/** Asleep you need this much of what you need awake. */
const ASLEEP = 0.4;
export class Needs {
  /** 0 to 100. */
  food = 80; water = 80;
  pass(hours: number, asleep = false) { const k = Math.max(0, hours) * 100 * (asleep ? ASLEEP : 1); this.food = Math.max(0, this.food - k / FED); this.water = Math.max(0, this.water - k / WATERED); }
  take(what: { feeds?: number; wets?: number }) { this.food = Math.min(100, this.food + (what.feeds ?? 0)); this.water = Math.min(100, this.water + (what.wets ?? 0)); }
  /** Health a second when nothing has hurt you for a while: slow when you are low on either, and below nothing when you have run out. */
  get mends() { const least = Math.min(this.food, this.water); return least <= 0 ? -0.5 : least < 20 ? 3 : 12; }
}
export const isNight = (hour: number) => hour >= 20.5 || hour < 4.75;
/** When you may lie down, and when you get up. */
export const sleepy = (hour: number) => hour >= 19 || hour < 4.75;
export const MORNING = 6;
/** How many of the dead are about, and how many of those run. Every night is a little worse than the last. `day` counts from 1. */
export const MOST = 12;
export const crowd = (hour: number, day: number) => (isNight(hour) ? Math.min(MOST, 7 + day) : 5);
export const runners = (hour: number, day: number) => (isNight(hour) ? Math.min(0.6, 0.3 + 0.05 * day) : 0.12);
/** 14.5 is 2:30 pm. */
export const clockText = (hour: number) => { const m = Math.floor(hour * 60 + 1e-6) % 1440, h = Math.floor(m / 60); return `${h % 12 || 12}:${String(m % 60).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`; };
