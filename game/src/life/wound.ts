/** A bad wound does not get better by itself: it stays until somebody patches you up, you or whoever is with you (Chris, Dec 30, 2026). Pure rules, no page. */
/** Hurt to under this much health, it is a bad one. */
export const BAD = 50;
/** Without medicine, so many pieces of cloth make a bandage that helps this much. */
export const STRIPS = 2, STRIP_HEALS = 20;

export class Wound {
  constructor(public open = false) {}
  /** Something hurt you, and this much health is left. True if that is what made it a bad one. */
  hit(health: number): boolean { if (this.open || health <= 0 || health >= BAD) return false; this.open = true; return true; }
  /** Health a second, out of what it would be without a wound. Being starved goes on. */
  mends(n: number): number { return this.open ? Math.min(0, n) : n; }
  /** It was seen to, or you woke up again after you died. */
  shut() { this.open = false; }
}
