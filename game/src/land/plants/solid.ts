/**
 * What a walker bumps into in the woods, worked out from the plants that are drawn: the same trees the quality setting leaves
 * in, each as thick as its own model. Pure. Ours.
 */
import { INSTANCE_STRIDE, TRUNK_STRIDE, type TileData } from '../valley/types';
import type { PlantModelSet } from './generator';
import { KEEP } from './scatter';
import { PLANT_KINDS, SPECIES, TREE_KINDS, VARIANTS } from './species';

/** Density thinning (see `WorldQuality`): true when instance `index` of its tile, with `tint`, is left out at `density`. */
export const thinned = (tint: number, index: number, density: number): boolean => {
  const f = tint * 43758.5453 + index * 0.618;
  return f - Math.floor(f) >= density;
};

/** One model as posts: `along` metres from its middle, `r` thick, `h` high. */
type Post = { along: number; r: number; h: number };

function posts(models: PlantModelSet): Post[][] {
  return models.map(({ kind, height, radius, girth }): Post[] => {
    switch (SPECIES[kind].spec.form) {
      // the trunk at chest height, a little over for the flare at its foot
      case 'tree': return [{ along: 0, r: girth * 1.1, h: Infinity }];
      case 'stump': return [{ along: 0, r: girth, h: height > 3 ? Infinity : height }];
      case 'rock': return [{ along: 0, r: radius * 0.82, h: height * 0.92 }];
      case 'log': {
        const r = girth / 1.75, n = Math.max(2, Math.ceil(radius / r)); // close enough together to be one wall
        return Array.from({ length: n + 1 }, (_, i) => ({ along: (radius - r) * ((2 * i) / n - 1), r, h: girth }));
      }
      default: return [];
    }
  });
}

/** The tiles with their `trunks` filled in, as x, z, r, top (the height you could stand on; Infinity for a tree). */
export function solidTiles(tiles: readonly TileData[], models: PlantModelSet, treeDensity: number): TileData[] {
  const shape = posts(models), trees = PLANT_KINDS.map((k) => TREE_KINDS.includes(k));
  return tiles.map((t) => {
    const { kind, variant, data } = t.plants, out: number[] = [];
    for (let i = 0; i < kind.length; i++) {
      const s = i * INSTANCE_STRIDE, list = shape[kind[i] * VARIANTS + variant[i]];
      if (!list.length || (trees[kind[i]] && data[s + 9] < KEEP - 1e-4 && thinned(data[s + 7], i, treeDensity))) continue;
      const k = data[s + 4], c = Math.cos(data[s + 3]), n = -Math.sin(data[s + 3]); // models lie along +x, turned by yaw about +y
      for (const p of list) out.push(data[s] + c * p.along * k, data[s + 2] + n * p.along * k, p.r * k, data[s + 1] + p.h * k);
    }
    if (out.length % TRUNK_STRIDE) throw new Error('trunks out of step');
    return { ...t, trunks: new Float32Array(out) };
  });
}
