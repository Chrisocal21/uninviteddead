/** Draws your tents: the canvas on its poles, and the tarp that lies on the ground under it. The sleeping bags are drawn with the bedrolls. */
import { Group, Mesh, MeshStandardMaterial, type Material, type Object3D } from 'three/webgpu';
import type { Placed } from '../build/furnish';

const green = new Map<Material, MeshStandardMaterial>();
/** Your own sleeping bag: dark green, and not made of fiber like the bedrolls. */
export function ownBag(o: Object3D): Object3D {
  o.traverse((m) => { if (!(m instanceof Mesh) || !(m.material instanceof MeshStandardMaterial) || [...green.values()].includes(m.material)) return; const was = m.material; let now = green.get(was); if (!now) { now = was.clone(); now.color.setRGB(0.3, 0.42, 0.3); green.set(was, now); } m.material = now; }); return o;
}
/** From how far you see one (m), and how far its middle is from that of the model. */
const FAR = 140, OFF = -0.24;
/** One by itself, standing at the origin. */
export function tentModel(copy: (what: 'tent' | 'tarp') => Object3D): Group {
  const g = new Group(), canvas = copy('tent'), sheet = copy('tarp'); canvas.position.set(0, 0, OFF); sheet.position.set(0, 0.012, 0); sheet.scale.set(0.84, 0.5, 1); g.add(canvas, sheet); return g;
}
export function createTents(copy: (what: 'tent' | 'tarp') => Object3D) {
  const object = new Group(), drawn = new Map<Placed, Group>(); object.name = 'tents'; let warm_: Object3D | null = null;
  return {
    object,
    show(things: readonly Placed[]) {
      for (const [t, g] of drawn) if (!things.includes(t)) { object.remove(g); drawn.delete(t); }
      for (const t of things) if (t.id === 'tent') { let g = drawn.get(t); if (!g) { g = tentModel(copy); drawn.set(t, g); object.add(g); } g.position.set(t.x, t.y, t.z); g.rotation.y = t.yaw; }
    },
    update(eye: { x: number; z: number }) { for (const [t, g] of drawn) g.visible = Math.hypot(t.x - eye.x, t.z - eye.z) < FAR; },
    warm(at: { x: number; y: number; z: number } | null) { if (warm_) object.remove(warm_); warm_ = null; if (at) { warm_ = tentModel(copy); warm_.position.set(at.x, at.y, at.z); object.add(warm_); } },
  };
}
