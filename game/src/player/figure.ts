/** The body of a player as others see it, worked out from their `PlayerState` alone: legs from the ground they cover, arms from the gun they hold, and recorded moves (`moves.ts`) laid over that where one fits. */
import * as THREE from 'three/webgpu';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { letGo } from '../body/fall';
import type { Bone, Clip } from '../body/clips';
import { Mover, loadMoves, type Moves } from '../body/mover';
import type { Ragdoll } from '../body/ragdoll';
import { Rig } from '../body/rig';
import { isGun, isHafted, pumped, twoHands, type HeldId } from '../gun/rules';
import { Swings, swingAt, timesOf, wayOf, type Way } from '../gun/swing';
import type { Prop } from '../gun/props';
import { PHONE } from './anchors';
import { Eyes, HEAD, toward } from './eyes';
import { doing, kneels, muchAt, reachAt } from './deeds';
import { MEALS, lightIn, motion } from './meal';
import { BLOWS, GLANCE, VAULTS, blowAt, moveFor, type Move, type Shown } from './moves';
import type { PlayerState } from './state';
import type { ItemId } from '../loot/loot';
import { Walker, type Ground } from './walker';

const TALL = 1.8, UP = new THREE.Vector3(0, 1, 0), /** How far a lid turns to shut the eye (rad). */ LID = 0.6;
type V3 = [number, number, number];
const BLADE: { right: [V3, V3]; left: [V3, V3] } = { right: [[0.02, 0.045, 0.075], [-0.05, -0.35, -0.94]], left: [[-0.4, 0, 0], [0, 0, -1]] };
/** In the gun's own frame (it points down -z): each wrist, and which way the hand lies from it. */
/** How far forward a knife leans in the fist (radians). */
const LEANS = 0.6;
const HOLD: Record<HeldId, { right: [V3, V3]; left: [V3, V3] }> = {
  pistol: { right: [[0.012, -0.045, 0.14], [-0.05, 0.05, -1]], left: [[-0.05, -0.065, 0.115], [0.4, 0.05, -0.9]] },
  shotgun: { right: [[0.02, -0.045, 0.19], [-0.05, 0.2, -0.97]], left: [[-0.05, -0.035, -0.07], [0.5, 0.42, -0.76]] },
  pump: { right: [[0.02, -0.02, 0.21], [-0.05, 0.12, -0.98]], left: [[-0.046, -0.03, -0.214], [0.5, 0.42, -0.76]] },
  rifle: { right: [[0.02, -0.02, 0.21], [-0.05, 0.12, -0.98]], left: [[-0.046, -0.03, -0.214], [0.5, 0.42, -0.76]] },
  hunting: BLADE, stone: BLADE, hatchet: BLADE, fireaxe: BLADE, stoneaxe: BLADE, pickaxe: BLADE,
};
/** From the bottom of the neck, along the way they look: ahead, right, up (m). */
const CUT: V3 = [0.36, 0.2, -0.16], LOW: V3 = [0.24, 0.27, -0.44], /** While the other hand is at work, whatever it holds is down at the hip. */ DOWN: V3 = [0.2, 0.25, -0.4];
const AIMED: Record<HeldId, V3> = { pistol: [0.5, 0.02, 0.1], shotgun: [0.5, 0.06, 0.07], pump: [0.42, 0.105, 0.065], rifle: [0.42, 0.105, 0.065], hunting: CUT, stone: CUT, hatchet: CUT, fireaxe: CUT, stoneaxe: CUT, pickaxe: CUT }, READY: Record<HeldId, V3> = { pistol: [0.4, 0.07, -0.13], shotgun: [0.37, 0.11, -0.2], pump: [0.33, 0.13, -0.17], rifle: [0.33, 0.13, -0.17], hunting: CUT, stone: CUT, hatchet: CUT, fireaxe: CUT, stoneaxe: CUT, pickaxe: CUT }, RUNNING: V3 = [0.25, 0.04, -0.27];
const ease = (v: number) => { const k = Math.min(1, Math.max(0, v)); return k * k * (3 - 2 * k); };

/** These play through and stop. */
/** In a car: how far they lean back (rad), how far apart their feet are, how far under their hips the floor is, and how far ahead their feet are (m). */
const SEATED = { back: -0.5, /** Hips to shoulders (m). */ spine: 0.45, feet: 0.13, floor: -0.175, reach: 0.74 };
const ONCE = new Set<Clip>(['point', 'block', 'hit', 'pick', 'vault', 'look']);
const BACK: Bone[] = ['Spine', 'Spine1', 'Spine2', 'Neck', 'Head'], ARM = { left: ['LeftArm', 'LeftForeArm', 'LeftHand'], right: ['RightArm', 'RightForeArm', 'RightHand'] } as Record<'left' | 'right', Bone[]>;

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
    for (const o of [a, b, c]) o.userData.open = o.quaternion.toArray(); // for when it holds nothing
    axis.subVectors(b.getWorldPosition(on), a.getWorldPosition(at)).normalize().cross(new THREE.Vector3(0, -1, 0)).normalize(); // the knuckles' own hinge
    for (const [o, bend] of (f === 'Thumb' ? [[a, 0.35], [b, 0.35], [c, 0.3]] : [[a, 0.95], [b, 1.15], [c, 0.7]]) as [THREE.Object3D, number][]) {
      o.parent!.getWorldQuaternion(whole); o.quaternion.premultiply(whole).premultiply(new THREE.Quaternion().setFromAxisAngle(axis, bend)).premultiply(whole.invert()); o.updateWorldMatrix(false, true);
    }
  }
}

/** How a hand holds the steering wheel: its palm on the outside of the rim, the fingers round the far side of it, the thumb up along it. `side`: 1 left, -1 right. `turned`: how far round the hands went with it (radians, the way the rim turns). */
const RIM = { round: 0.153, /** This far below the middle, and as far round as they go with it before they let it slide (radians). */ down: 0.2, most: 0.4, /** From the rim to the middle of the palm, and from there to the wrist (m). */ palm: 0.026, wrist: 0.085 };
function holds(wheel: THREE.Object3D, side: 1 | -1, turned: number) {
  const column = wheel.parent!, q = column.getWorldQuaternion(new THREE.Quaternion()), a = (side > 0 ? -RIM.down : Math.PI + RIM.down) + Math.max(-RIM.most, Math.min(RIM.most, turned)), way = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z).applyQuaternion(q), out = way(Math.cos(a), Math.sin(a), 0), thumb = way(-Math.sin(a) * side, Math.cos(a) * side, 0);
  const fingers = way(0, 0, 1).addScaledVector(out, -0.35).normalize(); return { fingers, thumb, wrist: wheel.getWorldPosition(new THREE.Vector3()).addScaledVector(out, RIM.round + RIM.palm).addScaledVector(fingers, -RIM.wrist) };
}

