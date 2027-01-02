/** The gun in your hands: the pistol, the two shotguns and the rifle, the hands and sleeves, and how they move. From Zombie Siege (`src/render/viewmodel.ts`). */
import * as THREE from 'three/webgpu';
import { HAND_FIST, HAND_FLAT, HAND_LOOSE, HAND_PINCH, LEFT_HAND_MODEL, RIGHT_HAND_MODEL, fitted, loadHand, mirrored, type HandPose } from './hand';
import { PISTOL, PISTOL_INDEX, PUMP_HOLDS, PUMP_INDEX, SHOTGUN, SHOTGUN_INDEX } from './holds';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { fuse } from './fuse';
import type { ItemId } from '../loot/loot';
import { bowlWith, opened, single, type Things } from '../hud/things';
import { ANCHORS, OPEN } from '../player/anchors';
import { phoneModel } from '../phone/model';
import { BODY } from '../phone/rules';
import { createDresser, type Dresser } from './partsView'; // parts
import { ARM, doing, reachAt } from '../player/deeds';
import { MEALS, lightIn, motion } from '../player/meal';
import { bladeProp, lightProp, phoneProp, propOf, type Prop } from './props';
import { FORE, UPPER, createArm } from './arm';
import { gloveTexture, sleeveTexture } from './paint';
import type { Blade } from './blades';
import { bolted, isHafted, isGun, pumped, twoHands, type GunId, type HeldId, type MeleeId } from './rules';
import { GUARDED, GUARDED_KNIFE, Swings, kickAt, shoveAt, swingAt } from './swing';
import { BARREL, glimpse, heldAt, pointed } from './ready';
import { RUN_STEP } from '../player/feel';
import type { PlayerState } from '../player/state';
import type { GunModels } from './guns';
import { SLIDE_TRAVEL, createPistol } from './pistol';
import { piece } from './guns';
import { createPump } from './pump';
import { BOLT_GRIP, createRifle } from './rifle';
import { createShotgun } from './shotgun';

// Everything here is in metres. The gun points down -z, +x is right, +y is up.
// As in the games Chris showed: out of the bottom right corner, big, with the barrel running in to the crosshair.
const REST_POSITION = new THREE.Vector3(0.13, -0.16, -0.4);
export const SCALE = 1.25;
/** The fishing rod is held in both hands, as the hatchet is in a tree: where, and turned so that a handle would lie along the rod (`life/fishingView.ts` draws that). */
export const ROD = { at: [0.14, -0.2, -0.43], turn: [-1.13, 0.07, 0] } as const;
// The gun is angled slightly in toward the crosshair.
const REST_YAW = 0.04, SHOTGUN_YAW = 0.05;
const REST_PITCH = 0.01;
/**
 * Aimed, the sights sit dead on the middle of the view, worked out from one number for each gun: how high its sight line runs over its
 * own origin (m, true size). `line` in the viewmodel holds them, so a part that brings its own sights changes that and nothing else.
 */
export const SIGHT_LINE: Record<GunId, number> = { pistol: 0.0654, shotgun: 0.0622, pump: 0.0676, rifle: 0.0658 };
/** How far out the front sight is, and how far the muzzle tips up under the line, so you look along the top of it (m, radians). A part's own sight looks straight along the barrel. */
const FRONT: Record<GunId, number> = { pistol: 0.12, shotgun: 0.296, pump: 0.5405, rifle: 0.608 }, TIP: Record<GunId, number> = { pistol: 0, shotgun: 0.07, pump: 0.045, rifle: 0 };
/** How far in front of your eye each gun's origin is when aimed (m). */
const AIM_OUT: Record<GunId, number> = { pistol: 0.285, shotgun: 0.4, pump: 0.33, rifle: 0.31 };
/** Where each gun is while your hands do something else: running, loading, taking. When they do not, it is held ready (`ready.ts`). */
const REST_AT: Record<GunId, THREE.Vector3> = { pistol: REST_POSITION, shotgun: new THREE.Vector3(0.155, -0.165, -0.37), pump: new THREE.Vector3(0.16, -0.185, -0.39), rifle: new THREE.Vector3(0.155, -0.178, -0.4) };
/** Further out in front of you while you load it, bandage an arm or look it over: right, up, back and how far it turns in. */
const OUT = { pistol: [-0.03, 0.01, -0.04, 0.06], shotgun: [-0.05, 0.015, -0.07, 0.18], pump: [-0.07, 0.03, -0.16, 0.14], rifle: [-0.05, 0.005, -0.12, 0.16] };
/** How each gun is turned while you load it: pitch, yaw and roll. The broken shotgun shows its open end to the hand with the shells; the pump is turned over to show the opening under it; the rifle is filled from above. */
const LOADING = { pistol: [0.3, 0, -0.5], shotgun: [0.22, -0.3, 0.22], pump: [0.3, -0.12, -0.85], rifle: [0.1, 0.02, 0.22] };
/** The hatchet leans ahead beside the middle of the view, in a straight wrist: pitch, yaw and roll; and how far from there it swings (m). */
const HATCHET_TURN = [-0.61, 0.1, 0.15], HATCHET_OUT = [0.045, -0.072];
/** Where the knives and the hatchet are carried, and a knife while it cuts something up. */
const BLADE_POSITION: Record<MeleeId, THREE.Vector3> = { hunting: new THREE.Vector3(0.15, -0.195, -0.37), stone: new THREE.Vector3(0.15, -0.195, -0.37), hatchet: new THREE.Vector3(0.17, -0.2, -0.42), fireaxe: new THREE.Vector3(0.16, -0.27, -0.46), stoneaxe: new THREE.Vector3(0.17, -0.2, -0.42), pickaxe: new THREE.Vector3(0.17, -0.21, -0.43) }, CARVES = new THREE.Vector3(0.1, -0.165, -0.38);
/** How a knife is carried: its blade ahead, a little up, and in to the middle: pitch, yaw and roll. */
const KNIFE_TURN: [number, number, number] = [-0.46, 0.25, 0.35];
/** The lens the positions above were set for (degrees). */
const LENS = 75;
const seen_ = new THREE.Vector3();
/** Where the hand has to be for you to see it at this spot in the world: right, up and back from the eye (m). An arm is only so long, and what lies far off to a side is out of its way. */
export function handTo(at: { x: number; y: number; z: number }, camera: THREE.PerspectiveCamera): [number, number, number] | null {
  camera.updateMatrixWorld(); const v = seen_.set(at.x, at.y, at.z).applyMatrix4(camera.matrixWorldInverse), far = -v.z; if (far < 0.15) return null;
  const out = Math.min(far, ARM), wide = Math.tan((LENS * Math.PI) / 360) / Math.tan((camera.fov * Math.PI) / 360), side = (w: number, most: number) => Math.max(-most, Math.min(most, (w / far) * out * wide)); return [side(v.x, 0.3), side(v.y, 0.3), -out];
}
/** How long bringing the gun to your eye takes (s), and a full walk's speed (m/s). */
const AIM_SECONDS = 0.18, WALKING = 4.4;
const FLASH_SECONDS = 0.05;
const FLASH_SIZE = 0.13;
// Where the fresh magazine starts, off screen, and where it lines up under the grip.
const MAGAZINE_AWAY = new THREE.Vector3(-0.15, -0.22, 0.08);
const MAGAZINE_READY = new THREE.Vector3(0, -0.085, 0);

export type Viewmodel = {
  object: THREE.Group; ready: Promise<void>;
  /** `tucked`: 0 to 1, how close a wall is. `wary`: something is in sight, so a gun is held ready and in both hands (`ready.ts`). */
  update(held: PlayerState, tucked: number, camera: THREE.PerspectiveCamera, dt: number, wary?: boolean): void;
  /** How far the barrel points at the dot, 0 to 1. */
  points(): number;
  /** How far up to the eye the gun is, 0 to 1. */
  aim(): number;
  /** Puts parts on weapons: yours, other people's, and the one on the table. */ dresser: Dresser;
  muzzle(out: THREE.Vector3): THREE.Vector3;
  ejection(out: THREE.Vector3): THREE.Vector3;
  /** What the left hand can hold: everything to eat and drink, and the flashlight. */
  stock(things: Things, light: THREE.Object3D): void;
  /** Your phone while it is out: where the middle of its glass is in front of your eye (m), so the page with its screen lies on it. */
  phoneAt: { x: number; y: number; z: number };
  /** The guns and blades alone, true to size, for the bodies others see. */
  guns: Record<HeldId, THREE.Object3D>; /** The same for where they lie about, where there is a lighter one. */ lying: Partial<Record<HeldId, THREE.Object3D>>;
  /** How high each gun's sight line runs over its origin (m). It starts as `SIGHT_LINE`; a part with sights of its own sets it. */
  line: Record<GunId, number>;
};

function noiseTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const context = canvas.getContext('2d')!;
  const image = context.createImageData(128, 128);
  for (let i = 0; i < image.data.length; i += 4) {
    const value = 232 + Math.random() * 23;
    image.data[i] = value;
    image.data[i + 1] = value;
    image.data[i + 2] = value;
    image.data[i + 3] = 255;
  }
  context.putImageData(image, 0, 0);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

// A hot white center fading to orange, with uneven tapered tongues of flame.
function flashTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext('2d')!;
  context.translate(size / 2, size / 2);
  context.globalCompositeOperation = 'lighter';
  const lengths = [120, 78, 104, 66, 112, 84];
  lengths.forEach((length, i) => {
    context.save();
    context.rotate((i / lengths.length) * Math.PI * 2 + 0.2);
    const tongue = context.createLinearGradient(0, 0, length, 0);
    tongue.addColorStop(0, 'rgba(255, 196, 110, 0.9)');
    tongue.addColorStop(1, 'rgba(255, 90, 20, 0)');
    context.fillStyle = tongue;
    context.beginPath();
    context.moveTo(0, -16);
    context.quadraticCurveTo(length * 0.4, -9, length, 0);
    context.quadraticCurveTo(length * 0.4, 9, 0, 16);
    context.fill();
    context.restore();
  });
  const core = context.createRadialGradient(0, 0, 0, 0, 0, 62);
  core.addColorStop(0, 'rgba(255, 250, 225, 1)');
  core.addColorStop(0.35, 'rgba(255, 210, 130, 0.75)');
  core.addColorStop(1, 'rgba(255, 110, 30, 0)');
  context.fillStyle = core;
  context.fillRect(-size / 2, -size / 2, size, size);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

const smooth = (t: number) => t * t * (3 - 2 * t);
const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

function angleDelta(a: number, b: number): number {
  let difference = a - b;
  while (difference > Math.PI) difference -= Math.PI * 2;
  while (difference < -Math.PI) difference += Math.PI * 2;
  return difference;
}

