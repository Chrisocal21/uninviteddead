/** Which recorded move a body shows for what it is doing, and how much of it. Pure rules, no drawing. Walking, running, crouching and crawling stay worked out in `figure.ts`: there the feet keep to the ground they cover. */
import type { Clip } from '../body/clips';
import { isGun, twoHands } from '../gun/rules';
import type { Way } from '../gun/swing';
import type { PlayerState } from './state';

/** Those of the shared moves (`body/clips.ts`) a hero shows by itself. */
export type Move = Extract<Clip, 'idle' | 'look' | 'arms_folded' | 'point' | 'talk' | 'listen' | 'stance' | 'hit' | 'pick' | 'carry' | 'vault' | 'jab' | 'cross' | 'chop' | 'hack' | 'cut' | 'cut_back' | 'block' | 'kick'>;
/** `legs`, `left`, `right`: these follow the move too, not only the back and head. Whatever is false keeps to the gun or the ground. `quiet`: what the right arm does instead, since it holds something. `away`: nothing is in the hands. */
export type Shown = { move: Move; legs: boolean | number; left: boolean; right: boolean; quiet?: Move; away?: boolean; /** A blow. */ blow?: boolean };
/** What the body does for each way to hit, how far into the move it lands (s), and how far the wrist tips a blade forward (radians). */
export const BLOWS: Record<Way, { move: Move; lands: number; tip: number; /** It begins here (s). */ from?: number }> = {
  whip: { move: 'hack', lands: 0.52, tip: 0 }, club: { move: 'hack', lands: 0.52, tip: 0 }, butt: { move: 'cross', lands: 0.13, tip: 0 }, chop: { move: 'chop', lands: 0.32, tip: 0.3 }, hack: { move: 'hack', lands: 0.52, tip: 0.3 },
  /* a knife runs on ahead of the fist */ thrust: { move: 'cross', lands: 0.13, tip: 0.35 }, cut: { move: 'cut', lands: 0.155, tip: 0.1 }, cut_back: { move: 'cut_back', lands: 0.235, tip: 0.1 }, stab: { move: 'chop', lands: 0.32, tip: 0.1 }, shove: { move: 'jab', lands: 0.1, tip: 0.2 }, kick: { move: 'kick', from: 0.45, lands: 0.82, tip: 0.2 },
};
/** Where in a move that is `long` a hit is that is this far through (0 to 1): the two land together, whatever each takes. */
export function blowAt(k: number, hit: { seconds: number; lands: number }, lands: number, long: number, from = 0): number { const t = k * hit.seconds; return t < hit.lands ? from + ((lands - from) * t) / hit.lands : lands + ((long - lands) * (t - hit.lands)) / (hit.seconds - hit.lands); }
export type Around = { /** Over the ground (m/s), and for how long they have stood still (s). */ speed: number; still: number; /** Half way over something. */ vault: boolean; /** Flinching. */ hurt: boolean; /** How they are hitting. */ way?: Way };

/** Higher than this is climbed with the hands, not vaulted (m). */
export const VAULTS = 1.35;
/** Standing about, they look round them this often, for this long (s), this fast. */
export const GLANCE = { every: 21, long: 5, rate: 0.8 };
/** With nothing in their hands they fold their arms every other time in between: from when, and until when (s). */
export const FOLDS = { from: 24, to: 34 };
/** Walking pace starts here (m/s), and they settle after this long (s). */
const SLOW = 0.35, SETTLE = 0.25;

export function moveFor(s: PlayerState, a: Around): Shown | null {
  if (s.down) return null;
  if (a.vault) return { move: 'vault', legs: true, left: true, right: true };
  if (s.climbing !== null || !s.grounded || s.prone > 0.1) return null;
  const gun = isGun(s.gun), still = a.speed < SLOW, busy = s.bash !== null || s.reload !== null || s.aiming || !!s.deed, free = !busy && !s.use && !gun, left = free && !s.light;
  if (s.load) return { move: 'carry', legs: false, left: true, right: true, away: true };
  if (s.bash !== null && a.way && !s.builds) { const both = a.way === 'butt' || a.way === 'club'; /* hands stay on the gun */ return { move: BLOWS[a.way].move, legs: a.way === 'kick' ? 1 : still && s.crouched < 0.2 ? 0.6 : 0, left: !both && !s.light, right: !both && a.way !== 'kick', blow: true }; }
  if (s.guard && !s.use) return { move: 'block', legs: still && s.crouched < 0.2 ? 0.7 : 0, left: !s.light, right: true, blow: true };
  if (a.hurt && !s.use) return { move: 'hit', legs: still && s.crouched < 0.2, left, right: free };
  if (s.use) return s.use.what === 'search' && s.use.standing && still ? { move: 'pick', legs: true, left: true, right: true, away: true } : null;
  if (!still || s.crouched > 0.2 || Math.abs(s.lean) > 0.15) return null;
  if (s.foes) return { move: 'stance', legs: true, left: left && s.bash === null, right: false };
  if (busy || a.still < SETTLE) return null;
  if (s.points) return { move: 'point', legs: true, left: !s.light, right: true, away: true };
  if (s.talk) return { move: s.talk === 'says' ? 'talk' : 'listen', legs: true, left: !s.light && !twoHands(s.gun), right: free, quiet: 'idle' };
  const round = a.still % (GLANCE.every * 2); if (left && round > FOLDS.from && round < FOLDS.to) return { move: 'arms_folded', legs: true, left, right: true, away: true };
  return { move: free && a.still % GLANCE.every > GLANCE.every - GLANCE.long ? 'look' : 'idle', legs: true, left, right: free };
}