/** `file`: any of Chris's people with the Meshy bones. `tall`: how tall they stand (m). */
export async function loadFigures(file = 'players/man', tall = TALL) {
  const { scene } = await new GLTFLoader().loadAsync(`${import.meta.env.BASE_URL}assets/${file}.glb`);
  scene.updateMatrixWorld(true);
  const high = new THREE.Box3().setFromObject(scene).max.y, head = scene.getObjectByName('mixamorigHead')!;
  // the bodies with fingers have no bone at the top of the head
  if (!scene.getObjectByName('mixamorigHeadTop_End')) { const top = new THREE.Object3D(), at = head.getWorldPosition(new THREE.Vector3()); top.name = 'mixamorigHeadTop_End'; top.position.copy(head.worldToLocal(at.setY(high))); head.add(top); }
  grip(scene); const known = await loadMoves();
  return (ground: Ground, guns: Record<HeldId, THREE.Object3D>) => new Figure(clone(scene), ground, guns, tall / high, known);
}

/** What a body can have in its left hand besides a gun: upright, true to size, its middle at the origin. The flashlight points down -z. */
export type Carried = { light: THREE.Object3D; food: Map<ItemId | 'phone', Prop> };
export class Figure {
  /** Given once, while loading. */ static carried: Carried | null = null;
  private light: THREE.Object3D | null = null; private meal: { id: ItemId | 'phone'; o: THREE.Object3D } | null = null;
  private knuckles: [THREE.Object3D, THREE.Object3D] | null = null; // the first and last finger of the left hand, where they start
  readonly object = new THREE.Group();
  /** Somewhere in the world they look at while nothing else has their eyes. */ regard: { x: number; y: number; z: number } | null = null;
  private eyes_: { eyes: Eyes; balls: { o: THREE.Object3D; rest: THREE.Quaternion }[]; lids: { o: THREE.Object3D; rest: THREE.Quaternion }[] } | null = null; private turned = { yaw: 0, pitch: 0 };
  doll: Ragdoll | null = null;
  private rig: Rig; private hold = new THREE.Group(); private guns: Record<HeldId, THREE.Object3D>; private swings = new Swings();
  private sole: { ankle: number; fall: number }; private hips: number; /** Undoes how the chest bone lies when they stand straight. */ private chest: THREE.Quaternion;
  private was: { x: number; z: number } | null = null; private vx = 0; private vz = 0; private twist = 0; private round = 0; private going = 0; private air = 0; private aim = 0; private sprint = 0; private kneel = 0; private shots = -1; private recoil = 0; private time = Math.random() * 9;

  private nth = 0; private began = false; private tip = 0;
  private mover: Mover; private shown: Shown | null = null; private share = { back: 0, legs: 0, left: 0, right: 0, fist: 0 }; private way: Way | null = null; /** Which way the thumb of the right hand lies, in the hand's own terms: whatever it holds stands up along it. */ private thumb = new THREE.Vector3(); private still = 0; /** A knife is held low and ready at the hip while they stand about. */ private low = 0; /** How far the gun is down while the left hand does something. */ private set = 0; /** A long gun turns the shoulders: the left one ahead. */ private side = 0; private loading = 0; private flinch = 0; private wasHurt = false; private fingers: Record<'left' | 'right', { o: THREE.Object3D; shut: THREE.Quaternion; loose: THREE.Quaternion }[]> = { left: [], right: [] };
  /** Over something, and how far up its height the feet are, 0 to 1. */ private over: { t: number; up: number; from: number; peak: number; landed: boolean } | null = null; private wasClimbing = false; private toe: number;

  constructor(body: THREE.Object3D, private ground: Ground, guns: Record<HeldId, THREE.Object3D>, scale: number, known: Moves) {
    body.scale.setScalar(scale); body.rotation.y = Math.PI; // the model faces the other way from a walker
    let bones: THREE.Skeleton | null = null; // a body in two parts has one set of bones, sent once
    body.traverse((o) => { if (o instanceof THREE.Mesh) { o.frustumCulled = false; o.castShadow = o.receiveShadow = true; } if (o instanceof THREE.SkinnedMesh) { if (bones && bones.bones.length === o.skeleton.bones.length && bones.bones.every((b, i) => b === o.skeleton.bones[i])) o.skeleton = bones; else bones ??= o.skeleton; } });
    this.object.add(body, this.hold); this.object.rotation.order = 'YXZ'; this.object.name = 'player body';
    this.guns = Object.fromEntries(Object.entries(guns).map(([id, g]) => [id, g.clone()])) as Record<HeldId, THREE.Object3D>;
    for (const g of Object.values(this.guns)) { g.position.set(0, 0, 0); g.rotation.set(0, 0, 0); g.traverse((o) => { o.frustumCulled = false; if (o instanceof THREE.Mesh) o.castShadow = true; }); this.hold.add(g); }
    this.rig = new Rig(body); body.updateMatrixWorld(true); this.chest = this.rig.bones.Spine2.getWorldQuaternion(new THREE.Quaternion()).invert();
    { const of = (k: string) => ['Left', 'Right'].flatMap((S) => { const o = body.getObjectByName(`mixamorig${S}${k}`); return o ? [{ o, rest: o.quaternion.clone() }] : []; }), balls = of('Eye'); if (balls.length) this.eyes_ = { eyes: new Eyes(), balls, lids: of('Lid') }; }
    const f = this.rig.at('LeftFoot', new THREE.Vector3()), t = this.rig.at('LeftToeBase', new THREE.Vector3());
    this.sole = { ankle: f.y, fall: (f.y - t.y) / Math.hypot(f.x - t.x, f.z - t.z) }; this.toe = t.y; this.hips = this.rig.at('Hips', t).y;
    this.thumb.set(0, 0, 1).applyQuaternion(body.getWorldQuaternion(new THREE.Quaternion())).applyQuaternion(this.rig.bones.RightHand.getWorldQuaternion(new THREE.Quaternion()).invert());
    this.rig.keep(); this.mover = new Mover(body, known);
    { const first = body.getObjectByName('mixamorigLeftHandIndex1'), last = body.getObjectByName('mixamorigLeftHandPinky1'); if (first && last) this.knuckles = [first, last]; }
    body.traverse((o) => { if (o.userData.open) { const shut = o.quaternion.clone(); this.fingers[o.name.includes('Left') ? 'left' : 'right'].push({ o, shut, loose: new THREE.Quaternion().fromArray(o.userData.open).slerp(shut, 0.3) }); } });
  }

