/** "I am stuck" in the pause menu: the nearest ground where nothing is in your way. Pure rules, no world. */
type At = { x: number; z: number };
/** How far off to begin looking (m): the first time you say it, the second, the third. */
export const NEAREST = [0.5, 2.5, 6] as const;
const MOST = 25, STEP = 0.35;
/** The last time it moved you: where to, when, and which step that was. */
export type Moved = At & { n: number; t: number };
/** Which step this is. It did not help if you are still there a moment later. */
export const stepsOut = (last: Moved | null, you: At, now: number): number => (last && now - last.t < 90 && Math.hypot(you.x - last.x, you.z - last.z) < 1.5 ? Math.min(last.n + 1, NEAREST.length - 1) : 0);
/** Rings around you, the nearest first. */
export function looseAt(you: At, free: (x: number, z: number) => boolean, from: number = NEAREST[0]): At | null {
  for (let r = from; r <= MOST; r += STEP) { const n = Math.max(12, Math.ceil((r * Math.PI * 2) / 0.5)); for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, x = you.x + Math.cos(a) * r, z = you.z + Math.sin(a) * r; if (free(x, z)) return { x, z }; } }
  return null;
}
