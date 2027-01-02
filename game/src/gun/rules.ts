/** What the guns can do, and firing, reloading and swapping. Pure rules, no drawing. Numbers from Zombie Siege (`src/config.ts`). */
export type GunId = 'pistol' | 'shotgun' | 'pump' | 'rifle';
export type GunStats = {
  name: string; /** For each pellet. */ damage: number; pellets: number; /** Half the angle the pellets scatter in (radians). */ spread: number;
  between: number; magazine: number; reload: number; range: number; /** How far the view jumps (radians). */ kick: number; /** What it does to a body it drops (m/s). */ push: number; /** How far shots stray from the hip, against usual. */ hip?: number;
  /** Its rounds go in one at a time: how long each takes (s). You can stop after any of them. `reload` is then all of them. */ each?: number;
};
export const GUNS: Record<GunId, GunStats> = {
  pistol: { name: 'Service pistol', damage: 25, pellets: 1, spread: 0.004, between: 0.15, magazine: 12, reload: 1.9, range: 60, kick: 0.009, push: 1.8 },
  /** A sawed-off: terrible past a room's length, and it jumps. */ shotgun: { name: 'Sawed-off shotgun', damage: 22, pellets: 8, spread: 0.095, between: 0.45, magazine: 2, reload: 2.3, range: 22, kick: 0.045, push: 5 },
  /** The same shells out of a long barrel: they stay together further, and there are five in it. Slow between shots, and slow to fill. */ pump: { name: 'Pump shotgun', damage: 22, pellets: 8, spread: 0.055, between: 0.85, magazine: 5, reload: 3.55, each: 0.66, range: 34, kick: 0.036, push: 5 },
  /** One long round at a time, a bolt to work by hand after each, and it goes where you point it as far as you can see. */ rifle: { name: 'Hunting rifle', damage: 150, pellets: 1, spread: 0.0011, between: 1.3, magazine: 4, reload: 3.4, each: 0.7, range: 260, kick: 0.04, push: 6.5, hip: 1.9 },
};
/** Yours from the start. Any other gun is a thing in your pack, like the hatchet: found, carried, left in a truck, lost with your bag. */
export const YOURS: readonly GunId[] = ['pistol'];
/** They share their shells. */
export const SHOTGUNS: readonly GunId[] = ['shotgun', 'pump'];
/** They share a key and a place on screen. */
export const LONG_GUNS: readonly GunId[] = ['shotgun', 'pump', 'rifle'];
/** Held in both hands, with a stock or a fore-end to hold on to. */
export const twoHands = (id: HeldId) => LONG_GUNS.includes(id as GunId);
/** Working the pump: how long after a shot it starts, and how long it takes (s). `first`: what the first shell takes on top, to turn the gun over. `home`: how long until your hand is back on the wood. */
export const PUMP = { after: 0.16, takes: 0.5, first: 0.25, home: 0.24 };
/** The same for a bolt: up, back, forward and down, with the hand that pulled the trigger. It stays open while you load, so it only has to be shut again. */
export const BOLT = { after: 0.26, takes: 0.92, first: 0.6, home: 0.42 };
export const workOf = (id: HeldId) => (id === 'rifle' ? BOLT : PUMP);
/** How far back the wood is, 0 to 1, this far through working the pump. */
export function pumped(k: number): number { const s = (a: number, b: number) => { const t = Math.min(1, Math.max(0, (k - a) / (b - a))); return t * t * (3 - 2 * t); }; return s(0, 0.4) * (1 - s(0.5, 0.88)); }
/** This far through working a bolt: how far its handle is up, how far it is back, and how much your hand is on it (0 to 1). */
export function bolted(k: number): { up: number; back: number; hand: number } { const s = (a: number, b: number) => { const t = Math.min(1, Math.max(0, (k - a) / (b - a))); return t * t * (3 - 2 * t); }; return { up: s(0.17, 0.3) * (1 - s(0.72, 0.84)), back: s(0.29, 0.47) * (1 - s(0.54, 0.73)), hand: s(0, 0.16) * (1 - s(0.84, 1)) }; }
export const GUN_IDS = Object.keys(GUNS) as GunId[];

