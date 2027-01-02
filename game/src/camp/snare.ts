/** A snare for rabbits: two sticks and a rope, close to where they eat or on their way to cover. You come back half a day later. Pure rules; `snareView.ts` draws it. */
import type { Herd } from '../animals/herds';
import { SNARE } from './numbers';
import type { Pt } from '../land/valley/types';

/** Set; a rabbit in it; it hung there too long; something was there first; you took the rabbit, and the rope lies loose. Only at the end: saves keep the number. */
export const TRAP = ['set', 'rabbit', 'bad', 'robbed', 'loose'] as const;
/** `h`: how long it has been so (game hours). `n`: rabbits it has caught. */
export type Trap = { is: (typeof TRAP)[number]; h: number; n: number };
export const freshTrap = (): Trap => ({ is: 'set', h: 0, n: 0 });
/** In a save and on the way to the other player: three numbers. */
export const trapRow = (t: Trap): [number, number, number] => [TRAP.indexOf(t.is), Math.floor(t.h * 10) / 10, t.n];
export function trapOf(v: unknown): Trap { if (!Array.isArray(v)) return freshTrap(); const [is, h, n] = v.map((k) => (typeof k === 'number' && Number.isFinite(k) ? k : 0)); return { is: TRAP[is] ?? 'set', h: Math.min(1e4, Math.max(0, h ?? 0)), n: Math.min(SNARE.wears, Math.max(0, Math.floor(n ?? 0))) }; }

/** How far it is to the way between two spots (m). */
const toWay = (p: Pt, a: Pt, b: Pt) => { const x = b.x - a.x, z = b.z - a.z, k = Math.max(0, Math.min(1, ((p.x - a.x) * x + (p.z - a.z) * z) / (x * x + z * z || 1))); return Math.hypot(p.x - a.x - x * k, p.z - a.z - z * k); };
/** How likely a rabbit is in it after `SNARE.hours`: the closer to where they eat or to their way to cover, the better. */
export function oddsAt(p: Pt, herds: readonly Herd[]): number {
  let off = Infinity; for (const h of herds) if (h.kind === 'rabbit') off = Math.min(off, Math.max(0, Math.hypot(p.x - h.feed.x, p.z - h.feed.z) - h.feed.r), toWay(p, h.feed, h.cover));
  const k = Math.max(0, Math.min(1, (off - SNARE.near) / (SNARE.far - SNARE.near))); return SNARE.good + (SNARE.poor - SNARE.good) * k;
}
/** Time goes by. True if there is something else to see now. */
export function waits(t: Trap, hours: number, odds: number, rnd: () => number = Math.random): boolean {
  const was = t.is; let left = hours;
  while (left > 0) {
    const step = Math.min(1, left); left -= step; const before = t.h; t.h += step;
    if (t.is === 'set' && t.h >= SNARE.hours) { if (rnd() < odds) { t.is = 'rabbit'; t.n++; } t.h -= SNARE.hours; }
    else if (t.is === 'rabbit') { if (t.h >= SNARE.spoils) { t.is = 'bad'; t.h = 0; } else if (before >= SNARE.safe && rnd() < SNARE.robbed * step) { t.is = 'robbed'; t.h = 0; } }
  }
  return t.is !== was;
}
/** The rabbit is out of it. False if the rope is worn through: that was its last one. */
export function emptied(t: Trap): boolean { t.is = 'loose'; t.h = 0; return t.n < SNARE.wears; }
export function setAgain(t: Trap) { t.is = 'set'; t.h = 0; }
export const trapText = (t: Trap, odds: number): string => ({ set: odds > (SNARE.good + SNARE.poor) / 2 ? 'It is set. Rabbits come by here. Look again in half a day' : 'It is set, but few rabbits come by here', rabbit: 'There is a rabbit in it', bad: 'The rabbit hung here too long. It has gone bad', robbed: 'Something was here first. Only some fur is left', loose: 'It is not set' })[t.is];
