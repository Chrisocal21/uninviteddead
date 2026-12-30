/**
 * Wild food: what grows in the woods and at the water around Concrete, where, and how long until it is back. Pure rules, no drawing (`wildView.ts` draws it).
 * All of it is real there and in season in early summer, which is when the game plays. Where it is from: docs/WILD_FOOD.md. A game, not a field guide.
 */
import type { ItemId } from '../loot/loot';
import type { Pt } from '../land/valley/types';

export type Wild = 'huckle' | 'baneberry' | 'oyster' | 'nettle' | 'cattail';
export const WILD_IDS: readonly Wild[] = ['huckle', 'baneberry', 'oyster', 'nettle', 'cattail'];
/** `n`: how many you get. `back`: game hours until there is more. */
export const WILD: Record<Wild, { id: ItemId; n: number; back: number; /** As in "G to ...". */ say: string }> = {
  /** Out of the top of old stumps and logs. */ huckle: { id: 'huckle', n: 3, back: 48, say: 'pick red huckleberries' },
  /** Red as well, and people do mix them up. But it stands on the ground in the shade, its leaves have teeth, and each berry has a black dot. It makes you sick. */ baneberry: { id: 'baneberry', n: 2, back: 72, say: 'pick the red berries' },
  /** In shelves on dead trees, standing or lying. */ oyster: { id: 'oyster', n: 2, back: 72, say: 'cut oyster mushrooms' },
  /** Under alder and willow, where the ground is damp. */ nettle: { id: 'nettle', n: 3, back: 48, say: 'pick stinging nettles' },
  /** With their feet in still, shallow water. */ cattail: { id: 'cattail', n: 2, back: 72, say: 'pull up cattail roots' },
};
/** The plants something grows on or beside. */
export const HOSTS = ['stump', 'log', 'snag', 'alder', 'willow', 'spruce'] as const;
export const roll = (p: Pt, salt = 0) => { const f = Math.sin(Math.round(p.x * 10) * 12.9898 + Math.round(p.z * 10) * 78.233 + salt * 37.719) * 43758.5453; return f - Math.floor(f); };
/** What this one has, always the same. */
export function on(kind: string, p: Pt): Wild | null {
  const r = roll(p, 1);
  return kind === 'stump' ? (r < 0.5 ? 'huckle' : null) : kind === 'log' ? (r < 0.22 ? 'huckle' : r < 0.45 ? 'oyster' : null) : kind === 'snag' ? (r < 0.4 ? 'oyster' : null) : kind === 'alder' || kind === 'willow' ? (r < 0.16 ? 'nettle' : null) : kind === 'spruce' ? (r < 0.035 ? 'baneberry' : null) : null;
}
/** One that grows there: `yaw` is the way it looks, `size` against its own. */
export type Growing = { what: Wild; x: number; y: number; z: number; yaw: number; size: number };
export type Host = Pt & { y: number; kind: string; /** How tall (m), and how thick its trunk is there. */ high: number; r: number };
/** Where on it, or beside it. `ground`: how high the ground is there. */
export function growsBy(h: Host, ground: (x: number, z: number) => number): Growing | null {
  const what = on(h.kind, h); if (!what) return null; const a = roll(h, 2) * Math.PI * 2, size = 0.85 + 0.35 * roll(h, 3), x = Math.cos(a), z = Math.sin(a);
  if (what === 'nettle' || what === 'baneberry') { const d = h.r + 1.1, at = { x: h.x + x * d, z: h.z + z * d }; return { what, ...at, y: ground(at.x, at.z), yaw: a, size }; }
  if (what === 'oyster' && h.kind === 'snag') { const up = 0.55 + 0.7 * roll(h, 4); return { what, x: h.x + x * h.r * 0.94, z: h.z + z * h.r * 0.94, y: h.y + up, yaw: Math.atan2(x, z), size }; }
  return { what, x: h.x, z: h.z, y: h.y + h.high * (h.kind === 'stump' ? 0.86 : 0.8), yaw: a, size };
}
/** How deep cattails stand (m), how far apart the places are they may stand in, and how many of those have some. */
const DEPTH = [0.06, 0.42] as const, CELL = 6, SHARE = 0.4;
/** Cattails this near. `calm`: 0 to 1, how still the water is. */
export function cattails(at: Pt, far: number, depth: (x: number, z: number) => number, calm: (x: number, z: number) => number, ground: (x: number, z: number) => number): Growing[] {
  const out: Growing[] = [], n = (v: number) => Math.floor(v / CELL);
  for (let i = n(at.x - far); i <= n(at.x + far); i++) for (let j = n(at.z - far); j <= n(at.z + far); j++) {
    const c = { x: i * CELL, z: j * CELL }; if (roll(c, 5) > SHARE) continue; const p = { x: c.x + roll(c, 6) * CELL, z: c.z + roll(c, 7) * CELL }; if (Math.hypot(p.x - at.x, p.z - at.z) > far) continue;
    const d = depth(p.x, p.z); if (d < DEPTH[0] || d > DEPTH[1] || calm(p.x, p.z) < 0.25) continue; out.push({ what: 'cattail', ...p, y: ground(p.x, p.z), yaw: roll(c, 8) * 6.28, size: 0.85 + 0.35 * roll(c, 9) });
  }
  return out;
}
/** What it is called in a save, among the places that have been picked. */
export const wildKey = (g: Growing) => `wild:${g.what}:${g.x.toFixed(1)},${g.z.toFixed(1)}`;
/** The one before somebody, near enough to reach. */
export function reach(all: readonly Growing[], you: { x: number; y: number; z: number; yaw: number }, far = 1.7): Growing | null {
  let best: Growing | null = null, near = far;
  for (const g of all) { const x = g.x - you.x, z = g.z - you.z, d = Math.hypot(x, z); if (d >= near || Math.abs(g.y - you.y) > 1.9 || (d > 0.4 && (-Math.sin(you.yaw) * x - Math.cos(you.yaw) * z) / d < 0.55)) continue; near = d; best = g; }
  return best;
}
