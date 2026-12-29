/** What a companion does: follows, waits, comes back, and fights as much as you tell them to. Pure rules, no drawing. They make nothing out of nothing: a hatchet needs no rounds. */
import { SIZE, onCar, type Pose } from '../car/car';
import { MELEE } from '../gun/rules';
import type { Pt } from '../land/valley/types';

/** Stands in until Chris names the first one. */
export const NAME = 'Wes';
export type Order = 'follow' | 'wait';
export const MANNERS = ['passive', 'protective', 'aggressive'] as const;
export type Manner = (typeof MANNERS)[number];
export const MANNER: Record<Manner, { say: string; told: string; /** How near one of the dead has to be to them, and how far from you they go for it (m). */ sees: number; leash: number; /** Only those already after one of you. */ hunting: boolean }> = {
  passive: { say: 'stay out of fights', told: 'will stay out of fights', sees: 0, leash: 0, hunting: true },
  protective: { say: 'fight only what comes for you', told: 'will fight what comes for you', sees: 11, leash: 14, hunting: true },
  aggressive: { say: 'go after any dead nearby', told: 'will go after any dead nearby', sees: 20, leash: 26, hunting: false },
};
/** What is kept in a save. `met`: you have asked them along. */
export type Kept = { x: number; z: number; yaw: number; health: number; order: Order; manner: Manner; met: boolean };
/** At the side of the road near where you wake up, until you ask. */
export const FIRST: Kept = { x: 103.2, z: -21.9, yaw: 2.2, health: 100, order: 'wait', manner: 'protective', met: false };

const WEAPON = MELEE.hatchet;
/** They start after you when you are this far off, stop this near, run when further than this, and step aside when you are nearer than that (m). */
export const START = 3.4, STOP = 2.3, HURRY = 6.5, ASIDE = 1.05;
/** Past this they are walking to you somewhere out of sight (m), this fast (m/s), and turn up this near. */
export const LOST = 42, TREK = 3.8, TURNS_UP = 24;
/** Seconds between swings, until they get up without help, and from the last harm to when they mend. */
const REST = 0.55, CALM = 8;
export const UP = 50;

export type Foe = { x: number; z: number; hunts: boolean };
export type Sense<F extends Foe> = {
  me: Pt; you: Pt & { yaw: number; speed: number; running: boolean; crouched: boolean; down: boolean };
  foes: F[]; /** Is there a straight way to it? */ clear(f: F): boolean;
};
export type Act<F> = { to: Pt | null; run: boolean; crouch: boolean; face: Pt | null; /** Their swing lands on it now. */ hit: F | null };
const far = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.z - b.z);
/** How far in front of you something is (m). */
const before = (you: Pt & { yaw: number }, p: Pt) => -(p.x - you.x) * Math.sin(you.yaw) - (p.z - you.z) * Math.cos(you.yaw);

export class Companion<F extends Foe = Foe> {
  order: Order; manner: Manner; health: number; met: boolean;
  /** Seconds since they went down, or null while they are up. */
  down: number | null = null;
  after: F | null = null;
  private walking = false; private swung = 0; private landed = false; private rest = 0; private calm = CALM;
  constructor(k: Kept) { this.order = k.order; this.manner = k.manner; this.health = k.health; this.met = k.met; }

  /** 0 to 1 through a swing, or null. */
  get swing(): number | null { return this.swung > 0 ? 1 - this.swung / WEAPON.seconds : null; }

  /** The way they would behave if you told them to change. */
  next(): Manner { return MANNERS[(MANNERS.indexOf(this.manner) + 1) % MANNERS.length]; }

  /** Bitten. True if that put them down. */
  hurt(n: number): boolean {
    if (this.down !== null) return false;
    this.health = Math.max(0, this.health - n); this.calm = 0;
    if (this.health > 0) return false;
    this.down = 0; this.swung = 0; this.after = null; return true;
  }
  /** Back on their feet: better off with your help than without. */
  rise(helped: boolean) { if (this.down === null) return; this.down = null; this.health = helped ? 60 : 30; this.calm = this.rest = 0; }

