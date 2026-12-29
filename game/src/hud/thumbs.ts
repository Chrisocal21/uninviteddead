/** The small pictures in the hotbar: the game's own models, and plain shapes built here for what has no model yet. All taken in one shot while the game loads. */
import { BoxGeometry, CapsuleGeometry, Color, CylinderGeometry, DirectionalLight, Group, HemisphereLight, LatheGeometry, Mesh, MeshStandardNodeMaterial, OrthographicCamera, Box3, Scene, SphereGeometry, TorusGeometry, Vector2, Vector3, type BufferGeometry, type Object3D, type WebGPURenderer } from 'three/webgpu';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { HELD_IDS, type HeldId } from '../gun/rules';
import type { PartId } from '../car/parts';
import { partMesh } from '../car/partsView';
import type { ItemId } from '../loot/loot';
import { snap } from './snap';

const paints = new Map<string, MeshStandardNodeMaterial>();
const paint = (color: string, rough: number, metal: number) => { const key = `${color},${rough},${metal}`; let m = paints.get(key); if (!m) paints.set(key, (m = new MeshStandardNodeMaterial({ color: new Color(color).multiplyScalar(0.42), roughness: rough, metalness: metal }))); return m; };
const piece = (g: BufferGeometry, color: string, x = 0, y = 0, z = 0, rough = 0.7, metal = 0) => { const m = new Mesh(g, paint(color, rough, metal)); m.position.set(x, y, z); return m; };
const turned = <T extends Object3D>(o: T, x: number, y = 0, z = 0) => { o.rotation.set(x, y, z); return o; }, BRASS = '#c9a04a', STEEL = '#9da1a3', GRIP = '#4a3426';
const group = (...all: Object3D[]) => { const g = new Group(); g.add(...all); return g; };
const tube = (r0: number, r1: number, h: number) => new CylinderGeometry(r0, r1, h, 28), ball = (r: number) => new SphereGeometry(r, 20, 14), slab = (w: number, h: number, d: number) => new BoxGeometry(w, h, d);
const can = (r: number, h: number, label: string, band: string) => group(piece(tube(r, r, h), '#a3a19b', 0, 0, 0, 0.4, 0.3), piece(tube(r * 1.01, r * 1.01, h * 0.78), label), piece(tube(r * 1.02, r * 1.02, h * 0.18), band, 0, h * 0.08), piece(tube(r * 0.93, r * 0.93, h * 0.02), '#c2c0ba', 0, h * 0.505, 0, 0.35, 0.3));
/** Leaves, as short blades from one spot. */
const leaves = (n: number, long: number, color: string, y: number) => Array.from({ length: n }, (_, i) => { const m = piece(new CapsuleGeometry(long * 0.1, long, 3, 8), color, 0, y), a = (i / n) * Math.PI * 2; m.geometry.translate(0, long / 2, 0); m.rotation.set(0.75 * Math.cos(a), 0, 0.75 * Math.sin(a)); return m; });
const round = (x: number, z: number) => [piece(tube(0.1, 0.1, 0.5), BRASS, x, 0, z, 0.35, 0.4), piece(tube(0.108, 0.108, 0.04), BRASS, x, -0.26, z, 0.35, 0.4), piece(new CapsuleGeometry(0.088, 0.12, 6, 16), '#b06a45', x, 0.27, z, 0.4, 0.3)];
const shell = (x: number, z: number) => [piece(tube(0.15, 0.15, 0.62), '#a5342b', x, 0.12, z, 0.5), piece(tube(0.155, 0.155, 0.24), BRASS, x, -0.28, z, 0.35, 0.4), piece(tube(0.17, 0.17, 0.04), BRASS, x, -0.41, z, 0.35, 0.4), piece(tube(0.11, 0.15, 0.03), '#7d251f', x, 0.44, z)];
/** A paper packet with what grows from it on the front. */
const packet = (color: string, band: string, shape: () => BufferGeometry = () => ball(0.23), green = 3) => () => group(piece(slab(0.82, 1.15, 0.09), '#d9cfb4'), piece(slab(0.83, 0.2, 0.1), band, 0, 0.4), piece(slab(0.83, 0.05, 0.1), band, 0, -0.46), piece(shape().scale(1, 1, 0.3), color, 0, -0.1, 0.05), ...leaves(green, 0.16, '#5f7a3c', 0.13).map((l) => { l.position.z = 0.06; l.scale.z = 0.4; return l; }));
const top = (color: string, dark: string, long: number) => [piece(slab(0.78, long, 0.2), color, 0, -long / 2 + 0.5), ...[-1, 1].flatMap((s) => [turned(piece(slab(0.25, 0.78, 0.18), color, s * 0.52, 0.16), 0, 0, s * 0.42), turned(piece(slab(0.26, 0.09, 0.19), dark, s * 0.67, -0.17), 0, 0, s * 0.42), turned(piece(slab(0.26, 0.09, 0.22), dark, s * 0.13, 0.5, 0.02), 0, 0, s * 0.5)])];
/** A part for the truck, off the truck. */
const bolted = (id: PartId) => { const steel = new MeshStandardNodeMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.2 }); return turned(partMesh(id, steel), id === 'hoodrack' || id === 'roofrack' ? 0.35 : 0); };
const long = (o: Object3D, tilt: number) => turned(o, 0, 0, tilt);
const BUILT = {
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
  screwdriver: () => long(group(piece(new CapsuleGeometry(0.13, 0.4, 6, 8), '#b07a26', 0, -0.5, 0, 0.4), piece(tube(0.07, 0.1, 0.1), '#2e2a28', 0, -0.2), piece(tube(0.04, 0.04, 0.85), STEEL, 0, 0.25, 0, 0.35, 0.4), piece(slab(0.1, 0.12, 0.025), STEEL, 0, 0.7, 0, 0.35, 0.4)), -0.75),
  revolver: () => group(piece(tube(0.065, 0.065, 0.85).rotateZ(Math.PI / 2), '#5b5f63', 0.5, 0.17, 0, 0.4, 0.4), piece(slab(0.42, 0.34, 0.12), '#5b5f63', -0.08, 0.08, 0, 0.4, 0.4), piece(tube(0.17, 0.17, 0.3).rotateZ(Math.PI / 2), '#73787c', -0.06, 0.1, 0, 0.35, 0.4), piece(slab(0.03, 0.07, 0.03), '#5b5f63', 0.88, 0.26), turned(piece(slab(0.22, 0.52, 0.14), GRIP, -0.38, -0.25), 0, 0, -0.35), turned(piece(slab(0.06, 0.16, 0.06), '#5b5f63', -0.33, 0.3), 0, 0, 0.5), piece(new TorusGeometry(0.1, 0.02, 8, 20), '#5b5f63', -0.06, -0.15)),
  target: () => group(piece(slab(1.05, 0.13, 0.12), '#4d5154', 0.32, 0.2, 0, 0.4, 0.4), piece(slab(0.62, 0.17, 0.13), '#5f6468', -0.02, 0.07, 0, 0.4, 0.4), piece(slab(0.03, 0.08, 0.03), '#4d5154', 0.8, 0.3), turned(piece(slab(0.25, 0.6, 0.15), GRIP, -0.27, -0.27), 0, 0, -0.28), piece(new TorusGeometry(0.1, 0.02, 8, 20), '#4d5154', 0.02, -0.1)),
  bullbar: () => bolted('bullbar'), rambar: () => bolted('rambar'), hoodrack: () => bolted('hoodrack'), roofrack: () => bolted('roofrack'),
  beans: () => can(0.4, 1.05, '#7b3a2c', '#c9b98d'), soda: () => can(0.32, 1.15, '#4b6a72', '#c7c3b4'), can: () => group(piece(new CylinderGeometry(0.4, 0.4, 1.05, 28, 1, true), '#a3a19b', 0, 0, 0, 0.4, 0.3), piece(tube(0.404, 0.404, 0.7), '#7b3a2c'), piece(tube(0.37, 0.37, 0.02), '#2b2a28', 0, 0.5), piece(tube(0.38, 0.38, 0.03).rotateX(1.25), '#c2c0ba', 0, 0.86, -0.34, 0.35, 0.3)), beer: () => can(0.32, 1.15, '#b98b3a', '#ece2c6'),
  candy: () => group(piece(slab(1.3, 0.42, 0.14), '#6d3b2b'), piece(slab(0.7, 0.43, 0.15), '#c09a52'), piece(slab(0.1, 0.5, 0.05), '#8d5a45', -0.68), piece(slab(0.1, 0.5, 0.05), '#8d5a45', 0.68)),
  crackers: () => group(piece(slab(0.8, 1.15, 0.32), '#a8803f'), piece(slab(0.81, 0.4, 0.33), '#7a2f28', 0, 0.2), piece(tube(0.22, 0.22, 0.03).rotateX(Math.PI / 2), '#dbc28d', 0, -0.25, 0.17)),
  tomato: () => group(piece(ball(0.5).scale(1.08, 0.88, 1.08), '#a5382a', 0, 0, 0, 0.4), ...leaves(5, 0.2, '#5a6e3a', 0.4)),
  onion: () => group(piece(ball(0.5).scale(1, 0.92, 1), '#b98a55', 0, 0, 0, 0.5), piece(tube(0.03, 0.16, 0.4), '#c8a777', 0, 0.55)),
  lettuce: () => group(...Array.from({ length: 16 }, (_, i) => { const m = piece(ball(0.42).scale(0.75, 1, 0.16), i % 3 ? '#8aa055' : '#a9b878', 0, 0, 0, 0.9), a = i * 2.4, open = 0.12 + i * 0.05; m.geometry.translate(0, 0.32, 0); m.rotation.set(open, a, 0, 'YXZ'); return m; })),
  strawberry: () => group(piece(new LatheGeometry([[0, -0.62], [0.12, -0.56], [0.3, -0.25], [0.43, 0.1], [0.42, 0.28], [0.28, 0.42], [0, 0.45]].map(([x, y]) => new Vector2(x, y)), 24), '#a8322d', 0, 0, 0, 0.45), ...leaves(7, 0.24, '#5f7a3c', 0.4)),
  corn: () => group(piece(new CapsuleGeometry(0.22, 0.95, 6, 20), '#cda640', 0, 0.12), ...[0, 2.1, 4.2].map((a) => { const m = piece(ball(0.5).scale(0.3, 1.1, 0.12), '#7d8c4a', Math.sin(a) * 0.2, -0.28, Math.cos(a) * 0.2); m.rotation.y = a; return m; })),
  pills: () => group(piece(tube(0.34, 0.34, 0.85), '#b8652c', 0, -0.1, 0, 0.3), piece(tube(0.345, 0.345, 0.45), '#d8d2c2', 0, -0.12), piece(tube(0.38, 0.38, 0.24), '#dedacd', 0, 0.44)),
} satisfies Partial<Record<ItemId, () => Object3D>>;
const FILES = { raw: 'food/meat', branch: 'items/sticks', fiber: 'items/fiber', bedroll: 'props/bedroll', jerky: 'food/jerky', carrot: 'food/carrot', potato: 'food/potato', cooked: 'food/steak', water: 'items/water_bottle', bandage: 'items/bandage_cloth', kit: 'items/medkit', plank: 'props/planks', nails: 'props/nuts_and_bolts', hammer: 'props/hammer' } satisfies Partial<Record<ItemId, string>>;
/** Anything you can carry that has no picture stops the build here. */
const NONE: Record<Exclude<ItemId, HeldId | keyof typeof BUILT | keyof typeof FILES>, never> = {}; void NONE;
const WIDE = 6, CELL = 160;

