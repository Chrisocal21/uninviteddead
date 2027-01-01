import {
  ClampToEdgeWrapping, DataArrayTexture, DataTexture, FloatType, LinearFilter, LinearMipmapLinearFilter, NearestFilter, RGBAFormat, RGFormat, RedFormat, UnsignedByteType,
  type Node, type Texture, type TextureNode,
} from 'three/webgpu';
import { clamp, floor, int, ivec2, min, mix, texture, vec2 } from 'three/tsl';
import type { Layout, ValleyData } from '../valley/types';
import { RIVER_FAST, RIVER_SLOW } from '../valley/generate/carve';
import { roadGrid, roadPixels, walkPixels } from './waysPixels';
import type { WaysPixels } from './waysWorker';
export { WAY, WEAR } from './waysPixels';

/** The Valley's maps on the GPU, and TSL helpers to read them at a world position. */
export type ValleyTextures = {
  size: number; grid: number; cell: number; mapGrid: number;
  /** R32F heights, `grid²`, nearest (float textures need not be filterable: read with loads). */
  heightTex: DataTexture;
  /** RGBA8 normal (RGB, mapped from [-1, 1]) and cavity (A), linear with mipmaps. */
  normalTex: DataTexture;
  /**
   * RGBA8 at `mapGrid`, two layers: `biomeNode` reads one. A: forest, meadow, rock, beach weights. B: shore, moisture, calm water (`calmWater` / 255: 1 on the lake, 0.5 → 0 on the river, 0 dry), cover (0 soil, 0.5 ordinary, 1 prairie).
   */
  biomes: DataArrayTexture;
  /** The bytes of B: set `biomes.needsUpdate` after a change. */
  biomeB: Uint8Array;
  /**
   * RGBA8, two layers. The first: paving and gravel distances, paint mask and class, then signed distance from the middle of the nearest road.
   * The second (`WAY`): how far along that road (red and green: once round every `WEAR` metres) and which way it runs (blue and alpha: x and z).
   */
  roads: DataArrayTexture | null;
  /** How far each spot is from the edge of the nearest concrete (red, 0.5 + metres / 8; under 0.5 is on it), and from the nearest building or the steps at its door (green, the same way). */
  walkTex: DataTexture | null;
  /** R32F water level at `mapGrid`, −1000 where dry. */
  waterTex: DataTexture;
  /** Ground height at world xz: bilinear by hand over four texel loads. */
  heightAtNode(xz: Node<'vec2'>): Node<'float'>;
  /** UV of world xz on the height grid (texel centres line up with the samples). */
  worldToUv(xz: Node<'vec2'>): Node<'vec2'>;
  /** One of the two biome maps at world xz. */
  biomeNode(which: 'a' | 'b', xz: Node<'vec2'>): TextureNode<'vec4'>;
  /** UV of world xz on the map grid. */
  mapUv(xz: Node<'vec2'>): Node<'vec2'>;
};

/**
 * How calm the water is, as `biomeB.b` stores it (a byte): 255 on the lake, 127 → 0 on the river from its slowest flow to its
 * fastest, 0 where dry. `kind` is the water map's (0 dry, 1 lake, 2 river), `speed` the flow in m/s.
 */
export function calmWater(kind: number, speed: number): number {
  if (kind === 1) return 255;
  if (kind !== 2) return 0;
  return Math.round(127 * Math.min(1, Math.max(0, (RIVER_FAST - speed) / (RIVER_FAST - RIVER_SLOW))));
}
/**
 * Calm-water bands (of `calmWater` / 255) the ground cover reads, as [from, full]: reeds want the lake or a slow river; lily
 * pads the lake alone (no river reaches 0.5). The shaders smoothstep across the band; CPU checks test against its start.
 */
export const REED_CALM: readonly [number, number] = [0.15, 0.4], LAKE_CALM: readonly [number, number] = [0.7, 0.9];

function dataTexture(data: Float32Array | Uint8Array, n: number, linear: boolean): DataTexture {
  const float = data instanceof Float32Array;
  const t = new DataTexture(data, n, n, float ? RedFormat : RGBAFormat, float ? FloatType : UnsignedByteType);
  t.wrapS = t.wrapT = ClampToEdgeWrapping;
  t.magFilter = linear ? LinearFilter : NearestFilter;
  t.minFilter = linear ? LinearMipmapLinearFilter : NearestFilter;
  t.generateMipmaps = linear;
  t.needsUpdate = true;
  return t;
}

/** Two maps of the land in one picture, a layer each: a graphics chip promises only sixteen pictures to one material, and light and shadows take up to six. */
function layered(data: Uint8Array<ArrayBuffer> | null, n: number): DataArrayTexture {
  const t = new DataArrayTexture(data, n, n, 2);
  t.format = RGBAFormat; t.type = UnsignedByteType; t.wrapS = t.wrapT = ClampToEdgeWrapping;
  t.magFilter = LinearFilter; t.minFilter = LinearMipmapLinearFilter; t.generateMipmaps = true; if (data) t.needsUpdate = true;
  return t;
}

