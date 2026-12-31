/** Draws the bags you dropped: a full canvas backpack, lying on its back where you fell. Built here. And whatever lies there by itself, as the thing it is. */
import { BoxGeometry, CapsuleGeometry, Color, Group, Mesh, MeshStandardNodeMaterial, TorusGeometry, Vector3, type BufferGeometry, type Object3D } from 'three/webgpu';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { Bag } from '../life/level';
import { loose } from '../loot/drop';
import { item, type ItemId, type Stack } from '../loot/loot';
import { longOf } from '../world/chest';
import { lying } from '../world/campsite';

/** How long these really are on the ground (m). In a chest they are drawn shorter, so they fit. */
const LONG: Partial<Record<ItemId, number>> = { plank: 1.25, log: 0.75, branch: 0.95, scrap: 0.32, stones: 0.17, cloth: 0.3, fiber: 0.34, rod: 1.45, pump: 1, rifle: 1.08, shotgun: 0.6, bat: 0.84, fireaxe: 0.88, crowbar: 0.62, hatchet: 0.42, bedroll: 0.55, hare: 0.42, bullbar: 1.4, rambar: 1.6, hoodrack: 1.1, roofrack: 1.3, propaneTank: 0.46, jacket: 0.42, shirt: 0.36, jeans: 0.38 };
export const groundLong = (id: ItemId): number => LONG[id] ?? longOf(id);
/** How many of them you see lie there: a small pile, never all sixty nails. */
const PILES: readonly ItemId[] = ['plank', 'branch', 'log', 'stones', 'scrap', 'can', 'bottle', 'river'];
export const seen = ({ id, n }: Stack): number => (PILES.includes(id) ? Math.min(6, n) : ['food', 'water', 'medic', 'crop', 'meat'].includes(item(id).kind) ? Math.min(4, n) : 1);
/** Where the `i`th of `n` lies in that pile. What is long lies side by side, three to a layer, the rest in a loose ring round the first one. */
export function heaped(i: number, n: number, size: { x: number; y: number; z: number }): { x: number; y: number; z: number; yaw: number } {
  const crook = Math.sin(i * 5.3 + n) * 0.09;
  if (size.x > 0.6) { const layer = Math.floor(i / 3), in_ = Math.min(3, n - layer * 3); return { x: Math.sin(i * 3.1) * 0.06, y: layer * size.y, z: ((i % 3) - (in_ - 1) / 2) * size.z * 1.12, yaw: crook }; }
  const r = Math.max(size.x, size.z) * 1.02 * Math.sqrt(i), a = i * 2.4; return { x: Math.cos(a) * r, y: 0, z: Math.sin(a) * r, yaw: i * 1.9 + crook };
}
/** Small things are not drawn from further off than this, and big ones (m). */
const NEAR = 28, FAR = 70;

