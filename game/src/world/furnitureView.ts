/** Draws the furniture: every piece of one kind in one go, and only near you. The files are listed in `furniture.ts`; what has no file is drawn by `rooms.ts`. */
import { Box3, DynamicDrawUsage, Euler, Group, InstancedMesh, Matrix4, Mesh, Quaternion, Vector3, type BufferGeometry, type Material, type MeshStandardMaterial, type PerspectiveCamera } from 'three/webgpu';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { yawOf } from './fronts';
import { FILES, MOVES, QUICK, modelFor, slot, type Move, type Slot } from './furniture';
import type { Block, Inside } from './inside';
import { Kit } from './kit';
import { swings } from './larder';
import { fillRoom } from './rooms';

/** Rooms further off than this are not furnished, how often that is looked at again, and how many of one kind can show at once. */
const FAR = 45, AGAIN = 3, MOST = 96;
/** As worn and dusty as the rooms it stands in. */
const DIM = 0.6;
type Part = { mesh: InstancedMesh; at: Matrix4; /** What it is called in the file. */ name: string };
type Pose = Partial<Record<Move, { k: number; to: number }>>;
export type Furniture = { object: Group; warm(at: { x: number; y: number; z: number } | null): void; update(camera: PerspectiveCamera, dt?: number): void; /** Opens (1) or shuts (0) a part of it, or at once. The flush goes back by itself. */ move(b: Block, m: Move, to: number, now?: boolean): void; /** Is it open, or on its way there? */ opened(b: Block, m: Move): boolean; /** How far open it is now, 0 to 1. */ how(b: Block, m: Move): number; /** Something beside it is in the way of its doors. */ tight(b: Block): boolean; /** From the sizes in its file to where it stands; null when it has no file. */ place(b: Block): Matrix4 | null };

