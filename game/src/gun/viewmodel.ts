/** The gun in your hands: the drawn pistol and shotgun, the hands and sleeves, and how they move. From Zombie Siege (`src/render/viewmodel.ts`), cut down to these two guns. */
import * as THREE from 'three/webgpu';
import { HAND_FIST, HAND_FLAT, HAND_LOOSE, HAND_PINCH, mirrored, offTrigger, FOREND_GRIP, GUN_GRIP, LEFT_HAND_LOADING_SHOTGUN, LEFT_HAND_MODEL, LEFT_HAND_ON_MAGAZINE, LEFT_HAND_ON_SLIDE, RIGHT_HAND_MODEL, SHOTGUN_GRIP, SUPPORT_GRIP, loadHand, type HandPose, type Hold } from './hand';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { fuse } from './fuse';
import { opened, single, type Things } from '../hud/things';
import { ANCHORS, OPEN } from '../player/anchors';
import { phoneModel } from '../phone/model';
import { BODY } from '../phone/rules';
import { createDresser, type Dresser } from './partsView'; // parts
import { doing, reachAt } from '../player/deeds';
import { MEALS, lightIn, motion } from '../player/meal';
import { bladeProp, lightProp, phoneProp, propOf, type Prop } from './props';
import { handSocket, triggerContact } from './handSockets';
import { FORE, UPPER, createArm } from './arm';
import { gloveTexture, paintTexture, sleeveTexture } from './paint';
import type { Blade } from './blades';
import { isGun, type HeldId, type MeleeId } from './rules';
import { GUARDED, GUARDED_KNIFE, Swings, kickAt, shoveAt, swingAt } from './swing';
import { RUN_STEP } from '../player/feel';
import type { PlayerState } from '../player/state';
import { createShotgun } from './shotgun';
import { barrelPart, box, profile, softBox } from './weaponGeometry';

// Everything here is in metres. The gun points down -z, +x is right, +y is up.
// As in the games Chris showed: out of the bottom right corner, big, with the barrel running in to the crosshair.
const REST_POSITION = new THREE.Vector3(0.13, -0.16, -0.4);
export const SCALE = 1.25;
// The gun is angled slightly in toward the crosshair.
const REST_YAW = 0.04, SHOTGUN_YAW = 0.05;
const REST_PITCH = 0.01;
// Aimed, the sights sit dead on the camera's center line. The pitch levels the rear dots
// with the front dot, and the height puts that line through the eye.
const AIM_POSITION = new THREE.Vector3(0, -0.0723 * SCALE, -0.42);
const SHOTGUN_REST_POSITION = new THREE.Vector3(0.17, -0.17, -0.28);
/** Further out in front of you while you load it, bandage an arm or look it over: right, up, back and how far it turns in. */
const OUT = { pistol: [-0.03, 0.01, -0.04, 0.06], shotgun: [-0.05, 0.01, -0.2, 0.18] };
/** The hatchet leans in over the crosshair: pitch, yaw and roll; and how far from there it swings (m). */
const HATCHET_TURN = [-0.35, 0.4, 0.15], HATCHET_OUT = [0.08, -0.03];
const SHOTGUN_AIM_POSITION = new THREE.Vector3(0, -0.0723 * SCALE, -0.46);
/** Where the knives and the hatchet are carried. */
const BLADE_POSITION: Record<MeleeId, THREE.Vector3> = { hunting: new THREE.Vector3(0.1, -0.165, -0.38), stone: new THREE.Vector3(0.1, -0.165, -0.38), hatchet: new THREE.Vector3(0.17, -0.2, -0.42) };
/** How a knife is carried: the fist turned over, its back up, so the blade runs out to the right: pitch, yaw and roll. */
const KNIFE_TURN: [number, number, number] = [0.34, 0.22, 1.78];
const AIM_PITCH = 0.0157;
/** The lens the positions above were set for (degrees). */
const LENS = 75;
/** How long bringing the gun to your eye takes (s), and a full walk's speed (m/s). */
const AIM_SECONDS = 0.18, WALKING = 4.4;
const FLASH_SECONDS = 0.05;
const FLASH_SIZE = 0.13;
const SLIDE_TRAVEL = 0.032;
const TRIGGER_TRAVEL = 0.32;
// Where the fresh magazine starts, off screen, and where it lines up under the grip.
const MAGAZINE_AWAY = new THREE.Vector3(-0.15, -0.22, 0.08);
const MAGAZINE_READY = new THREE.Vector3(0, -0.085, 0);

