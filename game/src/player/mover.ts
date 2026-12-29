/** Lays the heroes' recorded moves on a body: one small file of turns, put on each body's own bones however long its limbs are. Which move, and when, is in `moves.ts`. */
import * as THREE from 'three/webgpu';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { Rig } from '../body/rig';
import type { Move } from './moves';

const SIDES = ['Left', 'Right'] as const;
export const BONES = ['Hips', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head', ...SIDES.flatMap((s) => [`${s}Shoulder`, `${s}Arm`, `${s}ForeArm`, `${s}Hand`, `${s}UpLeg`, `${s}Leg`, `${s}Foot`, `${s}ToeBase`] as const)] as const;
export type Bone = (typeof BONES)[number];
const N = BONES.length, on = (k: string) => (BONES as readonly string[]).indexOf(k);
/** Limbs that do not rest quite alike in all bodies, and the joint each points at. */
const LIMBS = SIDES.flatMap((s) => [[`${s}Arm`, `${s}ForeArm`], [`${s}ForeArm`, `${s}Hand`], [`${s}UpLeg`, `${s}Leg`], [`${s}Leg`, `${s}Foot`]] as [Bone, Bone][]);
type Clip = { long: number; n: number; /** `N` turns a frame. */ turns: Float32Array; /** Where the hips are, in hips' heights. */ hips: Float32Array };
export type Moves = { clips: Record<string, Clip>; /** Which way each limb rests in the file. */ lie: Map<Bone, THREE.Vector3> };

/** `tools/assets/moves.py` makes the file. */
export async function loadMoves(): Promise<Moves> {
  const { scene, animations } = await new GLTFLoader().loadAsync(`${import.meta.env.BASE_URL}assets/players/moves.glb`), clips: Moves['clips'] = {};
  scene.updateMatrixWorld(true);
  const at = (k: Bone) => scene.getObjectByName(`mixamorig${k}`)!.getWorldPosition(new THREE.Vector3());
  for (const a of animations) {
    const n = a.tracks[0].times.length, turns = new Float32Array(n * N * 4), track = (k: string) => a.tracks.find((t) => t.name === k)!.values;
    BONES.forEach((k, b) => { const v = track(`mixamorig${k}.quaternion`); for (let i = 0; i < n; i++) turns.set(v.slice(i * 4, i * 4 + 4), (i * N + b) * 4); });
    clips[a.name] = { long: a.duration, n, turns, hips: Float32Array.from(track('mixamorigHips.position')) };
  }
  return { clips, lie: new Map(LIMBS.map(([k, to]) => [k, at(to).sub(at(k)).normalize()])) };
}

const q = new THREE.Quaternion(), r = new THREE.Quaternion();
export class Mover {
  /** Every bone's own turn in the move now, and the hips' place, in hips' heights. */
  readonly turns = BONES.map(() => new THREE.Quaternion()); readonly hips = new THREE.Vector3(0, 1, 0); readonly bones: THREE.Object3D[];
  now: Move | null = null; /** How far into it (s). */ t = 0;
  private plain: THREE.Quaternion[]; private pre: THREE.Quaternion[]; private post: THREE.Quaternion[]; private was: THREE.Quaternion[]; private wasHips = new THREE.Vector3(); private fade = 1; private soft = 0.3;

  /** `body` stands in its T-pose, unturned. */
  constructor(body: THREE.Object3D, private moves: Moves, rig: Rig) {
    const root = body.getWorldQuaternion(new THREE.Quaternion()).invert(), whole = (o: THREE.Object3D) => root.clone().multiply(o.getWorldQuaternion(new THREE.Quaternion()));
    this.bones = BONES.map((k) => (rig.bones as Partial<Record<Bone, THREE.Object3D>>)[k] ?? body.getObjectByName(`mixamorig${k}`)!);
    const place = (k: Bone) => this.bones[on(k)].getWorldPosition(new THREE.Vector3()).applyQuaternion(root), rest = this.bones.map(whole);
    for (const [k, to] of LIMBS) rest[on(k)].premultiply(q.setFromUnitVectors(place(to).sub(place(k)).normalize(), moves.lie.get(k)!)); // as if it rested like the file's
    this.plain = this.bones.map((o) => o.quaternion.clone()); this.post = rest; this.was = BONES.map(() => new THREE.Quaternion());
    this.pre = this.bones.map((o, i) => { const up = this.bones.indexOf(o.parent!); return (up < 0 ? whole(o.parent!) : rest[up].clone()).invert(); });
    this.turns.forEach((t, i) => t.copy(this.plain[i]));
  }
  long(m: Move) { return this.moves.clips[m]?.long ?? 1; }
  /** Go over to a move from wherever the body is now, taking `soft` seconds. */
  start(m: Move, soft = 0.3, from = 0) {
    this.turns.forEach((t, i) => this.was[i].copy(t)); this.wasHips.copy(this.hips); this.fade = this.now ? 0 : 1; this.now = m; this.t = from; this.soft = soft;
  }
  /** `rate`: how fast it plays; `at`: exactly here in it (s), instead. `hush`: the right arm does this other move, since it has something in its hand. */
  play(dt: number, rate = 1, at: number | null = null, once = false, hush: Move | null = null) {
    if (!this.now) return; const { long } = this.moves.clips[this.now];
    this.t = at ?? this.t + dt * rate; this.t = once || at !== null ? Math.max(0, Math.min(long, this.t)) : ((this.t % long) + long) % long;
    this.read(this.now, this.t, 0, N); if (hush) this.read(hush, this.t % this.long(hush), on('RightShoulder'), on('RightHand') + 1);
    if (this.fade < 1) { this.fade = Math.min(1, this.fade + dt / this.soft); const k = this.fade * this.fade * (3 - 2 * this.fade); this.turns.forEach((t, i) => t.slerpQuaternions(this.was[i], q.copy(t), k)); this.hips.lerpVectors(this.wasHips, this.hips, k); }
  }
  private read(m: Move, t: number, from: number, to: number) {
    const { long, n, turns, hips } = this.moves.clips[m], f = (t / long) * (n - 1), i = Math.min(n - 2, Math.floor(f)), k = f - i;
    for (let b = from; b < to; b++) { q.fromArray(turns, (i * N + b) * 4).slerp(r.fromArray(turns, ((i + 1) * N + b) * 4), k); this.turns[b].copy(this.pre[b]).multiply(q).multiply(this.post[b]); }
    if (!from) this.hips.set(...([0, 1, 2].map((e) => hips[i * 3 + e] + (hips[i * 3 + 3 + e] - hips[i * 3 + e]) * k) as [number, number, number]));
  }
  turn(k: Bone) { return this.turns[on(k)]; }
  /** Put the bones where the move has them. */
  wear() { this.bones.forEach((o, i) => o.quaternion.copy(this.turns[i])); }
  /** The shoulders and toes, which nothing else moves, back as they rest. */
  bare() { for (const s of SIDES) for (const k of [`${s}Shoulder`, `${s}ToeBase`]) { const i = on(k); this.bones[i].quaternion.copy(this.plain[i]); } }
  /** These bones this much of the way to the move. */
  toward(ks: readonly Bone[], share: number) { if (share > 0) for (const k of ks) { const i = on(k); this.bones[i].quaternion.slerp(this.turns[i], share); } }
}
