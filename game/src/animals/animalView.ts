/**
 * Draws the wild animals. The deer, rabbits and boar are Chris's own models from Least Concern, by way of Open Most Days, with their walking and running movements. The bear is
 * WildMesh 3D's (CC BY 4.0), slimmed for Open Most Days: to change it for another, make a bear.glb with the movements named in `BEAR_MOVES`. Grazing, looking up, lying down
 * and the raised white tail are bent into the bones here. The stride blending is from Least Concern's enemies/animalModels.ts.
 */
import { AnimationMixer, Box3, BufferAttribute, BufferGeometry, FrontSide, Group, Mesh, MeshStandardNodeMaterial, Quaternion, Sphere, Vector3, type AnimationAction, type AnimationClip, type Camera, type MeshStandardMaterial, type Object3D, type SkinnedMesh } from 'three/webgpu';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import type { Tier } from '../land';
import { AWAKE, type Animal, type Head } from './herds';
import { KINDS, NATURE, type Kind } from './kinds';
import { Heap, STANDS, ground, type Carcass } from './limp';
import { limp, wasOf, type Was } from './limpView';
import { heldAt, racked, slung } from './carried';

type Look = {
  /** Nose to tail of a grown one (m). */
  long: number;
  /** Ground speed at which each movement, at its own pace, keeps the feet planted (m/s). */
  walkFits: number; runFits: number;
  /** Beyond this it is not drawn (m). */
  seen: number;
  eat: Record<string, number>; lie: Record<string, number>; flag: Record<string, number>;
  /** The bone it looks about with. */
  neck: string;
  /** The color over its picture, and how far it reaches from its middle (the model's units), if it is not the usual. */
  tint?: number; reach?: number;
};
/** The middle of a deer's skull, from the bone its head turns on (m, up and ahead). */
const SKULL = [0.07, 0.09] as const;
/** Bones we bend, nose-down positive: standing, eating, and lying with the legs folded (radians). */
const EAT: Record<string, number> = { neck_01: 1.7, neck1: 0.5, neck2: 0.15, head: -1.35 };
const LIE: Record<string, number> = {
  'frontUprR': -0.9, 'frontLwrR': 2.3, 'frontHorselinkR': 0.2, 'frontUprL': -0.8, 'frontLwrL': 2.35, 'frontHorselinkL': 0.2,
  'rearLegR_01': -0.95, 'rearLwrR': 1.35, 'rearHorselinkR': -1.75, 'rearLegL_01': -0.95, 'rearLwrL': 1.35, 'rearHorselinkL': -1.75,
};
const FLAG: Record<string, number> = { tail3: 1.7, tail4: 0.35 };
/** How far the body drops when it lies down (m, grown doe). */
const DROP = 0.55;

type Bent = { bone: Object3D; name: string; axis: Vector3; base: Quaternion };
type Body = { /** Which kind of body it is, and how it is made as big as whoever has it now. */ as: string; fit: (big: number) => void; look3: Look; root: Group; tilt: Group; mesh: SkinnedMesh; mixer: AnimationMixer; walk: AnimationAction; run: AnimationAction; bent: Bent[]; cycle: number; /** 0 on its feet, 1 on its side. */ fall: number; eat: number; flag: number; look: number; pitch: number; /** The bones at both ends of a deer's neck, and the middle of its skull as the second one has it. */ ends: { neck: Object3D; head: Object3D; skull: Vector3 } | null; shown: boolean; /** How fast it went when last seen alive (m/s). */ ran: number; moves: Moves | null };

