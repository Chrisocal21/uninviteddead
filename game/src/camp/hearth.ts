/** Your fire and where you stand: where a new one goes, and whether you are looking at the one beside you. Pure rules, no drawing. */
import type { Pt } from '../land/valley/types';
import type { Ground, Roll } from './bedroll';
import { pit, type Fire } from './camping';

type V = { x: number; y: number; z: number };
/** How far off the middle of your sight it still counts (radians): about what you see on the screen. */
const SIGHT = Math.cos(0.84);
/** Whether it is before your eyes. `ahead` is one metre long, `high`: how far it stands up (m). */
export const inView = (eye: V, ahead: V, at: V, high = 0.8): boolean => [0.1, high].some((up) => { const x = at.x - eye.x, y = at.y + up - eye.y, z = at.z - eye.z; return (x * ahead.x + y * ahead.y + z * ahead.z) / (Math.hypot(x, y, z) || 1) > SIGHT; });

/** Where else to try: how far round you (radians) and how far off (m), the nearest to where you look first. */
const TRIES = [1.4, 1.9, 1.1, 2.4].flatMap((far, i) => [0, 0.4, -0.4, 0.8, -0.8, 1.3, -1.3, 1.9, -1.9, 2.5, -2.5, Math.PI].map((turn) => ({ turn, far, least: Math.abs(turn) + i * 0.35 }))).sort((a, b) => a.least - b.least);
/** Where a campfire goes: in front of you, or on the nearest level and dry ground beside you. Why not, if there is none. */
export function spotFor(you: { x: number; z: number; yaw: number }, fires: Fire[], rolls: Roll[], g: Ground): (Pt & { y: number }) | string {
  const first = pit(you, fires, rolls, g); if (typeof first !== 'string' || first === 'There is a fire here already') return first;
  for (const { turn, far } of TRIES) { // `pit` looks 1.4 m ahead, so we stand it back or forward for the rest
    const yaw = you.yaw + turn, by = far - 1.4, p = pit({ x: you.x - Math.sin(yaw) * by, z: you.z - Math.cos(yaw) * by, yaw }, fires, rolls, g); if (typeof p !== 'string') return p;
  }
  return first;
}
