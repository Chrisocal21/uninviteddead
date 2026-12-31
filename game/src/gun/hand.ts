// From Zombie Siege (`src/render/hand.ts`). The hand models are Amazon's generic-hand (MIT, licenses/hands-LICENSE.txt).
import * as THREE from 'three/webgpu';
import { gloveSkin } from './paint';
import type { HandSocket } from './handSockets';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { articulateHand, refineHandSurface, FINGER_CHAINS as CHAINS } from './handRig';

// The source tracking joints are upgraded to a connected 36-bone deformation rig on load.
// See handRig.ts for palm articulation and the weighted knuckle/middle-joint fold bones.


// Three ways to pose a hand. The guns are held by numbers worked out beforehand against their real
// shapes (holds.ts). Anything else with a handle has an attach point (handSockets.ts) for the palm to
// lie on, and the fingers close round it here. A hand-made pose aims every finger bone directly, for a
// hand that holds nothing.

export const RIGHT_HAND_MODEL = `${import.meta.env.BASE_URL}assets/hands/right-hand.glb`;
export const LEFT_HAND_MODEL = `${import.meta.env.BASE_URL}assets/hands/left-hand.glb`;

export type Finger = 'index' | 'middle' | 'ring' | 'pinky' | 'thumb';
type Vec = [number, number, number];

// How a hand holds a handle. Fingers in `wrap` close round it, however thick it is. The others
// take the bone directions in `pose`, knuckle out to tip, in the hand's own frame: x the way the
// fingers point, y toward the thumb, z out of the palm. A finger in neither stays straight.
export interface Grip {
  wrap: Finger[];
  pose: Partial<Record<Finger, Vec[]>>;
  cup: number;
  opposeThumb?: boolean;
  /** The thumb closes round the other side until it touches, or comes down on top. */
  thumb?: 'round' | 'over';
  /** All of it known beforehand: nothing above counts then. */
  fit?: Fit;
}

/**
 * A hold worked out against the thing's real shape: where the middle of the palm lies on it (mm), how the hand is turned, and how far each
 * joint bends from the open hand (degrees): index, middle, ring and little finger (in, sideways to the thumb, in, in), then the thumb
 * (in, sideways, rolled, in, in), and how hollow the palm is.
 */
export interface Fit { at: Vec; turn: [number, number, number, number]; bends: number[] }
/** That hold, on something that lies the way the numbers were made for. `index`: the index finger's own four bends, when it does something else. */
export const fitted = (fit: Fit, socket: THREE.Object3D, index?: number[]): Hold => ({ grip: { wrap: [], pose: {}, cup: 0, fit: index ? { ...fit, bends: [...index, ...fit.bends.slice(4)] } : fit }, socket });

// A hold: this grip, on this attach point.
export interface Hold { grip: Grip; socket: HandSocket | THREE.Object3D }

/** All round a handle, the thumb over the fingers. */
export const KNIFE_GRIP: Grip = {
  wrap: ['index', 'middle', 'ring', 'pinky'], cup: 0.1, opposeThumb: true,
  pose: { thumb: [[0.6, 0.55, 0.6], [0.85, 0.1, 0.5], [0.8, -0.2, 0.55]] },
};

/** Round a can, a bottle or something to eat, the thumb up the near side. */
export const CAN_GRIP: Grip = { wrap: ['index', 'middle', 'ring', 'pinky'], cup: 0.04, pose: {}, thumb: 'round' };

/** Open, palm up, a little hollow: small things lie in it. */
export const PALM_GRIP: Grip = { wrap: [], cup: 0.22, pose: { index: [[1, 0.05, 0.12], [0.93, 0, 0.36], [0.8, -0.02, 0.6]], middle: [[1, 0, 0.16], [0.9, 0, 0.42], [0.75, 0, 0.66]], ring: [[1, -0.05, 0.22], [0.86, -0.02, 0.5], [0.68, 0, 0.73]], pinky: [[0.98, -0.12, 0.3], [0.8, -0.05, 0.6], [0.6, 0, 0.8]], thumb: [[0.55, 0.75, 0.3], [0.8, 0.5, 0.35], [0.9, 0.2, 0.4]] } };
const UNDER: Grip['pose'] = { index: [[1, 0.06, 0.02], [1, 0.03, 0.06], [0.98, 0, 0.2]], middle: [[1, 0, 0.02], [1, 0, 0.07], [0.97, 0, 0.22]], ring: [[1, -0.06, 0.03], [1, -0.03, 0.08], [0.97, 0, 0.24]], pinky: [[0.99, -0.14, 0.05], [0.99, -0.08, 0.1], [0.96, 0, 0.26]] };
/** The fingers flat under a thing and the thumb down on top of it, however thick it is. */
export const FLAT_GRIP: Grip = { wrap: [], cup: 0.03, pose: UNDER, thumb: 'over' };

