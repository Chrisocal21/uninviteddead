/** Draws the rain barrels with the water in them: you see how full one is from above. */
import { CircleGeometry, Color, Group, Mesh, MeshStandardNodeMaterial, type Object3D } from 'three/webgpu';
import type { Placed } from '../build/furnish';
import { RAIN } from './numbers';

/** From how far you see one, and its inside: how wide, and where the water is when it is empty and when it is full (m). */
const FAR = 120, WIDE = 0.262, LOW = 0.072, HIGH = 0.81;
export function createRainBarrels(copy: () => Object3D) {
  const object = new Group(), drawn = new Map<Placed, { g: Group; water: Mesh }>(), face = new CircleGeometry(WIDE, 24).rotateX(-Math.PI / 2), look = new MeshStandardNodeMaterial({ color: new Color(0.025, 0.04, 0.04), roughness: 0.06, metalness: 0 }); object.name = 'rain barrels'; let warm_: Group | null = null;
  const make = () => { const g = new Group(), water = new Mesh(face, look); water.receiveShadow = true; g.add(copy(), water); return { g, water }; };
  const level = (w: Mesh, n: number) => { w.visible = n > 0.05; w.position.y = LOW + (HIGH - LOW) * Math.min(1, n / RAIN.holds); };
  return {
    object,
    show(things: readonly Placed[]) {
      for (const [t, d] of drawn) if (!things.includes(t)) { object.remove(d.g); drawn.delete(t); }
      for (const t of things) if (t.id === 'rain_barrel') { let d = drawn.get(t); if (!d) { d = make(); drawn.set(t, d); object.add(d.g); } d.g.position.set(t.x, t.y, t.z); d.g.rotation.y = t.yaw; level(d.water, t.rain ?? 0); }
    },
    update(eye: { x: number; z: number }) { for (const [t, d] of drawn) { d.g.visible = Math.hypot(t.x - eye.x, t.z - eye.z) < FAR; level(d.water, t.rain ?? 0); } },
    warm(at: { x: number; y: number; z: number } | null) { if (warm_) object.remove(warm_); warm_ = null; if (at) { const d = make(); level(d.water, 9); warm_ = d.g; warm_.position.set(at.x, at.y, at.z); object.add(warm_); } },
  };
}
