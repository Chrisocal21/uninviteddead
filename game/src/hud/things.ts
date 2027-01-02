/** What you can carry, as things to look at: the game's own models, and plain shapes built here for what has no model. For the small pictures, and for your hands. */
import { Box3, BoxGeometry, BufferAttribute, BufferGeometry as Geometry, CapsuleGeometry, ConeGeometry, Color, CylinderGeometry, Group, LatheGeometry, Mesh, MeshStandardNodeMaterial, SkinnedMesh, SphereGeometry, TorusGeometry, Vector2, Vector3, type BufferGeometry, type MeshStandardMaterial, type Object3D } from 'three/webgpu';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { PartId } from '../car/parts';
import { cut } from '../camp/broth';
import { flatbread, onStick, patty } from '../camp/patty';
import { JOINTS, JOINT_IDS, type JointId } from '../camp/joints';
import { middled } from '../camp/jointsView';
import { partMesh } from '../car/partsView';
import { loosePart } from '../gun/partsView';
import { MOD_IDS, type ModId } from '../gun/parts';
import type { HeldId } from '../gun/rules';
import type { ItemId } from '../loot/loot';
import type { WholeId } from '../loot/whole';

const { PI } = Math;
const paints = new Map<string, MeshStandardNodeMaterial>();
const paint = (color: string, rough: number, metal: number) => { const key = `${color},${rough},${metal}`; let m = paints.get(key); if (!m) paints.set(key, (m = new MeshStandardNodeMaterial({ color: new Color(color).multiplyScalar(0.42), roughness: rough, metalness: metal }))); return m; };
const piece = (g: BufferGeometry, color: string, x = 0, y = 0, z = 0, rough = 0.7, metal = 0) => { const m = new Mesh(g, paint(color, rough, metal)); m.position.set(x, y, z); return m; };
const turned = <T extends Object3D>(o: T, x: number, y = 0, z = 0) => { o.rotation.set(x, y, z); return o; }, BRASS = '#c9a04a', STEEL = '#9da1a3', GRIP = '#4a3426';
export const group = (...all: Object3D[]) => { const g = new Group(); g.add(...all); return g; };
const tube = (r0: number, r1: number, h: number) => new CylinderGeometry(r0, r1, h, 28), ball = (r: number) => new SphereGeometry(r, 20, 14), slab = (w: number, h: number, d: number) => new BoxGeometry(w, h, d);
const can = (r: number, h: number, label: string, band: string) => group(piece(tube(r, r, h), '#a3a19b', 0, 0, 0, 0.4, 0.3), piece(tube(r * 1.01, r * 1.01, h * 0.78), label), piece(tube(r * 1.02, r * 1.02, h * 0.18), band, 0, h * 0.08), piece(tube(r * 0.93, r * 0.93, h * 0.02), '#c2c0ba', 0, h * 0.505, 0, 0.35, 0.3));
/** Leaves, as short blades from one spot. */
const leaves = (n: number, long: number, color: string, y: number) => Array.from({ length: n }, (_, i) => { const m = piece(new CapsuleGeometry(long * 0.1, long, 3, 8), color, 0, y), a = (i / n) * Math.PI * 2; m.geometry.translate(0, long / 2, 0); m.rotation.set(0.75 * Math.cos(a), 0, 0.75 * Math.sin(a)); return m; });
const round = (x: number, z: number) => [piece(tube(0.1, 0.1, 0.5), BRASS, x, 0, z, 0.35, 0.4), piece(tube(0.108, 0.108, 0.04), BRASS, x, -0.26, z, 0.35, 0.4), piece(new CapsuleGeometry(0.088, 0.12, 6, 16), '#b06a45', x, 0.27, z, 0.4, 0.3)];
const shell = (x: number, z: number) => [piece(tube(0.15, 0.15, 0.62), '#a5342b', x, 0.12, z, 0.5), piece(tube(0.155, 0.155, 0.24), BRASS, x, -0.28, z, 0.35, 0.4), piece(tube(0.17, 0.17, 0.04), BRASS, x, -0.41, z, 0.35, 0.4), piece(tube(0.11, 0.15, 0.03), '#7d251f', x, 0.44, z)];
/** Lumps of food: every one a little different, spread over a round of `r`, `y` high. `n`, colour, size, and how flat. All of one colour are one piece. */
type Lump = [n: number, color: string, size: number, flat?: number];
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
export const lumps = (r: number, y: number, all: readonly Lump[], seed = 1) => {
  const total = all.reduce((s, [n]) => s + n, 0); if (!total) return []; let k = 0, step = 7; while (gcd(step, total) !== 1) step++; // so that each has a place of its own
  return all.map(([n, color, size, flat = 0.75], j) => piece(mergeGeometries(Array.from({ length: n }, () => {
    const i = (k++ * step + seed) % total, a = i * 2.4 + seed, d = r * Math.sqrt((i + 0.5) / total), g = new SphereGeometry(size, 8, 6).scale(1 + 0.3 * Math.sin(a * 3), flat, 1 + 0.3 * Math.cos(a * 5));
    return g.rotateZ(0.35 * Math.cos(a)).rotateY(a * 1.7 + j).rotateX(0.35 * Math.sin(a * 2)).translate(d * Math.cos(a), y + size * flat * 0.25, d * Math.sin(a));
  }))!, color, 0, 0, 0, 0.75));
};
/** An ear of corn, kernel by kernel: `burnt` of ten are black. */
const ear = (burnt: number) => {
  const rows = 11, long = 17, kinds: BufferGeometry[][] = [[], [], []];
  for (let i = 0; i < rows; i++) for (let j = 0; j < long; j++) { const a = ((i + (j % 2) * 0.12) / rows) * PI * 2, t = j / (long - 1), r = 0.17 * Math.sqrt(1 - Math.max(0, t - 0.35) ** 2 * 1.6), dark = (i * 37 + j * 53 + i * j * 11) % 10; kinds[dark < burnt ? 2 : dark < burnt + 3 ? 1 : 0].push(new SphereGeometry(0.052, 6, 4).scale(1, 0.72, 0.75).rotateY(-a).translate(r * Math.cos(a), (t - 0.5) * 1.05, r * Math.sin(a))); }
  return group(piece(tube(0.1, 0.13, 1.1), '#d9b45c', 0, -0.01), ...kinds.map((g, k) => piece(mergeGeometries(g)!, ['#e0a93c', '#b87a24', '#3a2413'][k], 0, 0, 0, 0.55)));
};
/** The same thing in another colour: dried, or off the fire. */
const tinted = (o: Object3D, color: string) => { o.traverse((m) => { if (m instanceof Mesh) { m.material = (m.material as MeshStandardMaterial).clone(); (m.material as MeshStandardMaterial).color.multiply(new Color(color)); } }); return o; };
/** The same pieces dried, or off the fire: as the raw ones, only darker. */
const LATER = { dryPelt: ['pelt', '#d8b98e'], roastRibs: ['ribs', '#a8713f'], roastRabbit: ['rabbit', '#b07a45'] } as const satisfies Partial<Record<ItemId, readonly [JointId, string]>>;
/** What is in a pot of it: the colour of the broth, and what swims in it. */
export const BROTH = {
  stew: { wet: '#7a4a26', bits: [[5, '#6b3f26', 0.13], [4, '#c4702e', 0.09], [4, '#c9a866', 0.1], [4, '#7f8f45', 0.07]] }, chowder: { wet: '#d8c7a0', bits: [[5, '#dcc9a4', 0.1, 0.55], [5, '#c9a866', 0.09, 0.6], [10, '#d9a93a', 0.045], [5, '#8d9a56', 0.035]] },
  chili: { wet: '#7a2a18', bits: [[12, '#4f2318', 0.075], [6, '#5f3622', 0.1], [4, '#a5382a', 0.09]] }, beanSoup: { wet: '#a06a3c', bits: [[13, '#7a4526', 0.07], [4, '#c4702e', 0.09]] },
  hunterStew: { wet: '#5e3319', bits: [[7, '#5a2f1e', 0.13, 0.9], [4, '#c9682a', 0.1], [4, '#cdb377', 0.11], [5, '#5d7434', 0.045]] }, mushroomSoup: { wet: '#a07a48', bits: [[8, '#d9c6a0', 0.1, 0.5], [4, '#d8c083', 0.09], [6, '#6f7f45', 0.035]] }, tomatoSoup: { wet: '#a8321c', bits: [[6, '#c24a2c', 0.08, 0.6], [6, '#e8d9b4', 0.045, 0.5], [5, '#5d7434', 0.04, 0.4]] },
  nettleSoup: { wet: '#5a7038', bits: [[5, '#d8c78a', 0.09, 0.8], [9, '#33552a', 0.06, 0.5], [4, '#7f9a4c', 0.05]] },
  broth: { wet: '#9a6a34', bits: [[5, '#6b3f26', 0.08, 0.6], [6, '#d9b066', 0.03, 0.4]] }, vegBroth: { wet: '#a88f45', bits: [[4, '#c4702e', 0.08, 0.5], [3, '#cdb377', 0.08], [6, '#5d7434', 0.05, 0.4]] },
  salad: { wet: '#4d6b2e', bits: [[16, '#7fa046', 0.13, 0.35], [8, '#5c8234', 0.12, 0.4], [6, '#b8321f', 0.085, 0.7], [7, '#eee6d8', 0.055, 0.35]] },
  coffee: { wet: '#20110a', bits: [] }, berryTea: { wet: '#5c1f30', bits: [[4, '#4a3f78', 0.06], [3, '#a8322d', 0.055]] }, cobbler: { wet: '#4a1f3c', bits: [[9, '#c99a58', 0.15, 0.45], [6, '#4a3f78', 0.06]] },
} as const satisfies Record<string, { wet: string; bits: readonly Lump[] }>;
/** A wooden bowl with this in it. */
const bowl = (id: keyof typeof BROTH) => () => { const { wet, bits } = BROTH[id]; return group(piece(new LatheGeometry([[0, -0.34], [0.26, -0.34], [0.28, -0.3], [0.44, -0.14], [0.53, 0.08], [0.5, 0.09], [0.42, -0.1], [0.24, -0.26], [0, -0.27]].map(([x, y]) => new Vector2(x, y)), 34), '#8a6238', 0, 0, 0, 0.7), piece(tube(0.47, 0.44, 0.03), wet, 0, 0.015, 0, 0.35), ...lumps(0.4, 0.03, bits)); };
/** Ground meat: a heap of soft strands, red with white fat in them. */
const mince = () => { const strand = (i: number, r: number, y: number) => { const a = i * 2.39996, g = new TorusGeometry(0.09 + 0.06 * ((i * 7) % 5) / 5, 0.021, 5, 9, 2 + ((i * 3) % 4) * 0.45); return g.rotateX(PI / 2 + 0.5 * Math.sin(i * 1.3)).rotateY(a * 1.9).translate(r * Math.cos(a), y, r * Math.sin(a)); }, heap = (from: number) => mergeGeometries(Array.from({ length: 84 }, (_, i) => i).filter((i) => i % 3 === from).map((i) => { const t = i / 84, y = -0.22 + 0.44 * t; return strand(i, 0.42 * Math.sqrt(1 - t) * (0.55 + 0.45 * ((i * 5) % 7) / 7), y); }))!; return group(piece(ball(0.36).scale(1.1, 0.72, 1.1), '#8a2c2c', 0, -0.13, 0, 0.6), piece(heap(0), '#9c3231', 0, 0, 0, 0.42), piece(heap(1), '#b34a43', 0, 0, 0, 0.42), piece(heap(2), '#cf8d7d', 0, 0, 0, 0.42)); };
/** Cut small on a board: `n` of them, their color and that of the fat or the skin on some, and how big. */
const diced = (n: number, color: string, other: string, size: number, flat = 0.85) => { const some = (from: number) => mergeGeometries(Array.from({ length: n }, (_, i) => i).filter((i) => (i % 4 === 3 ? 1 : 0) === from).map((i) => { const a = i * 2.39996, r = 0.42 * Math.sqrt((i + 0.5) / n); return cut(size * (0.85 + 0.3 * ((i * 7) % 5) / 5), i * 1.7, flat).rotateY(i * 1.9).rotateX(0.25 * Math.sin(i * 2.2)).translate(r * Math.cos(a), size * flat * (i % 3 === 1 ? 1.25 : 0) - 0.12, r * Math.sin(a)); }))!; return group(piece(some(0), color, 0, 0, 0, 0.42), piece(some(1), other, 0, 0, 0, 0.42)); };
/** Two skewers side by side. */
const sticks = (done: number) => { const o = group(...[-1, 1].map((s) => { const { mesh } = onStick(done, 0, s + 1); mesh.position.z = s * 0.017; mesh.rotation.y = s * 0.06; return mesh; })); o.scale.setScalar(5.4); return group(o); };
/** Patties, as many as this, on top of each other. */
const stack = (n: number, done: number, char = 0) => { const o = group(...Array.from({ length: n }, (_, i) => { const { mesh } = patty(done, char, i); mesh.position.set(0.004 * Math.sin(i * 4), i * 0.022, 0.005 * Math.cos(i * 3)); mesh.rotation.y = i * 0.9; return mesh; })); o.scale.setScalar(9); return group(o); };
/** A tin plate with this on it. */
const plate = (...food: Object3D[]) => group(piece(new LatheGeometry([[0, -0.1], [0.36, -0.1], [0.44, -0.06], [0.58, -0.02], [0.58, -0.005], [0.43, -0.045], [0.35, -0.08], [0, -0.08]].map(([x, y]) => new Vector2(x, y)), 36), '#9da1a3', 0, 0, 0, 0.4, 0.3), ...food);
/** Fish and crackers, pressed flat and fried brown. */
const cake = (x: number, z: number, y = 0) => group(piece(tube(0.19, 0.2, 0.09), '#b8763a', x, y, z, 0.8), piece(tube(0.165, 0.185, 0.02), '#94551f', x, y + 0.05, z, 0.8), ...lumps(0.13, y + 0.06, [[5, '#c98f4e', 0.03], [3, '#7d8c4a', 0.016]], 3 + x * 9).map((m) => { m.position.x += x; m.position.z += z; return m; }));
/** A paper packet with what grows from it on the front. */
const packet = (color: string, band: string, shape: () => BufferGeometry = () => ball(0.23), green = 3) => () => group(piece(slab(0.82, 1.15, 0.09), '#d9cfb4'), piece(slab(0.83, 0.2, 0.1), band, 0, 0.4), piece(slab(0.83, 0.05, 0.1), band, 0, -0.46), piece(shape().scale(1, 1, 0.3), color, 0, -0.1, 0.05), ...leaves(green, 0.16, '#5f7a3c', 0.13).map((l) => { l.position.z = 0.06; l.scale.z = 0.4; return l; }));
const top = (color: string, dark: string, long: number) => [piece(slab(0.78, long, 0.2), color, 0, -long / 2 + 0.5), ...[-1, 1].flatMap((s) => [turned(piece(slab(0.25, 0.78, 0.18), color, s * 0.52, 0.16), 0, 0, s * 0.42), turned(piece(slab(0.26, 0.09, 0.19), dark, s * 0.67, -0.17), 0, 0, s * 0.42), turned(piece(slab(0.26, 0.09, 0.22), dark, s * 0.13, 0.5, 0.02), 0, 0, s * 0.5)])];
/** A part for the truck, off the truck. */
const bolted = (id: PartId) => { const steel = new MeshStandardNodeMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.2 }); return turned(partMesh(id, steel), id === 'hoodrack' || id === 'roofrack' ? 0.35 : 0); };
const long = (o: Object3D, tilt: number) => turned(o, 0, 0, tilt);
const longRound = (x: number, z: number) => [piece(tube(0.085, 0.085, 0.62), BRASS, x, -0.14, z, 0.35, 0.4), piece(tube(0.05, 0.085, 0.09), BRASS, x, 0.215, z, 0.35, 0.4), piece(tube(0.05, 0.05, 0.08), BRASS, x, 0.3, z, 0.35, 0.4), piece(tube(0.012, 0.048, 0.22), '#a4643f', x, 0.45, z, 0.4, 0.3)];
export const BUILT = {
  riflerounds: () => group(...longRound(-0.27, 0), ...longRound(0, 0.08), ...longRound(0.27, 0), ...longRound(-0.13, -0.24), ...longRound(0.14, -0.24)),
  rounds: () => group(...round(-0.27, 0), ...round(0, 0.08), ...round(0.27, 0), ...round(-0.13, -0.24), ...round(0.14, -0.24)), shells: () => group(...shell(-0.36, 0), ...shell(0, 0.08), ...shell(0.36, 0)),
  cornSeed: packet('#d8ae3e', '#7d6a2c', () => new CapsuleGeometry(0.11, 0.36, 6, 16)), carrotSeed: packet('#cb6f2c', '#8a4a22', () => tube(0.14, 0.01, 0.5), 5), potatoSeed: packet('#a98558', '#6a5138', () => ball(0.2).scale(1.4, 0.95, 1).rotateZ(0.5), 0), tomatoSeed: packet('#b23a2b', '#74281f'), onionSeed: packet('#c69a62', '#7d5d3b', () => new LatheGeometry([[0, -0.2], [0.16, -0.16], [0.23, 0], [0.13, 0.14], [0.035, 0.24], [0.03, 0.36]].map(([x, y]) => new Vector2(x, y)), 20), 0), lettuceSeed: packet('#8fa957', '#4f6433', () => ball(0.27).scale(1.1, 0.85, 1), 7), strawberrySeed: packet('#c23c44', '#8a2a38', () => new LatheGeometry([[0, -0.28], [0.12, -0.14], [0.21, 0.06], [0.15, 0.2], [0, 0.22]].map(([x, y]) => new Vector2(x, y)), 20), 5),
  shirt: () => group(...top('#7a3f36', '#4f2a26', 1.05), ...[0.25, 0, -0.25, -0.45].map((y) => piece(ball(0.025), '#d8d2c2', 0, y, 0.11))),
  jacket: () => group(...top('#5d6640', '#3f472c', 1.25), piece(ball(0.27).scale(1, 0.8, 0.8), '#525b38', 0, 0.55, -0.08), piece(slab(0.03, 1.2, 0.01), '#2c2f26', 0, -0.12, 0.11), ...[-1, 1].map((s) => piece(slab(0.24, 0.2, 0.03), '#4b5433', s * 0.21, -0.42, 0.11))),
  jeans: () => group(piece(slab(0.72, 0.4, 0.24), '#4a5f7d', 0, 0.55), piece(slab(0.73, 0.08, 0.25), '#38495f', 0, 0.73), ...[-1, 1].flatMap((s) => [turned(piece(slab(0.33, 1.15, 0.22), '#4a5f7d', s * 0.22, -0.18), 0, 0, s * 0.06), turned(piece(slab(0.34, 0.07, 0.23), '#6d83a0', s * 0.254, -0.74), 0, 0, s * 0.06)])),
  boots: () => group(...[-0.24, 0.24].flatMap((z) => [piece(tube(0.2, 0.19, 0.62), '#6f4a2e', -0.2, 0.28, z), piece(tube(0.21, 0.21, 0.07), '#4d3320', -0.2, 0.57, z), piece(new CapsuleGeometry(0.18, 0.42, 6, 16).rotateZ(Math.PI / 2), '#6f4a2e', 0.02, -0.04, z), piece(slab(0.82, 0.1, 0.36), '#2b2622', 0.01, -0.22, z)])),
  cap: () => group(piece(new SphereGeometry(0.5, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.85, 1.08), '#3f5566'), piece(tube(0.46, 0.46, 0.035).scale(1, 1, 1.1), '#2f404e', 0, 0.02, 0.42), piece(ball(0.05), '#2f404e', 0, 0.43)),
  gloves: () => group(...[-0.36, 0.36].flatMap((x, i) => [piece(slab(0.42, 0.45, 0.16), '#a5804c', x, 0), piece(slab(0.46, 0.26, 0.2), '#6a4c2c', x, -0.34), ...[0, 1, 2, 3].map((k) => piece(new CapsuleGeometry(0.052, 0.3, 4, 10), '#a5804c', x - 0.157 + k * 0.105, 0.36 + (k === 1 || k === 2 ? 0.05 : 0))), turned(piece(new CapsuleGeometry(0.06, 0.24, 4, 10), '#a5804c', x + (i ? -0.27 : 0.27), 0.08), 0, 0, i ? 0.6 : -0.6)])),
  knife: () => long(group(piece(slab(0.95, 0.24, 0.025), STEEL, 0.42, 0, 0, 0.3, 0.4), turned(piece(slab(0.24, 0.17, 0.024), STEEL, 0.88, -0.005, 0, 0.3, 0.4), 0, 0, 0.785), piece(slab(0.62, 0.15, 0.09), GRIP, -0.36, 0.03), ...[-0.55, -0.36, -0.17].map((x) => piece(tube(0.025, 0.025, 0.1).rotateX(Math.PI / 2), BRASS, x, 0.03))), 0.55),
  bat: () => long(new Group().add(piece(new LatheGeometry([[0, -1.02], [0.09, -1.02], [0.09, -0.96], [0.05, -0.92], [0.055, -0.4], [0.11, 0.25], [0.145, 0.6], [0.145, 0.95], [0.1, 1.03], [0, 1.05]].map(([x, y]) => new Vector2(x, y)), 24), '#b98a55', 0, 0, 0, 0.5), piece(tube(0.062, 0.058, 0.42), '#2e2a28', 0, -0.7)), -0.9),
  wrench: () => long(group(piece(slab(0.13, 1.25, 0.1), '#a03a2c', 0, -0.2), piece(slab(0.24, 0.26, 0.13), '#a03a2c', 0.02, 0.42), piece(slab(0.11, 0.62, 0.09), STEEL, -0.06, 0.62, 0, 0.4, 0.4), piece(slab(0.42, 0.13, 0.1), STEEL, 0.1, 0.9, 0, 0.4, 0.4), piece(slab(0.32, 0.12, 0.1), STEEL, 0.2, 0.55, 0, 0.4, 0.4), piece(tube(0.13, 0.13, 0.08), STEEL, 0.02, 0.38, 0, 0.4, 0.4)), -0.7),
  crowbar: () => long(group(piece(tube(0.062, 0.062, 1.5).rotateY(0.5), '#2d4a66', 0, -0.05, 0, 0.45, 0.5), piece(new TorusGeometry(0.17, 0.062, 8, 14, 2.5), '#2d4a66', 0.17, 0.7, 0, 0.45, 0.5), turned(piece(slab(0.17, 0.2, 0.045), STEEL, 0.38, 0.72, 0, 0.35, 0.5), 0, 0, 0.5), turned(piece(slab(0.15, 0.24, 0.05), STEEL, -0.02, -0.88, 0, 0.35, 0.5), 0, 0, 0.12)), -0.75),
  screwdriver: () => long(group(piece(new CapsuleGeometry(0.13, 0.4, 6, 8), '#b07a26', 0, -0.5, 0, 0.4), piece(tube(0.07, 0.1, 0.1), '#2e2a28', 0, -0.2), piece(tube(0.04, 0.04, 0.85), STEEL, 0, 0.25, 0, 0.35, 0.4), piece(slab(0.1, 0.12, 0.025), STEEL, 0, 0.7, 0, 0.35, 0.4)), -0.75),
  revolver: () => group(piece(tube(0.065, 0.065, 0.85).rotateZ(Math.PI / 2), '#5b5f63', 0.5, 0.17, 0, 0.4, 0.4), piece(slab(0.42, 0.34, 0.12), '#5b5f63', -0.08, 0.08, 0, 0.4, 0.4), piece(tube(0.17, 0.17, 0.3).rotateZ(Math.PI / 2), '#73787c', -0.06, 0.1, 0, 0.35, 0.4), piece(slab(0.03, 0.07, 0.03), '#5b5f63', 0.88, 0.26), turned(piece(slab(0.22, 0.52, 0.14), GRIP, -0.38, -0.25), 0, 0, -0.35), turned(piece(slab(0.06, 0.16, 0.06), '#5b5f63', -0.33, 0.3), 0, 0, 0.5), piece(new TorusGeometry(0.1, 0.02, 8, 20), '#5b5f63', -0.06, -0.15)),
  target: () => group(piece(slab(1.05, 0.13, 0.12), '#4d5154', 0.32, 0.2, 0, 0.4, 0.4), piece(slab(0.62, 0.17, 0.13), '#5f6468', -0.02, 0.07, 0, 0.4, 0.4), piece(slab(0.03, 0.08, 0.03), '#4d5154', 0.8, 0.3), turned(piece(slab(0.25, 0.6, 0.15), GRIP, -0.27, -0.27), 0, 0, -0.28), piece(new TorusGeometry(0.1, 0.02, 8, 20), '#4d5154', 0.02, -0.1)),
  bullbar: () => bolted('bullbar'), rambar: () => bolted('rambar'), hoodrack: () => bolted('hoodrack'), roofrack: () => bolted('roofrack'),
  beans: () => can(0.4, 1.05, '#7b3a2c', '#c9b98d'), soda: () => can(0.32, 1.15, '#4b6a72', '#c7c3b4'), energyDrink: () => can(0.27, 1.3, '#20242a', '#7fb52e'),
  grounds: () => group(piece(tube(0.36, 0.36, 0.86), '#7a2b1c', 0, -0.06), piece(tube(0.365, 0.365, 0.3), '#d8c9a2', 0, -0.02), piece(tube(0.375, 0.375, 0.16), '#23201d', 0, 0.45, 0, 0.6)), can: () => group(piece(new CylinderGeometry(0.4, 0.4, 1.05, 28, 1, true), '#a3a19b', 0, 0, 0, 0.4, 0.3), piece(tube(0.404, 0.404, 0.7), '#7b3a2c'), piece(tube(0.37, 0.37, 0.02), '#2b2a28', 0, 0.5), piece(tube(0.38, 0.38, 0.03).rotateX(1.25), '#c2c0ba', 0, 0.86, -0.34, 0.35, 0.3)), beer: () => can(0.32, 1.15, '#b98b3a', '#ece2c6'),
  candy: () => group(piece(slab(1.3, 0.42, 0.14), '#6d3b2b'), piece(slab(0.7, 0.43, 0.15), '#c09a52'), piece(slab(0.1, 0.5, 0.05), '#8d5a45', -0.68), piece(slab(0.1, 0.5, 0.05), '#8d5a45', 0.68)),
  broth: bowl('broth'), vegBroth: bowl('vegBroth'), salad: bowl('salad'), nettleSoup: bowl('nettleSoup'), stew: bowl('stew'), chowder: bowl('chowder'), chili: bowl('chili'), beanSoup: bowl('beanSoup'), cobbler: bowl('cobbler'),
  berryTea: () => group(piece(new LatheGeometry([[0, -0.48], [0.36, -0.48], [0.4, -0.44], [0.41, 0.46], [0.43, 0.48], [0.4, 0.485], [0.375, 0.44], [0.365, -0.4], [0, -0.42]].map(([x, y]) => new Vector2(x, y)), 34), '#6f7a80', 0, 0, 0, 0.45, 0.25), piece(tube(0.372, 0.372, 0.02), BROTH.berryTea.wet, 0, 0.3, 0, 0.25), ...lumps(0.26, 0.31, BROTH.berryTea.bits), piece(new TorusGeometry(0.2, 0.035, 8, 22, PI).rotateZ(-PI / 2).scale(0.9, 1.25, 1), '#6f7a80', 0.4, 0.02, 0, 0.45, 0.25)), coffee: () => group(piece(new LatheGeometry([[0, -0.48], [0.36, -0.48], [0.4, -0.44], [0.41, 0.46], [0.43, 0.48], [0.4, 0.485], [0.375, 0.44], [0.365, -0.4], [0, -0.42]].map(([x, y]) => new Vector2(x, y)), 34), '#3f5a4c', 0, 0, 0, 0.45, 0.25), piece(tube(0.372, 0.372, 0.02), BROTH.coffee.wet, 0, 0.3, 0, 0.25), ...lumps(0.26, 0.31, BROTH.coffee.bits), piece(new TorusGeometry(0.2, 0.035, 8, 22, PI).rotateZ(-PI / 2).scale(0.9, 1.25, 1), '#3f5a4c', 0.4, 0.02, 0, 0.45, 0.25)),
  huckle: () => group(...[[0, 0, 0], [0.3, 0.02, 0.08], [-0.29, 0.01, 0.07], [0.14, 0.03, -0.27], [-0.17, 0.02, -0.25], [0.12, 0.25, 0.02], [-0.12, 0.26, -0.05], [0.02, 0.01, 0.3]].map(([x, y, z], i) => piece(ball(0.165), i % 3 ? '#c43a24' : '#d9583a', x, y, z, 0.3)), ...leaves(4, 0.24, '#6f9148', 0.36)),
  baneberry: () => group(turned(piece(tube(0.02, 0.03, 0.95), '#6d8a4a', 0, 0), 0, 0, 0.12), ...Array.from({ length: 11 }, (_, i) => { const a = i * 2.4, y = -0.12 + i * 0.058, r = 0.26 - i * 0.012, g = group(piece(ball(0.115), '#c81f1a', 0, 0, 0, 0.18), piece(ball(0.03), '#161010', 0, -0.02, 0.105)); g.position.set(r * Math.cos(a), y, r * Math.sin(a)); g.rotation.y = PI / 2 - a; return g; }), ...leaves(3, 0.34, '#3f6233', -0.3)),
  oyster: () => group(...([[0, 0, 0.1, 0.46, 0], [-0.32, 0.16, 0, 0.36, 0.5], [0.33, 0.2, -0.02, 0.34, -0.5], [0.04, 0.36, -0.06, 0.3, 0.1]] as const).map(([x, y, z, r, t]) => { const g = group(piece(new SphereGeometry(r, 22, 10, 0, PI * 2, 0, PI / 2).scale(1.1, 0.42, 0.95), '#b9aa92', 0, 0, 0, 0.75), piece(tube(r * 0.98, r * 0.9, 0.03).scale(1.1, 1, 0.95), '#ece2cc', 0, -0.015, 0, 0.8), piece(tube(r * 0.3, r * 0.16, r * 0.8), '#e6dac2', 0, -r * 0.42, -r * 0.3, 0.8)); g.position.set(x, y, z); g.rotation.set(0.35, 0, t); return g; })),
  nettleSeed: packet('#5f8a45', '#37542b', () => new CapsuleGeometry(0.1, 0.3, 4, 10), 7), yarrowSeed: packet('#eee9d6', '#6f7f52', () => ball(0.25).scale(1.25, 0.45, 1), 5),
  /** A rolled rag, tied with a stalk, the crushed plant showing at its edges. */
  yarrowWrap: () => group(piece(tube(0.34, 0.34, 0.62).rotateZ(PI / 2), '#cdbf9f', 0, 0, 0, 0.95), piece(tube(0.3, 0.3, 0.68).rotateZ(PI / 2), '#76834a', 0, 0, 0, 0.95), piece(tube(0.19, 0.19, 0.71).rotateZ(PI / 2), '#bfb08e', 0, 0, 0, 0.95), ...[-0.13, 0.13].map((x) => piece(new TorusGeometry(0.345, 0.022, 6, 24).rotateY(PI / 2), '#7a8a5c', x, 0, 0, 0.9)), ...Array.from({ length: 6 }, (_, i) => piece(ball(0.05).scale(1, 0.5, 1), i % 2 ? '#f1ecdb' : '#e2dac0', -0.1 + (i % 3) * 0.1, 0.35, i < 3 ? -0.05 : 0.05, 0.9))),
  yarrow: () => group(...[-0.2, 0.03, 0.22].flatMap((x, k) => [turned(piece(tube(0.02, 0.028, 1.3), '#7a8a5c', x, -0.1, k * 0.08), 0, 0, -x * 0.5), ...Array.from({ length: 7 }, (_, i) => { const a = i * 2.4, r = 0.055 * Math.sqrt(i); return piece(ball(0.06).scale(1, 0.45, 1), i % 3 ? '#f1ecdb' : '#e2dac0', x * 1.4 + Math.cos(a) * r, 0.58 - k * 0.07, k * 0.08 + Math.sin(a) * r, 0.9); }), ...[0, 1, 2, 3].map((i) => { const s = i % 2 ? 1 : -1, m = piece(ball(0.17).scale(0.28, 1, 0.1).translate(0, 0.15, 0), '#6d8450', x + x * 0.3 * (i * 0.2 - 0.3), -0.55 + i * 0.24, k * 0.08, 0.9); m.rotation.z = -s * 1; return m; })])),
  nettle: () => group(...[-0.22, 0.02, 0.24].flatMap((x, k) => [turned(piece(tube(0.022, 0.032, 1.5), '#6a7f45', x, 0, k * 0.08), 0, 0, -x * 0.5), ...Array.from({ length: 8 }, (_, i) => { const s = i % 2 ? 1 : -1, y = -0.45 + Math.floor(i / 2) * 0.33, long = 0.34 - i * 0.022, m = piece(new CapsuleGeometry(0.075, long, 3, 8).scale(1, 1, 0.16).translate(0, long / 2, 0), i > 5 ? '#6f9a4e' : '#3f6b35', x + x * 0.45 * y, y, k * 0.08, 0.85); m.rotation.set(Math.floor(i / 2) % 2 ? 0.5 * s : 0, Math.floor(i / 2) % 2 ? PI / 2 : 0, -s * 1.15); return m; })])),
  cattail: () => group(...[[-0.2, 0.1], [0.05, -0.06], [0.24, 0.12]].flatMap(([x, z], i) => [turned(piece(new CapsuleGeometry(0.1, 0.85, 6, 14), '#ddd0a8', x, -0.15, z, 0.8), 0, 0, 0.12 * (i - 1)), piece(new CapsuleGeometry(0.075, 0.2, 5, 12), '#8fa05a', x - 0.05 * (i - 1), 0.46, z, 0.8), ...[0, 1, 2].map((k) => turned(piece(tube(0.012, 0.006, 0.26), '#a08a5c', x + 0.02 * k, -0.6, z + 0.03 * (k - 1), 0.9), 0.3 * (k - 1), 0, 0.3 * (k - 1)))])),
  fertilizer: () => group(piece(slab(0.86, 1.2, 0.3), '#cfc6a6', 0, -0.05, 0, 0.8), piece(slab(0.8, 0.12, 0.2), '#b8ae8c', 0, 0.6, 0, 0.85), piece(slab(0.87, 0.34, 0.31), '#4f7a3a', 0, 0.1, 0, 0.75), piece(slab(0.5, 0.06, 0.315), '#e6dfc4', 0, 0.12, 0, 0.75), ...leaves(5, 0.2, '#3f6b30', -0.42).map((m) => { m.position.z = 0.17; return m; })),
  propaneTank: () => group(piece(tube(0.42, 0.42, 0.5), '#dcd9cd', 0, -0.05, 0, 0.45, 0.1), piece(ball(0.42).scale(1, 0.55, 1), '#dcd9cd', 0, 0.2, 0, 0.45, 0.1), piece(ball(0.42).scale(1, 0.5, 1), '#d3d0c3', 0, -0.3, 0, 0.45, 0.1), piece(tube(0.3, 0.31, 0.12), '#a39f92', 0, -0.52, 0, 0.6, 0.2), piece(new TorusGeometry(0.421, 0.008, 6, 36).rotateX(PI / 2), '#b9b5a6', 0, -0.02, 0, 0.5, 0.1), piece(new CylinderGeometry(0.27, 0.27, 0.26, 28, 1, true, 0.5, PI * 2 - 1), '#d3d0c3', 0, 0.55, 0, 0.45, 0.1), piece(new TorusGeometry(0.27, 0.016, 6, 28, PI * 2 - 1).rotateX(PI / 2).rotateY(1.1), '#c4c0b2', 0, 0.68, 0, 0.45, 0.1), piece(tube(0.06, 0.075, 0.16), BRASS, 0, 0.5, 0, 0.35, 0.4), piece(tube(0.1, 0.1, 0.05), '#2c2e30', 0, 0.61, 0, 0.6), piece(slab(0.3, 0.17, 0.01), '#a8442e', 0, 0.02, 0.418, 0.6)),
  fishline: () => group(turned(group(piece(tube(0.5, 0.5, 0.06), '#1d1e20', 0, -0.2, 0, 0.45), piece(tube(0.4, 0.4, 0.36), '#7fae6a', 0, 0, 0, 0.3), ...[-0.12, -0.06, 0, 0.06, 0.12].map((y) => piece(new TorusGeometry(0.401, 0.008, 5, 30).rotateX(PI / 2), '#a9cf94', 0, y, 0, 0.3)), piece(tube(0.5, 0.5, 0.06), '#1d1e20', 0, 0.2, 0, 0.45), piece(tube(0.3, 0.3, 0.064), '#d9cfae', 0, 0.2, 0, 0.8), piece(tube(0.09, 0.09, 0.07), '#0c0c0d', 0, 0.2, 0, 0.6), turned(piece(tube(0.008, 0.008, 0.34), '#a9cf94', 0.44, -0.02, 0.16, 0.3), 0.5, 0, 0.35)), 0.75, 0, 0.22)),
  bait: () => group(piece(new SphereGeometry(0.55, 18, 12).scale(1.25, 0.42, 0.9), '#7a2f26', 0, -0.1, 0, 0.5), piece(new SphereGeometry(0.4, 16, 10).scale(1.2, 0.35, 0.8), '#94433a', 0.1, 0.05, 0.05, 0.45), piece(slab(0.5, 0.12, 0.2), '#d8c3a5', -0.45, -0.05, 0.1, 0.6), ...lumps(0.42, 0.12, [[9, '#c81f1a', 0.07]], 3)),
  mushrooms: () => plate(...lumps(0.34, -0.05, [[8, '#c9a878', 0.12, 0.5], [6, '#9a7348', 0.11, 0.5], [7, '#e6d6ac', 0.055, 0.6], [4, '#7d8c4a', 0.03]])),
  cattailCakes: () => plate(cake(-0.2, 0.08), cake(0.21, 0.02), cake(0.02, -0.17, 0.04), ...lumps(0.1, 0.12, [[4, '#7d8c4a', 0.03]], 2)),
  venison: () => plate(...[-0.22, 0, 0.22].map((x, i) => turned(piece(new SphereGeometry(0.22, 18, 10).scale(0.8, 0.28, 1.15), i % 2 ? '#6b3524' : '#5b2b1e', x, 0.02 + i * 0.02, 0.02, 0.6), 0.1, 0.3, 0.18)), ...[-0.2, 0.02, 0.2].map((x, i) => piece(new SphereGeometry(0.15, 16, 8).scale(0.8, 0.12, 1.1), '#8e1f22', x, 0.09 + i * 0.02, 0.04, 0.2)), ...lumps(0.3, 0.12, [[7, '#c43a24', 0.045]], 5)),
  plankFish: () => group(piece(slab(1.35, 0.09, 0.62), '#8a5a32', 0, -0.12, 0, 0.85), ...[-0.2, 0, 0.2].map((z) => piece(slab(1.36, 0.004, 0.012), '#5a371d', 0, -0.073, z, 0.9)), piece(new SphereGeometry(0.42, 22, 12).scale(1.25, 0.26, 0.5), '#d9764a', 0, -0.02, 0, 0.45), ...[-0.3, -0.12, 0.06, 0.24].map((x) => turned(piece(slab(0.012, 0.02, 0.34), '#b4532e', x, 0.085 - Math.abs(x) * 0.06, 0, 0.5), 0, 0.35, 0)), ...lumps(0.26, 0.09, [[6, '#4f6b35', 0.022]], 4)),
  flour: () => group(piece(new LatheGeometry([[0, -0.3], [0.3, -0.3], [0.45, -0.1], [0.5, 0.1], [0.47, 0.11], [0.4, -0.06], [0, -0.2]].map(([x, y]) => new Vector2(x, y)), 30), '#8a6238', 0, 0, 0, 0.75), piece(ball(0.44).scale(1, 0.42, 1), '#e8dfc8', 0, 0.02, 0, 1), piece(ball(0.2).scale(1, 0.5, 1), '#efe8d6', 0.08, 0.15, 0.04, 1)),
  dough: () => { const o = flatbread(0, 0, 0).mesh; o.scale.multiplyScalar(7); return group(o); }, bread: () => { const a = flatbread(1, 0, 0).mesh, b = flatbread(1, 0, 1).mesh; a.scale.multiplyScalar(7); b.scale.multiplyScalar(7); b.position.set(0.05, 0.12, -0.03); b.rotation.y = 1.1; return group(a, b); },
  skewer: () => sticks(0), skewers: () => sticks(1), redSkewers: () => sticks(0.5),
  burger: () => { const low = flatbread(1, 0, 0).mesh, meat = patty(1, 0, 1).mesh, high = flatbread(1, 0, 1).mesh; for (const m of [low, meat, high]) m.scale.multiplyScalar(6.2); low.scale.multiplyScalar(0.86); high.scale.multiplyScalar(0.86); meat.position.y = 0.1; high.position.y = 0.31; high.rotation.set(0.05, 1.2, -0.06); return group(low, meat, high, ...lumps(0.34, 0.27, [[16, '#ece2cb', 0.05, 0.5], [9, '#5d7434', 0.055, 0.3]], 4)); },
  hunterStew: bowl('hunterStew'), mushroomSoup: bowl('mushroomSoup'), tomatoSoup: bowl('tomatoSoup'),
  cubes: () => diced(9, '#9c3231', '#d9a698', 0.17), chopped: () => diced(15, '#ece2cb', '#d9c7a0', 0.12, 0.45), ground: mince, patty: () => stack(2, 0), patties: () => stack(2, 1), pink: () => stack(1, 0.5), rub: () => group(piece(new LatheGeometry([[0, -0.3], [0.22, -0.3], [0.42, -0.12], [0.5, 0.08], [0.47, 0.09], [0.39, -0.08], [0, -0.2]].map(([x, y]) => new Vector2(x, y)), 30), '#77736b', 0, 0, 0, 0.9), piece(ball(0.4).scale(1, 0.3, 1), '#4c6230', 0, -0.03, 0, 0.95), ...lumps(0.36, 0.06, [[22, '#3a5427', 0.05, 0.4], [16, '#6f8447', 0.042, 0.4], [14, '#d9cfa8', 0.038, 0.5]], 3)),
  hash: () => plate(...lumps(0.33, -0.05, [[9, '#c99b45', 0.1, 0.8], [8, '#5f3622', 0.1, 0.8], [6, '#d8c08a', 0.055]]), ...lumps(0.16, 0.05, [[4, '#d3a64e', 0.09, 0.8], [3, '#6b3f26', 0.09, 0.8]], 4)), fishCakes: () => plate(cake(-0.2, 0.06), cake(0.2, 0.1), cake(0, -0.16, 0.05)),
  potatoes: () => plate(...[0, 1, 2, 3, 4].map((i) => { const a = i * 1.26 + 0.3, m = group(piece(new SphereGeometry(0.17, 16, 8, 0, PI * 2, 0, PI / 2).scale(1.3, 0.75, 0.95).rotateX(PI), '#8a5f30', 0, 0, 0, 0.85), piece(tube(0.165, 0.165, 0.012).scale(1.3, 1, 0.95), '#d8a245', 0, 0.004, 0, 0.7), piece(tube(0.12, 0.12, 0.012).scale(1.2, 1, 0.8), '#a8692a', 0.02, 0.008, 0.01, 0.8)); m.position.set(i ? 0.25 * Math.cos(a) : 0, i ? 0.03 : 0.09, i ? 0.25 * Math.sin(a) : 0); m.rotation.set(0.2 * Math.sin(a), -a, 0.15); return m; })),
  roastCorn: () => ear(2),
  scorched: () => plate(...lumps(0.33, -0.05, [[9, '#4a2f1c', 0.11, 0.8], [6, '#2b1d14', 0.1, 0.8], [3, '#8a5a30', 0.08]])), burnt: () => plate(...lumps(0.3, -0.05, [[10, '#17120f', 0.11, 0.8], [5, '#2a211b', 0.09, 0.8]])),
  crackers: () => group(piece(slab(0.8, 1.15, 0.32), '#a8803f'), piece(slab(0.81, 0.4, 0.33), '#7a2f28', 0, 0.2), piece(tube(0.22, 0.22, 0.03).rotateX(Math.PI / 2), '#dbc28d', 0, -0.25, 0.17)),
  tomato: () => group(piece(ball(0.5).scale(1.08, 0.88, 1.08), '#a5382a', 0, 0, 0, 0.4), ...leaves(5, 0.2, '#5a6e3a', 0.4)),
  onion: () => group(piece(ball(0.5).scale(1, 0.92, 1), '#b98a55', 0, 0, 0, 0.5), piece(tube(0.03, 0.16, 0.4), '#c8a777', 0, 0.55)),
  lettuce: () => group(...Array.from({ length: 16 }, (_, i) => { const m = piece(ball(0.42).scale(0.75, 1, 0.16), i % 3 ? '#8aa055' : '#a9b878', 0, 0, 0, 0.9), a = i * 2.4, open = 0.12 + i * 0.05; m.geometry.translate(0, 0.32, 0); m.rotation.set(open, a, 0, 'YXZ'); return m; })),
  strawberry: () => group(piece(new LatheGeometry([[0, -0.62], [0.12, -0.56], [0.3, -0.25], [0.43, 0.1], [0.42, 0.28], [0.28, 0.42], [0, 0.45]].map(([x, y]) => new Vector2(x, y)), 24), '#a8322d', 0, 0, 0, 0.45), ...leaves(7, 0.24, '#5f7a3c', 0.4)),
  corn: () => group(piece(new CapsuleGeometry(0.22, 0.95, 6, 20), '#cda640', 0, 0.12), ...[0, 2.1, 4.2].map((a) => { const m = piece(ball(0.5).scale(0.3, 1.1, 0.12), '#7d8c4a', Math.sin(a) * 0.2, -0.28, Math.cos(a) * 0.2); m.rotation.y = a; return m; })),
  berries: () => group(...[[0, 0, 0], [0.34, 0.04, 0.1], [-0.33, 0.02, 0.08], [0.16, 0.05, -0.3], [-0.18, 0.03, -0.28], [0.14, 0.3, 0.02], [-0.14, 0.31, -0.06], [0.02, 0.02, 0.34]].map(([x, y, z], i) => piece(ball(0.2), i % 3 ? '#4a3f78' : '#6a3f70', x, y, z, 0.45)), ...leaves(3, 0.3, '#5f7a3c', 0.4)),
  bottle: () => group(piece(tube(0.3, 0.3, 0.9), '#a9bcc2', 0, -0.15, 0, 0.25), piece(tube(0.12, 0.3, 0.22), '#a9bcc2', 0, 0.41, 0, 0.25), piece(tube(0.12, 0.12, 0.14), '#d8d2c2', 0, 0.58)),
  river: () => group(piece(tube(0.3, 0.3, 0.9), '#6f6b45', 0, -0.15, 0, 0.25), piece(tube(0.12, 0.3, 0.22), '#a9bcc2', 0, 0.41, 0, 0.25), piece(tube(0.12, 0.12, 0.14), '#4d5a5e', 0, 0.58)),
  rod: () => long(group(piece(tube(0.012, 0.035, 2), '#8a6a42', 0, 0.1), piece(tube(0.045, 0.045, 0.36), GRIP, 0, -0.75), piece(tube(0.006, 0.006, 1.5), '#e8e4d8', 0.16, 0.35).rotateZ(0.2), piece(ball(0.06), '#c0392b', 0.32, -0.4)), -0.6),
  scrap: () => long(group(
    ...[-3, -2, -1, 0, 1, 2, 3].map((i) => turned(piece(slab(0.15, 0.95, 0.03), i % 2 ? '#8b8f8d' : '#7b6f63', i * 0.13, 0.12, i % 2 ? 0.03 : 0, 0.55, 0.35), 0, i % 2 ? 0.6 : -0.6)), piece(slab(0.24, 0.2, 0.035), '#7d4a2c', 0.24, 0.38, 0.05, 0.9),
    turned(group(piece(slab(1.25, 0.16, 0.03), '#6f7476', 0, 0, 0, 0.5, 0.4), piece(slab(1.25, 0.03, 0.16), '#5f6466', 0, -0.07, 0.08, 0.5, 0.4), piece(tube(0.028, 0.028, 0.04).rotateX(PI / 2), '#2c2f30', -0.4), piece(tube(0.028, 0.028, 0.04).rotateX(PI / 2), '#2c2f30', 0.35)), 0, 0, 0.5), turned(piece(tube(0.07, 0.07, 1.15), '#8a5638', -0.1, -0.42, 0.2, 0.7, 0.3), 0, 0, 1.42)), 0.12),
  cloth: () => group(...['#6d5f4c', '#a29376', '#4f6170', '#8a4436'].flatMap((c, i) => [piece(slab(1.05 - i * 0.05, 0.17, 0.72), c, 0, i * 0.18 - 0.3, 0, 0.95), piece(new CapsuleGeometry(0.085, 0.94 - i * 0.05, 4, 10).rotateZ(PI / 2), c, 0, i * 0.18 - 0.3, 0.36, 0.95), piece(slab(1.03 - i * 0.05, 0.012, 0.7), '#2b2521', 0, i * 0.18 - 0.21, 0.015, 1)])),
  parts: () => group(piece(slab(0.86, 0.05, 0.6), '#2f5a40', 0.1, -0.3, 0), ...[[-0.1, 0], [0.16, 0.1], [0.38, -0.08]].map(([x, z], i) => piece(slab(0.16, 0.1 + i * 0.03, 0.18), ['#1d1f21', '#b9a24c', '#33383c'][i], x, -0.23, z, 0.5)), piece(tube(0.05, 0.05, 0.2), '#3f6f9a', 0.02, -0.18, -0.2, 0.4),
    ...[0, 1, 2, 3, 4].map((i) => piece(new TorusGeometry(0.27, 0.045, 10, 28).rotateX(PI / 2), i % 2 ? '#c07a3c' : '#a9652f', -0.34, -0.22 + i * 0.085, 0.24, 0.35, 0.4)), piece(ball(0.17), '#d9d3bd', 0.36, 0.22, 0.2, 0.25), piece(tube(0.1, 0.1, 0.16), BRASS, 0.36, 0.02, 0.2, 0.35, 0.4), turned(piece(tube(0.02, 0.02, 0.6), '#a5342b', 0, 0.06, 0.32, 0.5), 0.3, 0, 1.1)),
  stones: () => group(...([[-0.36, -0.18, 0.08, 0.42, '#8d897f', 0.4], [0.34, -0.2, 0.14, 0.38, '#77736b', 1.3], [0, 0.24, 0, 0.36, '#9a958a', 2.2], [0.02, -0.26, 0.42, 0.24, '#6a665f', 0.9]] as const).map(([x, y, z, r, c, a]) => { const g = new SphereGeometry(r, 9, 6).scale(1.12, 0.74, 0.9).toNonIndexed(); g.computeVertexNormals(); return turned(piece(g, c, x, y, z, 0.95), a * 0.3, a, a * 0.2); })),
  pills: () => group(piece(tube(0.34, 0.34, 0.85), '#b8652c', 0, -0.1, 0, 0.3), piece(tube(0.345, 0.345, 0.45), '#d8d2c2', 0, -0.12), piece(tube(0.38, 0.38, 0.24), '#dedacd', 0, 0.44)),
  /** Off the drying rack, and what goes on it. */
  driedFish: () => group(...[-0.17, 0.17].map((x, i) => turned(group(piece(new SphereGeometry(0.5, 20, 12).scale(1.15, 0.1, 0.3), i ? '#a8804f' : '#96703f', 0, 0, 0, 0.8), piece(new ConeGeometry(0.2, 0.3, 4).rotateZ(-PI / 2).scale(1, 0.18, 1), '#7d5c36', -0.66, 0, 0, 0.85), ...[-0.2, 0, 0.2].map((q) => piece(slab(0.014, 0.015, 0.4), '#6a4a2a', q, 0.048, 0, 0.9))), 0, 0.1 - i * 0.25, 0)).map((m, i) => { m.position.z = i ? 0.2 : -0.2; return m; })),
  herbs: () => group(...Array.from({ length: 9 }, (_, i) => { const a = i * 2.4, m = piece(ball(0.3).scale(0.34, 1, 0.1), i % 2 ? '#6f7448' : '#868a58', Math.cos(a) * 0.13, 0.2, Math.sin(a) * 0.13, 0.95); m.rotation.set(Math.sin(a) * 0.3, a, -Math.cos(a) * 0.3); return m; }), piece(tube(0.07, 0.1, 0.5), '#7a6a42', 0, -0.25, 0, 0.95), piece(new TorusGeometry(0.1, 0.03, 6, 18).rotateX(PI / 2), '#b39a6a', 0, -0.1, 0, 0.95)),
  wetRags: () => group(...['#d8d2c2', '#c9c6ba', '#dedacd'].map((c, i) => turned(piece(slab(0.95 - i * 0.12, 0.1, 0.55), c, i * 0.05, i * 0.1 - 0.1, 0, 0.55), 0, i * 0.35, 0))),
  sap: () => group(...lumps(0.3, -0.05, [[7, '#c98a2c', 0.17, 0.8], [5, '#a8641c', 0.12, 0.8]])), pitch: () => group(...lumps(0.28, -0.05, [[6, '#1d1712', 0.2, 0.75], [4, '#2a211a', 0.13, 0.75]])),
  bones: () => group(...[-0.2, 0.02, 0.22].map((x, i) => turned(group(piece(new SphereGeometry(0.5, 12, 8).scale(0.9 - i * 0.12, 0.085, 0.085), '#d8ccb0', 0, 0, 0, 0.8), ...[-1, 1].flatMap((e) => [-0.034, 0.034].map((z) => piece(new SphereGeometry(0.056, 12, 8), '#e2d8c0', e * (0.41 - i * 0.05), 0, z, 0.8)))), 0, 0.5 - i * 0.55, 0)).map((m, i) => (m.position.set(0, i * 0.07 - 0.06, (i - 1) * 0.16), m))),
  roastLeg: () => plate(...[-0.2, 0.02, 0.22].map((x, i) => turned(group(piece(new SphereGeometry(0.24, 18, 10).scale(1.1, 0.16, 0.8), i % 2 ? '#6e4226' : '#7b4b2c', 0, 0, 0, 0.6), piece(new SphereGeometry(0.2, 16, 8).scale(1.1, 0.16, 0.78), '#a5674c', 0, 0.014, 0, 0.55), piece(new SphereGeometry(0.045, 10, 6).scale(1, 0.6, 1), '#d8ccb0', 0.02, 0.035, 0, 0.8)), 0.1, 0.4 * i, 0.2)).map((m, i) => (m.position.set(-0.2 + i * 0.2, 0.02 + i * 0.03, (i - 1) * 0.07), m))),
} satisfies Partial<Record<ItemId, () => Object3D>>;
export const FILES = { raw: 'food/meat', branch: 'items/sticks', log: 'items/logs', fiber: 'items/fiber', bedroll: 'props/bedroll', sleepbag: 'props/bedroll', tarp: 'props/tarp', dried: 'food/jerky', hide: 'items/hide', rawhide: 'items/leather', drywood: 'items/sticks', skillet: 'props/frying_pan', cookpot: 'props/cooking_pot', grate: 'props/campfire_grate', jerky: 'food/jerky', carrot: 'food/carrot', potato: 'food/potato', cooked: 'food/steak', fish: 'food/trout', generator: 'props/generator', gas: 'items/fuel_can', gascan: 'items/fuel_can', grilled: 'food/pike', water: 'items/water_bottle', bandage: 'items/bandage', rough: 'items/bandage_cloth', rope: 'items/rope', rag: 'items/cloth', kit: 'items/medkit', plank: 'props/planks', nails: 'props/nuts_and_bolts', hammer: 'props/hammer' } satisfies Partial<Record<ItemId, string>>;
/** Anything you can carry that has no picture stops the build here. */
const NONE: Record<Exclude<ItemId, 'hare' | /** Off the deer's own model, once the animals are loaded. */ 'antlers' | JointId | keyof typeof LATER | WholeId | HeldId | ModId | keyof typeof BUILT | keyof typeof FILES>, never> = {}; void NONE;

