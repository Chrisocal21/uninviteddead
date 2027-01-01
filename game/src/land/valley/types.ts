/** World types for the Valley: the hand-authored layout and what generators share. */
import type { RiverSample, WaterMaps } from './generate/carve';
import type { PlantModelSet } from '../plants/generator';

export type { PlantModelSet };

/** Bump whenever any generator output changes; part of the cache key. */
export const GENERATOR_VERSION = 21;
export const TILE_SIZE = 64, LAKE_LEVEL = 0;
/** Metres between two height samples. The maps of water and growth have one for every two of them. */
export const SAMPLE = 0.78125;
/** Height samples along each side of land this wide (m): as many as cover it, with one of the heights and one of the maps in the very middle, so that every sample stays where it is when land grows. */
export const gridOf = (size: number) => 4 * Math.ceil(size / SAMPLE / 4) + 1;
/** Tiles along each side of land this wide, and where one begins (m). They are counted from the north-west corner. */
export const tilesOf = (size: number) => Math.round(size / TILE_SIZE), tileStart = (size: number, t: number) => (t - tilesOf(size) / 2) * TILE_SIZE;
/** The number a tile's dice go by. It is counted from where the land began before it ever grew (25 tiles to a side): a tile that was there then has the same number for good, and with it every plant on it. Tiles further west and north are below 0. */
export const tileDice = (size: number, t: number) => t - (tilesOf(size) - 25) / 2;
export const HIGHWAY_LANE = 3.5;
/** Floats per plant instance: x, y, z, yaw, scale, leanX, leanZ, tint, age, health. */
export const INSTANCE_STRIDE = 10;

export type Pt = { x: number; z: number };
export type Ridge = { points: Pt[]; height: number; width: number; rocky: number /*0 smooth … 1 granite*/ };
export type Lake = { outline: Pt[]; depth: number; level: number };
export type River = { points: Pt[]; width0: number; width1: number; depth: number };
/**
 * Another watercourse. `end` is its water level at the last point. With `start` the water falls evenly from there; without
 * it, the water follows the ground down. `fromLake`: the course begins inside the lake and runs out of it.
 */
