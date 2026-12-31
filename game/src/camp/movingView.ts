/** Draws what you are about to put down, where it would stand: as it is, with its outline on the floor, and red where it cannot. */
import { Box3, BufferGeometry, Float32BufferAttribute, Group, LineBasicNodeMaterial, LineSegments, Mesh, MeshBasicNodeMaterial, type Object3D } from 'three/webgpu';
import type { Spot } from '../build/furnish';
import type { Whole } from './whole';

/** `own`: what was made for this alone, so it goes when it is put down. */
export type Shown = { object: Object3D; own?: Mesh };
export function createMovingView(model: (id: Whole) => Shown) {
  const object = new Group(), bad = new MeshBasicNodeMaterial({ color: '#d8553f', transparent: true, opacity: 0.5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 }), ink = (color: string) => new LineBasicNodeMaterial({ color, transparent: true, opacity: 0.9, depthWrite: false }), fine = ink('#f3ead6'), wrong = ink('#d8553f');
  let now: { id: Whole; made: Shown; veil: Object3D; foot: LineSegments } | null = null; object.visible = false; object.name = 'moving';
  const drop = () => { if (!now) return; now.made.own?.geometry.dispose(); now.foot.geometry.dispose(); object.clear(); now = null; };
  const take = (id: Whole) => {
    drop(); const made = model(id), veil = made.object.clone(), { min: a, max: b } = new Box3().setFromObject(made.object), y = a.y + 0.012, round = [[a.x, a.z], [b.x, a.z], [b.x, b.z], [a.x, b.z]].map(([x, z]) => [x, y, z]);
    veil.traverse((m) => { if (m instanceof Mesh) { m.material = bad; m.castShadow = m.receiveShadow = false; m.renderOrder = 3; } }); const foot = new LineSegments(new BufferGeometry().setAttribute('position', new Float32BufferAttribute(round.flatMap((p, i) => [...p, ...round[(i + 1) % 4]]), 3)), fine); foot.renderOrder = 4;
    object.add(made.object, veil, foot); now = { id, made, veil, foot }; object.traverse((m) => { m.frustumCulled = false; }); return now;
  };
  return {
    object,
    /** It, there. Null: nothing in your hands. No spot: you look at nothing it could go on. */
    show(id: Whole | null, s: Spot | null) {
      if (!id) { object.visible = false; return drop(); } const d = now?.id === id ? now : take(id); object.visible = !!s; if (!s) return;
      object.position.set(s.x, s.y, s.z); object.rotation.y = s.yaw; d.veil.visible = !!s.no; d.foot.material = s.no ? wrong : fine;
    },
  };
}
