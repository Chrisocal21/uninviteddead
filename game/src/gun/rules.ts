/** What the guns can do, and firing, reloading and swapping. Pure rules, no drawing. Numbers from Zombie Siege (`src/config.ts`). */
export type GunId = 'pistol' | 'shotgun';
export type GunStats = {
  name: string; /** For each pellet. */ damage: number; pellets: number; /** Half the angle the pellets scatter in (radians). */ spread: number;
  between: number; magazine: number; reload: number; range: number; /** How far the view jumps (radians). */ kick: number; /** What it does to a body it drops (m/s). */ push: number; /** How far shots stray from the hip, against usual. */ hip?: number;
};
export const GUNS: Record<GunId, GunStats> = {
  pistol: { name: 'Service pistol', damage: 25, pellets: 1, spread: 0.004, between: 0.15, magazine: 12, reload: 1.9, range: 60, kick: 0.009, push: 1.8 },
  /** A sawed-off: terrible past a room's length, and it jumps. */ shotgun: { name: 'Sawed-off shotgun', damage: 22, pellets: 8, spread: 0.095, between: 0.45, magazine: 2, reload: 2.3, range: 22, kick: 0.045, push: 5 },
};
export const GUN_IDS = Object.keys(GUNS) as GunId[];

/** Things to hit with, once you have found one. Quiet, and they never run out. `shove`: it knocks them back. */
export type MeleeId = 'hunting' | 'stone' | 'hatchet';
export type Swing = { /** How long it takes, and when it lands (s). */ seconds: number; lands: number; /** From your eyes (m). */ reach: number; damage: number; push: number; shove: boolean };
export const MELEE: Record<MeleeId, Swing & { name: string }> = {
  hunting: { name: 'Hunting knife', seconds: 0.42, lands: 0.14, reach: 1.75, damage: 36, push: 1, shove: false },
  stone: { name: 'Stone knife', seconds: 0.48, lands: 0.16, reach: 1.7, damage: 26, push: 1, shove: false },
  hatchet: { name: 'Hatchet', seconds: 0.85, lands: 0.32, reach: 2, damage: 60, push: 3.2, shove: true },
};
export const MELEE_IDS = Object.keys(MELEE) as MeleeId[];
export type HeldId = GunId | MeleeId;
export const HELD_IDS: HeldId[] = [...GUN_IDS, ...MELEE_IDS];
export const isGun = (id: HeldId): id is GunId => id in GUNS;
/** Seconds after a swap before you can fire. */
export const SWAP = 0.4;

/** Hitting with the gun: how long it takes, when it lands (s), how far it reaches from your eyes (m), and what it does. */
export const BASH: Swing = { seconds: 0.62, lands: 0.2, reach: 1.9, damage: 35, push: 2.8, shove: true };
/** With a blade in one hand the other shoves them off you: it hardly hurts, but it buys you room. */
export const SHOVE: Swing = { seconds: 0.6, lands: 0.15, reach: 1.7, damage: 6, push: 3.4, shove: true };
/** From behind a raised blade: slower and it takes more out of you, but it sends them right back. */
export const KICK: Swing = { seconds: 0.85, lands: 0.27, reach: 2, damage: 18, push: 6, shove: true };
/** Hits that do not use what is in your hand. */
export type Off = 'shove' | 'kick';
export const OFF: Record<Off, Swing> = { shove: SHOVE, kick: KICK };
/** A blade held up. `takes`: how much of a blow still gets through, or of a big animal's. `costs`: energy for each. `wide`: how far to each side it helps (radians). */
export const GUARD = { takes: 0.15, beast: 0.5, costs: 7, wide: 1.2 };
/** Is a blow from there one you can stop, facing this way? */
export function stops(me: { x: number; z: number; yaw: number }, from: { x: number; z: number }): boolean { const x = from.x - me.x, z = from.z - me.z, d = Math.hypot(x, z); return d < 1e-3 || (-Math.sin(me.yaw) * x - Math.cos(me.yaw) * z) / d > Math.cos(GUARD.wide); }
export const swingOf = (id: HeldId): Swing => (isGun(id) ? BASH : MELEE[id]);
/** Where a weapon's numbers come from: as it was made, or with parts on it (`parts.ts`). `swap`: seconds after taking it in hand before you can use it. */
export type Numbers = { gun(id: GunId): GunStats; swing(id: HeldId): Swing; swap(id: HeldId): number };
export const PLAIN: Numbers = { gun: (id) => GUNS[id], swing: swingOf, swap: () => SWAP };