/** `model`: the thing itself. `floor`: how high the ground is there, for whoever stands at that height. */
export function createBags(model: (id: ItemId) => Object3D | undefined = () => undefined, floor?: (x: number, z: number, feet: number) => number) {
  type One = { g: Group; key: string; far: number };
  const object = new Group(), drawn = new Map<Bag, One>(); object.name = 'bags';
  const cloth = (c: string, rough = 0.95) => new MeshStandardNodeMaterial({ color: new Color(c), roughness: rough }), canvas = cloth('#5d5a3c'), dark = cloth('#3b3a29'), leather = cloth('#5a3a22', 0.7), wool = cloth('#7a2f26'), brass = new MeshStandardNodeMaterial({ color: '#8f7a45', roughness: 0.45, metalness: 0.5 });
  const make = () => {
    const g = new Group(), put = (geo: BufferGeometry, m: MeshStandardNodeMaterial, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) => { const k = new Mesh(geo, m); k.position.set(x, y, z); k.rotation.set(rx, ry, rz); k.castShadow = k.receiveShadow = true; g.add(k); };
    put(new RoundedBoxGeometry(0.36, 0.24, 0.5, 4, 0.1), canvas, 0, 0.12, 0); put(new RoundedBoxGeometry(0.38, 0.12, 0.24, 4, 0.055), dark, 0, 0.2, -0.17, 0.12);
    put(new RoundedBoxGeometry(0.24, 0.09, 0.2, 3, 0.04), canvas, 0, 0.245, 0.09); put(new RoundedBoxGeometry(0.25, 0.03, 0.1, 2, 0.014), dark, 0, 0.285, 0.03);
    for (const s of [-1, 1]) { put(new RoundedBoxGeometry(0.09, 0.14, 0.22, 3, 0.04), dark, s * 0.2, 0.1, 0.08); put(new BoxGeometry(0.03, 0.008, 0.26), leather, s * 0.09, 0.262, -0.06, 0.1); put(new BoxGeometry(0.036, 0.012, 0.03), brass, s * 0.09, 0.278, 0.0); put(new TorusGeometry(0.17, 0.014, 6, 18, Math.PI * 1.1), leather, s * 0.2, 0.04, 0.02, Math.PI / 2 - 0.2, 0, s * 1.5); }
    put(new CapsuleGeometry(0.065, 0.3, 6, 14), wool, 0, 0.16, -0.31, 0, 0, Math.PI / 2); for (const s of [-1, 1]) put(new TorusGeometry(0.067, 0.008, 6, 16), leather, s * 0.1, 0.16, -0.31, 0, Math.PI / 2);
    return g;
  };
  /** What is long lies along the ground, not through it. */
  const level = (g: Group, b: Bag, long: number) => {
    const yaw = b.x * 3.7 + b.z; g.rotation.set(0, yaw, 0); if (!floor || long < 0.4 || Math.abs(floor(b.x, b.z, b.y + 0.5) - b.y) > 0.06) return; // on a table it lies flat
    const h = long / 2, at = (x: number, z: number) => floor(b.x + x, b.z + z, b.y + 0.5) - b.y, c = Math.cos(yaw), s = Math.sin(yaw), rise = (at(c * h, -s * h) - at(-c * h, s * h)) / long, lean = (at(s * 0.2, c * 0.2) - at(-s * 0.2, -c * 0.2)) / 0.4;
    if (Math.abs(rise) < 0.7 && Math.abs(lean) < 0.7) g.rotation.set(-Math.atan(lean), yaw, Math.atan(rise), 'YXZ'); g.position.y = Math.max(b.y, b.y + (at(c * h, -s * h) + at(-c * h, s * h)) / 2);
  };
  /** The thing itself, as it lies there. Null: there is no model of it, so it lies there in a bag. */
  const thing = (b: Bag): One | null => {
    const s = b.stacks[0], m = model(s.id); if (!m) return null; const g = new Group(), n = seen(s), { object: one, size } = lying(m, s.id, groundLong(s.id)), small = Math.max(size.x, size.y, size.z) < 0.25;
    for (let i = 0; i < n; i++) { const o = i ? one.clone() : one, at = heaped(i, n, size); o.position.set(at.x, at.y, at.z); o.rotation.y = at.yaw; o.traverse((k) => { if (k instanceof Mesh) { k.receiveShadow = true; k.castShadow = !small; } }); g.add(o); }
    g.position.set(b.x, b.y, b.z); level(g, b, size.x); return { g, key: '', far: size.x > 0.6 ? FAR : NEAR };
  };
  const keyOf = (b: Bag) => (loose(b) ? `${b.stacks[0].id} ${seen(b.stacks[0])}` : 'bag'), eye = new Vector3();
  return {
    object,
    /** Draws these, and takes away the rest. */
    show(bags: Bag[]) {
      for (const [b, one] of drawn) if (!bags.includes(b) || one.key !== keyOf(b)) { object.remove(one.g); drawn.delete(b); }
      for (const b of bags) if (!drawn.has(b)) { let one = loose(b) ? thing(b) : null; if (!one) { const g = make(); g.position.set(b.x, b.y, b.z); g.rotation.y = b.x * 3.7 + b.z; one = { g, key: '', far: Infinity }; } one.key = keyOf(b); one.g.visible = Math.hypot(b.x - eye.x, b.z - eye.z) < one.far; object.add(one.g); drawn.set(b, one); }
    },
    /** What is too far off to see is not drawn. */
    near(p: { x: number; z: number }) { eye.set(p.x, 0, p.z); for (const [b, { g, far }] of drawn) g.visible = Math.hypot(b.x - p.x, b.z - p.z) < far; },
    /** One in view while the shaders are made. */
    warm: (() => { let one: Group | null = null; return (at: { x: number; y: number; z: number } | null) => { if (one) object.remove(one); one = null; if (at) { one = make(); one.position.set(at.x, at.y, at.z); object.add(one); } }; })(),
  };
}
