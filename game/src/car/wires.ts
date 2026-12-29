/** Starting a truck without its key: tap left and right in turn, fast, until it runs. Pure rules, no page. */
/** What one tap adds (0 to 1), with a screwdriver, and what is lost each second. */
export const TAP = 0.085, TOOL = 0.115, SLIPS = 0.16;
/** The starter keeps turning this long after a tap, and a truck wired before starts by itself in this long (s). */
export const TURNS = 0.3, WIRED = 0.7;
/** How far off the dead hear it (m). */
export const LOUD = { crank: 40, idle: 30, drive: 55 };
export type Side = 'left' | 'right';
export type Did = Side | 'started' | null;
export class Wiring {
  /** 0 to 1: how near it is to running. */ fill = 0; /** The last side that counted. */ last: Side | null = null; /** Seconds since then. */ since = 9; private was = { left: false, right: false };
  constructor(readonly wired: boolean) {}
  get turning() { return this.wired || this.since < TURNS; }
  /** Something hit you: half of it is lost. */
  stop() { this.fill /= 2; }
  /** Whether each side is held down now. Only a fresh tap on the other side counts. */
  update(dt: number, left: boolean, right: boolean, tool: boolean): Did {
    const fresh = { left: left && !this.was.left, right: right && !this.was.right }; this.was = { left, right }; this.since += dt;
    if (this.wired) return (this.fill = Math.min(1, this.fill + dt / WIRED)) >= 1 ? 'started' : null;
    this.fill = Math.max(0, this.fill - SLIPS * dt);
    const side: Side | null = fresh.left && this.last !== 'left' ? 'left' : fresh.right && this.last !== 'right' ? 'right' : null; if (!side) return null;
    this.last = side; this.since = 0; this.fill = Math.min(1, this.fill + (tool ? TOOL : TAP)); return this.fill >= 1 ? 'started' : side;
  }
}
