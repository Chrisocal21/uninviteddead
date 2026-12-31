/** The guns' models, made by `tools/assets/guns.py`. Every piece that moves is a node of its own, hung from the point it turns round. */
import * as THREE from 'three/webgpu';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { GunId } from './rules';

export type GunModels = Record<GunId, THREE.Object3D>;
export async function loadGuns(): Promise<GunModels> {
  const loader = new GLTFLoader(), [pistol, shotgun, pump, rifle] = await Promise.all(['pistol', 'shotgun', 'pump', 'rifle'].map(async (id) => (await loader.loadAsync(`${import.meta.env.BASE_URL}assets/weapons/${id}.glb`)).scene));
  for (const gun of [pistol, shotgun, pump, rifle]) gun.traverse((o) => { if (o instanceof THREE.Mesh && o.material instanceof THREE.MeshStandardMaterial) for (const t of [o.material.map, o.material.normalMap, o.material.roughnessMap]) if (t) t.anisotropy = 8; });
  return { pistol, shotgun, pump, rifle };
}
/** One piece of a gun, by the name it has in `guns.py`. */
export function piece(gun: THREE.Object3D, name: string): THREE.Object3D {
  const o = gun.getObjectByName(name); if (!o) throw new Error(`The gun has no ${name}`);
  return o;
}