export function createViewmodel(blades: Record<MeleeId, Blade>, models: GunModels): Viewmodel {
  const viewScene = new THREE.Group();
  viewScene.name = 'gun';
  const grain = noiseTexture();
  const textile = sleeveTexture();
  const gloveMap = gloveTexture(); gloveMap.repeat.set(3, 3);
  const plaid = textile.clone(); plaid.repeat.set(1, 1); const sleeve = new THREE.MeshStandardMaterial({ color: '#d8d8d8', roughness: 0.97, map: plaid, bumpMap: plaid, bumpScale: 0.5, vertexColors: true, side: THREE.DoubleSide }), horn = new THREE.MeshStandardMaterial({ color: '#33261c', roughness: 0.7 });
  const sight = new THREE.MeshStandardMaterial({
    color: 0xf4efd6,
    emissive: 0xf4efd6,
    emissiveIntensity: 0.9,
    roughness: 0.6,
  });

  const root = new THREE.Group();
  root.name = 'Weapon viewmodel';
  root.scale.setScalar(SCALE);
  viewScene.add(root);

  const nine = createPistol(models.pistol, sight), { root: pistol, magazine } = nine; root.add(pistol);
  // The primary hand owns the active weapon; the weapon's sockets say where the palms go on it.
  // It has a holder of its own too, for when it lets go of a gun put away.
  const rightGroup = new THREE.Group(); rightGroup.name = 'Trigger hand anchor'; root.add(rightGroup);
  const rightHand = loadHand(rightGroup, RIGHT_HAND_MODEL);

  // One persistent support hand performs both the firing grip and the reload.
  // Blending its actual finger rig avoids duplicated hands popping in and out.
  const leftHand = new THREE.Group();
  leftHand.name = 'Support hand anchor';
  root.add(leftHand);
  const supportHand = loadHand(leftHand, LEFT_HAND_MODEL);

  const shotgun = createShotgun(models.shotgun);
  root.add(shotgun.root);
  const pumpGun = createPump(models.pump, piece(models.shotgun, 'shell')); root.add(pumpGun.root);
  const rifle = createRifle(models.rifle); root.add(rifle.root);
  const guns = { pistol: fuse(pistol), shotgun: fuse(shotgun.root), pump: fuse(pumpGun.root), rifle: fuse(rifle.root), hunting: blades.hunting.careful!.object.clone(), stone: blades.stone.careful!.object.clone(), hatchet: blades.hatchet.object.clone(), fireaxe: blades.fireaxe.object.clone(), stoneaxe: blades.stoneaxe.object.clone(), pickaxe: blades.pickaxe.object.clone() };
  for (const { object, careful } of Object.values(blades)) for (const o of [object, careful?.object]) if (o) { o.visible = false; root.add(o); }
  const both_ = (b: Blade) => (b.careful ? [b.object, b.careful.object] : [b.object]), dresser = createDresser({ pistol: [pistol], shotgun: [shotgun.root], pump: [pumpGun.root], rifle: [rifle.root], hunting: both_(blades.hunting), stone: both_(blades.stone), hatchet: both_(blades.hatchet), fireaxe: both_(blades.fireaxe), stoneaxe: both_(blades.stoneaxe), pickaxe: both_(blades.pickaxe) }); viewScene.add(dresser.warm); // parts
  const p9 = nine.sockets, twin = shotgun.sockets, holds = {
    pistol: fitted(PISTOL.right, p9.gun), pistolAlong: fitted(PISTOL.right, p9.gun, PISTOL_INDEX.along), pistolPulled: fitted(PISTOL.right, p9.gun, PISTOL_INDEX.pulled),
    support: fitted(PISTOL.left, p9.gun), carry: fitted(PISTOL.carry, p9.magazine), push: fitted(PISTOL.push, p9.magazine), rack: fitted(PISTOL.rack, p9.slide),
    shotgun: fitted(SHOTGUN.right, twin.gun), shotgunAlong: fitted(SHOTGUN.right, twin.gun, SHOTGUN_INDEX.along), shotgunPulled: fitted(SHOTGUN.right, twin.gun, SHOTGUN_INDEX.pulled),
    second: fitted(SHOTGUN.right, twin.gun, SHOTGUN_INDEX.second), secondPulled: fitted(SHOTGUN.right, twin.gun, SHOTGUN_INDEX.secondPulled),
    forend: fitted(SHOTGUN.left, twin.barrels), shells: twin.shells.map((s) => fitted(SHOTGUN.shell, s)),
    pump: fitted(PUMP_HOLDS.right, pumpGun.sockets.gun), pumpAlong: fitted(PUMP_HOLDS.right, pumpGun.sockets.gun, PUMP_INDEX.along), pumpPulled: fitted(PUMP_HOLDS.right, pumpGun.sockets.gun, PUMP_INDEX.pulled),
    slides: fitted(PUMP_HOLDS.left, pumpGun.sockets.forend), pumpShell: fitted(PUMP_HOLDS.shell, pumpGun.sockets.shell),
    // the rifle's stock is as thick as the pump's wood where the hands go
    rifle: fitted(PUMP_HOLDS.right, rifle.sockets.gun), rifleAlong: fitted(PUMP_HOLDS.right, rifle.sockets.gun, PUMP_INDEX.along), riflePulled: fitted(PUMP_HOLDS.right, rifle.sockets.gun, PUMP_INDEX.pulled),
    under: fitted(PUMP_HOLDS.left, rifle.sockets.gun), round: fitted(SHOTGUN.shell, rifle.sockets.round), bolt: { grip: BOLT_GRIP, socket: rifle.sockets.bolt },
  };
  const rootInverse = new THREE.Matrix4();

  // The arms hang from your shoulders, in the view's own terms: shoulder, elbow and wrist, each bone a fixed length.
  const /** How far a wrist bends (radians): the elbow comes round for the rest. */ BENDS = 0.6;
  const tube = (from: number, to: number, folds: number) => new THREE.LatheGeometry(Array.from({ length: 48 }, (_, i) => {
    const t = i / 47, wrinkle = Math.sin(t * Math.PI * folds + Math.sin(t * 9) * 1.3) * 0.0016 * Math.sin(t * Math.PI) ** 0.5;
    return new THREE.Vector2(from + (to - from) * t ** 0.8 + wrinkle, t);
  }), 28);
  const rightArm = createArm('Right arm', 1, sleeve, horn), leftArm = createArm('Left arm', -1, sleeve, horn), rightWrist = new THREE.Vector3(), leftWrist = new THREE.Vector3(); viewScene.add(rightArm.object, leftArm.object);
  const reach = new THREE.Vector3(), pole = new THREE.Vector3(), elbow = new THREE.Vector3(), shoulder = new THREE.Vector3(), forearm = new THREE.Vector3();
  const natural = new THREE.Vector3(), knuckle = new THREE.Vector3(), hinge = new THREE.Vector3(), thumbward = new THREE.Vector3(), toHand = new THREE.Quaternion();
  /** Lays an arm from its shoulder to its hand, and bends the hand's glove into it. */
  const syncArm = (arm: typeof rightArm, hand: typeof rightHand, group: THREE.Group, wrist: THREE.Vector3, side: number, out: number, bends = BENDS) => {
    if (!hand.getWrist(wrist) || !hand.getKnuckle(knuckle) || !hand.getSide(thumbward)) return;
    group.updateMatrix(); for (const v of [wrist, knuckle]) v.applyMatrix4(group.matrix).applyMatrix4(root.matrix); toHand.copy(root.quaternion).multiply(group.quaternion); thumbward.applyQuaternion(toHand);
    shoulder.set(side * 0.19, -0.27, 0.1); reach.copy(wrist).sub(shoulder);
    const far = UPPER + FORE - 0.012, long = reach.length();
    if (long > far) shoulder.addScaledVector(reach, 1 - far / long); // you lean into a long reach
    const d = Math.min(long, far), along = (UPPER ** 2 - FORE ** 2 + d * d) / (2 * d), off = Math.sqrt(Math.max(0, UPPER ** 2 - along ** 2));
    reach.normalize(); pole.set(side * out, -1, 0.1).addScaledVector(reach, -pole.dot(reach)).normalize();
    elbow.copy(shoulder).addScaledVector(reach, along).addScaledVector(pole, off);
    forearm.copy(elbow).sub(wrist).normalize();
    // a wrist only bends so far: past that the elbow comes round to follow the hand
    natural.copy(wrist).sub(knuckle).normalize(); const bent = forearm.angleTo(natural);
    if (bent > bends) { hinge.copy(forearm).cross(natural).normalize(); forearm.applyAxisAngle(hinge, bent - bends); if (forearm.y > -0.2) forearm.setY(-0.2).normalize(); elbow.copy(wrist).addScaledVector(forearm, FORE); }
    arm.object.userData.bend = forearm.angleTo(natural); arm.pose(wrist, elbow, shoulder, thumbward); hand.bendWrist(forearm.applyQuaternion(toHand.invert()));
  };
  // what goes on a wound: the roll in your hand, and the wrap it leaves
  const linen = new THREE.MeshStandardMaterial({ color: 0xd9d3c4, roughness: 0.95, bumpMap: grain, bumpScale: 0.0004 });
  const roll = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.05, 20), linen), wrap = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.054, 1, 28), linen);
  roll.position.set(0.012, -0.034, -0.03); roll.rotation.z = Math.PI / 2; leftHand.add(roll); wrap.rotation.x = Math.PI / 2; rightArm.fore.add(wrap);

  // Muzzle flash: a soft glowing burst, shown for a moment after each shot.
  const flashMaterial = new THREE.SpriteMaterial({
    map: flashTexture(),
    // Brighter than white, so the glow pass spreads it.
    color: new THREE.Color(2.4, 2.0, 1.5),
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    transparent: true,
  });
  const flash = new THREE.Sprite(flashMaterial);
  flash.visible = false;
  flash.position.z = -0.012;
  const muzzle = new THREE.Object3D(); muzzle.add(flash); nine.muzzle.add(muzzle);

  viewScene.traverse((object) => { if (object instanceof THREE.Mesh) { object.castShadow = false; object.receiveShadow = true; object.frustumCulled = false; } });

  // The empty magazine that falls out at the start of a reload.
  // your right leg, for a kick: jeans and a work boot, bent at the knee like the arms at the elbow
  const THIGH = 0.46, SHIN = 0.44, denim = new THREE.MeshStandardMaterial({ color: '#3b3f45', roughness: 0.97, bumpMap: textile, bumpScale: 0.0008 }), hide = new THREE.MeshStandardMaterial({ color: '#4d3423', roughness: 0.82, bumpMap: gloveMap, bumpScale: 0.0003 }), rubber = new THREE.MeshStandardMaterial({ color: '#1c1a18', roughness: 0.95 });
  const leg = new THREE.Group(), shin = new THREE.Group(), thigh = new THREE.Group(); leg.name = 'Kicking leg'; leg.visible = false; leg.add(shin, thigh); viewScene.add(leg);
  { // each part hangs from its lower end and runs along z; the toes point along the shin's y
    const part = (to: THREE.Group, g: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); to.add(o); return o; }, along = (g: THREE.BufferGeometry) => g.rotateX(Math.PI / 2);
    part(shin, along(tube(0.078, 0.092, 9).scale(1, SHIN - 0.1, 1)), denim, 0, 0, 0.1); part(shin, new THREE.SphereGeometry(0.092, 24, 16), denim, 0, 0, SHIN); part(thigh, along(tube(0.092, 0.115, 6).scale(1, THIGH, 1)), denim, 0, 0, 0);
    part(shin, along(new THREE.CylinderGeometry(0.072, 0.062, 0.13, 24)), hide, 0, 0, 0.075); part(shin, along(new THREE.TorusGeometry(0.07, 0.008, 8, 28).rotateX(Math.PI / 2)), hide, 0, 0, 0.138);
    part(shin, new RoundedBoxGeometry(0.118, 0.29, 0.09, 5, 0.04), hide, 0, 0.065, -0.012); part(shin, new RoundedBoxGeometry(0.124, 0.305, 0.03, 3, 0.012), rubber, 0, 0.066, -0.05);
    for (let i = 0; i < 4; i++) part(shin, new THREE.BoxGeometry(0.074, 0.007, 0.007), rubber, 0, 0.074 + i * 0.024, 0.033);
  }
  const hip = new THREE.Vector3(), sole = new THREE.Vector3(), knee = new THREE.Vector3(), legWay = new THREE.Vector3(), legSide = new THREE.Vector3(), legUp = new THREE.Vector3(), basis = new THREE.Matrix4();
  const kicking = (k: number | null) => {
    const { up, out } = kickAt(k); leg.visible = up > 0.01; if (!leg.visible) return;
    hip.set(0.11, -0.72, 0.12); sole.set(0.1 - 0.06 * out, -1.25 + 0.62 * up + 0.36 * out, -0.34 - 0.46 * out); legWay.copy(sole).sub(hip);
    const most = THIGH + SHIN - 0.02, long = legWay.length(); if (long > most) hip.addScaledVector(legWay, 1 - most / long); // you lean back into it
    const d = Math.min(most, long), a = (THIGH ** 2 - SHIN ** 2 + d * d) / (2 * d), bend = Math.sqrt(Math.max(0, THIGH ** 2 - a * a)); legWay.normalize(); legUp.set(0.1, 1, -0.5); legUp.addScaledVector(legWay, -legUp.dot(legWay)).normalize(); knee.copy(hip).addScaledVector(legWay, a).addScaledVector(legUp, bend);
    const lay_ = (g: THREE.Group, from: THREE.Vector3, to: THREE.Vector3) => { legWay.copy(to).sub(from).normalize(); legSide.set(0, 1, -0.35).cross(legWay).normalize(); legUp.copy(legWay).cross(legSide); g.position.copy(from); g.quaternion.setFromRotationMatrix(basis.makeBasis(legSide, legUp, legWay)); };
    lay_(shin, sole, knee); lay_(thigh, knee, hip);
  };
  const droppedMagazine = magazine.clone();
  droppedMagazine.visible = false;
  viewScene.add(droppedMagazine); dresser.also('pistol', droppedMagazine); magazine.pivot = new THREE.Vector3(0, -0.0845, -0.001); // parts: two taped together turn over round their middle
  const droppedVelocity = new THREE.Vector3();
  const local = new THREE.Matrix4();

  let seenShots = 0, sinceShot = 9, feeding = 0, ready = 0, rear = 0, heldGun: HeldId = 'pistol', swapDip = 0, flashLeft = 0, slideKick = 0, triggerPull = 0, wasReloading = false, reloadWasEmpty = false;
  let aimProgress = 0, aim = 0, bobPhase = 0, sprint = 0, tucked = 0, hung = 0, crawl = 0, rise = 0, time = 0, swayYaw = 0, swayPitch = 0, lastYaw: number | null = null, lastPitch = 0, recoil = 0, recoilVelocity = 0, lastHeight = 0, fall = 0, landing = 0;
  const swings = new Swings(), line = { ...SIGHT_LINE };
  const basePosition = new THREE.Vector3(), aimed = new THREE.Vector3(), readyAt = new THREE.Vector3();
  /** How far the muzzle tips up when it is at your eye: only under its own sights. */
  const tipOf = (id: GunId) => (line[id] === SIGHT_LINE[id] ? TIP[id] : 0);
  /** Where the gun's origin goes so that its sight line runs through the middle of the view. */
  const aimAt_ = (id: GunId) => { const t = tipOf(id); return aimed.set(0, -(line[id] * Math.cos(t) + FRONT[id] * Math.sin(t)) * SCALE, -AIM_OUT[id]); };
  // the free hands: where each is carried (in the view's terms), and how much it is each kind of hand
  const FREE = { loose: HAND_LOOSE, fist: HAND_FIST, flat: HAND_FLAT, pinch: HAND_PINCH }, kinds = Object.keys(FREE) as (keyof typeof FREE)[], RIGHT_FLAT = mirrored(HAND_FLAT);
  const much = { loose: 1, fist: 0, flat: 0, pinch: 0 }, freeAt = new THREE.Vector3(-0.2, -0.4, -0.3), freeTurn = new THREE.Vector3(), wantAt = new THREE.Vector3(), wantTurn = new THREE.Vector3(), turned = new THREE.Euler(), carried = new THREE.Matrix4(), spin = new THREE.Quaternion(), ones = new THREE.Vector3(1, 1, 1), tipped = new THREE.Quaternion(), xAxis = new THREE.Vector3(1, 0, 0);
  /** Puts a hand's holder at a place and turn in the view. Hands are drawn at the gun's scale. */
  const carry = (group: THREE.Group, at: THREE.Vector3, turn: THREE.Vector3, level: number) => {
    tipped.setFromAxisAngle(xAxis, -level); spin.setFromEuler(turned.set(turn.x, turn.y, turn.z, 'YXZ')).premultiply(tipped);
    carried.compose(at.clone().applyQuaternion(tipped), spin, ones.setScalar(SCALE)).premultiply(viewScene.matrixWorld).premultiply(rootInverse).decompose(group.position, group.quaternion, group.scale);
  };
  // what the left hand can hold. The hand goes where the thing is, and its fingers close round it
  /** A bowl that shows what went into it, made the first time it is in the hand. */
  let make_: (id: ItemId, mix: string) => Prop | null = () => null; const plain_ = new Set<string>(), bowled = (id: ItemId, mix: string | undefined): string | null => { if (!mix) return null; const key = `${id} ${mix}`; if (props.has(key)) return key; if (plain_.has(key)) return null; const p = make_(id, mix); if (!p) { plain_.add(key); return null; } p.object.visible = false; p.object.traverse((m) => { m.frustumCulled = false; if (m instanceof THREE.Mesh) { m.castShadow = false; m.receiveShadow = true; } }); props.set(key, p); return key; };
  const props = new Map<string, Prop>(), propTurn = new THREE.Euler(0, 0, 0, 'XYZ'), propAt = new THREE.Vector3(), propUp = new THREE.Vector3(); const phoneAt = { x: 0, y: 0, z: -0.2 }; let gunLights: THREE.Object3D[] = [], last = '', eating = '', serving = 0, lamp = 0, bite = { up: 0, over: 0, left: 1 };
  const lay = (p: Prop, at: THREE.Vector3) => { carried.compose(at, spin.setFromEuler(propTurn), ones.setScalar(SCALE)).premultiply(viewScene.matrixWorld).premultiply(rootInverse).decompose(p.object.position, p.object.quaternion, p.object.scale); p.object.updateMatrixWorld(true); };
  let off = 0, guard = 0, idle = 0, rest = 0, firm = 0, points = 0, climbing = 0, searching = 0, carving = 0, mending = 0, pill = 0, look = 0, stepped = 0, jumped = 0, deeds = 0, showing = 0, shown_ = '', both = 0, swinging = 0, strafe = 0; const was = { x: NaN, z: NaN };

  return {
    object: viewScene,
    ready: Promise.all([rightHand.ready, supportHand.ready]).then(() => {}),
    update(held, wall, camera, frameSeconds, wary = false) {
      viewScene.position.copy(camera.position); viewScene.quaternion.copy(camera.quaternion);
      const shotgunHeld = held.gun === 'shotgun', pumpHeld = held.gun === 'pump', rifleHeld = held.gun === 'rifle', /** Loaded one at a time, and carried across you at a run. */ onebyone = pumpHeld || rifleHeld, long = twoHands(held.gun), mine_: GunId = isGun(held.gun) ? held.gun : 'pistol', blade = isGun(held.gun) ? null : held.gun, cutting = held.use?.what === 'cut', knife = blade !== null && !isHafted(blade) && !cutting;
      if (held.gun !== heldGun) {
        heldGun = held.gun; swapDip = 1;
        (shotgunHeld ? shotgun : pumpHeld ? pumpGun : rifleHeld ? rifle : nine).muzzle.add(muzzle);
      }
      const worn = dresser.wear(held.gun, held.parts); muzzle.position.z = -worn.out; if (isGun(held.gun)) line[held.gun] = worn.line ?? SIGHT_LINE[held.gun]; // parts: a muffler is longer, and the flash and the smoke start there; a dot sight brings its own sight line
      swapDip *= Math.exp(-frameSeconds * 8);
      time += frameSeconds;
      if (held.shots !== seenShots) {
        seenShots = held.shots;
        recoilVelocity += shotgunHeld ? 6 : pumpHeld ? 5.2 : rifleHeld ? 5.6 : 2.2;
        slideKick = triggerPull = 1; sinceShot = 0;
        flashLeft = FLASH_SECONDS;
        flashMaterial.rotation = Math.random() * Math.PI * 2;
        flash.scale.setScalar(FLASH_SIZE * (shotgunHeld ? 1.6 : pumpHeld ? 1.35 : rifleHeld ? 1.2 : 1) * (0.8 + Math.random() * 0.5));
        flash.scale.multiplyScalar(Math.sqrt(worn.flash)); // parts
      }
      // Integrate a damped spring in short steps so 30 Hz and 144 Hz settle alike.
      for (let elapsed = 0; elapsed < frameSeconds;) {
        const dt = Math.min(1 / 120, frameSeconds - elapsed); elapsed += dt;
        recoilVelocity += (-240 * recoil - 24 * recoilVelocity) * dt;
        recoil += recoilVelocity * dt;
      }
      if (!held.grounded) fall = Math.min(fall, (held.y - lastHeight) / Math.max(frameSeconds, 1e-3));
      else { if (fall < -1.5) landing = Math.min(0.025, -fall * 0.003); fall = 0; }
      lastHeight = held.y;
      landing *= Math.exp(-frameSeconds * 12);
      flash.visible = flashLeft > 0; flashLeft = Math.max(0, flashLeft - frameSeconds); // asked before the time is taken off, or a slow frame never shows the flash
      slideKick = Math.max(0, slideKick - frameSeconds * 14);
      triggerPull = Math.max(0, triggerPull - frameSeconds * 9); sinceShot += frameSeconds;

      // The gun lags behind when you turn, then settles.
      if (lastYaw !== null) {
        const lag = blade ? 0.09 : 0.03, share = blade ? 0.6 : 0.3; // a gun hardly: it goes where you look
        swayYaw = clamp(swayYaw - angleDelta(held.yaw, lastYaw) * share, -lag, lag);
        swayPitch = clamp(swayPitch - (held.pitch - lastPitch) * share, -lag, lag);
      }
      lastYaw = held.yaw;
      lastPitch = held.pitch;
      const settle = Math.exp(-frameSeconds * 9);
      swayYaw *= settle;
      swayPitch *= settle;

      const speed = held.grounded ? held.speed : 0, walking = Math.min(1, speed / WALKING);
      const toward = (v: number, to: number, rate: number) => v + (to - v) * (1 - Math.exp(-frameSeconds * rate));
      const what = held.use?.what, k = held.use?.k ?? 0, busy = held.reload !== null || held.bash !== null || held.aiming || held.use !== null || !!held.deed || held.climbing !== null;
      { const runs = held.running && held.reload === null && held.bash === null; sprint = toward(sprint, runs ? 1 : 0, runs ? 10 : 16); }
      tucked = toward(tucked, held.bash === null ? wall : 0, 12);
      hung = toward(hung, held.climbing !== null || held.down ? 1 : 0, 14);
      crawl = toward(crawl, held.prone * Math.min(1, held.speed), 8);
      rise = toward(rise, held.grounded || held.climbing !== null ? 0 : clamp(fall * 0.006, -0.05, 0.04), 10); // the gun floats up as you drop
      // a hit: drawn back, thrown forward, and home again
      guard = toward(guard, held.guard && held.bash === null ? 1 : 0, 20);
      const [hx, hy, hz, hPitch, hYaw, hRoll] = swingAt(held.gun, held.bash, swings.see(held.bash), held.off).map((v, i) => v + (knife ? GUARDED_KNIFE : GUARDED)[i] * guard), out = held.off === 'shove' ? shoveAt(held.bash) : 0, striking = (held.bash !== null || !!held.guard) && !long;
      // left alone, the finger comes off the trigger, and a blade sinks; now and then you look the blade over. A gun never leaves the dot by itself
      firm = toward(firm, wary && !blade ? 1 : 0, wary ? 11 : 3);
      idle = busy || sinceShot < 0.9 || held.rack !== undefined || held.running || !held.grounded || swapDip > 0.3 ? 0 : idle + frameSeconds;
      rest = toward(rest, idle > 3.5 ? 1 : 0, idle > 3.5 ? 2.2 : 14);
      const turnOver = blade && idle > 11 && speed < 0.3 ? (idle - 11) % 16 : 9;
      const fitting = what === 'fit' || what === 'bench'; look = toward(look, turnOver < 2.6 || fitting ? 1 : 0, 5); // parts: held out and turned over while you work on it
      climbing = toward(climbing, held.climbing !== null ? 1 : 0, 18); const deed = held.climbing === null && held.bash === null && !held.aiming ? held.deed : undefined, reach_ = deed && reachAt(deed.how, deed.k, held.to && handTo(held.to, camera)); searching = toward(searching, deed ? doing(deed.how).aside : 0, 11); deeds = toward(deeds, deed ? 1 : 0, deed ? 24 : 14);
      const item_ = deed?.how === 'phone' ? 'phone' : deed?.item, thing = item_ && reach_!.shows && props.has(item_) ? item_ : ''; if (thing) { shown_ = deed!.how === 'pour' && props.has(`open ${thing}`) ? `open ${thing}` : thing; } showing = toward(showing, thing ? 1 : 0, 26);
      both = toward(both, held.rod || (held.wood && held.bash !== null) || /* too heavy for one hand, unless that hand has something else to do */ (blade === 'fireaxe' && !held.deed && !held.off && !held.use && held.climbing === null && lamp < 0.05 && (held.bash !== null || sprint < 0.35)) ? 1 : 0, 20); swinging = toward(swinging, held.bash !== null || held.guard ? 1 : 0, 16);
      { const dx = held.x - was.x, dz = held.z - was.z, side = Math.hypot(dx, dz) < 1 && frameSeconds > 0 ? (dx * Math.cos(held.yaw) - dz * Math.sin(held.yaw)) / frameSeconds : 0; strafe = toward(strafe, clamp((side || 0) / WALKING, -1, 1), 7); was.x = held.x; was.z = held.z; } // it leans into a step to the side
      carving = toward(carving, cutting ? 1 : 0, 9); mending = toward(mending, what === 'bandage' ? 1 : 0, 10); pill = toward(pill, what === 'pills' || what === 'eat' || what === 'drink' ? 1 : 0, 11);
      const meal = held.use?.item ? MEALS[held.use.item] : undefined, lit = lightIn(held);
      if (meal && props.has(held.use!.item!)) { eating = held.use!.item!; last = props.has(`open ${eating}`) ? `open ${eating}` : bowled(held.use!.item!, held.use!.mix) ?? eating; bite = motion(meal.way, k); }
      serving = toward(serving, meal ? 1 : 0, meal ? 16 : 12); lamp = toward(lamp, lit === 'hand' ? 1 : 0, lit === 'hand' ? 10 : 18); for (const g of gunLights) g.visible = lit === 'gun';
      jumped = toward(jumped, held.grounded || held.climbing !== null ? 0 : 1, 9);
      bobPhase += speed * frameSeconds * 1.5; stepped += (speed * frameSeconds * Math.PI) / (held.running ? RUN_STEP : 0.92); // in step with your feet
      const bobX = Math.sin(bobPhase) * (0.006 + 0.012 * crawl) * walking, bobY = Math.cos(bobPhase * 2) * (0.004 + 0.006 * sprint) * walking, breathing = Math.sin(time * 1.7) * 0.0015;

      // Reload: the empty magazine falls away, the left hand brings up a fresh one and seats it
      // with a push, then lets go, and the slide is released if the gun was empty.
      const reloading = held.reload !== null, progress = held.reload ?? 0; feeding = toward(feeding, onebyone && reloading ? 1 : 0, reloading ? (rifleHeld ? 6 : 9) : rifleHeld ? 8 : 11); const tilt = onebyone ? feeding : Math.sin(progress * Math.PI), racked = held.rack === undefined ? 0 : pumpHeld ? pumped(held.rack) : rifleHeld ? bolted(held.rack).back : 0, atBolt = rifleHeld && held.rack !== undefined ? bolted(held.rack).hand : 0; // a pump stays turned over from the first shell to the last
      const stage = (from: number, to: number) => smooth(clamp((progress - from) / (to - from), 0, 1));

      if (reloading && !wasReloading && long) reloadWasEmpty = false;
      if (reloading && !wasReloading && !long) {
        reloadWasEmpty = held.ammo === 0;
        viewScene.updateWorldMatrix(true, true);
        local.copy(viewScene.matrixWorld).invert().multiply(magazine.matrixWorld).decompose(droppedMagazine.position, droppedMagazine.quaternion, droppedMagazine.scale);
        droppedVelocity.set(-0.12, -0.5, 0.06);
        droppedMagazine.visible = !worn.pair; // parts: two taped together are turned over, not dropped
      }
      wasReloading = reloading;
      if (droppedMagazine.visible) {
        droppedVelocity.y -= 7 * frameSeconds;
        droppedMagazine.position.addScaledVector(droppedVelocity, frameSeconds);
        droppedMagazine.rotation.x += 2.2 * frameSeconds;
        droppedMagazine.rotation.z += 1.3 * frameSeconds;
        if (droppedMagazine.position.y < -1.5) droppedMagazine.visible = false;
      }

      // The gun jolts up a little as the magazine is pushed home.
      const seat = onebyone ? (reloading ? stage(0.82, 0.92) * (1 - stage(0.92, 1)) * 0.6 : 0) : stage(0.64, 0.68) * (1 - stage(0.68, 0.74));

      // An empty gun keeps the slide locked back until the reload is nearly done.
      const slideLocked = !blade && held.ammo === 0 && !(reloading && progress > 0.82);
      if (!long) nine.pose(Math.max(slideKick, slideLocked ? 1 : 0), triggerPull, slideKick > 0.6 ? 1 : 0);

      // Raising the gun to the eye. It also steadies the bob, sway, and recoil.
      const aimStep = frameSeconds / AIM_SECONDS / worn.slow; // parts
      aimProgress = clamp(aimProgress + (held.aiming ? aimStep : -aimStep), 0, 1);
      aim = smooth(aimProgress);
      const loose = 1 - aim * 0.8;
      basePosition.copy(blade ? (cutting && !isHafted(blade) ? CARVES : BLADE_POSITION[blade]) : REST_AT[mine_]);
      // a narrower view brings everything closer: hold the gun further out by as much
      const loading = onebyone ? feeding : reloading ? smooth(clamp(progress * 6, 0, 1)) * smooth(clamp((1 - progress) * 6, 0, 1)) : 0, out_ = blade ? 0 : Math.max(loading, mending, look) * (1 - aim), place = OUT[mine_], load = LOADING[mine_];
      // ready: near the middle, and turned so that the barrel meets the dot. Whatever else your hands do has the gun where that needs it
      const lens = Math.tan((LENS * Math.PI) / 360) / Math.tan((camera.fov * Math.PI) / 360), up_ = blade ? 0 : 1 - Math.min(1, Math.max(loading, mending, look, sprint, hung, climbing, deeds, searching, pill, serving, carving, swinging, tucked, swapDip)); points = up_;
      if (up_ > 0) basePosition.lerp(readyAt.set(...heldAt(mine_, firm)), up_);
      const line_ = pointed(basePosition.x, basePosition.y, basePosition.z * lens, BARREL[mine_] * SCALE), usual = long ? SHOTGUN_YAW : REST_YAW, pitch_ = REST_PITCH + (line_.pitch - REST_PITCH) * up_, yaw_ = usual + (line_.yaw - usual) * up_;
      basePosition.lerp(aimAt_(mine_), aim);
      if (out_) basePosition.x += place[0] * out_, basePosition.y += place[1] * out_, basePosition.z += place[2] * out_;
      if (blade && isHafted(blade)) basePosition.x += HATCHET_OUT[0] * (1 - swinging), basePosition.y += HATCHET_OUT[1] * (1 - swinging);
      const leans = blade && isHafted(blade) ? (1 - swinging) * (1 - 0.6 * sprint) : 0, cant = (0.07 * held.crouched - 0.05 * strafe) * loose * (1 - sprint);
      basePosition.z *= lens;

      // at a run the arms swing from the hip, one up as the other goes back, so you see one hand at a time; a long gun swings less
      const saw = carving * Math.sin(k * 34), turned_ = knife ? 1 - 0.65 * sprint : 0;
      const pump = Math.sin(stepped), dash = onebyone ? 0 : sprint, across = onebyone ? sprint : 0 /* a pump or a rifle goes across your chest, in both hands */, fore = ((1 - pump) / 2) ** 1.6, back = 1 - fore, other = ((1 + pump) / 2) ** 1.6, heft = long ? 0.6 : 1, peek = glimpse(stepped), /** Out of the picture, but for a glimpse now and then (m). */ under = 0.27 * (1 - 0.75 * peek.right), low = blade ? rest * (1 - look) : 0, wound = Math.max(mending, pill * 0.6);
      root.position.set(
        basePosition.x + bobX * loose - strafe * 0.008 * loose - tilt * 0.03 - across * (0.06 - 0.022 * pump) + tucked * 0.02 + hx + dash * (0.05 + back * 0.1) + searching * 0.1 - mending * 0.1 + pill * 0.05 - look * (knife ? 0.04 : 0.07) + swapDip * 0.08 - carving * 0.01 + saw * 0.03,
        basePosition.y + mending * 0.16 + searching * 0.03 + (bobY + breathing) * loose - landing + tilt * 0.03 + seat * 0.012 - tucked * 0.05 - hung * 0.45 - crawl * 0.03 - swapDip * 0.3 - rise + hy
          - dash * ((knife ? -0.06 : blade ? 0.1 : 0.05) + back * (knife ? 0.3 : 0.36) * heft + under) - across * (0.34 - 0.19 * peek.right * fore) - searching * 0.12 - mending * 0.045 - pill * 0.12 - low * (knife ? 0.025 : 0.05) + look * (knife ? 0.09 : 0.03) + jumped * 0.02 - carving * 0.035 - atBolt * 0.035 * aim /* down out of your eye while you work the bolt */,
        basePosition.z + racked * 0.014 + across * 0.05 + recoil * 0.25 * (1 - aim * 0.5) + tucked * 0.2 + hz + dash * (0.05 + back * 0.24 * heft) + mending * 0.02 + look * 0.03 - carving * 0.07 - saw * 0.012,
      );
      root.rotation.set(
        pitch_ + (tipOf(mine_) - pitch_) * aim + racked * 0.035 * loose + across * (0.16 + 0.03 * Math.cos(stepped * 2)) + swayPitch * loose + recoil * 0.75 * (1 - aim * 0.6) + tilt * load[0] + tucked * 0.55 - hung * 0.6 + hPitch + dash * ((blade ? -0.1 : 0.42) - back * 0.95 * heft) - searching * 0.5 - wound * 0.1 - low * (knife ? 0.12 : 0.38) + look * (knife ? 0.4 : 0.32) + jumped * 0.1 - swapDip * 0.9 + KNIFE_TURN[0] * turned_ + HATCHET_TURN[0] * leans - carving * 0.15,
        (yaw_ + (blade ? 0.06 : place[3] * out_)) * (1 - aim) + tilt * load[1] + across * (0.72 + 0.05 * pump) + swayYaw * loose + tucked * 0.25 + hYaw + dash * (0.1 + fore * 0.3) + mending * 0.95 + low * 0.22 + look * (knife ? -0.2 : 0.95) - searching * 0.25 + KNIFE_TURN[1] * turned_ + HATCHET_TURN[1] * leans - carving * 0.12,
        tilt * load[2] - across * (0.3 - 0.05 * pump) + Math.sin(bobPhase) * walking * 0.012 * loose + tucked * 0.12 + hRoll + crawl * 0.12 + dash * (0.16 * fore - 0.1) + mending * 0.5 + low * 0.06 - look * (knife ? 0.35 : 0.4) + (rifleHeld ? atBolt * 0.1 : -racked * 0.07) * loose + swapDip * 0.4 + KNIFE_TURN[2] * turned_ + HATCHET_TURN[2] * leans - cant + carving * 1.8 + saw * 0.06,
      );

      if (held.rod) { root.position.set(ROD.at[0] + bobX * 0.4, ROD.at[1] + breathing - 0.3 * swapDip, ROD.at[2]); root.rotation.set(ROD.turn[0], ROD.turn[1], ROD.turn[2], 'YXZ'); } else root.rotation.order = 'XYZ';

      // 0 to 1: how far the left hand is off the gun
      const planted = crawl * (held.aiming ? 0 : 1), away = blade || striking ? 1 - both : reloading ? 0 : held.aiming ? (lamp > 0.05 ? 1 : 0) : Math.max(dash, planted, climbing, deeds, mending, pill, serving > 0.1 ? 1 : 0, lamp > 0.05 ? 1 : 0, look * (long ? 0 : 1), swapDip > 0.35 ? 1 : 0, long || held.rod ? 0 : 1 - firm /* relaxed, one hand is enough for a pistol */);
      off = away > off ? Math.max(away, toward(off, away, 16)) : toward(off, away, reloading ? 30 : 13);
      const kind: keyof typeof FREE = reach_ ? reach_.grip : climbing > 0.4 || planted > 0.4 ? 'flat' : mending > 0.4 || pill > 0.4 || carving > 0.4 ? 'pinch' : held.off === 'shove' && held.bash !== null ? 'flat' : dash > 0.4 || striking ? 'fist' : 'loose';
      for (const id of kinds) much[id] = toward(much[id], id === kind ? 1 : 0, 14);
      // where it goes: turned as pitch, yaw and roll from palm down, fingers ahead
      let level = 0;
      if (held.climbing !== null) { // both palms on the ledge, then pushed down past your chest as you come up
        const up = smooth(clamp(held.climbing / 0.22, 0, 1)), press = smooth(clamp((held.climbing - 0.25) / 0.65, 0, 1));
        wantAt.set(-0.17, -0.4 + 0.36 * up - 0.24 * press, -0.4 + 0.08 * press); wantTurn.set(0.5 - 0.5 * press, -0.12 - 0.35 * press, 0); level = held.pitch;
      } else if (reach_) wantAt.set(...reach_.at), wantTurn.set(...reach_.turn);
      else if (cutting) wantAt.set(-0.2 + 0.008 * Math.sin(k * 11), -0.23 - 0.01 * Math.sin(k * 17), -0.42), wantTurn.set(-0.2, -0.45, 0.2); // it holds the hide taut
      else if (what === 'bandage') { // round and round the other forearm
        const a = k * Math.PI * 2 * 3.5 + 1.2; forearm.set(0, 0, 0.115).applyQuaternion(rightArm.fore.quaternion).add(rightArm.fore.position);
        wantAt.set(forearm.x - 0.085 - 0.015 * Math.cos(a), forearm.y + 0.025 + 0.05 * Math.sin(a), forearm.z - 0.03 + 0.035 * Math.cos(a)); wantTurn.set(0.1 - 0.35 * Math.sin(a), -0.75, 0.3 + 0.5 * Math.cos(a));
      } else if (what === 'pills') { const lift = smooth(clamp(k / 0.4, 0, 1)) * (1 - smooth(clamp((k - 0.68) / 0.3, 0, 1))); wantAt.set(-0.16 + 0.13 * lift, -0.34 + 0.23 * lift, -0.32 + 0.1 * lift); wantTurn.set(0.9 + 0.6 * lift, -0.5 - 0.3 * lift, 1.4 * lift); }
      else if (held.off === 'shove' && held.bash !== null) { const o = Math.max(0, out), b = Math.max(0, -out); wantAt.set(-0.2 + 0.13 * o, -0.36 + 0.24 * o + 0.06 * b, -0.3 - 0.3 * o + 0.12 * b); wantTurn.set(0.4 + 0.95 * o, -0.2, 0.5 - 0.4 * o); }
      else if (striking) wantAt.set(-0.24, -0.44, -0.26), wantTurn.set(0.5, -0.3, 0.9); // the other hand has nothing to do in it
      else if (planted > 0.3) { const a = stepped * 0.9; wantAt.set(-0.19, -0.24 + 0.07 * Math.max(0, Math.cos(a)), -0.4 - 0.11 * Math.sin(a)); wantTurn.set(0.1, -0.2, 0.1); }
      else if (dash > 0.3) wantAt.set(-0.26 + 0.11 * other, -0.54 + (0.14 + 0.28 * peek.left) * other, -0.14 - 0.28 * other), wantTurn.set(0.2 + 0.85 * other, -0.15 - 0.3 * other, 1.25);
      else if (fitting) { const a = k * (what === 'bench' ? 34 : 26); wantAt.set(-0.12 + 0.012 * Math.sin(a), -0.17 + 0.008 * Math.sin(a * 1.7), -0.42 + 0.02 * Math.cos(a)); wantTurn.set(0.3 + 0.1 * Math.sin(a), -0.75, 0.9 + 0.35 * Math.sin(a)); } // parts
      else if (look > 0.3) wantAt.set(-0.21, -0.27, -0.33), wantTurn.set(0.35, -0.3, 0.9);
      else wantAt.set(-0.2, -0.4, -0.28), wantTurn.set(0.3, -0.2, 0.7);
      const catching = 1 - Math.exp(-frameSeconds * (held.off || reach_ ? 45 : 20)); freeAt.lerp(wantAt, catching); freeTurn.lerp(wantTurn, catching);
      if (off < 0.02) { freeAt.copy(wantAt); freeTurn.copy(wantTurn); }
      const stowed = held.climbing !== null && hung > 0.8;
      pistol.visible = !long && !blade && !stowed; shotgun.root.visible = shotgunHeld && !stowed; pumpGun.root.visible = pumpHeld && !stowed; rifle.root.visible = rifleHeld && !stowed;
      for (const id of Object.keys(blades) as MeleeId[]) { const { object, careful } = blades[id], mine = id === blade && !stowed; object.visible = mine && !held.rod; if (careful && careful.object !== object) careful.object.visible = mine && cutting; }
      roll.visible = mending > 0.2 && off > 0.4; wrap.visible = mending > 0.2 && k > 0.12; wrap.scale.y = 0.02 + 0.09 * k; wrap.position.z = 0.115;

      rightGroup.position.set(0, 0, 0); rightGroup.quaternion.identity(); rightGroup.scale.set(1, 1, 1);
      const inHand = blade ? (cutting && blades[blade].careful) || blades[blade] : { object: shotgunHeld ? shotgun.root : pumpHeld ? pumpGun.root : rifleHeld ? rifle.root : pistol, hold: shotgunHeld ? holds.shotgun : pumpHeld ? holds.pump : rifleHeld ? holds.rifle : holds.pistol };
      // the trigger finger lies along the gun until you aim or fire; the second barrel has a trigger of its own
      const meant = held.aiming || sinceShot < 0.9; ready = toward(ready, meant && !reloading && held.bash === null ? 1 : 0, meant ? 20 : 8); rear = toward(rear, held.ammo < 2 && triggerPull < 0.3 ? 1 : 0, 16);
      const onBolt = rifleHeld ? rifle.update(held.rack ?? null, held.reload, feeding, triggerPull) : 0;
      rightHand.holdWeapon(inHand.object, held.rod ? blades.hatchet.rod!.right : inHand.hold);
      rightHand.regrip(blade ? [] : pumpHeld ? [[holds.pumpAlong, 1 - ready], [holds.pumpPulled, triggerPull]] : rifleHeld ? [[holds.rifleAlong, 1 - ready], [holds.riflePulled, triggerPull]] : shotgunHeld ? [[holds.second, rear], [holds.shotgunAlong, 1 - ready], [held.ammo ? holds.shotgunPulled : holds.secondPulled, triggerPull]] : [[holds.pistolAlong, 1 - ready], [holds.pistolPulled, triggerPull]], rifleHeld ? [holds.bolt, onBolt] : undefined);
      root.updateMatrix(); viewScene.updateWorldMatrix(true, true);
      rootInverse.copy(root.matrixWorld).invert();
      if (stowed) { reach.copy(freeAt).setX(-freeAt.x); pole.set(freeTurn.x, -freeTurn.y, -freeTurn.z); carry(rightGroup, reach, pole, level); rightHand.mix(RIGHT_FLAT, []); }
      // the flashlight, up beside your cheek; and whatever you eat, up from the pack to your mouth
      const inLeft: [HandPose, number][] = [];
      for (const [id, p] of props) { const seen = (p.object.visible = id === 'light' ? lamp > 0.04 : (id === last && serving > 0.04) || (id === shown_ && showing > 0.05 && serving < 0.04)); if (seen !== !!p.object.parent && (seen || time > 1)) seen ? root.add(p.object) : root.remove(p.object); } // what is not in the hand costs nothing; all of it is there while loading, to be drawn once
      const beam = props.get('light');
      if (beam?.object.visible) {
        propTurn.set(0.02 + swayPitch * 0.5, -0.05 + swayYaw * 0.5, 0);
        lay(beam, propAt.set(-0.15 + bobX * 0.7 - 0.03 * dash, -0.145 + bobY + breathing - landing - rise - 0.4 * (1 - lamp) - dash * (0.03 - 0.035 * pump), -0.4 + 0.03 * tucked)); inLeft.push([beam.hold, smooth(clamp(lamp * 1.3, 0, 1))]);
      }
      const food = props.get(last);
      if (food?.object.visible) {
        const { up, over, left } = bite, tip = MEALS[eating as keyof typeof MEALS]!.way === 'tip';
        propTurn.set(0.15 + over * (food.way === 'palm' ? (tip ? 0.75 : 0.5) : tip ? 1.6 : 1.1), 0.5 - 0.25 * over, 0.12 * (1 - over)); propUp.set(0, food.top * SCALE, 0).applyEuler(propTurn);
        if (tip) propAt.set(-0.2 + 0.19 * up, -0.52 + 0.44 * up, -0.36 + 0.23 * up).addScaledVector(propUp, -up);
        else { const held = Math.min(1, up / 0.72), near = clamp((up - 0.72) / 0.28, 0, 1); propAt.set(-0.22 + 0.13 * held + 0.07 * near, -0.5 + 0.355 * held + 0.02 * near, -0.36 + 0.13 * near); }
        if (tip && food.way === 'palm') propAt.z -= 0.13 * up, propAt.y -= 0.05 * up; // a bowl is wide: not into your face
        propAt.y -= 0.3 * (1 - serving);
        { const s = Math.max(left, 0.001), all = food.way === 'round' ? (left ? 1 : 0.001) : s, base = -food.top; food.eaten.scale.set(all, s, all); if (food.way !== 'round') food.eaten.position.set(food.at.x * (1 - s), food.at.y - (food.at.y - base) * s, food.at.z * (1 - s)); } // it goes from the top, or gets smaller where you hold it
        lay(food, propAt); inLeft.push([food.hold, smooth(clamp(serving * 1.2, 0, 1))]);
      }
      const got = serving < 0.04 && showing > 0.05 ? props.get(shown_) : undefined;
      if (got && shown_ === 'phone') { propTurn.set(0, 0, 0); lay(got, propAt.set(phoneAt.x, phoneAt.y, phoneAt.z - (BODY.deep / 2) * SCALE)); inLeft.push([got.hold, 1]); }
      else if (got) { // what you take, fill, pour or put down: the hand goes where the thing is
        propTurn.set(got.tilt[0] - (reach_?.over ?? 0) * (got.way === 'round' && deed?.how === 'pour' ? 1.85 : 1), got.tilt[1], got.tilt[2]); got.eaten.scale.set(1, 1, 1); got.eaten.position.set(0, -got.top, 0); propUp.copy(got.at).applyEuler(propTurn).multiplyScalar(SCALE);
        lay(got, propAt.set(freeAt.x, freeAt.y, freeAt.z - 0.03).sub(propUp)); inLeft.push([got.hold, smooth(clamp(showing, 0, 1))]);
      }
      leftHand.position.set(0, 0, 0); leftHand.quaternion.identity(); leftHand.scale.set(1, 1, 1);
      /** Holding on, or let go as far as `off`. */
      const letGo = (hold: HandPose) => {
        if (off < 0.01) return supportHand.blendPose(hold, hold, 0);
        carry(leftHand, freeAt, freeTurn, level);
        let so = 0; const kinds_ = kinds.map((id): [HandPose, number] => { so += much[id]; return [FREE[id], so > 0 ? much[id] / so : 0]; });
        // the kinds of hand first, one over the other, and then the hold over all of them
        supportHand.mix(kinds_[0][0], [...kinds_.slice(1), [hold, 1 - smooth(clamp(off, 0, 1))], ...inLeft]);
      };
      if (shotgunHeld) {
        magazine.visible = false;
        shotgun.update(held.ammo, progress, reloading, triggerPull, 1 - slideKick);
        // it pulls the barrels down, fetches the shells, puts in one and then the other, and shuts the gun with the wood
        if (reloading) supportHand.mix(holds.forend, [[holds.shells[0], stage(0.21, 0.33)], [holds.shells[1], held.ammo ? 0 : stage(0.5, 0.56)], [holds.forend, stage(0.68, 0.82)]]); else letGo(holds.forend);
      } else if (pumpHeld) {
        magazine.visible = false;
        pumpGun.update(held.rack ?? null, held.reload, triggerPull);
        // shell after shell from your belt; then back to the wood, and back and forward with it
        if (feeding > 0.02 && off < 0.02) supportHand.mix(holds.slides, [[holds.pumpShell, smooth(clamp(feeding * 1.25, 0, 1))]]); else letGo(holds.slides);
      } else if (rifleHeld) {
        magazine.visible = false;
        // round after round from your belt, down into the open action; then back under the wood
        if (feeding > 0.02 && off < 0.02) supportHand.mix(holds.under, [[holds.round, smooth(clamp(feeding * 1.25, 0, 1))]]); else letGo(holds.under);
      } else if (reloading) {
        // the hand lets go, brings a fresh magazine up from the belt by its foot, pushes it home with the palm, and works the slide if it was empty
        magazine.visible = progress > 0.2 || worn.pair; const racking = reloadWasEmpty ? 1 : 0, home = reloadWasEmpty ? 0.86 : 0.7;
        magazine.position.copy(MAGAZINE_AWAY).lerp(MAGAZINE_READY, stage(0.2, 0.47)).multiplyScalar(1 - stage(0.5, 0.63)); magazine.position.z += 0.05 * Math.sin(Math.PI * stage(0.2, 0.47));
        p9.slide.position.z = SLIDE_TRAVEL + 0.003 * stage(0.76, 0.81) + 0.035 * stage(0.82, 0.88);
        supportHand.mix(holds.support, [[holds.carry, stage(0.04, 0.18)], [holds.push, stage(0.52, 0.61)], [holds.rack, racking * stage(0.67, 0.76)], [holds.support, stage(home, 0.98)]]);
        if (worn.pair) { magazine.rotation.x = progress < 0.66 ? Math.PI * stage(0.24, 0.46) : 0; magazine.position.multiplyScalar(stage(0.06, 0.22)); } // parts: out, over, and in with the other end
      } else {
        magazine.visible = true;
        magazine.position.set(0, 0, 0); magazine.rotation.x = 0; // parts
        letGo(held.rod ? blades.hatchet.rod!.left : both > 0.01 && blade && blades[blade].left ? blades[blade].left! : holds.support);
      }
      // Track the hand-model wrists, including reload pose changes, instead of
      // guessing sleeve attachment points and leaving gaps at the cuffs.
      syncArm(rightArm, rightHand, rightGroup, rightWrist, 1, 0.55 + 0.5 * mending, long ? 0.78 : BENDS); syncArm(leftArm, supportHand, leftHand, leftWrist, -1, 0.55 + 0.4 * off, long ? 0.78 : BENDS);
      kicking(held.off === 'kick' ? held.bash : null);
      viewScene.updateMatrixWorld(true);
      dresser.see(held.gun, camera, lit === 'gun'); // parts
    },
    aim: () => aim, guns, lying: { pump: models.pump.getObjectByName('small'), rifle: models.rifle.getObjectByName('small') }, line, phoneAt,
    dresser, // parts
    stock(things, light) {
      make_ = (id, mix) => { const o = bowlWith(id, mix), a = (ANCHORS as Partial<Record<ItemId, Parameters<typeof propOf>[1] | null>>)[id]; return o && a ? propOf(single(id, new Map([[id, o]]))!, a) : null; };
      for (const [id] of things) { const a = ANCHORS[id]; if (a) props.set(id, propOf(single(id, things)!, a)); const o = OPEN[id], open = o && opened(id, things); if (open) props.set(`open ${id}`, propOf(open, o)); }
      for (const id of Object.keys(blades) as MeleeId[]) props.set(id, bladeProp(blades[id]));
      props.set('light', lightProp(light)); props.set('phone', phoneProp(phoneModel()));
      gunLights = ([[shotgun.barrels, [-0.0385, 0.03, -0.21]], [pumpGun.root, [-0.0265, 0.034, -0.44]], [rifle.root, [-0.027, 0.03, -0.44]]] as [THREE.Object3D, [number, number, number]][]).map(([on, at]) => { const g = light.clone(); g.position.set(...at); g.scale.setScalar(0.7); g.visible = false; on.add(g); return g; });
      for (const p of props.values()) { p.object.visible = false; root.add(p.object); }
      for (const o of [...gunLights, ...[...props.values()].map((p) => p.object)]) o.traverse((m) => { m.frustumCulled = false; if (m instanceof THREE.Mesh) { m.castShadow = false; m.receiveShadow = true; } });
    },
    points: () => points,
    muzzle: (out) => muzzle.getWorldPosition(out),
    ejection: (out) => (pumpGun.root.visible ? pumpGun : rifle.root.visible ? rifle : nine).ejection.getWorldPosition(out),
  };
}