export type Things = Map<ItemId, Object3D>;
/** An animal from the woods that does not move any more: its skin set where its bones are, hanging by its hind feet. */
function hanging(scene: Object3D): Object3D {
  const out = new Group(), v = new Vector3(); scene.updateMatrixWorld(true);
  scene.traverse((o) => {
    if (!(o instanceof SkinnedMesh)) return; o.skeleton.update(); const g = o.geometry.clone(), at = g.getAttribute('position'), pos = new Float32Array(at.count * 3);
    for (let i = 0; i < at.count; i++) { o.getVertexPosition(i, v); v.applyMatrix4(o.matrixWorld).toArray(pos, i * 3); }
    for (const n of ['skinIndex', 'skinWeight']) g.deleteAttribute(n); g.setAttribute('position', new BufferAttribute(pos, 3)); g.computeVertexNormals(); const m = new Mesh(g, o.material); m.castShadow = m.receiveShadow = true; out.add(m);
  });
  const turned = group(out); out.rotation.x = Math.PI / 2; return turned;
}
export async function loadThings(): Promise<Things> {
  const loader = new GLTFLoader(), hare = hanging((await loader.loadAsync(`${import.meta.env.BASE_URL}assets/animals/rabbit.glb`)).scene);
  const pieces = new Map(await Promise.all(JOINT_IDS.map(async (id) => [id, middled((await loader.loadAsync(`${import.meta.env.BASE_URL}assets/${JOINTS[id].file}.glb`)).scene)] as const)));
  return new Map<ItemId, Object3D>([['hare', hare] as [ItemId, Object3D], ...Object.entries(BUILT).map(([id, make]) => [id as ItemId, make()] as [ItemId, Object3D]), ...MOD_IDS.map((id) => [id, loosePart(id)] as [ItemId, Object3D]), ...pieces, ...Object.entries(LATER).map(([id, [of, color]]) => [id as ItemId, tinted(pieces.get(of)!.clone(), color)] as [ItemId, Object3D]), ...await Promise.all(Object.entries(FILES).map(async ([id, f]) => [id as ItemId, (await loader.loadAsync(`${import.meta.env.BASE_URL}assets/${f}.glb`)).scene] as [ItemId, Object3D]))]);
}

