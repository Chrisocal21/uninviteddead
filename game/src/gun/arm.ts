/** An arm in one piece: a flannel sleeve from the cuff over the elbow to the shoulder, with folds in the cloth. The glove on the hand bends into it at the wrist. */
import * as THREE from 'three/webgpu';
import { mulberry32 } from '../land/util/rng';

/** Bone lengths (m), and where the sleeve's cuff starts, from the wrist. */
export const UPPER = 0.3, FORE = 0.27, OPENING = 0.022;
const LONG = FORE + UPPER + 0.2, AROUND = 44, ALONG = 120, BAND = 0.05;
const ease = (v: number, a: number, b: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
/** How the roll of the hand dies out up the forearm: all of it at the cuff, none at the elbow. */
const ROLLS = [1, 0.66, 0.33, 0], ROLL_AT = [0.05, 0.11, 0.17, 0.225];

/** How thick the sleeve is, `z` from the wrist: a flat cuff, full just above it, and slack at the elbow. */
function thickness(z: number) {
  const cuff = 0.0375, sleeve = 0.0445 + 0.011 * ease(z, 0.08, 0.24) + 0.009 * ease(z, 0.32, 0.55);
  return z < OPENING + BAND ? cuff + 0.0015 * ease(z, OPENING, OPENING + BAND) : cuff + 0.0015 + (sleeve - cuff - 0.0015) * ease(z, OPENING + BAND, OPENING + BAND + 0.018);
}
/** Creases: each runs part of the way round, slanting, deep in the middle and gone at its ends. More of them where cloth bunches: over the cuff and round the elbow. */
function creases() {
  const random = mulberry32(77), all: { z: number; at: number; wide: number; slant: number; deep: number; thick: number }[] = [];
  const add = (n: number, from: number, to: number, deep: number) => { for (let i = 0; i < n; i++) all.push({ z: from + ((i + random()) / n) * (to - from), at: random() * Math.PI * 2, wide: 0.9 + random() * 1.1, slant: (random() - 0.5) * 0.05, deep: deep * (0.6 + 0.7 * random()), thick: 0.0055 + 0.004 * random() }); };
  add(9, 0.085, 0.14, 0.0042); add(6, 0.14, 0.21, 0.003); add(12, 0.215, 0.335, 0.0055); add(8, 0.34, 0.6, 0.004);
  return (z: number, a: number) => {
    let h = 0;
    for (const c of all) { let d = a - c.at; d = Math.atan2(Math.sin(d), Math.cos(d)); const k = 1 - (d / c.wide) ** 2; if (k <= 0) continue; const o = (z - c.z - c.slant * d) / c.thick; h += c.deep * k * k * (0.55 * Math.exp(-((o - 1.5) ** 2) / 1.6) + 0.55 * Math.exp(-((o + 1.5) ** 2) / 1.6) - Math.exp(-o * o)); }
    return h;
  };
}

/** The sleeve, lying along +z from the wrist at the origin, with its weights for the bones below. */
function sleeveGeometry(): THREE.BufferGeometry {
  const fold = creases(), position: number[] = [], uv: number[] = [], colour: number[] = [], bones: number[] = [], weights: number[] = [], index: number[] = [], W = AROUND + 1;
  // it starts a little way inside the cuff, so you see an edge with some thickness to it and not a paper tube
  const rings: [number, number, number][] = [[OPENING + 0.018, -0.0035, 0.25], [OPENING + 0.004, -0.0032, 0.55], [OPENING, -0.0016, 0.9], [OPENING + 0.0004, 0.0002, 1], [OPENING + 0.0022, 0.0006, 1]];
  for (let i = 0; i <= ALONG; i++) rings.push([OPENING + 0.004 + (LONG - OPENING - 0.004) * (i / ALONG), 0, 1]);
  let v = 0, was = rings[0][0];
  for (const [z, inset, light] of rings) {
    v += Math.abs(z - was); was = z; const r = thickness(z), oval = 1 - ease(z, 0.06, 0.2), above = ease(z, OPENING + BAND - 0.002, OPENING + BAND + 0.02), hem = z < OPENING + BAND ? 0.0011 * Math.exp(-(((z - OPENING - BAND + 0.004) / 0.0022) ** 2)) : 0;
    for (let j = 0; j <= AROUND; j++) {
      const a = (j / AROUND) * Math.PI * 2, f = inset < 0 ? 0 : fold(z, a) * above, gather = 0.0011 * Math.sin(a * 17) * Math.exp(-(((z - OPENING - BAND - 0.008) / 0.012) ** 2)) * above, q = r + inset + f + gather - hem;
      position.push(Math.cos(a) * q * (1 + 0.09 * oval), Math.sin(a) * q * (1 - 0.13 * oval), z); uv.push((j / AROUND) * 3, v / 0.093);
      const shade = light * (1 - Math.min(0.55, Math.max(0, -f / 0.0042) * 0.55)) * (1 - 0.35 * Math.exp(-(((z - OPENING - BAND - 0.004) / 0.004) ** 2))); colour.push(shade, shade, shade);
      const w = [0, 0, 0, 0, 0, 0], elbow = ease(z, FORE - 0.055, FORE), past = ease(z, FORE, FORE + 0.055); // three across the elbow, so it stays round when it bends
      let b = 0; while (b < 2 && z > ROLL_AT[b + 1]) b++; const t = ease(z, ROLL_AT[b], ROLL_AT[b + 1]); w[b] = (1 - t) * (1 - elbow); w[b + 1] = t * (1 - elbow); w[4] = elbow * (1 - past); w[5] = past;
      const most = w.map((x, k) => [k, x]).sort((x, y) => y[1] - x[1]).slice(0, 4); bones.push(...most.map((x) => x[0])); weights.push(...most.map((x) => x[1]));
    }
  }
  for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < AROUND; j++) { const k = i * W + j; index.push(k, k + 1, k + W, k + W, k + 1, k + W + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(colour, 3));
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(bones, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(weights, 4)); g.setIndex(index); g.computeVertexNormals();
  const n = g.getAttribute('normal'); for (let i = 0; i < rings.length; i++) { const a = i * W, b = a + AROUND, x = n.getX(a) + n.getX(b), y = n.getY(a) + n.getY(b), z = n.getZ(a) + n.getZ(b), l = Math.hypot(x, y, z) || 1; for (const k of [a, b]) n.setXYZ(k, x / l, y / l, z / l); }
  return g;
}

let shape: THREE.BufferGeometry | null = null;
export type Arm = ReturnType<typeof createArm>;
/** `side`: 1 for the right. Bones hang free in the holder, each placed in its own terms by `pose`. */
export function createArm(name: string, side: number, sleeve: THREE.Material, button: THREE.Material) {
  const object = new THREE.Group(), bones = Array.from({ length: 6 }, (_, i) => { const b = new THREE.Bone(); b.position.z = i > 3 ? FORE : 0; return b; }), fore = bones[3], elbowBone = bones[4], upper = bones[5];
  object.name = name; fore.name = `${name}, forearm`; upper.name = `${name}, upper arm`; object.add(...bones); object.updateMatrixWorld(true);
  const mesh = new THREE.SkinnedMesh((shape ??= sleeveGeometry()), sleeve); mesh.name = `${name}, sleeve`; mesh.frustumCulled = false; object.add(mesh); mesh.bind(new THREE.Skeleton(bones), new THREE.Matrix4());
  const stud = new THREE.Mesh(new THREE.CylinderGeometry(0.0044, 0.0048, 0.0024, 18), button); stud.position.set(-0.0405, -0.004, OPENING + 0.026); stud.rotation.z = Math.PI / 2; bones[0].add(stud);
  const x = new THREE.Vector3(), y = new THREE.Vector3(), z = new THREE.Vector3(), across = new THREE.Vector3(), basis = new THREE.Matrix4(), roll = new THREE.Quaternion(), ahead = new THREE.Vector3(0, 0, 1);
  /** Turns a bone so it runs from here to there, with its x as near to the view's right as it goes. */
  const lie = (bone: THREE.Object3D, from: THREE.Vector3, to: THREE.Vector3) => { z.copy(to).sub(from).normalize(); x.set(1, 0, 0).addScaledVector(z, -z.x).normalize(); y.copy(z).cross(x); bone.quaternion.setFromRotationMatrix(basis.makeBasis(x, y, z)); };
  let last = 0;
  return {
    object, fore,
    /** `thumbward`: from the little finger to the thumb, which the cuff turns with. */
    pose(wrist: THREE.Vector3, elbow: THREE.Vector3, shoulder: THREE.Vector3, thumbward: THREE.Vector3) {
      lie(upper, elbow, shoulder); lie(fore, wrist, elbow); upper.position.copy(elbow); elbowBone.position.copy(elbow); elbowBone.quaternion.copy(fore.quaternion).slerp(upper.quaternion, 0.5);
      across.copy(thumbward).addScaledVector(z, -thumbward.dot(z)); let turn = Math.atan2(across.dot(y), across.dot(x)) - (side > 0 ? Math.PI * 0.75 : Math.PI * 0.25); turn = Math.atan2(Math.sin(turn), Math.cos(turn));
      if (Math.abs(turn - last) > Math.PI) turn += turn < last ? Math.PI * 2 : -Math.PI * 2; if (Math.abs(turn) > 3.6) turn -= Math.sign(turn) * Math.PI * 2; last = turn; // it does not flip over at half a turn
      for (let i = 0; i < 4; i++) { bones[i].position.copy(wrist); if (i < 3) bones[i].quaternion.copy(fore.quaternion).multiply(roll.setFromAxisAngle(ahead, turn * ROLLS[i])); }
    },
  };
}