const LOOKS: Record<Kind, Look> = {
  deer: { long: 1.7, walkFits: 1.7, runFits: 7.6, seen: AWAKE, eat: EAT, lie: LIE, flag: FLAG, neck: 'neck1' },
  rabbit: { long: 0.45, walkFits: 0.7, runFits: 3.2, seen: 110, eat: { head: 0.55 }, lie: {}, flag: {}, neck: 'head' },
  boar: { long: 1.35, walkFits: 1.35, runFits: 5.6, seen: 150, eat: { neck1: 0.35, neck2: 0.3, head: 0.25 }, lie: {}, flag: {}, neck: 'neck1' },
  bear: { long: 2.15, walkFits: 0.87, runFits: 6.9, seen: 190, eat: {}, lie: {}, flag: {}, neck: '', tint: 0x8f7f74, reach: 3 },
};
/** So many bodies of each are there from the start. Should more of them ever be in sight at once, more are made. */
const READY: Record<string, number> = { buck: 4, deer: 12, rabbit: 10, boar: 4, bear: 1 };
/** Movements only the bear has: standing, eating, getting up on its hind legs, staying there, hitting out and dying. */
const BEAR_MOVES = ['stand', 'eat', 'rise', 'tall', 'swat', 'die'] as const;
type Move = 'walk' | 'run' | (typeof BEAR_MOVES)[number];
type Moves = { acts: Record<Move, AnimationAction>; was: Animal['state'] | null; /** Seconds since its mood changed. */ clock: number };

type Bones = Pick<Look, 'eat' | 'lie' | 'flag'>;
export type AnimalView = {
  /** Where a deer that is drawn holds its neck and its head now. */ headOf(a: Animal): Head | null;
  /** A pair of antlers, cut off the buck. */ antlers: Object3D;
  object: Group;
  update(dt: number, camera: Camera): void;
  /** A dead one lying on its side with its legs drawn up, its middle at (0, 0, 0) and its nose along +z: to carry, or to lay in a truck. */
  carcass(g: { kind: Kind; size: number; buck: boolean }): Group;
  /** A dead one that lies as its weight falls, for a deer or a boar: `bend` it after body `i` of a heap, in the heap's own metres. */
  limp(g: { kind: Carcass; size: number; buck: boolean }): { object: Group; bend(heap: Heap, i: number): void };
  /** A dead deer or boar over a right shoulder, in the terms of `BODY` in carried.ts: its middle is between the shoulder joints of whoever carries it, who faces +z. `legs`: where the fist holds it. `rump`: what they see of it themselves. */
  slung(g: { kind: Carcass; size: number; buck: boolean }): { object: Group; legs: Vector3; rump: Vector3 };
  /** A dead deer or boar on the rack on the hood, in the car's own metres. */
  racked(g: { kind: Carcass; size: number; buck: boolean }): Group;
  /** A dead deer or boar put down here: it flops, and lies as it falls. `floor`: how high the ground is round about. */
  drop(g: { kind: Carcass; size: number; buck: boolean }, at: { x: number; y: number; z: number; yaw: number }, floor: (x: number, z: number) => number): Group;
  /** Show one whatever the camera sees, so its shaders are ready before the first real one appears. */
  ready(on: boolean): void;
};

/** The antlers are the part of the head above `high` that joins the skull no lower than `low` (the model's own units). */
const ANTLERS = { high: 0.335, low: 0.289 };
/** A doe's copy of the model: each antler is folded down into the point it grows from. */
export function doe(buck: BufferGeometry): BufferGeometry {
  const g = buck.clone(), p = g.getAttribute('position'), index = g.getIndex()!, spot = new Map<string, number>(), same: number[] = [], next = new Map<number, Set<number>>();
  for (let v = 0; v < p.count; v++) { // corners in one place are one point, though the texture splits them
    const k = `${p.getX(v).toFixed(5)},${p.getY(v).toFixed(5)},${p.getZ(v).toFixed(5)}`;
    if (!spot.has(k)) { spot.set(k, v); next.set(v, new Set()); }
    same.push(spot.get(k)!);
  }
  for (let i = 0; i < index.count; i += 3) for (let a = 0; a < 3; a++) {
    const u = same[index.getX(i + a)], w = same[index.getX(i + ((a + 1) % 3))];
    next.get(u)!.add(w); next.get(w)!.add(u);
  }
  const root = new Map<number, Vector3>();
  for (const v of next.keys()) if (p.getY(v) > ANTLERS.high && !root.has(v)) {
    const base = new Vector3(), part = [v], ring = new Set<number>();
    root.set(v, base);
    for (let i = 0; i < part.length; i++) for (const w of next.get(part[i])!) {
      if (p.getY(w) <= ANTLERS.low) ring.add(w);
      else if (!root.has(w)) { root.set(w, base); part.push(w); }
    }
    for (const w of ring) base.add(new Vector3(p.getX(w), p.getY(w), p.getZ(w)));
    base.divideScalar(ring.size || 1);
  }
  for (let v = 0; v < p.count; v++) { const b = root.get(same[v]); if (b) p.setXYZ(v, b.x, b.y, b.z); }
  p.needsUpdate = true;
  return g;
}

