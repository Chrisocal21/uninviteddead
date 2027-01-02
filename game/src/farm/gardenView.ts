/**
 * Draws the planter boxes and what grows in them. The box, corn, carrots and potatoes are Chris's models; the tomato, onion, lettuce and strawberry plants were grown with
 * WeedsJS (maxliebscher, MIT, `licenses/weedsjs-LICENSE.txt`). Where each plant and fruit sits is from Open Most Days. Each box is one mesh, made again when it has grown enough to see.
 */
import { BufferAttribute, BufferGeometry, Color, DoubleSide, Group, InstancedMesh, Matrix4, Mesh, MeshStandardMaterial, MeshStandardNodeMaterial, PlaneGeometry, Quaternion, SRGBColorSpace, TextureLoader, Vector3, type Node, type Object3D, type PerspectiveCamera } from 'three/webgpu';
import { attribute, clamp, positionLocal, positionWorld, sin, time, varying, vec3 } from 'three/tsl';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { boxed, type Cousins } from '../camp/wildView';
import { throughLeaf, type PlantLight } from '../land/plants/material';
import { BOX, RIM, type CropId, SOIL, footOf, inYard, ripeOf, sizeOf, type Soil, type Yard } from './garden';

const BASE = `${import.meta.env.BASE_URL}assets/`;
/** Yards further off than this are not drawn (m). */
const FAR = 90;
/** How strongly the sun shows through a leaf, from Open Most Days: more than this and a whole bed goes yellow. */
const SUN_THROUGH = 0.22;
/** One plant or fruit, as flat lists. Colours are kept as square roots in the files. */
type Shape = { p: Float32Array; n: Float32Array; c: Float32Array; /** 1 where it is a tomato's skin. */ skin: Float32Array; i: ArrayLike<number>; high: number };
type Tomato = { stages: { growth: number; top: number; spots: number[][]; shape: Shape }[]; fruit: Shape };
type Paint = (skin: number) => [number, number, number] | null;

function shapeOf(o: Object3D | undefined, name: string): Shape {
  if (!(o instanceof Mesh)) throw new Error(`The garden models have no ${name}`);
  const g = o.geometry as BufferGeometry, P = g.getAttribute('position'), N = g.getAttribute('normal'), C = g.getAttribute('color'), n = P.count, s: Shape = { p: new Float32Array(n * 3), n: new Float32Array(n * 3), c: new Float32Array(n * 3), skin: new Float32Array(n), i: g.index ? g.index.array : Array.from({ length: n }, (_, k) => k), high: 0 };
  for (let k = 0; k < n; k++) { s.p.set([P.getX(k), P.getY(k), P.getZ(k)], k * 3); s.n.set([N.getX(k), N.getY(k), N.getZ(k)], k * 3); s.c.set([C.getX(k) ** 2, C.getY(k) ** 2, C.getZ(k) ** 2], k * 3); s.high = Math.max(s.high, P.getY(k)); }
  return s;
}
async function loadTomato(): Promise<Tomato> {
  const r = await fetch(`${BASE}garden/tomato.bin`);
  if (!r.ok) throw new Error(`tomato.bin: ${r.status}`);
  type Raw = { verts: number; tris: number; pos: number; nor: number; col: number; index: number };
  const buf = await r.arrayBuffer(), size = new DataView(buf).getUint32(0, true), at = 4 + size, head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, size))) as { step: number; stages: { growth: number; variant: number; top: number; spots: number[][]; lods: Raw[] }[]; fruit: Raw[] };
  const read = (s: Raw): Shape => {
    const P = new Int16Array(buf, at + s.pos, s.verts * 4), N = new Int8Array(buf, at + s.nor, s.verts * 4), C = new Uint8Array(buf, at + s.col, s.verts * 4), out: Shape = { p: new Float32Array(s.verts * 3), n: new Float32Array(s.verts * 3), c: new Float32Array(s.verts * 3), skin: new Float32Array(s.verts), i: new Uint16Array(buf, at + s.index, s.tris * 3), high: 0 };
    for (let k = 0; k < s.verts; k++) { for (let d = 0; d < 3; d++) { out.p[k * 3 + d] = P[k * 4 + d] / head.step; out.n[k * 3 + d] = N[k * 4 + d] / 127; out.c[k * 3 + d] = (C[k * 4 + d] / 255) ** 2; } out.skin[k] = C[k * 4 + 3] > 127 ? 1 : 0; out.high = Math.max(out.high, out.p[k * 3 + 1]); }
    return out;
  };
  return { stages: head.stages.filter((s) => s.variant === 0).map((s) => ({ growth: s.growth, top: s.top, spots: s.spots, shape: read(s.lods[0]) })), fruit: read(head.fruit[1]) };
}

