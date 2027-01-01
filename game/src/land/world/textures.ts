import {
  ClampToEdgeWrapping, DataArrayTexture, DataTexture, FloatType, LinearFilter, LinearMipmapLinearFilter, NearestFilter, RGBAFormat, RGFormat, RedFormat, UnsignedByteType,
  type Node, type Texture, type TextureNode,
} from 'three/webgpu';
import { clamp, floor, int, ivec2, min, mix, texture, vec2 } from 'three/tsl';
import { SAMPLE, type Layout, type Road, type ValleyData } from '../valley/types';
import { sdPolygon, toSegment2 } from '../valley/geom';
import { RIVER_FAST, RIVER_SLOW } from '../valley/generate/carve';
import { walkOutline, walkSections } from '../valley/walkway';
import { grown } from '../../world/plots';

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
function layered(data: Uint8Array, n: number): DataArrayTexture {
  const t = new DataArrayTexture(data, n, n, 2);
  t.format = RGBAFormat; t.type = UnsignedByteType; t.wrapS = t.wrapT = ClampToEdgeWrapping;
  t.magFilter = LinearFilter; t.minFilter = LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
  return t;
}

/** So many texels to a side for the pictures of streets and paths: one every 0.78 m. */
const roadGrid = (size: number) => Math.round(size / SAMPLE);
/** The layer of `roads` that holds which way they run. */
export const WAY = 1;
/** Metres along a road after which the picture of its wear starts again. */
export const WEAR = 25.6;
/** How far every point near a road is from its edge: smooth between texels, so a road's edge stays crisp up close. And which way the road runs there. */
function roadTexture(layout: Layout): DataArrayTexture | null {
  if (!layout.roads?.length) return null;
  const n = roadGrid(layout.size), both = new Uint8Array(n * n * 8).fill(255), px = both.subarray(0, n * n * 4), half = layout.size / 2, cell = layout.size / n;
  const draw = (pts: { x: number; z: number }[], pad: number, ch: number, d: (x: number, z: number) => number) => {
    const at = (v: number) => Math.min(n - 1, Math.max(0, Math.round((v + half) / cell - 0.5)));
    const xs = pts.map((p) => p.x), zs = pts.map((p) => p.z), x1 = at(Math.max(...xs) + pad), z1 = at(Math.max(...zs) + pad);
    for (let iz = at(Math.min(...zs) - pad); iz <= z1; iz++) for (let ix = at(Math.min(...xs) - pad); ix <= x1; ix++) {
      const o = (iz * n + ix) * 4 + ch, v = Math.round(255 * Math.min(1, Math.max(0, 0.5 + d(-half + (ix + 0.5) * cell, -half + (iz + 0.5) * cell) / 16)));
      if (v < px[o]) px[o] = v;
    }
  };
  for (const r of layout.roads) for (let i = 1; i < r.points.length; i++) {
    const a = r.points[i - 1], b = r.points[i], ch = r.kind === 'paved' ? 0 : 1, edge = r.half;
    draw([a, b], edge + 8, ch, (x, z) => Math.sqrt(toSegment2(x, z, a, b)) - edge);
  }
  for (const end of layout.bridgeEnds ?? []) {
    const at = (out: number, side: number) => ({ x: end.x + end.nx * out - end.nz * side, z: end.z + end.nz * out + end.nx * side });
    const wing = end.half - 0.15;
    const apron = [at(-0.2, -wing), at(2.6, -wing + 0.75), at(2.6, wing - 0.75), at(-0.2, wing)];
    draw(apron, 8, 0, (x, z) => sdPolygon({ x, z }, apron));
  }
  for (const w of layout.walks ?? []) for (const corner of w.tar ?? []) draw(corner, 8, 0, (x, z) => sdPolygon({ x, z }, corner) - 0.06);
  for (const lot of layout.lots ?? []) draw(lot, 8, 1, (x, z) => sdPolygon({ x, z }, lot));
  paint(layout, px);
  ways(layout, px, both.subarray(n * n * 4));
  return layered(both, n);
}