/** The antlers of the buck's own model and nothing else, lying with their middle at 0, in metres. */
function antlersOf(scene: Object3D, scale: number): Object3D {
  const out = new Group(), v = new Vector3(); scene.updateMatrixWorld(true);
  scene.traverse((o) => {
    const m = o as SkinnedMesh; if (!m.isSkinnedMesh) return; const g = m.geometry, p = g.getAttribute('position'), bald = doe(g).getAttribute('position'), index = g.getIndex()!, moved = (i: number) => p.getX(i) !== bald.getX(i) || p.getY(i) !== bald.getY(i) || p.getZ(i) !== bald.getZ(i), keep: number[] = [];
    for (let i = 0; i < index.count; i += 3) { const all = [0, 1, 2].map((k) => index.getX(i + k)); if (all.every(moved)) keep.push(...all); } if (!keep.length) return;
    m.skeleton.update(); const at = new Float32Array(keep.length * 3), uv = new Float32Array(keep.length * 2), was = g.getAttribute('uv'), one = new BufferGeometry(); keep.forEach((i, k) => { m.getVertexPosition(i, v); v.applyMatrix4(m.matrixWorld).toArray(at, k * 3); uv[k * 2] = was.getX(i); uv[k * 2 + 1] = was.getY(i); });
    one.setAttribute('position', new BufferAttribute(at, 3)); one.setAttribute('uv', new BufferAttribute(uv, 2)); one.computeVertexNormals(); one.center(); one.scale(scale, scale, scale); out.add(new Mesh(one, new MeshStandardNodeMaterial({ map: (m.material as MeshStandardMaterial).map, roughness: 0.9, metalness: 0 })));
  }); return out;
}
/** Seconds it takes to melt out of a run into dead weight. */
const MELT = 0.22;
const X = new Vector3(1, 0, 0), q = new Quaternion(), toward = (v: number, to: number, k: number) => v + (to - v) * Math.min(1, k);

