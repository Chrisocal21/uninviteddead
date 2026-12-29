/** Things for the left hand: turned upright, true to size, with a place for the palm. */
import * as THREE from 'three/webgpu';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { CAN_GRIP, KNIFE_GRIP, type Hold } from './hand';
import { handSocket } from './handSockets';

/** `eaten`: scaled down along its length as it goes, from the top. `top`: from the middle to the top (m). */
export type Prop = { object: THREE.Group; eaten: THREE.Group; hold: Hold; top: number };

/** The flashlight, pointing down -z, its middle at the origin, with a lit lens. */
export async function loadLight(): Promise<THREE.Object3D> {
  const { scene } = await new GLTFLoader().loadAsync(`${import.meta.env.BASE_URL}assets/items/flashlight.glb`), g = new THREE.Group(), box = new THREE.Box3().setFromObject(scene), mid = box.getCenter(new THREE.Vector3()), turn = new THREE.Group();
  scene.position.sub(mid); turn.rotation.y = Math.PI / 2; turn.add(scene); // its head is at +x
  const lens = new THREE.Mesh(new THREE.CircleGeometry(0.018, 20), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 2.7, 2.1) })); lens.rotation.y = Math.PI; lens.position.z = -(box.max.x - box.min.x) / 2 - 0.0008;
  g.add(turn, lens); g.name = 'flashlight'; return g;
}

/** `long`: how long it really is (m). `at`: how far up it the palm goes, as a share of that. `ahead`: it points down -z, and is held in a raised fist. */
export function propOf(thing: THREE.Object3D, long: number, at: number, ahead = false, flip = false): Prop {
  const o = thing.clone(), object = new THREE.Group(), eaten = new THREE.Group(), fit = new THREE.Group();
  if (ahead) { object.add(o); const z = -long * at; return { object, eaten, top: long / 2, hold: { grip: KNIFE_GRIP, socket: handSocket(object, 'Flashlight', 'left', [-0.0175, 0, z], [0, 1, -0.12], [0, 0.12, 1], 0.0175) } }; }
  o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(o), size = box.getSize(new THREE.Vector3()).toArray(), mid = box.getCenter(new THREE.Vector3()), [thin, wide, tall] = [0, 1, 2].sort((a, b) => size[a] - size[b]);
  // its longest side up, its thinnest towards the palm
  const axis = (i: number) => new THREE.Vector3().setComponent(i, 1), up = axis(tall), out = axis(thin), side = up.clone().cross(out); void wide;
  const k = long / size[tall], turn = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(side, up, out).transpose());
  const holder = new THREE.Group(); holder.add(o); o.position.copy(mid).negate(); fit.add(holder); holder.quaternion.copy(turn); holder.scale.setScalar(k);
  if (flip) fit.rotation.z = Math.PI;
  fit.position.y = long / 2; eaten.position.y = -long / 2; eaten.add(fit); object.add(eaten);
  const deep = Math.min(0.045, (size[thin] * k) / 2), across = Math.min(0.045, (size[wide] * k) / 2);
  return { object, eaten, top: long / 2, hold: { grip: CAN_GRIP, socket: handSocket(object, 'Something to eat', 'left', [0, at * long, -deep], [1, 0, 0], [0, 1, 0], deep, Math.max(across, 0.012)) } };
}
