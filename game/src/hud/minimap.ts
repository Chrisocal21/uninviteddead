/**
 * The round map: the real land, water, trees, roads and roofs as a small model, seen slanted from the south. The model is from Open Most
 * Days (`game/src/map/model.ts`). It is photographed once while the game loads, so the round map costs one small 2D picture. The map you open draws the model itself (`menu/model.ts`).
 */
import {
  BufferAttribute, BufferGeometry, CanvasTexture, Color, ConeGeometry, DirectionalLight, HemisphereLight, IcosahedronGeometry, InstancedMesh, Matrix4, Mesh, MeshLambertNodeMaterial, OrthographicCamera,
  Quaternion, SRGBColorSpace, Scene, Vector3, type Object3D,
} from 'three/webgpu';
import type { Landscape } from '../land';
import { letGo } from '../land/render/handed';
import { inPieces } from '../land/render/parts';
import { PLANT_KINDS, TREE_KINDS } from '../land/plants/species';
import { INSTANCE_STRIDE, type Pt } from '../land/valley/types';
import { LAYERS, pictureAt } from '../world/kit';
import { ACROSS, TILT, onMap } from './rules';
import { dull } from './rows';
import { snap } from './snap';

/** Pixels to a metre in the picture, and how wide each piece of it is (px). */
const FINE = 1.6, PIECE = 1280;
const NIGHT = '#141b1c';

type RGB = [number, number, number];
const GRASS: RGB = [98, 104, 66], WOODS: RGB = [50, 61, 41], ROCK: RGB = [112, 107, 98], SAND: RGB = [148, 137, 112], TALL: RGB = [128, 118, 76], SHALLOW: RGB = [74, 104, 108], DEEP: RGB = [38, 66, 74];
/** One flat color for each building picture. */
const FLAT: Record<(typeof LAYERS)[number], string> = {
  goods1: '#a09684', goods2: '#a09684', brick: '#7d5548', paintbrick: '#bdb8ae', concrete: '#96928a', stucco: '#bdb8ae', siding: '#b3ab9b', cedar: '#80604a', shakes: '#7d7060', planks: '#806b54', boards: '#bdb8ae', tin: '#8a8078', steel: '#b8b6b0', block: '#bdb8ae', stone: '#a09b90', seam: '#bdb8ae', shutter: '#b8b6b0',
  shingles: '#6f6d69', shingle: '#6a6259', bitumen: '#6b6966', paint: '#c2bbab', wood: '#77624c', plywood: '#a08a6c', plain: '#aaa498', panel: '#7a5a40', floor: '#7a5e46', checker: '#8a8780', tile: '#bdb8ae', lino: '#94805f', carpet: '#bdb8ae', ceiling: '#bdb8ae', cloth: '#bdb8ae', leather: '#bdb8ae',
  signs1: '#8a7a66', signs2: '#8a7a66', signs3: '#8a7a66', signs4: '#8a7a66', boards_: '#a89a80', papers: '#b3a88c', paper1: '#aaa498', paper2: '#aaa498', paper3: '#8f7a64',
};
const mix = (a: RGB, b: RGB, k: number): RGB => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const clamp = (v: number) => Math.min(1, Math.max(0, v));