  /** What the recorded moves have to say to this moment: plays them on, and how much of each limb is theirs. */
  private choose(s: PlayerState, speed: number, dt: number) {
    const { mover, share } = this, near = (v: number, to: number, rate: number) => { const n = v + (to - v) * (1 - Math.exp(-dt * rate)); return Math.abs(n - to) < 0.003 ? to : n; };
    this.still = speed < 0.35 ? this.still + dt : 0;
    if (s.hurt && !this.wasHurt) { this.flinch = 0.8; if (mover.now === 'hit') mover.start('hit', 0.1); }
    this.wasHurt = !!s.hurt; this.flinch = Math.max(0, this.flinch - dt);
    // the start of a climb: over it, or up on it?
    if (s.climbing !== null && !this.wasClimbing) {
      const w = new Walker(this.ground); w.x = s.x; w.y = s.y; w.z = s.z; w.yaw = s.yaw; const l = w.ledge();
      this.over = l?.over && l.top - s.y < VAULTS ? { t: 0.24, up: 0, from: s.y, peak: l.top, landed: false } : null;
    }
    this.wasClimbing = s.climbing !== null;
    const o = this.over;
    if (o) { // the climb takes them from the last step before it to the top; then they come down with it
      if (s.climbing !== null) { o.t = 0.24 + 0.4 * s.climbing; o.up = ease(s.climbing / 0.65); } else { o.t += dt; o.landed ||= s.grounded; const y = this.ground.heightAt(s.x, s.z, s.y); o.up = Math.min(o.up, s.grounded ? 0 : Math.max(0, (s.y - y) / Math.max(0.2, o.peak - y))); }
      if (o.t > 0.98 || s.down || (o.landed && speed > 2 && o.t > 0.85)) this.over = null;
    }
    const had = this.shown?.move, want = (this.shown = moveFor(s, { speed, still: this.still, vault: !!this.over, hurt: this.flinch > 0, ...(this.way ? { way: this.way } : {}) })), move: Move | null = want?.move ?? null, blow = want?.blow && this.way ? BLOWS[this.way] : null;
    if (blow && this.began) mover.start(blow.move, 0.07);
    else if (blow) { /* on it already */ }
    else if (move && (move !== mover.now || (ONCE.has(move) && had !== move))) mover.start(move, move === 'block' ? 0.1 : move === 'vault' || move === 'hit' ? 0.12 : 0.4);
    else if (move && share.back === 0) mover.start(move); // it had faded away: from the beginning
    mover.play(dt, mover.now === 'look' ? GLANCE.rate : mover.now === 'carry' ? Math.min(1.4, speed) : mover.now === 'pick' ? 1.4 : 1, mover.now === 'vault' && this.over ? this.over.t : blow ? blowAt(s.bash!, timesOf(s.gun, s.off, this.nth), blow.lands, mover.long(blow.move), blow.from) : null, !!mover.now && ONCE.has(mover.now), want?.quiet && !isGun(s.gun) ? want.quiet : null);
    const low = (s.gun === 'hunting' || s.gun === 'stone') && !!want?.right && !want.away && !want.blow && move !== 'vault' && move !== 'hit';
    const fast = blow || move === 'block' ? 30 : move === 'vault' || move === 'hit' ? 22 : 8, hands = s.bash !== null || s.aiming || s.reload !== null ? 26 : fast;
    share.back = near(share.back, want ? 1 : 0, want ? fast : 9); share.legs = near(share.legs, Number(want?.legs ?? 0), speed > 1 ? Math.max(12, fast) : fast); share.left = near(share.left, want?.left ? 1 : 0, hands); share.right = near(share.right, want?.right && !low ? 1 : 0, hands); this.low = near(this.low, low ? 1 : 0, 8); share.fist = near(share.fist, want?.blow && want.right ? 1 : 0, want?.blow ? 30 : 12);
  }

  /** Which way they would look if they got up from where they lie, feet first. */
  get lies(): number { const h = this.rig.at('Head', new THREE.Vector3()).sub(this.rig.at('Hips', new THREE.Vector3())); return Math.atan2(h.x, h.z); }
  /** Nothing but a recorded move, hips and all: getting up, sitting on the ground. */
  private wholly(s: PlayerState, { move, at }: NonNullable<PlayerState['whole']>, dt: number) {
    const { object, mover, rig } = this, { Hips } = rig.bones, tall = this.hips, was = this.doll && { at: rig.at('Hips', new THREE.Vector3()), turn: Hips.getWorldQuaternion(new THREE.Quaternion()) };
    object.position.set(s.x, s.y, s.z); object.rotation.set(0, s.yaw, 0); object.updateMatrixWorld(true); this.hold.visible = false;
    if (was) { // out of the heap they lay in
      this.doll = null; Hips.quaternion.copy(Hips.parent!.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(was.turn)); const h = object.worldToLocal(was.at).divideScalar(tall); mover.adopt(h.set(-h.x, h.y, -h.z)); mover.start(move, 0.9);
    } else if (mover.now !== move) mover.start(move, 0.6);
    mover.play(dt, 1, move === 'warm' ? at % mover.long(move) : at, true); mover.wear(); const h = mover.hips;
    Hips.position.copy(Hips.parent!.worldToLocal(object.localToWorld(new THREE.Vector3(-h.x * tall, h.y * tall, -h.z * tall)))); object.updateMatrixWorld(true);
    for (const side of ['left', 'right'] as const) for (const { o, loose } of this.fingers[side]) o.quaternion.copy(loose);
    this.was = null; this.still = 0; this.shown = null; this.share.back = this.share.legs = this.share.left = this.share.right = 1; this.look(dt, null);
  }

  /** The eyes, and the lids that follow them. `at`: out from the face (rad). */
  private look(dt: number, at: { yaw: number; pitch: number } | null, asleep = false) {
    const e = this.eyes_; if (!e) return;
    const { yaw, pitch, shut } = e.eyes.update(dt, at, asleep), q = new THREE.Quaternion(), turn = new THREE.Euler();
    for (const { o, rest } of e.balls) o.quaternion.copy(rest).multiply(q.setFromEuler(turn.set(-pitch, yaw, 0, 'YXZ')));
    const lid = 0.05 - pitch * 0.75; for (const { o, rest } of e.lids) o.quaternion.copy(rest).multiply(q.setFromEuler(turn.set(lid + (LID - lid) * shut, 0, 0)));
  }

  /** The head goes some of the way to what they look at, the eyes the rest. */
  private regards(s: PlayerState, side: THREE.Vector3, dt: number) {
    const { rig, turned } = this, free = !s.aiming && !s.use && !s.deed && s.bash === null && s.climbing === null && s.prone < 0.3 && !s.running, h = rig.at('Head', new THREE.Vector3()), to = free && this.regard ? toward(s.yaw, h.setY(h.y + 0.08), this.regard) : null, k = 1 - Math.exp(-dt * 5);
    const most = (v: number, m: number) => Math.min(m, Math.max(-m, v)); turned.yaw += (most((to?.yaw ?? 0) * HEAD.yaw, HEAD.most) - turned.yaw) * k; turned.pitch += (most((to?.pitch ?? 0) * HEAD.pitch, HEAD.up) - turned.pitch) * k;
    if (Math.abs(turned.yaw) + Math.abs(turned.pitch) > 0.004) { const q = new THREE.Quaternion(); rig.fresh('Neck'); rig.turn('Neck', q.setFromAxisAngle(UP, turned.yaw * 0.35)); rig.fresh('Neck', 'Head'); rig.turn('Head', q.setFromAxisAngle(UP, turned.yaw * 0.65)); rig.fresh('Head'); rig.turn('Head', q.setFromAxisAngle(side, -turned.pitch)); rig.fresh('Head'); }
    this.look(dt, to ? { yaw: to.yaw - turned.yaw, pitch: to.pitch - turned.pitch } : s.pitch ? { yaw: 0, pitch: s.pitch * 0.2 } : null);
  }

