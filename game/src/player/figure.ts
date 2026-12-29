/** The body of a player as others see it, worked out from their `PlayerState` alone: legs from the ground they cover, arms from the gun they hold. */
import * as THREE from 'three/webgpu';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { letGo } from '../body/fall';
import type { Ragdoll } from '../body/ragdoll';
import { Rig } from '../body/rig';
import { isGun, type HeldId } from '../gun/rules';
import { Swings, swingAt } from '../gun/swing';
import { MEALS, lightIn, motion } from './meal';
import type { PlayerState } from './state';
import type { ItemId } from '../loot/loot';
import type { Ground } from './walker';

const TALL = 1.8, UP = new THREE.Vector3(0, 1, 0);
type V3 = [number, number, number];
const BLADE: { right: [V3, V3]; left: [V3, V3] } = { right: [[0.02, 0.045, 0.075], [-0.05, -0.55, -0.85]], left: [[-0.4, 0, 0], [0, 0, -1]] };
/** In the gun's own frame (it points down -z): each wrist, and which way the hand lies from it. */
const HOLD: Record<HeldId, { right: [V3, V3]; left: [V3, V3] }> = {
  pistol: { right: [[0.012, -0.045, 0.14], [-0.05, 0.05, -1]], left: [[-0.05, -0.065, 0.115], [0.4, 0.05, -0.9]] },
  shotgun: { right: [[0.03, -0.05, 0.215], [-0.05, 0.3, -1]], left: [[-0.06, -0.085, -0.075], [0.55, 0.45, -0.7]] },
  hunting: BLADE, stone: BLADE, hatchet: BLADE,
};
/** From the bottom of the neck, along the way they look: ahead, right, up (m). */
const CUT: V3 = [0.36, 0.2, -0.16];
const AIMED: Record<HeldId, V3> = { pistol: [0.5, 0.02, 0.1], shotgun: [0.3, 0.09, 0.05], hunting: CUT, stone: CUT, hatchet: CUT }, READY: Record<HeldId, V3> = { pistol: [0.4, 0.07, -0.13], shotgun: [0.27, 0.12, -0.12], hunting: CUT, stone: CUT, hatchet: CUT }, RUNNING: V3 = [0.25, 0.04, -0.27];
const ease = (v: number) => { const k = Math.min(1, Math.max(0, v)); return k * k * (3 - 2 * k); };

export type Stride = { /** Ahead of the hips, the way they are going (m). */ ahead: number; up: number; down: boolean };
/** How far one round of both feet covers at this speed (m), and for how much of it each foot is down. */
export const roundOf = (speed: number, low = 0) => (0.75 + 0.37 * speed) * (1 - 0.3 * low), downFor = (speed: number) => Math.min(0.64, Math.max(0.26, 0.66 - 0.062 * speed));
export function stride(t: number, speed: number, low = 0): Stride {
  const down = downFor(speed), sweep = roundOf(speed, low) * down;
  t -= Math.floor(t);
  if (t < down) return { ahead: sweep * (0.5 - t / down), up: 0, down: true };
  const k = (t - down) / (1 - down);
  return { ahead: sweep * (ease(k) - 0.5), up: (0.05 + 0.055 * speed) * Math.sin(Math.PI * k ** 0.75), down: false }; // the heel kicks up behind, then swings through
}

/** Closes the hands of a body that has fingers, standing with its arms out and palms down: they always hold something. */
function grip(body: THREE.Object3D) {
  const at = new THREE.Vector3(), on = new THREE.Vector3(), axis = new THREE.Vector3(), whole = new THREE.Quaternion();
  for (const S of ['Left', 'Right']) for (const f of ['Index', 'Middle', 'Ring', 'Pinky', 'Thumb']) {
    const [a, b, c] = [1, 2, 3].map((n) => body.getObjectByName(`mixamorig${S}Hand${f}${n}`)); if (!a || !b || !c) continue;
    axis.subVectors(b.getWorldPosition(on), a.getWorldPosition(at)).normalize().cross(new THREE.Vector3(0, -1, 0)).normalize(); // the knuckles' own hinge
    for (const [o, bend] of (f === 'Thumb' ? [[a, 0.35], [b, 0.35], [c, 0.3]] : [[a, 0.95], [b, 1.15], [c, 0.7]]) as [THREE.Object3D, number][]) {
      o.parent!.getWorldQuaternion(whole); o.quaternion.premultiply(whole).premultiply(new THREE.Quaternion().setFromAxisAngle(axis, bend)).premultiply(whole.invert()); o.updateWorldMatrix(false, true);
    }
  }
}