/** A phone, from behind: it lies on the fingers, their tips come round the far edge, and the thumb goes up the near one. */
export const PHONE_GRIP: Grip = { wrap: [], cup: 0.03, pose: {
  index: [[1, 0.05, 0.05], [0.6, 0, 0.8], [-0.3, 0, 0.95]], middle: [[1, 0, 0.06], [0.35, 0, 0.93], [-0.5, 0, 0.86]], ring: [[1, -0.05, 0.06], [0.4, 0, 0.9], [-0.5, 0, 0.86]], pinky: [[1, -0.1, 0.03], [0.7, 0, 0.7], [-0.2, 0, 1]],
  thumb: [[0.45, 0.8, 0.4], [0.52, 0.84, 0.1], [0.58, 0.8, 0]],
} };

// A hand-made pose, in its parent's space: +x right, +y up, +z back.
const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z).normalize();

export interface HandSpec {
  // Which way the fingers point, and which side the thumb is on.
  forward: THREE.Vector3;
  thumbSide: THREE.Vector3;
  // Where the middle finger's knuckle sits.
  middleKnuckle: THREE.Vector3;
  // The direction of each finger bone in turn, from the knuckle out to the tip.
  pose: Record<string, THREE.Vector3[]>;
}

export type HandPose = Hold | HandSpec;

// A left hand that is not on the gun, lying palm down with the fingers ahead. The viewmodel
// carries it about; these are only the fingers. `curl` bends each joint in turn (radians).
const loose = (curls: [number, number, number][], thumb: THREE.Vector3[]): HandSpec => {
  const finger = ([a, b, c]: [number, number, number], spread: number) => [a, a + b, a + b + c].map((t) => new THREE.Vector3(spread * Math.cos(t), -Math.sin(t), -Math.cos(t)).normalize());
  return { forward: v(0, 0, -1), thumbSide: v(1, 0, 0), middleKnuckle: new THREE.Vector3(0, 0, 0),
    pose: { index: finger(curls[0], 0.1), middle: finger(curls[1], 0.02), ring: finger(curls[2], -0.06), pinky: finger(curls[3], -0.16), thumb } };
};
export const HAND_LOOSE = loose([[0.25, 0.4, 0.3], [0.35, 0.5, 0.35], [0.45, 0.55, 0.35], [0.5, 0.6, 0.4]], [v(0.7, -0.35, -0.6), v(0.45, -0.3, -0.85), v(0.3, -0.35, -0.9)]);
export const HAND_FIST = loose([[1.2, 1.5, 0.9], [1.3, 1.5, 0.95], [1.35, 1.5, 0.95], [1.4, 1.5, 0.95]], [v(0.65, -0.6, -0.5), v(-0.1, -0.75, -0.65), v(-0.75, -0.45, -0.45)]);
export const HAND_FLAT = loose([[0.05, 0.1, 0.08], [0.03, 0.1, 0.08], [0.05, 0.1, 0.08], [0.1, 0.12, 0.1]], [v(0.85, -0.15, -0.5), v(0.75, -0.1, -0.65), v(0.65, -0.1, -0.75)]);
export const HAND_PINCH = loose([[0.75, 0.75, 0.35], [0.85, 0.75, 0.35], [0.95, 0.85, 0.4], [1.05, 0.9, 0.45]], [v(0.6, -0.65, -0.45), v(0.2, -0.75, -0.65), v(0, -0.6, -0.8)]);
/** The same for the right hand. */
export const mirrored = (s: HandSpec): HandSpec => {
  const flip = (p: THREE.Vector3) => new THREE.Vector3(-p.x, p.y, p.z);
  return { forward: s.forward.clone(), thumbSide: flip(s.thumbSide), middleKnuckle: flip(s.middleKnuckle), pose: Object.fromEntries(Object.entries(s.pose).map(([k, all]) => [k, all.map(flip)])) };
};

