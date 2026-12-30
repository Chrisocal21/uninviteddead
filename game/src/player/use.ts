/** Things done with your hands that take a moment, and can be broken off. Pure rules. */
export const USES = { search: 0.95, bandage: 1.7, pills: 1.1, eat: 2, drink: 1.8, /** Hammering: a board goes up, or one comes off something. */ board: 3.2, /** Cutting up an animal. */ cut: 2.4 } as const;
export type Using = keyof typeof USES;
export const USE_IDS = Object.keys(USES) as Using[];

export class Use {
  private what: Using | null = null; private t = 0;
  start(what: Using): boolean { if (this.what) return false; this.what = what; this.t = 0; return true; }
  stop() { this.what = null; }
  /** What, and 0 to 1 through it. */
  get now(): { what: Using; k: number } | null { return this.what && { what: this.what, k: Math.min(1, this.t / USES[this.what]) }; }
  /** What was just finished, or null. */
  update(dt: number): Using | null {
    if (!this.what || (this.t += dt) < USES[this.what]) return null;
    const done = this.what; this.what = null; return done;
  }
}
