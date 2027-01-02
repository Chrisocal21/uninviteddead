/** Draws the drying racks and what hangs on them. Meat turns dark while it dries, and wood pale. */
import { Color, Group, Mesh, MeshStandardMaterial, type Material, type Object3D } from 'three/webgpu';
import type { Placed } from '../build/furnish';
import type { ItemId } from '../loot/loot';
import { DRIES, type Dries, type Hung } from './dryRack';
import { DRYING } from './numbers';
import { longest } from './hanging';
import { isJoint } from './joints';
import { hung } from './jointsView';

const FAR = 90;
/** How long each is where it hangs (m), and what it looks like when it is dry. */
const LOOKS: Record<Dries, { long: number; dry: string }> = { raw: { long: 0.26, dry: '#7a4a38' }, cooked: { long: 0.24, dry: '#8a6a50' }, fish: { long: 0.36, dry: '#a08a68' }, hide: { long: 0.5, dry: '#e0c89c' }, nettle: { long: 0.3, dry: '#9a9660' }, yarrow: { long: 0.3, dry: '#b0a47a' }, wetRags: { long: 0.3, dry: '#ffffff' }, branch: { long: 0.46, dry: '#e2cfae' }, leg: { long: 0.75, dry: '#7a4a38' }, ribs: { long: 0.4, dry: '#7a4a38' }, rabbit: { long: 0.45, dry: '#7a4a38' }, pelt: { long: 0.4, dry: '#d8b98e' },
  carrot: { long: 0.2, dry: '#a87048' }, onion: { long: 0.1, dry: '#b09468' }, potato: { long: 0.1, dry: '#a89070' }, tomato: { long: 0.08, dry: '#8a4a3a' }, oyster: { long: 0.14, dry: '#a08a68' }, berries: { long: 0.09, dry: '#5a4a58' }, huckle: { long: 0.09, dry: '#7a3a30' }, strawberry: { long: 0.08, dry: '#7a3a34' }, corn: { long: 0.2, dry: '#b88a48' }, salted: { long: 0.2, dry: '#7a4a38' }, sausage: { long: 0.18, dry: '#8a5548' } };
/** Where each hook is along the beam, and how high (m). */
const HIGH = 1.04, at = (i: number) => (((i % 2 ? -1 : 1) * (Math.floor(i / 2) + 0.5)) / (DRYING.hooks / 2)) * 0.64;
export function createDryRacks(o: { rack: () => Object3D; things: ReadonlyMap<ItemId, Object3D> }) {
  const object = new Group(), drawn = new Map<Placed, { g: Group; on: Group; was: string }>(), made = new Map<string, Object3D>(); object.name = 'drying racks'; let warm_: Group | null = null;
  /** One kind at one of four steps of being dry, made once. */
  const look = (id: Dries, k: number): Object3D => {
    const key = `${id}${k}`; let m = made.get(key); if (m) return m; m = isJoint(id) ? hung(o.things.get(id)!) : longest(o.things.get(id)!, LOOKS[id].long); const to = new Color(LOOKS[id].dry), mine = new Map<Material, Material>();
    m.traverse((q) => { if (!(q instanceof Mesh) || !(q.material instanceof MeshStandardMaterial)) return; let is = mine.get(q.material); if (!is) { const c = q.material.clone(); c.color.lerp(to.clone().multiply(c.color), k / 3); mine.set(q.material, (is = c)); } q.material = is; q.castShadow = true; }); made.set(key, m); return m;
  };
  const fill = (on: Group, dry: readonly Hung[]) => { on.clear(); dry.forEach((h, i) => { const m = look(h.id, Math.round((3 * h.h) / DRIES[h.id].hours)).clone(); m.position.set(at(i), HIGH, 0); m.rotation.y = ((i * 2.4) % 1.2) - 0.6; on.add(m); }); };
  const make = () => { const g = new Group(), on = new Group(); g.add(o.rack(), on); return { g, on, was: '' }; };
  const same = (d: { on: Group; was: string }, dry: readonly Hung[]) => { const now = dry.map((h) => h.id + Math.round((3 * h.h) / DRIES[h.id].hours)).join(); if (now !== d.was) { d.was = now; fill(d.on, dry); } };
  return {
    object,
    show(things: readonly Placed[]) {
      for (const [t, d] of drawn) if (!things.includes(t)) { object.remove(d.g); drawn.delete(t); }
      for (const t of things) if (t.id === 'drying_rack') { let d = drawn.get(t); if (!d) { d = make(); drawn.set(t, d); object.add(d.g); } d.g.position.set(t.x, t.y, t.z); d.g.rotation.y = t.yaw; same(d, t.dry ?? []); }
    },
    update(eye: { x: number; z: number }) { for (const [t, d] of drawn) { d.g.visible = Math.hypot(t.x - eye.x, t.z - eye.z) < FAR; if (d.g.visible) same(d, t.dry ?? []); } },
    warm(p: { x: number; y: number; z: number } | null) { if (warm_) object.remove(warm_); warm_ = null; if (p) { const d = make(); fill(d.on, (Object.keys(DRIES) as Dries[]).map((id) => ({ id, h: 0 }))); warm_ = d.g; warm_.position.set(p.x, p.y, p.z); object.add(warm_); } },
  };
}
