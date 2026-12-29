/** The small pictures in the hotbar: the game's own models, and plain shapes built here for what has no model yet. All taken in one shot while the game loads. */
import { BoxGeometry, CapsuleGeometry, Color, CylinderGeometry, DirectionalLight, Group, HemisphereLight, LatheGeometry, Mesh, MeshStandardNodeMaterial, OrthographicCamera, Box3, Scene, SphereGeometry, Vector2, Vector3, type BufferGeometry, type Object3D, type WebGPURenderer } from 'three/webgpu';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { HELD_IDS, type HeldId } from '../gun/rules';
import type { ItemId } from '../loot/loot';
import { snap } from './snap';

const piece = (g: BufferGeometry, color: string, x = 0, y = 0, z = 0, rough = 0.7, metal = 0) => { const m = new Mesh(g, new MeshStandardNodeMaterial({ color: new Color(color).multiplyScalar(0.42), roughness: rough, metalness: metal })); m.position.set(x, y, z); return m; };
const group = (...all: Object3D[]) => { const g = new Group(); g.add(...all); return g; };
const tube = (r0: number, r1: number, h: number) => new CylinderGeometry(r0, r1, h, 28), ball = (r: number) => new SphereGeometry(r, 20, 14), slab = (w: number, h: number, d: number) => new BoxGeometry(w, h, d);
const can = (r: number, h: number, label: string, band: string) => group(piece(tube(r, r, h), '#a3a19b', 0, 0, 0, 0.4, 0.3), piece(tube(r * 1.01, r * 1.01, h * 0.78), label), piece(tube(r * 1.02, r * 1.02, h * 0.18), band, 0, h * 0.08), piece(tube(r * 0.93, r * 0.93, h * 0.02), '#c2c0ba', 0, h * 0.505, 0, 0.35, 0.3));
/** Leaves, as short blades from one spot. */
const leaves = (n: number, long: number, color: string, y: number) => Array.from({ length: n }, (_, i) => { const m = piece(new CapsuleGeometry(long * 0.1, long, 3, 8), color, 0, y), a = (i / n) * Math.PI * 2; m.geometry.translate(0, long / 2, 0); m.rotation.set(0.75 * Math.cos(a), 0, 0.75 * Math.sin(a)); return m; });
const BUILT: Partial<Record<ItemId, () => Object3D>> = {
  beans: () => can(0.4, 1.05, '#7b3a2c', '#c9b98d'), soda: () => can(0.32, 1.15, '#4b6a72', '#c7c3b4'),
  water: () => group(piece(tube(0.3, 0.3, 0.95), '#9db7bd', 0, -0.1, 0, 0.2), piece(tube(0.305, 0.305, 0.34), '#5f7f8c', 0, -0.05), piece(tube(0.11, 0.3, 0.25), '#a9c0c5', 0, 0.5, 0, 0.2), piece(tube(0.12, 0.12, 0.13), '#d9d6cc', 0, 0.68)),
  candy: () => group(piece(slab(1.3, 0.42, 0.14), '#6d3b2b'), piece(slab(0.7, 0.43, 0.15), '#c09a52'), piece(slab(0.1, 0.5, 0.05), '#8d5a45', -0.68), piece(slab(0.1, 0.5, 0.05), '#8d5a45', 0.68)),
  crackers: () => group(piece(slab(0.8, 1.15, 0.32), '#a8803f'), piece(slab(0.81, 0.4, 0.33), '#7a2f28', 0, 0.2), piece(tube(0.22, 0.22, 0.03).rotateX(Math.PI / 2), '#dbc28d', 0, -0.25, 0.17)),
  tomato: () => group(piece(ball(0.5).scale(1.08, 0.88, 1.08), '#a5382a', 0, 0, 0, 0.4), ...leaves(5, 0.2, '#5a6e3a', 0.4)),
  onion: () => group(piece(ball(0.5).scale(1, 0.92, 1), '#b98a55', 0, 0, 0, 0.5), piece(tube(0.03, 0.16, 0.4), '#c8a777', 0, 0.55)),
  lettuce: () => group(...Array.from({ length: 16 }, (_, i) => { const m = piece(ball(0.42).scale(0.75, 1, 0.16), i % 3 ? '#8aa055' : '#a9b878', 0, 0, 0, 0.9), a = i * 2.4, open = 0.12 + i * 0.05; m.geometry.translate(0, 0.32, 0); m.rotation.set(open, a, 0, 'YXZ'); return m; })),
  strawberry: () => group(piece(new LatheGeometry([[0, -0.62], [0.12, -0.56], [0.3, -0.25], [0.43, 0.1], [0.42, 0.28], [0.28, 0.42], [0, 0.45]].map(([x, y]) => new Vector2(x, y)), 24), '#a8322d', 0, 0, 0, 0.45), ...leaves(7, 0.24, '#5f7a3c', 0.4)),
  corn: () => group(piece(new CapsuleGeometry(0.22, 0.95, 6, 20), '#cda640', 0, 0.12), ...[0, 2.1, 4.2].map((a) => { const m = piece(ball(0.5).scale(0.3, 1.1, 0.12), '#7d8c4a', Math.sin(a) * 0.2, -0.28, Math.cos(a) * 0.2); m.rotation.y = a; return m; })),
  bandage: () => { const g = group(piece(tube(0.36, 0.36, 0.8), '#cfc4ab', 0, 0, 0, 0.95), piece(tube(0.12, 0.12, 0.81), '#8f8571'), piece(slab(0.45, 0.8, 0.04), '#d8ceb6', 0.22, 0, 0.35, 0.95)); g.rotation.z = 1.1; return g; },
  pills: () => group(piece(tube(0.34, 0.34, 0.85), '#b8652c', 0, -0.1, 0, 0.3), piece(tube(0.345, 0.345, 0.45), '#d8d2c2', 0, -0.12), piece(tube(0.38, 0.38, 0.24), '#dedacd', 0, 0.44)),
  kit: () => group(piece(slab(1.25, 0.85, 0.42), '#4f6b52'), piece(slab(0.16, 0.46, 0.44), '#ddd8c9'), piece(slab(0.46, 0.16, 0.44), '#ddd8c9'), piece(slab(0.4, 0.07, 0.12), '#33413a', 0, 0.5)),
};
const FILES: Partial<Record<ItemId, string>> = { jerky: 'jerky', carrot: 'carrot', potato: 'potato', cooked: 'steak' };
const WIDE = 6, CELL = 160;