// Contact near the distal palm crease, this far from the wrist toward the middle knuckle.
const PALM_CENTRE = 0.78;
// How wide a patch of skin round the palm's middle sets where the palm surface is. Any wider
// and it catches the ball of the thumb.
const PALM_PATCH = 0.006;
// Half a finger's thickness: a wrapped finger's joints stay this far out from the handle.
const FINGER_RADII: Record<Finger, number> = { index: 0.008, middle: 0.0085, ring: 0.008, pinky: 0.007, thumb: 0.009 };
/** How thick the glove's leather is, and how far its cuff runs up the arm from the wrist (m). */
const LEATHER = 0.001, CUFF = 0.034;
/** Fingers round a handle lie side by side: how far apart they are left, of how far apart the knuckles are. */
const CLOSE = 0.88;
type Rig = ReturnType<typeof articulateHand>;

export interface Hand {
  /** Resolves once the model is in. */
  ready: Promise<void>;
  // Equips once the model is ready. The weapon becomes a child of the palm's socket.
  holdWeapon(weapon: THREE.Object3D, hold: Hold): boolean;
  // Poses the hand part way from one pose to another. Holds follow their attach point, so this
  // is called every frame.
  blendPose(from: HandPose, to: HandPose, amount: number): void;
  /** From one pose through others in turn, each as far as its weight. */
  mix(first: HandPose, then: [HandPose, number][]): void;
  /** Back round the weapon it was given, with the fingers as far towards other grips on it as they weigh, one after the other. `off`: the hand itself goes to another place on it, this far, and the weapon stays where it is. */
  regrip(then: [Hold, number][], off?: [Hold, number]): void;
  // Wrist in the local space of the parent passed to loadHand.
  getWrist(out: THREE.Vector3): boolean;
  /** The knuckle of the middle finger, in the same space: from there to the wrist is the way the arm wants to go on. */
  getKnuckle(out: THREE.Vector3): boolean;
  /** The way from the little finger to the thumb, in the same space. */
  getSide(out: THREE.Vector3): boolean;
  /** Bends the glove's cuff to run on along the forearm: the way from the wrist to the elbow, in the same space. */
  bendWrist(toElbow: THREE.Vector3): void;
}

function aimChain(chain: THREE.Bone[], directions: THREE.Vector3[], rig: Rig): void {
  directions.forEach((direction, i) => {
    const current = rig.point(chain[i + 1]).sub(rig.point(chain[i])).normalize();
    rig.rotate(chain[i], new THREE.Quaternion().setFromUnitVectors(current, direction));
  });
}

// Two-link reach plus a pad direction: keeps the index inside the trigger guard and lets
// the opposed thumb rest on the closed fingers. Segment lengths never change.
function touchChain(chain: THREE.Bone[], target: THREE.Vector3, padDirection: THREE.Vector3,
  bendDirection: THREE.Vector3, rig: Rig): void {
  const start = rig.point(chain[0]);
  const lengths = chain.slice(1).map((bone, i) => rig.point(bone).distanceTo(rig.point(chain[i])));
  const distal = target.clone().addScaledVector(padDirection, -lengths[2]);
  const reach = distal.sub(start), direction = reach.clone().normalize();
  const distance = THREE.MathUtils.clamp(reach.length(), Math.abs(lengths[0] - lengths[1]) + 0.0001, lengths[0] + lengths[1] - 0.0001);
  const along = (lengths[0] ** 2 - lengths[1] ** 2 + distance ** 2) / (2 * distance);
  const height = Math.sqrt(Math.max(0, lengths[0] ** 2 - along ** 2));
  const bend = bendDirection.clone().addScaledVector(direction, -bendDirection.dot(direction)).normalize();
  const middle = start.clone().addScaledVector(direction, along).addScaledVector(bend, height);
  const end = start.clone().addScaledVector(direction, distance);
  aimChain(chain, [middle.clone().sub(start).normalize(), end.sub(middle).normalize(), padDirection], rig);
}

