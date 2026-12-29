/** The companion in the world: gets their body where the rules in `companion.ts` want it, round walls, out of sight and back, and into the truck. */
import { Vector3, type Object3D } from 'three/webgpu';
import { onCar, type Pose } from '../car/car';
import type { Vec } from '../gun/cast';
import type { ItemId } from '../loot/loot';
import type { Pt } from '../land/valley/types';
import type { Figure } from '../player/figure';
import type { PlayerState } from '../player/state';
import { WALK, Walker, type Ground } from '../player/walker';
import type { Route } from '../zombie/route';
import { Companion, DOOR, LOST, TREK, TURNS_UP, toDoor, type Foe, type Kept } from './companion';

/** Where the passenger's hips are in the truck (m), how near the door they get in from, and how far off they are still drawn. */
const SEAT = new Vector3(-0.42, 0.74, -0.06), DOORWAY = 0.6, DRAWN = 170;
export type Truck = { car: Pose; object: Object3D; /** It is standing still. */ still: boolean; speed: number };
export type You = Pt & { y: number; yaw: number; speed: number; running: boolean; crouched: number; down: boolean; eye: Vec };
/** A shut door they can use. `side` is above 0 while somebody is on the side they came from. */
export type Way = { /** Where to stand before it. */ at: Pt; side(p: Pt): number; swing(open: boolean): boolean };
export type FriendOptions<F extends Foe> = {
  ground(who: () => Walker): Ground; route: Route; figure(ground: Ground): Figure;
  /** Is there nothing between these two? */ open(a: Vec, b: Vec): boolean;
  hit(f: F, from: Pt & { y: number; yaw: number }): void; swing(): void;
  /** They used this on a wound of their own. */ used(id: ItemId): void;
  /** The door, as they get in or out. */ door(): void; /** Up on their own again. */ up(): void;
  /** A shut door on the way there that they can walk up to, or null; how to open one; and how to shut one behind them. */
  doorTo(from: Pt, to: Pt): Way | null;
  /** A free spot beside the truck, or null. */ beside(): Pt | null;
};