/** And out of one that is made in code. Its colors are right already. */
function madeShape(g: BufferGeometry): Shape { const [p, n, c] = ['position', 'normal', 'color'].map((k) => g.getAttribute(k).array as Float32Array), many = p.length / 3; let high = 0; for (let k = 1; k < p.length; k += 3) high = Math.max(high, p[k]); return { p, n, c, skin: new Float32Array(many), i: Array.from({ length: many }, (_, k) => k), high }; }

/** Plants put together into one shape. */
class Heap {
  private p: number[] = []; private n: number[] = []; private c: number[] = []; private i: number[] = [];
  /** `leaf`: lit from above on both sides, so the undersides do not go black. */
  add(s: Shape, x: number, y: number, z: number, turn: number, size: number, leaf: boolean, paint?: Paint) {
    const cos = Math.cos(turn), sn = Math.sin(turn), from = this.p.length / 3;
    for (let k = 0; k < s.p.length; k += 3) {
      const a = s.p[k] * size, b = s.p[k + 2] * size, nx = s.n[k], nz = s.n[k + 2], ny = leaf ? Math.abs(s.n[k + 1]) + 0.35 : s.n[k + 1], L = Math.hypot(nx, ny, nz) || 1, own = paint?.(s.skin[k / 3]), shade = leaf ? Math.min(1.2, s.p[k + 1] * 0.7 + 0.62) : 1;
      this.p.push(x + a * cos + b * sn, y + s.p[k + 1] * size, z - a * sn + b * cos);
      this.n.push((nx * cos + nz * sn) / L, ny / L, (nz * cos - nx * sn) / L);
      this.c.push(...(own ?? [s.c[k] * shade, s.c[k + 1] * shade, s.c[k + 2] * shade]));
    }
    for (let k = 0; k < s.i.length; k++) this.i.push(from + s.i[k]);
  }
  geometry(): BufferGeometry {
    const g = new BufferGeometry();
    for (const [name, list] of [['position', this.p], ['normal', this.n], ['color', this.c]] as const) g.setAttribute(name, new BufferAttribute(new Float32Array(list), 3));
    g.setIndex(this.i); g.computeBoundingSphere();
    return g;
  }
}
const mix = (a: number[], b: number[], k: number) => a.map((v, i) => v + (b[i] - v) * Math.min(1, Math.max(0, k))) as [number, number, number];
/** Green, then orange, then red. */
const blush = (ripe: number) => mix(mix([0.17, 0.27, 0.05], [0.62, 0.24, 0.03], (ripe - 0.45) / 0.35), [0.62, 0.03, 0.012], (ripe - 0.8) / 0.2);