// Solve successive fixed-length phalanges against an oval handle cross-section. The pad
// clearance is different for each finger; the grip's depth follows its actual geometry.
function wrapChain(chain: THREE.Bone[], centre: THREE.Vector3, axis: THREE.Vector3, forward: THREE.Vector3,
  palmNormal: THREE.Vector3, radius: number, depth: number, rig: Rig, /** The middle finger's place along the handle: the others close up to it. */ middle: number, /** How far each joint goes on up the handle (m). */ rise = 0): void {
  for (let i = 0; i < chain.length - 1; i++) {
    const from = rig.point(chain[i]);
    const length = rig.point(chain[i + 1]).distanceTo(from);
    const offset = from.clone().sub(centre);
    const along = middle + (offset.dot(axis) - middle) * (i ? 1 : CLOSE) + rise;
    const current = rig.point(chain[i + 1]).sub(from).normalize();
    const start = Math.atan2(offset.dot(palmNormal) / radius, offset.dot(forward) / depth);
    const target = new THREE.Vector3();
    const at = (angle: number) => target.copy(centre).addScaledVector(axis, along)
      .addScaledVector(forward, depth * Math.cos(angle)).addScaledVector(palmNormal, radius * Math.sin(angle));
    let lo = start, hi = start;
    if (at(start).distanceToSquared(from) < length * length) {
      for (let step = 1; step <= 48; step++) {
        hi = start + Math.PI * step / 48;
        if (at(hi).distanceToSquared(from) >= length * length) break;
        lo = hi;
      }
      for (let step = 0; step < 20; step++) {
        const mid = (lo + hi) / 2;
        if (at(mid).distanceToSquared(from) < length * length) lo = mid; else hi = mid;
      }
    }
    at((lo + hi) / 2);
    const rotation = new THREE.Quaternion().setFromUnitVectors(current, target.sub(from).normalize());
    // Keep the distal joints from folding back on themselves on a thin handle.
    const limit = i === 0 ? 1.65 : i === 1 ? 1.92 : 1.4;
    const angle = rotation.angleTo(new THREE.Quaternion());
    if (angle > limit) rotation.slerp(new THREE.Quaternion(), 1 - limit / angle);
    rig.rotate(chain[i], rotation);
  }
}

// An object's world matrix from its local transforms as they are now, even mid-frame.
function currentWorld(object: THREE.Object3D, out: THREE.Matrix4): THREE.Matrix4 {
  out.identity();
  for (let node: THREE.Object3D | null = object; node; node = node.parent) {
    node.updateMatrix();
    out.premultiply(node.matrix);
  }
  return out;
}