/** The pictures of streets and paths (`waysPixels.ts`): painted by a helper, and empty until `ready`. */
export type Ways = { roads: DataArrayTexture | null; walks: DataTexture | null; ready: Promise<void> };
/** What the graphics chip has, the page need not keep as well. */
function once<T extends Texture>(t: T, after: () => void = () => { (t.image as { data: unknown }).data = null; }): T { t.onUpdate = () => { t.onUpdate = null; after(); }; return t; }
/** Starts painting them. Call it as soon as the layout is known: the land is still being made then. */
export function paintWays(layout: Layout): Ways {
  const n = roadGrid(layout.size), roads = layout.roads?.length ? layered(null, n) : null, walks = layout.walks?.length ? new DataTexture(null, n, n, RGFormat, UnsignedByteType) : null;
  if (walks) { walks.wrapS = walks.wrapT = ClampToEdgeWrapping; walks.magFilter = LinearFilter; walks.minFilter = LinearMipmapLinearFilter; walks.generateMipmaps = true; }
  const has = (t: DataTexture | DataArrayTexture | null, px: Uint8Array<ArrayBuffer> | null) => { if (!t || !px) return; t.image.data = px; once(t).needsUpdate = true; };
  return { roads, walks, ready: pixelsOf(layout).then((p) => { has(roads, p.roads); has(walks, p.walks); }) };
}
const pixelsOf = (layout: Layout) => new Promise<WaysPixels>((done, no) => {
  const here = (why: unknown) => { console.warn('painting the streets here instead', why); try { done({ roads: roadPixels(layout), walks: walkPixels(layout) }); } catch (e) { no(e as Error); } };
  let w: Worker; try { w = new Worker(new URL('./waysWorker.ts', import.meta.url), { type: 'module' }); } catch (e) { return here(e); }
  w.onmessage = ({ data }: MessageEvent<WaysPixels | string>) => { w.terminate(); if (typeof data === 'string') here(data); else done(data); };
  w.onerror = (e) => { w.terminate(); here(e.message); };
  w.postMessage(layout);
});

/** Upload the Valley's height, normals, biomes and water as textures. */
export function valleyTextures(d: ValleyData, ways?: Ways): ValleyTextures {
  const { size, grid } = d, cell = size / (grid - 1), half = size / 2, m = d.water.mapGrid, mapCell = size / (m - 1);
  const ab = new Uint8Array(m * m * 8), a = ab.subarray(0, m * m * 4), b = ab.subarray(m * m * 4);
  for (let c = 0; c < m * m; c++) {
    const s = c * 6, o = c * 4; // forest, meadow, rock, shore, beach, moisture
    a[o] = d.biomes[s]; a[o + 1] = d.biomes[s + 1]; a[o + 2] = d.biomes[s + 2]; a[o + 3] = d.biomes[s + 4];
    b[o] = d.biomes[s + 3]; b[o + 1] = d.biomes[s + 5]; b[o + 3] = d.cover[c];
    b[o + 2] = calmWater(d.water.kind[c], Math.hypot(d.water.flow[2 * c], d.water.flow[2 * c + 1]));
  }
  const water = Float32Array.from(d.water.level, (l) => (l === l ? l : -1000));

  const biomes = layered(ab, m), mapUv = (xz: Node<'vec2'>) => vec2(xz.add(half).div(mapCell).add(0.5).div(m));
  const heightTex = dataTexture(d.height, grid, false), normals = dataTexture(d.normals, grid, true); once(normals, () => { normals.image.data = null; d.normals = new Uint8Array(0); });
  const hBase = texture(heightTex as Texture);
  const heightAtNode = (xz: Node<'vec2'>) => {
    const f = clamp(xz.add(half).div(cell), 0, grid - 1);
    const i0 = min(floor(f), grid - 2), t = f.sub(i0);
    const ix = int(i0.x), iz = int(i0.y);
    const h = (dx: number, dz: number) => hBase.load(ivec2(ix.add(dx), iz.add(dz))).r;
    return mix(mix(h(0, 0), h(1, 0), t.x), mix(h(0, 1), h(1, 1), t.x), t.y);
  };

  return {
    size, grid, cell, mapGrid: m, heightTex,
    normalTex: normals,
    biomes, biomeB: b,
    biomeNode: (which, xz) => texture(biomes, mapUv(xz)).depth(int(which === 'a' ? 0 : 1)) as TextureNode<'vec4'>,
    waterTex: dataTexture(water, m, false),
    roads: ways?.roads ?? null,
    walkTex: ways?.walks ?? null,
    heightAtNode,
    worldToUv: (xz) => xz.add(half).div(cell).add(0.5).div(grid),
    mapUv,
  };
}
