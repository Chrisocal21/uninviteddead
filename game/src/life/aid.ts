/** Two players: whoever goes down lies there first, and the other one can help them up and patch them up. The times are the ones from Chris's Zombie Siege. Pure rules, no page. */
import { dressing, type Dressing } from '../friend/care';
import { ITEMS, type ItemId, type Pack } from '../loot/loot';

/** So long you lie there before you wake up at home (s), and so long if nobody can come. */
export const LIES = 45, ALONE = 3;
/** Helping somebody up takes this long (s), from this near (m), and this is how much health they get up with. */
export const LIFTS = 4, REACH = 1.9, HELPED = 40;
/** Patching up works from this near (m), and is not offered for less than this much missing. */
const NEAR = 2.3, SCRATCH = 10;
/** Held this long, you stop waiting for them (s). */
export const GIVES_UP = 1.2;

/** How somebody is. `bad`: a wound that stays until it is seen to. */
export type Hurt = { health: number; bad: boolean }; export type Mate = Hurt & { down: boolean };
/** What one did for the other. */
export type Aid = { up: true } | { heals: number; with: ItemId };

/** How much longer you lie there (s). `left`: as it was, or null if you just fell. `mate`: the other one, or null if nobody is there. */
export const lies = (left: number | null, mate: Mate | null): number => Math.min(left ?? LIES, mate && !mate.down ? LIES : ALONE);
/** What you can do for them, this far off (m) and with what you carry. */
export function canDo(mate: Mate, far: number, pack: Pack): { up: true } | { dress: Dressing } | { nothing: true } | null {
  if (mate.down) return far <= REACH ? { up: true } : null; const missing = 100 - mate.health; if (far > NEAR || (missing < SCRATCH && !mate.bad)) return null;
  const dress = dressing(pack, Math.max(1, missing)); return dress ? { dress } : { nothing: true };
}
/** How they are after it, or null if it comes too late. */
export function aided(m: Mate, aid: Aid): Mate | null {
  if ('up' in aid) return m.down ? { health: HELPED, bad: true, down: false } : null;
  return m.down || (m.health >= 100 && !m.bad) ? null : { health: Math.min(100, m.health + aid.heals), bad: false, down: false };
}
/** What came in over the line, or null if it makes no sense. */
export function aidOf(v: unknown): Aid | null {
  const a = (v && typeof v === 'object' ? v : {}) as Record<string, unknown>; if (a.up === true) return { up: true };
  return typeof a.heals === 'number' && a.heals > 0 && a.heals <= 100 && typeof a.with === 'string' && Object.hasOwn(ITEMS, a.with) ? { heals: a.heals, with: a.with as ItemId } : null;
}
