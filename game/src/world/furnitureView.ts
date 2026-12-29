/** Draws the furniture: every piece of one kind in one go, and only near you. The files are listed in `furniture.ts`; what has no file is drawn by `rooms.ts`. */
import { Box3, DynamicDrawUsage, Group, InstancedMesh, Matrix4, Mesh, Quaternion, Vector3, type BufferGeometry, type Material, type MeshStandardMaterial, type PerspectiveCamera } from 'three/webgpu';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { yawOf } from './fronts';
import { FILES, modelFor, slot, type Slot } from './furniture';
import type { Inside } from './inside';
import { Kit } from './kit';
import { fillRoom } from './rooms';

/** Rooms further off than this are not furnished, how often that is looked at again, and how many of one kind can show at once. */
const FAR = 45, AGAIN = 3, MOST = 96;
/** As worn and dusty as the rooms it stands in. */
const DIM = 0.6;
type Part = { mesh: InstancedMesh; at: Matrix4 };
export type Furniture = { object: Group; warm(at: { x: number; y: number; z: number } | null): void; update(camera: PerspectiveCamera): void };

/** `insides`: every room there is. `bare`: the ones whose own drawing has none of the rest in it yet, each with its luck. */
export async function createFurniture(insides: Inside[], bare: { s: Inside; seed: number }[], worn: Material): Promise<Furniture> {
  const object = new Group(), up = new Vector3(0, 1, 0), parts = new Map<Slot, Part[]>(await Promise.all(FILES.map(async (n): Promise<[Slot, Part[]]> => {
    const { scene } = await new GLTFLoader().loadAsync(`${import.meta.env.BASE_URL}assets/furniture/${n}.glb`); scene.updateMatrixWorld(true);
    // whatever size a file comes in, it is made to fit its slot
    const box = new Box3().setFromObject(scene), size = box.getSize(new Vector3()), mid = box.getCenter(new Vector3()), [w, h, d] = slot(n).size, fit = new Matrix4().makeScale(w / size.x, h / size.y, d / size.z).multiply(new Matrix4().makeTranslation(-mid.x, -box.min.y, -mid.z)), list: Part[] = [];
    scene.traverse((o) => {
      if (!(o instanceof Mesh)) return; const m = o.material as MeshStandardMaterial; if (!m.userData.dim) { m.color.multiplyScalar(DIM); m.userData.dim = true; }
      const mesh = new InstancedMesh(o.geometry as BufferGeometry, m, MOST); mesh.name = `furniture ${n}`; mesh.instanceMatrix.setUsage(DynamicDrawUsage); mesh.frustumCulled = false; mesh.receiveShadow = true; mesh.count = 0; mesh.visible = false; object.add(mesh); list.push({ mesh, at: fit.clone().multiply(o.matrixWorld) });
    });
    return [n, list];
  })));
  const all = insides.flatMap((s) => s.blocks.flatMap((b) => {
    const m = modelFor(b); if (!m) return []; const p = s.at((b.x0 + b.x1) / 2, (b.d0 + b.d1) / 2), yaw = yawOf(s.front) + m.yaw;
    return [{ slot: m.slot, x: p.x, z: p.z, matrix: new Matrix4().compose(new Vector3(p.x + Math.sin(yaw) * m.ahead, s.floor + b.y0, p.z + Math.cos(yaw) * m.ahead), new Quaternion().setFromAxisAngle(up, yaw), new Vector3(...m.scale)) }];
  }));
  const rest = bare.map(({ s, seed }) => {
    const pair = { shell: new Kit(), trim: new Kit() }, g = new Group(), p = s.at(s.W / 2, s.D / 2); fillRoom(pair, s, seed);
    for (const k of [pair.shell, pair.trim]) if (k.triangles) { const m = new Mesh(k.geometry(), worn); m.receiveShadow = true; m.name = 'room'; g.add(m); } g.visible = false; object.add(g); return { g, ...p };
  });
  const was = new Vector3(Infinity, 0, 0), one = new Matrix4(); object.name = 'furniture';
  const show = (n: Slot, list: Matrix4[]) => { for (const { mesh, at } of parts.get(n)!) { mesh.count = Math.min(MOST, list.length); mesh.visible = mesh.count > 0; for (let i = 0; i < mesh.count; i++) mesh.setMatrixAt(i, one.multiplyMatrices(list[i], at)); mesh.instanceMatrix.needsUpdate = true; } };
  return {
    object,
    warm(at) { was.x = Infinity; const small = at && [new Matrix4().makeScale(0.5, 0.5, 0.5).setPosition(at.x, at.y, at.z)]; for (const n of FILES) show(n, small ?? []); },
    update({ position: c }) {
      if (Math.hypot(c.x - was.x, c.z - was.z) < AGAIN) return; was.copy(c);
      const near = all.map((a) => ({ a, far: Math.hypot(a.x - c.x, a.z - c.z) })).filter((q) => q.far < FAR).sort((p, q) => p.far - q.far);
      for (const n of FILES) show(n, near.filter((q) => q.a.slot === n).map((q) => q.a.matrix));
      for (const r of rest) r.g.visible = Math.hypot(r.x - c.x, r.z - c.z) < FAR + 8;
    },
  };
}
