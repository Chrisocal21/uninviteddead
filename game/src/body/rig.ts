/** Works a body's bones by where its joints should be, whatever a clip made of them. For any body with the 28 Meshy bones. */
import * as THREE from 'three/webgpu';
import type { Vec } from '../gun/cast';
import type { Part, Ragdoll } from './ragdoll';

const SIDES = ['Left', 'Right'] as const;
export const JOINTS = ['Hips', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head', ...SIDES.flatMap((s) => [`${s}Arm`, `${s}ForeArm`, `${s}Hand`, `${s}UpLeg`, `${s}Leg`, `${s}Foot`] as const)] as const;
const ENDS = ['HeadTop_End', 'LeftHandMiddle4', 'RightHandMiddle4', 'LeftToeBase', 'RightToeBase'] as const;
export type Joint = (typeof JOINTS)[number] | (typeof ENDS)[number];
const PARTS: Record<Part, Joint> = {
  hipL: 'LeftUpLeg', hipR: 'RightUpLeg', waist: 'Spine1', shoL: 'LeftArm', shoR: 'RightArm', neck: 'Neck', head: 'Head', elbL: 'LeftForeArm', elbR: 'RightForeArm', hanL: 'LeftHand', hanR: 'RightHand',
  kneL: 'LeftLeg', kneR: 'RightLeg', ankL: 'LeftFoot', ankR: 'RightFoot', toeL: 'LeftToeBase', toeR: 'RightToeBase',
};
const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), s = new THREE.Vector3(), q = new THREE.Quaternion(), r = new THREE.Quaternion(), m = new THREE.Matrix4(), n = new THREE.Matrix4();

export class Rig {
  readonly bones: Record<Joint, THREE.Object3D>;
  /** The bones as the clips left them. */
  private plain: THREE.Quaternion[] = []; private seat = new THREE.Vector3();
  constructor(body: THREE.Object3D) { this.bones = Object.fromEntries([...JOINTS, ...ENDS].map((k) => { const o = [k, k.replace('Middle4', 'Middle3')].flatMap((n) => [`mixamorig${n}`, `mixamorig:${n}`]).map((n) => body.getObjectByName(n)).find((b) => b); if (!o) throw new Error(`this body has no ${k}`); return [k, o]; })) as Rig['bones']; }

  keep() { JOINTS.forEach((k, i) => { (this.plain[i] ??= new THREE.Quaternion()).copy(this.bones[k].quaternion); }); this.seat.copy(this.bones.Hips.position); }
  /** Take everything off again. The clips only write a bone when it changes, so this comes before each of their updates. */
  back() { if (this.plain.length) { JOINTS.forEach((k, i) => this.bones[k].quaternion.copy(this.plain[i])); this.bones.Hips.position.copy(this.seat); } }
  /** Only this much of what was done to these bones since `keep`. */
  only(joints: Joint[], share: number) { for (const k of joints) { const i = (JOINTS as readonly string[]).indexOf(k); this.bones[k].quaternion.slerpQuaternions(this.plain[i], q.copy(this.bones[k].quaternion), share); } }

  at(k: Joint, out: THREE.Vector3) { return out.setFromMatrixPosition(this.bones[k].matrixWorld); }
  /** Bring one bone's place up to date; its parents must be. */
  fresh(...ks: Joint[]) { for (const k of ks) this.bones[k].updateWorldMatrix(false, false); }
  /** Turn a bone in the world. */
  turn(k: Joint, by: THREE.Quaternion) {
    const o = this.bones[k];
    o.parent!.matrixWorld.decompose(a, r, s);
    o.quaternion.premultiply(r).premultiply(by).premultiply(r.invert());
  }
  /** Point a bone so the next joint lies along `d` (one metre long, in the world). Works down from the body: parents first. */
  point(k: Joint, next: Joint, d: THREE.Vector3) {
    let o: THREE.Object3D | null = this.bones[next]; const chain: THREE.Object3D[] = [];
    while (o && o !== this.bones[k]) { chain.push(o); o = o.parent; }
    this.fresh(k); for (const e of chain.reverse()) e.updateWorldMatrix(false, false);
    this.at(k, b); this.at(next, c).sub(b).normalize();
    this.turn(k, q.setFromUnitVectors(c, d));
    this.fresh(k); for (const e of chain) e.updateWorldMatrix(false, false);
  }

