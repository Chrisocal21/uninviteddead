/** Seeded scattering of trees, shrubs and props over the Valley, one 64 m tile at a time. */
import { hash } from '../util/hash';
import { atLeast, boxOf, sdPolygon } from '../valley/geom';
import { createNoise2D } from '../valley/generate/noise';
import { toSegment } from '../valley/generate/places';
import { mulberry32 } from '../util/rng';
import type { Valley } from '../valley/valley';
import { INSTANCE_STRIDE, TILE_SIZE, tileDice, tileStart, tilesOf, type Layout, type TileData } from '../valley/types';
import { PLANT_KINDS, SPECIES, TREE_KINDS, type PlantKind, type SiteInfo } from './species';

/** Tile area in hectares (0.4096). */
const HA = (TILE_SIZE * TILE_SIZE) / 10_000;
/** Order the kinds are placed in: big things first, so the small ones keep clear of them. */
const ORDER: PlantKind[] = ['pine', 'spruce', 'birch', 'alder', 'willow', 'boulder', 'log', 'stump', 'snag', 'bush', 'juniper', 'blueberry', 'fern'];
/** Kinds that stand in the way: other kinds stay `CLEARANCE` metres from them. */
const BEARING = new Set<PlantKind>([...TREE_KINDS, 'boulder', 'log', 'stump', 'snag']);
const CLEARANCE = 1.2, BUCKET = 4, BUCKETS = TILE_SIZE / BUCKET;
const LOG_REACH = 8; // half a long log (m)
/** Bare ground kept beside a road's edge and a wall (m): room for a trunk and its low branches, and for a fern. */
const TREE_ROAD = 1.6, TREE_WALL = 3, SMALL_ROAD = 0.5, SMALL_WALL = 0.9;
/** `health` of a tree somebody planted: a hair over 1, so the lower quality settings never thin it out of its row. */
export const KEEP = 1.001;
const RAD2DEG = 180 / Math.PI;

/** Points kept so far in one tile, found quickly through a grid of `BUCKET` m cells. */
class Points {
  private head = new Int32Array(BUCKETS * BUCKETS).fill(-1);
  private next: number[] = [];
  private xs: number[] = [];
  private zs: number[] = [];
  private cell(v: number) { return Math.min(BUCKETS - 1, Math.max(0, Math.floor(v / BUCKET))); }
  add(x: number, z: number) {
    const c = this.cell(z) * BUCKETS + this.cell(x), i = this.xs.length;
    this.xs.push(x); this.zs.push(z); this.next.push(this.head[c]); this.head[c] = i;
  }
  /** True when a kept point is closer than `r` to (x, z). Positions are tile-local. */
  near(x: number, z: number, r: number) {
    const r2 = r * r, x1 = this.cell(x + r), z1 = this.cell(z + r);
    for (let cz = this.cell(z - r); cz <= z1; cz++) for (let cx = this.cell(x - r); cx <= x1; cx++) {
      for (let i = this.head[cz * BUCKETS + cx]; i >= 0; i = this.next[i]) {
        const dx = this.xs[i] - x, dz = this.zs[i] - z;
        if (dx * dx + dz * dz < r2) return true;
      }
    }
    return false;
  }
}

type Rules = Pick<Layout, 'clear' | 'planted' | 'evergreen' | 'roads' | 'walks'>;
/** What people made, with its boxes, and the noise: worked out once for the whole land, not again for each of its 1,849 tiles (Jan 1, 2027: that was most of the planting). */
const survey = (layout: Rules, seed: number) => {
  const boxed = (c: { x: number; z: number }[]) => ({ c, box: boxOf(c) });
  return {
    noise: createNoise2D(seed ^ 0x3f17), yards: (layout.clear ?? []).map(boxed), firs: (layout.evergreen ?? []).map(boxed),
    streets: [...(layout.roads ?? []), ...(layout.walks ?? []).filter((w) => !w.solid)].flatMap((r) => r.points.slice(1).map((b, i) => {
      const a = r.points[i]; return { a, b, half: r.half, x: (a.x + b.x) / 2, z: (a.z + b.z) / 2, reach: 12 + Math.hypot(b.x - a.x, b.z - a.z) / 2, box: boxOf([a, b]) };
    })),
  };
};

