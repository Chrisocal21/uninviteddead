/** What a straggler does: wander, hunt what it sees or hears, strike, reel and fall. Pure rules, no drawing. */
import type { Vec } from '../gun/cast';
import type { Pt } from '../land/valley/types';

export type Kind = 'walker' | 'jogger';
/** Speeds in m/s. You walk at 4.4 and run at 7.2, so you can outrun either. */
export const KINDS: Record<Kind, { hunt: number; roam: number }> = { walker: { hunt: 1.7, roam: 0.6 }, jogger: { hunt: 3.9, roam: 0.7 } };
export const HEALTH = 100, HEADSHOT = 4, BITE = 14;
/** How far they see (m), and half how wide (radians). Right beside you they notice you anyway. */
export const SIGHT = 38, WIDE = 1.25, BESIDE = 2.5;
/** How far off they hear you (m). */
export const HEARD = { shot: 75, run: 15, walk: 6, crouch: 1.5, crawl: 0.8, still: 0 };
/** Seconds they keep after you once you are out of sight. */
export const MEMORY = 9;
const REACH = 1.25, LANDS = 1.65, WINDUP = 0.5, STRIKE = 1.15;
/** Seconds it reels for: from being hurt, and from being knocked back. */
export const REEL = 0.4, KNOCKED = 0.75;

export const canSee = (me: Pt, facing: Pt, you: Pt) => {
  const x = you.x - me.x, z = you.z - me.z, d = Math.hypot(x, z);
  return d < BESIDE || (d < SIGHT && x * facing.x + z * facing.z > Math.cos(WIDE) * d);
};

export type Sense = { me: Pt; you: Pt; /** You are in plain view. */ sees: boolean; /** Something was heard here. */ noise: Pt | null; /** You are down. */ over?: boolean; /** A dead animal nearby. */ meal?: Pt | null };
/** How far off they smell a dead animal (m), and how near they kneel to it. */
export const SMELLS = 34, KNEELS = 0.95;
export class Mind {
  state: 'wander' | 'hunt' | 'strike' | 'reel' | 'dead' = 'wander';
  health = HEALTH;
  /** Seconds in this state. */
  time = 0;
  goal: Pt | null = null;
  /** On its knees at a dead animal. */ feeds = false;
  private lost = Infinity; private rest = 0; private steady = 0; private landed = false; /** How long this time (s). */ reel = REEL;
  constructor(readonly kind: Kind, private rnd: () => number) { this.rest = rnd() * 5; }

  /** It knows where you are, seen or not. */
  hold(at: Pt) { if (this.state === 'dead') return; this.lost = 0; this.goal = { x: at.x, z: at.z }; }

  private to(s: Mind['state']) { this.state = s; this.time = 0; this.landed = false; }
  /** How fast it wants to go. */
  get pace() { return this.state === 'hunt' ? KINDS[this.kind].hunt : this.state === 'wander' && this.goal ? KINDS[this.kind].roam : 0; }

