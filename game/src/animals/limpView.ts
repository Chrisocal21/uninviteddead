/** Bends the model of a deer or a boar after the weights of `limp.ts`: the trunk turns with its stations, the head with nose and crown, and every other bone points from one weight to the next. */
import { type Bone, Matrix4, type Object3D, Quaternion, Vector3 } from 'three/webgpu';
import { SHAPES, type Carcass, type Heap, type Joint } from './limp';

type Aim = readonly [bone: string, from: Joint, to: Joint];
/** The bones that turn with the trunk, and between which stations each one lies (0 at the shoulders, 3 at the hips). */
const TURNS: Record<Carcass, Record<string, number>> = {
  deer: { hips: 2.4, spine2: 1.3, spine_03: 0.8, chest: 0.3, 'clavicle.R': 0, 'clavicle.L': 0 },
  boar: { hips: 2.4, spine2: 1.6, spine_03: 0.7, chest: 0.2, 'clavicle.R': 0, 'clavicle.L': 0 },
};
const side = (rows: readonly [string, string, string][]): Aim[] => rows.flatMap(([b, f, t]) => (['L', 'R'] as const).map((s): Aim => [b.replace('*', s), `${f}${s}` as Joint, `${t}${s}` as Joint]));
const AIMS: Record<Carcass, readonly Aim[]> = {
  deer: [['neck_01', 'top0', 'neck'], ['neck1', 'neck', 'nape'], ['neck2', 'nape', 'head'], ...side([['frontUpr.*', 'sho', 'elb'], ['frontLwr.*', 'elb', 'kne'], ['frontHorselink.*', 'kne', 'toe'], ['rearLeg.*_01', 'hip', 'sti'], ['rearLwr.*', 'sti', 'hoc'], ['rearHorselink.*', 'hoc', 'hof']])],
  boar: [['neck1', 'neck', 'nape'], ['neck2', 'nape', 'head'], ...side([['frontLwr.*', 'sho', 'elb'], ['frontLeg.*_03', 'elb', 'kne'], ['frontHorselink.*', 'kne', 'toe'], ['rearUpr.*', 'hip', 'sti'], ['rearLwr.*', 'sti', 'hoc'], ['rearHorselink.*', 'hoc', 'hof']])],
};
const plain = (n: string) => n.replace(/[.\s]/g, ''), v = new Vector3(), w = new Vector3(), m = new Matrix4(), q = new Quaternion();
const facing = (fore: Vector3, up: Vector3, out: Quaternion) => { const x = new Vector3().crossVectors(up, fore).normalize(), y = new Vector3().crossVectors(fore, x); return out.setFromRotationMatrix(m.makeBasis(x, y, fore)); };

