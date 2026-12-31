/** The light of a shot: a blink that lights up what is in front of you. Pure rules, no drawing. It borrows the flashlight's lamp for as long as it lasts. */
import { softer } from '../player/torch';
import type { GunId } from './rules';

/** How bright, how long (s), half how wide (radians), how soft the edge, and how far it reaches (m). */
export const FLASH = { pistol: 95, shotgun: 170, pump: 150, rifle: 165, lasts: 0.08, wide: 1.15, soft: 1, far: 40, color: '#ffb869' };
/** How much of it you see by day. */
const BY_DAY = 0.08;
export class Flash {
  private left = 0; private bright = 0;
  /** `gap`: how far off what you hit is (m). `dark`: 0 by day to 1 at night. */
  fire(gun: GunId, gap: number, dark: number) { this.left = FLASH.lasts; this.bright = FLASH[gun] * Math.max(0.12, softer(gap)) * (BY_DAY + (1 - BY_DAY) * Math.min(1, Math.max(0, dark))); }
  /** How bright it is in this picture. The first one after a shot always has all of it, however slow the game is. */
  update(dt: number): number { if (this.left <= 0) return 0; const now = this.bright * (this.left / FLASH.lasts) ** 1.5; this.left -= dt; return now; }
}