/** The land seen from straight above, painted: ground and water first, then the roads and sidewalks. */
function paint({ valley, layout }: Landscape): HTMLCanvasElement {
  const SIZE = layout.size, HALF = SIZE / 2, PAINT = SIZE * FINE, n = SIZE / 2, small = new OffscreenCanvas(n, n), s = small.getContext('2d')!, img = s.createImageData(n, n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const x = ((i + 0.5) / n) * SIZE - HALF, z = ((j + 0.5) / n) * SIZE - HALF, b = valley.biomeAt(x, z), wet = valley.waterDepthAt(x, z);
    let c = mix(mix(GRASS, TALL, clamp(valley.coverAt(x, z)) * 0.6), WOODS, clamp(b.forest * 1.1));
    c = mix(mix(c, ROCK, clamp(b.rock)), SAND, clamp(b.beach));
    if (wet > 0.02) c = mix(SHALLOW, DEEP, clamp(wet / 3));
    const speck = 0.93 + (((Math.imul(i, 73856093) ^ Math.imul(j, 19349663)) >>> 8) % 100) / 700, at = (j * n + i) * 4;
    img.data[at] = c[0] * speck; img.data[at + 1] = c[1] * speck; img.data[at + 2] = c[2] * speck; img.data[at + 3] = 255;
  }
  s.putImageData(img, 0, 0);
  const out = document.createElement('canvas'); out.width = out.height = PAINT;
  const g = out.getContext('2d')!;
  g.imageSmoothingQuality = 'high';
  g.drawImage(small, 0, 0, PAINT, PAINT);
  g.scale(PAINT / SIZE, PAINT / SIZE); g.translate(HALF, HALF);
  g.lineJoin = g.lineCap = 'round';
  const trace = (p: readonly Pt[]) => { g.beginPath(); p.forEach((q, i) => (i ? g.lineTo(q.x, q.z) : g.moveTo(q.x, q.z))); };
  g.fillStyle = g.strokeStyle = '#928d82';
  for (const w of layout.walks ?? []) if (w.drawn !== 'no') { trace(w.points); g.lineWidth = w.half * 2; if (w.solid) { g.closePath(); g.fill(); } g.stroke(); }
  const LOOK = { track: ['#5b4d38', '#7a694f'], gravel: ['#66604f', '#8a8271'], paved: ['#3c3b39', '#5d5c59'] } as const;
  for (const kind of ['track', 'gravel', 'paved'] as const) for (const part of [0, 1]) for (const r of [...(layout.roads ?? []), ...(layout.mapped ?? [])]) if (r.kind === kind) { trace(r.points); g.strokeStyle = LOOK[kind][part]; g.lineWidth = r.half * 2 + (part ? 0 : 1.6); g.stroke(); }
  g.strokeStyle = '#a08a4c'; g.lineWidth = 0.7;
  for (const r of layout.roads ?? []) if (r.paint) { trace(r.points); g.stroke(); }
  return out;
}

/** The land's surface: water lies flat at its own level. */
const surface = ({ valley }: Landscape, x: number, z: number) => { const h = valley.heightAt(x, z), level = valley.waterLevelAt(x, z); return level === level ? Math.max(h, level) : h; };

function ground(o: Landscape): { mesh: Mesh; high: number; low: number } {
  const SIZE = o.layout.size, HALF = SIZE / 2, CELLS = SIZE / 4, n = CELLS + 1, pos = new Float32Array(n * n * 3), uv = new Float32Array(n * n * 2), idx = new Uint32Array(CELLS * CELLS * 6);
  let k = 0, high = -Infinity, low = Infinity;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const v = j * n + i, x = (i / CELLS) * SIZE - HALF, z = (j / CELLS) * SIZE - HALF, y = surface(o, x, z);
    high = Math.max(high, y); low = Math.min(low, y);
    pos[v * 3] = x; pos[v * 3 + 1] = y; pos[v * 3 + 2] = z; uv[v * 2] = i / CELLS; uv[v * 2 + 1] = j / CELLS;
    if (i < CELLS && j < CELLS) for (const p of [v, v + n, v + 1, v + 1, v + n, v + n + 1]) idx[k++] = p;
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(pos, 3)); g.setAttribute('uv', new BufferAttribute(uv, 2)); g.setIndex(new BufferAttribute(idx, 1));
  g.computeVertexNormals();
  const seen = paint(o), map = new CanvasTexture(seen); map.onUpdate = () => { map.onUpdate = null; seen.width = seen.height = 1; }; /* the graphics chip has it now: 77 MB less on the page */ map.flipY = false; map.colorSpace = SRGBColorSpace; map.anisotropy = 4;
  const mesh = new Mesh(g, new MeshLambertNodeMaterial({ map })); mesh.receiveShadow = true;
  return { mesh, high, low };
}

