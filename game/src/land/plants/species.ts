/** Plant recipes: what each species looks like (for the generator) and where it grows (for scatter). */
import type { Biomes } from '../valley/types';

export const PLANT_KINDS = ['pine', 'spruce', 'birch', 'alder', 'willow', 'bush', 'juniper', 'blueberry', 'fern', 'boulder', 'log', 'stump', 'snag', 'bramble', 'branch'] as const;
export type PlantKind = (typeof PLANT_KINDS)[number];
/** Models per kind: 0–1 young (age < 0.45), 2–5 mature. */
export const VARIANTS = 6;
export const TREE_KINDS: PlantKind[] = ['pine', 'spruce', 'birch', 'alder', 'willow'];

export type LeafSpec = {
  type: 'needle' | 'broad'; card: 'pine' | 'spruce' | 'birch' | 'alder' | 'willow' | 'juniper' | 'blueberry' | 'fern' | 'bramble';
  size: number; perTwig: number; flutter: number /*wind response of leaves, 0..1*/;
};
/**
 * A tree. `taper` is the exponent of the trunk's radius profile; `trunkWander` the trunk's sideways drift (m), which also
 * sets how irregular the crown is; `angle`/`angleTop` are degrees from vertical; `length` is the longest branch as a
 * fraction of tree height; `gravity` bends branches up (+) or down (−), more strongly on deeper levels.
 */
export type TreeSpec = {
  form: 'tree'; height: [number, number]; trunkRadius: number; taper: number; trunkWander: number;
  crownStart: number; levels: 2 | 3; branches: [number, number, number]; angle: number; angleTop: number;
  length: number; lengthProfile: 'conical' | 'oval' | 'high-round'; gravity: number; leaf: LeafSpec; bark: 'pine' | 'spruce' | 'birch' | 'generic';
};
/** A shrub: `stems` from the root, fanning out by `spread` (0 upright … 1 sprawling). */
export type ShrubSpec = { form: 'shrub'; height: [number, number]; stems: number; spread: number; leaf: LeafSpec };
/** A fern: up to `fronds` fronds of `length` m, arching over by `arch` (0 upright … 1 tips at the ground). */
export type FernSpec = { form: 'fern'; fronds: number; length: [number, number]; arch: number; leaf: LeafSpec };
/** A boulder: `size` is its diameter (m), `flatten` its vertical squash. */
export type RockSpec = { form: 'rock'; size: [number, number]; flatten: number; roughness: number };
export type LogSpec = { form: 'log'; length: [number, number]; radius: [number, number]; bark: 'pine' | 'birch' };
export type StumpSpec = { form: 'stump'; height: [number, number]; radius: [number, number]; bark: 'pine' | 'spruce' };
/** Blackberries: variant 1 has gone up a wall, 3 is a mound, 5 a small bush. Only those three are drawn, so the ones between are the same again. */
export type BrambleSpec = { form: 'bramble'; leaf: LeafSpec };
/** A branch that came down: `length` (m), and how thick it is at its broken end. */
export type BranchSpec = { form: 'branch'; length: [number, number]; radius: number };
export type PlantSpec = TreeSpec | ShrubSpec | FernSpec | BrambleSpec | BranchSpec | RockSpec | LogSpec | StumpSpec;
export type ScatterRule = { perHa: number; spacing: number; suit: (c: SiteInfo) => number; trunk: number /*trunk radius at scale 1, age 1; 0 = no obstacle*/ };
export type SiteInfo = { b: Biomes; slope: number; moisture: number; waterDepth: number; wet: boolean; edge: number; northness: number; height: number; /** Thickets, about 15 m across: -1 to 1. */ patch: number; /** 0 hardwoods … 1 evergreen country, whatever the height. */ fir?: number };

/** Wraps a suitability so nothing grows in water, on wet ground or on slopes of `maxSlope`° or more; clamps to 0–1. */
const dry = (f: (c: SiteInfo) => number, maxSlope = 54) => (c: SiteInfo) =>
  c.wet || c.waterDepth > 0 || c.slope >= maxSlope ? 0 : Math.min(1, Math.max(0, f(c)));
