/** Draws the rod in your hands, the line and the float. */
import { ROD } from '../gun/viewmodel';
import { Box3, CylinderGeometry, Group, Mesh, MeshStandardNodeMaterial, Quaternion, SphereGeometry, Vector3, type Object3D, type PerspectiveCamera } from 'three/webgpu';

/** The rod before your eyes: where you hold it, and where its tip is (m, right, up, back). */
const GRIP = new Vector3(...ROD.at), TIP = new Vector3(0.02, 0.55, -2.03), UP = new Vector3(0, 1, 0), BITS = 8, /** Which end of the model along z its head is. */ HEAD = -1, /** Where it swings in to: near your left hand. */ CLOSE = new Vector3(-0.1, -0.08, -0.85);
/** How long you look at what you caught (s). */
const SHOWN = 2.6;
/** `fish`: the model, any size, as long as it lies along z. */
export function createFishing(fish: Object3D) {
  const object = new Group(), paint = (color: string, roughness = 0.7) => new MeshStandardNodeMaterial({ color, roughness });
  const cane = paint('#7a5a36'), cork = paint('#3a2a1e'), string = paint('#d8d4c6'), red = paint('#b5301f', 0.4), white = paint('#e6e1d4', 0.5);
  const joint = new CylinderGeometry(1, 1, 1, 8), rod = Array.from({ length: BITS }, () => new Mesh(joint, cane)), butt = new Mesh(joint, cork), line = Array.from({ length: BITS }, () => new Mesh(new CylinderGeometry(0.0022, 0.0022, 1, 4), string));
  const float = new Group(), top = new Mesh(new SphereGeometry(0.055, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), red), low = new Mesh(new SphereGeometry(0.055, 14, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), white), peg = new Mesh(new CylinderGeometry(0.008, 0.008, 0.1, 6), red); peg.position.y = 0.09; float.add(top, low, peg);
  object.add(...rod, butt, ...line, float); // it hangs from the line by its mouth
  const hung = new Group(), turned = new Group(), size = new Box3().setFromObject(fish), long = size.max.z - size.min.z; fish.position.set(0, -(size.max.y + size.min.y) / 2, HEAD * size.max.z); fish.scale.multiplyScalar(1); turned.add(fish); turned.rotation.x = HEAD * Math.PI / 2; turned.scale.setScalar(0.35 / long); hung.add(turned); hung.visible = false; object.add(hung);
  object.visible = false; object.name = 'fishing'; object.traverse((o) => { o.frustumCulled = false; });
  const a = new Vector3(), b = new Vector3(), d = new Vector3(), q = new Quaternion(), tip = new Vector3(), end = new Vector3(); let t = 0, has = 0;
  const stretch = (m: Mesh, from: Vector3, to: Vector3, r: number) => { d.copy(to).sub(from); const L = d.length() || 1e-3; m.position.copy(from).addScaledVector(d, 0.5); m.quaternion.copy(q.setFromUnitVectors(UP, d.divideScalar(L))); m.scale.set(r, L, r); };
  /** `k` along the rod, bent down by `bend`. */
  const along = (k: number, bend: number, camera: PerspectiveCamera, out: Vector3) => out.copy(GRIP).lerp(TIP, k).add(d.set(0, -bend * k * k, 0)).applyQuaternion(camera.quaternion).add(camera.position);
  return {
    object, /** The rod is in your hands still: with nothing else in them. */ get held() { return has > 0; },
    /** `cast`: 0 to 1 while the float flies out. `under`: something has it. */
    update(dt: number, camera: PerspectiveCamera, at: { x: number; y: number; z: number } | null, cast = 1, under = false) {
      t += dt; has = at ? 0 : Math.max(0, has - dt); object.visible = at !== null || has > 0; hung.visible = has > 0; float.visible = !hung.visible; if (hung.visible) return this.dangle(camera); if (!at) return;
      const bend = under ? 0.32 + 0.06 * Math.sin(t * 21) : 0.05 + 0.25 * (1 - cast); along(1, bend, camera, tip);
      for (let i = 0; i < BITS; i++) stretch(rod[i], along(i / BITS, bend, camera, a), along((i + 1) / BITS, bend, camera, b), 0.011 - 0.0085 * ((i + 0.5) / BITS));
      stretch(butt, along(-0.12, 0, camera, a), along(0.09, bend, camera, b), 0.016);
      const bob = under ? -0.1 + 0.05 * Math.sin(t * 17) : 0.012 * Math.sin(t * 2.1); float.position.set(at.x, at.y + bob, at.z).lerp(tip, 1 - cast); float.position.y += Math.sin(cast * Math.PI) * 1.4; float.rotation.set(0.22 * Math.sin(t * 1.3), 0, 0.18 * Math.sin(t * 1.7) + (under ? 0.7 : 0));
      end.copy(float.position); end.y += 0.1; const slack = under ? 0.02 : 0.35;
      for (let i = 0; i < BITS; i++) { const p = (k: number, o: Vector3) => { o.copy(tip).lerp(end, k); o.y -= slack * Math.sin(k * Math.PI); return o; }; stretch(line[i], p(i / BITS, a), p((i + 1) / BITS, b), 1); }
    },
    /** One is on the line: it comes up out of the water, and you have a look at it. */
    caught() { has = SHOWN; }, away() { has = 0; },
    dangle(camera: PerspectiveCamera) {
      const up = Math.min(1, (SHOWN - has) / 0.5), bend = 0.3 + 0.03 * Math.sin(t * 19) * (has / SHOWN); for (let i = 0; i < BITS; i++) stretch(rod[i], along(i / BITS, bend, camera, a), along((i + 1) / BITS, bend, camera, b), 0.011 - 0.0085 * ((i + 0.5) / BITS));
      stretch(butt, along(-0.12, 0, camera, a), along(0.09, bend, camera, b), 0.016); along(1, bend, camera, tip); hung.position.copy(CLOSE).applyQuaternion(camera.quaternion).add(camera.position).lerp(end.copy(tip).add(d.set(0, -0.8, 0)), 1 - up * up * (3 - 2 * up)); hung.rotation.set(0.12 * Math.sin(t * 7), camera.rotation.y + 1.35 + 0.5 * Math.sin(t * 2.2), 0.22 * Math.sin(t * 23) * (has / SHOWN) ** 2);
      for (let i = 0; i < BITS; i++) stretch(line[i], a.copy(tip).lerp(hung.position, i / BITS), b.copy(tip).lerp(hung.position, (i + 1) / BITS), 1);
    },
    warm(camera: PerspectiveCamera | null) { if (!camera) { object.visible = hung.visible = false; return; } d.set(0, -0.3, -4).applyQuaternion(camera.quaternion).add(camera.position); const p = d.clone(); this.update(0, camera, p); hung.visible = true; hung.position.copy(p); },
  };
}
