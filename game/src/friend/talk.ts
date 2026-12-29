/** What the companion's page says they are doing, and telling a tap from a hold. Pure rules, no page. */
import type { Order } from './companion';
import { WANTS, type Trip } from './trips';

export type Now = { order: Order; down: boolean; /** Sitting in the truck with you. */ aboard: boolean; /** Walking to you, out of sight. */ trek: boolean; trip: Trip | null; /** When they mean to be back, in words. */ back: string; /** Searching what is near. */ looking: boolean; /** Going through one they killed. */ robbing: boolean };
export const doing = (s: Now): string => (s.down ? 'Down, needs your help' : s.trip ? `Out looking for ${s.trip.want ? WANTS[s.trip.want].name.replace(/^A /, 'a ').toLowerCase() : 'supplies'}, back about ${s.back}` : s.aboard ? 'Riding with you' : s.trek ? 'On the way to you' : s.looking ? 'Searching near here' : s.robbing ? 'Going through a body' : s.order === 'follow' ? 'Following you' : 'Waiting');

/** A key that does one thing when tapped and another when held. */
export class Hold<K> {
  private what: K | null = null; private t = 0;
  constructor(private readonly long: number) {}
  start(what: K) { this.what = what; this.t = 0; }
  drop() { this.what = null; }
  /** `down`: is it still held? Says once what came of it. */
  update(dt: number, down: (k: K) => boolean): { what: K; held: boolean } | null {
    const { what } = this; if (what === null) return null;
    const on = down(what); if (on && (this.t += dt) < this.long) return null;
    this.what = null; return { what, held: on };
  }
}