// Adds a hand to the parent as soon as its model has loaded.
export function loadHand(parent: THREE.Object3D, url: string): Hand {
  const hand: Hand = { ready: Promise.resolve(), holdWeapon: () => false, blendPose: () => {}, mix: () => {}, regrip: () => {}, getWrist: () => false, getKnuckle: () => false, getSide: () => false, bendWrist: () => {} };

  hand.ready = Promise.all([new GLTFLoader().loadAsync(url), gloveSkin()]).then(([gltf, leather]) => {
    gltf.scene.name = url === RIGHT_HAND_MODEL ? 'Primary hand mesh' : 'Support hand mesh';
    let mesh: THREE.SkinnedMesh | undefined;
    gltf.scene.traverse((object) => {
      if (object instanceof THREE.SkinnedMesh) mesh = object;
    });
    if (!mesh) return;
    const sourceGeometry = mesh.geometry;
    mesh.geometry = refineHandSurface(sourceGeometry);
    sourceGeometry.dispose();

    mesh.frustumCulled = false;
    mesh.castShadow = false;
    mesh.receiveShadow = true;
    mesh.material = leather;

    const bones = new Map(mesh.skeleton.bones.map((bone) => [bone.name, bone]));
    const position = (name: string) => bones.get(name)!.position.clone();

    // Build the hand's own axes from its joints, then turn them onto the target axes.
    const knuckle = position('middle-finger-phalanx-proximal');
    const forward = knuckle.clone().sub(position('wrist')).normalize();
    const across = position('index-finger-phalanx-proximal').sub(position('pinky-finger-phalanx-proximal'));
    const side = forward.clone().cross(across).normalize();
    const thumbSide = side.clone().cross(forward).normalize();
    const palmNormal = url === RIGHT_HAND_MODEL ? side.clone().negate() : side.clone();

    // the leather over the hand, and the glove's cuff, which runs on a little way up the arm
    const vertexPositions = mesh.geometry.attributes.position, outward = mesh.geometry.attributes.normal, wristOrigin = position('wrist'), point = new THREE.Vector3(), out_ = new THREE.Vector3();
    const upHand = new Float32Array(vertexPositions.count);
    // the model's wrist is cut off on a slant: the flat end tells how, and the cuff is drawn out to end level
    const cut = new THREE.Vector3(), slant = new THREE.Vector3(); let ends = 0;
    for (let i = 0; i < vertexPositions.count; i++) if (out_.fromBufferAttribute(outward, i).dot(forward) < -0.85 && point.fromBufferAttribute(vertexPositions, i).sub(wristOrigin).dot(forward) < 0) { cut.add(point); slant.add(out_); ends++; }
    cut.divideScalar(Math.max(ends, 1)); slant.normalize();
    const tailAt = (p: THREE.Vector3) => { const a = p.dot(forward), off = p.clone().addScaledVector(forward, -a), c = cut.dot(forward), level = cut.clone().addScaledVector(forward, -c); return Math.min(-0.004, c - off.sub(level).dot(slant) / slant.dot(forward)); };
    for (let i = 0; i < vertexPositions.count; i++) {
      point.fromBufferAttribute(vertexPositions, i).addScaledVector(out_.fromBufferAttribute(outward, i), LEATHER);
      const from = point.clone().sub(wristOrigin), along = from.dot(forward), to = along < 0 ? (along / tailAt(from)) * -CUFF : along; point.addScaledVector(forward, to - along);
      upHand[i] = to; vertexPositions.setXYZ(i, point.x, point.y, point.z);
    }
    vertexPositions.needsUpdate = true;

    // The palm: its middle, and the skin over it, from the joints and the mesh. The models are
    // mirror images, so the palm is on the opposite side of the hand's axes in each.
    const palmCentre = position('wrist').lerp(knuckle, PALM_CENTRE);
    let palmDepth = 0;
    for (let i = 0; i < vertexPositions.count; i++) {
      point.fromBufferAttribute(vertexPositions, i).sub(palmCentre);
      const out = point.dot(palmNormal);
      if (out > palmDepth && point.addScaledVector(palmNormal, -out).length() < PALM_PATCH) palmDepth = out;
    }
    const palmAnchor = palmCentre.clone().addScaledVector(palmNormal, palmDepth);
    const inHand = ([x, y, z]: Vec) => forward.clone().multiplyScalar(x)
      .addScaledVector(thumbSide, y).addScaledVector(palmNormal, z).normalize();
    // Turns the hand's own axes onto an attach point's: fingers to x, thumb to y.
    const toSocket = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(forward, thumbSide, side).invert());
    const curlAxis = forward.clone().cross(palmNormal).normalize();

    const rig = articulateHand(mesh);
    const boneList = mesh.skeleton.bones;
    const bind = boneList.map(bone => ({ position: bone.position.clone(), quaternion: bone.quaternion.clone() }));
    const weaponSocket = new THREE.Object3D();
    weaponSocket.name = url === RIGHT_HAND_MODEL ? 'Right hand weapon socket' : 'Left hand weapon socket';
    weaponSocket.position.copy(palmAnchor);
    weaponSocket.quaternion.copy(toSocket).invert();
    rig.armature.add(weaponSocket);
    rig.palm.attach(weaponSocket);
    // The cuff bends over from the hand to the forearm across the wrist, so there is no edge where they meet.
    const forearm = new THREE.Bone(); forearm.name = 'forearm'; forearm.position.copy(wristOrigin); rig.armature.add(forearm); rig.wrist.attach(forearm);
    { const skeleton = mesh.skeleton, at = boneList.length, ids = mesh.geometry.getAttribute('skinIndex'), much = mesh.geometry.getAttribute('skinWeight'); rig.armature.updateWorldMatrix(true, true);
      for (let i = 0; i < upHand.length; i++) {
        const share = 1 - THREE.MathUtils.smoothstep(upHand[i], -0.015, 0.016); if (share < 0.004) continue;
        let least = 0; for (let j = 1; j < 4; j++) if (much.getComponent(i, j) < much.getComponent(i, least)) least = j;
        const left = 1 - much.getComponent(i, least); for (let j = 0; j < 4; j++) much.setComponent(i, j, j === least ? share : (much.getComponent(i, j) / Math.max(left, 1e-6)) * (1 - share)); ids.setComponent(i, least, at);
      }
      mesh.skeleton = new THREE.Skeleton([...skeleton.bones, forearm], [...skeleton.boneInverses, forearm.matrixWorld.clone().invert()]); skeleton.dispose(); }
    const straight = forearm.quaternion.clone(), backward = forward.clone().negate(), bendTo = new THREE.Quaternion(), wristWay = new THREE.Vector3(), unturn = new THREE.Quaternion();
    hand.bendWrist = (toElbow) => { forearm.quaternion.copy(straight); forearm.updateWorldMatrix(true, false); wristWay.copy(toElbow).applyQuaternion(unturn.copy(gltf.scene.quaternion).invert()); rig.rotate(forearm, bendTo.setFromUnitVectors(backward, wristWay.normalize())); };
    hand.getSide = (out) => { out.copy(thumbSide).applyQuaternion(gltf.scene.quaternion); return true; };

    // The joints a fitted hold bends, each about its own axes: the same numbers do the same in both hands.
    const mirror = url === RIGHT_HAND_MODEL ? 1 : -1, DEG = Math.PI / 180, turn = new THREE.Quaternion(), X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1);
    const by = (bone: THREE.Bone, about: THREE.Vector3, degrees: number) => bone.quaternion.multiply(turn.setFromAxisAngle(about, degrees * DEG));
    const cupped = ['ring', 'pinky'].map((f) => bones.get(`${f}-finger-metacarpal`)!), hollow = cupped.map((bone) => curlAxis.clone().applyQuaternion(rig.armature.getWorldQuaternion(new THREE.Quaternion())).applyQuaternion(bone.getWorldQuaternion(new THREE.Quaternion()).invert()));
    const bendJoints = (b: number[]) => {
      (['index', 'middle', 'ring', 'pinky'] as const).forEach((f, i) => { const c = CHAINS[f].map((n) => bones.get(n)!), k = i * 4; by(c[0], Y, mirror * b[k + 1]); by(c[0], X, -b[k]); by(c[1], X, -b[k + 2]); by(c[2], X, -b[k + 3]); });
      const c = CHAINS.thumb.map((n) => bones.get(n)!); by(c[0], Y, mirror * b[17]); by(c[0], X, -b[16]); by(c[0], Z, mirror * b[18]); by(c[1], X, -b[19]); by(c[2], X, -b[20]);
      cupped.forEach((bone, i) => by(bone, hollow[i], (b[21] * (i + 1)) / 2));
    };

    parent.add(gltf.scene);

    // A pose worked out once: the fingers, and where the hand sits. For a hold that is in the
    // attach point's frame; for a hand-made pose, in the parent's.
    interface SolvedPose {
      position: THREE.Vector3;
      quaternion: THREE.Quaternion;
      joints: { position: THREE.Vector3; quaternion: THREE.Quaternion }[];
    }
    const resetBones = () => boneList.forEach((bone, i) => { bone.position.copy(bind[i].position); bone.quaternion.copy(bind[i].quaternion); });
    const joints = () => boneList.map(bone => ({ position: bone.position.clone(), quaternion: bone.quaternion.clone() }));

    const solvedSpecs = new Map<HandSpec, SolvedPose>();
    const solveSpec = (target: HandSpec): SolvedPose => {
      const cached = solvedSpecs.get(target);
      if (cached) return cached;
      resetBones();
      const targetSide = target.forward.clone().cross(target.thumbSide).normalize();
      const targetUp = targetSide.clone().cross(target.forward).normalize();
      const basis = new THREE.Matrix4().makeBasis(target.forward, targetUp, targetSide);
      const source = new THREE.Matrix4().makeBasis(forward, thumbSide, side);
      const rotation = new THREE.Quaternion().setFromRotationMatrix(basis.multiply(source.invert()));
      const inverse = rotation.clone().invert();
      for (const [finger, directions] of Object.entries(target.pose)) {
        aimChain(CHAINS[finger as Finger].map(name => bones.get(name)!), directions.map(direction => direction.clone().applyQuaternion(inverse)), rig);
      }
      const value = {
        position: target.middleKnuckle.clone().sub(rig.point(bones.get('middle-finger-phalanx-proximal')!).applyQuaternion(rotation)),
        quaternion: rotation,
        joints: joints(),
      };
      solvedSpecs.set(target, value); return value;
    };

    // Holds are worked out once per grip and weapon contact profile.
    const solvedHolds = new Map<Grip, Map<THREE.Object3D, SolvedPose>>();
    const solveHold = (grip: Grip, socket: Hold['socket']): SolvedPose => {
      const bySocket = solvedHolds.get(grip) ?? new Map<THREE.Object3D, SolvedPose>();
      solvedHolds.set(grip, bySocket);
      const cached = bySocket.get(socket);
      if (cached) return cached;
      resetBones();
      if (grip.fit) {
        const quaternion = new THREE.Quaternion(...grip.fit.turn).normalize(); bendJoints(grip.fit.bends);
        const value = { position: new THREE.Vector3(...grip.fit.at).multiplyScalar(0.001).sub(palmAnchor.clone().applyQuaternion(quaternion)), quaternion, joints: joints() };
        bySocket.set(socket, value); return value;
      }
      const { radius, depth } = (socket as HandSocket).userData;
      for (const [finger, amount] of [['ring', 0.5], ['pinky', 1]] as const) {
        rig.rotate(bones.get(`${finger}-finger-metacarpal`)!, new THREE.Quaternion().setFromAxisAngle(curlAxis, grip.cup * amount));
      }
      // The handle lies along the knuckles, its centre a radius in from the palm's skin.
      const centre = palmAnchor.clone().addScaledVector(palmNormal, radius);
      for (const finger of Object.keys(CHAINS) as Finger[]) {
        const chain = CHAINS[finger].map(name => bones.get(name)!);
        if (grip.wrap.includes(finger)) wrapChain(chain, centre, thumbSide, forward, palmNormal,
          radius + FINGER_RADII[finger], depth + FINGER_RADII[finger], rig, rig.point(bones.get(CHAINS.middle[0])!).sub(centre).dot(thumbSide));
        else if (grip.pose[finger]) aimChain(chain, grip.pose[finger]!.map(inHand), rig);
      }
      if (grip.thumb === 'round') { const chain = CHAINS.thumb.map((name) => bones.get(name)!); wrapChain(chain, centre, thumbSide, forward.clone().negate(), palmNormal, radius + FINGER_RADII.thumb, depth + FINGER_RADII.thumb, rig, rig.point(chain[0]).sub(centre).dot(thumbSide), 0.008); }
      if (grip.thumb === 'over') touchChain(CHAINS.thumb.map((name) => bones.get(name)!), palmAnchor.clone().addScaledVector(forward, 0.046).addScaledVector(thumbSide, 0.03).addScaledVector(palmNormal, radius * 2 + FINGER_RADII.thumb * 0.9), forward.clone().multiplyScalar(0.8).addScaledVector(thumbSide, -0.25).addScaledVector(palmNormal, -0.45).normalize(), palmNormal, rig);
      if (grip.opposeThumb) {
        const target = rig.point(bones.get(CHAINS.index[1])!).lerp(rig.point(bones.get(CHAINS.middle[1])!), 0.35)
          .addScaledVector(palmNormal, 0.008);
        touchChain(CHAINS.thumb.map(name => bones.get(name)!), target, thumbSide.clone().negate(), forward, rig);
      }
      const value = {
        position: palmAnchor.clone().applyQuaternion(toSocket).negate(),
        quaternion: toSocket.clone(),
        joints: joints(),
      };
      bySocket.set(socket, value); return value;
    };

    const parentWorld = new THREE.Matrix4();
    const socketWorld = new THREE.Matrix4();
    const placed = new THREE.Matrix4();
    const ignoredScale = new THREE.Vector3();
    const one = new THREE.Vector3(1, 1, 1);
    // Where a pose puts the hand in its parent's space, right now.
    const place = (pose: HandPose, at: THREE.Vector3, facing: THREE.Quaternion): SolvedPose => {
      if (!('socket' in pose)) {
        const solved = solveSpec(pose);
        at.copy(solved.position);
        facing.copy(solved.quaternion);
        return solved;
      }
      const solved = solveHold(pose.grip, pose.socket);
      currentWorld(parent, parentWorld).invert();
      currentWorld(pose.socket, socketWorld);
      placed.compose(solved.position, solved.quaternion, one).premultiply(socketWorld).premultiply(parentWorld);
      placed.decompose(at, facing, ignoredScale);
      return solved;
    };
    const fromPosition = new THREE.Vector3(), toPosition = new THREE.Vector3();
    const fromQuaternion = new THREE.Quaternion(), toQuaternion = new THREE.Quaternion();

    hand.blendPose = (fromPose, toPose, amount) => {
      const a = place(fromPose, fromPosition, fromQuaternion);
      const b = place(toPose, toPosition, toQuaternion);
      const t = THREE.MathUtils.clamp(amount, 0, 1);
      gltf.scene.position.copy(fromPosition).lerp(toPosition, t);
      gltf.scene.quaternion.copy(fromQuaternion).slerp(toQuaternion, t);
      boneList.forEach((bone, i) => {
        bone.position.copy(a.joints[i].position).lerp(b.joints[i].position, t);
        bone.quaternion.copy(a.joints[i].quaternion).slerp(b.joints[i].quaternion, t);
      });
      rig.updateFolds();
    };
    const towards = (pose: SolvedPose, t: number) => boneList.forEach((bone, i) => { bone.position.lerp(pose.joints[i].position, t); bone.quaternion.slerp(pose.joints[i].quaternion, t); });
    hand.mix = (first, then) => {
      const a = place(first, fromPosition, fromQuaternion);
      gltf.scene.position.copy(fromPosition); gltf.scene.quaternion.copy(fromQuaternion);
      boneList.forEach((bone, i) => { bone.position.copy(a.joints[i].position); bone.quaternion.copy(a.joints[i].quaternion); });
      for (const [pose, t] of then) if (t > 0.001) {
        const b = place(pose, toPosition, toQuaternion);
        gltf.scene.position.lerp(toPosition, t); gltf.scene.quaternion.slerp(toQuaternion, t); towards(b, t);
      }
      rig.updateFolds();
    };
    const home = { position: new THREE.Vector3(), quaternion: new THREE.Quaternion(), hold: null as Hold | null };
    let equipped: THREE.Object3D | undefined, moved = false;
    const kept = new THREE.Matrix4(), weaponWorld = new THREE.Matrix4(), palmWorld = new THREE.Matrix4();
    hand.regrip = (then, off) => {
      if (!home.hold) return;
      if (moved && equipped) { kept.decompose(equipped.position, equipped.quaternion, equipped.scale); moved = false; }
      const a = solveHold(home.hold.grip, home.hold.socket);
      gltf.scene.position.copy(home.position); gltf.scene.quaternion.copy(home.quaternion);
      boneList.forEach((bone, i) => { bone.position.copy(a.joints[i].position); bone.quaternion.copy(a.joints[i].quaternion); });
      for (const [other, t] of then) if (t > 0.001) towards(solveHold(other.grip, other.socket), Math.min(1, t));
      if (off && off[1] > 0.001 && equipped) {
        equipped.updateMatrix(); kept.copy(equipped.matrix); moved = true; currentWorld(equipped, weaponWorld);
        const t = Math.min(1, off[1]), b = place(off[0], toPosition, toQuaternion); gltf.scene.position.lerp(toPosition, t); gltf.scene.quaternion.slerp(toQuaternion, t); towards(b, t);
        currentWorld(weaponSocket, palmWorld).invert().multiply(weaponWorld).decompose(equipped.position, equipped.quaternion, equipped.scale);
      }
      rig.updateFolds();
    };
    const unequippedTransforms = new Map<THREE.Object3D, THREE.Matrix4>();
    hand.holdWeapon = (weapon, hold) => {
      if (equipped === weapon) return true;
      moved = false;
      if (!unequippedTransforms.has(weapon)) {
        const local = currentWorld(parent, new THREE.Matrix4()).invert().multiply(currentWorld(weapon, new THREE.Matrix4()));
        unequippedTransforms.set(weapon, local);
      }
      // Restore its authored placement when putting a weapon away. A wrist animation must
      // not accumulate into the next equip's offset. Detach before solving the next grip.
      if (equipped) {
        parent.add(equipped);
        unequippedTransforms.get(equipped)!.decompose(equipped.position, equipped.quaternion, equipped.scale);
      }
      hand.blendPose(hold, hold, 0);
      home.position.copy(gltf.scene.position); home.quaternion.copy(gltf.scene.quaternion); home.hold = hold;
      weaponSocket.attach(weapon);
      equipped = weapon;
      return true;
    };
    hand.getKnuckle = out => { out.copy(rig.point(bones.get(CHAINS.middle[0])!)).applyQuaternion(gltf.scene.quaternion).add(gltf.scene.position); return true; };
    hand.getWrist = out => {
      out.copy(rig.point(bones.get('wrist')!)).applyQuaternion(gltf.scene.quaternion).add(gltf.scene.position);
      return true;
    };
  });

  return hand;
}
