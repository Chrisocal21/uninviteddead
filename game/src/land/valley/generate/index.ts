/** The whole generation pipeline: terrain, water, biomes, then plants. Pure and deterministic (same layout and version give the same data). */
import { buildAllPlants } from '../../plants/generator';
import { scatterAll } from '../../plants/scatter';
import { cacheKey } from '../key';
import { GENERATOR_VERSION, gridOf, type Layout, type ValleyData } from '../types';
import type { RealLand } from '../real';
import { createValley } from '../valley';
import { baseShape } from './shape';
import { erode } from './erosion';
import { carveWater } from './carve';
import { computeBiomes, computeCover, computeNormals } from './biomes';
import { gradeRoads, shapeMarsh, levelFlats } from './places';
import { gradeStreets } from './streets';
import type { HeightGrid } from './shape';
import type { WaterMaps } from './carve';

/** The square in the middle that the land began with, `inner` metres wide, cut out of land that has grown since. */
export function firstOf(g: HeightGrid, water: WaterMaps, woods: Uint8Array, firs: Uint8Array | undefined, inner: number): { g: HeightGrid; water: WaterMaps; woods: Uint8Array; firs?: Uint8Array } {
  const grid = gridOf(inner), n = water.mapGrid, m = (grid - 1) / 2 + 1;
  const cut = <T extends Float32Array | Uint8Array>(all: T, from: number, to: number, each = 1): T => {
    const out = new (all.constructor as new (n: number) => T)(to * to * each), o = (from - to) / 2;
    for (let j = 0; j < to; j++) out.set(all.subarray(((j + o) * from + o) * each, ((j + o) * from + o + to) * each), j * to * each);
    return out;
  };
  return { g: { grid, cell: g.cell, size: (grid - 1) * g.cell, h: cut(g.h, g.grid, grid) }, water: { mapGrid: m, level: cut(water.level, n, m), flow: cut(water.flow, n, m, 2), kind: cut(water.kind, n, m) }, woods: cut(woods, n, m), firs: firs && cut(firs, n, m) };
}

export type GenStage = 'shape' | 'erode' | 'carve' | 'biomes' | 'scatter' | 'plants';

export { cacheKey };

/** Build the whole Valley. `onProgress` is called with frac 0 at the start and 1 at the end of each stage. */
export function generateValley(
  layout: Layout,
  opts: { grid?: number; real?: RealLand; onProgress?: (stage: GenStage, frac: number) => void } = {},
): ValleyData {
  const grid = opts.real?.g.grid ?? opts.grid ?? gridOf(layout.size), say = opts.onProgress ?? (() => {});
  const stage = <T>(s: GenStage, f: () => T): T => { say(s, 0); const r = f(); say(s, 1); return r; };

  const { real } = opts; // real land comes shaped, worn and watered already
  const g = stage('shape', () => real?.g ?? baseShape(layout, grid));
  if (!real) stage('erode', () => erode(g, layout.seed));
  const { river, water } = stage('carve', () => {
    if (real) {
      gradeStreets(g, layout, real.water);
      return { river: real.river, water: real.water };
    }
    levelFlats(g, layout);
    const carved = carveWater(g, layout);
    shapeMarsh(g, layout, carved.water);
    gradeRoads(g, layout, carved.water);
    return carved;
  });
  const { biomes, normals } = stage('biomes', () => ({ biomes: computeBiomes(g, water, layout, real?.woods), normals: computeNormals(g) }));
  const data: ValleyData = {
    firs: real?.firs,
    version: GENERATOR_VERSION, key: cacheKey(layout, grid), size: g.size, grid, height: g.h, normals, water, biomes, cover: computeCover(water, layout, g.size), river, tiles: [], plantModels: [],
  };
  // what grows wild looks for its place as if the lawns were mown: it stands where it always stood
  const unkept = { ...layout, overgrown: undefined }, valley = createValley(layout.overgrown ? { ...data, cover: computeCover(water, unkept, g.size) } : data);
  // land that has grown: its first square is rolled as if nothing lay round it, or a stream beyond the old edge would stir the dice of whole tiles on this side
  const inner = real && layout.real!.inner, o = inner && inner < layout.size ? firstOf(g, water, real.woods, real.firs, inner) : null;
  const first = o && createValley({ ...data, firs: o.firs, size: o.g.size, grid: o.g.grid, height: o.g.h, water: o.water, biomes: computeBiomes(o.g, o.water, layout, o.woods), cover: computeCover(o.water, unkept, o.g.size) });
  data.tiles = stage('scatter', () => scatterAll(valley, layout, first));
  data.plantModels = stage('plants', () => buildAllPlants(layout.seed));
  return data;
}