/** How far the bones of the model lie off its middle, to the left (m). */
const ACROSS: Record<Carcass, number> = { deer: 0.08, boar: 0 };
/** How it was standing or running when it was hit, to melt out of: every bone by its name, and where the hips were. */
export type Was = { turns: Map<string, Quaternion>; hips: Vector3; hipsTurn: Quaternion };
export function wasOf(model: Object3D, from: Vector3): Was {
  model.updateWorldMatrix(true, true); const turns = new Map<string, Quaternion>(); let hips: Object3D | null = null; model.traverse((o) => { if (!(o as Bone).isBone) return; turns.set(plain(o.name), o.quaternion.clone()); if (plain(o.name) === 'hips') hips = o; });
  const h = hips as Object3D | null; if (!h) throw new Error('no hips'); return { turns, hips: h.getWorldPosition(new Vector3()).sub(from), hipsTurn: h.getWorldQuaternion(new Quaternion()) };
}
/** `model`: a copy of the animal, standing, its size set on it, at the middle of nothing yet and in no group. Gives back what bends it after body `i` of the heap. */
export function limp(model: Object3D, kind: Carcass, size: number): (heap: Heap, i: number, was?: Was, k?: number) => void {
  model.updateMatrixWorld(true);
  const shape = SHAPES[kind].at, bones = new Map<string, Object3D>(), rest = new Map<Object3D, Quaternion>(); model.traverse((o) => { if ((o as Bone).isBone) { bones.set(plain(o.name), o); rest.set(o, o.getWorldQuaternion(new Quaternion())); } });
  const get = (n: string) => { const b = bones.get(plain(n)); if (!b) throw new Error(`${kind}.glb has no bone ${n}`); return b; };
  const turns = new Map(Object.entries(TURNS[kind]).map(([n, at]) => [get(n), at])), aims = new Map(AIMS[kind].map(([n, a, b]) => [get(n), { a, b, was: new Vector3(...shape[b]).sub(v.set(...shape[a])).normalize() }])), head = get('head'), hips = get('hips');
  // the head turns as one piece
  const front = (nose: Vector3, crown: Vector3, at: Vector3, out: Quaternion) => { const fore = nose.clone().sub(at).normalize(), up = crown.clone().sub(at); up.addScaledVector(fore, -up.dot(fore)).normalize(); return facing(fore, up, out); };
  const looked = front(new Vector3(...shape.nose), new Vector3(...shape.crown), new Vector3(...shape.head), new Quaternion()).invert();
  const middle = new Vector3(0, (shape.top2[1] + shape.low2[1]) / 2, shape.top2[2]), off = hips.getWorldPosition(new Vector3()).divideScalar(size).sub(new Vector3(ACROSS[kind], 0, 0)).sub(middle), root = hips.parent!, still = root.getWorldQuaternion(new Quaternion()).invert(), inside = root.matrixWorld.clone().invert(), up = new Map<Object3D, Object3D[]>();
  for (const b of rest.keys()) { const p = b.parent!; up.set(p, [...(up.get(p) ?? []), b]); }
  return (heap, i, was, k = 1) => {
    const at = (j: Joint, out: Vector3) => out.set(...heap.at(i, j)), spine = [0, 1, 2].map((k) => { const f = heap.frame(i, k); return facing(new Vector3(...(f.fore as [number, number, number])), new Vector3(...(f.up as [number, number, number])), new Quaternion()); });
    const turn = (s: number, out: Quaternion) => { const k = Math.max(0, Math.min(2, s - 0.5)), a = Math.floor(k); return out.copy(spine[a]).slerp(spine[Math.min(2, a + 1)], k - a); };
    const visit = (o: Object3D, parentWorld: Quaternion, parentTurn: Quaternion) => {
      const base = rest.get(o)!, t = turns.get(o), aim = aims.get(o), d = new Quaternion();
      if (t !== undefined) turn(t, d);
      else if (aim) { at(aim.b, v).sub(at(aim.a, w)).normalize(); w.copy(aim.was).applyQuaternion(parentTurn); d.setFromUnitVectors(w, v).multiply(parentTurn); }
      else if (o === head) front(at('nose', new Vector3()), at('crown', new Vector3()), at('head', new Vector3()), d).multiply(looked);
      else d.copy(parentTurn);
      const world = d.clone().multiply(base); o.quaternion.copy(q.copy(parentWorld).invert()).multiply(world);
      for (const c of up.get(o) ?? []) visit(c, world, d);
    };
    // the hips carry the rest: they go where that stretch of the trunk is
    const d = turn(TURNS[kind].hips, new Quaternion());
    v.set(0, 0, 0); for (const j of ['top2', 'low2'] as const) v.add(at(j, new Vector3())); v.multiplyScalar(0.5).add(w.copy(off).multiplyScalar(size).applyQuaternion(d));
    const base = rest.get(hips)!, world = d.clone().multiply(base); hips.quaternion.copy(still).multiply(world); hips.position.copy(v).applyMatrix4(inside);
    for (const c of up.get(hips) ?? []) visit(c, world, d);
    if (was && k < 1) for (const [n, b] of bones) if (b === hips) { b.quaternion.slerp(q.copy(still).multiply(was.hipsTurn), 1 - k); b.position.lerp(v.copy(was.hips).applyMatrix4(inside), 1 - k); } else { const t = was.turns.get(n); if (t) b.quaternion.slerp(t, 1 - k); }
  };
}
