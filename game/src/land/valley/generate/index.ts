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
  const valley = createValley(layout.overgrown ? { ...data, cover: computeCover(water, { ...layout, overgrown: undefined }, g.size) } : data);
  data.tiles = stage('scatter', () => scatterAll(valley, layout));
  data.plantModels = stage('plants', () => buildAllPlants(layout.seed));
  return data;
}
