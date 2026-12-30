/** Plant recipes: what each species looks like (for the generator) and where it grows (for scatter). */
import type { Biomes } from '../valley/types';

export const PLANT_KINDS = ['pine', 'spruce', 'birch', 'alder', 'willow', 'bush', 'juniper', 'blueberry', 'fern', 'boulder', 'log', 'stump', 'snag'] as const;
export type PlantKind = (typeof PLANT_KINDS)[number];
/** Models per kind: 0–1 young (age < 0.45), 2–5 mature. */
export const VARIANTS = 6;
export const TREE_KINDS: PlantKind[] = ['pine', 'spruce', 'birch', 'alder', 'willow'];

/** A tree: how tall it gets, and how thick its trunk is at breast height at its middle size (m). What it looks like is in `forms/habits.ts`. */
export type TreeSpec = { form: 'tree'; height: [number, number]; trunkRadius: number; /** How much it bends in the wind as a whole. */ bends: number };
export type ShrubSpec = { form: 'shrub'; height: [number, number]; bends: number };
/** A fern, by the length of its fronds. */
export type FernSpec = { form: 'fern'; length: [number, number]; bends: number };
/** A boulder: `size` is its diameter (m), `flatten` its vertical squash. */
export type RockSpec = { form: 'rock'; size: [number, number]; flatten: number; roughness: number };
export type LogSpec = { form: 'log'; length: [number, number]; radius: [number, number] };
export type StumpSpec = { form: 'stump'; height: [number, number]; radius: [number, number] };
export type PlantSpec = TreeSpec | ShrubSpec | FernSpec | RockSpec | LogSpec | StumpSpec;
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
  // Douglas fir
  pine: {
    spec: { form: 'tree', height: [38, 58], trunkRadius: 0.62, bends: 0.8 },
    scatter: { perHa: 60, spacing: 5, trunk: 0.62, suit: dry((c) => c.b.forest * (1 - c.moisture * 0.5) * below(c.slope, 50) * upland(c) * treeline(c.height)) },
  },
  // western hemlock and western redcedar
  spruce: {
    spec: { form: 'tree', height: [24, 44], trunkRadius: 0.44, bends: 0.7 },
    scatter: { perHa: 160, spacing: 3.4, trunk: 0.44, suit: dry((c) => c.b.forest * upland(c) * treeline(c.height)) },
  },
  birch: {
    spec: { form: 'tree', height: [10, 18], trunkRadius: 0.15, bends: 1.2 },
    scatter: { perHa: 8, spacing: 3.0, trunk: 0.15, suit: dry((c) => Math.max(0.8 * c.edge, 0.3 * c.b.forest, 0.004 * c.b.meadow) * (1 - 0.8 * upland(c))) },
  },
  // red alder and bigleaf maple, by the rivers and where the woods were cut
  alder: {
    spec: { form: 'tree', height: [14, 25], trunkRadius: 0.3, bends: 1 },
    scatter: { perHa: 95, spacing: 4.4, trunk: 0.3, suit: dry((c) => Math.max(0.9 * c.b.forest * (1 - upland(c)) * 2, 0.006 * c.b.meadow, c.moisture > 0.55 ? 0.35 * c.moisture : 0)) },
  },
  willow: {
    spec: { form: 'tree', height: [6, 12], trunkRadius: 0.22, bends: 1.15 },
    scatter: { perHa: 40, spacing: 3.0, trunk: 0.22, suit: dry((c) => c.b.shore + Math.max(0, c.moisture - 0.3) * 0.5) },
  },
  // vine maple and salmonberry
  bush: {
    spec: { form: 'shrub', height: [1.4, 3.6], bends: 1 },
    scatter: { perHa: 150, spacing: 2.2, trunk: 0, suit: dry((c) => Math.max(0.85 * c.edge, 0.4 * c.b.forest * (0.6 - 0.8 * c.patch), 0.05 * c.b.meadow, 0.3 * c.b.shore * (1 - c.b.beach))) },
  },
  // huckleberry, and the seedlings of the big trees
  juniper: {
    spec: { form: 'shrub', height: [0.6, 2.5], bends: 0.5 },
    scatter: { perHa: 20, spacing: 1.2, trunk: 0, suit: dry((c) => 0.3 * c.b.meadow * c.edge + 0.4 * c.b.rock * below(c.slope, 30)) },
  },
  // salal: knee-high, dark and leathery, in thickets where the ferns are not
  blueberry: {
    spec: { form: 'shrub', height: [0.45, 1], bends: 0.6 },
    scatter: { perHa: 900, spacing: 0.9, trunk: 0, suit: dry((c) => c.b.forest * Math.min(1, Math.max(0.05, 0.25 - 2.2 * c.patch))) },
  },
  // sword fern: the floor of these woods
  fern: {
    spec: { form: 'fern', length: [0.8, 1.5], bends: 0.6 },
    scatter: { perHa: 3200, spacing: 0.85, trunk: 0, suit: dry((c) => c.b.forest * Math.min(1, Math.max(0.2, 0.75 + 2 * c.patch))) },
  },
  boulder: {
    spec: { form: 'rock', size: [0.4, 3.5], flatten: 0.6, roughness: 0.5 },
    // fields have been cleared of stones: 80 per ha on rock, a few in the woods
    scatter: { perHa: 95, spacing: 2.0, trunk: 0.9, suit: dry((c) => (80 * c.b.rock + 14 * c.b.forest + 0.4) / 95, 55) },
  },
  log: {
    spec: { form: 'log', length: [6, 20], radius: [0.25, 0.65] },
    scatter: { perHa: 34, spacing: 6.0, trunk: 0, suit: dry((c) => c.b.forest) },
  },
  // some are what the loggers left of the first forest
  stump: {
    spec: { form: 'stump', height: [0.5, 2], radius: [0.35, 1.1] },
    scatter: { perHa: 16, spacing: 3.0, trunk: 0.5, suit: dry((c) => c.b.forest) },
  },
  // dead trees still standing, broken off
  snag: {
    spec: { form: 'stump', height: [5, 17], radius: [0.28, 0.6] },
    scatter: { perHa: 9, spacing: 6.0, trunk: 0.5, suit: dry((c) => c.b.forest) },
  },
};
