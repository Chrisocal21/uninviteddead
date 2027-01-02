/** The small pictures in the hotbar and the pack, all taken in one shot while the game loads. Nothing waits for it but the end of the loading. */
import { Box3, DirectionalLight, Group, HemisphereLight, OrthographicCamera, Scene, Vector3, type Mesh, type Object3D, type WebGPURenderer } from 'three/webgpu';
import { HELD_IDS, type HeldId } from '../gun/rules';
import type { ItemId } from '../loot/loot';
import { snap } from './snap';
import { FILES, group, type Things } from './things';

const WIDE = 6, CELL = 160;
/** The CSS that shows each of these. */
export type Sheet<K> = Map<K, string>;

export type Thumbs = { /** All of the first ones are there. */ ready: Promise<void>; /** The CSS to show this one, or null if there is no picture. `mix`: how it was made, if that shows (`camp/mix.ts`). */ css(id: HeldId | ItemId, mix?: string): string | null };
/** `late`: how something looks that has no picture yet. Its picture is taken the first time somebody asks for it, and is there a moment later. */
export function createThumbs(renderer: WebGPURenderer, held: Record<HeldId, Object3D>, things: Things, late: (id: HeldId | ItemId, mix?: string) => Object3D | null = () => null): Thumbs {
  const scene = new Scene(), all: [HeldId | ItemId, Object3D][] = [];
  for (const id of HELD_IDS) { // they point down -z: turned to point right, tip up
    const o = held[id].clone(), side = group(o); o.visible = true; o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); side.rotation.y = -Math.PI / 2 + 0.25;
    const up = group(side); up.rotation.z = id === 'pistol' ? 0.12 : id === 'shotgun' ? 0.3 : id === 'pump' || id === 'rifle' ? 0.72 /* long and thin: corner to corner */ : -0.1; all.push([id, up]);
  }
  for (const [id, thing] of things) {
    const o = thing.clone(), lean = group(o), file = (FILES as Partial<Record<ItemId, string>>)[id];
    if (!file) lean.rotation.set(0.42, -0.4, id === 'corn' || id === 'candy' ? 0.5 : 0); else if (file.startsWith('food')) lean.rotation.set(0.7, 0.5, 0.2); else lean.rotation.set(0.35, -0.45, 0);
    all.push([id, lean]);
  }
  const where: Sheet<HeldId | ItemId> = new Map(), asked = new Set(all.map(([id]) => id)), ready = sheet_(renderer, scene, all).then((got) => { for (const [id, css] of got) where.set(id, css); });
  const ask = (id: HeldId | ItemId) => { if (asked.has(id)) return; asked.add(id); const o = late(id); if (o) void takePictures(renderer, [[id, o]]).then((got) => { where.set(id, got.get(id)!); }, (e: unknown) => console.error(e)); };
  /** The ones that were made in their own way. Until the picture is there, and if it looks as always, the usual one. */
  const own = new Map<string, string | null>(), made = (id: HeldId | ItemId, mix: string): string | null => { const key = `${id} ${mix}`, have = own.get(key); if (have !== undefined) return have; own.set(key, null); const o = late(id, mix); if (o) { const lean = group(o); lean.rotation.set(0.42, -0.4, 0); void takePictures(renderer, [[key, lean]]).then((got) => { own.set(key, got.get(key)!); }, (e: unknown) => console.error(e)); } return null; };
  return { ready, css: (id, mix) => { const mine = mix ? made(id, mix) : null; if (mine) return mine; const have = where.get(id); if (have === undefined) ask(id); return have ?? null; } };
}
/** Many small things, each to fill its square, in one picture. */
export const takePictures = <K>(renderer: WebGPURenderer, all: [K, Object3D][]): Promise<Sheet<K>> => sheet_(renderer, new Scene(), all);
async function sheet_<K>(renderer: WebGPURenderer, scene: Scene, all: [K, Object3D][]): Promise<Sheet<K>> {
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
  // other pictures are taken at the same time while the game loads, and now and then one of these stays empty: then it is taken again
  let shot!: ImageData; const empty = () => all.some((_, i) => { const x0 = (i % WIDE) * CELL, y0 = Math.floor(i / WIDE) * CELL; for (let y = 2; y < CELL; y += 4) for (let x = 2; x < CELL; x += 4) if (shot.data[((y0 + y) * shot.width + x0 + x) * 4 + 3] > 8) return false; return true; });
  for (let go = 0; go < 4; go++) { if (go) await new Promise((r) => setTimeout(r, 400 * go)); [shot] = await snap(renderer, scene, [camera], WIDE * CELL, rows * CELL); if (!empty()) break; }
  const sheet = document.createElement('canvas');
  sheet.width = shot.width; sheet.height = shot.height; sheet.getContext('2d')!.putImageData(shot, 0, 0);
  const url = URL.createObjectURL(await new Promise<Blob>((ok, no) => sheet.toBlob((b) => (b ? ok(b) : no(new Error('hotbar pictures'))))));
  return new Map(all.map(([id], i) => [id, `url(${url}) ${((i % WIDE) / (WIDE - 1)) * 100}% ${(Math.floor(i / WIDE) / Math.max(1, rows - 1)) * 100}% / ${WIDE * 100}% ${rows * 100}%`]));
}