/** One tile's plants. Every random number comes from the tile's own generator, so a tile never depends on its neighbours. */
export function scatterTile(valley: Valley, tx: number, tz: number, seed: number, layout: Rules = {}, made = survey(layout, seed)): TileData {
  const { size } = valley, rng = mulberry32(parseInt(hash([seed, tileDice(size, tx), tileDice(size, tz)]), 16));
  const x0 = tileStart(size, tx), z0 = tileStart(size, tz);
  const bearing = new Points(), data = new Map<PlantKind, number[]>(), { noise } = made;
  const near = (p: { x: number; z: number }, m: number) => p.x > x0 - m && p.x < x0 + TILE_SIZE + m && p.z > z0 - m && p.z < z0 + TILE_SIZE + m;
  const streets = made.streets.filter((s) => near(s, s.reach));
  const onStreet = (x: number, z: number, m: number) => streets.some((s) => atLeast(s.box, x, z) < s.half + m && toSegment(x, z, s.a, s.b).d < s.half + m);
  const site: SiteInfo = { b: undefined as never, slope: 0, moisture: 0, waterDepth: 0, wet: false, edge: 0, patch: 0, northness: 0, height: 0 };
  // what people planted goes in first, and the wild plants keep clear of it
  const planted = (layout.planted ?? []).filter((p) => !p.grows && p.x >= x0 && p.x < x0 + TILE_SIZE && p.z >= z0 && p.z < z0 + TILE_SIZE && !valley.isWater(p.x, p.z));
  const beside = (b: { x0: number; x1: number; z0: number; z1: number }, m: number) => b.x1 > x0 - m && b.x0 < x0 + TILE_SIZE + m && b.z1 > z0 - m && b.z0 < z0 + TILE_SIZE + m;
  const yards = made.yards.filter(({ c, box }) => beside(box, 12) && c.some((p) => p.x > x0 - 200 && p.x < x0 + 264 && p.z > z0 - 200 && p.z < z0 + 264));
  const inYard = (x: number, z: number, m: number) => yards.some(({ c, box }) => atLeast(box, x, z) < m && sdPolygon({ x, z }, c) < m);
  const firs = made.firs.filter(({ box }) => beside(box, 0));

  for (const kind of ORDER) {
    const rule = SPECIES[kind].scatter, isTree = TREE_KINDS.includes(kind), big = BEARING.has(kind), evergreen = kind === 'pine' || kind === 'spruce', // firs never turn yellow
       cap = Math.round(rule.perHa * HA);
    const darts = Math.ceil(rule.perHa * HA * 1.5), own = new Points(), out: number[] = [];
    let kept = 0;
    if (kind === 'bush') for (const p of planted) if (p.brush && valley.coverAt(p.x, p.z) > -0.1) {
      out.push(p.x, valley.heightAt(p.x, p.z) - 0.08, p.z, rng() * Math.PI * 2, (p.size ?? 1) * (0.75 + 0.5 * rng()), 0, 0, 2 * rng() - 1, 1, KEEP, 2 + Math.floor(rng() * 4));
      own.add(p.x - x0, p.z - z0);
    }
    if (kind === 'alder' || kind === 'spruce') for (const p of planted) if (!p.brush && Boolean(p.fir) === (kind === 'spruce')) {
      const size = p.size ?? 1, age = p.fruit ? 0.62 : 0.8 + 0.2 * rng(), scale = size * (0.9 + 0.2 * rng());
      out.push(p.x, valley.heightAt(p.x, p.z) - 0.08, p.z, rng() * Math.PI * 2, scale, 0.03 * (2 * rng() - 1), 0.03 * (2 * rng() - 1), (2 * rng() - 1) * (p.fir ? 0.3 : 1) + (p.fir ? 0.12 : 0), age, KEEP, 2 + Math.floor(rng() * 4));
      own.add(p.x - x0, p.z - z0); bearing.add(p.x - x0, p.z - z0);
    }
    for (let d = 0; d < darts && kept < cap; d++) {
      const lx = rng() * TILE_SIZE, lz = rng() * TILE_SIZE, roll = rng(), x = x0 + lx, z = z0 + lz;
      if (own.near(lx, lz, rule.spacing) || bearing.near(lx, lz, CLEARANCE)) continue;
      // Every rule's suitability is zero in water, so skip the rest of the survey there.
      if (valley.isWater(x, z) || valley.coverAt(x, z) < -0.15) continue; // nor in a tilled field
      if (inYard(x, z, big ? TREE_WALL : SMALL_WALL)) continue; // nor in or against a house
      if (onStreet(x, z, big ? TREE_ROAD : SMALL_ROAD)) continue; // nor on a road
      const n = valley.normalAt(x, z), b = valley.biomeAt(x, z);
      site.b = b; site.slope = Math.acos(Math.min(1, n.y)) * RAD2DEG; site.moisture = valley.moistureAt(x, z);
      site.waterDepth = valley.waterDepthAt(x, z); site.wet = false;
      site.patch = Math.max(-1, Math.min(1, noise(x / 15, z / 15) + 0.4 * noise(x / 5 + 9, z / 5)));
      site.edge = 4 * b.forest * (1 - b.forest); site.northness = -n.z; site.height = valley.heightAt(x, z);
      site.fir = valley.firAt(x, z) ?? (firs.some(({ c, box }) => atLeast(box, x, z) < 0 && sdPolygon({ x, z }, c) < 0) ? 1 : 0);
      if (roll >= rule.suit(site)) continue;

      let yaw = rng() * Math.PI * 2;
      if (kind === 'log') {
        // on a slope it came to rest across the hill, not poking out of it
        if (n.y < 0.99) yaw = Math.atan2(-n.x, -n.z) + 0.25 * (yaw / Math.PI - 1);
        const c = Math.cos(yaw) * LOG_REACH, s = -Math.sin(yaw) * LOG_REACH, y = valley.heightAt(x, z);
        if ([-1, -0.5, 0.5, 1].some((k) => Math.abs(valley.heightAt(x + c * k, z + s * k) - y) > 0.8 || inYard(x + c * k, z + s * k, 1) || onStreet(x + c * k, z + s * k, 1))) continue;
      }
      const scale = 0.85 + 0.3 * rng();
      const h = Math.hypot(n.x, n.z) || 1, downhill = 0.15 * (1 - n.y) / h;
      const leanX = 0.04 * (2 * rng() - 1) + downhill * n.x, leanZ = 0.04 * (2 * rng() - 1) + downhill * n.z;
      const tint = (2 * rng() - 1) * (evergreen ? 0.35 : isTree ? 0.5 : 0.25) - 0.12, age = isTree ? 0.15 + 0.85 * Math.pow(rng(), 0.6) : 1;
      const variant = age < 0.45 ? Math.floor(rng() * 2) : 2 + Math.floor(rng() * 4);
      out.push(x, valley.heightAt(x, z) - 0.08, z, yaw, scale, leanX, leanZ, tint, age, 1, variant);
      own.add(lx, lz); if (BEARING.has(kind)) bearing.add(lx, lz);
      kept++;

    }
    data.set(kind, out);
  }

  // Store in `PLANT_KINDS` order; each kept plant was pushed as INSTANCE_STRIDE floats plus its variant.
  // and last what came up by itself in the yards and along the walls, with dice of its own: nothing that was there before moves for it
  const late = (layout.planted ?? []).filter((p) => p.grows && p.x >= x0 && p.x < x0 + TILE_SIZE && p.z >= z0 && p.z < z0 + TILE_SIZE && !valley.isWater(p.x, p.z) && (p.grows === 'bramble' || p.grows === 'branch' || !bearing.near(p.x - x0, p.z - z0, p.grows === 'tree' ? 2.2 : CLEARANCE)));
  const rows = INSTANCE_STRIDE + 1, total = PLANT_KINDS.reduce((s, k) => s + (data.get(k)?.length ?? 0) / rows, 0) + late.length;
  const kindOut = new Uint8Array(total), variantOut = new Uint8Array(total), dataOut = new Float32Array(total * INSTANCE_STRIDE);
  let i = 0;
  PLANT_KINDS.forEach((kind, ki) => {
    const src = data.get(kind) ?? []; // blackberries grow nowhere by themselves
    for (let s = 0; s < src.length; s += rows, i++) {
      kindOut[i] = ki; variantOut[i] = src[s + INSTANCE_STRIDE];
      for (let f = 0; f < INSTANCE_STRIDE; f++) dataOut[i * INSTANCE_STRIDE + f] = src[s + f];
    }
  });
  for (const p of late) {
    if (p.grows === 'bramble') { kindOut[i] = PLANT_KINDS.indexOf('bramble'); variantOut[i] = p.shape === 'wall' ? 1 : 3; dataOut.set([p.x, valley.heightAt(p.x, p.z) - 0.06, p.z, p.turn ?? 0, p.size ?? 1, 0, 0, 0.28 * Math.sin(p.x * 3.7 + p.z * 5.3), 1, KEEP], i++ * INSTANCE_STRIDE); continue; }
    if (p.grows === 'branch') { // on a slope it came to rest across the hill
      const n = valley.normalAt(p.x, p.z), hill = n.y < 0.985; kindOut[i] = PLANT_KINDS.indexOf('branch'); variantOut[i] = 3;
      dataOut.set([p.x, valley.heightAt(p.x, p.z), p.z, hill ? Math.atan2(-n.x, -n.z) : (p.turn ?? 0), p.size ?? 1, 0, 0, Math.sin(p.x * 3.7 + p.z * 5.3), 1, KEEP], i++ * INSTANCE_STRIDE); continue;
    }
    const dice = mulberry32(parseInt(hash([seed, p.x, p.z]), 16)), bush = p.grows === 'bush';
    if (p.grows === 'tree') { // one model of each again: a grown one and a young one
      const fir = p.tree !== 'alder'; kindOut[i] = PLANT_KINDS.indexOf(p.tree ?? 'spruce'); variantOut[i] = p.young ? 1 : 2 + Math.floor(dice() * 2);
      dataOut.set([p.x, valley.heightAt(p.x, p.z) - 0.08, p.z, dice() * Math.PI * 2, p.size ?? 1, 0.05 * (2 * dice() - 1), 0.05 * (2 * dice() - 1), (2 * dice() - 1) * (fir ? 0.35 : 0.5) - 0.12, p.young ? 0.3 + 0.14 * dice() : 0.6 + 0.4 * dice(), KEEP], i++ * INSTANCE_STRIDE); continue;
    }
    kindOut[i] = PLANT_KINDS.indexOf(bush ? 'bramble' : 'fern'); variantOut[i] = bush ? 5 : 3; // one model of each, since every other one is another drawing; and bushes of leaves alone, which cost a third of the wild ones
    dataOut.set([p.x, valley.heightAt(p.x, p.z) - 0.05, p.z, dice() * Math.PI * 2, (p.size ?? 1) * (bush ? 1.15 : 1) * (0.85 + 0.3 * dice()), 0.12 * (dice() - 0.5), 0.12 * (dice() - 0.5), 1.4 * dice() - 0.8, 1, KEEP], i++ * INSTANCE_STRIDE);
  }
  return { tx, tz, plants: { kind: kindOut, variant: variantOut, data: dataOut }, trunks: new Float32Array(0) };
}

/** Every tile of the land, row by row from the north-west corner. `first`: the square in its middle that it began with, if it has grown since. The tiles that were there then are rolled on that. */
export function scatterAll(valley: Valley | null, layout: Pick<Layout, 'seed' | 'size' | 'clear' | 'planted' | 'evergreen' | 'roads' | 'walks'>, first: Valley | null = null, /** Only these. Without `valley`, they are all in the first square. */ only: (tx: number, tz: number) => boolean = () => true): TileData[] {
  const made = survey(layout, layout.seed), out: TileData[] = [], n = tilesOf(valley?.size ?? layout.size), was = first ? tilesOf(first.size) : 0, off = (n - was) / 2, old = (t: number) => t >= off && t < off + was;
  for (let tz = 0; tz < n; tz++) for (let tx = 0; tx < n; tx++) if (only(tx, tz)) out.push(first && old(tx) && old(tz) ? { ...scatterTile(first, tx - off, tz - off, layout.seed, layout, made), tx, tz } : scatterTile(valley!, tx, tz, layout.seed, layout, made));
  return out;
}
