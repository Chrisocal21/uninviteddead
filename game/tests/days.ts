/** A hundred days of nearly the same, for the tests: up at six, out to look for things, a fight, a fish, back home, a fire, to bed at ten. */
import { Heart, type Now, type Talks } from '../src/friend/heart';
import { Memory } from '../src/friend/memory';
import type { Used } from '../src/friend/moments';
import type { Who } from '../src/friend/duo';

export const dice = (seed: number) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; };
export type Heard = { day: number; hour: number; say: string; quiet: boolean; first: boolean };
const DT = 0.25, HOUR = 60; // a real minute is an hour there
export function live(days: number, who: Who, seed: number, talks: Talks = 'some') {
  const rnd = dice(seed), used: Used = {}, out: Heard[] = []; let more = false, h = new Heart(rnd, used, new Memory()), stood = 0, played = 0;
  for (let day = 1; day <= days; day++) {
    if (day % 4 === 0) h = new Heart(rnd, JSON.parse(JSON.stringify(h.used)), new Memory(JSON.parse(JSON.stringify(h.memory.kept)))); // another evening at the computer
    const m = h.memory, at = (k: number, f: () => void) => ({ t: k * HOUR, f, done: false }), lived = (hour: number, e: Parameters<Memory['add']>[0]) => at(hour, () => { m.add(e); }), many = 3 + Math.floor(rnd() * 6), fishing = day % 2 === 0, horde = day % 5 === 0;
    const todo = [
      lived(8, { k: 'trip', d: day, h: 8, at: day % 3 ? 'Deep Woods' : 'The River', to: 'Main Street', t: 1 + Math.round(rnd() * 3), ...(day % 6 === 0 ? { truck: true as const } : {}) }), at(8.2, () => h.saw('doors')), at(9, () => h.saw('shop', { plan: ['bakery', 'bank', 'barber', 'books', 'theatre', 'hardware', 'laundry', 'diner'][day % 8] })), at(9.5, () => h.saw('empty', { n: 3 })),
      ...Array.from({ length: many }, (_, i) => at(11 + i * 0.12, () => { h.fight.shot(); h.fight.shot(); h.fight.fell(); if (i % 3 === 0) h.saw('blood'); })), at(13, () => h.saw('apart', { what: 'shelves' })), at(14, () => { if (day % 7 === 0) { h.saw('find'); m.add({ k: 'find', d: day, h: 14, at: 'Main Street', what: 'old revolver' }); } }), at(15, () => h.saw('sneak')),
      at(16.5, () => { if (fishing) { h.saw('fish'); m.add({ k: 'fish', d: day, h: 16.5, at: 'The River' }); } else if (day % 9 === 0) m.add({ k: 'game', d: day, h: 16.5, at: 'Deep Woods', what: 'deer' }); }), at(19, () => { if (day % 5 === 1) h.saw('burnt'); else { h.saw('dish'); m.add({ k: 'meal', d: day, h: 19, at: 'home', what: ['bean chili', 'stew', 'grilled trout'][day % 3] }); } }), at(20.4, () => h.saw('wall')),
    ];
    for (let t = 5.9 * HOUR; t < 22 * HOUR; t += DT) {
      const hour = t / HOUR; for (const k of todo) if (!k.done && t >= k.t) { k.done = true; k.f(); } if (horde && hour > 21.8 && stood < day) stood = day; played += DT;
      const now: Now = { who, talks, hour, night: hour > 21, indoors: hour > 12 && hour < 14, fire: hour > 19.2 && hour < 21.6, danger: (hour > 10.9 && hour < 11.2 + many * 0.12) || (horde && hour > 21.6 && hour < 21.8), horde: horde && hour < 21.8, stood, health: 100, down: false, theirs: 100, theirsDown: day % 13 === 0 && hour > 11.2 && hour < 11.5, drives: day % 6 === 0 && hour > 7 && hour < 7.8 ? 12 : null, gap: 2, comes: true, free: Math.floor(t / 9) % 3 !== 0 || hour > 19.2, clear: hour > 10 && hour < 13 ? 30 : 90, rounds: 12, day, at: hour < 7 || hour > 18 ? 'home' : 'Main Street', sat: hour > 21, still: hour > 19.2 };
      const quiet = h.talking, s = h.update(DT, now); if (day % 13 === 0 && Math.abs(hour - 11.5) < DT / HOUR / 1.9) h.saw('helped'); if (s?.say) { out.push({ day, hour, say: s.say, quiet: quiet || h.talking, first: !more }); more = !s.last; }
    }
    m.add({ k: 'night', d: day, h: 22, at: 'home' });
  }
  return { out, hours: played / 3600, heart: h };
}