export function createFriend<F extends Foe>(kept: Kept, o: FriendOptions<F>) {
  const mind = new Companion<F>(kept), ground = o.ground(() => walker), walker: Walker = new Walker(ground), figure = o.figure(ground), { object } = figure;
  /** In the truck, or walking somewhere you cannot see. */
  let aboard = false, trek = false, stuck = 0, wasUp = true, strafed = 0, swinging = false, behind: Way | null = null;
  walker.place(kept.x, kept.z, kept.yaw);
  const eye = () => ({ x: walker.x, y: walker.eyeY, z: walker.z }), gap = (p: Pt) => Math.hypot(p.x - walker.x, p.z - walker.z);
  /** Walk toward a spot this frame, or stand and turn to `face`. */
  const go = (dt: number, to: Pt | null, face: Pt | null, run: boolean, crouch: boolean) => {
    const at = to ?? face; let forward = 0;
    if (at) {
      const want = Math.atan2(walker.x - at.x, walker.z - at.z), off = Math.atan2(Math.sin(want - walker.yaw), Math.cos(want - walker.yaw));
      walker.yaw += Math.sign(off) * Math.min(Math.abs(off), dt * (to ? 9 : 5));
      if (to) forward = Math.max(0, Math.cos(off));
    }
    // against something: step round it
    stuck = forward > 0.3 && walker.speed < WALK * 0.2 ? stuck + dt : Math.max(0, stuck - dt * 2);
    if (stuck > 0.4 && strafed <= 0) strafed = 0.5;
    strafed -= dt;
    walker.update(dt, { forward, strafe: strafed > 0 ? (Math.floor(stuck / 1.5) % 2 ? -0.9 : 0.9) : 0, run, crouch, jump: false });
  };
  /** Somewhere near you with a way to you, that you cannot see. */
  const turnUp = (you: You) => {
    const a = Math.random() * Math.PI * 2, r = 12 + Math.random() * (TURNS_UP - 12), p = { x: you.x + Math.cos(a) * r, z: you.z + Math.sin(a) * r };
    if (!o.route.step(p) && !o.route.clear(p, you) && !o.doorTo(p, you)) return;
    const y = ground.heightAt(p.x, p.z), ahead = -(p.x - you.x) * Math.sin(you.yaw) - (p.z - you.z) * Math.cos(you.yaw) > 0.3 * r;
    if (ground.waterDepthAt(p.x, p.z) > 0.5 || (ahead && o.open(you.eye, { x: p.x, y: y + 1.5, z: p.z }))) return;
    trek = false; stuck = 0; walker.place(p.x, p.z, Math.atan2(p.x - you.x, p.z - you.z));
  };
  const state = (): PlayerState => ({
    x: walker.x, y: walker.y, z: walker.z, yaw: walker.yaw, pitch: 0, speed: walker.speed, grounded: walker.grounded, running: walker.running, crouched: walker.crouched, prone: walker.prone, lean: 0, climbing: null,
    gun: mind.weapon, ammo: 0, aiming: false, reload: null, bash: mind.swing, shots: 0, down: mind.down !== null, use: null,
  });
  const out = (at: Pt | null, yaw: number) => { aboard = false; const p = at ?? o.beside(); if (p) walker.place(p.x, p.z, yaw); };

  return {
    mind, walker, object,
    get aboard() { return aboard; }, get trek() { return trek; },
    /** Where their head is, for looking at them and for the dead. */
    eye,
    out(car: Pose) { if (!aboard) return; const p = onCar(car, DOOR.left, DOOR.ahead); out(ground.wallPush?.(p.x, p.z, 0.3, walker.y) || Math.abs(ground.heightAt(p.x, p.z, walker.y + 0.7) - walker.y) > 1.3 ? null : p, car.yaw + Math.PI / 2); o.door(); },
    /** How far off their steps are heard is up to who listens; this is how they move. */
    update(dt: number, you: You, foes: F[], truck: Truck | null) {
      if (aboard && truck) { // sitting there
        const p = onCar(truck.car, SEAT.x, SEAT.z); Object.assign(walker, { x: p.x, z: p.z, y: truck.object.position.y, yaw: truck.car.yaw + Math.PI, speed: 0 });
        object.visible = true; figure.sit(truck.object, SEAT, dt); return;
      }
      if (trek) {
        object.visible = false;
        if (mind.order === 'wait') { trek = false; return; }
        const d = gap(you) || 1;
        if (d > TURNS_UP) { const k = Math.min(d, TREK * dt) / d; walker.x += (you.x - walker.x) * k; walker.z += (you.z - walker.z) * k; } else if (!truck || truck.speed < 4) turnUp(you);
        return;
      }
      const d = gap(you), act = mind.think(dt, { me: walker, you: { x: you.x, z: you.z, yaw: you.yaw, speed: you.speed, running: you.running, crouched: you.crouched > 0.5, down: you.down }, foes, clear: (f) => o.route.clear(walker, f) });
      if (mind.down === null && !wasUp) o.up();
      wasUp = mind.down === null;
      if (wasUp) {
        let to = act.to, riding = false;
        if (truck && mind.order === 'follow' && !mind.after && mind.swing === null) { // you are at the wheel
          const door = onCar(truck.car, DOOR.left, DOOR.ahead); riding = true;
          if (truck.still && gap(door) < DOORWAY) { aboard = true; stuck = 0; o.door(); return; }
          to = d < 11 ? toDoor(truck.car, walker) : you;
        }
        if (to && !(riding && d < 11) && !o.route.clear(walker, to) && !mind.after) {
          const step = o.route.step(walker), way = step ? null : o.doorTo(walker, to);
          if (way && gap(way.at) < 0.45 && way.swing(true)) behind = way;
          to = step ?? way?.at ?? to;
        }
        // and they shut it again, once you are both through
        if (behind) { const through = behind.side(walker) < -0.5; if (through && behind.side(you) < -0.5 && behind.swing(false)) behind = null; else if (gap(behind.at) > 5) behind = null; }
        go(dt, to, act.face, act.run || (riding && d > 4), act.crouch && !riding);
        if (act.hit) o.hit(act.hit, walker);
        if (act.used) o.used(act.used);
        if (mind.swing !== null && !swinging) o.swing();
        swinging = mind.swing !== null;
        // too far behind, or no way through: they come round by a way you do not see
        if (mind.order === 'follow' && !you.down && (d > LOST || stuck > 5) && !(d < 60 && o.open(you.eye, eye()))) { trek = true; stuck = 0; object.visible = false; return; }
      } else walker.speed = 0;
      object.visible = d < DRAWN;
      if (object.visible) figure.update(state(), dt);
    },
    keep(): Kept { return { x: walker.x, z: walker.z, yaw: walker.yaw, health: Math.max(1, mind.health), order: mind.order, manner: mind.manner, met: mind.met, pack: mind.pack.stacks.map((s) => ({ ...s })), weapon: mind.weapon }; },
  };
}
export type Friend<F extends Foe> = ReturnType<typeof createFriend<F>>;
