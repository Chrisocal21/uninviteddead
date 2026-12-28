/** The hatchet and the knives: Chris's models, turned to sit in the hand. The handle runs up +y, the edge faces -z, and the palm is at the origin. */
import * as THREE from 'three/webgpu';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { Hold } from './hand';
import { KNIFE_GRIP } from './hand';
import { handSocket } from './handSockets';
import type { MeleeId } from './rules';

/** `at`: where the palm goes on the model, along it and up it (m). `slope`: how far its handle leans. `tip`: how far forward it is held. `half`: half the handle, across and front to back. */
const FIT: Record<MeleeId, { file: string; at: [number, number]; slope: number; tip: number; half: [number, number] }> = {
  hunting: { file: 'hunting_knife', at: [0.055, 0.025], slope: 0, tip: -0.95, half: [0.011, 0.018] },
  stone: { file: 'stone_knife', at: [0.06, 0.053], slope: 0.17, tip: -0.95, half: [0.017, 0.019] },
  hatchet: { file: 'hatchet', at: [0.13, 0.073], slope: -0.216, tip: -0.35, half: [0.016, 0.026] },
};
export type Blade = { object: THREE.Group; hold: Hold };
export async function loadBlades(): Promise<Record<MeleeId, Blade>> {
  const loader = new GLTFLoader();
  return Object.fromEntries(await Promise.all((Object.keys(FIT) as MeleeId[]).map(async (id) => {
    const f = FIT[id], { scene } = await loader.loadAsync(`${import.meta.env.BASE_URL}assets/weapons/${f.file}.glb`), object = new THREE.Group(), held = new THREE.Group(), lean = new THREE.Group();
    // the model lies along x with its head at -x and its edge down
    scene.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, -1, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(-1, 0, 0)));
    scene.position.set(0, f.at[0], -f.at[1]);
    scene.traverse((o) => { if (o instanceof THREE.Mesh && o.material instanceof THREE.MeshStandardMaterial) { o.material.metalness = Math.min(o.material.metalness, 0.4); o.material.roughness = Math.max(o.material.roughness, 0.55); } });
    lean.rotation.x = f.slope; held.rotation.x = f.tip; object.name = id;
    lean.add(scene); held.add(lean); object.add(held);
    return [id, { object, hold: { grip: KNIFE_GRIP, socket: handSocket(held, `${id} handle`, 'right', [f.half[0], 0, 0.004], [0.3, 0, -1], [0, 1, 0], ...f.half) } }] as const;
  }))) as Record<MeleeId, Blade>;
}
