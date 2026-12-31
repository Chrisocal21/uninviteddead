/** A pretend player, to try playing together alone. It has its own room rules and its own body, and is heard through the same messages as a real one. Pure rules but for the ground it walks on. */
import type { Pt } from '../land/valley/types';
import { GUNS } from '../gun/rules';
import type { PlayerState } from '../player/state';
import { Walker, type Ground } from '../player/walker';
import type { Link } from './link';
import { write } from './msg';
import { Room } from './room';

export type World = { /** The way on foot between two spots close by, or null. */ path(a: Pt, b: Pt): Pt[] | null; /** Spots worth walking to. */ places: readonly Pt[]; /** Where you are. */ you(): Pt; /** It is dark. */ dark(): boolean };
type Does = 'walk' | 'come' | 'look' | 'aim' | 'crouch' | 'eat' | 'swing';
/** How long each takes at least and at most (s), and how likely it is when they stop. */
const LONG: Record<Exclude<Does, 'walk' | 'come'>, [number, number, number]> = { look: [1.5, 4, 5], aim: [2, 4, 3], crouch: [2.5, 5, 2], eat: [3, 3, 2], swing: [1.6, 1.6, 1] };
/** They look for you about this often (s), and stop this near (m). A way is looked for no further off than this in one go (m). */
const VISITS = [35, 70] as const, NEAR = 2.4, HOP = 19;
export class Bot {
  readonly walker: Walker; readonly room: Room; does: Does = 'look'; private t = 0; private long = 1; private way: Pt[] = []; private goal: Pt | null = null; private visit: number; private shots = 0; private shot = false; private ammo = GUNS.pistol.magazine; private runs = false; private stuck = 0; private asked = 0; private pitch = 0; private to = 0;
  constructor(private link: Link, ground: (who: () => Walker) => Ground, private world: World, at: Pt & { yaw: number }, born: number, private rnd: () => number = Math.random) {
    this.walker = new Walker(ground(() => this.walker)); this.walker.place(at.x, at.z, at.yaw); this.to = at.yaw; this.visit = this.between(...VISITS); this.room = new Room('pretend-player', born);
    link.hear((raw) => { const out = [] as Parameters<Room['hear']>[3]; this.room.hear(raw, this.now, null, out); for (const m of out!) link.send(write(m)); });
  }
  private now = 0;
  private between(a: number, b: number) { return a + (b - a) * this.rnd(); }
  /** What next. */
  private next() {
    this.t = 0; this.shot = false; this.pitch = 0; const you = this.world.you(), far = Math.hypot(you.x - this.walker.x, you.z - this.walker.z);
    if (this.visit <= 0 && far > NEAR + 1) { this.does = 'come'; this.goal = null; this.way = []; this.runs = far > 25; return; }
    if (this.does !== 'walk' && this.rnd() < 0.8) { this.does = 'walk'; this.way = []; this.runs = this.rnd() < 0.25; if (!this.goal || this.rnd() < 0.3) this.goal = this.world.places[Math.floor(this.rnd() * this.world.places.length)] ?? null; this.long = this.between(5, 14); return; }
    const all = Object.entries(LONG) as [Exclude<Does, 'walk' | 'come'>, [number, number, number]][]; let k = this.rnd() * all.reduce((n, [, l]) => n + l[2], 0); const [does, [a, b]] = all.find(([, l]) => (k -= l[2]) <= 0) ?? all[0];
    this.does = does; this.long = this.between(a, b); this.to = this.walker.yaw + this.between(-1.6, 1.6);
  }
  /** Some of the way to there: a spot near by in that direction with a way to it. */
  private find(to: Pt) {
    const w = this.walker, far = Math.hypot(to.x - w.x, to.z - w.z), a = Math.atan2(to.x - w.x, to.z - w.z) + (this.asked ? this.between(-1.3, 1.3) : 0), r = Math.min(far, this.between(HOP * 0.5, HOP)), at = far < HOP && !this.asked ? to : { x: w.x + Math.sin(a) * r, z: w.z + Math.cos(a) * r };
    this.way = this.world.path(w, at) ?? []; this.asked = this.way.length ? 0 : this.asked + 1; if (this.asked > 6) { this.goal = null; this.asked = 0; }
  }
  private go(dt: number, run: boolean) {
    const w = this.walker; while (this.way.length > 1 && Math.hypot(this.way[0].x - w.x, this.way[0].z - w.z) < 0.8) this.way.shift(); const at = this.way[0]; if (!at) return this.walker.update(dt, { forward: 0, strafe: 0, run: false, crouch: false, jump: false });
    if (this.way.length === 1 && Math.hypot(at.x - w.x, at.z - w.z) < 0.6) { this.way = []; }
    const want = Math.atan2(w.x - at.x, w.z - at.z), off = Math.atan2(Math.sin(want - w.yaw), Math.cos(want - w.yaw)); w.yaw += Math.sign(off) * Math.min(Math.abs(off), dt * 6); this.stuck = w.speed < 0.6 ? this.stuck + dt : 0; if (this.stuck > 1.5) { this.stuck = 0; this.way = []; this.asked = 1; }
    w.update(dt, { forward: Math.max(0, Math.cos(off)), strafe: this.stuck > 0.5 ? 0.8 : 0, run, crouch: false, jump: false });
  }
  /** A frame of its life, and what it has to say about it. */
  update(dt: number, now: number) {
    this.now = now; this.t += dt; this.visit -= dt; const w = this.walker, still = { forward: 0, strafe: 0, run: false, crouch: this.does === 'crouch', jump: false };
    if (this.does === 'walk') { if (!this.way.length && this.goal) this.find(this.goal); this.go(dt, this.runs); if (this.t > this.long || !this.goal) this.next(); else if (Math.hypot(this.goal.x - w.x, this.goal.z - w.z) < 3) { this.goal = null; this.next(); } }
    else if (this.does === 'come') {
      const you = this.world.you(), far = Math.hypot(you.x - w.x, you.z - w.z); if (far < NEAR || this.t > 60) { this.visit = this.between(...VISITS); this.does = 'look'; this.t = 0; this.long = 5; this.to = Math.atan2(w.x - you.x, w.z - you.z); }
      else { if (!this.way.length || Math.hypot(this.way.at(-1)!.x - you.x, this.way.at(-1)!.z - you.z) > HOP + 4) this.find(you); this.go(dt, this.runs && far > 8); }
    } else {
      const off = Math.atan2(Math.sin(this.to - w.yaw), Math.cos(this.to - w.yaw)); w.yaw += Math.sign(off) * Math.min(Math.abs(off), dt * 2); w.update(dt, still);
      if (this.does === 'aim' && !this.shot && this.t > this.long * 0.6 && this.ammo > 0) { this.shot = true; if (this.rnd() < 0.5) { this.shots++; if (--this.ammo <= 0) this.ammo = GUNS.pistol.magazine; } } if (this.t > this.long) this.next();
    }
    const { out } = this.room.tick(now, this.state(), null); for (const m of out) this.link.send(write(m));
  }
  state(): PlayerState {
    const w = this.walker, blade = this.does === 'swing'; return {
      x: w.x, y: w.y, z: w.z, yaw: w.yaw, pitch: this.pitch, speed: w.speed, grounded: w.grounded, running: w.running, crouched: w.crouched, prone: w.prone, lean: 0, climbing: w.climbing, gun: blade ? 'hatchet' : 'pistol', ammo: this.ammo, aiming: this.does === 'aim', reload: null,
      bash: blade && this.t < 1.6 ? (this.t / 0.8) % 1 : null, shots: this.shots, down: false, use: this.does === 'eat' ? { what: 'eat', k: Math.min(0.99, this.t / this.long), item: 'jerky' } : null, ...(this.world.dark() ? { light: true } : {}),
    };
  }
}