  update(s: PlayerState, dt: number) {
    const { rig, object } = this;
    if (s.down) {
      if (!this.doll) { object.updateMatrixWorld(true); this.doll = letGo(rig, s, { x: this.vx, y: 0, z: this.vz }, this.ground, 0.4); rig.limp(this.doll); this.hold.visible = false; }
      if (!this.doll.still) { this.doll.update(dt); object.updateMatrixWorld(true); rig.drape(); }
      this.look(dt, null, true); return;
    }
    if (s.whole) return this.wholly(s, s.whole, dt);
    if (this.doll) { this.doll = null; this.was = null; }
    const near = (v: number, to: number, rate: number) => v + (to - v) * (1 - Math.exp(-dt * rate));
    // how they are moving, from where they have been
    if (this.was && dt > 0 && Math.hypot(s.x - this.was.x, s.z - this.was.z) < 3) { this.vx = near(this.vx, (s.x - this.was.x) / dt, 14); this.vz = near(this.vz, (s.z - this.was.z) / dt, 14); } else if (!this.was) this.vx = this.vz = 0;
    this.was = { x: s.x, z: s.z }; this.time += dt;
    const sin = Math.sin(s.yaw), cos = Math.cos(s.yaw), speed = Math.hypot(this.vx, this.vz), on = -this.vx * sin - this.vz * cos, aside = -this.vx * cos + this.vz * sin; // forward, and to their left
    const way = speed > 0.15 ? Math.atan2(aside, on) : 0, back = Math.abs(way) > 1.75, p = s.prone, c = Math.max(s.crouched, (this.kneel = near(this.kneel, (s.deed ? kneels(s.deed.how, s.pitch) : s.use?.what === 'search') || s.use?.what === 'cut' ? 1 : 0, 10))) * (1 - p), climb = s.climbing === null ? 0 : Math.sin(Math.PI * s.climbing);
    // the hips turn towards where they are going; the shoulders stay with the gun
    this.twist = near(this.twist, (1 - p) * Math.max(-0.85, Math.min(0.85, back ? way - Math.sign(way) * Math.PI : way)) * Math.min(1, speed), 9);
    this.going = near(this.going, s.climbing === null ? Math.min(1, speed / 0.8) : 0, 12); this.air = near(this.air, s.grounded || s.climbing !== null ? 0 : 1, 12);
    this.aim = near(this.aim, s.aiming ? 1 : 0, 14); this.sprint = near(this.sprint, s.running && s.reload === null && s.bash === null ? 1 : 0, 10);
    if (this.shots >= 0 && s.shots > this.shots) this.recoil = 1;
    this.shots = s.shots; this.recoil *= Math.exp(-dt * 13);
    const nth = this.swings.see(s.bash); this.began = nth !== this.nth; this.nth = nth; this.way = s.bash === null ? null : wayOf(s.gun, nth, s.off);
    this.choose(s, speed, dt); const { mover, share } = this;
    const round = p > 0.5 ? 0.9 : roundOf(speed, c);
    this.round += (speed * dt) / round;
    rig.back(); mover.bare();
    object.position.set(s.x, s.y, s.z); object.rotation.set(0, s.yaw + this.twist, 0); object.updateMatrixWorld(true);
    // where the move alone would have the hips and feet, on level ground
    const clip = share.back > 0 ? { hips: new THREE.Vector3(), foot: [new THREE.Vector3(), new THREE.Vector3()], knee: [new THREE.Vector3(), new THREE.Vector3()], turn: [new THREE.Quaternion(), new THREE.Quaternion()] } : null;
    if (clip) {
      const { hips: h } = mover, { Hips } = rig.bones, tall = this.hips, high = mover.now === 'vault' ? 0.8 * tall * (this.over?.up ?? 0) : 0, spare = new THREE.Vector3(); // a hand on top of it: the hips pass just over
      mover.wear(); Hips.position.copy(Hips.parent!.worldToLocal(object.localToWorld(clip.hips.set(-h.x * tall, h.y * tall - high, -h.z * tall)))); object.updateMatrixWorld(true);
      let lift = Infinity;
      (['Left', 'Right'] as const).forEach((S, i) => { rig.at(`${S}Foot`, clip.foot[i]); rig.at(`${S}Leg`, clip.knee[i]).sub(rig.at(`${S}UpLeg`, spare).lerp(clip.foot[i], 0.5)); rig.bones[`${S}Foot`].getWorldQuaternion(clip.turn[i]); lift = Math.min(lift, clip.foot[i].y - s.y - this.sole.ankle, rig.at(`${S}ToeBase`, spare).y - s.y - this.toe); });
      if (mover.now === 'vault') lift = 0; // everywhere else one foot is always down
      rig.at('Hips', clip.hips).y -= lift; for (const f of clip.foot) f.y -= lift;
      rig.back(); mover.bare(); object.updateMatrixWorld(true);
    }
    const fore = new THREE.Vector3(-Math.sin(s.yaw + this.twist), 0, -Math.cos(s.yaw + this.twist)), left = new THREE.Vector3(fore.z, 0, -fore.x), look0 = new THREE.Vector3(-sin, 0, -cos), side0 = new THREE.Vector3(look0.z, 0, -look0.x), v = new THREE.Vector3(), q = new THREE.Quaternion();
    const tip = (k: Parameters<Rig['turn']>[0], axis: THREE.Vector3, angle: number) => { rig.fresh(k); rig.turn(k, q.setFromAxisAngle(axis, angle)); rig.fresh(k); };

    // hips
    const quick = Math.min(1, speed / 6), bounce = this.going * (1 - p) * (0.012 + 0.03 * quick) * Math.cos(this.round * Math.PI * 4 - downFor(speed) * Math.PI * 2);
    const high = (this.hips - 0.035 - 0.03 * this.going - 0.42 * c - bounce) * (1 - p) + 0.17 * p;
    const lean = s.lean * (1 - p);
    v.set(s.x, s.y + high, s.z).addScaledVector(look0, -0.55 * p - 0.1 * c).addScaledVector(side0, -0.1 * lean);
    rig.bones.Hips.position.copy(rig.bones.Hips.parent!.worldToLocal(v));
    const pitched = 1.42 * p + 0.3 * c + 0.16 * quick * (back ? -0.3 : 1) + 0.25 * climb, hands = s.deed && !this.shown?.away ? muchAt(s.deed.k) : 0, bent = (0.3 * c + 0.05 - s.pitch * 0.5 + hands * (kneels(s.deed?.how ?? 'press', s.pitch) ? 0.2 : 0.14)) * (1 - p) - p * (0.42 + s.pitch * 0.3) + 0.02 * Math.sin(this.time * 1.7);
    tip('Hips', left, pitched); this.side = near(this.side, twoHands(s.gun) && s.climbing === null ? 0.45 * (1 - p) : 0, 8);
    for (const k of ['Spine', 'Spine1', 'Spine2'] as const) { tip(k, UP, (-this.twist * (1 - p) - this.side) / 3); tip(k, side0, bent / 3); tip(k, look0, (0.42 * lean) / 3); }
    const face = Math.max(-1.15, Math.min(1.15, -(pitched + bent) - s.pitch * 0.9 + 0.12 * this.aim));
    tip('Neck', UP, this.side * 0.5); tip('Head', UP, this.side * 0.5); tip('Neck', side0, face * 0.5); tip('Head', side0, face * 0.5); tip('Head', look0, -0.25 * lean + 0.1 * this.aim);
    if (clip) {
      rig.bones.Hips.position.lerp(rig.bones.Hips.parent!.worldToLocal(clip.hips), share.legs); mover.toward(['Hips'], share.legs); mover.toward(BACK, share.back); mover.toward(['LeftShoulder'], share.left); mover.toward(['RightShoulder'], share.right); rig.fresh('Hips', 'Spine', 'Spine1', 'Spine2', 'Neck');
      tip('Spine1', side0, -0.4 * s.pitch * share.back); tip('Neck', side0, -0.45 * s.pitch * share.back); // still looking where they look
    }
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
      const i = k > 0 ? 0 : 1, mine = clip ? share.legs : 0, out = new THREE.Vector3().copy(fore).addScaledVector(left, k * (0.12 + 0.35 * c)).multiplyScalar(1 - p).addScaledVector(side0, k * p).addScaledVector(UP, -0.3 * p);
      if (clip && mine) { const to = clip.foot[i], under = this.ground.heightAt(to.x, to.z, s.y + 0.3); to.y = this.over ? Math.max(to.y, under + this.sole.ankle) : to.y + Math.max(-0.35, Math.min(0.35, under - s.y)); t.lerp(to, mine); out.normalize().lerp(clip.knee[i].addScaledVector(fore, 0.06).normalize(), mine); }
      rig.reach(`${S}UpLeg`, `${S}Leg`, `${S}Foot`, t, out);
      const heel = st.down ? 0 : Math.min(0.9, st.up * 3) * this.going; // toes trail as the foot comes up
      v.copy(fore).addScaledVector(left, k * 0.12).multiplyScalar(Math.cos(heel)).addScaledVector(UP, -this.sole.fall - Math.sin(heel)).normalize();
      if (p > 0) v.lerp(new THREE.Vector3(-look0.x, -0.35, -look0.z).normalize(), p).normalize();
      rig.point(`${S}Foot`, `${S}ToeBase`, v);
      if (clip && mine) { const o = rig.bones[`${S}Foot`], up = o.parent!.getWorldQuaternion(new THREE.Quaternion()); o.quaternion.copy(up.clone().multiply(o.quaternion).slerp(clip.turn[i], mine)).premultiply(up.invert()); mover.toward([`${S}ToeBase`], mine); }
    }