export type Wants = { /** The trigger was pressed since last time. */ fire?: boolean; reload?: boolean; swap?: boolean; /** This one. `melee`: what you hit with, or the next of them. */ pick?: GunId | 'melee' | null; bash?: boolean; /** The blade is held up. */ guard?: boolean };
export type Happened = 'shot' | 'dry' | 'reload' | 'loaded' | 'swap' | 'swing' | 'bash';

/** Half the angle a shot can stray by (radians). From the hip it depends on how you move; at your eye, hardly at all. */
export function strayOf(gun: GunStats, s: { /** 0 to 1. */ aim: number; speed: number; grounded: boolean; crouched: number; prone: number; /** 0 to 1: how much the last shots still shake it. */ heat: number }): number {
  const hip = (0.012 + s.speed * 0.0035) * (1 - 0.3 * s.crouched - 0.25 * s.prone) * (gun.hip ?? 1) + (s.grounded ? 0 : 0.045);
  return gun.spread * (1 - 0.5 * s.aim) + hip * (1 - s.aim) + s.heat * (0.016 - 0.012 * s.aim);
}

export class Arms {
  id: HeldId = 'pistol';
  /** Shots fired so far, by either gun. */
  shots = 0;
  readonly ammo: Record<GunId, number>;
  private cool = 0; private left = 0; private swing = 0; private landed = false; private stuck = 0;
  /** This hit is with the free hand, or a foot. */ off: Off | null = null;
  /** `spare`: rounds carried beyond what is loaded. `blades`: what there is to hit with. `can`: what each of them can do. */
  constructor(readonly spare: Record<GunId, number>, private blades: () => MeleeId[] = () => [], private can: Numbers = PLAIN) { this.ammo = { pistol: can.gun('pistol').magazine, shotgun: can.gun('shotgun').magazine }; }

  /** 0 to 1 through a reload, or null. */
  get reloading(): number | null { return this.left > 0 && isGun(this.id) ? 1 - this.left / this.can.gun(this.id).reload : null; }

  private other(w: Wants): HeldId {
    const mine = this.blades(), next = (all: HeldId[]) => all[(all.indexOf(this.id) + 1) % all.length];
    if (w.pick === 'melee') return mine.length ? next(mine) : this.id;
    return w.pick ?? (w.swap ? next([...GUN_IDS, ...mine]) : this.id);
  }

  /** What this hit does. */
  get hit(): Swing { return this.off ? OFF[this.off] : this.can.swing(this.id); }
  /** 0 to 1 through a hit, or null. */
  get bashing(): number | null { return this.swing > 0 ? 1 - this.swing / this.hit.seconds : null; }
  /** It met something: it stays there this long (s) before it goes on. */
  catch(seconds: number) { if (this.swing > 0) this.stuck = seconds; }

  update(dt: number, w: Wants): Happened[] {
    const out: Happened[] = [], { id, hit } = this;
    this.cool = Math.max(0, this.cool - dt);
    if (this.left > 0 && isGun(id)) {
      this.left -= dt;
      if (this.left <= 0) { // rounds only move once the reload is done
        const n = Math.max(0, Math.min(this.can.gun(id).magazine - this.ammo[id], this.spare[id]));
        this.left = 0; this.ammo[id] += n; this.spare[id] -= n;
        out.push('loaded');
      }
    }
    if (this.swing > 0) {
      if (this.stuck > 0) { const wait = Math.min(dt, this.stuck); this.stuck -= wait; dt -= wait; }
      this.swing = Math.max(0, this.swing - dt);
      if (!this.landed && this.swing <= hit.seconds - hit.lands) { this.landed = true; out.push('bash'); }
      if (this.swing > 0) return out; // both hands are busy
    }
    if (w.bash || (w.fire && !isGun(id) && this.cool <= 0)) { this.left = 0; this.off = !w.bash || isGun(id) ? null : w.guard ? 'kick' : 'shove'; this.swing = this.hit.seconds; this.landed = false; this.stuck = 0; return [...out, 'swing']; } // so does this
    const other = this.other(w);
    if (other !== id) { // this drops a reload half done
      this.id = other;
      this.left = 0; this.cool = this.can.swap(other);
      return [...out, 'swap'];
    }
    if (!isGun(id)) return out;
    const gun = this.can.gun(id), can = this.left <= 0 && this.ammo[id] < gun.magazine && this.spare[id] > 0;
    if (w.fire && this.left <= 0 && this.cool <= 0) {
      if (this.ammo[id] > 0) { this.ammo[id]--; this.shots++; this.cool = gun.between; return [...out, 'shot']; }
      out.push('dry');
      if (can) { this.left = gun.reload; out.push('reload'); }
      return out;
    }
    if (w.reload && can) { this.left = gun.reload; out.push('reload'); }
    return out;
  }
}
