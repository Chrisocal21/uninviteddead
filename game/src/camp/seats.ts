/** Four places to sit round a campfire. Nothing stands there until you put something down. Pure rules, no drawing. */
import type { Pt } from '../land/valley/types';

type V = Pt & { y: number };
/** How far from the fire, how many, how near you have to be to see them, and for how long after you made the fire you see them with nothing to put there (m, s). */
export const SIT_AT = { off: 1.45, many: 4, near: 5, shown: 60 } as const;
/** So much room each needs, and how near something has to stand to fill one (m). */
const ROOM = 0.24, TAKEN = 0.6;
/** `yaw`: a seat put down here faces the fire. */
export type SeatSpot = V & { yaw: number };
/** The ones that are free. `taken`: whatever stands or lies about. */
export function seatSpots(f: V, taken: readonly Pt[], g: { floorAt(x: number, z: number): number; wet(x: number, z: number): boolean; blocked(x: number, z: number, r: number): boolean }): SeatSpot[] {
  return Array.from({ length: SIT_AT.many }, (_, i) => { const a = Math.PI / 4 + (i * 2 * Math.PI) / SIT_AT.many, x = f.x + Math.sin(a) * SIT_AT.off, z = f.z + Math.cos(a) * SIT_AT.off; return { x, y: g.floorAt(x, z), z, yaw: Math.atan2(f.x - x, f.z - z) }; })
    .filter((s) => Math.abs(s.y - f.y) < 0.6 && !g.wet(s.x, s.z) && !taken.some((p) => Math.hypot(p.x - s.x, p.z - s.z) < TAKEN) && !g.blocked(s.x, s.z, ROOM));
}
/** The one you look at on the ground, or null. */
export function seatSeen(all: readonly SeatSpot[], eye: V, d: V, far = 3): SeatSpot | null {
  let best: SeatSpot | null = null, near = 0.42; if (d.y > -0.05) return null;
  for (const s of all) { const t = (s.y - eye.y) / d.y, off = Math.hypot(eye.x + d.x * t - s.x, eye.z + d.z * t - s.z); if (t > 0 && t < far && off < near) { near = off; best = s; } } return best;
}
