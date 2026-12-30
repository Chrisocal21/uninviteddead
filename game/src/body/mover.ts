/** Lays recorded moves on a body: one small file of turns, put on each body's own bones however long its limbs are and whatever they are called. Every person can use it: heroes, companion, townsfolk, raiders, the dead. What moves there are is in `clips.ts`. */
import * as THREE from 'three/webgpu';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { BONES, chains, namesIn, type Bone, type Clip } from './clips';

const SIDES = ['Left', 'Right'] as const, N = BONES.length, on = (k: string) => (BONES as readonly string[]).indexOf(k);
/** Limbs that do not rest quite alike in all bodies, and the joint each points at. */
const LIMBS = SIDES.flatMap((s) => [[`${s}Arm`, `${s}ForeArm`], [`${s}ForeArm`, `${s}Hand`], [`${s}UpLeg`, `${s}Leg`], [`${s}Leg`, `${s}Foot`]] as [Bone, Bone][]);
type Take = { long: number; n: number; /** `N` turns a frame. */ turns: Float32Array; /** Where the hips are, in hips' heights. */ hips: Float32Array };
export type Moves = { clips: Record<Clip, Take>; /** Which way each limb rests in the file. */ lie: Map<Bone, THREE.Vector3> };

let file: Promise<Moves> | null = null;
/** Loaded once, for everybody. */
export const loadMoves = () => (file ??= read());
async function read(): Promise<Moves> {
  const { scene, animations } = await new GLTFLoader().loadAsync(`${import.meta.env.BASE_URL}assets/animations/humanoid.glb`), clips = {} as Moves['clips'];
  scene.updateMatrixWorld(true);
  const at = (k: Bone) => scene.getObjectByName(`mixamorig${k}`)!.getWorldPosition(new THREE.Vector3());
  for (const a of animations) {
    const n = a.tracks[0].times.length, turns = new Float32Array(n * N * 4), track = (k: string) => a.tracks.find((t) => t.name === k)!.values;
    BONES.forEach((k, b) => { const v = track(`mixamorig${k}.quaternion`); for (let i = 0; i < n; i++) turns.set(v.slice(i * 4, i * 4 + 4), (i * N + b) * 4); });
    clips[a.name as Clip] = { long: a.duration, n, turns, hips: Float32Array.from(track('mixamorigHips.position')) };
  }
  return { clips, lie: new Map(LIMBS.map(([k, to]) => [k, at(to).sub(at(k)).normalize()])) };
}

const q = new THREE.Quaternion(), r = new THREE.Quaternion(), v = new THREE.Vector3();
export class Mover {
  /** Every bone's own turn in the move now, and the hips' place, in hips' heights. */
  readonly turns = BONES.map(() => new THREE.Quaternion()); readonly hips = new THREE.Vector3(0, 1, 0); /** Those this body has. */ readonly bones: (THREE.Object3D | null)[];
  now: Clip | null = null; /** How far into it (s). */ t = 0;
  private plain: THREE.Quaternion[]; private pre: THREE.Quaternion[]; private post: THREE.Quaternion[]; private was: THREE.Quaternion[]; private wasHips = new THREE.Vector3(); private fade = 1; private soft = 0.3;
  private links: ReturnType<typeof chains>; /** How high the hips stand, and the way to put them there. */ private seat: { high: number; back: THREE.Matrix4 };

