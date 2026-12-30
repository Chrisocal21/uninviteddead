/** What a companion calls out when the dead come at you from where you do not look. Pure rules, no sound. */
import type { Pt } from '../land/valley/types';
import type { Stance } from './post';

export type Side = 'in front of you' | 'on your right' | 'behind you' | 'on your left';
/** Which way from you it is. */
export function sideOf(you: Pt & { yaw: number }, p: Pt): Side {
  const x = p.x - you.x, z = p.z - you.z, on = -x * Math.sin(you.yaw) - z * Math.cos(you.yaw), right = x * Math.cos(you.yaw) - z * Math.sin(you.yaw);
  return Math.abs(right) > Math.abs(on) ? (right > 0 ? 'on your right' : 'on your left') : on > 0 ? 'in front of you' : 'behind you';
}
const COUNT = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six'];
export const many = (n: number) => COUNT[n] ?? 'A lot of them';
/** How far from you they notice something for you (m): a lookout sees most. How near is close (m). */
const SEES: Record<Stance, number> = { easy: 26, close: 14, back: 24, apart: 32 }, CLOSE = 7;
/** Between two calls, between two when it is urgent, and until the same one counts as news again (s). */
const WAIT = 7, URGENT = 2.5, NEWS = 30;

export class Lookout<F extends Pt & { hunts: boolean }> {
  private told = new Map<F, number>(); private wait = 0;
  /** The words, or null. `sees`: could they see it from where they are? */
  update(dt: number, you: Pt & { yaw: number }, foes: readonly F[], stance: Stance, sees: (f: F) => boolean): string | null {
    this.wait += dt; for (const [f, t] of this.told) if (t + dt > NEWS || !foes.includes(f)) this.told.delete(f); else this.told.set(f, t + dt);
    if (this.wait < URGENT) return null;
    let first: F | null = null, near = SEES[stance];
    for (const f of foes) { const d = Math.hypot(f.x - you.x, f.z - you.z); if (f.hunts && d < near && !this.told.has(f) && sideOf(you, f) !== 'in front of you' && (this.wait >= WAIT || d < CLOSE) && sees(f)) { first = f; near = d; } }
    if (!first) return null;
    const side = sideOf(you, first), all = foes.filter((f) => f.hunts && Math.hypot(f.x - you.x, f.z - you.z) < SEES[stance] && sideOf(you, f) === side);
    for (const f of all) this.told.set(f, 0); this.wait = 0;
    return `${many(all.length)} ${side}${near < CLOSE ? ', close' : ''}`;
  }
}
/** What they say when they point at one that has not noticed anybody. */
export const spotted = (you: Pt & { yaw: number }, f: Pt): string => `One of them ${sideOf(you, f)}, about ${Math.max(5, Math.round(Math.hypot(f.x - you.x, f.z - you.z) / 5) * 5)} m off. It has not seen us`;