/** Things to hit with, once you have found one. Quiet, and they never run out. `shove`: it knocks them back. */
export type MeleeId = 'hunting' | 'stone' | 'hatchet' | 'fireaxe' | 'stoneaxe' | 'pickaxe';
export type Swing = { /** How long it takes, and when it lands (s). */ seconds: number; lands: number; /** From your eyes (m). */ reach: number; damage: number; push: number; shove: boolean };
export const MELEE: Record<MeleeId, Swing & { name: string }> = {
  hunting: { name: 'Hunting knife', seconds: 0.42, lands: 0.14, reach: 1.75, damage: 36, push: 1, shove: false },
  stone: { name: 'Stone knife', seconds: 0.48, lands: 0.16, reach: 1.7, damage: 26, push: 1, shove: false },
  hatchet: { name: 'Hatchet', seconds: 0.85, lands: 0.32, reach: 2, damage: 60, push: 3.2, shove: true },
  /** Long and heavy, always in both hands: it knocks them flat and it takes its time. */ fireaxe: { name: 'Fire axe', seconds: 1.08, lands: 0.44, reach: 2.35, damage: 85, push: 4.6, shove: true },
  /** Made by hand out of a stone, and slow. It wears out (`loot/wear.ts`). */ stoneaxe: { name: 'Stone axe', seconds: 1, lands: 0.38, reach: 1.95, damage: 45, push: 2.8, shove: true },
  /** For rocks. */ pickaxe: { name: 'Stone pickaxe', seconds: 1.06, lands: 0.42, reach: 2, damage: 45, push: 2.8, shove: true },
};
export const MELEE_IDS = Object.keys(MELEE) as MeleeId[];
/** What cuts a tree down, the one you would rather use first. */
export const AXES = ['hatchet', 'fireaxe', 'stoneaxe'] as const;
export type AxeId = (typeof AXES)[number];
export const isAxe = (id: string): id is AxeId => (AXES as readonly string[]).includes(id);
/** What has a head on a handle: it is carried like an axe, and swings from above and from the side. */
export const isHafted = (id: string): id is AxeId | 'pickaxe' => isAxe(id) || id === 'pickaxe';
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
/** A knife's blows take turns: a quick thrust, a slash, another one back, and a heavy one from above. How long each takes and what it does, against the numbers in the table: over a round of them it comes to just that, and it never takes more of them than before to bring one of the dead down. */
export const KNIFE_TURNS = [{ time: 0.88, harm: 0.9 }, { time: 0.96, harm: 0.95 }, { time: 0.96, harm: 0.95 }, { time: 1.2, harm: 1.2 }] as const;
/** The `n`th blow, counted from 1. */
export function turnOf(s: Swing, id: HeldId, n: number): Swing { if (isGun(id) || isHafted(id) || n < 1) return s; const { time, harm } = KNIFE_TURNS[(n - 1) % KNIFE_TURNS.length]; return { ...s, seconds: s.seconds * time, lands: s.lands * time, damage: s.damage * harm }; }
/** Where a weapon's numbers come from: as it was made, or with parts on it (`parts.ts`). `swap`: seconds after taking it in hand before you can use it. */
export type Numbers = { gun(id: GunId): GunStats; swing(id: HeldId): Swing; swap(id: HeldId): number };
export const PLAIN: Numbers = { gun: (id) => GUNS[id], swing: swingOf, swap: () => SWAP };

export type Wants = { /** The trigger was pressed since last time. */ fire?: boolean; reload?: boolean; swap?: boolean; /** This one. `melee`: what you hit with, or the next of them. */ pick?: GunId | 'melee' | null; bash?: boolean; /** The blade is held up. */ guard?: boolean };
/** `rack`: the pump or the bolt goes back and forward, and the empty flies out. */
export type Happened = 'shot' | 'dry' | 'reload' | 'loaded' | 'rack' | 'swap' | 'swing' | 'bash';