/** Lying down, one across the other, true to size (m). */
const lying = (n: number, one: () => Object3D, long: number, size: number, gap: number) => group(...Array.from({ length: n }, (_, i) => { const o = group(one()), g = group(o); o.scale.setScalar(size / long); o.rotation.z = PI / 2; g.rotation.y = 0.5 + (i % 2 ? -0.3 : 0.12) + i * 0.1; g.position.set((i % 2) * 0.004, 0, (i - (n - 1) / 2) * gap); return g; }));
/** What the hand takes where the picture will not do: one or a few where that shows many, and things put together to be carried. Metres, standing the way they are held. */
const HELD: Partial<Record<ItemId, (things: Things) => Object3D>> = {
  rounds: () => lying(3, () => group(...round(0, 0)), 0.9, 0.03, 0.013), shells: () => lying(2, () => group(...shell(0, 0)), 0.89, 0.068, 0.024), riflerounds: () => lying(3, () => group(...longRound(0, 0)), 1.01, 0.072, 0.014),
  nails: () => group(...Array.from({ length: 7 }, (_, i) => { const g = group(piece(tube(0.0017, 0.0017, 0.07), STEEL, 0, 0, 0, 0.4, 0.4), piece(tube(0.0044, 0.0044, 0.0014), STEEL, 0, 0.035, 0, 0.4, 0.4), piece(tube(0.0017, 0.0002, 0.005), STEEL, 0, -0.0375, 0, 0.4, 0.4)); g.rotation.set(0, 0, PI / 2 + (i % 3 - 1) * 0.06); const o = group(g); o.rotation.y = 0.6 + ((i * 37) % 11 - 5) * 0.13 + (i % 2 ? PI : 0); o.position.set(((i * 13) % 7 - 3) * 0.002, 0.003 * (i % 3), (i - 3) * 0.0055); return o; })),
  /** Cooked over a fire: on a stick, and brown. */
  grilled: (things) => { const fish = things.get('grilled')!.clone(); fish.traverse((m) => { if (m instanceof Mesh) { const skin = (m.material as MeshStandardMaterial).clone(); skin.color.multiply(new Color('#ffc185').multiplyScalar(1.9)); skin.roughness = 0.6; m.material = skin; } }); const o = group(fish); fish.position.y = -0.1; o.rotation.z = PI / 2; o.scale.setScalar(0.34); o.position.y = 0.06; return group(o, piece(tube(0.0045, 0.0055, 0.46), '#7a5a3a', 0, -0.03, 0, 0.95)); },
  /** By the shin, the thick end up, and by the hind legs, the rest hanging down. */
  leg: (things) => { const o = things.get('leg')!.clone(); o.rotation.z = -PI / 2; return group(o); }, rabbit: (things) => { const o = things.get('rabbit')!.clone(); o.rotation.z = PI / 2; return group(o); },
  crackers: () => { const o = BUILT.crackers(); o.scale.set(0.72, 1, 0.95); return group(o); },
  bottle: () => { const o = BUILT.bottle(); o.children[2].scale.set(0.96, 0.5, 0.96); o.children[2].position.y = 0.55; o.add(piece(tube(0.095, 0.095, 0.012), '#0d0c0b', 0, 0.584, 0, 0.9)); o.scale.set(0.62, 1, 0.62); return group(o); }, river: () => { const o = BUILT.river(); o.scale.set(0.62, 1, 0.62); return group(o); },
};
/** A model without what is above this height (in its own metres): a bottle without its cap. */
function below(o: Object3D, high: number): Object3D {
  const g = new Group(), v = new Vector3(); o.updateMatrixWorld(true);
  o.traverse((m) => {
    if (!(m instanceof Mesh)) return;
    const from = m.geometry as BufferGeometry, at = from.getAttribute('position'), index = from.index, n = index ? index.count : at.count, keep: number[] = [];
    for (let i = 0; i < n; i += 3) { const all = [0, 1, 2].map((k) => (index ? index.getX(i + k) : i + k)); if (all.reduce((s, q) => s + v.fromBufferAttribute(at, q).applyMatrix4(m.matrixWorld).y, 0) / 3 < high) keep.push(...all); }
    const cut = from.clone(); cut.setIndex(keep); g.add(new Mesh(cut.applyMatrix4(m.matrixWorld), m.material));
  });
  return g;
}
/** The hole in the lid of a drink, and its tab. */
const drunk = (make: () => Object3D, r: number, top: number) => () => group(make(), piece(tube(0.1, 0.1, 0.012).scale(1, 1, 1.35), '#0d0c0b', 0, top, r * 0.52, 0.9), piece(new TorusGeometry(0.055, 0.016, 6, 16).rotateX(PI / 2).scale(1, 1, 1.5), '#c2c0ba', 0, top + 0.012, -r * 0.16, 0.35, 0.3));
/** The same thing as you eat or drink it: open, and out of its box. */
const OPENED: Partial<Record<ItemId, (things: Things) => Object3D>> = {
  water: (things) => group(below(things.get('water')!, 0.2), piece(new LatheGeometry([[0.03, 0.19], [0.025, 0.2], [0.024, 0.212], [0.021, 0.212], [0.021, 0.196]].map(([x, y]) => new Vector2(x, y)), 26), '#b9bcbd', 0.0005, 0, 0, 0.35, 0.4), piece(tube(0.0215, 0.0215, 0.002), '#0d0c0b', 0.0005, 0.198, 0, 0.9)),
  soda: drunk(BUILT.soda, 0.32, 0.592), energyDrink: drunk(BUILT.energyDrink, 0.27, 0.668), beer: drunk(BUILT.beer, 0.32, 0.592),
  beans: () => group(BUILT.can(), piece(tube(0.37, 0.37, 0.02), '#7a3a1c', 0, 0.515, 0, 0.5), ...Array.from({ length: 26 }, (_, i) => { const a = i * 2.4, r = 0.34 * Math.sqrt((i + 0.5) / 26), m = piece(ball(0.055).scale(1.5, 0.8, 1), i % 3 ? '#a4582c' : '#8e4a24', r * Math.cos(a), 0.53, r * Math.sin(a), 0.45); m.rotation.y = i * 1.7; return m; })),
  crackers: () => { const dots = [-0.013, 0, 0.013]; return group(piece(slab(0.052, 0.005, 0.052), '#d8b27a', 0, 0, 0, 0.95), piece(slab(0.047, 0.0056, 0.047), '#e2c28d', 0, 0, 0, 0.95), ...dots.flatMap((x) => dots.map((z) => piece(tube(0.0014, 0.0014, 0.0062), '#8a6238', x, 0, z, 0.95)))); },
  candy: () => { const o = group(piece(slab(0.62, 0.3, 0.13), '#43261a', 0.34, 0, 0, 0.55), piece(slab(0.75, 0.42, 0.15), '#6d3b2b', -0.3), piece(slab(0.4, 0.43, 0.16), '#c09a52', -0.3), piece(slab(0.1, 0.5, 0.05), '#8d5a45', -0.68), piece(slab(0.06, 0.47, 0.19), '#8d5a45', 0.08)); return group(o); },
};
/** Models that are a set lying side by side. */
const SETS: ItemId[] = ['branch'];
/** The longest single piece of a model that is made of several that do not touch. */
function longest(o: Object3D): Object3D {
  let best: Mesh | null = null, most = 0; o.updateMatrixWorld(true);
  o.traverse((m) => {
    if (!(m instanceof Mesh)) return;
    const g = m.geometry as BufferGeometry, at = g.getAttribute('position'), index = g.index, n = index ? index.count : at.count, vertex = (i: number) => (index ? index.getX(i) : i), root = Array.from({ length: at.count }, (_, i) => i), seen = new Map<string, number>();
    const find = (i: number): number => { while (root[i] !== i) i = root[i] = root[root[i]]; return i; }, join = (a: number, b: number) => { root[find(a)] = find(b); };
    for (let i = 0; i < at.count; i++) { const key = `${at.getX(i).toFixed(4)},${at.getY(i).toFixed(4)},${at.getZ(i).toFixed(4)}`, was = seen.get(key); if (was === undefined) seen.set(key, i); else join(i, was); }
    for (let i = 0; i < n; i += 3) { join(vertex(i), vertex(i + 1)); join(vertex(i), vertex(i + 2)); }
    const parts = new Map<number, number[]>(); for (let i = 0; i < n; i++) { const r = find(vertex(i)), all = parts.get(r); if (all) all.push(vertex(i)); else parts.set(r, [vertex(i)]); }
    for (const all of parts.values()) {
      const box = new Box3(), v = new Vector3(); for (const i of all) box.expandByPoint(v.fromBufferAttribute(at, i).applyMatrix4(m.matrixWorld)); const size = box.getSize(v).length(); if (size <= most) continue;
      const one = new Geometry(); for (const [name, a] of Object.entries(g.attributes)) { const out = new Float32Array(all.length * a.itemSize); all.forEach((i, k) => { for (let c = 0; c < a.itemSize; c++) out[k * a.itemSize + c] = a.getComponent(i, c); }); one.setAttribute(name, new BufferAttribute(out, a.itemSize)); }
      most = size; best = new Mesh(one.applyMatrix4(m.matrixWorld), m.material);
    }
  });
  return best ?? o;
}
const singles = new Map<ItemId, Object3D>();
/** This thing as a hand holds it: one stick, not the whole armful. */
export function single(id: ItemId, things: Things): Object3D | undefined {
  let o = singles.get(id); if (o) return o;
  const all = things.get(id); if (!all) return undefined;
  o = HELD[id]?.(things) ?? (SETS.includes(id) ? longest(all) : all); singles.set(id, o); return o;
}
/** What you eat or drink, opened, if it looks any different. */
export const opened = (id: ItemId, things: Things): Object3D | undefined => OPENED[id]?.(things);