export type Stream = River & { end: number; start?: number; fromLake?: boolean };
/** Ground levelled for people: towards `height` inside the outline, easing back to the wild ground over `soft` metres. */
export type Flat = { points: Pt[]; /** Left out: the average height of the land inside. */ height?: number; soft: number };
/** A road down the middle of `points`, `half` metres to each edge. The land is smoothed along it; it never fills in water. */
export type Road = {
  name: string; kind: 'paved' | 'gravel' | 'track'; half: number; points: Pt[];
  /** Painted lines on paving: 1 a double yellow down the middle, 2 that and white edges. */
  paint?: number;
};
/** Concrete: a path down `points`, `half` metres to each edge, or (`solid`) an outline with `half` metres round it. */
export type Walk = { half: number; points: Pt[]; solid?: true; sidewalk?: true; curbSide?: 1 | -1; doorstep?: number; /** Came after the land was made, which does not change for it: `only` is only drawn, `no` is not drawn any more. */ drawn?: 'only' | 'no'; /** Where it runs round a street corner: the paving between its curb and the two streets. */ tar?: Pt[][] };
/** Deck ends with the direction onto the bank and the surveyed deck grade. */
export type BridgeEnd = Pt & { y: number; nx: number; nz: number; half: number; pitch: number };
export const DECK_TOP = 0.06;
/** Wet low ground at just over `level`, with pools of standing water at `level`. */
export type Marsh = { points: Pt[]; soft: number; level: number; pools: { outline: Pt[]; depth: number }[] };
export type AreaKind = 'meadow' | 'rock' | 'beach' | 'forest' | 'soil' | 'prairie'; // the layout's `base` is the default everywhere else
export type Area = { kind: AreaKind; points: Pt[]; soft: number /*edge blend, m*/ };
export type Viewpoint = { name: string; pos: Pt & { h: number }; look: Pt & { h: number } }; // h = metres above ground (or water)
export type Layout = {
  /** Real land: the folder its files are in, which version of them, and the middle of its rivers (x, z, metres along). */
  real?: { base: string; version: number; river: [number, number, number][]; /** How wide the land was that it began with (m), if it has grown since. */ inner?: number; /** Where there was water and is dry ground now, and how high it is there. */ filled?: { round: readonly Pt[]; high: number }[] };
  seed: number; size: number; floor: number; rim: number; ridges: Ridge[]; lake: Lake; river: River; areas: Area[]; viewpoints: Viewpoint[];
  /** What grows where no area says otherwise (default forest). */
  base?: 'forest' | 'meadow';
  /** Shares of the generator's own noise to keep (default 1): ridge wander, rolling floor, rough detail. */
  warp?: number; roll?: number; rough?: number;
  /** Watercourses used instead of `river`. */
  streams?: Stream[]; flats?: Flat[]; marsh?: Marsh;
  roads?: Road[];
  /** Streets and trails that only lie on the land: the maps show them like the others. */ mapped?: { kind: Road['kind']; half: number; points: Pt[] }[];
  /** Surveyed deck elevations to meet at the ends of real roads. */
  bridgeEnds?: BridgeEnd[];
  /** Sidewalks, paths and the paving round shops. */
  walks?: Walk[];
  /** A house stands over a street here, and no survey sees the ground under it: from wall to wall it is as high as the street, whose middle is at `x`. */
  under?: { x0: number; x1: number; z0: number; z1: number; x: number }[];
  /** Here a street has lines of its own (`world/marks.ts`), and the two yellow ones of `Road.paint` stop. */
  unpainted?: { x0: number; x1: number; z0: number; z1: number }[];
  /** The ground each building stands on: its outline, and how high its floor is. The land there is right already, and nothing may come up through it. */
  pads?: { points: Pt[]; floor: number }[];
  /** Land that has grown: how many of each there were before, and how far from the middle anybody could get then (m). What came later is laid on the ground of before, and moves none of it inside of that: an old save may have something standing there. */
  before?: { roads: number; walks: number; pads: number; lots: number; reach: number };
  /** Gravel yards and parking. */
  lots?: Pt[][];
  /** Asphalt with edges of its own: a runway, a parking lot. Only painted (`waysPixels.ts`), never in a layout the land is made from. */
  tar?: Pt[][];
  /** Yards and building sites: the grass is short, and no trees, shrubs or rocks grow inside these. */
  clear?: Pt[][];
  /** Trees people planted, and brush left along fences, by place. `size` scales them (default 1). */
  planted?: { x: number; z: number; size?: number; fruit?: boolean; brush?: boolean; fir?: boolean; /** Nobody planted it: it came up by itself when everything else stood already, and moves nothing of that. */ grows?: 'bush' | 'fern' | 'bramble' | 'branch' | 'tree'; /** Which tree that is, and one that is not grown up yet, with branches down to the ground. */ tree?: 'pine' | 'spruce' | 'alder'; young?: boolean; /** Which way it lies, or the wall or fence that blackberries are on; and their shape. */ turn?: number; shape?: 'wall' | 'mound' }[];
  /** Nobody mows any more: for how long (0 not at all, 1 eighteen years), and the houses where somebody still did till late. */
  overgrown?: { age: number; kept: Pt[][] };
  /** Earth and gravel that came down a bank and across the street: from here to there, so wide (m to each side) at its foot and at its end. */
  washed?: { a: Pt; b: Pt; from: number; to: number }[];
  /** Where the woods are fir and spruce with ferns under them, however low the ground. Elsewhere that takes height. */
  evergreen?: Pt[][];
  /** Tall dry grass comes up in patches through the pasture. */
  unmown?: boolean;
};
export type Biomes = { forest: number; meadow: number; rock: number; shore: number; beach: number };

/** Plant instances of one tile: a kind and variant byte per plant, and `INSTANCE_STRIDE` floats each in `data`. */
export type PlantInstances = { kind: Uint8Array; variant: Uint8Array; data: Float32Array };
/** Numbers per trunk. */
export const TRUNK_STRIDE = 4;
/** One 64 m tile: its plants, and what you bump into as x, z, r, top (filled in by `plants/solid.ts` once the quality is known). */
export type TileData = { tx: number; tz: number; plants: PlantInstances; trunks: Float32Array };
/** Everything generated for the Valley: the terrain, water, biome maps, river course and plants. */
export type ValleyData = {
  /** Per map cell, on real land: how evergreen the woods are (0 to 255). */
  firs?: Uint8Array;
  version: number; key: string; size: number; grid: number; height: Float32Array; normals: Uint8Array;
  water: WaterMaps; biomes: Uint8Array;
  /** Per map cell: 0 bare tilled soil, 128 ordinary ground, 255 tall dry prairie. */
  cover: Uint8Array; river: RiverSample[]; tiles: TileData[]; plantModels: PlantModelSet;
};
