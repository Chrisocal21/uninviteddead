/** Cutting down a tree with the hatchet. Pure rules, no drawing (`fellingView.ts` draws it). */
import type { Pt } from '../land/valley/types';

/** How many times you hit one this thick (m) before it goes, how much wood is in it, and how often you hit its stump to be rid of that. */
export const chops = (r: number) => Math.round(Math.min(20, Math.max(5, 4 + r * 20)));
export const logsIn = (r: number, high: number) => Math.round(Math.min(10, Math.max(1, high * r * 0.6)));
export const STUMP = 3, /** How high it is (m). */ STUB = 0.45;
/** How long it takes to come down (s). */
export const FALLS = 2.6;
/** How far over it is, 0 standing to 1 lying, `t` seconds after it went: slow at first, and a small bounce at the end. */
export function over(t: number): number {
  const k = t / FALLS; if (k <= 0) return 0; if (k < 1) return k ** 2.6;
  const b = (t - FALLS) / 0.5; return b < 1 ? 1 - 0.025 * Math.sin(b * Math.PI) : 1;
}
/** Is somebody at `p` under a tree that came down from `at` towards `dir` (a unit)? `from`: how far along it that starts (m), below 0 behind the stump. */
export const under = (at: Pt, dir: Pt, high: number, p: Pt, wide = 1.1, from = 0.4) => { const x = p.x - at.x, z = p.z - at.z, along = x * dir.x + z * dir.z; return along > from && along < high && Math.abs(x * dir.z - z * dir.x) < wide; };
const at = (p: Pt) => `${p.x.toFixed(1)},${p.z.toFixed(1)}`;
/** What it is called in a save, among the places that have been picked. */
export const treeKey = (p: Pt) => `tree:${at(p)}`, stumpKey = (p: Pt) => `stump:${at(p)}`;
/** Every tree in a save that is down, and whether its stump is gone too. */
export const felled = (picked: Iterable<string>): { x: number; z: number; clear: boolean }[] => {
  const all = [...picked], gone = new Set(all.filter((k) => k.startsWith('stump:')).map((k) => k.slice(6)));
  return all.filter((k) => k.startsWith('tree:')).flatMap((k) => { const [x, z] = k.slice(5).split(',').map(Number); return Number.isFinite(x) && Number.isFinite(z) ? [{ x, z, clear: gone.has(k.slice(5)) }] : []; });
};