  think(dt: number, s: Sense<F>): Act<F> {
    const { me, you } = s, gap = far(me, you), act: Act<F> = { to: null, run: false, crouch: you.crouched && this.order === 'follow', face: null, hit: null };
    if (this.down !== null) { this.down += dt; if (this.down > UP && !s.foes.some((f) => far(f, me) < 9)) this.rise(false); return act; }
    if ((this.calm += dt) > CALM) this.health = Math.min(100, this.health + dt * 1.5);
    this.rest -= dt;
    const how = MANNER[this.manner], home = this.order === 'follow' ? you : me, wanted = (f: F) => this.met && s.foes.includes(f) && (f.hunts || !how.hunting) && far(f, home) < how.leash;
    if (this.after && !wanted(this.after)) this.after = null;
    if (!this.after && this.swung <= 0) {
      let near = how.sees;
      for (const f of s.foes) { const d = far(f, me); if (d < near && wanted(f) && s.clear(f)) { near = d; this.after = f; } }
    }
    if (this.swung > 0) {
      this.swung = Math.max(0, this.swung - dt);
      if (!this.landed && WEAPON.seconds - this.swung >= WEAPON.lands) { this.landed = true; if (this.after && far(this.after, me) < WEAPON.reach) act.hit = this.after; }
      if (!this.swung) this.rest = REST;
      act.face = this.after; return act;
    }
    if (this.after) {
      const d = far(this.after, me); act.face = this.after; act.crouch = false;
      if (d >= WEAPON.reach - 0.35) { act.to = this.after; act.run = d > 4; } else if (this.rest <= 0) { this.swung = WEAPON.seconds; this.landed = false; }
      return act;
    }
    if (gap < ASIDE || (this.met && gap < 1.9 && you.speed > 0.5 && before(you, me) > 0.6 * gap)) { // out of your way, to whichever side is nearer
      const n = Math.sin(you.yaw), c = Math.cos(you.yaw), side = (me.x - you.x) * c - (me.z - you.z) * n >= 0 ? 1 : -1;
      act.to = { x: me.x + (side * c + n * 0.3) * 1.2, z: me.z + (-side * n + c * 0.3) * 1.2 }; act.run = you.running; return act;
    }
    if (this.order === 'wait' || you.down) { this.walking = false; if (gap < 5) act.face = you; return act; }
    this.walking = gap > (this.walking ? STOP : START);
    if (this.walking) { act.to = { x: you.x, z: you.z }; act.run = gap > HURRY || you.running; } else if (gap < 2.6 && you.speed < 0.2) act.face = you;
    return act;
  }
}

/** Where the passenger gets in and out, on the right side. */
export const DOOR = { left: -(SIZE.half + 0.55), ahead: 0.1 };
/** The next place to walk to on the way to that door: round the truck, never through it. */
export function toDoor(car: Pose, me: Pt): Pt {
  const dx = me.x - car.x, dz = me.z - car.z, s = Math.sin(car.yaw), c = Math.cos(car.yaw), left = dx * c - dz * s, on = dx * s + dz * c, out = SIZE.half + 0.75;
  if (left < -(SIZE.half + 0.25)) return onCar(car, DOOR.left, DOOR.ahead);
  const front = on > -0.4, end = front ? SIZE.front + 0.8 : SIZE.back - 0.8, past = front ? on > end - 0.35 : on < end + 0.35;
  return past ? onCar(car, -out, end) : onCar(car, Math.max(left, out), end);
}

/** One from a save. Whatever is missing or makes no sense is as a new game has it. */
export function keptOf(v: unknown, first: Kept, within: number): Kept {
  const s = (v && typeof v === 'object' ? v : {}) as Record<string, unknown>, n = (k: string) => (typeof s[k] === 'number' && Number.isFinite(s[k]) ? (s[k] as number) : null), x = n('x'), z = n('z');
  if (x === null || z === null || Math.max(Math.abs(x), Math.abs(z)) >= within) return { ...first };
  return { x, z, yaw: n('yaw') ?? 0, health: Math.min(100, Math.max(1, n('health') ?? 100)), order: s.order === 'follow' ? 'follow' : 'wait', manner: MANNERS.find((m) => m === s.manner) ?? 'protective', met: s.met === true };
}