/** Half the angle a shot can stray by (radians). From the hip it depends on how you move; at your eye, hardly at all. */
export function strayOf(gun: GunStats, s: { /** 0 to 1. */ aim: number; speed: number; grounded: boolean; crouched: number; prone: number; /** 0 to 1: how much the last shots still shake it. */ heat: number }): number {
  const hip = (0.012 + s.speed * 0.0035) * (1 - 0.3 * s.crouched - 0.25 * s.prone) * (gun.hip ?? 1) + (s.grounded ? 0 : 0.045);
  return gun.spread * (1 - 0.5 * s.aim) + hip * (1 - s.aim) + s.heat * (0.016 - 0.012 * s.aim);
}

export class Arms {
  id: HeldId = 'pistol';
  /** Shots fired so far, by any gun. */
  shots = 0;
  readonly ammo: Record<GunId, number>;
  private sharp: MeleeId | null = null; private just = false;
  private cool = 0; private left = 0; private swing = 0; private landed = false; private stuck = 0;
  /** How long this reload, or this shell, takes. */ private whole = 1; /** It was empty when you began to load. */ private fresh = false; /** Until the pump is worked, and what is left of working it (s). */ private wait = 0; private work = 0; /** Asked for while your hands were busy: done as soon as they are free. */ private due: 'fire' | 'reload' | null = null; private last: GunId = 'pump';
  /** This hit is with the free hand, or a foot. */ off: Off | null = null;
  /** Hits so far, with anything. */ private blow = 0;
  /** `spare`: rounds carried beyond what is loaded. `blades`: what there is to hit with. `can`: what each of them can do. */
  constructor(readonly spare: Record<GunId, number>, private blades: () => MeleeId[] = () => [], private can: Numbers = PLAIN, /** The guns you have. */ readonly guns: () => readonly GunId[] = () => YOURS) { this.ammo = { pistol: can.gun('pistol').magazine, shotgun: can.gun('shotgun').magazine, pump: 0, rifle: 0 }; }

  /** 0 to 1 through a reload, or through this shell of it, or null. */
  get reloading(): number | null { return this.left > 0 && isGun(this.id) ? 1 - this.left / this.whole : null; }
  /** 0 to 1 through working the pump, or null. */
  get racking(): number | null { return this.work > 0 ? 1 - this.work / workOf(this.id).takes : null; }
  has(id: HeldId) { return isGun(id) ? this.guns().includes(id) : this.blades().includes(id); }
  /** What was in your hand has left your pack: back to the pistol. */
  keep() { if (this.has(this.id)) return; this.id = 'pistol'; this.drop(); }
  /** The long gun its key and its place on screen stand for: the one in your hand, or the one you held last. */
  get shotgun(): GunId | null { return LONG_GUNS.includes(this.id as GunId) ? (this.id as GunId) : this.has(this.last) ? this.last : LONG_GUNS.find((g) => this.has(g)) ?? null; }
  /** The blade its key and its place on screen stand for: the one in your hand, the one you held last, or the first you have. */
  get blade(): MeleeId | null { return isGun(this.id) ? (this.sharp && this.has(this.sharp) ? this.sharp : this.blades()[0] ?? null) : this.id; }
  /** You just picked this one up: its key brings it. */
  took(id: MeleeId) { this.sharp = id; this.just = true; }
  /** Rounds in the guns you have. A shell is worth `shell` of them. */
  loaded(shell = 1): number { return this.guns().reduce((n, id) => n + this.ammo[id] * (id === 'pistol' ? 1 : shell), 0); }
  /** With all you carry for them. Not what you have no gun for yet. */
  get rounds(): number { return this.loaded() + (this.has('pistol') ? this.spare.pistol : 0) + (SHOTGUNS.some((g) => this.has(g)) ? this.spare.shotgun : 0) + (this.has('rifle') ? this.spare.rifle : 0); }
  /** Hands off whatever they were doing with it. */
  private drop() { this.left = this.wait = this.work = 0; this.due = null; }
  private begin(id: GunId, out: Happened[]) { const gun = this.can.gun(id); this.fresh = !this.ammo[id]; this.whole = this.left = gun.each ? gun.each + workOf(id).first : gun.reload; this.due = null; out.push('reload'); }
  /** No more shells: the hand goes home, and works the pump first if there was nothing in the barrel. A bolt stood open all along: shutting it is enough. */
  private shut(out: Happened[]) { const work = workOf(this.id); this.left = 0; if (this.fresh && this.ammo[this.id as GunId] && this.id !== 'rifle') { this.work = work.takes; out.push('rack'); } this.fresh = false; this.cool = Math.max(this.cool, this.work || work.home); }

