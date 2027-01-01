/** The big nights: every fifth night they all come for you, wherever you are. Pure rules. */
import { DAWN, NIGHTFALL, sleepy } from './needs';
export const EVERY = 5;
/** The day on which the night that is on now began, or the coming one's by day. */
export const nightOf = (hours: number) => Math.floor((hours - DAWN) / 24) + 1;
export const isBig = (night: number) => night > 0 && night % EVERY === 0;
/** How many come. `tier`: how many hordes you have cleared. Only getting through one does not make the next one bigger. */
export const sizeOf = (tier: number) => 14 + 4 * tier;
/** For saves from before clears were counted: as if every one you got through was a clear, so the next is as big as it was going to be. */
export const tierOf = (stood: number) => Math.floor(stood / EVERY);
/** Nights until the next, 0 for tonight. */
export const until = (night: number) => (EVERY - (night % EVERY)) % EVERY;
export const warning = (night: number) => ['The horde comes tonight', 'The horde comes tomorrow night'][until(night)] ?? '';
/** Hours until the dark of the next big night, if that is within a day, or null. 0: it is on. `stood`: the last one you got through. */
export function hoursTo(hours: number, stood: number): number | null {
  const n = nightOf(hours), nights = until(n); if (nights === 0 && n <= stood) return null;
  const left = (n + nights - 1) * 24 + NIGHTFALL - hours; return left > 24 ? null : Math.max(0, left);
}
/** The same however far off it is: what the clock on the screen counts down. */
export function clockTo(hours: number, stood: number): number {
  const n = nightOf(hours), nights = until(n) || (n <= stood ? EVERY : 0); return Math.max(0, (n + nights - 1) * 24 + NIGHTFALL - hours);
}
/** An hour here is a real minute, so this reads as hours, minutes and seconds too. */
export const clockLeft = (left: number) => { const s = Math.ceil(left * 60 - 1e-6), m = Math.floor(s / 60), two = (n: number) => String(n).padStart(2, '0'); return m >= 60 ? `${Math.floor(m / 60)}:${two(m % 60)}:${two(s % 60)}` : `${m}:${two(s % 60)}`; };
const dark = (hour: number) => hour >= NIGHTFALL || hour < DAWN;

export class Raid {
  /** Still to turn up, and whether it is going on. */
  coming = 0; on = false;
  /** `stood`: the last big night you got through. */
  constructor(public stood = 0, /** How big they are, against usual. */ public big = 1, /** How many you have cleared. */ public tier = 0) {}
  /** So many of them turned up. */
  came(n = 1) { this.coming -= n; }
  /** So many of them lost you, still on their feet: they will be back. Running away is not a clear. */
  lost(n = 1) { if (this.on) this.coming += n; }
  /** You cannot sleep before it, nor through it. */
  waits(hours: number) { const n = nightOf(hours); return isBig(n) && n > this.stood && sleepy(((hours % 24) + 24) % 24); }
  /** What just happened, if anything did. `standing`: how many are about. */
  update(hours: number, standing: number): 'starts' | 'cleared' | 'dawn' | null {
    const n = nightOf(hours), hour = ((hours % 24) + 24) % 24;
    if (this.on) {
      if (n > this.night) { this.end(); return 'dawn'; }
      if (this.coming <= 0 && standing === 0) { this.end(); this.tier++; return 'cleared'; }
      return null;
    }
    if (!isBig(n) || n <= this.stood || !dark(hour)) return null;
    this.on = true; this.night = n; this.coming = Math.max(0, Math.round(sizeOf(this.tier) * this.big) - standing); return 'starts'; // whoever is about already is part of it
  }
  /** The same for the second player: it begins and ends when it does for the one whose game it is. */
  follow(on: boolean, hours: number, standing: number): 'starts' | 'cleared' | 'dawn' | null {
    if (on === this.on) return null; if (on) { this.on = true; this.night = nightOf(hours); return 'starts'; }
    const over = nightOf(hours) > this.night; this.end(); if (over || standing > 0) return 'dawn'; this.tier++; return 'cleared';
  }
  private night = 0;
  private end() { this.on = false; this.coming = 0; this.stood = this.night; }
}
