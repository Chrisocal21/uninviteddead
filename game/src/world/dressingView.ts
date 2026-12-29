/** Draws what dresses the rooms you can go into: the game's own models, each loaded once, and only near you. */
import { Box3, Group, Mesh, Vector3, type MeshStandardMaterial, type Object3D, type PerspectiveCamera } from 'three/webgpu';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MODELS, dress, type Model } from './dressing';
import { yawOf } from './fronts';
import type { Inside } from './inside';

/** Rooms further off than this are not dressed (m). */
const FAR = 45;
/** As worn and dusty as the rooms they stand in. */
const DIM = 0.66;

export type Dressing = { object: Group; /** One of each at this spot, so all of them are drawn once before play; null puts them away. */ warm(at: { x: number; y: number; z: number } | null): void; update(camera: PerspectiveCamera): void };
export async function createDressing(insides: Inside[]): Promise<Dressing> {
  const box = new Box3(), mid = new Vector3();
  const models = new Map<Model, { stood: Object3D; flat: Object3D }>(await Promise.all(MODELS.map(async (n): Promise<[Model, { stood: Object3D; flat: Object3D }]> => {
    const { scene } = await new GLTFLoader().loadAsync(`${import.meta.env.BASE_URL}assets/props/${n}.glb`);
    scene.traverse((o) => { if (!(o instanceof Mesh)) return; o.receiveShadow = true; const m = o.material as MeshStandardMaterial; if (!m.userData.dim) { m.color.multiplyScalar(DIM); m.userData.dim = true; } });
    scene.updateMatrixWorld(true); box.setFromObject(scene).getCenter(mid);
    const flat = new Group(), stood = new Group(), hung = scene.clone();
    hung.position.set(-mid.x, -mid.y, -box.min.z + 0.004); flat.add(hung); // its back on the wall
    scene.position.set(-mid.x, -box.min.y, -mid.z); stood.add(scene); // stands on its lowest point
    return [n, { stood, flat }];
  })));
  const object = new Group(), samples = new Group(), rooms = insides.map((s) => {
    const g = new Group(), yaw = yawOf(s.front), p = s.at(s.W / 2, s.D / 2);
    for (const t of dress(s)) { const m = models.get(t.what)![t.flat ? 'flat' : 'stood'].clone(), at = s.at(t.x, t.d); m.position.set(at.x, s.floor + t.y, at.z); m.rotation.y = yaw + t.yaw; m.scale.setScalar(t.size ?? 1); g.add(m); }
    for (const m of g.children) m.visible = false; g.visible = false; g.updateMatrixWorld(true); object.add(g); return { g, p };
  });
  for (const { stood } of models.values()) samples.add(stood);
  samples.scale.setScalar(0.5); samples.visible = false; object.add(samples); object.name = 'dressing';
  return {
    object,
    warm(at) { samples.visible = !!at; if (at) samples.position.set(at.x, at.y, at.z); else object.remove(samples); },
    update({ position: c }) { for (const { g, p } of rooms) { g.visible = Math.hypot(c.x - p.x, c.z - p.z) < FAR; if (!g.visible) continue; const next = g.children.find((m) => !m.visible); if (next) next.visible = true; } } // one more each frame the first time, so walking up to a house does not stall,
  };
}