export type Thumbs = { /** The CSS to show this one, or null if there is no picture. */ css(id: HeldId | ItemId): string | null };
export async function createThumbs(renderer: WebGPURenderer, held: Record<HeldId, Object3D>): Promise<Thumbs> {
  const loader = new GLTFLoader(), scene = new Scene(), all: [HeldId | ItemId, Object3D][] = [];
  for (const id of HELD_IDS) { // they point down -z: turned to point right, tip up
    const o = held[id].clone(), turned = group(o); o.visible = true; o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); turned.rotation.y = -Math.PI / 2 + 0.25;
    const up = group(turned); up.rotation.z = id === 'pistol' ? 0.12 : id === 'shotgun' ? 0.5 : -0.1; all.push([id, up]);
  }
  for (const [id, make] of Object.entries(BUILT)) { const o = make(), lean = group(o); lean.rotation.set(0.42, -0.4, id === 'corn' || id === 'candy' ? 0.5 : 0); all.push([id as ItemId, lean]); }
  all.push(...await Promise.all(Object.entries(FILES).map(async ([id, f]) => { const { scene: o } = await loader.loadAsync(`${import.meta.env.BASE_URL}assets/food/${f}.glb`), lean = group(o); lean.rotation.set(0.7, 0.5, 0.2); return [id as ItemId, lean] as [ItemId, Object3D]; })));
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
