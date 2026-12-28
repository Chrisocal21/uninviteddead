/** What the guns can do, and firing, reloading and swapping. Pure rules, no drawing. Numbers from Zombie Siege (`src/config.ts`). */
export type GunId = 'pistol' | 'shotgun';
export type GunStats = {
  name: string; /** For each pellet. */ damage: number; pellets: number; /** Half the angle the pellets scatter in (radians). */ spread: number;
  between: number; magazine: number; reload: number; range: number; /** How far the view jumps (radians). */ kick: number; /** What it does to a body it drops (m/s). */ push: number;
};
export const GUNS: Record<GunId, GunStats> = {
  pistol: { name: 'Service pistol', damage: 25, pellets: 1, spread: 0.004, between: 0.15, magazine: 12, reload: 1.9, range: 60, kick: 0.009, push: 1.8 },
  shotgun: { name: 'Double barrel shotgun', damage: 22, pellets: 8, spread: 0.075, between: 0.45, magazine: 2, reload: 2.3, range: 30, kick: 0.035, push: 5 },
};
export const GUN_IDS = Object.keys(GUNS) as GunId[];
/** Seconds after a swap before you can fire. */
export const SWAP = 0.4;

/** Hitting with the gun: how long it takes, when it lands (s), how far it reaches from your eyes (m), and what it does. */
export const BASH = { seconds: 0.62, lands: 0.2, reach: 1.9, damage: 35, push: 2.8 };

export type Wants = { /** The trigger was pressed since last time. */ fire?: boolean; reload?: boolean; swap?: boolean; /** This gun. */ pick?: GunId | null; bash?: boolean };
export type Happened = 'shot' | 'dry' | 'reload' | 'loaded' | 'swap' | 'swing' | 'bash';

/** Half the angle a shot can stray by (radians). From the hip it depends on how you move; at your eye, hardly at all. */
export function strayOf(gun: GunStats, s: { /** 0 to 1. */ aim: number; speed: number; grounded: boolean; crouched: number; prone: number; /** 0 to 1: how much the last shots still shake it. */ heat: number }): number {
  const hip = (0.012 + s.speed * 0.0035) * (1 - 0.3 * s.crouched - 0.25 * s.prone) + (s.grounded ? 0 : 0.045);
  return gun.spread * (1 - 0.5 * s.aim) + hip * (1 - s.aim) + s.heat * (0.016 - 0.012 * s.aim);
}

export class Arms {
  id: GunId = 'pistol';
  /** Shots fired so far, by either gun. */
  shots = 0;
  readonly ammo: Record<GunId, number>;
  private cool = 0; private left = 0; private swing = 0; private landed = false;
  /** `spare`: rounds carried beyond what is loaded. */
  constructor(readonly spare: Record<GunId, number>) { this.ammo = { pistol: GUNS.pistol.magazine, shotgun: GUNS.shotgun.magazine }; }

  /** 0 to 1 through a reload, or null. */
  get reloading(): number | null { return this.left > 0 ? 1 - this.left / GUNS[this.id].reload : null; }

  /** 0 to 1 through a hit with the gun, or null. */
  get bashing(): number | null { return this.swing > 0 ? 1 - this.swing / BASH.seconds : null; }

  update(dt: number, w: Wants): Happened[] {
    const out: Happened[] = [], gun = GUNS[this.id];
    this.cool = Math.max(0, this.cool - dt);
    if (this.left > 0) {
      this.left -= dt;
      if (this.left <= 0) { // rounds only move once the reload is done
        const n = Math.min(gun.magazine - this.ammo[this.id], this.spare[this.id]);
        this.left = 0; this.ammo[this.id] += n; this.spare[this.id] -= n;
        out.push('loaded');
      }
    }
    if (this.swing > 0) {
      this.swing = Math.max(0, this.swing - dt);
      if (!this.landed && this.swing <= BASH.seconds - BASH.lands) { this.landed = true; out.push('bash'); }
      if (this.swing > 0) return out; // both hands are busy
    }
    if (w.bash) { this.left = 0; this.swing = BASH.seconds; this.landed = false; return [...out, 'swing']; } // so does this
    const other = w.pick ?? (w.swap ? GUN_IDS[(GUN_IDS.indexOf(this.id) + 1) % GUN_IDS.length] : this.id);
    if (other !== this.id) { // this drops a reload half done
      this.id = other;
      this.left = 0; this.cool = SWAP;
      return [...out, 'swap'];
    }
    const can = this.left <= 0 && this.ammo[this.id] < gun.magazine && this.spare[this.id] > 0;
    if (w.fire && this.left <= 0 && this.cool <= 0) {
      if (this.ammo[this.id] > 0) { this.ammo[this.id]--; this.shots++; this.cool = gun.between; return [...out, 'shot']; }
      out.push('dry');
      if (can) { this.left = gun.reload; out.push('reload'); }
      return out;
    }
    if (w.reload && can) { this.left = gun.reload; out.push('reload'); }
    return out;
  }
}