/** Steps, or a slab, lie before a door this far out and to each side (m). */
const STEPS = { out: 1.9, half: 1.05 };
/** How far every point near a sidewalk or path is from its edge, and from the walls. */
function walkTexture(layout: Layout): DataTexture | null {
  if (!layout.walks?.length) return null;
  const n = roadGrid(layout.size), px = new Uint8Array(n * n * 2).fill(255), half = layout.size / 2, cell = layout.size / n, at = (v: number) => Math.min(n - 1, Math.max(0, Math.round((v + half) / cell - 0.5)));
  const draw = (pts: { x: number; z: number }[], pad: number, d: (x: number, z: number) => number, ch = 0) => {
    const xs = pts.map((p) => p.x), zs = pts.map((p) => p.z), x1 = at(Math.max(...xs) + pad), z1 = at(Math.max(...zs) + pad);
    for (let iz = at(Math.min(...zs) - pad); iz <= z1; iz++) for (let ix = at(Math.min(...xs) - pad); ix <= x1; ix++) {
      const o = (iz * n + ix) * 2 + ch, v = Math.round(255 * Math.min(1, Math.max(0, 0.5 + d(-half + (ix + 0.5) * cell, -half + (iz + 0.5) * cell) / 8)));
      if (v < px[o]) px[o] = v;
    }
  };
  for (const w of layout.walks) if (w.drawn !== 'no') {
    if (w.solid) {
      const slab = grown(w.points, w.half) ?? w.points;
      draw(slab, 4, (x, z) => sdPolygon({ x, z }, slab));
      continue;
    }
    const sections = walkSections(w.points);
    // Short, overlapping polygons keep the texel raster local and leave the true ends square.
    for (let i = 0; i + 1 < sections.length; i += 7) {
      const slab = walkOutline(sections.slice(Math.max(0, i - 1), i + 9), w.half);
      draw(slab, 4, (x, z) => sdPolygon({ x, z }, slab));
    }
  }
  for (const pad of layout.pads ?? []) draw(pad.points, 4, (x, z) => sdPolygon({ x, z }, pad.points), 1);
  for (const w of layout.walks) if (w.doorstep !== undefined) {
    const [a, b] = w.points, L = Math.hypot(b.x - a.x, b.z - a.z) || 1, ux = (b.x - a.x) / L, uz = (b.z - a.z) / L, at_ = (u: number, v: number) => ({ x: a.x + ux * u - uz * v, z: a.z + uz * u + ux * v }), steps = [at_(-0.4, -STEPS.half), at_(STEPS.out, -STEPS.half), at_(STEPS.out, STEPS.half), at_(-0.4, STEPS.half)];
    draw(steps, 4, (x, z) => sdPolygon({ x, z }, steps), 1);
  }
  const t = new DataTexture(px, n, n, RGFormat, UnsignedByteType);
  t.wrapS = t.wrapT = ClampToEdgeWrapping; t.magFilter = LinearFilter; t.minFilter = LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
  return t;
}

/** Bare paving left between the lines and the edge of a street that meets this one (m). */
const JUNCTION = 1.5;
/** Blue below 0.5 enables paint, below 0.25 adds highway edge lines. */
function paint(layout: Layout, px: Uint8Array) {
  const paved = layout.roads!.filter((r) => r.kind === 'paved');
  for (const r of paved) if (r.paint) {
    const spots = new Map<number, { d: number; out: number }>();
    spotsAlong(layout, r, r.half + 2, (c, d) => { if (d < (spots.get(c)?.d ?? Infinity)) spots.set(c, { d, out: d - r.half - 0.5 }); });
    for (const o of paved) if (o !== r) spotsAlong(layout, o, o.half + JUNCTION + 2, (c, d) => { const s = spots.get(c); if (s) s.out = Math.max(s.out, o.half + JUNCTION - d); });
    const n = roadGrid(layout.size), where = (i: number) => ((i + 0.5) / n - 0.5) * layout.size, own = (c: number) => layout.unpainted?.some((b) => { const x = where(c % n), z = where(Math.floor(c / n)); return x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1; });
    for (const [c, s] of spots) if (s.out < 0 && !own(c)) px[c * 4 + 2] = r.paint === 2 ? 24 : 90;
  }
}

