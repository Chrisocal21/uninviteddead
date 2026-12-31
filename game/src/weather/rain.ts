/** Rain: how hard it falls, how wet it all gets, and what it may cost. Pure rules, no drawing (`rainView.ts`). */

/** How a rain looks. `rain`: 0 to 1. `many`: how many drops against the usual. `long`: how long a drop is drawn (s of its fall). `fine`: drops this thick (m), from and to, where the usual ones are heavier. `wind`: how hard it drives (m/s in a full breeze). `bright`: how light a drop is against the light of the sky. */
export type Look = { rain: number; many: number; long: number; fine?: [number, number]; wind: number; bright: number };
/** The library has far fewer drops for a weak computer. They cost next to nothing (0.6 ms for the hardest rain on High), so Low gets more of them back and it looks the same. */
export const MORE = { low: 3, medium: 1.6, high: 1 } as const;

const ease = (v: number, to: number, dt: number, secs: number) => v + (to - v) * (1 - Math.exp(-dt / secs));
/** Seconds until it rains as hard as it is going to, until the ground is soaked by the hardest rain, and until it is dry again. */
export const COMES = 5, SOAKS = 45, DRIES = 150;
export class Rain {
  /** 0 to 1, now. */ falls = 0; /** 0 to 1: puddles and shine. */ wet = 0;
  update(dt: number, to: number) {
    this.falls = Math.abs(to - this.falls) < 0.004 ? to : ease(this.falls, to, dt, COMES / 3);
    this.wet = this.falls > this.wet ? Math.min(this.falls, this.wet + (dt / SOAKS) * this.falls) : Math.max(this.falls, this.wet - dt / DRIES);
  }
}

/** Chris (Dec 31, 2026): "I don't want the rain causing issues with rendering or FPS drop." So the rain gives way first: under `LOW` frames a second there is less of it, step by step, and it only comes back once there is plenty of room. */
export const LOW = 48, PLENTY = 72, LEAST = 0.25, STEP = 0.8;
/** Seconds it has to be too slow, or fine, before anything changes. One slow moment, such as a door or a new street, is not the rain. */
const SLOW_FOR = 2, FINE_FOR = 12;
export class Keeper {
  /** How much of the rain is drawn. */ share = 1; private mean = 1 / 60; private slow = 0; private fine = 0; private drops = 0;
  /** Each frame, `dt` in seconds. */
  frame(dt: number, raining: boolean) {
    if (!(dt > 0) || dt >= 0.1) dt = 0.1; this.mean = ease(this.mean, dt, dt, 0.4); const fps = 1 / this.mean;
    if (!raining) { this.slow = this.fine = 0; return; }
    this.slow = fps < LOW ? this.slow + dt : 0; this.fine = fps > PLENTY && this.share < 1 ? this.fine + dt : 0;
    if (this.slow > SLOW_FOR && this.share > LEAST) { this.share = Math.max(LEAST, this.share * STEP); this.slow = 0; this.drops++; }
    else if (this.fine > FINE_FOR * (1 + this.drops)) { this.share = Math.min(1, this.share / STEP); this.fine = 0; } // each time it had to give way it waits longer, so it does not go up and down
  }
  get fps() { return 1 / this.mean; }
}