export type Thumbs = { /** The CSS to show this one, or null if there is no picture. */ css(id: HeldId | ItemId): string | null };
export async function createThumbs(renderer: WebGPURenderer, held: Record<HeldId, Object3D>): Promise<Thumbs> {
  const loader = new GLTFLoader(), scene = new Scene(), all: [HeldId | ItemId, Object3D][] = [];
  for (const id of HELD_IDS) { // they point down -z: turned to point right, tip up
    const o = held[id].clone(), side = group(o); o.visible = true; o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); side.rotation.y = -Math.PI / 2 + 0.25;
    const up = group(side); up.rotation.z = id === 'pistol' ? 0.12 : id === 'shotgun' ? 0.5 : -0.1; all.push([id, up]);
  }
  for (const [id, make] of Object.entries(BUILT)) { const o = make(), lean = group(o); lean.rotation.set(0.42, -0.4, id === 'corn' || id === 'candy' ? 0.5 : 0); all.push([id as ItemId, lean]); }
  all.push(...await Promise.all(Object.entries(FILES).map(async ([id, f]) => { const { scene: o } = await loader.loadAsync(`${import.meta.env.BASE_URL}assets/${f}.glb`), lean = group(o); if (f.startsWith('food')) lean.rotation.set(0.7, 0.5, 0.2); else lean.rotation.set(0.35, -0.45, 0); return [id as ItemId, lean] as [ItemId, Object3D]; })));
  const rows = Math.ceil(all.length / WIDE), box = new Box3(), size = new Vector3(), mid = new Vector3(), v = new Vector3();
  all.forEach(([, o], i) => { // each to fill its square
    const cell = new Group(); cell.add(o); cell.updateMatrixWorld(true);
    box.makeEmpty(); o.traverseVisible((m) => { const p = (m as Mesh).isMesh && (m as Mesh).geometry.getAttribute('position'); if (p) for (let k = 0; k < p.count; k++) box.expandByPoint(v.fromBufferAttribute(p, k).applyMatrix4(m.matrixWorld)); });
    box.getSize(size); box.getCenter(mid);
    const k = 0.94 / Math.max(size.x, size.y, 1e-6);
    cell.scale.setScalar(k); cell.position.set((i % WIDE) + 0.5 - mid.x * k, rows - 0.5 - Math.floor(i / WIDE) - mid.y * k, -mid.z * k);
    scene.add(cell);
  });
  const key = new DirectionalLight('#fff1dc', 6), rim = new DirectionalLight('#c4d6e6', 4), front = new DirectionalLight('#ffffff', 2);
  key.position.set(-3, 5, 4); rim.position.set(4, 2, -1); front.position.set(0, 0.5, 5);
  scene.add(key, rim, front, new HemisphereLight('#dfe6ea', '#6a6154', 2.2));
  const camera = new OrthographicCamera(0, WIDE, rows, 0, 0.1, 20); camera.position.z = 10; camera.updateMatrixWorld();
  const [shot] = await snap(renderer, scene, [camera], WIDE * CELL, rows * CELL), sheet = document.createElement('canvas');
  sheet.width = shot.width; sheet.height = shot.height; sheet.getContext('2d')!.putImageData(shot, 0, 0);
  const url = URL.createObjectURL(await new Promise<Blob>((ok, no) => sheet.toBlob((b) => (b ? ok(b) : no(new Error('hotbar pictures'))))));
  const where = new Map(all.map(([id], i) => [id, `url(${url}) ${((i % WIDE) / (WIDE - 1)) * 100}% ${(Math.floor(i / WIDE) / Math.max(1, rows - 1)) * 100}% / ${WIDE * 100}% ${rows * 100}%`]));
  return { css: (id) => where.get(id) ?? null };
}
