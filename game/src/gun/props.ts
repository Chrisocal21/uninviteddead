/** Things for the left hand: turned upright, true to size, with a place for the palm. */
import * as THREE from 'three/webgpu';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { BODY } from '../phone/rules';
import { PHONE, TILT, type Anchor, type Way } from '../player/anchors';
import type { Blade } from './blades';
import { CAN_GRIP, FLAT_GRIP, KNIFE_GRIP, PALM_GRIP, PHONE_GRIP, type Grip, type Hold } from './hand';
import { handSocket, type HandSocket } from './handSockets';

/** `eaten`: scaled down along its length as it goes, from the top. `top`: from the middle to the top (m). `at`: the anchor, where the palm lies on it. */
export type Prop = { object: THREE.Group; eaten: THREE.Group; hold: Hold; top: number; at: THREE.Vector3; way: Way; tilt: [number, number, number] };

/** The flashlight, pointing down -z, its middle at the origin, with a lit lens. */
export async function loadLight(): Promise<THREE.Object3D> {
  const { scene } = await new GLTFLoader().loadAsync(`${import.meta.env.BASE_URL}assets/items/flashlight.glb`), g = new THREE.Group(), box = new THREE.Box3().setFromObject(scene), mid = box.getCenter(new THREE.Vector3()), turn = new THREE.Group();
  scene.position.sub(mid); turn.rotation.y = Math.PI / 2; turn.add(scene); // its head is at +x
  const lens = new THREE.Mesh(new THREE.CircleGeometry(0.018, 20), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 2.7, 2.1) })); lens.rotation.y = Math.PI; lens.position.z = -(box.max.x - box.min.x) / 2 - 0.0008;
  g.add(turn, lens); g.name = 'flashlight'; return g;
}
const propAs = (object: THREE.Group, eaten: THREE.Group, top: number, way: Way, tilt: [number, number, number], grip: Grip, socket: HandSocket): Prop => ({ object, eaten, top, way, tilt, at: socket.position.clone(), hold: { grip, socket } });
/** The flashlight in a raised fist. */
export function lightProp(light: THREE.Object3D): Prop { const object = new THREE.Group(); object.add(light.clone()); return propAs(object, new THREE.Group(), 0.09, 'round', TILT.round, KNIFE_GRIP, handSocket(object, 'Flashlight', 'left', [-0.0175, 0, 0.036], [0, 1, -0.12], [0, 0.12, 1], 0.0175)); }
/** Your phone, the glass towards you. It is already true to size. */
export function phoneProp(phone: THREE.Object3D): Prop { const object = new THREE.Group(), { at, tilt } = PHONE; object.add(phone); return propAs(object, new THREE.Group(), BODY.tall / 2, 'round', tilt, PHONE_GRIP, handSocket(object, 'Behind the phone', 'left', [at[0], at[1], -BODY.deep / 2 - 0.0018], [1, 0.3, 0], [0, 1, 0], BODY.deep / 2)); }
/** A knife or the hatchet, as something you take: its handle runs up, the palm is at its origin. */
export function bladeProp(blade: Blade): Prop { const object = new THREE.Group(), o = (blade.careful?.object ?? blade.object).clone(); o.visible = true; object.add(o); return propAs(object, new THREE.Group(), 0.1, 'round', [-0.25, 0.3, 0.15], KNIFE_GRIP, handSocket(object, 'Taken by the handle', 'left', [-0.014, 0, 0.004], [0.3, 0, -1], [0, 1, -0.3], 0.014, 0.02)); }