const below = (slope: number, max: number) => (slope < max ? 1 : 0);
/** 0 in the lowlands, 1 up in the mountains or in evergreen country, where hardwoods give way to pine and spruce. */
const upland = (c: SiteInfo) => 0.55 + 0.45 * Math.min(1, c.fir ?? 0);
/** Trees thin out near the snow. */
const treeline = (h: number) => Math.min(1, Math.max(0.12, (1500 - h) / 300));

export const SPECIES: Record<PlantKind, { spec: PlantSpec; scatter: ScatterRule }> = {
  // Douglas fir: a tall straight column, bare to half its height
  pine: {
    spec: { form: 'tree', height: [38, 58], trunkRadius: 0.62, taper: 0.8, trunkWander: 0.15, crownStart: 0.46, levels: 2, branches: [32, 7, 0],
      angle: 88, angleTop: 48, length: 0.15, lengthProfile: 'conical', gravity: -0.12,
      leaf: { type: 'needle', card: 'spruce', size: 1.8, perTwig: 5, flutter: 0.2 }, bark: 'pine' },
    scatter: { perHa: 60, spacing: 5, trunk: 0.62, suit: dry((c) => c.b.forest * (1 - c.moisture * 0.5) * below(c.slope, 50) * upland(c) * treeline(c.height)) },
  },
  // western hemlock and redcedar: drooping sprays, shaded out low down
  spruce: {
    spec: { form: 'tree', height: [24, 44], trunkRadius: 0.44, taper: 1, trunkWander: 0.1, crownStart: 0.24, levels: 2, branches: [40, 6, 0],
      angle: 94, angleTop: 58, length: 0.17, lengthProfile: 'conical', gravity: -0.5,
      leaf: { type: 'needle', card: 'spruce', size: 1.5, perTwig: 5, flutter: 0.2 }, bark: 'spruce' },
    scatter: { perHa: 160, spacing: 3.4, trunk: 0.44, suit: dry((c) => c.b.forest * upland(c) * treeline(c.height)) },
  },
  birch: {
    spec: { form: 'tree', height: [10, 18], trunkRadius: 0.15, taper: 0.9, trunkWander: 0.35, crownStart: 0.4, levels: 3, branches: [18, 6, 4],
      angle: 50, angleTop: 28, length: 0.3, lengthProfile: 'oval', gravity: 0.1,
      leaf: { type: 'broad', card: 'birch', size: 0.5, perTwig: 9, flutter: 1 }, bark: 'birch' },
    scatter: { perHa: 8, spacing: 3.0, trunk: 0.15, suit: dry((c) => Math.max(0.8 * c.edge, 0.3 * c.b.forest, 0.004 * c.b.meadow) * (1 - 0.8 * upland(c))) },
  },
  // red alder and bigleaf maple, by the rivers and where the woods were cut
  alder: {
    spec: { form: 'tree', height: [14, 25], trunkRadius: 0.3, taper: 1, trunkWander: 0.6, crownStart: 0.4, levels: 2, branches: [26, 8, 0],
      angle: 58, angleTop: 30, length: 0.36, lengthProfile: 'oval', gravity: 0.05,
      leaf: { type: 'broad', card: 'alder', size: 0.8, perTwig: 12, flutter: 0.6 }, bark: 'generic' },
    scatter: { perHa: 95, spacing: 4.4, trunk: 0.3, suit: dry((c) => Math.max(0.9 * c.b.forest * (1 - upland(c)) * 2, 0.006 * c.b.meadow, c.moisture > 0.55 ? 0.35 * c.moisture : 0)) },
  },
  willow: {
    spec: { form: 'tree', height: [6, 12], trunkRadius: 0.22, taper: 1.1, trunkWander: 0.6, crownStart: 0.25, levels: 3, branches: [22, 6, 3],
      angle: 48, angleTop: 25, length: 0.4, lengthProfile: 'oval', gravity: -0.5,
      leaf: { type: 'broad', card: 'willow', size: 0.5, perTwig: 8, flutter: 0.8 }, bark: 'generic' },
    scatter: { perHa: 40, spacing: 3.0, trunk: 0.22, suit: dry((c) => c.b.shore + Math.max(0, c.moisture - 0.3) * 0.5) },
  },
  // vine maple and salmonberry
  bush: {
    spec: { form: 'shrub', height: [1.4, 3.6], stems: 9, spread: 0.6, leaf: { type: 'broad', card: 'alder', size: 0.32, perTwig: 6, flutter: 0.6 } },
    scatter: { perHa: 150, spacing: 2.2, trunk: 0, suit: dry((c) => Math.max(0.85 * c.edge, 0.4 * c.b.forest * (0.6 - 0.8 * c.patch), 0.05 * c.b.meadow, 0.3 * c.b.shore * (1 - c.b.beach))) },
  },
  juniper: {
    spec: { form: 'shrub', height: [0.6, 2.5], stems: 7, spread: 0.25, leaf: { type: 'needle', card: 'juniper', size: 0.35, perTwig: 5, flutter: 0.2 } },
    scatter: { perHa: 20, spacing: 1.2, trunk: 0, suit: dry((c) => 0.3 * c.b.meadow * c.edge + 0.4 * c.b.rock * below(c.slope, 30)) },
  },
  // salal: knee-high, dark and leathery, in thickets where the ferns are not
  blueberry: {
    spec: { form: 'shrub', height: [0.45, 1], stems: 9, spread: 0.8, leaf: { type: 'broad', card: 'blueberry', size: 0.26, perTwig: 5, flutter: 0.4 } },
    scatter: { perHa: 900, spacing: 0.9, trunk: 0, suit: dry((c) => c.b.forest * Math.min(1, Math.max(0.05, 0.25 - 2.2 * c.patch))) },
  },
  // sword fern: the floor of these woods
  fern: {
    spec: { form: 'fern', fronds: 20, length: [0.8, 1.5], arch: 0.72, leaf: { type: 'broad', card: 'fern', size: 1, perTwig: 1, flutter: 0.4 } },
    scatter: { perHa: 3200, spacing: 0.85, trunk: 0, suit: dry((c) => c.b.forest * Math.min(1, Math.max(0.2, 0.75 + 2 * c.patch))) },
  },
  boulder: {
    spec: { form: 'rock', size: [0.4, 3.5], flatten: 0.6, roughness: 0.5 },
    // fields have been cleared of stones: 80 per ha on rock, a few in the woods
    scatter: { perHa: 95, spacing: 2.0, trunk: 0.9, suit: dry((c) => (80 * c.b.rock + 14 * c.b.forest + 0.4) / 95, 55) },
  },
  log: {
    spec: { form: 'log', length: [6, 20], radius: [0.25, 0.65], bark: 'pine' },
    scatter: { perHa: 34, spacing: 6.0, trunk: 0, suit: dry((c) => c.b.forest) },
  },
  // some are what the loggers left of the first forest
  stump: {
    spec: { form: 'stump', height: [0.5, 2], radius: [0.35, 1.1], bark: 'pine' },
    scatter: { perHa: 16, spacing: 3.0, trunk: 0.5, suit: dry((c) => c.b.forest) },
  },
  // dead trees still standing, broken off
  snag: {
    spec: { form: 'stump', height: [5, 17], radius: [0.28, 0.6], bark: 'pine' },
    scatter: { perHa: 9, spacing: 6.0, trunk: 0.5, suit: dry((c) => c.b.forest) },
  },
  // blackberries over walls and fences: only where world/brambles.ts put them
  bramble: {
    spec: { form: 'bramble', leaf: { type: 'broad', card: 'bramble', size: 0.42, perTwig: 1, flutter: 0.45 } },
    scatter: { perHa: 0, spacing: 1, trunk: 0, suit: () => 0 },
  },
  // what a storm brought down: only where world/fallen.ts put it
  branch: {
    spec: { form: 'branch', length: [2.8, 4.4], radius: 0.078 },
    scatter: { perHa: 0, spacing: 1, trunk: 0, suit: () => 0 },
  },
};
