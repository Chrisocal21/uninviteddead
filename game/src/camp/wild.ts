/**
 * Wild food: what grows in the woods and at the water around Concrete, where, and how long until it is back. Pure rules, no drawing (`wildView.ts` draws it).
 * All of it is real there and in season in early summer, which is when the game plays. Where it is from: docs/WILD_FOOD.md. A game, not a field guide.
 */
import type { ItemId, Stack } from '../loot/loot';
import type { Pt } from '../land/valley/types';

export type Wild = 'huckle' | 'baneberry' | 'oyster' | 'nettle' | 'cattail' | 'yarrow' | 'miner' | 'nodding' | 'strawberry';
export const WILD_IDS: readonly Wild[] = ['huckle', 'baneberry', 'oyster', 'nettle', 'cattail', 'yarrow', 'miner', 'nodding', 'strawberry'];
/** How often a plant has a seed for your boxes as well. */
export const SEEDS = 1 / 3;
/** `n`: how many you get. `back`: game hours until there is more. `more`: what comes with it every time. `seed`: what it has now and then. */
export const WILD: Record<Wild, { id: ItemId; n: number; back: number; /** As in "G to ...". */ say: string; more?: Stack; seed?: ItemId }> = {
  /** Out of the top of old stumps and logs. */ huckle: { id: 'huckle', n: 3, back: 48, say: 'pick red huckleberries' },
  /** Red as well, and people do mix them up. But it stands on the ground in the shade, its leaves have teeth, and each berry has a black dot. It makes you sick. */ baneberry: { id: 'baneberry', n: 2, back: 72, say: 'pick the red berries' },
  /** In shelves on dead trees that still stand. */ oyster: { id: 'oyster', n: 2, back: 72, say: 'cut oyster mushrooms' },
  /** Under alder and willow, where the ground is damp. */ nettle: { id: 'nettle', n: 3, back: 48, say: 'pick stinging nettles', more: { id: 'fiber', n: 1 }, seed: 'nettleSeed' },
  /** With their feet in still, shallow water. */ cattail: { id: 'cattail', n: 2, back: 72, say: 'pull up cattail roots' },
  /** In the sun: meadows and roadsides. */ yarrow: { id: 'yarrow', n: 2, back: 48, say: 'pick yarrow', seed: 'yarrowSeed' },
  /** In the shade, where the woods end. */ miner: { id: 'lettuce', n: 2, back: 48, say: 'pick miner’s lettuce', seed: 'lettuceSeed' },
  /** In the open, between rocks. */ nodding: { id: 'onion', n: 2, back: 72, say: 'pull up nodding onions', seed: 'onionSeed' },
  /** Beside trails and round clearings. */ strawberry: { id: 'strawberry', n: 2, back: 48, say: 'pick wild strawberries', seed: 'strawberrySeed' },
};
/** What you get from one. `rnd`: 0 to 1, for the seed. */
export const picksOf = (w: Wild, rnd: number): Stack[] => { const { id, n, more, seed } = WILD[w]; return [{ id, n }, ...(more ? [{ ...more }] : []), ...(seed && rnd < SEEDS ? [{ id: seed, n: 1 }] : [])]; };
/** The plants something grows on or beside. */
export const HOSTS = ['stump', 'log', 'snag', 'alder', 'willow', 'spruce'] as const;
export const roll = (p: Pt, salt = 0) => { const f = Math.sin(Math.round(p.x * 10) * 12.9898 + Math.round(p.z * 10) * 78.233 + salt * 37.719) * 43758.5453; return f - Math.floor(f); };
/** What this one has, always the same. */
export function on(kind: string, p: Pt): Wild | null {
  const r = roll(p, 1);
  return kind === 'stump' ? (r < 0.5 ? 'huckle' : null) : kind === 'log' ? (r < 0.3 ? 'huckle' : null) : kind === 'snag' ? (r < 0.55 ? 'oyster' : null) : kind === 'alder' || kind === 'willow' ? (r < 0.16 ? 'nettle' : null) : kind === 'spruce' ? (r < 0.035 ? 'baneberry' : null) : null;
}
/** One that grows there: `yaw` is the way it looks, `size` against its own. */
export type Growing = { what: Wild; x: number; y: number; z: number; yaw: number; size: number };
export type Host = Pt & { y: number; kind: string; /** How tall (m), and how thick its trunk is there. */ high: number; r: number };
/** Where on it, or beside it. `ground`: how high the ground is there. */
export function growsBy(h: Host, ground: (x: number, z: number) => number): Growing | null {
  const what = on(h.kind, h); if (!what) return null; const a = roll(h, 2) * Math.PI * 2, size = 0.85 + 0.35 * roll(h, 3), x = Math.cos(a), z = Math.sin(a);
  if (what === 'nettle' || what === 'baneberry') { const d = h.r + 1.1, at = { x: h.x + x * d, z: h.z + z * d }; return { what, ...at, y: ground(at.x, at.z), yaw: a, size }; }
  if (what === 'oyster') { const up = 0.55 + 0.7 * roll(h, 4); return { what, x: h.x + x * h.r * 0.94, z: h.z + z * h.r * 0.94, y: h.y + up, yaw: Math.atan2(x, z), size }; }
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
/** What a spot is like for a plant that comes up out of the ground by itself. */
export type Lie = { /** Trees that stand close enough to shade it. */ shade: boolean; /** There are trees a bit further off. */ woods: boolean; /** And somewhere round it there are none. */ open: boolean; /** To the edge of the nearest street or trail (m). */ way: number; trail: boolean; /** Rocks beside it, or rocky ground. */ rocky: boolean };
/** How close trees shade it, and how far off the other side of an edge is looked for (m). */
export const SHADE = 4.5, EDGE = 9;
/** What comes up there. `r`: 0 to 1, always the same for the same spot. */
export const upFrom = (l: Lie, r: number): Wild | null => (l.shade ? (l.open && r < 0.16 ? 'miner' : null) : l.rocky ? (r < 0.5 ? 'nodding' : null) : l.woods || (l.trail && l.way < 3) ? (r < 0.18 ? 'strawberry' : null) : r < (l.way < 5 ? 0.2 : 0.09) ? 'yarrow' : null);
/** One spot in each square this wide may have something (m). */
const PATCH = 8;
/** What comes up by itself in the open, at the edge of the woods and beside the ways. `lie`: null where nothing can grow. Each spot is only looked at once. */
export function patches(lie: (x: number, z: number) => Lie | null, ground: (x: number, z: number) => number): (at: Pt, far: number) => Growing[] {
  const known = new Map<string, Growing | null>(), n = (v: number) => Math.floor(v / PATCH);
  const spot = (i: number, j: number): Growing | null => {
    const key = `${i},${j}`, had = known.get(key); if (had !== undefined) return had; if (known.size > 6000) known.clear();
    const c = { x: i * PATCH, z: j * PATCH }, r = roll(c, 10), p = { x: c.x + roll(c, 11) * PATCH, z: c.z + roll(c, 12) * PATCH }, l = r < 0.5 ? lie(p.x, p.z) : null, what = l && upFrom(l, r);
    const g = what ? { what, ...p, y: ground(p.x, p.z), yaw: roll(c, 13) * 6.28, size: 0.85 + 0.35 * roll(c, 14) } : null; known.set(key, g); return g;
  };
  return (at, far) => { const out: Growing[] = []; for (let i = n(at.x - far); i <= n(at.x + far); i++) for (let j = n(at.z - far); j <= n(at.z + far); j++) { const g = spot(i, j); if (g && Math.hypot(g.x - at.x, g.z - at.z) <= far) out.push(g); } return out; };
}
/** What it is called in a save, among the places that have been picked. */
export const wildKey = (g: Growing) => `wild:${g.what}:${g.x.toFixed(1)},${g.z.toFixed(1)}`;
/** The one before somebody, near enough to reach. */
export function reach(all: readonly Growing[], you: { x: number; y: number; z: number; yaw: number }, far = 1.7): Growing | null {
  let best: Growing | null = null, near = far;
  for (const g of all) { const x = g.x - you.x, z = g.z - you.z, d = Math.hypot(x, z); if (d >= near || Math.abs(g.y - you.y) > 1.9 || (d > 0.4 && (-Math.sin(you.yaw) * x - Math.cos(you.yaw) * z) / d < 0.55)) continue; near = d; best = g; }
  return best;
}