/** A box of your own, as it stands there. */
export type Own = { x: number; y: number; z: number; yaw: number; soil?: Soil };
export type GardenView = { object: Group; /** The boxes you built, out of all that stands about. */ own(all: readonly Own[]): void; /** One with nothing in it. */ empty(): Group; /** For what grows wild and looks like one of these. */ cousins: Cousins; /** What was picked, heaped on the floor of a box this big (half its width and half its length, m). */ pile(goods: { id: CropId; n: number }[], half: number, long: number): Group; warm(at: { x: number; y: number; z: number } | null): void; update(camera: PerspectiveCamera): void };
export async function createGarden(yards: Yard[], groundAt: (x: number, z: number) => number, light: PlantLight): Promise<GardenView> {
  const load = (f: string) => new GLTFLoader().loadAsync(`${BASE}garden/${f}.glb`);
  const [corn, roots, greens, box, can, tomato, mud] = await Promise.all([load('corn'), load('roots'), load('greens'), load('planter'), load('watering-can'), loadTomato(), new TextureLoader().loadAsync(`${BASE}textures/ground/mud_diff_1k.jpg`)]);
  mud.colorSpace = SRGBColorSpace;
  const kept = new Map<string, Shape>(), part = (from: { scene: Group }, name: string) => { let s = kept.get(name); if (!s) kept.set(name, (s = shapeOf(from.scene.getObjectByName(name), name))); return s; }, berries = greens.scene.userData.spots as number[][];
  const leaves = new MeshStandardNodeMaterial({ vertexColors: true, roughness: 0.86, metalness: 0, side: DoubleSide });
  { const up = positionLocal.y.max(0); leaves.positionNode = positionLocal.add(vec3(sin(time.mul(1.6).add(positionWorld.x.mul(1.3))).mul(0.018).mul(up), 0, sin(time.mul(1.25).add(positionWorld.z.mul(1.7))).mul(0.014).mul(up)));
    // worked out at the corners, so it costs next to nothing
    leaves.emissiveNode = varying((attribute('color', 'vec3') as Node<'vec3'>).mul(clamp(up.mul(0.7).add(0.12), 0, 0.7)).mul(light.key).mul(throughLeaf(light, positionWorld).mul(SUN_THROUGH))); }

  const wilds = new Map<string, Shape>(), wildling = (id: 'nettle' | 'yarrow', heads = true) => { const k = `${id} ${heads}`; let s = wilds.get(k); if (!s) wilds.set(k, (s = madeShape(boxed(id, heads)))); return s; };
  /** What stands in a box, its soil at height 0. */
  const grow = (b: Soil, seed: number): BufferGeometry => {
    const h = new Heap(), size = 0.12 + 0.88 * sizeOf(b), ripe = ripeOf(b), rnd = (i: number) => Math.abs(Math.sin(seed * 12.9898 + i * 37.719) * 43758.5453) % 1;
    const rows = (across: number, n: number, wide: number, deep: number, go: (x: number, z: number, big: number, turn: number, i: number) => void) => { for (let i = 0; i < n; i++) go(((i % across) - (across - 1) / 2) * wide + (rnd(i * 9 + 3) - 0.5) * 0.05, (Math.floor(i / across) - (n / across - 1) / 2) * deep + (rnd(i * 9 + 4) - 0.5) * 0.05, 0.9 + 0.2 * rnd(i * 9 + 1), rnd(i * 9 + 2) * 6.283, i); };
    if (b.crop === 'carrot') rows(3, 6, 0.26, 0.38, (x, z, big, turn) => { const y = 0.05 * ripe; h.add(part(roots, 'carrotFar'), x, y, z, turn, 0.78 * big * size, true); if (ripe > 0) h.add(part(roots, 'carrotRoot'), x, y, z, turn, 0.8 + 0.6 * ripe, false); });
    if (b.crop === 'potato') rows(2, 2, 0.42, 0, (x, z, big, turn, i) => {
      h.add(part(roots, 'potato'), x, 0, z, turn, 1.05 * big * size * (1 - 0.3 * ripe), true); // it dies back a little as they ripen
      if (ripe > 0) for (let j = 0; j < 5; j++) { const a = (j / 5) * 6.283 + i * 0.7; h.add(part(roots, 'tuber'), x + Math.cos(a) * 0.15, 0.03 * ripe - 0.015, z + Math.sin(a) * 0.25, a * 3, 0.35 + 0.75 * ripe, false); }
    });
    if (b.crop === 'onion') rows(3, 6, 0.26, 0.38, (x, z, big, turn) => { const w = big * size * 0.92, up = -w * (0.066 - 0.056 * ripe); h.add(part(greens, 'onion'), x, up, z, turn, w, true); if (ripe > 0) h.add(part(greens, 'bulb'), x, up + w * 0.07 * (0.5 - 0.6 * ripe), z, turn, w * (0.5 + 0.6 * ripe), false); });
    if (b.crop === 'lettuce') rows(2, 4, 0.4, 0.4, (x, z, big, turn) => h.add(part(greens, 'lettuce'), x, -0.01, z, turn, big * size * 0.9, true));
    if (b.crop === 'strawberry') rows(3, 3, 0.29, 0, (x, z, big, turn) => {
      const w = big * size * 1.05, c = Math.cos(turn), k = Math.sin(turn); h.add(part(greens, 'strawberry'), x, 0, z, turn, w, true);
      if (ripe > 0) for (let j = 0; j < 5; j++) { const [sx, sy, sz, wide] = berries[j]; h.add(part(greens, ripe > 0.75 ? 'berry' : 'berryGreen'), x + (sx * c + sz * k) * w, sy * w, z + (sz * c - sx * k) * w, turn + j * 1.3, wide * w * (0.3 + 0.7 * Math.min(1, ripe / 0.75)), false); }
    });
    if (b.crop === 'corn') rows(3, 3, 0.3, 0, (x, z, big, turn) => {
      const tall = 2.15 * big * (0.03 + 0.97 * sizeOf(b)), what = tall < 0.55 ? 'young' : tall < 1.45 ? 'half' : 'ripe', s = part(corn, what), w = tall / s.high; h.add(s, x, 0, z, turn, w, true);
      if (what === 'ripe' && ripe > 0) for (const e of ['ear0', 'ear1']) h.add(part(corn, e), x, 0, z, turn, w, true);
    });
    if (b.crop === 'nettle') h.add(wildling('nettle'), 0, 0, 0, rnd(2) * 6.283, size, true);
    if (b.crop === 'yarrow') rows(2, 4, 0.42, 0.42, (x, z, big, turn) => h.add(wildling('yarrow', ripe > 0.5), x, 0, z, turn, 0.9 * big * size, true));
    if (b.crop === 'tomato') {
      const all = tomato.stages, now = all.findLast((s) => s.growth <= size * 1.02) ?? all[0], next = all[all.indexOf(now) + 1], k = next ? (size - now.growth) / (next.growth - now.growth) : 0, w = Math.max(0.5, (now.top + ((next?.top ?? now.top) - now.top) * Math.max(0, k)) / now.top), turn = rnd(2) * 6.283, c = Math.cos(turn), n = Math.sin(turn);
      h.add(now.shape, 0, 0, 0, turn, w, true);
      if (ripe > 0) now.spots.forEach(([sx, sy, sz, r], j) => { const own = Math.min(1, ripe * (1.25 - 0.25 * rnd(j + 50))), g = r * w * (0.22 + 0.78 * Math.min(1, own / 0.62)), skin = blush(own); h.add(tomato.fruit, (sx * c + sz * n) * w, sy * w + (r * w - g) * 0.9, (sz * c - sx * n) * w, j * 1.7, g * 2, false, (s) => (s ? skin : null)); });
    }
    return h.geometry();
  };

  /** One of each as it lies loose, from Open Most Days, and how big it is across (m). */
  const one = (from: { scene: Group }, name: string) => from.scene.getObjectByName(name) as Mesh, fruit = () => { const h = new Heap(); h.add(tomato.fruit, 0, 0, 0, 0, 1, false, (skin) => (skin ? blush(1) : null)); return h.geometry(); };
  const still = new MeshStandardNodeMaterial({ vertexColors: true, roughness: 0.7, metalness: 0, side: DoubleSide }), own = (name: string) => () => { const h = new Heap(); h.add(part(greens, name), 0, 0, 0, 0, 1, false); return h.geometry(); };
  const LOOSE: Record<CropId, { wide: number; mesh?: Mesh; make?: () => BufferGeometry }> = { corn: { wide: 0.2, mesh: one(corn, 'cob') }, carrot: { wide: 0.17, mesh: one(roots, 'carrotLoose') }, potato: { wide: 0.095, mesh: one(roots, 'potatoLoose') }, onion: { wide: 0.088, make: own('onionLoose') }, tomato: { wide: 0.08, make: fruit }, lettuce: { wide: 0.22, make: own('lettuceLoose') }, strawberry: { wide: 0.045, make: own('berryLoose') }, nettle: { wide: 0.3, make: () => boxed('nettle') }, yarrow: { wide: 0.2, make: () => boxed('yarrow') } };
  const pile: GardenView['pile'] = (goods, half, long) => {
    const g = new Group(), at = new Matrix4(), turn = new Quaternion(), up = new Vector3(0, 1, 0); let i = 0;
    for (const { id, n } of goods) {
      const it = LOOSE[id], { wide } = it, shape = (it.mesh ??= new Mesh(it.make!(), still)), box = (shape.geometry.boundingBox ?? (shape.geometry.computeBoundingBox(), shape.geometry.boundingBox!)), size = wide / Math.max(box.max.x - box.min.x, box.max.z - box.min.z), many = new InstancedMesh(shape.geometry, shape.material, n);
      for (let k = 0; k < n; k++, i++) { // spread evenly, however many there are
        const room = Math.max(0, half - wide * 0.45), deep = Math.max(0, long - wide * 0.45), flat = id === 'corn' || id === 'carrot';
        at.compose(new Vector3((((i * 0.7548777) % 1) * 2 - 1) * room, Math.floor(i / 8) * 0.06 - box.min.y * size, (((i * 0.5698403) % 1) * 2 - 1) * deep), turn.setFromAxisAngle(up, flat ? Math.PI / 2 + Math.sin(i * 5) * 0.35 : i * 2.1), new Vector3(size, size, size));
        many.setMatrixAt(k, at);
      }
      many.castShadow = many.receiveShadow = true; many.computeBoundingSphere(); g.add(many);
    }
    return g;
  };

  const object = new Group(), dry = new Color(1.5, 1.28, 1.08), damp = new Color(0.5, 0.42, 0.35), top = new PlaneGeometry(BOX * 0.9, BOX * 0.9).rotateX(-Math.PI / 2);
  box.scene.scale.y = RIM / 0.252;
  for (const s of [box.scene, can.scene]) s.traverse((o) => { if (o instanceof Mesh) { o.castShadow = o.receiveShadow = true; } });
  box.scene.traverse((o) => { if (o instanceof Mesh && o.material instanceof MeshStandardMaterial) { o.material.metalness = 0; o.material.roughness = 0.95; } });
  /** A box with what stands in it. */
  const framed = (b: Soil, seed: number) => {
    const one = new Group(), soil = new Mesh(top, new MeshStandardMaterial({ map: mud, roughness: 1, metalness: 0, color: dry })), green = new Mesh(new BufferGeometry(), leaves);
    soil.position.y = green.position.y = SOIL + 0.012; soil.receiveShadow = green.receiveShadow = green.castShadow = true; green.visible = false; one.add(box.scene.clone(), soil, green);
    return { b, seed, one, soil, green, seen: '', wet: -1 };
  };
  type Framed = ReturnType<typeof framed>;
  /** As damp and as grown as it is by now. */
  const fresh = (d: Framed) => {
    const { b } = d, key = b.crop ? `${b.crop} ${Math.round(sizeOf(b) * 14)} ${Math.round(ripeOf(b) * 8)}` : '';
    if (Math.abs(b.wet - d.wet) > 0.02 || (b.wet === 0 && d.wet !== 0)) { d.wet = b.wet; d.soil.material.color.lerpColors(dry, damp, Math.min(1, b.wet * 1.6)); }
    if (key === d.seen) return;
    d.seen = key; d.green.visible = key !== '';
    if (key) { d.green.geometry.dispose(); d.green.geometry = grow(b, d.seed); }
  };
  const mine = new Map<Soil, Framed>(), gone = (d: Framed) => { object.remove(d.one); d.soil.material.dispose(); d.green.geometry.dispose(); };
  const built: GardenView['own'] = (things) => {
    const left = new Set(mine.keys());
    for (const t of things) {
      const { soil } = t; if (!soil) continue; left.delete(soil); let d = mine.get(soil);
      // the same numbers on both computers, so the two of you see the same plants
      if (!d) { d = framed(soil, 1 + (Math.abs(Math.round(t.x * 10) * 7 + Math.round(t.z * 10) * 13) % 997)); mine.set(soil, d); object.add(d.one); }
      d.one.position.set(t.x, Math.abs(t.y - groundAt(t.x, t.z)) < 0.15 ? footOf(t, groundAt) : t.y, t.z); d.one.rotation.y = t.yaw;
    }
    for (const soil of left) { gone(mine.get(soil)!); mine.delete(soil); }
  };
  const all = yards.map((y) => {
    const g = new Group(), spot = inYard(y, 0.15, 1.75), tin = can.scene.clone();
    tin.position.set(spot.x, groundAt(spot.x, spot.z) - 0.01, spot.z); tin.rotation.y = y.yaw + 0.7; tin.scale.multiplyScalar(1.25); g.add(tin);
    const beds = y.beds.map((b) => { const d = framed(b, b.seed); d.one.position.set(b.x, footOf(b, groundAt), b.z); d.one.rotation.y = b.yaw; g.add(d.one); return d; });
    object.add(g);
    return { y, g, beds };
  });
  object.name = 'gardens';
  let warming = false, trial: Framed | null = null;
  const cousin = (fill: (h: Heap) => void) => { const h = new Heap(); fill(h); return h.geometry(); };
  const cousins: Cousins = { onion: cousin((h) => h.add(part(greens, 'onion'), 0, 0, 0, 0, 1, true)), strawberry: cousin((h) => { h.add(part(greens, 'strawberry'), 0, 0, 0, 0, 1, true); for (let j = 0; j < 4; j++) { const [x, y, z, wide] = berries[j]; h.add(part(greens, 'berry'), x, y, z, j * 1.3, wide * 0.8, false); } }) };
  const view = { object, pile, cousins, own: built, empty: () => framed({ wet: 0, crop: null, grown: 0 }, 1).one,
  /** The first yard in view while the game loads, or the game stops for a second when you first come near one. */
  warm(at: { x: number; y: number; z: number } | null) {
    const { y, g } = all[0] ?? {}; warming = at !== null;
    if (!g) { // no yard here, and still you may build a box of your own
      if (trial) { gone(trial); trial = null; } if (at) { trial = framed({ wet: 0, crop: 'lettuce', grown: 4 }, 1); trial.one.position.set(at.x, at.y, at.z); object.add(trial.one); fresh(trial); } return;
    }
    if (at) g.position.set(at.x - y.x, at.y - groundAt(y.x, y.z), at.z - y.z); else g.position.set(0, 0, 0);
    if (at) view.update({ position: new Vector3(y.x, 0, y.z) });
  },
  update({ position: p }: { position: Vector3 }) {
    for (const { y, g, beds } of all) {
      if (!(g.visible = warming ? g === all[0].g : Math.hypot(p.x - y.x, p.z - y.z) < FAR)) continue;
      beds.forEach(fresh);
    }
    for (const d of mine.values()) if ((d.one.visible = Math.hypot(p.x - d.one.position.x, p.z - d.one.position.z) < FAR)) fresh(d);
  } };
  return view;
}
