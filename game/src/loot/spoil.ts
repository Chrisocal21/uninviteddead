/** Food that goes bad: how long it keeps, and what a cold fridge does for it. Pure rules. */
import { ITEMS, item, type ItemId, type Stack } from './loot';

/** In a fridge or a freezer with power it keeps this many times as long. */
export const COLD = 4;
/** This long before it is gone, you hear about it (game hours). */
export const SOON = 8;
/** `by` of a stack is the hour it goes bad. What has none yet starts now. Takes out what is bad and hands it back. `hours`: how long it was since the last time. */
export function age(stacks: Stack[], now: number, hours = 0, cold = false): Stack[] {
  const bad: Stack[] = [];
  for (let i = stacks.length - 1; i >= 0; i--) {
    const s = stacks[i], keeps = item(s.id).keeps; if (!keeps) { delete s.by; continue; }
    if (s.by === undefined || s.by > now + keeps * COLD) s.by = now + keeps; else if (cold) s.by += hours * (1 - 1 / COLD);
    if (s.by <= now) bad.push(...stacks.splice(i, 1));
  }
  return bad;
}
/** The ones to use first. */
export const soon = (stacks: readonly Stack[], now: number): Stack[] => stacks.filter((s) => s.by !== undefined && s.by - now <= SOON && s.by > now);
/** "2 days", "5 hours". */
export const lasts = (hours: number): string => { const d = Math.round(hours / 24); return hours >= 36 ? `${d} days` : hours >= 20 ? 'a day' : hours >= 2 ? `${Math.round(hours)} hours` : 'an hour'; };
/** What it says about a kind of food, or ''. */
export const keepsText = (id: ItemId): string => { const k = item(id).keeps; return k ? `Keeps ${lasts(k)}, and ${COLD} times as long in a fridge with power` : ''; };
/** "wild berries and raw meat". */
export const named = (all: readonly Stack[]): string => { const n = [...new Set(all.map((s) => ITEMS[s.id].name.toLowerCase()))]; return n.length > 1 ? `${n.slice(0, -1).join(', ')} and ${n.at(-1)}` : n[0] ?? ''; };