  /** Bend a limb so its end comes to `to`, or as near as it can. The middle joint stands out towards `out`. */
  reach(top: Joint, mid: Joint, end: Joint, to: THREE.Vector3, out: THREE.Vector3) {
    this.fresh(top, mid, end);
    const h = this.at(top, new THREE.Vector3()), k = this.at(mid, new THREE.Vector3()), e = this.at(end, new THREE.Vector3()), l0 = h.distanceTo(k), l1 = k.distanceTo(e);
    const line = to.clone().sub(h), d = Math.min((l0 + l1) * 0.995, Math.max(Math.abs(l0 - l1) + 0.05, line.length())); line.normalize();
    const along = (d * d + l0 * l0 - l1 * l1) / (2 * d), off = Math.sqrt(Math.max(0, l0 * l0 - along * along)), side = out.clone().addScaledVector(line, -out.dot(line)).normalize();
    k.copy(line).multiplyScalar(along).addScaledVector(side, off); e.copy(line).multiplyScalar(d).sub(k).normalize();
    this.point(top, mid, k.normalize()); this.point(mid, end, e);
  }

  /** Where every weight of a falling body starts. */
  parts(): Record<Part, Vec> { return Object.fromEntries(Object.entries(PARTS).map(([p, k]) => { const v = this.at(k, new THREE.Vector3()); return [p, { x: v.x, y: v.y, z: v.z }]; })) as Record<Part, Vec>; }

  /** Call as it dies, then `drape` each frame after. */
  limp(doll: Ragdoll) {
    const start = JOINTS.map((k) => this.bones[k].quaternion.clone()), frame = (ribs: boolean, out: THREE.Matrix4) => { const f = doll.facing(ribs), z = f.fore, y = f.up; return out.makeBasis(new THREE.Vector3(y.y * z.z - y.z * z.y, y.z * z.x - y.x * z.z, y.x * z.y - y.y * z.x), new THREE.Vector3(y.x, y.y, y.z), new THREE.Vector3(z.x, z.y, z.z)); };
    const world = (k: Joint) => { const w = new THREE.Quaternion(); this.bones[k].matrixWorld.decompose(a, w, s); return w; };
    const hips = new THREE.Quaternion().setFromRotationMatrix(frame(false, m)).invert().multiply(world('Hips')), ribs = new THREE.Quaternion().setFromRotationMatrix(frame(true, m)).invert().multiply(world('Spine2'));
    const mid = new THREE.Vector3(), way = new THREE.Vector3(), want = new THREE.Quaternion(), part = new THREE.Quaternion(), id = new THREE.Quaternion();
    const between = () => { const l = doll.at('hipL'), g = doll.at('hipR'); return mid.set((l.x + g.x) / 2, (l.y + g.y) / 2, (l.z + g.z) / 2); };
    const line = (from: Part, to: Part) => { const f = doll.at(from), t = doll.at(to); return way.set(t.x - f.x, t.y - f.y, t.z - f.z).normalize(); };
    this.drape = () => {
      JOINTS.forEach((k, i) => this.bones[k].quaternion.copy(start[i]));
      const h = this.bones.Hips, up = h.parent!;
      up.matrixWorld.decompose(a, r, s);
      h.quaternion.setFromRotationMatrix(frame(false, m)).multiply(hips).premultiply(r.invert());
      // seat the hips so both hip joints land on their weights
      this.fresh('Hips', 'LeftUpLeg', 'RightUpLeg');
      between(); this.at('LeftUpLeg', a).add(this.at('RightUpLeg', b)).multiplyScalar(0.5); this.at('Hips', b).add(mid.sub(a));
      h.position.copy(b.applyMatrix4(n.copy(up.matrixWorld).invert())); this.fresh('Hips', 'Spine', 'Spine1', 'Spine2');
      // the back shares the bend between its three bones
      want.setFromRotationMatrix(frame(true, m)).multiply(ribs);
      for (const [k, share] of [['Spine', 1 / 3], ['Spine1', 1 / 2], ['Spine2', 1]] as const) { this.bones.Spine2.matrixWorld.decompose(a, r, s); part.copy(want).multiply(r.invert()); this.turn(k, q.slerpQuaternions(id, part, share)); this.fresh('Spine', 'Spine1', 'Spine2'); }
      for (const e of this.bones.Spine2.children) e.updateWorldMatrix(false, false);
      this.point('Neck', 'Head', line('neck', 'head'));
      for (const [S, x] of [['Left', 'L'], ['Right', 'R']] as const) {
        this.point(`${S}Arm`, `${S}ForeArm`, line(`sho${x}`, `elb${x}`)); this.point(`${S}ForeArm`, `${S}Hand`, line(`elb${x}`, `han${x}`));
        this.fresh(`${S}UpLeg`); this.point(`${S}UpLeg`, `${S}Leg`, line(`hip${x}`, `kne${x}`)); this.point(`${S}Leg`, `${S}Foot`, line(`kne${x}`, `ank${x}`)); this.point(`${S}Foot`, `${S}ToeBase`, line(`ank${x}`, `toe${x}`));
      }
    };
  }
  drape: () => void = () => {};
}
