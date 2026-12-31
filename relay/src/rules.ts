/** Who may come in, and how much they may say. Pure rules, tested in `game/tests/relay.test.ts`. */
/** The same codes as in the game (`game/src/net/address.ts`). */
export const CODE = /^[A-Z0-9]{4,8}$/;
export const SEATS = 2, /** Longer than this is not from the game (letters). */ LONGEST = 700;
/** Messages a second that are passed on, and how many at once. A player sends about 11 a second. What is too much is dropped, and after so many dropped in a row they are shown out. */
export const RATE = 25, BURST = 60, PATIENCE = 400;
export const roomIn = (path: string): string | null => { const m = /^\/room\/([^/]+)$/.exec(path); return m && CODE.test(m[1]) ? m[1] : null; };
/** Which page this is, made up anew each time one is opened. It only serves to give a page its own seat back after a break. */
export const pageIn = (search: string): string | null => { const v = new URLSearchParams(search).get('me'); return v && /^[\w-]{4,40}$/.test(v) ? v : null; };
/** Somebody not heard of for this long (ms) loses the seat to whoever wants it. A player says something every second. */
export const SILENT = 15000;
export const allowed = (origin: string | null, list: string): boolean => !!origin && list.split(',').map((o) => o.trim()).filter(Boolean).includes(origin);
/** How much somebody may still say. */
export class Bucket {
  private left = BURST; /** When they last said something. */ at: number; dropped = 0;
  constructor(now: number) { this.at = now; }
  /** `now` in ms. May this one through? */
  take(now: number): boolean { this.left = Math.min(BURST, this.left + (Math.max(0, now - this.at) / 1000) * RATE); this.at = now; if (this.left < 1) { this.dropped++; return false; } this.left--; this.dropped = 0; return true; }
}