/** How thick a thing is where it is cut across at this height: its lowest and highest x and z there, or null if it is not that high. Every triangle that passes through is counted. */
export function cutAt(o: THREE.Object3D, y: number): { x0: number; x1: number; z0: number; z1: number } | null {
  const v = [0, 1, 2].map(() => new THREE.Vector3()); let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity; o.updateMatrixWorld(true);
  o.traverse((m) => {
    if (!(m instanceof THREE.Mesh)) return;
    const g = m.geometry as THREE.BufferGeometry, at = g.getAttribute('position'), index = g.index, n = index ? index.count : at.count;
    for (let i = 0; i < n; i += 3) {
      v.forEach((p, k) => p.fromBufferAttribute(at, index ? index.getX(i + k) : i + k).applyMatrix4(m.matrixWorld));
      for (let k = 0; k < 3; k++) { const a = v[k], b = v[(k + 1) % 3]; if ((a.y - y) * (b.y - y) > 0 || a.y === b.y) continue; const t = (y - a.y) / (b.y - a.y), x = a.x + (b.x - a.x) * t, z = a.z + (b.z - a.z) * t; x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
    }
  });
  return x1 >= x0 ? { x0, x1, z0, z1 } : null;
}
/** The highest or lowest point of it straight over or under here. */
function skinAt(o: THREE.Object3D, x: number, z: number, near: number, side: 1 | -1): number | null {
  const p = new THREE.Vector3(); let best: number | null = null; o.updateMatrixWorld(true);
  o.traverse((m) => { if (!(m instanceof THREE.Mesh)) return; const at = (m.geometry as THREE.BufferGeometry).getAttribute('position'); for (let i = 0; i < at.count; i++) { p.fromBufferAttribute(at, i).applyMatrix4(m.matrixWorld); if (Math.hypot(p.x - x, p.z - z) < near && (best === null || (p.y - best) * side > 0)) best = p.y; } });
  return best;
}

/** A thing with its anchor: true to size, standing as it is held, and the palm's place measured on the thing itself, so that the fingers close on what is really there. */
export function propOf(thing: THREE.Object3D, a: Anchor): Prop {
  const o = thing.clone(), object = new THREE.Group(), eaten = new THREE.Group(), fit = new THREE.Group(), holder = new THREE.Group(), tilt = a.tilt ?? TILT[a.way];
  if (a.way === 'round') { o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); } o.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(o), size = box.getSize(new THREE.Vector3()).toArray(), mid = box.getCenter(new THREE.Vector3()), [thin, , tall] = [0, 1, 2].sort((i, j) => size[i] - size[j]), k = a.long / size[tall], inner = new THREE.Group();
  inner.add(o); inner.position.copy(mid).negate(); holder.add(inner); holder.scale.setScalar(k);
  if (a.way === 'round') { // its longest side up, its thinnest towards the palm
    const axis = (i: number) => new THREE.Vector3().setComponent(i, 1), up = axis(tall), out = axis(thin), side = up.clone().cross(out); holder.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(side, up, out).transpose());
    if (a.flip) fit.rotation.z = Math.PI;
  } else holder.rotation.set(...(a.turn ?? [0, 0, 0]));
  fit.add(holder); fit.updateMatrixWorld(true); const now = new THREE.Box3().setFromObject(fit), wide = now.getSize(new THREE.Vector3()), high = wide.y; fit.position.y += high / 2;
  eaten.position.y = -high / 2; eaten.add(fit); object.add(eaten); object.updateMatrixWorld(true);
  const as = (grip: Grip, socket: HandSocket) => propAs(object, eaten, high / 2, a.way, tilt, grip, socket);
  if (a.way === 'round') {
    const y = (a.at ?? 0) * a.long, cut = cutAt(object, y) ?? { x0: -0.02, x1: 0.02, z0: -0.02, z1: 0.02 }, deep = Math.max(0.003, (cut.z1 - cut.z0) / 2), across = Math.max(0.008, (cut.x1 - cut.x0) / 2), reach = Math.min(0.055, across);
    return as(across < 0.022 ? KNIFE_GRIP : CAN_GRIP, handSocket(object, 'Held round', 'left', [cut.x0 + reach, y, cut.z0], [1, 0, 0], [0, 1, 0], Math.min(0.055, deep), reach));
  }
  if (a.way === 'palm') return as(a.long > 0.3 ? CAN_GRIP : PALM_GRIP, handSocket(object, 'Lies in the palm', 'left', [0, -high / 2 + (a.long > 0.3 ? 0 : 0.002), 0], [0.35, 0, -1], [-1, 0, -0.35], a.long > 0.3 ? Math.min(0.055, high / 2) : 0.02));
  if (a.way === 'flat') { // at the corner nearest to you on the left
    const x = -wide.x * 0.3, z = wide.z * 0.26, under = skinAt(object, x + 0.03, z - 0.03, 0.035, -1) ?? -high / 2, over = skinAt(object, x + 0.03, z - 0.03, 0.035, 1) ?? high / 2;
    return as(FLAT_GRIP, handSocket(object, 'Held by its edge', 'left', [x, under, z], [0.75, 0, -0.66], [-0.66, 0, -0.75], (over - under) / 2));
  }
  const [x, y, z] = a.spot ?? [0, 0.5, 0], [r, d] = a.half ?? [0.014, 0.014], at = [x, y, z].map((s, i) => s * wide.getComponent(i)) as [number, number, number];
  const skin = skinAt(object, at[0], at[2], 0.03, 1); return as(KNIFE_GRIP, handSocket(object, 'Hangs from the hand', 'left', [at[0], Math.min(at[1] + r, skin ?? at[1] + r), at[2]], [0, 0, -1], [1, 0, 0], r, d));
}