/** Every tree is where it really is: one plain shape for the evergreens and one for the rest. */
function trees({ data, valley }: Landscape): InstancedMesh[] {
  const evergreen: number[] = [], leafy: number[] = [], kinds = TREE_KINDS.map((k) => PLANT_KINDS.indexOf(k)), models = data.plantModels, per = models.length / PLANT_KINDS.length;
  for (const t of data.tiles) t.plants.kind.forEach((kind, i) => {
    const at = i * INSTANCE_STRIDE, d = t.plants.data;
    if (!kinds.includes(kind) || d[at + 1] < valley.heightAt(d[at], d[at + 2]) - 20) return; // cleared trees are kept far under the ground
    (PLANT_KINDS[kind] === 'pine' || PLANT_KINDS[kind] === 'spruce' ? evergreen : leafy).push(d[at], d[at + 1], d[at + 2], models[kind * per + t.plants.variant[i]].height * d[at + 4]);
  });
  const cone = new ConeGeometry(0.17, 1, 7, 1, true).translate(0, 0.5, 0), ball = new IcosahedronGeometry(0.3, 0).scale(1, 1.2, 1).translate(0, 0.6, 0);
  const m = new Matrix4(), q = new Quaternion(), p = new Vector3(), s = new Vector3(), c = new Color(), up = new Vector3(0, 1, 0);
  return ([[evergreen, cone, '#4b5b3e', '#33452f'], [leafy, ball, '#76793f', '#545f36']] as const).map(([list, shape, a, b]) => {
    const n = list.length / 4, mesh = new InstancedMesh(shape, new MeshLambertNodeMaterial({ flatShading: true }), n), from = new Color(a), to = new Color(b);
    for (let i = 0; i < n; i++) {
      const at = i * 4;
      mesh.setMatrixAt(i, m.compose(p.set(list[at], list[at + 1], list[at + 2]), q.setFromAxisAngle(up, i), s.setScalar(list[at + 3])));
      mesh.setColorAt(i, c.copy(from).lerp(to, ((i * 7919) % 101) / 100));
    }
    mesh.castShadow = true; mesh.frustumCulled = false;
    return mesh;
  });
}

/** The town itself, in flat paint. Cars as they look from far off: all three kinds of each would stand in the same spot. */
function built(town: Object3D): Mesh[] {
  const colors = LAYERS.map((l) => new Color(FLAT[l])), material = new MeshLambertNodeMaterial({ vertexColors: true, side: 2 });
  const all: Object3D[] = []; town.traverse((o) => { if (o instanceof Mesh && !/trim|glass|door|furnished|flames|shade$|^cars (near|far)$/.test(o.name)) all.push(o); });
  const had = new Set<unknown>(); // many meshes draw a stretch of one and the same shape: that is taken once
  return all.flatMap((o) => {
    const { geometry: from } = o as Mesh, layer = from.getAttribute('_layer'), tint = from.getAttribute('color'), g = new BufferGeometry(); if (had.has(from.getAttribute('position'))) return []; had.add(from.getAttribute('position'));
    g.setAttribute('position', from.getAttribute('position').clone()); g.setAttribute('normal', from.getAttribute('normal').clone());
    if (from.index) g.setIndex(from.index.clone());
    const n = from.getAttribute('position').count, col = new Float32Array(n * 3);
    if (!tint) for (let i = 0; i < n * 3; i++) col[i] = 0.1; // window glass
    else for (let i = 0; i < n; i++) { const c = layer ? colors[pictureAt(layer.getX(i))] : { r: 1, g: 1, b: 1 }; col[i * 3] = c.r * tint.getX(i); col[i * 3 + 1] = c.g * tint.getY(i); col[i * 3 + 2] = c.b * tint.getZ(i); }
    g.setAttribute('color', new BufferAttribute(col, 3));
    const m = new Mesh(g, material); m.castShadow = m.receiveShadow = true; if (g.index) { inPieces(m, 500); g.computeBoundingSphere(); } letGo(g, { all: true });
    return [m];
  });
}

