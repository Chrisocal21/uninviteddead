/** The plant generator: turns a kind of plant, a variant and a seed into its near (LOD0) and mid (LOD1) model. Pure. */
import { mulberry32, between } from '../util/rng';
import { hash } from '../util/hash';
import { PLANT_KINDS, SPECIES, VARIANTS, type PlantKind } from './species';
import { PICTURES } from './pictures';
import { buildBroadleaf } from './forms/broadleaf';
import { buildConifer } from './forms/conifer';
import { buildFern } from './forms/fern';
import { habitOf } from './forms/habits';
import { buildLog, buildStump } from './forms/log';
import { buildRock } from './forms/rock';
import { buildShrub } from './forms/shrub';

export type PlantMesh = {
  positions: Float32Array; normals: Float32Array; uvs: Float32Array;
  info: Float32Array /*vec4: see `Info` in mesh.ts*/; indices: Uint32Array;
  groups: { start: number; count: number; material: 'bark' | 'leaf' | 'rock' }[];
};
/**
 * One model: its two LODs, its height (the top of LOD0) and radius (LOD0's furthest corner from the y axis), in metres, and how thick it is where it
 * can be bumped into (logs and stumps: the wood alone, without what grows on it).
 */
export type PlantModel = { kind: PlantKind; variant: number; lods: [PlantMesh, PlantMesh]; height: number; radius: number; girth: number };
/** Every model; index = PLANT_KINDS.indexOf(kind) * VARIANTS + variant. */
export type PlantModelSet = PlantModel[];

/** The highest and the furthest out of the first `n` corners (all of them if left out). */
function reach(m: PlantMesh, n = m.positions.length / 3) {
  let top = -Infinity, radius = 0; const p = m.positions;
  for (let i = 0; i < n * 3; i += 3) { top = Math.max(top, p[i + 1]); radius = Math.max(radius, Math.hypot(p[i], p[i + 2])); }
  return { top, radius };
}
/** Scales positions about the origin so that the top of LOD0's first `n` corners sits exactly at `h`. */
function fitHeight(lods: [PlantMesh, PlantMesh], h: number, n?: number) {
  const k = h / reach(lods[0], n).top;
  for (const l of lods) for (let i = 0; i < l.positions.length; i++) l.positions[i] *= k;
}

/**
 * One model. Variants 0–1 are young (living plants 45–60% of a random full size; props from the small end of their range);
 * variants 2–5 are mature, spread evenly over the size range. The size comes first out of the seed and goes by nothing else: how thick and tall
 * a plant is decides what you bump into and what a felled tree gives, so it must not change when its looks do.
 */
export function buildPlant(kind: PlantKind, variant: number, seed: number): PlantModel {
  const rng = mulberry32(parseInt(hash([seed, kind, variant]), 16)), s = SPECIES[kind].spec, young = variant < 2;
  const t = young ? rng() : (variant - 2 + rng()) / (VARIANTS - 2);
  const live = ([lo, hi]: [number, number]) => (lo + (hi - lo) * t) * (young ? between(rng, 0.45, 0.6) : 1);
  const prop = ([lo, hi]: [number, number]) => lo + (hi - lo) * (young ? 0.25 * t : t);
  let lods: [PlantMesh, PlantMesh], wood: number | undefined, girth: number | undefined;
  switch (s.form) {
    case 'tree': case 'shrub': {
      const h = live(s.height), habit = habitOf(kind, variant), R = s.form === 'tree' ? s.trunkRadius * Math.pow(h / ((s.height[0] + s.height[1]) / 2), 0.8) : 0.008 + 0.014 * h;
      lods = 'boughs' in habit ? buildConifer(rng, h, R, habit) : 'limbs' in habit ? buildBroadleaf(rng, h, R, habit) : buildShrub(rng, h, PICTURES[habit.picture].height, habit);
      fitHeight(lods, h); girth = R;
      break;
    }
    case 'fern': lods = buildFern(rng, live(s.length), young ? 10 + Math.floor(rng() * 4) : 14 + Math.floor(rng() * 5)); break;
    case 'rock': lods = buildRock(s, rng, prop(s.size)); break;
    case 'log': { const l = buildLog(rng, prop(s.length), prop(s.radius), variant); lods = l.lods; wood = l.wood[0]; girth = reach(lods[1], l.wood[1]).top; break; }
    case 'stump': { const h = prop(s.height), l = buildStump(rng, h, prop(s.radius), variant); lods = l.lods; wood = l.wood[0]; fitHeight(lods, h, wood); girth = l.girth; break; }
  }
  const { top, radius } = reach(lods[0], wood);
  return { kind, variant, lods, height: top, radius, girth: girth ?? radius };
}

/** All `PLANT_KINDS.length × VARIANTS` models, in index order. */
export function buildAllPlants(seed: number): PlantModelSet {
  return PLANT_KINDS.flatMap((kind) => Array.from({ length: VARIANTS }, (_, v) => buildPlant(kind, v, seed)));
}