/** `file`: any of Chris's people with the Meshy bones. `tall`: how tall they stand (m). */
export async function loadFigures(file = 'players/man', tall = TALL) {
  const { scene } = await new GLTFLoader().loadAsync(`${import.meta.env.BASE_URL}assets/${file}.glb`);
  scene.updateMatrixWorld(true);
  const high = new THREE.Box3().setFromObject(scene).max.y, head = scene.getObjectByName('mixamorigHead')!;
  // the bodies with fingers have no bone at the top of the head
  if (!scene.getObjectByName('mixamorigHeadTop_End')) { const top = new THREE.Object3D(), at = head.getWorldPosition(new THREE.Vector3()); top.name = 'mixamorigHeadTop_End'; top.position.copy(head.worldToLocal(at.setY(high))); head.add(top); }
  grip(scene);
  return (ground: Ground, guns: Record<HeldId, THREE.Object3D>) => new Figure(clone(scene), ground, guns, tall / high);
}

/** What a body can have in its left hand besides a gun: upright, true to size, its middle at the origin. The flashlight points down -z. */
export type Carried = { light: THREE.Object3D; food: Map<ItemId, THREE.Object3D> };
export class Figure {
  /** Given once, while loading. */ static carried: Carried | null = null;
  private light: THREE.Object3D | null = null; private meal: { id: ItemId; o: THREE.Object3D } | null = null;
  readonly object = new THREE.Group();
  doll: Ragdoll | null = null;
  private rig: Rig; private hold = new THREE.Group(); private guns: Record<HeldId, THREE.Object3D>; private swings = new Swings();
  private sole: { ankle: number; fall: number }; private hips: number;
  private was: { x: number; z: number } | null = null; private vx = 0; private vz = 0; private twist = 0; private round = 0; private going = 0; private air = 0; private aim = 0; private sprint = 0; private kneel = 0; private shots = -1; private recoil = 0; private time = Math.random() * 9;

  constructor(body: THREE.Object3D, private ground: Ground, guns: Record<HeldId, THREE.Object3D>, scale: number) {
    body.scale.setScalar(scale); body.rotation.y = Math.PI; // the model faces the other way from a walker
    body.traverse((o) => { if (o instanceof THREE.Mesh) { o.frustumCulled = false; o.castShadow = o.receiveShadow = true; } });
    this.object.add(body, this.hold); this.object.rotation.order = 'YXZ'; this.object.name = 'player body';
    this.guns = Object.fromEntries(Object.entries(guns).map(([id, g]) => [id, g.clone()])) as Record<HeldId, THREE.Object3D>;
    for (const g of Object.values(this.guns)) { g.position.set(0, 0, 0); g.rotation.set(0, 0, 0); g.traverse((o) => { o.frustumCulled = false; if (o instanceof THREE.Mesh) o.castShadow = true; }); this.hold.add(g); }
    this.rig = new Rig(body); body.updateMatrixWorld(true);
    const f = this.rig.at('LeftFoot', new THREE.Vector3()), t = this.rig.at('LeftToeBase', new THREE.Vector3());
    this.sole = { ankle: f.y, fall: (f.y - t.y) / Math.hypot(f.x - t.x, f.z - t.z) }; this.hips = this.rig.at('Hips', t).y;
    this.rig.keep();
  }

