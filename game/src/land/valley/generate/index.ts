/** The whole generation pipeline: terrain, water, biomes, then plants. Pure and deterministic (same layout and version give the same data). */
import { buildAllPlants } from '../../plants/generator';
import { scatterAll } from '../../plants/scatter';
import type { TileData } from '../types';
import { cacheKey } from '../key';
import { GENERATOR_VERSION, gridOf, tilesOf, type Layout, type ValleyData } from '../types';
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

type Options = { grid?: number; real?: RealLand; /** Called with frac 0 at the start and 1 at the end of each stage. */ onProgress?: (stage: GenStage, frac: number) => void };
const stages = (say: Options['onProgress'] = () => {}) => <T>(s: GenStage, f: () => T): T => { say(s, 0); const r = f(); say(s, 1); return r; };
type First = ReturnType<typeof firstOf>;

/** The land without its plants. `first`: the square in the middle that it began with, if it has grown since. */
function layLand(layout: Layout, opts: Options): { data: ValleyData; first: First | null } {
  const grid = opts.real?.g.grid ?? opts.grid ?? gridOf(layout.size), stage = stages(opts.onProgress);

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
  const inner = real && layout.real!.inner;
  return { data, first: inner && inner < layout.size ? firstOf(g, water, real.woods, real.firs, inner) : null };
}

/** What grows wild looks for its place as if the lawns were mown: it stands where it always stood. */
const unkept = (layout: Layout): Layout => ({ ...layout, overgrown: undefined });
/** What the plants need to know of the land they look for a place in. */
type Ground = Omit<ValleyData, 'tiles' | 'plantModels' | 'normals'>;
const groundOf = ({ tiles: _, plantModels: _p, normals: _n, ...d }: ValleyData, layout: Layout): Ground => (layout.overgrown ? { ...d, cover: computeCover(d.water, unkept(layout), d.size) } : d);
const valleyOf = (d: Ground) => createValley({ ...d, normals: new Uint8Array(0), tiles: [], plantModels: [] });
/** Land that has grown: its first square is rolled as if nothing lay round it, or a stream beyond the old edge would stir the dice of whole tiles on this side. */
const firstValley = (o: First, layout: Layout) => valleyOf({ version: GENERATOR_VERSION, key: '', river: [], firs: o.firs, size: o.g.size, grid: o.g.grid, height: o.g.h, water: o.water, biomes: computeBiomes(o.g, o.water, layout, o.woods), cover: computeCover(o.water, unkept(layout), o.g.size) });

/** Build the whole Valley. */
export function generateValley(layout: Layout, opts: Options = {}): ValleyData {
  const { data, first } = layLand(layout, opts), stage = stages(opts.onProgress);
  data.tiles = stage('scatter', () => scatterAll(valleyOf(groundOf(data, layout)), layout, first && firstValley(first, layout)));
  data.plantModels = stage('plants', () => buildAllPlants(layout.seed));
  return data;
}

/** A share of the planting: the first square, or every other row of what lies round it. */
export type Share = { layout: Layout; first: First; ground?: undefined } | { layout: Layout; ground: Ground; row: 0 | 1; /** How wide the first square is (m). */ inner: number; first?: undefined };
export function plantShare(s: Share): TileData[] {
  const n = tilesOf(s.layout.size), was = tilesOf(s.first ? s.first.g.size : s.inner), off = (n - was) / 2, old = (tx: number, tz: number) => tx >= off && tz >= off && tx < off + was && tz < off + was;
  if (s.first) return scatterAll(null, s.layout, firstValley(s.first, s.layout), old);
  return scatterAll(valleyOf(s.ground), s.layout, null, (tx, tz) => !old(tx, tz) && tz % 2 === s.row);
}
/** The same Valley, with two others helping to plant it: each does a share, and this one does the third. */
export async function generateTogether(layout: Layout, opts: Options, help: (share: Share) => Promise<TileData[]>): Promise<ValleyData> {
  const { data, first } = layLand(layout, opts), stage = stages(opts.onProgress), say = opts.onProgress ?? (() => {});
  if (!first) { data.tiles = stage('scatter', () => scatterAll(valleyOf(groundOf(data, layout)), layout)); data.plantModels = stage('plants', () => buildAllPlants(layout.seed)); return data; }
  say('scatter', 0);
  const middle = help({ layout, first }), ground = groundOf(data, layout), inner = first.g.size, half = help({ layout, ground, row: 1, inner });
  data.plantModels = buildAllPlants(layout.seed);
  const tiles = [...plantShare({ layout, ground, row: 0, inner }), ...(await middle), ...(await half)];
  data.tiles = tiles.sort((a, b) => a.tz - b.tz || a.tx - b.tx);
  say('scatter', 1); say('plants', 1);
  return data;
}