export type Picture = { /** The small scene it was taken of, for the map you open, and how high its land is. */ model: Scene; ground(x: number, z: number): number; pieces: { image: ImageBitmap; u: number; v: number }[]; /** Metres to a side of each piece. */ side: number };
function photograph(o: Landscape, town: Object3D): { picture: Picture; ready: Promise<void> } {
  const SIZE = o.layout.size, HALF = SIZE / 2, wide = SIZE * 0.7375, scene = new Scene(), { mesh, high, low } = ground(o), sun = new DirectionalLight('#ffe9cd', 3.5), side = PIECE / FINE;
  sun.position.set(SIZE * -0.5, SIZE * 0.625, SIZE * 0.325); sun.castShadow = true;
  Object.assign(sun.shadow.camera, { left: -wide, right: wide, top: wide, bottom: -wide, near: 50, far: SIZE * 2 });
  sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -0.0005; sun.shadow.normalBias = 1.2;
  sun.shadow.autoUpdate = false; sun.shadow.needsUpdate = true; // one shadow does for every piece
  scene.add(mesh, ...trees(o), ...built(town), sun, new HemisphereLight('#cfdbe6', '#5d5546', 1.7));
  const top = onMap(0, high + 40, -HALF).v, bottom = onMap(0, low, HALF).v, at: { u: number; v: number }[] = [], shots: OrthographicCamera[] = [];
  for (let v = top; v < bottom; v += side) for (let u = -HALF; u < HALF; u += side) {
    const c = new OrthographicCamera(-side / 2, side / 2, (side / 2) * Math.sin(TILT), (-side / 2) * Math.sin(TILT), 1, 5000), rise = -Math.sin(TILT) * (v + side / 2);
    c.rotation.x = -TILT; // looking north and down
    c.position.set(u + side / 2, rise * Math.cos(TILT) + 2500 * Math.sin(TILT), -rise * Math.sin(TILT) + 2500 * Math.cos(TILT));
    c.updateMatrixWorld(); shots.push(c); at.push({ u, v });
  }
  const picture: Picture = { pieces: [], side, model: scene, ground: (x, z) => surface(o, x, z) };
  const take = async () => {
    const pictures = await snap(o.renderer, scene, shots, PIECE, PIECE); for (const p of pictures) dull(p.data, 0.62, 0.86);
    const images = await Promise.all(pictures.map((p) => createImageBitmap(p)));
    picture.pieces = images.map((image, i) => ({ image, ...at[i] }));
  };
  return { picture, ready: take() };
}

export type Minimap = { /** Its picture is there. */ ready: Promise<void>; /** Where the player's feet are. Draws only when that has changed enough to see. */ at(x: number, y: number, z: number): void; /** The model, for the pause menu. */ picture: Picture };
export function createMinimap(canvas: HTMLCanvasElement, o: Landscape, town: Object3D): Minimap {
  const { picture, ready } = photograph(o, town), { side } = picture, g = canvas.getContext('2d', { alpha: false })!;
  let u0 = NaN, v0 = NaN, size = 0; void ready.then(() => { u0 = NaN; }, () => {});
  new ResizeObserver(() => { u0 = NaN; }).observe(canvas);
  return {
    picture, ready,
    at(x, y, z) {
      const { u, v } = onMap(x, y, z);
      if (Number.isNaN(u0)) { size = Math.round(canvas.clientWidth * Math.min(2, devicePixelRatio)); if (!size) return; canvas.width = canvas.height = size; g.imageSmoothingQuality = 'high'; }
      const k = size / ACROSS;
      if (Math.abs(u - u0) * k < 0.5 && Math.abs(v - v0) * k < 0.5) return;
      u0 = u; v0 = v;
      g.fillStyle = NIGHT; g.fillRect(0, 0, size, size);
      for (const p of picture.pieces) { const px = (p.u - u) * k + size / 2, py = (p.v - v) * k + size / 2, s = side * k; if (px < size && py < size && px + s > 0 && py + s > 0) g.drawImage(p.image, px, py, s + 0.5, s + 0.5); }
    },
  };
}
