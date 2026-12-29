/** The big nights: every fifth night they all come for you, wherever you are. Pure rules. */
import { DAWN, NIGHTFALL, sleepy } from './needs';
export const EVERY = 5;
/** The day on which the night that is on now began, or the coming one's by day. */
export const nightOf = (hours: number) => Math.floor((hours - DAWN) / 24) + 1;
export const isBig = (night: number) => night > 0 && night % EVERY === 0;
/** How many come. */
export const sizeOf = (night: number) => 10 + 4 * (night / EVERY);
/** Nights until the next, 0 for tonight. */
export const until = (night: number) => (EVERY - (night % EVERY)) % EVERY;
export const warning = (night: number) => ['The horde comes tonight', 'The horde comes tomorrow night'][until(night)] ?? '';
const dark = (hour: number) => hour >= NIGHTFALL || hour < DAWN;

export class Raid {
  /** Still to turn up, and whether it is going on. */
  coming = 0; on = false;
  /** `stood`: the last big night you got through. */
  constructor(public stood = 0, /** How big they are, against usual. */ public big = 1) {}
  /** You cannot sleep before it, nor through it. */
  waits(hours: number) { const n = nightOf(hours); return isBig(n) && n > this.stood && sleepy(((hours % 24) + 24) % 24); }
  /** What just happened, if anything did. `standing`: how many are about. */
  update(hours: number, standing: number): 'starts' | 'cleared' | 'dawn' | null {
    const n = nightOf(hours), hour = ((hours % 24) + 24) % 24;
    if (this.on) {
      if (n > this.night) { this.end(); return 'dawn'; }
      if (this.coming <= 0 && standing === 0) { this.end(); return 'cleared'; }
      return null;
    }
    if (!isBig(n) || n <= this.stood || !dark(hour)) return null;
    this.on = true; this.night = n; this.coming = Math.round(sizeOf(n) * this.big); return 'starts';
  }
  private night = 0;
  private end() { this.on = false; this.coming = 0; this.stood = this.night; }
}
