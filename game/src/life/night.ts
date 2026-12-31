/** A night in bed, for one and for two: what keeps you out of it, and what gets you out before morning. The dead do, and what lives in the woods and can hurt you. Pure rules. */
import type { Animal } from '../animals/herds';
import { TEMPER, type Kind } from '../animals/kinds';
import type { Pt } from '../land/valley/types';
import { tooClose } from '../world/ways';
import { nightOf } from './raid';

/** Is this animal `d` m off too close to lie down? Only those that do not run from you count. One that is after you counts from further off, and one going about its day for less when you are behind shut doors. The same as for the dead (`tooClose`). */
export function beastClose(kind: Kind, d: number, mad: boolean, shut: boolean): boolean { const t = TEMPER[kind]; return !!t && d < (mad ? t.backed * 1.4 : shut ? t.close : t.backed); }

type Near = { at: Pt; /** It is after you. */ mad: boolean };
/** Where somebody sleeps: with every door shut, or not. */
export type Place = { at: Pt; shut: boolean };
/** What is too close to one of these beds to sleep, or null. */
export function restless(beds: readonly Place[], dead: readonly Near[], beasts: readonly (Near & { kind: Kind })[]): 'dead' | Kind | null {
  const far = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.z - b.z);
  if (dead.some((k) => beds.some((b) => tooClose(far(k.at, b.at), k.mad, b.shut)))) return 'dead';
  return beasts.find((k) => beds.some((b) => beastClose(k.kind, far(k.at, b.at), k.mad, b.shut)))?.kind ?? null;
}
export const cannotRest = (what: 'dead' | Kind) => `You cannot rest with ${what === 'dead' ? 'the dead' : `a ${what}`} so close`;

/** Which of them it was that woke you, if it was not the dead: nobody lay down with one so close, so the one that is there now has come. */
export const outside = (beds: readonly Pt[], all: readonly Pick<Animal, 'kind' | 'state' | 'x' | 'z'>[]): Kind | null => all.find((d) => d.state !== 'dead' && beds.some((b) => beastClose(d.kind, Math.hypot(d.x - b.x, d.z - b.z), true, false)))?.kind ?? null;

/** How far from where it eats and sleeps one of them goes at night (m), and how likely it is to come by a bed close to that: out in the open, or behind shut doors. */
export const ROAMS: Partial<Record<Kind, number>> = { bear: 260, boar: 180 }, COMES = { open: 0.15, shut: 0.05 } as const;
/** One that comes to a house with its doors shut noses about for this long (s), and walks home. */
export const INSIDE = 60;
/** How likely (0 to 1) one of them comes by tonight whose own ground is `d` m from your bed. Nowhere near a town: they keep to the woods. */
export function visits(kind: Kind, d: number, shut: boolean): number { const far = ROAMS[kind]; return far === undefined ? 0 : (shut ? COMES.shut : COMES.open) * Math.min(1, Math.max(0, 2 - (2 * d) / far)); }

/** Woken twice in one night at most, and not in the last hour of it: how long you slept (h), by what, and at which of the beds. `risk`: how likely the dead get you up there (`risk` in ways.ts), `beast`: how likely one from the woods does. */
export type Bed = { risk: number; beast: number };
export const TWICE = 2;
export function wakes(hour: number, times: number, beds: readonly Bed[], rand: () => number): { slept: number; by: 'dead' | 'beast'; bed: number } | null {
  const left = (4 - hour + 24) % 24; if (left < 1 || left > 12 || times >= TWICE || !beds.length) return null;
  // two who sleep in one place are as safe as one there, and in two places as safe as the worse of them
  const worst = (of: keyof Bed) => beds.reduce((a, b, i) => (b[of] > beds[a][of] ? i : a), 0), slept = () => left * (0.2 + 0.6 * rand());
  for (const [by, of] of [['dead', 'risk'], ['beast', 'beast']] as const) { const bed = worst(of); if (beds[bed][of] > 0 && rand() < beds[bed][of]) return { slept: slept(), by, bed }; }
  return null;
}

/**
 * With two of you the one who was here first finds out what the night does, because the dead and the animals are theirs. The second one needs no word of it: the clock says it. It goes to the morning, or only to some hour of the same night.
 * `from`: the hours when you closed your eyes; `now`: what they are, once your clock has followed theirs.
 */
export const JUMP = 0.15;
export const heard = (from: number, now: number): 'waits' | 'woken' | 'morning' => (now - from < JUMP ? 'waits' : nightOf(now) === nightOf(from) ? 'woken' : 'morning');
/** No word for this long (s): something keeps the other one up. Then nobody sleeps yet, and you lie awake for `LULL` before you try again. */
export const PATIENCE = 6, LULL = 5;
