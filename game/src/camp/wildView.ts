/** Draws the wild food near you, the bait you laid out, and the recipe books on the counters. One draw for each kind. */
import { BoxGeometry, BufferAttribute, BufferGeometry, CapsuleGeometry, Color, CylinderGeometry, Group, InstancedMesh, Matrix4, Mesh, MeshStandardNodeMaterial, Quaternion, SphereGeometry, Vector3, type Object3D } from 'three/webgpu';
import { mulberry32 } from '../land/util/rng';
import { WILD_IDS, type Growing, type Wild } from './wild';

/** What looks like its cousin in the garden, with its colors in it: an onion's leaves and a strawberry plant in fruit (`farm/gardenView.ts`). */
export type Cousins = { onion: BufferGeometry; strawberry: BufferGeometry };

/** Drawn this near (m), and looked over again after you have gone this far. */
export const SEEN = 34; const STEP = 3, MANY = 60, PI = Math.PI;
export type Bit = [BufferGeometry, /** Without one it has its own colors. */ string | null];
/** All of it in one, with its colors in the corners. */
export function whole(bits: Bit[]): BufferGeometry {
  const pos: number[] = [], nor: number[] = [], col: number[] = [], c = new Color();
  for (const [g, color] of bits) { const f = g.index ? g.toNonIndexed() : g, p = f.getAttribute('position'), n = f.getAttribute('normal'), own = color === null ? f.getAttribute('color') : null; if (color !== null) c.set(color); for (let i = 0; i < p.count; i++) { pos.push(p.getX(i), p.getY(i), p.getZ(i)); nor.push(n.getX(i), n.getY(i), n.getZ(i)); if (own) c.setRGB(own.getX(i), own.getY(i), own.getZ(i)); col.push(c.r, c.g, c.b); } }
  const out = new BufferGeometry(); for (const [name, all] of [['position', pos], ['normal', nor], ['color', col]] as const) out.setAttribute(name, new BufferAttribute(new Float32Array(all), 3)); return out;
}
/** A stalk from here to there, thin. */
const stalk = (a: Vector3, b: Vector3, r: number, thin = r * 0.6) => { const d = b.clone().sub(a), g = new CylinderGeometry(thin, r, d.length(), 5, 1, true).translate(0, d.length() / 2, 0); return g.applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), d.normalize())).translate(a.x, a.y, a.z); };
/** A leaf: `long`, `wide`, pointing out along `yaw`, up by `tilt`. */
const leaf = (at: Vector3, long: number, wide: number, yaw: number, tilt: number) => new SphereGeometry(0.5, 6, 4).scale(wide, 0.012, long).translate(0, 0, long / 2).rotateX(-tilt).rotateY(yaw).translate(at.x, at.y, at.z);
const V = (x: number, y: number, z: number) => new Vector3(x, y, z);
/** Opposite leaves with teeth, in a stand. */
const nettles = (): Bit[] => { const rnd = mulberry32(41), out: Bit[] = [];
    for (let i = 0; i < 11; i++) { const a = i * 2.4, r = 0.08 + 0.3 * Math.sqrt(rnd()), foot = V(Math.cos(a) * r, 0, Math.sin(a) * r), high = 0.55 + 0.4 * rnd(), top = foot.clone().add(V((rnd() - 0.5) * 0.14, high, (rnd() - 0.5) * 0.14)); out.push([stalk(foot, top, 0.007), '#5f7440']);
      for (let j = 0; j < 7; j++) { const k = 0.22 + j * 0.125, at = foot.clone().lerp(top, Math.min(1, k)), b = (j % 2) * (PI / 2) + i, long = 0.13 * (1.15 - k * 0.6); for (const s of [0, PI]) out.push([leaf(at, long, long * 0.5, b + s, -0.15), j > 5 ? '#7da355' : j % 2 ? '#3c6631' : '#466f37']); } } return out; };
