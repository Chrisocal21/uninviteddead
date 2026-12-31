/** Cutting down a tree with the hatchet. Pure rules, no drawing (`fellingView.ts` draws it). */
import type { Pt } from '../land/valley/types';
import { FURTHEST } from '../world/places';

/** How many times you hit one this thick (m) before it goes, how much wood is in it, and how often you hit its stump to be rid of that. */
export const chops = (r: number, axe: 'hatchet' | 'fireaxe' = 'hatchet') => Math.round(Math.min(20, Math.max(5, 4 + r * 20)) * (axe === 'fireaxe' ? 0.65 : 1));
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
/** A tree that lies where it fell, in a save: where it stood, which way it went (rad), and what is still on it. */
export type Trunk = Pt & { way: number; logs: number; branches: number; /** Cut before it was full grown: how big it was, against that. */ size?: number };
/** How many lie about at once. More, and the oldest is gone. */
export const LYING = 12;
/** Out of a save. `half`: from the middle of its place to the edge (m). */
export function trunksOf(v: unknown, half = FURTHEST): Trunk[] {
  return (Array.isArray(v) ? v : []).flatMap((t) => { const k = (t && typeof t === 'object' ? t : {}) as Record<string, unknown>, n = (a: string, lo: number, hi: number) => (typeof k[a] === 'number' && Number.isFinite(k[a]) ? Math.min(hi, Math.max(lo, k[a] as number)) : null), x = n('x', -half, half), z = n('z', -half, half), way = n('way', -7, 7), logs = n('logs', 0, 10), branches = n('branches', 0, 4), size = n('size', YOUNG, 1); return x === null || z === null || way === null || !(logs || branches) ? [] : [{ x, z, way, logs: Math.floor(logs ?? 0), branches: Math.floor(branches ?? 0), ...(size !== null && size < 1 ? { size } : {}) }]; }).slice(-LYING);
}
/** A tree grows back from its stump, once what lay there is cut up: hours until it is as big as it was, and how many of them nothing shows yet. Dig the stump out, and nothing grows there again. */
export const REGROWS = 96, SHOWS = 24;
/** How big it is when it first shows, against full grown. */
const YOUNG = 0.15;
/** How big it is again with `left` hours to go: 0 for no more than the stump, 1 for full grown. */
export const grownTo = (left: number) => (left <= 0 ? 1 : left > REGROWS - SHOWS ? 0 : YOUNG + (1 - YOUNG) * (1 - left / (REGROWS - SHOWS)));
/** Said of a stump or a young tree, `left` hours before it is full grown. */
export const grows = (left: number, size: number) => { const days = Math.max(1, Math.round(left / 24)), in_ = `in about ${days === 1 ? 'a day' : `${days} days`}`; return size > 0 ? `Still growing. Full size ${in_}` : `A new tree grows here, full size ${in_}. Dig the stump out if you want the room`; };
/** The wood in one that is `size` of its full growth: a thin one is only branches. */
export const woodIn = (r: number, high: number, size = 1) => (size >= 1 ? { logs: logsIn(r, high), branches: 4 } : { logs: size < 0.45 ? 0 : logsIn(r, high), branches: Math.max(1, Math.round(4 * size)) });
const at = (p: Pt) => `${p.x.toFixed(1)},${p.z.toFixed(1)}`;
/** What it is called in a save, among the places that have been picked. */
export const treeKey = (p: Pt) => `tree:${at(p)}`, stumpKey = (p: Pt) => `stump:${at(p)}`, /** One that lies there still. */ trunkKey = (p: Pt) => `trunk:${at(p)}`;
/** Where the one with this name lies, or null if it is the name of something else. */
export const trunkOf = (key: string): Pt | null => (key.startsWith('trunk:') ? spot(key.slice(6)) : null);
const spot = (s: string): Pt | null => { const [x, z] = s.split(',').map(Number); return Number.isFinite(x) && Number.isFinite(z) ? { x, z } : null; };
/** Every tree in a save that is down, and whether its stump is gone too. */
export const felled = (picked: Iterable<string>): { x: number; z: number; clear: boolean }[] => {
  const all = [...picked], gone = new Set(all.filter((k) => k.startsWith('stump:')).map((k) => k.slice(6)));
  return all.filter((k) => k.startsWith('tree:')).flatMap((k) => { const [x, z] = k.slice(5).split(',').map(Number); return Number.isFinite(x) && Number.isFinite(z) ? [{ x, z, clear: gone.has(k.slice(5)) }] : []; });
};