export type Viewmodel = {
  object: THREE.Group; ready: Promise<void>;
  /** `tucked`: 0 to 1, how close a wall is. */
  update(held: PlayerState, tucked: number, camera: THREE.PerspectiveCamera, dt: number): void;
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
  guns: Record<HeldId, THREE.Object3D>;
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

export function createViewmodel(blades: Record<MeleeId, Blade>): Viewmodel {
  const viewScene = new THREE.Group();
  viewScene.name = 'gun';
  const grain = noiseTexture();
  const stipple = grain.clone();
  stipple.repeat.set(30, 30);
  stipple.needsUpdate = true;
  const wear = paintTexture(512, 811, (ctx, size, random) => {
    ctx.fillStyle = '#a8abb0'; ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 1600; i++) {
      ctx.strokeStyle = `rgba(210,218,225,${random() * 0.17})`; ctx.lineWidth = 0.4;
      const x = random() * size, y = random() * size;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + random() * 30, y + 0.8); ctx.stroke();
    }
  });
  const slideMetal = new THREE.MeshStandardMaterial({ color: 0x3c3d40, metalness: 0.5, roughness: 0.42, map: wear, bumpMap: wear, bumpScale: 0.00008 });
  const brightMetal = new THREE.MeshStandardMaterial({ color: 0x8a8d92, metalness: 1, roughness: 0.3 });
  const darkMetal = new THREE.MeshStandardMaterial({ color: 0x101114, metalness: 0.7, roughness: 0.5 });
  const polymer = new THREE.MeshStandardMaterial({ color: 0x1b1c20, roughness: 0.62, metalness: 0.05 });
  const gripPolymer = new THREE.MeshStandardMaterial({
    color: 0x1b1c20,
    roughness: 0.82,
    metalness: 0.05,
    bumpMap: stipple,
    bumpScale: 0.0002,
  });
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

  // The slide is its own group so it can slide back on each shot.
  const slide = new THREE.Group();
  slide.name = 'Pistol slide';
  root.add(slide);
  profile(
    slide,
    [
      [-0.065, 0.029, 0.001],
      [-0.0635, 0.067, 0.002],
      [0.128, 0.067, 0.003],
      [0.135, 0.059, 0.002],
      [0.135, 0.036, 0.003],
      [0.124, 0.029, 0.002],
    ],
    0.03,
    0.0028,
    slideMetal,
  );
  // Cocking grooves cut across both sides at the back and front of the slide.
  const grooves = [...Array(7).keys()].map((i) => 0.024 + i * 0.0052);
  const frontGrooves = [...Array(4).keys()].map((i) => -0.098 - i * 0.0052);
  for (const z of [...grooves, ...frontGrooves]) {
    box(slide, [0.0304, 0.027, 0.0022], darkMetal, [0, 0.046, z]).rotation.x = 0.16;
  }
  // Ejection port with the barrel hood showing through it.
  box(slide, [0.0172, 0.0012, 0.05], darkMetal, [0.0028, 0.0671, -0.016]);
  box(slide, [0.0145, 0.0014, 0.024], brightMetal, [-0.0002, 0.0672, -0.03]);
  // The firing pin plate on the back of the slide, and the muzzle at the front.
  softBox(slide, [0.011, 0.017, 0.0014], 0.0006, slideMetal, [0, 0.048, 0.065]);
  barrelPart(slide, 0.0014, 0.001, brightMetal, [0, 0.051, 0.0656]);
  barrelPart(slide, 0.0078, 0.006, brightMetal, [0, 0.0475, -0.1345]);
  barrelPart(slide, 0.0048, 0.0012, darkMetal, [0, 0.0475, -0.1376]);
  barrelPart(slide, 0.0034, 0.0012, darkMetal, [0, 0.0345, -0.1352]);
  // Sights, with three white dots to line up.
  softBox(slide, [0.0044, 0.0062, 0.01], 0.001, darkMetal, [0, 0.0695, -0.12]);
  box(slide, [0.0024, 0.0024, 0.0008], sight, [0, 0.0705, -0.1148]);
  softBox(slide, [0.02, 0.0035, 0.01], 0.001, darkMetal, [0, 0.0683, 0.052]);
  for (const x of [-0.0066, 0.0066]) {
    softBox(slide, [0.0056, 0.0068, 0.009], 0.001, darkMetal, [x, 0.0728, 0.052]);
    box(slide, [0.0024, 0.0024, 0.0008], sight, [x, 0.0732, 0.0568]);
  }

  const muzzle = new THREE.Object3D();
  muzzle.position.set(0, 0.0475, -0.14);
  slide.add(muzzle);

  // The polymer frame, drawn as one piece with the trigger guard as a real opening.
  profile(
    root,
    [
      [-0.067, 0.03, 0.002],
      [0.122, 0.03, 0.001],
      [0.124, 0.012, 0.003],
      [0.118, 0.006, 0.001],
      [0.047, 0.006, 0.006],
      [0.044, -0.028, 0.009],
      [-0.015, -0.028, 0.006],
      [-0.024, -0.012, 0.004],
      [-0.03, -0.03, 0.001],
      [-0.07, -0.03, 0.001],
      [-0.0675, 0.016, 0.003],
      [-0.0725, 0.0215, 0.004],
    ],
    0.0275,
    0.0028,
    polymer,
    [
      [-0.016, -0.001, 0.003],
      [0.037, -0.001, 0.004],
      [0.037, -0.0215, 0.006],
      [-0.01, -0.0215, 0.004],
    ],
  );
  // Accessory rail grooves under the front of the frame.
  for (const z of [-0.082, -0.09, -0.098, -0.106]) box(root, [0.028, 0.0052, 0.0028], darkMetal, [0, 0.0105, z]);
  // A curved trigger, slide stop, takedown lever, and magazine release.
  const trigger = profile(
    root,
    [
      [-0.003, 0.001, 0.0005],
      [0.006, 0.001, 0.0005],
      [0.0035, -0.008, 0.003],
      [0.0065, -0.0165, 0.001],
      [0.0025, -0.0165, 0.001],
      [-0.0005, -0.008, 0.003],
    ],
    0.0058,
    0.0009,
    darkMetal,
  );
  softBox(root, [0.0024, 0.0048, 0.021], 0.0009, darkMetal, [-0.0145, 0.0262, -0.01]);
  softBox(root, [0.0024, 0.0034, 0.011], 0.0009, darkMetal, [-0.0145, 0.0195, -0.038]);
  softBox(root, [0.0026, 0.0095, 0.0085], 0.001, darkMetal, [-0.0148, -0.009, 0.0305]);

  // The grip with its stippled texture, drawn at its lean. The group is tilted to match, so
  // the magazine and the hand can work along the grip's own axis.
  profile(
    root,
    [
      [-0.0235, -0.004, 0.003],
      [-0.0417, -0.0777, 0.004],
      [-0.0856, -0.0678, 0.006],
      [-0.0695, 0.0044, 0.004],
    ],
    0.03,
    0.0056,
    gripPolymer,
  );
  const grip = new THREE.Group();
  grip.name = 'Pistol grip';
  grip.position.set(0, 0, 0.05);
  grip.rotation.x = -0.22;
  grip.updateMatrix();
  root.add(grip);

  const magazine = new THREE.Group();
  magazine.name = 'Pistol magazine';
  grip.add(magazine);
  box(magazine, [0.022, 0.066, 0.036], darkMetal, [0, -0.04, -0.002]);
  softBox(magazine, [0.0275, 0.008, 0.047], 0.0028, polymer, [0, -0.0775, -0.002]);

  // Roll pins, extractor and frame rails add scale without altering the sight line.
  for (const side of [-1, 1]) {
    for (const z of [-0.047, 0.012, 0.031]) {
      const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.0018, 0.0018, 0.0284, 12), brightMetal);
      pin.rotation.z = Math.PI / 2; pin.position.set(0, 0.015, z); root.add(pin);
    }
    softBox(root, [0.001, 0.002, 0.065], 0.0003, darkMetal, [side * 0.014, 0.005, -0.08]);
  }
  const engraving = paintTexture(256, 31, (ctx, size) => {
    ctx.clearRect(0, 0, size, size); ctx.fillStyle = '#929ba3'; ctx.font = '26px sans-serif'; ctx.fillText('P9   /   9x19', 16, 120);
    ctx.font = '12px sans-serif'; ctx.fillText('NORTHLINE   /   02401', 16, 145);
  });
  const mark = new THREE.Mesh(new THREE.PlaneGeometry(0.052, 0.023), new THREE.MeshStandardMaterial({ map: engraving, transparent: true, roughness: 0.5, depthWrite: false }));
  mark.rotation.y = Math.PI / 2; mark.position.set(0.0152, 0.047, -0.073); slide.add(mark);
  const ejection = new THREE.Object3D(); ejection.position.set(0.02, 0.065, -0.008); root.add(ejection);
  // Where the palms go on the pistol: the trigger hand on the grip's right side, the support hand
  // over its fingers from the left. Both lie along the grip's lean.
  const pistolSockets = {
    primary: handSocket(grip, 'Pistol trigger hand', 'right', [0.0155, -0.036, 0.012], [0.32, 0.2, -1], [0, 1, 0.2], 0.016, 0.024),
    support: handSocket(grip, 'Pistol support hand', 'left', [-0.031, -0.043, 0.000], [0.25, -0.12, -1], [0, 1, -0.12], 0.030, 0.034),
  };
  triggerContact(pistolSockets.primary, root, [0.003, -0.011, -0.009]);
  // All pistol parts form one equippable object. The primary hand owns the active weapon;
  // its authored sockets remain useful for fitting and for the support-hand targets.
  const pistol = new THREE.Group(); pistol.name = 'P9 pistol';
  pistol.add(...root.children);
  root.add(pistol);
  // It has a holder of its own too, for when it lets go of a gun put away.
  const rightGroup = new THREE.Group(); rightGroup.name = 'Trigger hand anchor'; root.add(rightGroup);
  const rightHand = loadHand(rightGroup, RIGHT_HAND_MODEL);

  // One persistent support hand performs both the firing grip and the reload.
  // Blending its actual finger rig avoids duplicated hands popping in and out.
  const leftHand = new THREE.Group();
  leftHand.name = 'Support hand anchor';
  root.add(leftHand);
  const supportHand = loadHand(leftHand, LEFT_HAND_MODEL);

  const shotgun = createShotgun({ steel: slideMetal, dark: darkMetal, edge: brightMetal, rubber: gripPolymer });
  root.add(shotgun.root);
  const guns = { pistol: fuse(pistol), shotgun: fuse(shotgun.root), hunting: blades.hunting.careful!.object.clone(), stone: blades.stone.careful!.object.clone(), hatchet: blades.hatchet.object.clone() };
  for (const { object, careful } of Object.values(blades)) for (const o of [object, careful?.object]) if (o) { o.visible = false; root.add(o); }
  const both_ = (b: Blade) => (b.careful ? [b.object, b.careful.object] : [b.object]), dresser = createDresser({ pistol: [pistol], shotgun: [shotgun.root], hunting: both_(blades.hunting), stone: both_(blades.stone), hatchet: both_(blades.hatchet) }); viewScene.add(dresser.warm); // parts
  const holds = {
    pistol: { grip: GUN_GRIP, socket: pistolSockets.primary },
    pistolSupport: { grip: SUPPORT_GRIP, socket: pistolSockets.support },
    shotgun: { grip: SHOTGUN_GRIP, socket: shotgun.sockets.primary },
    forend: { grip: FOREND_GRIP, socket: shotgun.sockets.support },
  } satisfies Record<string, Hold>;
  const resting = { pistol: { ...holds.pistol, grip: offTrigger(GUN_GRIP) }, shotgun: { ...holds.shotgun, grip: offTrigger(SHOTGUN_GRIP) } };
  const supportMatrix = new THREE.Matrix4();
  const rootInverse = new THREE.Matrix4();
  const supportOffset = new THREE.Matrix4();
  const offsetSupport = (offset: THREE.Vector3) => {
    supportOffset.makeTranslation(offset.x, offset.y, offset.z).premultiply(supportMatrix);
    supportOffset.decompose(leftHand.position, leftHand.quaternion, leftHand.scale);
  };
  const handOffset = new THREE.Vector3();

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
  muzzle.add(flash);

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
  viewScene.add(droppedMagazine); dresser.also('pistol', droppedMagazine); magazine.pivot = new THREE.Vector3(0, -0.0815, -0.002); // parts: two taped together turn over round their middle
  const droppedVelocity = new THREE.Vector3();
  const local = new THREE.Matrix4();

  let seenShots = 0, heldGun: HeldId = 'pistol', swapDip = 0, flashLeft = 0, slideKick = 0, triggerPull = 0, wasReloading = false, reloadWasEmpty = false;
  let aimProgress = 0, aim = 0, bobPhase = 0, sprint = 0, tucked = 0, hung = 0, crawl = 0, rise = 0, time = 0, swayYaw = 0, swayPitch = 0, lastYaw: number | null = null, lastPitch = 0, recoil = 0, recoilVelocity = 0, lastHeight = 0, fall = 0, landing = 0;
  const swings = new Swings();
  const basePosition = new THREE.Vector3();
  // the free hands: where each is carried (in the view's terms), and how much it is each kind of hand
  const FREE = { loose: HAND_LOOSE, fist: HAND_FIST, flat: HAND_FLAT, pinch: HAND_PINCH }, kinds = Object.keys(FREE) as (keyof typeof FREE)[], RIGHT_FLAT = mirrored(HAND_FLAT);
  const much = { loose: 1, fist: 0, flat: 0, pinch: 0 }, freeAt = new THREE.Vector3(-0.2, -0.4, -0.3), freeTurn = new THREE.Vector3(), wantAt = new THREE.Vector3(), wantTurn = new THREE.Vector3(), turned = new THREE.Euler(), carried = new THREE.Matrix4(), spin = new THREE.Quaternion(), ones = new THREE.Vector3(1, 1, 1), tipped = new THREE.Quaternion(), xAxis = new THREE.Vector3(1, 0, 0);
  /** Puts a hand's holder at a place and turn in the view. Hands are drawn at the gun's scale. */
  const carry = (group: THREE.Group, at: THREE.Vector3, turn: THREE.Vector3, level: number) => {
    tipped.setFromAxisAngle(xAxis, -level); spin.setFromEuler(turned.set(turn.x, turn.y, turn.z, 'YXZ')).premultiply(tipped);
    carried.compose(at.clone().applyQuaternion(tipped), spin, ones.setScalar(SCALE)).premultiply(viewScene.matrixWorld).premultiply(rootInverse).decompose(group.position, group.quaternion, group.scale);
  };
  // what the left hand can hold. The hand goes where the thing is, and its fingers close round it
  const props = new Map<string, Prop>(), propTurn = new THREE.Euler(0, 0, 0, 'XYZ'), propAt = new THREE.Vector3(), propUp = new THREE.Vector3(); const phoneAt = { x: 0, y: 0, z: -0.2 }; let gunLight: THREE.Object3D | null = null, last = '', eating = '', serving = 0, lamp = 0, bite = { up: 0, over: 0, left: 1 };
  const lay = (p: Prop, at: THREE.Vector3) => { carried.compose(at, spin.setFromEuler(propTurn), ones.setScalar(SCALE)).premultiply(viewScene.matrixWorld).premultiply(rootInverse).decompose(p.object.position, p.object.quaternion, p.object.scale); p.object.updateMatrixWorld(true); };
  let off = 0, guard = 0, idle = 0, rest = 0, climbing = 0, searching = 0, carving = 0, mending = 0, pill = 0, look = 0, stepped = 0, jumped = 0, deeds = 0, showing = 0, shown_ = '', both = 0, swinging = 0, strafe = 0; const was = { x: NaN, z: NaN };

  return {
    object: viewScene,
    ready: Promise.all([rightHand.ready, supportHand.ready]).then(() => {}),
    update(held, wall, camera, frameSeconds) {
      viewScene.position.copy(camera.position); viewScene.quaternion.copy(camera.quaternion);
      const shotgunHeld = held.gun === 'shotgun', blade = isGun(held.gun) ? null : held.gun, cutting = held.use?.what === 'cut', knife = blade !== null && blade !== 'hatchet' && !cutting;
      if (held.gun !== heldGun) {
        heldGun = held.gun; swapDip = 1;
        (shotgunHeld ? shotgun.muzzle : slide).add(muzzle);
        if (shotgunHeld) muzzle.position.set(0, 0, 0); else muzzle.position.set(0, 0.0475, -0.14);
      }
      const fitted = dresser.wear(held.gun, held.parts); muzzle.position.z = (shotgunHeld ? 0 : -0.14) - fitted.out; // parts: a muffler or longer barrels, and the flash and the smoke start there
      swapDip *= Math.exp(-frameSeconds * 8);
      time += frameSeconds;
      if (held.shots !== seenShots) {
        seenShots = held.shots;
        recoilVelocity += shotgunHeld ? 5 : 2.2;
        slideKick = triggerPull = 1;
        flashLeft = FLASH_SECONDS;
        flashMaterial.rotation = Math.random() * Math.PI * 2;
        flash.scale.setScalar(FLASH_SIZE * (shotgunHeld ? 1.6 : 1) * (0.8 + Math.random() * 0.5));
        flash.scale.multiplyScalar(Math.sqrt(fitted.flash)); // parts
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
      flashLeft = Math.max(0, flashLeft - frameSeconds);
      slideKick = Math.max(0, slideKick - frameSeconds * 14);
      triggerPull = Math.max(0, triggerPull - frameSeconds * 9);
      trigger.rotation.x = -TRIGGER_TRAVEL * triggerPull;
      flash.visible = flashLeft > 0;

      // The gun lags behind when you turn, then settles.
      if (lastYaw !== null) {
        swayYaw = clamp(swayYaw - angleDelta(held.yaw, lastYaw) * 0.6, -0.09, 0.09);
        swayPitch = clamp(swayPitch - (held.pitch - lastPitch) * 0.6, -0.09, 0.09);
      }
      lastYaw = held.yaw;
      lastPitch = held.pitch;
      const settle = Math.exp(-frameSeconds * 9);
      swayYaw *= settle;
      swayPitch *= settle;

      const speed = held.grounded ? held.speed : 0, walking = Math.min(1, speed / WALKING);
      const toward = (v: number, to: number, rate: number) => v + (to - v) * (1 - Math.exp(-frameSeconds * rate));
      const what = held.use?.what, k = held.use?.k ?? 0, busy = held.reload !== null || held.bash !== null || held.aiming || held.use !== null || !!held.deed || held.climbing !== null;
      sprint = toward(sprint, held.running && held.reload === null && held.bash === null ? 1 : 0, 10);
      tucked = toward(tucked, held.bash === null ? wall : 0, 12);
      hung = toward(hung, held.climbing !== null || held.down ? 1 : 0, 14);
      crawl = toward(crawl, held.prone * Math.min(1, held.speed), 8);
      rise = toward(rise, held.grounded || held.climbing !== null ? 0 : clamp(fall * 0.006, -0.05, 0.04), 10); // the gun floats up as you drop
      // a hit: drawn back, thrown forward, and home again
      guard = toward(guard, held.guard && held.bash === null ? 1 : 0, 20);
      const [hx, hy, hz, hPitch, hYaw, hRoll] = swingAt(held.gun, held.bash, swings.see(held.bash), held.off).map((v, i) => v + (knife ? GUARDED_KNIFE : GUARDED)[i] * guard), out = held.off === 'shove' ? shoveAt(held.bash) : 0, striking = (held.bash !== null || !!held.guard) && !shotgunHeld;
      // left alone, the gun sinks and the finger comes off the trigger; now and then you look it over
      idle = busy || flashLeft > 0 || held.running || !held.grounded || swapDip > 0.3 ? 0 : idle + frameSeconds;
      rest = toward(rest, idle > 3.5 ? 1 : 0, idle > 3.5 ? 2.2 : 14);
      const turnOver = idle > 11 && speed < 0.3 ? (idle - 11) % 16 : 9;
      const fitting = what === 'fit' || what === 'bench'; look = toward(look, turnOver < 2.6 || fitting ? 1 : 0, 5); // parts: held out and turned over while you work on it
      climbing = toward(climbing, held.climbing !== null ? 1 : 0, 18); const deed = held.climbing === null && held.bash === null && !held.aiming ? held.deed : undefined, reach_ = deed && reachAt(deed.how, deed.k); searching = toward(searching, deed ? doing(deed.how).aside : 0, 11); deeds = toward(deeds, deed ? 1 : 0, deed ? 24 : 14);
      const item_ = deed?.how === 'phone' ? 'phone' : deed?.item, thing = item_ && reach_!.shows && props.has(item_) ? item_ : ''; if (thing) { shown_ = deed!.how === 'pour' && props.has(`open ${thing}`) ? `open ${thing}` : thing; } showing = toward(showing, thing ? 1 : 0, 26);
      both = toward(both, held.wood && held.bash !== null ? 1 : 0, 20); swinging = toward(swinging, held.bash !== null || held.guard ? 1 : 0, 16);
      { const dx = held.x - was.x, dz = held.z - was.z, side = Math.hypot(dx, dz) < 1 && frameSeconds > 0 ? (dx * Math.cos(held.yaw) - dz * Math.sin(held.yaw)) / frameSeconds : 0; strafe = toward(strafe, clamp((side || 0) / WALKING, -1, 1), 7); was.x = held.x; was.z = held.z; } // it leans into a step to the side
      carving = toward(carving, cutting ? 1 : 0, 9); mending = toward(mending, what === 'bandage' ? 1 : 0, 10); pill = toward(pill, what === 'pills' || what === 'eat' || what === 'drink' ? 1 : 0, 11);
      const meal = held.use?.item ? MEALS[held.use.item] : undefined, lit = lightIn(held);
      if (meal && props.has(held.use!.item!)) { eating = held.use!.item!; last = props.has(`open ${eating}`) ? `open ${eating}` : eating; bite = motion(meal.way, k); }
      serving = toward(serving, meal ? 1 : 0, meal ? 16 : 12); lamp = toward(lamp, lit === 'hand' ? 1 : 0, lit === 'hand' ? 10 : 18); if (gunLight) gunLight.visible = lit === 'gun';
      jumped = toward(jumped, held.grounded || held.climbing !== null ? 0 : 1, 9);
      bobPhase += speed * frameSeconds * 1.5; stepped += (speed * frameSeconds * Math.PI) / (held.running ? RUN_STEP : 0.92); // in step with your feet
      const bobX = Math.sin(bobPhase) * (0.006 + 0.012 * crawl) * walking, bobY = Math.cos(bobPhase * 2) * (0.004 + 0.006 * sprint) * walking, breathing = Math.sin(time * 1.7) * 0.0015;

      // Reload: the empty magazine falls away, the left hand brings up a fresh one and seats it
      // with a push, then lets go, and the slide is released if the gun was empty.
      const reloading = held.reload !== null, progress = held.reload ?? 0, tilt = Math.sin(progress * Math.PI);
      const stage = (from: number, to: number) => smooth(clamp((progress - from) / (to - from), 0, 1));

      if (reloading && !wasReloading && shotgunHeld) reloadWasEmpty = false;
      if (reloading && !wasReloading && !shotgunHeld) {
        reloadWasEmpty = held.ammo === 0;
        viewScene.updateWorldMatrix(true, true);
        local.copy(viewScene.matrixWorld).invert().multiply(magazine.matrixWorld).decompose(droppedMagazine.position, droppedMagazine.quaternion, droppedMagazine.scale);
        droppedVelocity.set(-0.12, -0.5, 0.06);
        droppedMagazine.visible = !fitted.pair; // parts: two taped together are turned over, not dropped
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
      const seat = stage(0.64, 0.68) * (1 - stage(0.68, 0.74));

      // An empty gun keeps the slide locked back until the reload is nearly done.
      const slideLocked = !blade && held.ammo === 0 && !(reloading && progress > 0.85);
      slide.position.z = shotgunHeld ? 0 : SLIDE_TRAVEL * Math.max(slideKick, slideLocked ? 1 : 0);

      // Raising the gun to the eye. It also steadies the bob, sway, and recoil.
      const aimStep = frameSeconds / AIM_SECONDS / fitted.slow; // parts
      aimProgress = clamp(aimProgress + (held.aiming ? aimStep : -aimStep), 0, 1);
      aim = smooth(aimProgress);
      const loose = 1 - aim * 0.8;
      basePosition.copy(blade ? BLADE_POSITION[blade] : shotgunHeld ? SHOTGUN_REST_POSITION : REST_POSITION).lerp(shotgunHeld ? SHOTGUN_AIM_POSITION : AIM_POSITION, aim);
      if (fitted.line !== null) basePosition.y -= (fitted.line - 0.0723) * SCALE * aim; // parts: a dot sight brings its own sight line
      // a narrower view brings everything closer: hold the gun further out by as much
      const loading = reloading ? smooth(clamp(progress * 6, 0, 1)) * smooth(clamp((1 - progress) * 6, 0, 1)) : 0, out_ = blade ? 0 : Math.max(loading, mending, look) * (1 - aim), place = OUT[shotgunHeld ? 'shotgun' : 'pistol'];
      if (out_) basePosition.x += place[0] * out_, basePosition.y += place[1] * out_, basePosition.z += place[2] * out_;
      if (blade === 'hatchet') basePosition.x += HATCHET_OUT[0] * (1 - swinging), basePosition.y += HATCHET_OUT[1] * (1 - swinging);
      const leans = blade === 'hatchet' ? (1 - swinging) * (1 - 0.6 * sprint) : 0, cant = (0.07 * held.crouched - 0.05 * strafe) * loose * (1 - sprint);
      basePosition.z *= Math.tan((LENS * Math.PI) / 360) / Math.tan((camera.fov * Math.PI) / 360);

      // at a run the arms swing from the hip, one up as the other goes back, so you see one hand at a time; a long gun swings less
      const saw = carving * Math.sin(k * 34), turned_ = knife ? 1 - 0.65 * sprint : 0;
      const pump = Math.sin(stepped), dash = sprint, fore = ((1 - pump) / 2) ** 1.6, back = 1 - fore, other = ((1 + pump) / 2) ** 1.6, heft = shotgunHeld ? 0.6 : 1, low = rest * (1 - look), wound = Math.max(mending, pill * 0.6);
      root.position.set(
        basePosition.x + bobX * loose - strafe * 0.008 * loose - tilt * 0.03 + tucked * 0.02 + hx + dash * (0.05 + back * 0.1) + searching * 0.1 - mending * 0.1 + pill * 0.05 - look * (knife ? 0.04 : 0.07) + swapDip * 0.08 - carving * 0.01 + saw * 0.03,
        basePosition.y + mending * 0.16 + searching * 0.03 + (bobY + breathing) * loose - landing + tilt * 0.03 + seat * 0.012 - tucked * 0.05 - hung * 0.45 - crawl * 0.03 - swapDip * 0.3 - rise + hy
          - dash * ((knife ? -0.06 : blade ? 0.1 : 0.05) + back * (knife ? 0.3 : 0.36) * heft) - searching * 0.12 - mending * 0.045 - pill * 0.12 - low * (knife ? 0.025 : 0.05) + look * (knife ? 0.09 : 0.03) + jumped * 0.02 - carving * 0.035,
        basePosition.z + recoil * 0.25 * (1 - aim * 0.5) + tucked * 0.2 + hz + dash * (0.05 + back * 0.24 * heft) + mending * 0.02 + look * 0.03 - carving * 0.07 - saw * 0.012,
      );
      root.rotation.set(
        REST_PITCH + (AIM_PITCH - REST_PITCH) * aim + swayPitch * loose + recoil * 0.75 * (1 - aim * 0.6) + tilt * 0.3 + tucked * 0.55 - hung * 0.6 + hPitch + dash * ((blade ? -0.1 : 0.42) - back * 0.95 * heft) - searching * 0.5 - wound * 0.1 - low * (knife ? 0.12 : 0.38) + look * (knife ? 0.4 : 0.32) + jumped * 0.1 - swapDip * 0.9 + KNIFE_TURN[0] * turned_ + HATCHET_TURN[0] * leans - carving * 0.15,
        ((shotgunHeld ? SHOTGUN_YAW : REST_YAW) + (blade ? 0.06 : place[3] * out_)) * (1 - aim) + swayYaw * loose + tucked * 0.25 + hYaw + dash * (0.1 + fore * 0.3) + mending * 0.95 + low * 0.22 + look * (knife ? -0.2 : 0.95) - searching * 0.25 + KNIFE_TURN[1] * turned_ + HATCHET_TURN[1] * leans - carving * 0.12,
        -tilt * 0.5 + Math.sin(bobPhase) * walking * 0.012 * loose + tucked * 0.12 + hRoll + crawl * 0.12 + dash * (0.16 * fore - 0.1) + mending * 0.5 + low * 0.06 - look * (knife ? 0.35 : 0.4) + swapDip * 0.4 + KNIFE_TURN[2] * turned_ + HATCHET_TURN[2] * leans - cant + carving * 1.8 + saw * 0.06,
      );

      // 0 to 1: how far the left hand is off the gun
      const planted = crawl * (held.aiming ? 0 : 1), away = blade || striking ? 1 - both : reloading ? 0 : held.aiming ? (lamp > 0.05 ? 1 : 0) : Math.max(dash, planted, climbing, deeds, mending, pill, serving > 0.1 ? 1 : 0, lamp > 0.05 ? 1 : 0, look * (shotgunHeld ? 0 : 1), swapDip > 0.35 ? 1 : 0);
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
      else if (striking) wantAt.set(-0.2, -0.2, -0.38), wantTurn.set(0.8, -0.45, 1.1); // up on guard
      else if (planted > 0.3) { const a = stepped * 0.9; wantAt.set(-0.19, -0.24 + 0.07 * Math.max(0, Math.cos(a)), -0.4 - 0.11 * Math.sin(a)); wantTurn.set(0.1, -0.2, 0.1); }
      else if (dash > 0.3) wantAt.set(-0.26 + 0.11 * other, -0.54 + 0.45 * other, -0.14 - 0.28 * other), wantTurn.set(0.2 + 0.85 * other, -0.15 - 0.3 * other, 1.25);
      else if (fitting) { const a = k * (what === 'bench' ? 34 : 26); wantAt.set(-0.12 + 0.012 * Math.sin(a), -0.17 + 0.008 * Math.sin(a * 1.7), -0.42 + 0.02 * Math.cos(a)); wantTurn.set(0.3 + 0.1 * Math.sin(a), -0.75, 0.9 + 0.35 * Math.sin(a)); } // parts
      else if (look > 0.3) wantAt.set(-0.21, -0.27, -0.33), wantTurn.set(0.35, -0.3, 0.9);
      else wantAt.set(-0.2, -0.4, -0.28), wantTurn.set(0.3, -0.2, 0.7);
      const catching = 1 - Math.exp(-frameSeconds * (held.off || reach_ ? 45 : 20)); freeAt.lerp(wantAt, catching); freeTurn.lerp(wantTurn, catching);
      if (off < 0.02) { freeAt.copy(wantAt); freeTurn.copy(wantTurn); }
      const stowed = held.climbing !== null && hung > 0.8;
      pistol.visible = !shotgunHeld && !blade && !stowed; shotgun.root.visible = shotgunHeld && !stowed;
      for (const id of Object.keys(blades) as MeleeId[]) { const { object, careful } = blades[id], mine = id === blade && !stowed; object.visible = mine && !(cutting && careful); if (careful && careful.object !== object) careful.object.visible = mine && cutting; }
      roll.visible = mending > 0.2 && off > 0.4; wrap.visible = mending > 0.2 && k > 0.12; wrap.scale.y = 0.02 + 0.09 * k; wrap.position.z = 0.115;

      rightGroup.position.set(0, 0, 0); rightGroup.quaternion.identity(); rightGroup.scale.set(1, 1, 1);
      const inHand = blade ? (cutting && blades[blade].careful) || blades[blade] : { object: shotgunHeld ? shotgun.root : pistol, hold: shotgunHeld ? holds.shotgun : holds.pistol };
      rightHand.holdWeapon(inHand.object, inHand.hold);
      rightHand.regrip(blade ? inHand.hold : shotgunHeld ? resting.shotgun : resting.pistol, blade ? 0 : Math.max(rest, sprint, look, searching, wound, jumped * 0.6) * (triggerPull > 0 ? 0 : 1));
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
      supportMatrix.copy(rootInverse).multiply(grip.matrixWorld);
      offsetSupport(handOffset.set(0, 0, 0));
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
        const loading = shotgun.update(held.ammo, progress, reloading, triggerPull);
        supportMatrix.copy(rootInverse).multiply(shotgun.root.matrixWorld).multiply(shotgun.supportTransform).multiply(grip.matrix);
        supportMatrix.decompose(leftHand.position, leftHand.quaternion, leftHand.scale);
        if (reloading) supportHand.blendPose(holds.forend, LEFT_HAND_LOADING_SHOTGUN, loading); else letGo(holds.forend);
      } else if (reloading) {
        // Keep both hands joined as the pistol rolls inward, then bring a fresh
        // magazine up from the belt, insert it, work the slide and rebuild the grip.
        magazine.visible = progress > 0.22 || fitted.pair; // parts
        magazine.position.copy(MAGAZINE_AWAY)
          .lerp(MAGAZINE_READY, stage(0.22, 0.49))
          .multiplyScalar(1 - stage(0.49, 0.66));
        if (fitted.pair) { magazine.rotation.x = progress < 0.66 ? Math.PI * stage(0.24, 0.46) : 0; magazine.position.multiplyScalar(stage(0.06, 0.22)); } // parts: out, over, and in with the other end
        if (progress < 0.22) {
          offsetSupport(handOffset.copy(MAGAZINE_AWAY).multiplyScalar(stage(0.06, 0.22)));
          supportHand.blendPose(holds.pistolSupport, LEFT_HAND_ON_MAGAZINE, stage(0.04, 0.18));
        } else if (progress < 0.66) {
          offsetSupport(magazine.position);
          supportHand.blendPose(LEFT_HAND_ON_MAGAZINE, LEFT_HAND_ON_MAGAZINE, 0);
        } else if (reloadWasEmpty && progress < 0.86) {
          offsetSupport(handOffset.set(0, 0, SLIDE_TRAVEL * stage(0.76, 0.82) * (1 - stage(0.82, 0.86))));
          supportHand.blendPose(LEFT_HAND_ON_MAGAZINE, LEFT_HAND_ON_SLIDE, stage(0.66, 0.76));
        } else {
          supportHand.blendPose(reloadWasEmpty ? LEFT_HAND_ON_SLIDE : LEFT_HAND_ON_MAGAZINE, holds.pistolSupport,
            stage(reloadWasEmpty ? 0.86 : 0.66, 0.98));
        }
      } else {
        magazine.visible = true;
        magazine.position.set(0, 0, 0); magazine.rotation.x = 0; // parts
        letGo(both > 0.01 && blade && blades[blade].left ? blades[blade].left! : holds.pistolSupport);
      }
      rightHand.pullIndex(triggerPull);
      // Track the hand-model wrists, including reload pose changes, instead of
      // guessing sleeve attachment points and leaving gaps at the cuffs.
      syncArm(rightArm, rightHand, rightGroup, rightWrist, 1, 0.55 + 0.5 * mending, shotgunHeld ? 0.78 : BENDS); syncArm(leftArm, supportHand, leftHand, leftWrist, -1, 0.55 + 0.4 * off, shotgunHeld ? 0.78 : BENDS);
      kicking(held.off === 'kick' ? held.bash : null);
      viewScene.updateMatrixWorld(true);
      dresser.see(held.gun, camera, lit === 'gun'); // parts
    },
    aim: () => aim, guns, phoneAt,
    dresser, // parts
    stock(things, light) {
      for (const [id] of things) { const a = ANCHORS[id]; if (a) props.set(id, propOf(single(id, things)!, a)); const o = OPEN[id], open = o && opened(id, things); if (open) props.set(`open ${id}`, propOf(open, o)); }
      for (const id of Object.keys(blades) as MeleeId[]) props.set(id, bladeProp(blades[id]));
      props.set('light', lightProp(light)); props.set('phone', phoneProp(phoneModel()));
      gunLight = light.clone(); gunLight.position.set(-0.034, 0.02, -0.215); gunLight.scale.setScalar(0.8); gunLight.visible = false; shotgun.sockets.support.parent!.add(gunLight);
      for (const p of props.values()) { p.object.visible = false; root.add(p.object); }
      for (const o of [gunLight, ...[...props.values()].map((p) => p.object)]) o.traverse((m) => { m.frustumCulled = false; if (m instanceof THREE.Mesh) { m.castShadow = false; m.receiveShadow = true; } });
    },
    muzzle: (out) => muzzle.getWorldPosition(out),
    ejection: (out) => ejection.getWorldPosition(out),
  };
}