export async function createAnimals(animals: readonly Animal[], heightAt: (x: number, z: number) => number, tier: Tier): Promise<AnimalView> {
  const loader = new GLTFLoader(), object = new Group();
  object.name = 'animals';
  const files = Object.fromEntries(await Promise.all(KINDS.map(async (kind) => {
    const gltf = await loader.loadAsync(`${import.meta.env.BASE_URL}assets/animals/${kind}.glb`);
    const clip = (name: RegExp): AnimationClip => { const c = gltf.animations.find((a) => name.test(a.name)); if (!c) throw new Error(`${kind}.glb has no ${name}`); return c; };
    const size = new Box3().setFromObject(gltf.scene), material = new MeshStandardNodeMaterial({ metalness: 0, roughness: 0.95, side: FrontSide, color: LOOKS[kind].tint ?? 0xffffff }), scale = LOOKS[kind].long / (size.max.z - size.min.z);
    material.name = kind;
    return [kind, { gltf, walk: clip(/walk/i), run: clip(/run/i), size, material, scale, wide: (size.max.x - size.min.x) * scale }] as const;
  })));
  let bare: BufferGeometry | null = null;
  const shadows = tier === 'low' ? 70 : 130;

  /** One body for each that can be seen, not for each there is: whoever comes into sight takes a free one. `as`: which kind of body. */
  const asOf = (d: Animal) => (d.kind === 'deer' && d.buck ? 'buck' : d.kind), free = new Map<string, Body[]>(), bodies = new Map<number, Body>();
  const make = (d: Animal): Body => {
    const { gltf, walk, run, size, material, scale } = files[d.kind], look3 = LOOKS[d.kind], { eat, lie, flag }: Bones = look3;
    const model = clone(gltf.scene), root = new Group(), tilt = new Group();
    model.scale.setScalar(scale);
    tilt.add(model);
    root.add(tilt);
    let mesh: SkinnedMesh | null = null;
    root.updateMatrixWorld(true);
    const bent: Bent[] = [];
    model.traverse((o) => {
      if ((o as SkinnedMesh).isSkinnedMesh) mesh = o as SkinnedMesh;
      if (o.name in eat || o.name in lie || o.name in flag || o.name === look3.neck) {
        // nodding is a turn about the animal's own left-right axis, whichever way the bone lies
        const axis = X.clone().applyQuaternion(o.parent!.getWorldQuaternion(new Quaternion()).invert()).normalize();
        bent.push({ bone: o, name: o.name, axis, base: o.quaternion.clone() });
      }
    });
    if (!mesh) throw new Error(`${d.kind}.glb has no skinned mesh`);
    const neck_ = d.kind === 'deer' ? model.getObjectByName('neck_01') : null, head_ = d.kind === 'deer' ? model.getObjectByName('head') : null, ends = neck_ && head_ ? { neck: neck_, head: head_, skull: head_.worldToLocal(head_.getWorldPosition(new Vector3()).add(new Vector3(0, ...SKULL))) } : null;
    const m = mesh as SkinnedMesh;
    material.map ??= (m.material as MeshStandardMaterial).map;
    m.material = material;
    if (d.kind === 'deer' && !d.buck) m.geometry = bare ??= doe(m.geometry);
    m.receiveShadow = true;
    m.boundingSphere = new Sphere(new Vector3(), look3.reach ?? 1); // never smaller than the animal, whatever its pose
    root.visible = false;
    object.add(root);
    const mixer = new AnimationMixer(model), play = (c: AnimationClip) => { const a = mixer.clipAction(c); a.play(); a.paused = true; a.setEffectiveWeight(0); return a; };
    const missing = [...Object.keys(eat), ...Object.keys(lie), ...Object.keys(flag)].filter((n) => !bent.some((b) => b.name === n));
    if (missing.length) throw new Error(`${d.kind}.glb has no bones ${missing.join(', ')}`);
    const acts = { walk: play(walk), run: play(run) }, more = (n: Move) => { const c = gltf.animations.find((a) => a.name === n); if (!c) throw new Error(`${d.kind}.glb has no ${n}`); return play(c); };
    const moves: Moves | null = d.kind === 'bear' ? { acts: { ...acts, ...(Object.fromEntries(BEAR_MOVES.map((n) => [n, more(n)])) as Record<(typeof BEAR_MOVES)[number], AnimationAction>) }, was: null, clock: 0 } : null;
    return { as: asOf(d), fit: (big) => { model.scale.setScalar(scale * big); model.position.y = -size.min.y * scale * big; }, look3, root, tilt, mesh: m, mixer, moves, ...acts, bent, cycle: 0, fall: 0, eat: 0, flag: 0, look: 0, pitch: 0, ends, shown: false, ran: 0 };
  };
  const put = (b: Body) => { const l = free.get(b.as); if (l) l.push(b); else free.set(b.as, [b]); };
  /** The body of this one, from now until it is out of sight. */
  const bodyOf = (d: Animal, i: number): Body => {
    const had = bodies.get(i); if (had) return had;
    const b = free.get(asOf(d))?.pop() ?? make(d); b.fit(d.size); Object.assign(b, { cycle: (i * 0.37) % 1, fall: 0, eat: 0, flag: 0, look: i * 7.3, pitch: 0, shown: false, ran: 0 }); if (b.moves) b.moves.was = null; bodies.set(i, b); return b;
  };
  // the first ones are made while the game loads, so that nothing has to be made while you walk
  for (const [as, most] of Object.entries(READY)) for (const d of animals.filter((k) => asOf(k) === as).slice(0, most)) put(make(d));


  /** The bear plays what its mood calls for, one movement melting into the next. */
  const perform = (b: Body, m: Moves, d: Animal, dt: number, going: number, gallop: number) => {
    if (m.was !== d.state) { m.was = d.state; m.clock = 0; }
    m.clock += dt;
    const { acts } = m, long = (n: Move) => acts[n].getClip().duration, to: Partial<Record<Move, number>> = {}, once = (n: Move, pace: number) => { to[n] = 1; acts[n].time = Math.min(long(n) * 0.999, m.clock * pace); };
    if (d.state === 'dead') once('die', 1);
    else if (d.state === 'swat') once('swat', 1.5);
    else if (d.state === 'warn') { if (m.clock * 2.2 < long('rise')) once('rise', 2.2); else to.tall = 1; }
    else Object.assign(to, { walk: going * (1 - gallop), run: going * gallop, stand: (1 - going) * (1 - b.eat), eat: (1 - going) * b.eat });
    for (const n of ['stand', 'eat', 'tall'] as const) acts[n].time = (b.look + 3) % long(n);
    // the last frame of getting up is the first of standing there, so that one is not melted
    const cut = to.tall && acts.rise.getEffectiveWeight() > 0.5;
    let all = 0; const now = {} as Record<Move, number>;
    for (const n in acts) { const k = n as Move, w = acts[k].getEffectiveWeight(); all += now[k] = cut ? (to[k] ?? 0) : toward(w, to[k] ?? 0, dt * 9); }
    for (const n in acts) { const w = now[n as Move] / (all || 1); acts[n as Move].setEffectiveWeight(w < 0.004 ? 0 : w); }
  };
  const pose = (b: Body, d: Animal, dt: number) => {
    const { walkFits, runFits, eat, lie: folded, flag, neck } = b.look3, { walk: WALKING, run: RUNNING } = NATURE[d.kind], { walk, run, wide } = files[d.kind];
    b.look += dt;
    const s = d.speed / d.size, x = Math.min(1, Math.max(0, (s - WALKING * 1.5) / (RUNNING * 0.55))), gallop = x * x * (3 - 2 * x), going = Math.min(1, s / (WALKING * 0.6));
    b.cycle = (b.cycle + (((1 - gallop) * s) / (walkFits * walk.duration) + (gallop * s) / (runFits * run.duration)) * dt) % 1;
    b.walk.time = b.cycle * walk.duration;
    b.run.time = b.cycle * run.duration;
    b.walk.setEffectiveWeight(going * (1 - gallop));
    b.run.setEffectiveWeight(going * gallop);
    b.eat = toward(b.eat, d.graze && d.speed < 0.2 ? 1 : 0, dt * 2.6);
    b.flag = toward(b.flag, d.state === 'flee' ? 1 : 0, dt * 9);
    if (b.moves) perform(b, b.moves, d, dt, going, gallop);
    for (const k of b.bent) k.bone.quaternion.copy(k.base);
    b.mixer.update(0);
    const lie = d.down * d.down * (3 - 2 * d.down), idle = 1 - going, nibble = Math.sin(b.look * 5) * 0.05 * b.eat, about = Math.sin(b.look * 0.6) * 0.07 * idle * (1 - b.eat);
    for (const k of b.bent) {
      k.base.copy(k.bone.quaternion);
      const n = k.name, a = (eat[n] ?? 0) * b.eat + (folded[n] ?? 0) * lie + (flag[n] ?? 0) * b.flag + (n === neck ? about : 0) + (n === 'head' ? nibble + about : 0);
      if (Math.abs(a) > 1e-3) k.bone.quaternion.premultiply(q.setFromAxisAngle(k.axis, a));
    }
    // stand along the slope
    const f = 0.6, sx = Math.sin(d.yaw) * f, cz = Math.cos(d.yaw) * f;
    b.pitch = toward(b.pitch, Math.atan2(heightAt(d.x + sx, d.z + cz) - heightAt(d.x - sx, d.z - cz), 2 * f), dt * 6);
    b.tilt.rotation.x = 0.07 * b.eat - Math.max(-0.5, Math.min(0.5, b.pitch));
    b.tilt.position.y = -DROP * d.size * lie;
    // shot: over onto its side
    b.fall = d.state === 'dead' && !b.moves ? toward(b.fall, 1, dt * 5) : 0;
    b.tilt.rotation.z = b.fall * b.fall * 1.5; b.tilt.position.y += b.fall * wide * d.size * 0.45;
  };

  const limpOne = ({ kind, size: big, buck }: { kind: Carcass; size: number; buck: boolean }) => {
    const { gltf, material, scale } = files[kind], model = clone(gltf.scene), object = new Group(), meshes: SkinnedMesh[] = []; model.scale.setScalar(scale * big); const bend = limp(model, kind, big); object.add(model);
    model.traverse((o) => { const m = o as SkinnedMesh; if (!m.isSkinnedMesh) return; material.map ??= (m.material as MeshStandardMaterial).map; m.material = material; if (kind === 'deer' && !buck) m.geometry = bare ??= doe(m.geometry); m.castShadow = m.receiveShadow = true; m.boundingSphere = new Sphere(new Vector3(), 1.6 / (scale * big)); meshes.push(m); });
    return { object, meshes, bend(heap: Heap, i: number, was?: Was, k?: number) { bend(heap, i, was, k); for (const m of meshes) m.boundingSphere!.center.set(...heap.at(i, 'top1')).divideScalar(scale * big); } };
  };
  const told = ({ kind, size, buck }: { kind: Carcass; size: number; buck: boolean }) => ({ kind, size, horns: kind === 'deer' && buck });
  /** Those that are still coming down, and how each shot one lies. */
  type Falling = ReturnType<typeof limpOne> & { heap: Heap; age: number; was?: Was };
  const falling = new Set<Falling>(), shot = new Map<number, Falling>();
  const fall = (dt: number) => { for (const f of falling) { f.heap.update(dt); f.age += dt; f.bend(f.heap, 0, f.was, Math.min(1, f.age / MELT)); if (f.heap.still && f.age > MELT) falling.delete(f); } };
  const startFall = (g: { kind: Carcass; size: number; buck: boolean }, at: { x: number; y: number; z: number }, floor: (x: number, z: number) => number, lay: (h: Heap) => void, was?: Was): Falling => {
    const heap = new Heap(ground((x, z) => floor(at.x + x, at.z + z) - at.y)), f: Falling = { ...limpOne(g), heap, age: 0, was }; lay(heap); f.object.position.set(at.x, at.y, at.z); f.bend(heap, 0, was, was ? 0 : 1); falling.add(f); return f;
  };
  return {
    object, antlers: antlersOf(files.deer.gltf.scene, files.deer.scale),
    headOf(a) { const b = bodies.get(animals.indexOf(a)); if (!b?.ends || !b.shown || !b.root.visible) return null; const { neck, head, skull } = b.ends; b.root.updateMatrixWorld(true); return { neck: neck.getWorldPosition(new Vector3()), head: head.localToWorld(skull.clone()) }; },
    limp: limpOne,
    slung(g) { const h = slung(told(g)), { object, bend } = limpOne(g); bend(h, 0); return { object, legs: new Vector3(...heldAt(h)), rump: new Vector3(...h.at(0, 'top3')) }; },
    racked(g) { const { object, bend } = limpOne(g); bend(racked(told(g)), 0); return object; },
    drop: (g, at, floor) => startFall(g, at, floor, (h) => h.add({ kind: g.kind, size: g.size, horns: g.kind === 'deer' && g.buck, x: 0, y: 0.75, z: 0, yaw: at.yaw, roll: Math.PI / 2 - 0.25 }, 0.6)).object,
    carcass({ kind, size: big, buck }) {
      const { gltf, material, scale, size, wide } = files[kind], model = clone(gltf.scene), tilt = new Group(), root = new Group(), { lie } = LOOKS[kind];
      model.scale.setScalar(scale * big); model.position.y = -((size.min.y + size.max.y) / 2) * scale * big;
      tilt.add(model); root.add(tilt); root.updateMatrixWorld(true);
      model.traverse((o) => {
        if (o.name in lie) o.quaternion.premultiply(q.setFromAxisAngle(X.clone().applyQuaternion(o.parent!.getWorldQuaternion(new Quaternion()).invert()).normalize(), lie[o.name] * 0.8));
        const m = o as SkinnedMesh;
        if (!m.isSkinnedMesh) return;
        m.material = material; if (kind === 'deer' && !buck) m.geometry = bare ??= doe(m.geometry);
        m.castShadow = m.receiveShadow = true; m.boundingSphere = new Sphere(new Vector3(), LOOKS[kind].reach ?? 1);
      });
      tilt.rotation.z = Math.PI / 2; tilt.position.y = wide * big * 0.45;
      return root;
    },
    update(dt, camera) {
      fall(dt);
      animals.forEach((d, i) => {
        const down = shot.get(i), away = Math.hypot(d.x - camera.position.x, d.z - camera.position.z), here = away < LOOKS[d.kind].seen && !d.taken;
        if (down && (d.state !== 'dead' || !here)) { object.remove(down.object); falling.delete(down); shot.delete(i); } // cut up, taken along, or out of sight
        if (!here) { const was = bodies.get(i); if (was) { was.root.visible = false; bodies.delete(i); put(was); } return; }
        const b = bodyOf(d, i); b.root.visible = true;
        if (d.state === 'dead' && !b.moves && (d.kind === 'deer' || d.kind === 'boar')) { // dead weight from here on
          if (!shot.has(i)) {
            const { kind } = d, side = i % 2 ? 1 : -1, was = b.shown ? wasOf(b.root, new Vector3(d.x, d.y, d.z)) : undefined;
            const f = startFall({ kind, size: d.size, buck: d.buck }, d, heightAt, (h) => h.add({ kind, size: d.size, horns: kind === 'deer' && d.buck, x: 0, y: STANDS[kind] * d.size, z: 0, yaw: d.yaw, roll: -side * 0.22 }, 0.2, b.ran * 0.5, side * 0.9), was); shot.set(i, f); object.add(f.object);
          }
          b.root.visible = false; b.shown = true; for (const m of shot.get(i)!.meshes) m.castShadow = away < shadows; return;
        }
        b.ran = d.speed;
        b.root.position.set(d.x, d.y, d.z);
        b.root.rotation.y = d.yaw;
        b.mesh.castShadow = away < shadows;
        pose(b, d, b.shown ? dt : 10); // just come into sight: straight into its pose
        b.shown = true;
      });
    },
    ready(on) {
      for (const k of KINDS) {
        const i = animals.findIndex((a) => a.kind === k), b = bodyOf(animals[i], i);
        b.mesh.frustumCulled = !on;
        if (on) { b.root.visible = true; b.mesh.castShadow = true; }
      }
    },
  };
}