/** Every spot within `reach` of the road: which, how far, on which side, how far along, and the way the road runs there. */
function spotsAlong(layout: Layout, r: Pick<Road, 'points'>, reach: number, f: (c: number, d: number, side: number, along: number, ux: number, uz: number) => void) {
  const n = roadGrid(layout.size), half = layout.size / 2, cell = layout.size / n, at = (v: number) => Math.min(n - 1, Math.max(0, Math.round((v + half) / cell - 0.5)));
  for (let i = 1, from = 0; i < r.points.length; i++) {
    const a = r.points[i - 1], b = r.points[i], L = Math.hypot(b.x - a.x, b.z - a.z), x1 = at(Math.max(a.x, b.x) + reach), z1 = at(Math.max(a.z, b.z) + reach);
    if (L < 1e-3) continue;
    const ux = (b.x - a.x) / L, uz = (b.z - a.z) / L;
    for (let iz = at(Math.min(a.z, b.z) - reach); iz <= z1; iz++) for (let ix = at(Math.min(a.x, b.x) - reach); ix <= x1; ix++) {
      const x = -half + (ix + 0.5) * cell - a.x, z = -half + (iz + 0.5) * cell - a.z, t = Math.min(L, Math.max(0, x * ux + z * uz)), d = Math.hypot(x - ux * t, z - uz * t);
      if (d < reach) f(iz * n + ix, d, ux * z < uz * x ? -1 : 1, from + t, ux, uz);
    }
    from += L;
  }
}

/** Which road a spot belongs to (where two meet, the greater one's paving goes through), how far along it, and its direction. Its middle goes into the alpha of `px`. */
function ways(layout: Layout, px: Uint8Array, out: Uint8Array) {
  out.fill(128);
  const best = new Float32Array(roadGrid(layout.size) ** 2).fill(Infinity), byte = (v: number) => Math.round(127.5 + 127.5 * Math.min(1, Math.max(-1, v)));
  layout.roads!.forEach((r, k) => {
    const rank = r.paint === 2 ? 3 : r.paint ? 1.5 : r.kind === 'paved' ? 0.5 : 0;
    spotsAlong(layout, r, r.half + 2.5, (c, d, side, along, ux, uz) => {
      if (d - r.half - rank >= best[c]) return;
      best[c] = d - r.half - rank;
      const turn = ((along + k * 7.3) / WEAR) * Math.PI * 2, o = c * 4;
      out[o] = byte(Math.cos(turn)); out[o + 1] = byte(Math.sin(turn)); out[o + 2] = byte(ux); out[o + 3] = byte(uz);
      px[o + 3] = Math.round(255 * Math.min(1, Math.max(0, 0.5 + (d * side * 1.5) / 16)));
    });
  });
  // a path of its own runs its own way; a sidewalk goes by the street it lies along
  layout.walks?.forEach((w, k) => {
    if (!w.solid) spotsAlong(layout, w, w.half + 1, (c, d, _, along, ux, uz) => {
      if (100 + d >= best[c]) return;
      best[c] = 100 + d;
      const turn = ((along + k * 7.3) / WEAR) * Math.PI * 2, o = c * 4;
      out[o] = byte(Math.cos(turn)); out[o + 1] = byte(Math.sin(turn)); out[o + 2] = byte(ux); out[o + 3] = byte(uz);
    });
  });
}

/** Upload the Valley's height, normals, biomes and water as textures. */
export function valleyTextures(d: ValleyData, layout?: Layout): ValleyTextures {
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
  const heightTex = dataTexture(d.height, grid, false);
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
    normalTex: dataTexture(d.normals, grid, true),
    biomes, biomeB: b,
    biomeNode: (which, xz) => texture(biomes, mapUv(xz)).depth(int(which === 'a' ? 0 : 1)) as TextureNode<'vec4'>,
    waterTex: dataTexture(water, m, false),
    roads: layout ? roadTexture(layout) : null,
    walkTex: layout ? walkTexture(layout) : null,
    heightAtNode,
    worldToUv: (xz) => xz.add(half).div(cell).add(0.5).div(grid),
    mapUv,
  };
}