/** `insides`: every room there is. `bare`: the ones whose own drawing has none of the rest in it yet, each with its luck. */
export async function createFurniture(insides: Inside[], bare: { s: Inside; seed: number }[], worn: Material): Promise<Furniture> {
  const object = new Group(), up = new Vector3(0, 1, 0), fits = new Map<Slot, Matrix4>(), parts = new Map<Slot, Part[]>(await Promise.all(FILES.map(async (n): Promise<[Slot, Part[]]> => {
    const { scene } = await new GLTFLoader().loadAsync(`${import.meta.env.BASE_URL}assets/furniture/${n}.glb`); scene.updateMatrixWorld(true);
    // whatever size a file comes in, it is made to fit its slot
    const box = new Box3().setFromObject(scene), size = box.getSize(new Vector3()), mid = box.getCenter(new Vector3()), [w, h, d] = slot(n).size, fit = new Matrix4().makeScale(w / size.x, h / size.y, d / size.z).multiply(new Matrix4().makeTranslation(-mid.x, -box.min.y, -mid.z)), list: Part[] = []; fits.set(n, fit);
    scene.traverse((o) => {
      if (!(o instanceof Mesh)) return; const m = o.material as MeshStandardMaterial; if (!m.userData.dim) { m.color.multiplyScalar(DIM); m.userData.dim = true; }
      const mesh = new InstancedMesh(o.geometry as BufferGeometry, m, MOST); mesh.name = `furniture ${n}`; mesh.instanceMatrix.setUsage(DynamicDrawUsage); mesh.frustumCulled = false; mesh.receiveShadow = true; mesh.count = 0; mesh.visible = false; object.add(mesh); list.push({ mesh, at: fit.clone().multiply(o.matrixWorld), name: o.name });
    });
    return [n, list];
  })));
  const all = insides.flatMap((s) => s.blocks.flatMap((b) => {
    const m = modelFor(b); if (!m) return []; const p = s.at((b.x0 + b.x1) / 2, (b.d0 + b.d1) / 2), yaw = yawOf(s.front) + m.yaw;
    return [{ slot: m.slot, block: b, tight: m.slot === 'fridge' && !swings(b, s), x: p.x, z: p.z, matrix: new Matrix4().compose(new Vector3(p.x + Math.sin(yaw) * m.ahead, s.floor + b.y0, p.z + Math.cos(yaw) * m.ahead), new Quaternion().setFromAxisAngle(up, yaw), new Vector3(...m.scale)) }];
  }));
  const rest = bare.map(({ s, seed }) => {
    const pair = { shell: new Kit(), trim: new Kit() }, g = new Group(), p = s.at(s.W / 2, s.D / 2); fillRoom(pair, s, seed);
    for (const k of [pair.shell, pair.trim]) if (k.triangles) { const m = new Mesh(k.geometry(), worn); m.receiveShadow = true; m.name = 'room'; g.add(m); } g.visible = false; object.add(g); return { g, ...p };
  });
  const was = new Vector3(Infinity, 0, 0), one = new Matrix4(); object.name = 'furniture';
  type Seen = { matrix: Matrix4; block?: Block; tight?: boolean };
  const poses = new Map<Block, Pose>(), bend = new Matrix4(), turn = new Quaternion(), angle = new Euler(), by = new Vector3(), whole = new Vector3(1, 1, 1), ease = (k: number) => k * k * (3 - 2 * k); let near: (typeof all)[number][] = [];
  /** `only`: just the parts that move. */
  const show = (n: Slot, list: Seen[], only = false) => { for (const { mesh, at, name } of parts.get(n)!) { const how = MOVES[n]?.[name]; if (only && !how) continue; mesh.count = Math.min(MOST, list.length); mesh.visible = mesh.count > 0; for (let i = 0; i < mesh.count; i++) { const b = list[i].block, k = how && b ? ease(poses.get(b)?.[how.move]?.k ?? 0) * (list[i].tight ? (how.tight ?? 1) : 1) : 0; one.multiplyMatrices(list[i].matrix, at); if (how && k) { const [a, c, d] = how.turn ?? [0, 0, 0], [x, y, z] = how.shift ?? [0, 0, 0]; one.multiply(bend.compose(by.set(x * k, y * k, z * k), turn.setFromEuler(angle.set(a * k, c * k, d * k)), whole)); } mesh.setMatrixAt(i, one); } mesh.instanceMatrix.needsUpdate = true; } };
  return {
    object,
    warm(at) { was.x = Infinity; const small = at && [{ matrix: new Matrix4().makeScale(0.5, 0.5, 0.5).setPosition(at.x, at.y, at.z) }]; for (const n of FILES) show(n, small ?? []); },
    move(b, m, to, now = false) { let p = poses.get(b); if (!p) poses.set(b, (p = {})); const q = (p[m] ??= { k: 0, to: 0 }); q.to = to; if (now) { q.k = to; was.x = Infinity; } },
    opened: (b, m) => (poses.get(b)?.[m]?.to ?? 0) > 0.5, tight: (b) => all.find((q) => q.block === b)?.tight ?? false, how: (b, m) => ease(poses.get(b)?.[m]?.k ?? 0),
    place(b) { const a = all.find((q) => q.block === b); return a ? a.matrix.clone().multiply(fits.get(a.slot)!) : null; },
    update({ position: c }, dt = 0) {
      const stirred = new Set<Slot>(); // only what is near is seen to move
      if (dt) for (const a of near) for (const [m, q] of Object.entries(poses.get(a.block) ?? {}) as [Move, { k: number; to: number }][]) { if (q.k === q.to) continue; const d = q.to - q.k, s = QUICK[m] * dt; q.k = Math.abs(d) <= s ? q.to : q.k + Math.sign(d) * s; if (m === 'flush' && q.k === 1) q.to = 0; stirred.add(a.slot); }
      for (const n of stirred) show(n, near.filter((a) => a.slot === n), true);
      if (Math.hypot(c.x - was.x, c.z - was.z) < AGAIN) return; was.copy(c);
      near = all.map((a) => ({ a, far: Math.hypot(a.x - c.x, a.z - c.z) })).filter((q) => q.far < FAR).sort((p, q) => p.far - q.far).map((q) => q.a);
      for (const n of FILES) show(n, near.filter((a) => a.slot === n));
      for (const r of rest) r.g.visible = Math.hypot(r.x - c.x, r.z - c.z) < FAR + 8;
    },
  };
}
