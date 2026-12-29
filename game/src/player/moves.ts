/** Which recorded move a body shows for what it is doing, and how much of it. Pure rules, no drawing. Walking, running, crouching and crawling stay worked out in `figure.ts`: there the feet keep to the ground they cover. */
import type { Clip } from '../body/clips';
import { isGun } from '../gun/rules';
import type { PlayerState } from './state';

/** Those of the shared moves (`body/clips.ts`) a hero shows by itself. */
export type Move = Extract<Clip, 'idle' | 'look' | 'talk' | 'listen' | 'stance' | 'hit' | 'pick' | 'carry' | 'vault'>;
/** `legs`, `left`, `right`: these follow the move too, not only the back and head. Whatever is false keeps to the gun or the ground. `quiet`: what the right arm does instead, since it holds something. `away`: nothing is in the hands. */
export type Shown = { move: Move; legs: boolean; left: boolean; right: boolean; quiet?: Move; away?: boolean };
export type Around = { /** Over the ground (m/s), and for how long they have stood still (s). */ speed: number; still: number; /** Half way over something. */ vault: boolean; /** Flinching. */ hurt: boolean };

/** Higher than this is climbed with the hands, not vaulted (m). */
export const VAULTS = 1.35;
/** Standing about, they look round them this often, for this long (s), this fast. */
export const GLANCE = { every: 21, long: 5, rate: 0.8 };
/** Walking pace starts here (m/s), and they settle after this long (s). */
const SLOW = 0.35, SETTLE = 0.25;

export function moveFor(s: PlayerState, a: Around): Shown | null {
  if (s.down) return null;
  if (a.vault) return { move: 'vault', legs: true, left: true, right: true };
  if (s.climbing !== null || !s.grounded || s.prone > 0.1) return null;
  const gun = isGun(s.gun), still = a.speed < SLOW, busy = s.bash !== null || s.reload !== null || s.aiming, free = !busy && !s.use && !gun, left = free && !s.light;
  if (s.load) return { move: 'carry', legs: false, left: true, right: true, away: true };
  if (a.hurt && !s.use) return { move: 'hit', legs: still && s.crouched < 0.2, left, right: free };
  if (s.use) return s.use.what === 'search' && s.use.standing && still ? { move: 'pick', legs: true, left: true, right: true, away: true } : null;
  if (!still || s.crouched > 0.2 || Math.abs(s.lean) > 0.15) return null;
  if (s.foes) return { move: 'stance', legs: true, left: left && s.bash === null, right: false };
  if (busy || a.still < SETTLE) return null;
  if (s.talk) return { move: s.talk === 'says' ? 'talk' : 'listen', legs: true, left: !s.light && s.gun !== 'shotgun', right: free, quiet: 'idle' };
  return { move: free && a.still % GLANCE.every > GLANCE.every - GLANCE.long ? 'look' : 'idle', legs: true, left, right: free };
}