    this.regards(s, side0, dt);

    // the gun, and the arms to it
    this.set = near(this.set, (isGun(s.gun) || isHafted(s.gun)) && s.deed && s.climbing === null ? Math.min(1, doing(s.deed.how).aside * 1.4) : 0, 9);
    const where = lightIn(s), hold = this.hold, g = s.gun, gunned = isGun(g), [hx, hy, hz, hPitch, hYaw, hRoll] = swingAt(s.builds ? 'hatchet' : g, s.bash, this.nth, s.off), load = (this.loading = g === 'pump' || g === 'rifle' ? near(this.loading, s.reload === null ? 0 : 0.65 + 0.35 * Math.sin(Math.PI * Math.min(1, s.reload)), 12) : s.reload === null ? 0 : Math.sin(Math.PI * Math.min(1, s.reload))) /* shell after shell: the gun stays turned over */, run = this.sprint * (1 - p);
    const at = [0, 1, 2].map((i) => READY[g][i] + (AIMED[g][i] - READY[g][i]) * Math.max(this.aim, p * 0.6)).map((a, i) => a + (RUNNING[i] - a) * run).map((a, i) => a + (LOW[i] - a) * this.low).map((a, i) => a + (DOWN[i] - a) * this.set);
    hold.visible = (s.climbing === null || !!this.over) && !(this.shown?.away && share.right > 0.5);
    for (const id in this.guns) this.guns[id as HeldId].visible = id === g; if (!gunned && !isHafted(g)) this.guns[g].rotation.x = s.use?.what === 'cut' ? 0 : -LEANS; // a knife lies slantwise in the fist, with its blade running on ahead
    object.updateMatrixWorld(true);
    const facing = new THREE.Quaternion().setFromEuler(new THREE.Euler(s.pitch, s.yaw, -0.15 * lean, 'YXZ')), aimed = facing.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.55 * run + 0.35 * load + 0.16 * this.recoil + hPitch - 0.85 * this.set, 0.75 * run + 0.2 * load + hYaw, 0.3 * run - 0.4 * load + hRoll, 'YXZ')));
    const bob = run * 0.035 * Math.sin(this.round * Math.PI * 2), neck = rig.at('Neck', new THREE.Vector3());
    const spot = new THREE.Vector3(at[1] + bob + hx, at[2] - 0.04 * load + Math.abs(bob) + hy, hz - at[0] + 0.05 * this.recoil).applyQuaternion(facing).add(neck);
    if (s.use?.what === 'cut') { // down at the animal, palm down, drawing the blade across
      const on = s.use.k, much = ease(on * 6) * ease((1 - on) * 6), saw = Math.sin(on * 26);
      spot.lerp(new THREE.Vector3(s.x, s.y + 0.4, s.z).addScaledVector(look0, 0.46).addScaledVector(side0, -0.17 + 0.06 * saw), much); aimed.slerp(facing.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.55, 0.25, 1.85 + 0.1 * saw, 'YXZ'))), much);
    }
    spot.y = Math.max(spot.y, this.ground.heightAt(spot.x, spot.z, s.y + 0.4) + 0.12);
    // `hold` hangs off the body's holder: put it there in the world's terms
    hold.quaternion.copy(object.quaternion).invert().multiply(aimed); hold.position.copy(object.worldToLocal(spot.clone())); hold.updateMatrixWorld(true);
    for (const [S, k] of [['Right', -1], ['Left', 1]] as const) {
      const [wrist, lies] = HOLD[g][S === 'Right' ? 'right' : 'left'], t = new THREE.Vector3(...wrist).applyQuaternion(aimed).add(spot), d = new THREE.Vector3(...lies).applyQuaternion(aimed).normalize(); let under = k > 0 && twoHands(g) && s.climbing === null ? 1 : 0; // the left palm lies under the wood
      if (k > 0 && s.rack !== undefined && g === 'pump') t.add(d.clone().set(0, 0, 0.078 * pumped(s.rack)).applyQuaternion(aimed)); // and works the pump
      if (k > 0 && !gunned) { // a free hand hangs at the side and swings as they walk
        rig.at('Hips', v).addScaledVector(side0, 0.3).addScaledVector(UP, 0.02 + 0.12 * c).addScaledVector(look0, 0.1 + 0.2 * c - 0.17 * Math.sin(this.round * Math.PI * 2) * this.going);
        t.lerp(v, 1 - p); d.lerp(new THREE.Vector3(look0.x * 0.5, -1, look0.z * 0.5), 1 - p).normalize();
      }
      if (k > 0 && load) { const belt = rig.at('Hips', new THREE.Vector3()).addScaledVector(side0, 0.2).addScaledVector(look0, 0.12).addScaledVector(UP, 0.08), away = ease(load * 1.4) * (s.reload! < 0.5 ? 1 : 0.9); t.lerp(belt, away * 0.85); d.lerp(new THREE.Vector3(0, -1, 0), away * 0.6).normalize(); under = 1 - away; }
      if (k > 0 && where === 'hand') { t.set(-0.21, -0.02, -0.3).applyQuaternion(facing).add(neck); d.copy(UP).addScaledVector(look0, 0.15).normalize(); under = 0; } // up beside the cheek
      if (k > 0 && s.deed && s.climbing === null) { // where it is in their own view, and a little further: an arm is longer from outside
        const r = reachAt(s.deed.how, s.deed.k), low = kneels(s.deed.how, s.pitch), out = Math.min(1, Math.max(0, (-r.at[2] - 0.24) / 0.2)), sees = new THREE.Quaternion().setFromEuler(new THREE.Euler(low ? Math.min(s.pitch, -0.75) * out : s.pitch, s.yaw, 0, 'YXZ')) /* what is at the mouth is at the mouth, however far they are bent over */, much = muchAt(s.deed.k);
        t.lerp(new THREE.Vector3(r.at[0] - 0.04, r.at[1] * 1.1 + 0.19 * (1 - out), r.at[2] * 1.15 + 0.12 * (1 - out)).applyQuaternion(sees).add(rig.at('Head', new THREE.Vector3())), much);
        if (s.deed.how === 'phone') t.y -= 0.09 * much; // under their chin, and they look down at it
        if (t.y < s.y + 0.1) t.y = s.y + 0.1; d.lerp(new THREE.Vector3(0, 0, -1).applyEuler(new THREE.Euler(...r.turn, 'YXZ')).applyQuaternion(sees), much).normalize(); under *= 1 - much;
      } else if (k > 0 && s.use) { // the left hand is busy: in a pocket, round the other arm, or at the mouth
        const { what, k: on } = s.use, much = ease(on * 6) * ease((1 - on) * 6), to = new THREE.Vector3();
        if (what === 'search' || what === 'cut') to.set(s.x, s.y + 0.18 + 0.05 * Math.sin(on * 21), s.z).addScaledVector(look0, 0.55 + 0.06 * Math.sin(on * 13)).addScaledVector(side0, 0.1 * Math.sin(on * 17));
        else if (what === 'bandage') to.copy(rig.at('RightForeArm', to)).lerp(rig.at('RightHand', new THREE.Vector3()), 0.6).addScaledVector(UP, 0.07 * Math.sin(on * 22)).addScaledVector(look0, 0.07 * Math.cos(on * 22)).addScaledVector(side0, 0.08);
        else rig.at('Head', to).addScaledVector(look0, 0.17).addScaledVector(UP, -0.06);
        t.lerp(to, much); d.lerp(what === 'search' || what === 'cut' ? new THREE.Vector3(look0.x, -1, look0.z) : side0.clone().multiplyScalar(-1).addScaledVector(UP, 0.3), much).normalize(); under *= 1 - much;
      }
      if (s.climbing !== null && !this.over) { t.set(s.x, s.y + 1.75 - 0.95 * s.climbing, s.z).addScaledVector(look0, 0.42).addScaledVector(side0, k * 0.22); d.copy(look0).addScaledVector(UP, 0.25).normalize(); }
      rig.reach(`${S}Arm`, `${S}ForeArm`, `${S}Hand`, t, v.copy(side0).multiplyScalar(k * (0.55 + 0.6 * p)).addScaledVector(UP, -1 + 0.5 * p).addScaledVector(look0, -0.2));
      if (k < 0 && s.use?.what === 'cut') { spot.add(rig.at('RightHand', v).sub(t)); hold.position.copy(object.worldToLocal(spot.clone())); hold.updateMatrixWorld(true); } // as far down as the arm goes, and the knife with it
      const phone = k > 0 && s.climbing === null && s.deed?.how === 'phone' ? muchAt(s.deed.k) : 0, held = this.phoneTurn(s);
      if (phone) d.lerp(new THREE.Vector3(0.3, 1, 0).applyQuaternion(held), phone).normalize(); // the fingers go up behind it, round to its far edge
      rig.point(`${S}Hand`, `${S}HandMiddle4`, d);
      if ((phone || under) && this.knuckles) { // and the palm comes round to face them, or the gun it lies under: half of that turn is in the forearm, as it is in an arm
        const [first, last] = this.knuckles, face = phone ? new THREE.Vector3(0, 0, 1).applyQuaternion(held) : new THREE.Vector3(0.25, 1, 0).applyQuaternion(aimed), off = () => { const palm = last.getWorldPosition(new THREE.Vector3()).sub(first.getWorldPosition(v)).cross(d).projectOnPlane(d), want = face.clone().projectOnPlane(d); return palm.angleTo(want) * Math.sign(palm.cross(want).dot(d)) * (phone || under); };
        object.updateMatrixWorld(true); const turn = off() * 0.5; tip('LeftForeArm', rig.at('LeftHand', new THREE.Vector3()).sub(rig.at('LeftForeArm', v)).normalize(), turn); object.updateMatrixWorld(true);
        rig.point('LeftHand', 'LeftHandMiddle4', d); object.updateMatrixWorld(true); tip('LeftHand', d, off()); object.updateMatrixWorld(true);
      }
    }
    if (clip && (share.left || share.right)) { // what is in the right hand stays in it
      const hand = rig.bones.RightHand, was = hand.getWorldQuaternion(new THREE.Quaternion()).invert(), at = rig.at('RightHand', new THREE.Vector3()), lies = was.clone().multiply(aimed), from = spot.clone().sub(at).applyQuaternion(was);
      if (share.fist > 0) { // in a blow the fist keeps hold of it as a fist does, however the arm turns
        this.tip = this.way ? BLOWS[this.way].tip : s.guard ? -0.1 : this.tip;
        const [wrist, along] = HOLD[g].right, set = (d: THREE.Vector3, up: THREE.Vector3) => { d.normalize(); up.addScaledVector(d, -up.dot(d)).normalize(); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(up.clone().cross(d), up, d)); };
        const held = set(rig.at('RightHandMiddle4', new THREE.Vector3()).sub(at).applyQuaternion(was), this.thumb.clone()).multiply(set(new THREE.Vector3(...along), new THREE.Vector3(0, 1, 0)).invert()); if (!gunned) held.multiply(q.setFromAxisAngle(new THREE.Vector3(1, 0, 0), -this.tip));
        lies.slerp(held, share.fist); from.lerp(new THREE.Vector3(...wrist).negate().applyQuaternion(lies), share.fist);
      }
      mover.toward(ARM.left, share.left); mover.toward(ARM.right, share.right); object.updateMatrixWorld(true);
      if (share.right && isHafted(g) && this.shown?.move !== 'vault' && this.shown?.move !== 'hit' && share.fist < 0.5) { // hanging at the side, a hatchet points ahead: the forearm and the wrist each turn half of that
        const along = rig.at('RightHandMiddle4', new THREE.Vector3()).sub(rig.at('RightHand', at)).normalize(), blade = UP.clone().applyQuaternion(hand.getWorldQuaternion(new THREE.Quaternion()).multiply(lies)).projectOnPlane(along), ahead = look0.clone().projectOnPlane(along);
        if (blade.length() > 0.2 && ahead.length() > 0.2) { const turn = blade.angleTo(ahead) * Math.sign(blade.cross(ahead).dot(along)) * share.right * 0.5; tip('RightForeArm', along, turn); object.updateMatrixWorld(true); tip('RightHand', along, turn); object.updateMatrixWorld(true); }
      }
      if (share.right) { hand.getWorldQuaternion(was); aimed.copy(was).multiply(lies); spot.copy(from).applyQuaternion(was).add(rig.at('RightHand', at)); hold.quaternion.copy(object.quaternion).invert().multiply(aimed); hold.position.copy(object.worldToLocal(spot.clone())); }
    }
    if ((s.wood && s.bash !== null && isHafted(s.gun) && s.gun !== 'fireaxe') || (s.gun === 'fireaxe' && !s.deed && !s.off && !s.use && s.climbing === null && !s.running && !s.down)) { rig.reach('LeftArm', 'LeftForeArm', 'LeftHand', new THREE.Vector3(-0.03, -0.11, 0.05).applyQuaternion(aimed).add(spot), side0.clone().multiplyScalar(0.7).addScaledVector(UP, -1)); rig.point('LeftHand', 'LeftHandMiddle4', new THREE.Vector3(0.5, 0.1, -0.9).applyQuaternion(aimed)); } // both hands on it, for wood
    const empty = { left: where === 'hand' || (s.use && !this.shown?.away) ? 0 : share.left || (gunned ? 0 : 0.5), right: this.shown?.away ? share.right : 0 }; if (s.deed && !this.shown?.away) { const { grip } = reachAt(s.deed.how, s.deed.k); empty.left = s.deed.how === 'phone' ? 0.6 : grip === 'fist' || grip === 'pinch' ? 0.15 : 1; }
    for (const k of ['left', 'right'] as const) for (const f of this.fingers[k]) f.o.quaternion.slerpQuaternions(f.shut, f.loose, empty[k]);
    object.updateMatrixWorld(true);
    this.leftHand(s, where, facing, aimed, spot);
  }
  /** How they hold their phone up: its glass to their face, its top leaning away. */
  private phoneTurn(s: PlayerState) { return new THREE.Quaternion().setFromEuler(new THREE.Euler(PHONE.tilt[0], s.yaw, 0, 'YXZ')); }
  /** The flashlight, and what they eat. */
  private leftHand(s: PlayerState, where: 'hand' | 'gun' | null, facing: THREE.Quaternion, aimed: THREE.Quaternion, spot: THREE.Vector3) {
    const { object, rig } = this, all = Figure.carried; if (!all) return;
    const lay = (o: THREE.Object3D, at: THREE.Vector3, turn: THREE.Quaternion) => { o.position.copy(object.worldToLocal(at)); o.quaternion.copy(object.quaternion).invert().multiply(turn); o.updateMatrixWorld(true); }, palm = () => { const a = rig.at('LeftHand', new THREE.Vector3()); return rig.at('LeftHandMiddle4', new THREE.Vector3()).lerp(a, 0.45); };
    if (where && !this.light) { this.light = all.light.clone(); object.add(this.light); }
    if (this.light) { this.light.visible = where !== null; if (where) lay(this.light, where === 'gun' ? new THREE.Vector3(-0.045, 0, -0.3).applyQuaternion(aimed).add(spot) : palm(), where === 'gun' ? aimed : facing); }
    const thing = s.deed?.how === 'phone' ? 'phone' : s.deed?.item, taken = thing && reachAt(s.deed!.how, s.deed!.k).shows ? thing : undefined, id = s.use?.item ?? taken, m = s.use?.item && MEALS[s.use.item];
    if (this.meal && this.meal.id !== id) { object.remove(this.meal.o); this.meal = null; }
    if (id && !this.meal) { const o = all.food.get(id)?.object.clone(); if (o) { this.meal = { id, o }; object.add(o); } }
    if (this.meal && !m) { const over = s.deed ? reachAt(s.deed.how, s.deed.k).over : 0, { at, tilt: [x, y, z] } = all.food.get(this.meal.id)!, turn = new THREE.Quaternion().setFromAxisAngle(UP, s.yaw).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(x - over, y, z))); this.meal.o.visible = true; this.meal.o.scale.setScalar(1); if (id === 'phone') turn.copy(this.phoneTurn(s)); lay(this.meal.o, palm().sub(at.clone().setZ(at.z - (id === 'phone' ? 0.016 : 0)).applyQuaternion(turn)), turn); }
    if (this.meal && m) { const { over, left } = motion(m.way, s.use!.k); this.meal.o.visible = left > 0; this.meal.o.scale.setScalar(Math.max(0.4, left)); lay(this.meal.o, palm(), new THREE.Quaternion().setFromEuler(new THREE.Euler(over * 1.4, s.yaw, 0, 'YXZ'))); }
  }

  /** Sitting in a truck, where it is drawn: the hips at `seat` in its own metres, hands on the knees, looking about a little. `wheel`: driving, with both hands on it, turned this far. */
  /** `seat`: where their hips go, just above the cushion. They lean back a little, with their feet on the floor. */
  sit(truck: THREE.Object3D, seat: THREE.Vector3, dt: number, wheel: { at: THREE.Object3D; turned: number } | null = null, /** On a chair the floor is further down than in a truck, and the feet are nearer. */ { floor, reach }: { floor: number; reach: number } = SEATED) {
    const { rig, object } = this, out = new THREE.Vector3(), q = new THREE.Quaternion(), dir = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z).normalize().applyQuaternion(truck.quaternion), at = (x: number, y: number, z: number) => truck.localToWorld(new THREE.Vector3(seat.x + x, seat.y + y, seat.z + z));
    this.over = null; Object.assign(this.share, { back: 0, legs: 0, left: 0, right: 0, fist: 0 }); this.mover.bare();
    this.doll = null; this.was = null; this.vx = this.vz = this.going = this.sprint = 0; this.time += dt; this.hold.visible = false;
    truck.updateMatrixWorld(true); rig.back();
    object.position.copy(at(0, -seat.y, 0)); object.quaternion.copy(truck.quaternion).multiply(q.setFromAxisAngle(UP, Math.PI)); object.updateMatrixWorld(true);
    rig.bones.Hips.position.copy(rig.bones.Hips.parent!.worldToLocal(at(0, 0, 0)));
    const left = dir(1, 0, 0), up = dir(0, 1, 0), tip = (k: Parameters<Rig['turn']>[0], axis: THREE.Vector3, angle: number) => { rig.fresh(k); rig.turn(k, q.setFromAxisAngle(axis, angle)); rig.fresh(k); };
    tip('Hips', left, SEATED.back); tip('Spine1', left, 0.09 + 0.015 * Math.sin(this.time * 1.6)); tip('Neck', left, 0.3);
    tip('Head', up, wheel ? 0.5 * wheel.turned : 0.5 * Math.sin(this.time * 0.31) * Math.sin(this.time * 0.13)); object.updateMatrixWorld(true);
    if (wheel) for (let i = 0; i < 2; i++) { // whoever drives sits up as far as their arms need
      const short = Math.max(...([['Left', 1], ['Right', -1]] as const).map(([S, k]) => { const s = rig.at(`${S}Arm`, new THREE.Vector3()), e = rig.at(`${S}ForeArm`, new THREE.Vector3()); return holds(wheel.at, k, wheel.at.rotation.z).wrist.distanceTo(s) - 0.95 * (s.distanceTo(e) + e.distanceTo(rig.at(`${S}Hand`, new THREE.Vector3()))); }));
      if (short > 0) { const more = Math.min(0.3, short / SEATED.spine); tip('Hips', left, more); tip('Neck', left, -more * 0.6); object.updateMatrixWorld(true); }
    }
    for (const [S, k] of [['Left', 1], ['Right', -1]] as const) {
      rig.reach(`${S}UpLeg`, `${S}Leg`, `${S}Foot`, at(k * SEATED.feet, floor + 0.1, reach), dir(k * 0.22, 1, 0.35)); rig.point(`${S}Foot`, `${S}ToeBase`, dir(k * 0.15, 0.1, 1));
      const held = wheel && holds(wheel.at, k, wheel.at.rotation.z);
      rig.reach(`${S}Arm`, `${S}ForeArm`, `${S}Hand`, held ? held.wrist : at(k * 0.13, 0.1, 0.3), out.copy(dir(k * 0.8, -0.6, -0.5))); object.updateMatrixWorld(true);
      if (held) this.clasp(S, held.fingers, held.thumb); else rig.point(`${S}Hand`, `${S}HandMiddle4`, dir(-k * 0.1, -0.5, 1));
      for (const f of this.fingers[k > 0 ? 'left' : 'right']) f.o.quaternion.copy(held ? f.shut : f.loose);
    }
    object.updateMatrixWorld(true);
  }

  /** Lays an animal in their arms: a big one across both, held against the body, and a small one along the right forearm. */
  bears(o: THREE.Object3D, big: boolean) {
    const { rig, object } = this, v = new THREE.Vector3(), on = big ? (['LeftHand', 'RightHand', 'LeftForeArm', 'RightForeArm'] as const) : (['RightHand', 'RightForeArm'] as const), at = o.position.set(0, 0, 0); for (const k of on) at.addScaledVector(rig.at(k, v), 1 / on.length);
    if (big) { o.quaternion.copy(object.quaternion).multiply(new THREE.Quaternion().setFromAxisAngle(UP, Math.PI / 2)); at.addScaledVector(v.set(0, 0, -1).applyQuaternion(object.quaternion), 0.16).y -= 0.34; }
    else { const way = rig.at('RightHand', new THREE.Vector3()).sub(rig.at('RightForeArm', v)); o.rotation.set(0, Math.atan2(way.x, way.z), 0); at.y += 0.03; }
  }
  /** Hangs a deer or a boar over their right shoulder: it goes where the chest goes, the right fist holds it by the hind legs and the left arm swings. After `update`. `legs`: where those are, in the animal's own terms (`BODY` in animals/carried.ts). */
  shoulders(o: THREE.Object3D, legs: THREE.Vector3) {
    const { rig, object } = this, v = new THREE.Vector3(), chest = rig.bones.Spine2.getWorldQuaternion(new THREE.Quaternion()).multiply(this.chest); this.hold.visible = false;
    o.position.copy(rig.at('LeftArm', new THREE.Vector3())).add(rig.at('RightArm', v)).multiplyScalar(0.5); o.quaternion.copy(chest).multiply(new THREE.Quaternion().setFromAxisAngle(UP, Math.PI)); o.updateMatrixWorld(true);
    if (this.wasClimbing) return; // they need both hands
    const way = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z).normalize().applyQuaternion(o.quaternion), fingers = way(1, 0.1, 0.1), wrist = o.localToWorld(legs.clone()).addScaledVector(way(0, 0, 1), RIM.palm + 0.02).addScaledVector(fingers, -RIM.wrist);
    rig.reach('RightArm', 'RightForeArm', 'RightHand', wrist, way(-0.7, -0.7, 0.1)); object.updateMatrixWorld(true); this.clasp('Right', fingers, way(0, 1, 0)); for (const f of this.fingers.right) f.o.quaternion.copy(f.shut);
    if (!this.light?.visible) {
      const side = new THREE.Vector3(-1, 0, 0).applyQuaternion(object.quaternion), ahead = new THREE.Vector3(0, 0, -1).applyQuaternion(object.quaternion), t = rig.at('Hips', new THREE.Vector3()).addScaledVector(side, 0.28).addScaledVector(ahead, 0.05 - 0.17 * Math.sin(this.round * Math.PI * 2) * this.going); t.y -= 0.06;
      rig.reach('LeftArm', 'LeftForeArm', 'LeftHand', t, side.clone().multiplyScalar(0.55).addScaledVector(UP, -0.6).addScaledVector(ahead, -0.4)); rig.point('LeftHand', 'LeftHandMiddle4', v.copy(ahead).multiplyScalar(0.3).addScaledVector(UP, -1).normalize()); for (const f of this.fingers.left) f.o.quaternion.copy(f.loose);
    }
    object.updateMatrixWorld(true);
  }

  /** Turns a hand so its fingers and its thumb lie these ways. Half of the turn is in the forearm, as it is in an arm. */
  private clasp(S: 'Left' | 'Right', fingers: THREE.Vector3, thumb: THREE.Vector3) {
    const { rig, object } = this, [mid, first, last] = ['Middle1', 'Index1', 'Pinky1'].map((n) => object.getObjectByName(`mixamorig${S}Hand${n}`)); if (!mid || !first || !last) return rig.point(`${S}Hand`, `${S}HandMiddle4`, fingers);
    const v = new THREE.Vector3(), w = new THREE.Vector3(), frame = (d: THREE.Vector3, up: THREE.Vector3) => { const z = d.clone().normalize(), y = up.clone().addScaledVector(z, -up.dot(z)).normalize(); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(y.clone().cross(z), y, z)); }, want = frame(fingers, thumb);
    const off = () => want.clone().multiply(frame(mid.getWorldPosition(v).sub(rig.at(`${S}Hand`, w)).clone(), first.getWorldPosition(v).sub(last.getWorldPosition(w)).clone()).invert());
    const turn = off(), along = rig.at(`${S}Hand`, new THREE.Vector3()).sub(rig.at(`${S}ForeArm`, w)).normalize(); let twist = 2 * Math.atan2(along.x * turn.x + along.y * turn.y + along.z * turn.z, turn.w); if (twist > Math.PI) twist -= 2 * Math.PI; if (twist < -Math.PI) twist += 2 * Math.PI;
    rig.turn(`${S}ForeArm`, new THREE.Quaternion().setFromAxisAngle(along, twist * 0.5)); object.updateMatrixWorld(true); rig.turn(`${S}Hand`, off()); object.updateMatrixWorld(true);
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
