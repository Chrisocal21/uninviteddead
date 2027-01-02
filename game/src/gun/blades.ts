/** The hatchet and the knives: Chris's models, turned to sit in the hand. The handle runs up +y, the edge faces -z, and the palm is at the origin. */
import * as THREE from 'three/webgpu';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { Hold } from './hand';
import { KNIFE_GRIP } from './hand';
import { handSocket } from './handSockets';
import { mount } from './weaponGeometry';
import type { MeleeId } from './rules';

/** `at`: where the palm goes on the model, along it and up it (m). `slope`: how far its handle leans. `tip`: how far forward it is held. `half`: half the handle, across and front to back. */
const FIT: Record<MeleeId, { file: string; at: [number, number]; slope: number; tip: number; half: [number, number]; /** The middle of its edge, from the palm: up it and out in front (m). */ edge: [number, number]; /** It is among the tools, and that model stands on its handle with its edge at +x: `at` is how far up it the palm goes, and how far to +x. */ stands?: true }> = {
  hunting: { file: 'hunting_knife', at: [0.055, 0.025], slope: 0, tip: -0.45, half: [0.011, 0.018], edge: [0.125, 0.02] },
  stone: { file: 'stone_knife', at: [0.06, 0.053], slope: 0.17, tip: -0.45, half: [0.017, 0.019], edge: [0.13, 0.053] },
  hatchet: { file: 'hatchet', at: [0.13, 0.073], slope: -0.216, tip: -0.2, half: [0.016, 0.026], edge: [0.28, 0.073] },
  fireaxe: { file: 'fire_axe', at: [0.44, 0.15], slope: 0, tip: -0.2, half: [0.0145, 0.02], edge: [0.42, 0.13] },
  stoneaxe: { file: 'axe_stone', at: [0.06, -0.007], slope: 0, tip: -0.2, half: [0.02, 0.022], edge: [0.27, 0.13], stands: true },
  pickaxe: { file: 'pickaxe_stone', at: [0.06, -0.002], slope: 0, tip: -0.2, half: [0.021, 0.022], edge: [0.28, 0.185], stands: true },
};
/** `careful`: the same blade held square across the fingers, for slow work such as cutting up an animal. */
export type Blade = { object: THREE.Group; hold: Hold; careful?: { object: THREE.Group; hold: Hold }; /** Where the left hand goes, for what is swung with both. */ left?: Hold; /** Both hands on a fishing rod that lies where the handle is: from underneath, thumbs along it. */ rod?: { right: Hold; left: Hold } };
/** How slantwise a handle lies across the palm. */
const SLANT = 1.4;
export async function loadBlades(): Promise<Record<MeleeId, Blade>> {
  const loader = new GLTFLoader();
  return Object.fromEntries(await Promise.all((Object.keys(FIT) as MeleeId[]).map(async (id) => {
    const f = FIT[id], { scene } = await loader.loadAsync(`${import.meta.env.BASE_URL}assets/${f.stands ? 'tools' : 'weapons'}/${f.file}.glb`), object = new THREE.Group(), held = new THREE.Group(), lean = new THREE.Group();
    // the model lies along x with its head at -x and its edge down
    scene.quaternion.setFromRotationMatrix(f.stands ? new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, -1), new THREE.Vector3(0, 1, 0), new THREE.Vector3(1, 0, 0)) : new THREE.Matrix4().makeBasis(new THREE.Vector3(0, -1, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(-1, 0, 0)));
    if (f.stands) scene.position.set(0, -f.at[0], f.at[1]); else scene.position.set(0, f.at[0], -f.at[1]);
    scene.traverse((o) => { if (o instanceof THREE.Mesh && o.material instanceof THREE.MeshStandardMaterial) { o.material.metalness = Math.min(o.material.metalness, 0.4); o.material.roughness = Math.max(o.material.roughness, 0.55); } });
    lean.rotation.x = f.slope; held.rotation.x = f.tip; object.name = id;
    mount(lean, 'handle', [0, 0, 0]); mount(lean, 'edge', [0, f.edge[0], -f.edge[1]]);
    lean.add(scene); held.add(lean); object.add(held);
    const socketOn = (o: THREE.Object3D, name: string) => ({ grip: KNIFE_GRIP, socket: handSocket(o, name, 'right', [f.half[0], 0, 0.004], [0.3, 0, -1], [0, 1, 0], ...f.half) }), careful = { object, hold: socketOn(held, `${id} handle`) }, ahead = { object, hold: { grip: KNIFE_GRIP, socket: handSocket(held, `${id} handle, slantwise`, 'right', [f.half[0], 0, 0.004], [0.3, SLANT, -1], [0, 1, 0], ...f.half) } };
    const under = (hand: 'right' | 'left', y: number, turn: number) => { const a = turn * (hand === 'right' ? 1 : -1), k = hand === 'right' ? 1 : -1; return { grip: KNIFE_GRIP, socket: handSocket(object, `rod, ${hand}`, hand, [k * Math.cos(a) * 0.014, y, -k * Math.sin(a) * 0.014], [-Math.sin(a), 0, -Math.cos(a)], [0, 1, 0], 0.014) }; };
    if (id === 'hatchet') return [id, { ...ahead, rod: { right: under('right', 0, 1.9), left: under('left', -0.13, 1.9) }, left: { grip: KNIFE_GRIP, socket: handSocket(held, 'hatchet handle, left', 'left', [-f.half[0], -0.092, 0.012], [-0.3, 0, -1], [0, 1, 0], ...f.half) } }] as const;
    if (id === 'fireaxe') return [id, { ...ahead, left: { grip: KNIFE_GRIP, socket: handSocket(held, 'fire axe handle, left', 'left', [-f.half[0], -0.24, 0.008], [-0.3, 0, -1], [0, 1, 0], ...f.half) } }] as const;
    if (f.stands) return [id, { ...ahead, left: { grip: KNIFE_GRIP, socket: handSocket(held, `${id} handle, left`, 'left', [-f.half[0], -0.085, 0.006], [-0.3, 0, -1], [0, 1, 0], ...f.half) } }] as const;
    // to fight, the handle lies slantwise across the palm, so the blade runs on ahead of the forearm and the wrist stays straight
    return [id, { ...ahead, careful }] as const;
  }))) as Record<MeleeId, Blade>;
}