  update(s: PlayerState, dt: number) {
    const { rig, object } = this;
    if (s.down) {
      if (!this.doll) { object.updateMatrixWorld(true); this.doll = letGo(rig, s, { x: this.vx, y: 0, z: this.vz }, this.ground, 0.4); rig.limp(this.doll); this.hold.visible = false; }
      if (!this.doll.still) { this.doll.update(dt); object.updateMatrixWorld(true); rig.drape(); }
      return;
    }
    if (this.doll) { this.doll = null; this.was = null; }
    const near = (v: number, to: number, rate: number) => v + (to - v) * (1 - Math.exp(-dt * rate));
    // how they are moving, from where they have been
    if (this.was && dt > 0 && Math.hypot(s.x - this.was.x, s.z - this.was.z) < 3) { this.vx = near(this.vx, (s.x - this.was.x) / dt, 14); this.vz = near(this.vz, (s.z - this.was.z) / dt, 14); } else if (!this.was) this.vx = this.vz = 0;
    this.was = { x: s.x, z: s.z }; this.time += dt;
    const sin = Math.sin(s.yaw), cos = Math.cos(s.yaw), speed = Math.hypot(this.vx, this.vz), on = -this.vx * sin - this.vz * cos, aside = -this.vx * cos + this.vz * sin; // forward, and to their left
    const way = speed > 0.15 ? Math.atan2(aside, on) : 0, back = Math.abs(way) > 1.75, p = s.prone, c = Math.max(s.crouched, (this.kneel = near(this.kneel, s.use?.what === 'search' ? 1 : 0, 10))) * (1 - p), climb = s.climbing === null ? 0 : Math.sin(Math.PI * s.climbing);
    // the hips turn towards where they are going; the shoulders stay with the gun
    this.twist = near(this.twist, (1 - p) * Math.max(-0.85, Math.min(0.85, back ? way - Math.sign(way) * Math.PI : way)) * Math.min(1, speed), 9);
    this.going = near(this.going, s.climbing === null ? Math.min(1, speed / 0.8) : 0, 12); this.air = near(this.air, s.grounded || s.climbing !== null ? 0 : 1, 12);
    this.aim = near(this.aim, s.aiming ? 1 : 0, 14); this.sprint = near(this.sprint, s.running && s.reload === null && s.bash === null ? 1 : 0, 10);
    if (this.shots >= 0 && s.shots > this.shots) this.recoil = 1;
    this.shots = s.shots; this.recoil *= Math.exp(-dt * 13);
    const round = p > 0.5 ? 0.9 : roundOf(speed, c);
    this.round += (speed * dt) / round;
    rig.back();
    object.position.set(s.x, s.y, s.z); object.rotation.set(0, s.yaw + this.twist, 0); object.updateMatrixWorld(true);
    const fore = new THREE.Vector3(-Math.sin(s.yaw + this.twist), 0, -Math.cos(s.yaw + this.twist)), left = new THREE.Vector3(fore.z, 0, -fore.x), look0 = new THREE.Vector3(-sin, 0, -cos), side0 = new THREE.Vector3(look0.z, 0, -look0.x), v = new THREE.Vector3(), q = new THREE.Quaternion();
    const tip = (k: Parameters<Rig['turn']>[0], axis: THREE.Vector3, angle: number) => { rig.fresh(k); rig.turn(k, q.setFromAxisAngle(axis, angle)); rig.fresh(k); };

    // hips
    const quick = Math.min(1, speed / 6), bounce = this.going * (1 - p) * (0.012 + 0.03 * quick) * Math.cos(this.round * Math.PI * 4 - downFor(speed) * Math.PI * 2);
    const high = (this.hips - 0.035 - 0.03 * this.going - 0.42 * c - bounce) * (1 - p) + 0.17 * p;
    const lean = s.lean * (1 - p);
    v.set(s.x, s.y + high, s.z).addScaledVector(look0, -0.55 * p - 0.1 * c).addScaledVector(side0, -0.1 * lean);
    rig.bones.Hips.position.copy(rig.bones.Hips.parent!.worldToLocal(v));
    const pitched = 1.42 * p + 0.3 * c + 0.16 * quick * (back ? -0.3 : 1) + 0.25 * climb, bent = (0.3 * c + 0.05 - s.pitch * 0.5) * (1 - p) - p * (0.42 + s.pitch * 0.3) + 0.02 * Math.sin(this.time * 1.7);
    tip('Hips', left, pitched);
    for (const k of ['Spine', 'Spine1', 'Spine2'] as const) { tip(k, UP, (-this.twist * (1 - p)) / 3); tip(k, side0, bent / 3); tip(k, look0, (0.42 * lean) / 3); }
    const face = Math.max(-1.15, Math.min(1.15, -(pitched + bent) - s.pitch * 0.9 + 0.12 * this.aim));
    tip('Neck', side0, face * 0.5); tip('Head', side0, face * 0.5); tip('Head', look0, -0.25 * lean + 0.1 * this.aim);
    object.updateMatrixWorld(true);

    // legs
    const move = speed > 0.15 ? new THREE.Vector3(this.vx / speed, 0, this.vz / speed) : look0;
    for (const [S, k] of [['Left', 1], ['Right', -1]] as const) {
      const st = stride(this.round + (k > 0 ? 0 : 0.5), speed, c), rest = k * (0.07 + 0.16 * c) * (1 - this.going), t = new THREE.Vector3(s.x, 0, s.z);
      t.addScaledVector(left, k * (0.1 + 0.04 * c)).addScaledVector(look0, rest - 0.05 * c).addScaledVector(move, st.ahead * this.going);
      const floor = Math.max(s.y - 0.35, Math.min(s.y + 0.35, this.ground.heightAt(t.x, t.z, s.y + 0.3))), planted = floor + this.sole.ankle + st.up * this.going * (1 - 0.4 * c);
      t.y = planted + ((s.y + this.sole.ankle + 0.12 + 0.12 * (k + 1)) - planted) * this.air + climb * (0.35 + 0.15 * k);
      t.addScaledVector(look0, climb * 0.22 + this.air * 0.12 * k);
      if (p > 0) { const crawl = Math.max(0, Math.sin((this.round + (k > 0 ? 0 : 0.5)) * Math.PI * 2)) * this.going; v.copy(rig.at('Hips', new THREE.Vector3())).addScaledVector(look0, -0.8 + 0.34 * crawl).addScaledVector(side0, k * (0.17 + 0.16 * crawl)); v.y = this.ground.heightAt(v.x, v.z, s.y + 0.4) + 0.1; t.lerp(v, p); }
      rig.reach(`${S}UpLeg`, `${S}Leg`, `${S}Foot`, t, v.copy(fore).addScaledVector(left, k * (0.12 + 0.35 * c)).multiplyScalar(1 - p).addScaledVector(side0, k * p).addScaledVector(UP, -0.3 * p));
      const heel = st.down ? 0 : Math.min(0.9, st.up * 3) * this.going; // toes trail as the foot comes up
      v.copy(fore).addScaledVector(left, k * 0.12).multiplyScalar(Math.cos(heel)).addScaledVector(UP, -this.sole.fall - Math.sin(heel)).normalize();
      if (p > 0) v.lerp(new THREE.Vector3(-look0.x, -0.35, -look0.z).normalize(), p).normalize();
      rig.point(`${S}Foot`, `${S}ToeBase`, v);
    }

    // the gun, and the arms to it
    const where = lightIn(s), hold = this.hold, g = s.gun, gunned = isGun(g), [hx, hy, hz, hPitch, hYaw, hRoll] = swingAt(g, s.bash, this.swings.see(s.bash)), load = s.reload === null ? 0 : Math.sin(Math.PI * Math.min(1, s.reload)), run = this.sprint * (1 - p);
    const at = [0, 1, 2].map((i) => READY[g][i] + (AIMED[g][i] - READY[g][i]) * Math.max(this.aim, p * 0.6)).map((a, i) => a + (RUNNING[i] - a) * run);
    hold.visible = s.climbing === null;
    for (const id in this.guns) this.guns[id as HeldId].visible = id === g;
    object.updateMatrixWorld(true);
    const facing = new THREE.Quaternion().setFromEuler(new THREE.Euler(s.pitch, s.yaw, -0.15 * lean, 'YXZ')), aimed = facing.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.55 * run + 0.35 * load + 0.16 * this.recoil + hPitch, 0.75 * run + 0.2 * load + hYaw, 0.3 * run - 0.4 * load + hRoll, 'YXZ')));
    const bob = run * 0.035 * Math.sin(this.round * Math.PI * 2), neck = rig.at('Neck', new THREE.Vector3());
    const spot = new THREE.Vector3(at[1] + bob + hx, at[2] - 0.04 * load + Math.abs(bob) + hy, hz - at[0] + 0.05 * this.recoil).applyQuaternion(facing).add(neck);
    spot.y = Math.max(spot.y, this.ground.heightAt(spot.x, spot.z, s.y + 0.4) + 0.12);
    // `hold` hangs off the body's holder: put it there in the world's terms
    hold.quaternion.copy(object.quaternion).invert().multiply(aimed); hold.position.copy(object.worldToLocal(spot.clone())); hold.updateMatrixWorld(true);
    for (const [S, k] of [['Right', -1], ['Left', 1]] as const) {
      const [wrist, lies] = HOLD[g][S === 'Right' ? 'right' : 'left'], t = new THREE.Vector3(...wrist).applyQuaternion(aimed).add(spot), d = new THREE.Vector3(...lies).applyQuaternion(aimed).normalize();
      if (k > 0 && !gunned) { // a free hand hangs at the side and swings as they walk
        rig.at('Hips', v).addScaledVector(side0, 0.3).addScaledVector(UP, 0.02 + 0.12 * c).addScaledVector(look0, 0.1 + 0.2 * c - 0.17 * Math.sin(this.round * Math.PI * 2) * this.going);
        t.lerp(v, 1 - p); d.lerp(new THREE.Vector3(look0.x * 0.5, -1, look0.z * 0.5), 1 - p).normalize();
      }
      if (k > 0 && load) { const belt = rig.at('Hips', new THREE.Vector3()).addScaledVector(side0, 0.2).addScaledVector(look0, 0.12).addScaledVector(UP, 0.08), away = ease(load * 1.4) * (s.reload! < 0.5 ? 1 : 0.9); t.lerp(belt, away * 0.85); d.lerp(new THREE.Vector3(0, -1, 0), away * 0.6).normalize(); }
      if (k > 0 && where === 'hand') { t.set(-0.21, -0.02, -0.3).applyQuaternion(facing).add(neck); d.copy(UP).addScaledVector(look0, 0.15).normalize(); } // up beside the cheek
      if (k > 0 && s.use) { // the left hand is busy: in a pocket, round the other arm, or at the mouth
        const { what, k: on } = s.use, much = ease(on * 6) * ease((1 - on) * 6), to = new THREE.Vector3();
        if (what === 'search') to.set(s.x, s.y + 0.18 + 0.05 * Math.sin(on * 21), s.z).addScaledVector(look0, 0.55 + 0.06 * Math.sin(on * 13)).addScaledVector(side0, 0.1 * Math.sin(on * 17));
        else if (what === 'bandage') to.copy(rig.at('RightForeArm', to)).lerp(rig.at('RightHand', new THREE.Vector3()), 0.6).addScaledVector(UP, 0.07 * Math.sin(on * 22)).addScaledVector(look0, 0.07 * Math.cos(on * 22)).addScaledVector(side0, 0.08);
        else rig.at('Head', to).addScaledVector(look0, 0.17).addScaledVector(UP, -0.06);
        t.lerp(to, much); d.lerp(what === 'search' ? new THREE.Vector3(look0.x, -1, look0.z) : side0.clone().multiplyScalar(-1).addScaledVector(UP, 0.3), much).normalize();
      }
      if (s.climbing !== null) { t.set(s.x, s.y + 1.75 - 0.95 * s.climbing, s.z).addScaledVector(look0, 0.42).addScaledVector(side0, k * 0.22); d.copy(look0).addScaledVector(UP, 0.25).normalize(); }
      rig.reach(`${S}Arm`, `${S}ForeArm`, `${S}Hand`, t, v.copy(side0).multiplyScalar(k * (0.55 + 0.6 * p)).addScaledVector(UP, -1 + 0.5 * p).addScaledVector(look0, -0.2));
      rig.point(`${S}Hand`, `${S}HandMiddle4`, d);
    }
    object.updateMatrixWorld(true);
    this.leftHand(s, where, facing, aimed, spot);
  }
  /** The flashlight, and what they eat. */
  private leftHand(s: PlayerState, where: 'hand' | 'gun' | null, facing: THREE.Quaternion, aimed: THREE.Quaternion, spot: THREE.Vector3) {
    const { object, rig } = this, all = Figure.carried; if (!all) return;
    const lay = (o: THREE.Object3D, at: THREE.Vector3, turn: THREE.Quaternion) => { o.position.copy(object.worldToLocal(at)); o.quaternion.copy(object.quaternion).invert().multiply(turn); o.updateMatrixWorld(true); }, palm = () => { const a = rig.at('LeftHand', new THREE.Vector3()); return rig.at('LeftHandMiddle4', new THREE.Vector3()).lerp(a, 0.45); };
    if (where && !this.light) { this.light = all.light.clone(); object.add(this.light); }
    if (this.light) { this.light.visible = where !== null; if (where) lay(this.light, where === 'gun' ? new THREE.Vector3(-0.045, 0, -0.3).applyQuaternion(aimed).add(spot) : palm(), where === 'gun' ? aimed : facing); }
    const id = s.use?.item, m = id && MEALS[id];
    if (this.meal && this.meal.id !== id) { object.remove(this.meal.o); this.meal = null; }
    if (id && m && !this.meal) { const o = all.food.get(id)?.clone(); if (o) { this.meal = { id, o }; object.add(o); } }
    if (this.meal && m) { const { over, left } = motion(m.way, s.use!.k); this.meal.o.visible = left > 0; this.meal.o.scale.setScalar(Math.max(0.4, left)); lay(this.meal.o, palm(), new THREE.Quaternion().setFromEuler(new THREE.Euler(over * 1.4, s.yaw, 0, 'YXZ'))); }
  }

  /** Sitting in a truck, where it is drawn: the hips at `seat` in its own metres, hands on the knees, looking about a little. `wheel`: driving, with both hands on it, turned this far. */
  sit(truck: THREE.Object3D, seat: THREE.Vector3, dt: number, wheel: { at: THREE.Object3D; turned: number } | null = null) {
    const { rig, object } = this, out = new THREE.Vector3(), q = new THREE.Quaternion(), dir = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z).normalize().applyQuaternion(truck.quaternion), at = (x: number, y: number, z: number) => truck.localToWorld(new THREE.Vector3(seat.x + x, seat.y + y, seat.z + z));
    this.doll = null; this.was = null; this.vx = this.vz = this.going = this.sprint = 0; this.time += dt; this.hold.visible = false;
    truck.updateMatrixWorld(true); rig.back();
    object.position.copy(at(0, -seat.y, 0)); object.quaternion.copy(truck.quaternion).multiply(q.setFromAxisAngle(UP, Math.PI)); object.updateMatrixWorld(true);
    rig.bones.Hips.position.copy(rig.bones.Hips.parent!.worldToLocal(at(0, 0, 0)));
    const left = dir(1, 0, 0), up = dir(0, 1, 0), tip = (k: Parameters<Rig['turn']>[0], axis: THREE.Vector3, angle: number) => { rig.fresh(k); rig.turn(k, q.setFromAxisAngle(axis, angle)); rig.fresh(k); };
    tip('Hips', left, -0.22); tip('Spine1', left, 0.1 + 0.015 * Math.sin(this.time * 1.6)); tip('Neck', left, 0.08);
    tip('Head', up, wheel ? 0.5 * wheel.turned : 0.5 * Math.sin(this.time * 0.31) * Math.sin(this.time * 0.13)); object.updateMatrixWorld(true);
    for (const [S, k] of [['Left', 1], ['Right', -1]] as const) {
      rig.reach(`${S}UpLeg`, `${S}Leg`, `${S}Foot`, at(k * 0.13, -0.33, 0.68), dir(k * 0.12, 1, 0.5)); rig.point(`${S}Foot`, `${S}ToeBase`, dir(k * 0.15, -0.1, 1));
      const a = wheel ? Math.max(-0.7, Math.min(0.7, wheel.turned * 2)) : 0, hand = wheel ? wheel.at.getWorldPosition(new THREE.Vector3()).add(dir(k * Math.cos(a), k * -Math.sin(a) + 0.15, -0.12).multiplyScalar(0.165)).addScaledVector(dir(0, -0.2, -1), 0.07) : at(k * 0.13, 0.1, 0.3);
      rig.reach(`${S}Arm`, `${S}ForeArm`, `${S}Hand`, hand, out.copy(dir(k * 0.8, -0.6, -0.5))); rig.point(`${S}Hand`, `${S}HandMiddle4`, wheel ? dir(-k * 0.35, 0.25, 1) : dir(-k * 0.1, -0.5, 1));
    }
    object.updateMatrixWorld(true);
  }

  /** Where the eyes are, and which way they face, for someone lying there. */
  eyes(at: THREE.Vector3, facing: THREE.Quaternion) {
    const d = this.doll;
    if (!d) return;
    const h = d.at('head'), n = d.at('neck'), { fore } = d.facing(true), up = new THREE.Vector3(h.x - n.x, h.y - n.y, h.z - n.z).normalize(), z = new THREE.Vector3(-fore.x, -fore.y, -fore.z);
    const x = up.clone().cross(z).normalize(); z.copy(x).cross(up);
    at.set(h.x, h.y, h.z).addScaledVector(up, 0.08).addScaledVector(z, -0.08); at.y = Math.max(at.y, this.ground.heightAt(at.x, at.z, h.y + 0.4) + 0.14);
    facing.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, up, z));
  }
}
