/** The game keeps itself while you play, and when you close it. Pure rules, no page. */
/** How often (s). */
export const EVERY = 120;
export type Moment = { started: boolean; /** Somebody else is in it: nothing in a room is kept, and your own playthrough stays as you left it. */ room: boolean; horde: boolean; down: boolean; asleep: boolean; flying: boolean; leaving: boolean };
/** Can it be kept right now? Not in the middle of a horde: then the save from sunset stays. */
export const mayKeep = (m: Moment): boolean => m.started && !m.room && !m.horde && !m.down && !m.asleep && !m.flying && !m.leaving;

export class Keeper {
  private since = 0;
  /** Is it time? If it cannot be kept just now, it is as soon as it can. */
  due(dt: number, may: boolean): boolean { this.since += dt; if (this.since < EVERY || !may) return false; this.since = 0; return true; }
  /** It was kept, by whatever. */
  kept() { this.since = 0; }
}
