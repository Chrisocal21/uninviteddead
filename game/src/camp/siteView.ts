/** What is marked out and waits for its parts: the thing itself, see-through, with its outline on the ground. The more is in it, the more of it you see. */
import { Box3, BufferGeometry, Float32BufferAttribute, Group, LineBasicNodeMaterial, LineSegments, Mesh, MeshBasicNodeMaterial } from 'three/webgpu';
import type { Shown } from './movingView';
import { missing, needsOfSite, type Site } from './site';
import type { Whole } from './whole';

/** How far off it is still drawn (m). */
const FAR = 60;
const count = (n: object) => Object.values(n).reduce((a: number, b: number) => a + b, 0) as number;
export function createSites(model: (id: Whole) => Shown) {
  const object = new Group(), line = new LineBasicNodeMaterial({ color: '#f3ead6', transparent: true, opacity: 0.8, depthWrite: false }), all = new Map<Site, { group: Group; wash: MeshBasicNodeMaterial; own?: Mesh; foot: LineSegments }>(); object.name = 'sites';
  const add = (s: Site) => {
    const made = model(`whole_${s.id}`), wash = new MeshBasicNodeMaterial({ color: '#dfd2b2', transparent: true, opacity: 0.3, depthWrite: false }), group = new Group(), { min: a, max: b } = new Box3().setFromObject(made.object), y = a.y + 0.012, round = [[a.x, a.z], [b.x, a.z], [b.x, b.z], [a.x, b.z]].map(([x, z]) => [x, y, z]);
    made.object.traverse((m) => { if (m instanceof Mesh) { m.material = wash; m.castShadow = m.receiveShadow = false; m.renderOrder = 3; } });
    const foot = new LineSegments(new BufferGeometry().setAttribute('position', new Float32BufferAttribute(round.flatMap((p, i) => [...p, ...round[(i + 1) % 4]]), 3)), line); foot.renderOrder = 4;
    group.add(made.object, foot); group.position.set(s.x, s.y, s.z); group.rotation.y = s.yaw; object.add(group); const one = { group, wash, own: made.own, foot }; all.set(s, one); return one;
  };
  return {
    object,
    show(list: readonly Site[]) {
      for (const [s, d] of all) if (!list.includes(s)) { object.remove(d.group); d.own?.geometry.dispose(); d.foot.geometry.dispose(); d.wash.dispose(); all.delete(s); }
      for (const s of list) { const d = all.get(s) ?? add(s); d.wash.opacity = 0.26 + 0.4 * (1 - count(missing(s)) / count(needsOfSite(s.id))); }
    },
    update(at: { x: number; z: number }) { for (const [s, d] of all) d.group.visible = Math.hypot(s.x - at.x, s.z - at.z) < FAR; },
  };
}
export type SitesView = ReturnType<typeof createSites>;