  /** `body` stands as it was made, unturned. */
  constructor(body: THREE.Object3D, private moves: Moves) {
    const root = body.getWorldQuaternion(new THREE.Quaternion()).invert(), whole = (o: THREE.Object3D) => root.clone().multiply(o.getWorldQuaternion(new THREE.Quaternion())), known = new Map<string, THREE.Object3D>();
    body.traverse((o) => { if (!known.has(o.name)) known.set(o.name, o); });
    this.bones = namesIn((n) => known.has(n)).map((n) => (n ? known.get(n)! : null)); this.links = chains(this.bones.map(Boolean));
    const place = (k: Bone) => this.bones[on(k)]?.getWorldPosition(new THREE.Vector3()).applyQuaternion(root), rest = this.bones.map((o) => (o ? whole(o) : new THREE.Quaternion()));
    for (const [k, to] of LIMBS) {
      const [a, b] = place(to) ? [place(k), place(to)] : [place(`${k.startsWith('Left') ? 'Left' : 'Right'}Arm`), place(k)]; // no hand: the forearm rests like the arm above it
      rest[on(k)].premultiply(q.setFromUnitVectors(b!.sub(a!).normalize(), moves.lie.get(k)!)); // as if it rested like the file's
    }
    this.plain = this.bones.map((o) => o?.quaternion.clone() ?? new THREE.Quaternion()); this.post = rest; this.was = BONES.map(() => new THREE.Quaternion());
    this.pre = this.bones.map((o, i) => { const up = this.links[i]?.up ?? -1; return !o ? new THREE.Quaternion() : (up < 0 ? whole(o.parent!) : rest[up].clone()).invert(); });
    this.turns.forEach((t, i) => t.copy(this.plain[i]));
    const hips = this.bones[0]!; body.updateWorldMatrix(true, true); const over = new THREE.Matrix4().copy(hips.parent!.matrixWorld).invert().multiply(body.matrixWorld);
    this.seat = { high: body.worldToLocal(hips.getWorldPosition(new THREE.Vector3())).y, back: over };
  }
  long(m: Clip) { return this.moves.clips[m]?.long ?? 1; }
  /** Go over to a move from wherever the body is now, taking `soft` seconds. */
  start(m: Clip, soft = 0.3, from = 0) {
    this.turns.forEach((t, i) => this.was[i].copy(t)); this.wasHips.copy(this.hips); this.fade = this.now ? 0 : 1; this.now = m; this.t = from; this.soft = soft;
  }
  /** Go on from how the bones lie now; `hips`: in hips' heights. */
  adopt(hips: THREE.Vector3) { this.bones.forEach((o, i) => { if (o) this.turns[i].copy(o.quaternion); }); this.hips.copy(hips); this.now ??= 'idle'; }
  /** `rate`: how fast it plays, under 0 backwards; `at`: exactly here in it (s), instead. `hush`: the right arm does this other move, since it has something in its hand. */
  play(dt: number, rate = 1, at: number | null = null, once = false, hush: Clip | null = null) {
    if (!this.now) return; const { long } = this.moves.clips[this.now];
    this.t = at ?? this.t + dt * rate; this.t = once || at !== null ? Math.max(0, Math.min(long, this.t)) : ((this.t % long) + long) % long;
    this.read(this.now, this.t, 0, N); if (hush) this.read(hush, this.t % this.long(hush), on('RightShoulder'), on('RightHand') + 1);
    if (this.fade < 1) { this.fade = Math.min(1, this.fade + dt / this.soft); const k = this.fade * this.fade * (3 - 2 * this.fade); this.turns.forEach((t, i) => t.slerpQuaternions(this.was[i], q.copy(t), k)); this.hips.lerpVectors(this.wasHips, this.hips, k); }
  }
  private read(m: Clip, t: number, from: number, to: number) {
    const { long, n, turns, hips } = this.moves.clips[m], f = (t / long) * (n - 1), i = Math.min(n - 2, Math.floor(f)), k = f - i;
    for (let b = from; b < to; b++) {
      const link = this.links[b]; if (!link) continue; const out = this.turns[b].copy(this.pre[b]);
      for (const e of link.turns) out.multiply(q.fromArray(turns, (i * N + e) * 4).slerp(r.fromArray(turns, ((i + 1) * N + e) * 4), k)); // a bone also makes the turns of those it lacks above it
      out.multiply(this.post[b]);
    }
    if (!from) this.hips.set(...([0, 1, 2].map((e) => hips[i * 3 + e] + (hips[i * 3 + 3 + e] - hips[i * 3 + e]) * k) as [number, number, number]));
  }
  turn(k: Bone) { return this.turns[on(k)]; }
  /** Put the bones where the move has them. `seated`: the hips too, for a body that nothing else moves. */
  wear(seated = false) {
    this.bones.forEach((o, i) => o?.quaternion.copy(this.turns[i]));
    if (seated) this.bones[0]!.position.copy(v.copy(this.hips).multiplyScalar(this.seat.high).applyMatrix4(this.seat.back));
  }
  /** The shoulders and toes, which nothing else moves, back as they rest. */
  /** A move as a clip for a mixer, made for this body, which stands as it was made while this is done. */
  clip(name: string, m: Clip, rate = 10): THREE.AnimationClip {
    const n = Math.round(this.long(m) * rate) + 1, times = Array.from({ length: n }, (_, i) => (i * this.long(m)) / (n - 1)), turns = this.bones.map(() => [] as number[]), hips: number[] = [], was = this.bones.map((o) => o?.quaternion.clone()), at = this.bones[0]!.position.clone();
    for (const t of times) { this.read(m, t, 0, N); this.wear(true); this.bones.forEach((o, i) => { if (o) turns[i].push(...o.quaternion.toArray()); }); hips.push(...this.bones[0]!.position.toArray()); }
    this.bones.forEach((o, i) => { if (o) o.quaternion.copy(was[i]!); }); this.bones[0]!.position.copy(at);
    return new THREE.AnimationClip(name, -1, [...this.bones.flatMap((o, i) => (o ? [new THREE.QuaternionKeyframeTrack(`${o.name}.quaternion`, times, turns[i])] : [])), new THREE.VectorKeyframeTrack(`${this.bones[0]!.name}.position`, times, hips)]);
  }
  bare() { for (const s of SIDES) for (const k of [`${s}Shoulder`, `${s}ToeBase`]) { const i = on(k); this.bones[i]?.quaternion.copy(this.plain[i]); } }
  /** These bones this much of the way to the move. */
  toward(ks: readonly Bone[], share: number) { if (share > 0) for (const k of ks) { const i = on(k); this.bones[i]?.quaternion.slerp(this.turns[i], share); } }
}