/** Feathery leaves at the foot, and flat white heads on thin stalks once it is in flower. */
const yarrow = (heads: boolean): Bit[] => {
  const rnd = mulberry32(61), out: Bit[] = []; for (let i = 0; i < 16; i++) { const a = i * 2.4; out.push([leaf(V(0.03 * Math.cos(a), 0.02, 0.03 * Math.sin(a)), 0.13 + 0.07 * rnd(), 0.03, a, 0.25 + 0.6 * rnd()), i % 2 ? '#6b8450' : '#7c935c']); }
  for (let i = 0; i < 8; i++) { const a = i * 2.4, r = 0.05 + 0.15 * Math.sqrt(rnd()), foot = V(Math.cos(a) * r * 0.5, 0, Math.sin(a) * r * 0.5), top = V(Math.cos(a) * r * 1.5, 0.38 + 0.26 * rnd(), Math.sin(a) * r * 1.5); out.push([stalk(foot, top, 0.005, 0.004), '#7d8b60']);
    for (let j = 1; j < 5; j++) out.push([leaf(foot.clone().lerp(top, j * 0.19), 0.085 - j * 0.01, 0.02, j * 2.4 + i, 0.5), '#728a55']); if (!heads) continue;
    out.push([new CylinderGeometry(0.042, 0.004, 0.035, 7, 1, true).translate(top.x, top.y + 0.01, top.z), '#8b9a6c']); for (let j = 0; j < 9; j++) { const b = j * 2.4, s = 0.015 * Math.sqrt(j); out.push([new SphereGeometry(0.0135, 5, 3).scale(1, 0.5, 1).translate(top.x + s * Math.cos(b), top.y + 0.03, top.z + s * Math.sin(b)), j % 4 ? '#f0ecdd' : '#e3dbc2']); } }
  return out;
};
/** Metres, standing at 0. */
const SHAPES: Record<Wild, (own: Cousins) => Bit[]> = {
  huckle: () => { const rnd = mulberry32(11), out: Bit[] = []; // thin green twigs, small round leaves, red berries hanging one by one
    for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 0.14 + 0.2 * rnd(), top = V(Math.cos(a) * r, 0.42 + 0.3 * rnd(), Math.sin(a) * r); out.push([stalk(V(0, -0.05, 0), top, 0.009), '#5d7a3c']);
      for (let j = 0; j < 7; j++) { const k = 0.35 + 0.65 * rnd(), at = top.clone().multiplyScalar(k), b = rnd() * 6.28; out.push([leaf(at, 0.075, 0.05, b, 0.2 + 0.5 * rnd()), j % 2 ? '#7fa04f' : '#6a8c42']); if (j < 4) out.push([new SphereGeometry(0.015, 7, 5).translate(at.x + 0.045 * Math.cos(b), at.y - 0.035, at.z + 0.045 * Math.sin(b)), '#d23a22']); } } return out; },
  baneberry: () => { const rnd = mulberry32(23), out: Bit[] = []; // big leaves with teeth, and one tight upright spike of shiny berries
    for (let i = 0; i < 3; i++) { const a = i * 2.1 + 0.4, top = V(Math.cos(a) * 0.2, 0.5 + 0.1 * rnd(), Math.sin(a) * 0.2); out.push([stalk(V(0, 0, 0), top, 0.009), '#64803f']); for (let j = 0; j < 7; j++) { const b = a + (j - 3) * 0.62; out.push([leaf(top, 0.2 - 0.02 * Math.abs(j - 3), 0.085, PI / 2 - b, 0.12), j % 2 ? '#3f6233' : '#4a6f3a']); } }
    const top = V(0.02, 0.74, 0.02); out.push([stalk(V(0, 0, 0), top, 0.01), '#8a5a3c']); for (let i = 0; i < 20; i++) { const a = i * 2.4, y = 0.58 + i * 0.0088, r = 0.042 - i * 0.0008; out.push([new SphereGeometry(0.0155, 7, 5).translate(r * Math.cos(a), y, r * Math.sin(a)), '#cf1c18']); } return out; },
  oyster: () => { const rnd = mulberry32(31), out: Bit[] = []; // shelves, one over the other, out of the bark towards +z
    for (let i = 0; i < 8; i++) { const r = 0.07 + 0.06 * rnd(), x = (rnd() - 0.5) * 0.26, y = (i - 4) * 0.062, z = 0.02; out.push([new SphereGeometry(r, 12, 6, 0, PI * 2, 0, PI / 2).scale(1.15, 0.34, 1).rotateX(0.22).translate(x, y, z + r * 0.62), i % 3 ? '#8f8069' : '#7c6d57'], [new CylinderGeometry(r * 0.97, r * 0.35, r * 0.34, 12).scale(1.15, 1, 1).rotateX(0.22).translate(x, y - r * 0.17, z + r * 0.6), '#c9bda3']); } return out; },
  nettle: () => nettles(),
  yarrow: () => yarrow(true),
  miner: () => { const rnd = mulberry32(71), out: Bit[] = []; // low and bright green: round leaves with the stalk right through them, and a few tiny flowers on top
    for (let i = 0; i < 20; i++) { const a = i * 2.4, r = 0.04 + 0.17 * Math.sqrt(rnd()), high = 0.07 + 0.1 * rnd(), top = V(Math.cos(a) * r, high, Math.sin(a) * r), wide = 0.026 + 0.017 * rnd(); out.push([stalk(V(Math.cos(a) * r * 0.3, 0, Math.sin(a) * r * 0.3), top, 0.0035), '#a9b573'], [new CylinderGeometry(wide, wide * 0.25, 0.01, 10).rotateX(0.25 * Math.sin(a)).rotateZ(-0.25 * Math.cos(a)).translate(top.x, top.y, top.z), i % 3 ? '#7fae4c' : '#92bd5c']);
      if (i % 2) for (let j = 0; j < 3; j++) out.push([new SphereGeometry(0.0045, 5, 3).translate(top.x + 0.007 * Math.cos(j * 2.1), top.y + 0.012 + 0.005 * j, top.z + 0.007 * Math.sin(j * 2.1)), '#f3ecec']); } return out; },
  nodding: ({ onion }) => { const rnd = mulberry32(83), out: Bit[] = []; // grassy leaves, and pink bells that hang over at the top of each stalk
    for (let i = 0; i < 3; i++) out.push([onion.clone().scale(0.55, 0.55, 0.55).rotateY(i * 2.1).translate(Math.cos(i * 2.1) * 0.05, -0.03, Math.sin(i * 2.1) * 0.05), null]);
    for (let i = 0; i < 4; i++) { const a = i * 1.7, up = V(Math.cos(a) * 0.08, 0.33 + 0.09 * rnd(), Math.sin(a) * 0.08), over = up.clone().add(V(Math.cos(a) * 0.035, 0.012, Math.sin(a) * 0.035)), end = over.clone().add(V(Math.cos(a) * 0.018, -0.03, Math.sin(a) * 0.018)); out.push([stalk(V(Math.cos(a) * 0.02, 0, Math.sin(a) * 0.02), up, 0.0045, 0.0035), '#7f9a5b'], [stalk(up, over, 0.0035), '#7f9a5b'], [stalk(over, end, 0.0035), '#8a7f74']);
      for (let j = 0; j < 11; j++) { const b = j * 2.4, s = 0.007 * Math.sqrt(j); out.push([new SphereGeometry(0.0085, 5, 4).scale(0.8, 1.25, 0.8).translate(end.x + s * Math.cos(b), end.y - 0.014 + 0.25 * s, end.z + s * Math.sin(b)), j % 3 ? '#cf86b4' : '#e0a6c9']); } } return out; },
  /** Smaller than the one in the garden. */ strawberry: ({ strawberry }) => [0, 1, 2].map((i): Bit => [strawberry.clone().scale(0.6, 0.55, 0.6).rotateY(i * 2.1).translate(Math.cos(i * 2.1) * 0.15, 0, Math.sin(i * 2.1) * 0.15), null]),
  cattail: () => { const rnd = mulberry32(53), out: Bit[] = [];
    for (let i = 0; i < 16; i++) { const a = i * 2.4, r = 0.05 + 0.32 * Math.sqrt(rnd()), foot = V(Math.cos(a) * r, -0.1, Math.sin(a) * r), high = 1.3 + 0.6 * rnd(), top = foot.clone().add(V((rnd() - 0.5) * 0.5, high, (rnd() - 0.5) * 0.5)); const b = stalk(foot, top, 0.012, 0.002); out.push([b, i % 3 ? '#66803f' : '#7d9450']); }
    for (let i = 0; i < 5; i++) { const a = i * 1.26, r = 0.12 + 0.1 * rnd(), foot = V(Math.cos(a) * r, -0.1, Math.sin(a) * r), top = foot.clone().add(V(0.05 * Math.cos(a), 1.65 + 0.3 * rnd(), 0.05 * Math.sin(a))); out.push([stalk(foot, top, 0.007, 0.005), '#8a9a58'], [new CapsuleGeometry(0.02, 0.15, 4, 8).translate(top.x, top.y - 0.16, top.z), '#5a3720']); } return out; },
};
/** The two of them that grow in a box as well, all in one. `heads`: yarrow in flower. */
export const boxed = (id: 'nettle' | 'yarrow', heads = true): BufferGeometry => whole(id === 'yarrow' ? yarrow(heads) : nettles());
export type Shown = { x: number; y: number; z: number };
export type Lying = Shown & { yaw: number; color: string };
export function createWild(near: (x: number, z: number) => Growing[], bare: (g: Growing) => boolean, own: Cousins) {
  const object = new Group(), look = new MeshStandardNodeMaterial({ vertexColors: true, roughness: 0.7 }), meshes = new Map<Wild, InstancedMesh>(), was = new Vector3(Infinity, 0, 0), m4 = new Matrix4(), q = new Quaternion(), UP = new Vector3(0, 1, 0), at = new Vector3(), size = new Vector3(); object.name = 'wild food'; look.side = 2;
  for (const id of WILD_IDS) { const m = new InstancedMesh(whole(SHAPES[id](own)), look, MANY); m.count = 0; m.visible = false; m.castShadow = false; m.receiveShadow = true; m.frustumCulled = false; meshes.set(id, m); object.add(m); }
  let all: Growing[] = [];
  const put = (these: Growing[]) => { all = these; for (const [id, m] of meshes) { const some = these.filter((g) => g.what === id).slice(0, MANY); some.forEach((g, i) => m.setMatrixAt(i, m4.compose(at.set(g.x, g.y, g.z), q.setFromAxisAngle(UP, g.yaw), size.setScalar(g.size)))); m.count = some.length; m.visible = some.length > 0; m.instanceMatrix.needsUpdate = true; } };
  const show = (eye: { x: number; z: number }) => { was.set(eye.x, 0, eye.z); put(near(eye.x, eye.z).filter((g) => !bare(g))); };
  return {
    object, show, /** What is drawn now, which is what you can pick. */ get all() { return all; },
    update(eye: { x: number; z: number }) { if (Math.hypot(eye.x - was.x, eye.z - was.z) > STEP) show(eye); },
    warm(p: Shown | null) { put(p ? WILD_IDS.map((what) => ({ what, ...p, yaw: 0, size: 0.5 })) : []); was.x = Infinity; },
  };
}
/** A few single things that lie about: a book on a counter, a lump of bait on the ground. */
export function createLying(make: (l: Lying) => Object3D) {
  const object = new Group(), drawn = new Map<Lying, Object3D>();
  return { object, show(all: readonly Lying[]) { for (const [l, o] of drawn) if (!all.includes(l)) { object.remove(o); drawn.delete(l); } for (const l of all) if (!drawn.has(l)) { const o = make(l); o.position.set(l.x, l.y, l.z); o.rotation.y = l.yaw; object.add(o); drawn.set(l, o); } } };
}
/** Spiral bound, a little open from use, with a paper label. 21 by 27 cm. */
export function book(color: string): Object3D {
  const cloth = (c: string, r = 0.75) => new MeshStandardNodeMaterial({ color: c, roughness: r }), g = new Group(), put = (geo: BufferGeometry, m: MeshStandardNodeMaterial, x: number, y: number, z: number) => { const o = new Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
  const cover = cloth(color, 0.6); put(new BoxGeometry(0.21, 0.004, 0.27), cover, 0, 0.002, 0); put(new BoxGeometry(0.2, 0.018, 0.262), cloth('#e6dcc2', 0.95), 0.003, 0.013, 0); put(new BoxGeometry(0.21, 0.004, 0.27), cover, 0, 0.026, 0).rotation.z = 0.03;
  put(new BoxGeometry(0.12, 0.001, 0.07), cloth('#efe6cf', 0.95), 0.01, 0.0295, -0.04).rotation.z = 0.03; const rings = whole(Array.from({ length: 13 }, (_, i) => [new CylinderGeometry(0.0165, 0.0165, 0.004, 10).rotateX(PI / 2).translate(-0.103, 0.014, -0.12 + i * 0.02), '#8d9092'])); put(rings, new MeshStandardNodeMaterial({ vertexColors: true, roughness: 0.4, metalness: 0.4 }), 0, 0, 0); return g;
}
