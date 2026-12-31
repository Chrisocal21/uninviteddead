/** What the days outside do to the boards you nail over doors and windows: they turn gray, split and give way sooner, until a plank and nails make them good again. Pure rules, no drawing; `world/ways.ts` has the boards. */

/** How wet it is: 1 is dry, as it always is today. This is the one number for rain to turn up: at 2 a day counts for two. */
export const DRY = 1;
/** As good as new for this long, bad after this long (days), and what is left of them then. They do not get worse than that. */
export const FRESH = 3, BAD = 14, LEAST = 0.35;
/** From when on they look gray, weak and bad (days). What is weak can be patched. */
const LOOKS = [FRESH, 7, 13] as const, WEAK = 2;
/** No older than this is counted. */
export const OLDEST = 99;
export type Aged = { boards: number; /** How long the boards have been out there, in dry days. */ old: number };

export const olderBy = (old: number, days: number, wet = DRY) => Math.min(OLDEST, old + Math.max(0, days) * Math.max(0, wet));
/** What is left of what a new board can take, 0 to 1. */
export const might = (old: number) => Math.max(LEAST, Math.min(1, 1 - ((1 - LEAST) * (old - FRESH)) / (BAD - FRESH)));
/** How they look: 0 new, 1 gray, 2 weak, 3 bad. */
export const stepOf = (old: number) => LOOKS.filter((d) => old >= d).length;
export const weak = (w: Aged) => w.boards > 0 && stepOf(w.old) >= WEAK;
/** Days go by. Those that look different now. */
export function ageing<T extends Aged>(all: Iterable<T>, days: number, wet = DRY): T[] {
  const out: T[] = []; if (!(days > 0)) return out;
  for (const w of all) { if (!w.boards) continue; const was = stepOf(w.old); w.old = olderBy(w.old, days, wet); if (stepOf(w.old) !== was) out.push(w); }
  return out;
}
/** What you get for one you pull off: never more than the part of it that is left. An old one splits. `hurt`: how much of it was knocked off already, 0 to 1. */
export function comesOff(old: number, hurt: number): { plank: number; nails: number } { const left = Math.max(0, might(old) - hurt); return { plank: Math.floor(left), nails: Math.min(1, Math.floor(2 * left)) }; }
export const sayBoards = (old: number) => ['', '', 'The boards are weak', 'The boards barely hold'][stepOf(old)];