  private other(w: Wants): HeldId {
    if (w.pick && w.pick !== 'melee' && w.pick !== 'shotgun' && !this.has(w.pick)) return this.id;
    const mine = this.blades(), next = (all: HeldId[]) => all[(all.indexOf(this.id) + 1) % all.length];
    if (w.pick === 'melee') return !mine.length ? this.id : isGun(this.id) || (this.just && this.sharp && this.has(this.sharp)) ? (isGun(this.id) ? this.blade! : this.sharp!) : next(mine);
    if (w.pick === 'shotgun') return LONG_GUNS.includes(this.id as GunId) ? next(LONG_GUNS.filter((g) => this.has(g))) : this.shotgun ?? this.id; // one key for all of them: again for the next one
    return w.pick ?? (w.swap ? next([...this.guns(), ...mine]) : this.id);
  }

  /** What this hit does. */
  get hit(): Swing { return this.off ? OFF[this.off] : turnOf(this.can.swing(this.id), this.id, this.blow); }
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
        const gun = this.can.gun(id), room = Math.max(0, Math.min(gun.magazine - this.ammo[id], this.spare[id])), n = gun.each ? Math.min(1, room) : room;
        this.left = 0; this.ammo[id] += n; this.spare[id] -= n;
        out.push('loaded');
        if (gun.each) { if (room > 1 && !this.due) this.whole = this.left = gun.each; else this.shut(out); }
      }
    }
    if (this.wait > 0) { this.wait -= dt; if (this.wait <= 0) { this.work = workOf(id).takes; out.push('rack'); } } else this.work = Math.max(0, this.work - dt);
    if (this.swing > 0) {
      if (this.stuck > 0) { const wait = Math.min(dt, this.stuck); this.stuck -= wait; dt -= wait; }
      this.swing = Math.max(0, this.swing - dt);
      if (!this.landed && this.swing <= hit.seconds - hit.lands) { this.landed = true; out.push('bash'); }
      if (this.swing > 0) return out; // both hands are busy
    }
    if (w.bash || (w.fire && !isGun(id) && this.cool <= 0)) { this.drop(); this.off = !w.bash || isGun(id) ? null : w.guard ? 'kick' : 'shove'; this.blow++; this.swing = this.hit.seconds; this.landed = false; this.stuck = 0; return [...out, 'swing']; } // so does this
    const other = this.other(w);
    if (other !== id) { // this drops a reload half done
      this.id = other; if (LONG_GUNS.includes(other as GunId)) this.last = other as GunId; if (!isGun(other)) { this.sharp = other; this.just = false; }
      this.drop(); this.cool = this.can.swap(other);
      return [...out, 'swap'];
    }
    if (!isGun(id)) return out;
    const gun = this.can.gun(id), can = this.left <= 0 && this.ammo[id] < gun.magazine && this.spare[id] > 0;
    if (gun.each && w.fire && this.left > 0) { this.due = 'fire'; if (this.ammo[id]) this.shut(out); return out; } // enough: the shell in your hand stays yours. With nothing in it yet, it shoots after this one
    if ((w.fire || this.due === 'fire') && this.left <= 0 && this.cool <= 0) {
      this.due = null;
      if (this.ammo[id] > 0) { this.ammo[id]--; this.shots++; this.cool = gun.between; if (gun.each) this.wait = workOf(id).after; return [...out, 'shot']; }
      out.push('dry');
      if (can) this.begin(id, out);
      return out;
    }
    if (gun.each && w.reload && can && this.cool > 0) this.due = 'reload'; // your hand is still on the pump
    if (can && this.cool <= 0 ? w.reload || this.due === 'reload' : w.reload && can && !gun.each) this.begin(id, out);
    return out;
  }
}