  /** True once, when a strike lands. */
  update(dt: number, s: Sense): boolean {
    if (this.state === 'dead') { this.time += dt; return false; }
    this.time += dt; this.steady -= dt; this.feeds = false;
    const gap = Math.hypot(s.you.x - s.me.x, s.you.z - s.me.z), there = this.goal !== null && Math.hypot(this.goal.x - s.me.x, this.goal.z - s.me.z) < 0.7;
    if (s.over) this.lost = Infinity;
    else if (s.sees) { this.lost = 0; this.goal = { ...s.you }; }
    else {
      this.lost += dt;
      if (s.noise) { this.lost = Math.min(this.lost, 1); this.goal = { ...s.noise }; }
    }
    if (this.state === 'reel') { if (this.time >= this.reel) this.to('hunt'); return false; }
    if (this.state === 'strike') {
      if (this.time >= STRIKE) this.to('hunt');
      else if (!this.landed && this.time >= WINDUP) { this.landed = true; return !s.over && gap < LANDS; }
      return false;
    }
    if (this.lost < MEMORY) {
      if (this.state !== 'hunt') this.to('hunt');
      if (s.sees && gap < REACH) this.to('strike');
      else if (there && !s.sees) { this.lost = Math.max(this.lost, MEMORY - 2.5); this.goal = this.goal && { x: s.me.x + (this.rnd() - 0.5) * 8, z: s.me.z + (this.rnd() - 0.5) * 8 }; } // where you were: look about
      return false;
    }
    if (this.state !== 'wander') { this.to('wander'); this.goal = null; this.rest = 2; }
    if (s.meal) { const far = Math.hypot(s.meal.x - s.me.x, s.meal.z - s.me.z); if (far < KNEELS + (this.goal ? 0 : 0.5)) { this.goal = null; this.rest = 1.5; this.feeds = true; return false; } if (far < SMELLS) { if (!this.goal || Math.hypot(this.goal.x - s.meal.x, this.goal.z - s.meal.z) > 0.5) this.time = 0; if (this.time < 40) { this.goal = { x: s.meal.x, z: s.meal.z }; return false; } } }
    if (this.goal && (there || this.time > 25)) { this.goal = null; this.rest = 2 + this.rnd() * 7; }
    if (!this.goal && (this.rest -= dt) <= 0) { const a = this.rnd() * Math.PI * 2, r = 5 + this.rnd() * 14; this.goal = { x: s.me.x + Math.cos(a) * r, z: s.me.z + Math.sin(a) * r }; this.time = 0; }
    return false;
  }

  /** Only watched: somebody else's computer thinks for it. */
  pass(dt: number) { this.time += dt; this.steady -= dt; }

  /** Being hit always tells it where you are. A shove always staggers it. True if this was the end of it. */
  hurt(damage: number, from: Pt, shove = false): boolean {
    if (this.state === 'dead') return false;
    this.health -= damage; this.lost = Math.min(this.lost, 1); this.goal = { ...from };
    if (this.health <= 0) { this.to('dead'); return true; }
    if (this.steady <= 0 || shove) { this.to('reel'); this.reel = shove ? KNOCKED : REEL; this.steady = 1; }
    return false;
  }
}

/** Where this look meets a ball, or null. `d` is one metre long. */
export function ball(o: Vec, d: Vec, at: Vec, r: number): number | null {
  const x = o.x - at.x, y = o.y - at.y, z = o.z - at.z, b = x * d.x + y * d.y + z * d.z, q = b * b - (x * x + y * y + z * z - r * r); if (q < 0) return null;
  const t = -b - Math.sqrt(q); return t > 0 ? t : null;
}
/** Where a bullet meets a standing body: how far along, and whether it is the head. `d` is one metre long. */
export function struck(o: Vec, d: Vec, feet: Vec, head: Vec): { distance: number; head: boolean } | null {
  const x = o.x - head.x, y = o.y - head.y, z = o.z - head.z, b = x * d.x + y * d.y + z * d.z, q = b * b - (x * x + y * y + z * z - 0.15 * 0.15);
  if (q >= 0 && -b - Math.sqrt(q) > 0) return { distance: -b - Math.sqrt(q), head: true };
  // the body: a leaning round post from the feet to the neck
  let t = ((feet.x + head.x) / 2 - o.x) * d.x + ((feet.z + head.z) / 2 - o.z) * d.z, k = d.x * d.x + d.z * d.z;
  if (k < 1e-6) return null;
  t /= k;
  const h = o.y + d.y * t, up = (h - feet.y) / (head.y - feet.y);
  if (t < 0 || up < 0 || up > 0.95) return null;
  return Math.hypot(o.x + d.x * t - feet.x - (head.x - feet.x) * up, o.z + d.z * t - feet.z - (head.z - feet.z) * up) < 0.27 ? { distance: Math.max(0, t - 0.2), head: false } : null;
}
