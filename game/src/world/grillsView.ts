/** Draws the grills in the backyards near you, each with its tank unless somebody took it, and the board in the fire station with the axe on it. */
import { BoxGeometry, CylinderGeometry, Group, InstancedMesh, Matrix4, Mesh, MeshStandardNodeMaterial, Quaternion, SphereGeometry, TorusGeometry, Vector3, type BufferGeometry, type Object3D } from 'three/webgpu';
import { whole, type Bit } from '../camp/wildView';
import type { Grill } from './grills';

/** Drawn this near (m), and looked over again after you have gone this far. */
const SEEN = 75, STEP = 6, MANY = 16, PI = Math.PI;
const box = (w: number, h: number, d: number, x: number, y: number, z: number): BufferGeometry => new BoxGeometry(w, h, d).translate(x, y, z), rod = (r: number, l: number, x: number, y: number, z: number) => new CylinderGeometry(r, r, l, 10).rotateZ(PI / 2).translate(x, y, z);
/** A gas grill: legs, a shelf below, the box with its lid shut, a wooden board on each side, two wheels, and knobs. Its front is +z. */
function grill(): BufferGeometry {
  const out: Bit[] = [], steel = '#2f3233', worn = '#4a4c4a', rust = '#6b4a34', wood = '#8a6d4c';
  for (const x of [-0.3, 0.3]) for (const z of [-0.2, 0.2]) out.push([box(0.035, 0.74, 0.035, x, 0.4, z), steel]);
  out.push([box(0.62, 0.02, 0.42, 0, 0.2, 0), rust], [box(0.66, 0.16, 0.46, 0, 0.8, 0), worn], [box(0.68, 0.025, 0.48, 0, 0.885, 0), steel]);
  const lid = new CylinderGeometry(0.235, 0.235, 0.66, 22, 1, false, 0, PI).rotateZ(PI / 2).rotateX(-PI / 2); lid.computeBoundingBox(); out.push([lid.translate(0, 0.9, 0), steel]);
  out.push([rod(0.011, 0.44, 0, 1.0, 0.262), '#9a9c98']); for (const x of [-0.2, 0.2]) out.push([box(0.02, 0.02, 0.05, x, 1.0, 0.235), '#9a9c98']);
  for (const s of [-1, 1]) { for (let i = 0; i < 4; i++) out.push([box(0.25, 0.018, 0.092, s * 0.475, 0.872, -0.15 + i * 0.1), i % 2 ? wood : '#7c6143']); out.push([box(0.22, 0.02, 0.02, s * 0.45, 0.855, 0.17), steel], [box(0.22, 0.02, 0.02, s * 0.45, 0.855, -0.17), steel]); }
  for (const x of [-0.16, 0, 0.16]) out.push([new CylinderGeometry(0.024, 0.027, 0.03, 12).rotateX(PI / 2).translate(x, 0.8, 0.245), '#1a1b1c']);
  for (const z of [-0.2, 0.2]) out.push([new TorusGeometry(0.075, 0.022, 8, 18).rotateY(PI / 2).translate(0.335, 0.095, z), '#1a1a1a'], [new CylinderGeometry(0.05, 0.05, 0.02, 12).rotateZ(PI / 2).translate(0.335, 0.095, z), worn]);
  out.push([new SphereGeometry(0.03, 8, 6).translate(0.12, 1.137, 0.02), '#8b8d88']); return whole(out);
}
/** The hose from the box to where the tank hangs, so an empty hook shows that somebody was here first. */
const hose = () => whole([[new TorusGeometry(0.13, 0.009, 6, 18, PI).rotateZ(PI).translate(-0.35, 0.7, 0), '#1c1c1d'], [new CylinderGeometry(0.018, 0.018, 0.05, 8).translate(-0.48, 0.71, 0), '#9a7a3a']]);
type Stood = Grill & { y: number };
/** `tank`: the model, standing on 0 at its real size. */
export function createGrills(all: Stood[], tank: Object3D, hooked: (g: Grill) => boolean) {
  const object = new Group(), look = new MeshStandardNodeMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.15 }), body = [grill(), hose()].map((g) => { const m = new InstancedMesh(g, look, MANY); m.count = 0; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; object.add(m); return m; });
  const tanks = Array.from({ length: MANY }, () => { const t = tank.clone(); t.visible = false; t.traverse((o) => { if (o instanceof Mesh) o.castShadow = o.receiveShadow = true; }); object.add(t); return t; }), was = new Vector3(Infinity, 0, 0), m4 = new Matrix4(), q = new Quaternion(), UP = new Vector3(0, 1, 0), one = new Vector3(1, 1, 1), at = new Vector3();
  object.name = 'grills';
  const put = (these: Stood[]) => { these.slice(0, MANY).forEach((g, i) => { m4.compose(at.set(g.x, g.y, g.z), q.setFromAxisAngle(UP, g.yaw), one); for (const m of body) m.setMatrixAt(i, m4); }); for (const m of body) { m.count = Math.min(MANY, these.length); m.visible = m.count > 0; m.instanceMatrix.needsUpdate = true; } tanks.forEach((t, i) => { const g = these[i]; t.visible = !!g && hooked(g); if (g) { t.position.set(g.x - 0.48 * Math.cos(g.yaw), g.y + 0.12, g.z + 0.48 * Math.sin(g.yaw)); t.rotation.y = g.yaw; } }); };
  const show = (eye: { x: number; z: number }) => { was.set(eye.x, 0, eye.z); put(all.filter((g) => Math.hypot(g.x - eye.x, g.z - eye.z) < SEEN)); };
  return { object, show, update(eye: { x: number; z: number }) { if (Math.hypot(eye.x - was.x, eye.z - was.z) > STEP) show(eye); }, warm(p: { x: number; y: number; z: number } | null) { if (p) { put([{ ...p, yaw: 0, plot: -1, tank: true }]); tanks[0].visible = true; } else { put([]); was.x = Infinity; } } };
}
/** A red board with two hooks, and the axe lying across them with its head to the left. `axe`: as it is held, its handle up. */
export function createAxeBoard(at: { x: number; y: number; z: number; yaw: number } | null, axe: Object3D) {
  const object = new Group(), it = new Group(), o = axe.clone(); object.name = 'fire axe on the wall'; object.visible = !!at; if (at) { object.position.set(at.x, at.y, at.z); object.rotation.y = at.yaw; }
  const board = new Mesh(whole([[box(1.12, 0.5, 0.018, 0, 0, -0.035), '#8f1f15'], [box(1.04, 0.012, 0.004, 0, 0.215, -0.024), '#d8d0ba'], [box(1.04, 0.012, 0.004, 0, -0.215, -0.024), '#d8d0ba'], ...[-0.2, 0.26].flatMap((x): Bit[] => [[box(0.022, 0.022, 0.09, x, -0.032, 0.01), '#2b2c2d'], [box(0.022, 0.05, 0.014, x, -0.012, 0.055), '#2b2c2d']])]), new MeshStandardNodeMaterial({ vertexColors: true, roughness: 0.7 }));
  o.visible = true; o.position.set(0, 0, 0); o.quaternion.setFromRotationMatrix(new Matrix4().makeBasis(new Vector3(0, 0, -1), new Vector3(-1, 0, 0), new Vector3(0, 1, 0))).multiply(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), 0.2)); it.position.set(0.05, 0, 0.012); it.add(o); object.add(board, it); object.traverse((m) => { if (m instanceof Mesh) { m.castShadow = m.receiveShadow = true; m.frustumCulled = true; } });
  return { object, /** Is it still there? */ show(there: boolean) { it.visible = there; } };
}
