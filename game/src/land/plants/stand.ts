/**
 * Which plants are drawn, and as what. Each tile's plants are kept ready for the chip, sorted into squares of 16 m, and `gather` picks from them: for the camera those it can
 * see, near ones as their near model and the others as the mid one (both while one gives way to the other, see `fade.ts`), and for each shadow map those whose
 * shadow may fall on what it covers. This is done again whenever the camera has moved or turned a little, up to thirty times a second, so nothing is made here in play
 * but the list itself. Pure.
 */
import { INSTANCE_STRIDE, TILE_SIZE, TILES, WORLD_SIZE, type TileData } from '../valley/types';
import { BAND, FADE } from './fade';
import type { PlantModelSet } from './generator';
import { thinned } from './solid';
import { PLANT_KINDS, SPECIES, TREE_KINDS, VARIANTS, type PlantKind } from './species';

export type PlantClass = 'tree' | 'shrub' | 'prop';
export const CLASSES: readonly PlantClass[] = ['tree', 'shrub', 'prop'];
const SHRUBS: PlantKind[] = ['bush', 'juniper', 'blueberry', 'fern'];
export const classOf = (kind: PlantKind): PlantClass => (TREE_KINDS.includes(kind) ? 'tree' : SHRUBS.includes(kind) ? 'shrub' : 'prop');

/** Numbers per plant on the chip: x, y, z, yaw · scale, leanX, leanZ, tint · band, health, phase, how much it bends (see `material.ts`). */
export const GPU_STRIDE = 12;
/** A square of plants (m), and how many to a tile's side. */
const CELL = 16, SIDE = TILE_SIZE / CELL, SPOTS = SIDE * SIDE * CLASSES.length;
/** Lower than this, a plant has been taken away (`wear` and `fell` put it under the ground). */
const GONE = -50;
/** Nearer plants are drawn first, so that what they hide need not be: where one lot ends and the next begins (m). */
const SHELLS = [9, 24, 48];
/** A plant's shadow is drawn while it is nearer than `CAST[0]` m, and `CAST[1]` m more for each metre it is tall; a low sun throws it at most `LONG` times its height. */
const CAST = [10, 14] as const, LONG = 6;
/** No bush's shadow is drawn further off than this (m). */
const CAST_SHRUB = 45;

/** One tile's plants, ready to be drawn, square by square and class by class. */
type Stand = { x0: number; z0: number; lo: number; hi: number; /** Where each lot starts. */ start: Uint32Array; gpu: Float32Array; src: Uint32Array; model: Uint16Array; high: Float32Array; wide: Float32Array };

/** What `gather` looks from. `sides`: the four sides of what the camera sees, as x, y, z, d, pointing in. */
export type Look = {
  x: number; y: number; z: number; sides: ArrayLike<number>; /** The way it faces. */ dir: { x: number; y: number; z: number };
  /** Towards the sun or the moon. */ sun: { x: number; y: number; z: number }; /** Each shadow map covers what is this far in front of the camera (m). */ slabs: readonly (readonly [number, number])[];
};
/** How far each class is drawn as its near model, how far at all, how far off shadows are drawn, and how far the camera may move before the next `gather` (m). */
export type Reach = { near: readonly number[]; far: readonly number[]; cast: number; slack: number };

/** `count` plants of one model, `lod` 0 near or 1 mid, from the `first` in the list on. View 0 is the camera; 1 and on are the shadow maps. */
export type Lot = { view: number; lod: number; model: number; first: number; count: number };

/** Metres a plant's top is moved by the wind for each metre it is tall. */
const BEND = 0.03;

export class Stands {
  private readonly made: (Stand | null)[];
  private readonly at = new Map<number, number>();
  private readonly density: number[]; private readonly kindClass: number[];
  /** The list: `GPU_STRIDE` numbers a plant. */ data = new Float32Array(8192 * GPU_STRIDE);
  /** What is in it, in the order it should be drawn. */ readonly lots: Lot[] = []; count = 0;
  private key = new Uint16Array(8192); private from = new Uint16Array(8192); private nth = new Uint32Array(8192); private n = 0;
  private readonly sum: Uint32Array;
  /** `shells`: draw the near ones first; without it all plants of one model stand together. */
  constructor(private readonly tiles: readonly TileData[], private readonly models: PlantModelSet, private readonly reach: Reach, density: Record<PlantClass, number>, views: number, private readonly shells = true) {
    this.made = tiles.map(() => null); tiles.forEach((t, i) => this.at.set(t.tz * TILES + t.tx, i));
    this.density = PLANT_KINDS.map((k) => density[classOf(k)]); this.kindClass = PLANT_KINDS.map((k) => CLASSES.indexOf(classOf(k)));
    this.sum = new Uint32Array(this.keys * (1 + views) + 1);
  }
  private get keys() { return (SHELLS.length + 1) * 2 * this.models.length; }

  /** Sort a tile's plants the first time it is near enough. */
  private make(i: number): Stand {
    const { tx, tz, plants: { kind, variant, data } } = this.tiles[i], x0 = -WORLD_SIZE / 2 + tx * TILE_SIZE, z0 = -WORLD_SIZE / 2 + tz * TILE_SIZE, spot = new Int16Array(kind.length).fill(-1), start = new Uint32Array(SPOTS + 1);
    const square = (v: number) => Math.min(SIDE - 1, Math.max(0, Math.floor(v / CELL)));
    for (let p = 0; p < kind.length; p++) {
      const s = p * INSTANCE_STRIDE; if (data[s + 9] <= 1 && thinned(data[s + 7], p, this.density[kind[p]])) continue;
      spot[p] = (square(data[s + 2] - z0) * SIDE + square(data[s] - x0)) * CLASSES.length + this.kindClass[kind[p]]; start[spot[p] + 1]++;
    }
    for (let c = 0; c < SPOTS; c++) start[c + 1] += start[c];
    const n = start[SPOTS], next = start.slice(), out: Stand = { x0, z0, lo: Infinity, hi: -Infinity, start, gpu: new Float32Array(n * GPU_STRIDE), src: new Uint32Array(n), model: new Uint16Array(n), high: new Float32Array(n), wide: new Float32Array(n) };
    for (let p = 0; p < kind.length; p++) if (spot[p] >= 0) {
      const at = next[spot[p]]++, s = p * INSTANCE_STRIDE, g = at * GPU_STRIDE, m = kind[p] * VARIANTS + variant[p], model = this.models[m], spec = SPECIES[PLANT_KINDS[kind[p]]].spec, scale = data[s + 4], x = data[s], y = data[s + 1], z = data[s + 2], ph = x * 0.1317 + z * 0.2713;
      for (let k = 0; k < 8; k++) out.gpu[g + k] = data[s + k];
      out.gpu[g + 9] = Math.min(1, data[s + 9]); out.gpu[g + 10] = (ph - Math.floor(ph)) * 2 * Math.PI; out.gpu[g + 11] = ('bends' in spec ? spec.bends * BEND : 0) / (model.height * scale);
      out.src[at] = p; out.model[at] = m; out.high[at] = model.height * scale; out.wide[at] = model.radius * scale; if (y > GONE) { out.lo = Math.min(out.lo, y); out.hi = Math.max(out.hi, y + out.high[at]); }
    }
    return (this.made[i] = out);
  }

  private put(key: number, tile: number, nth: number) {
    if (this.n === this.key.length) { const more = <T extends Uint16Array | Uint32Array>(a: T, b: T) => (b.set(a), b), n = this.n * 2; this.key = more(this.key, new Uint16Array(n)); this.from = more(this.from, new Uint16Array(n)); this.nth = more(this.nth, new Uint32Array(n)); }
    this.key[this.n] = key; this.from[this.n] = tile; this.nth[this.n++] = nth;
  }

  /** Put together the list of what is to be drawn: `data`, `count` and `lots`. */
  gather(o: Look): void {
    const { near, far, cast, slack } = this.reach, { x: ex, y: ey, z: ez, sides, dir } = o, M = this.models.length, K = this.keys, live = this.tiles, slabs = o.slabs, most = Math.max(...far, slabs.length ? cast : 0) + slack;
    const low = Math.max(o.sun.y, 1e-3), long = Math.min(LONG, Math.hypot(o.sun.x, o.sun.z) / low), flat = Math.hypot(o.sun.x, o.sun.z) || 1, sx = (-o.sun.x / flat) * long, sz = (-o.sun.z / flat) * long;
    this.n = 0;
    const lowT = (v: number) => Math.max(0, Math.floor((v - most + WORLD_SIZE / 2) / TILE_SIZE)), highT = (v: number) => Math.min(TILES - 1, Math.floor((v + most + WORLD_SIZE / 2) / TILE_SIZE));
    for (let tz = lowT(ez); tz <= highT(ez); tz++) for (let tx = lowT(ex); tx <= highT(ex); tx++) {
      const ti = this.at.get(tz * TILES + tx); if (ti === undefined) continue;
      const t = this.made[ti] ?? this.make(ti), data = live[ti].plants.data; if (t.lo > t.hi) continue;
      for (let c = 0; c < SIDE * SIDE; c++) {
        const x0 = t.x0 + (c % SIDE) * CELL, z0 = t.z0 + Math.floor(c / SIDE) * CELL, qx = Math.max(x0 - ex, 0, ex - x0 - CELL), qz = Math.max(z0 - ez, 0, ez - z0 - CELL), q = Math.hypot(qx, qz); if (q > most) continue;
        // is any of this square to be seen? Its box, against the four sides
        let seen = true; for (let p = 0; p < 16; p += 4) { const nx = sides[p], ny = sides[p + 1], nz = sides[p + 2]; if ((nx > 0 ? x0 + CELL : x0) * nx + (ny > 0 ? t.hi : t.lo) * ny + (nz > 0 ? z0 + CELL : z0) * nz + sides[p + 3] < -9) { seen = false; break; } }
        for (let k = 0; k < 3; k++) {
          const a = t.start[c * 3 + k], b = t.start[c * 3 + k + 1], show = seen && q < far[k] + slack, dark = slabs.length > 0 && q < (k === 1 ? CAST_SHRUB : cast) + slack, f2 = (far[k] + slack) ** 2; if (a === b || !(show || dark)) continue;
          for (let i = a; i < b; i++) {
            const g = i * GPU_STRIDE, y = data[t.src[i] * INSTANCE_STRIDE + 1]; if (y < GONE) continue;
            const x = t.gpu[g], z = t.gpu[g + 2], h = t.high[i], w = t.wide[i], d2 = (x - ex) ** 2 + (y - ey) ** 2 + (z - ez) ** 2;
            if (show && d2 < f2) {
              let is = true; for (let p = 0; p < 16; p += 4) { const at = x * sides[p] + y * sides[p + 1] + z * sides[p + 2] + sides[p + 3]; if (Math.max(at, at + h * sides[p + 1]) < -w - 0.5) { is = false; break; } }
              if (is) {
                const d = Math.sqrt(d2), key = (this.shells ? (d < SHELLS[0] ? 0 : d < SHELLS[1] ? 1 : d < SHELLS[2] ? 2 : 3) : 0) * 2 * M + t.model[i];
                if (d < near[k] + slack) this.put(key, ti, i); if (d > near[k] - FADE - slack) this.put(key + M, ti, i);
              }
            }
            if (!dark || d2 > Math.min(cast + slack, CAST[0] + slack + CAST[1] * h) ** 2) continue;
            // its foot, its top, and where the shadow of its top falls: is all of that outside one side?
            const tx2 = x + sx * h, tz2 = z + sz * h, more = w + 1 + 0.12 * long * h; let falls = true;
            for (let p = 0; p < 16; p += 4) { const at = x * sides[p] + y * sides[p + 1] + z * sides[p + 2] + sides[p + 3], tip = tx2 * sides[p] + y * sides[p + 1] + tz2 * sides[p + 2] + sides[p + 3]; if (Math.max(at, at + h * sides[p + 1], tip) < -more) { falls = false; break; } }
            if (!falls) continue;
            const foot = (x - ex) * dir.x + (y - ey) * dir.y + (z - ez) * dir.z, head = foot + h * dir.y, tip = foot + (tx2 - x) * dir.x + (tz2 - z) * dir.z, first = Math.min(foot, head, tip) - more - slack, last = Math.max(foot, head, tip) + more + slack;
            for (let v = 0; v < slabs.length; v++) if (first < slabs[v][1] && last > slabs[v][0]) this.put((v + 1) * K + M + t.model[i], ti, i);
          }
        }
      }
    }
    this.lay(M, K);
  }

  /** The plants that were picked, sorted into their lots. */
  private lay(M: number, K: number) {
    const { n, key, from, nth, sum } = this; sum.fill(0); this.lots.length = 0; this.count = n;
    for (let i = 0; i < n; i++) sum[key[i] + 1]++;
    for (let k = 0; k + 1 < sum.length; k++) { const count = sum[k + 1], v = Math.floor(k / K), r = k % K; if (count) this.lots.push({ view: v, lod: Math.floor(r / M) % 2, model: r % M, first: sum[k], count }); sum[k + 1] += sum[k]; }
    if (n * GPU_STRIDE > this.data.length) this.data = new Float32Array(Math.max(n * GPU_STRIDE, this.data.length * 2));
    const out = this.data;
    for (let i = 0; i < n; i++) {
      const t = this.made[from[i]]!, g = nth[i] * GPU_STRIDE, at = sum[key[i]]++ * GPU_STRIDE; for (let f = 0; f < GPU_STRIDE; f++) out[at + f] = t.gpu[g + f];
      out[at + 1] = this.tiles[from[i]].plants.data[t.src[nth[i]] * INSTANCE_STRIDE + 1];
      out[at + 8] = key[i] >= K ? BAND.cast : this.kindClass[Math.floor(t.model[nth[i]] / VARIANTS)] * 2 + (Math.floor((key[i] % K) / M) % 2);
    }
  }

  /** The numbers of the tree or the broken tree that stands at (x, z), and what it is; null if none does. */
  find(x: number, z: number): { tile: TileData; at: number; model: number } | null {
    for (const t of this.tiles) {
      const x0 = -WORLD_SIZE / 2 + t.tx * TILE_SIZE, z0 = -WORLD_SIZE / 2 + t.tz * TILE_SIZE; if (x < x0 - 1 || x > x0 + TILE_SIZE + 1 || z < z0 - 1 || z > z0 + TILE_SIZE + 1) continue;
      const { kind, variant, data } = t.plants;
      for (let i = 0; i < kind.length; i++) {
        const s = i * INSTANCE_STRIDE, k = PLANT_KINDS[kind[i]];
        if (Math.abs(data[s] - x) < 0.06 && Math.abs(data[s + 2] - z) < 0.06 && data[s + 1] > GONE && (TREE_KINDS.includes(k) || k === 'snag')) return { tile: t, at: s, model: kind[i] * VARIANTS + variant[i] };
      }
    }
    return null;
  }
  /** One plant on its own, for the chip: number `at` of its tile, drawn whole. */
  one(tile: TileData, at: number, model: number): Float32Array {
    const { data } = tile.plants, spec = SPECIES[this.models[model].kind].spec, ph = data[at] * 0.1317 + data[at + 2] * 0.2713;
    return new Float32Array([...data.subarray(at, at + 8), BAND.cast, Math.min(1, data[at + 9]), (ph - Math.floor(ph)) * 2 * Math.PI, ('bends' in spec ? spec.bends * BEND : 0) / (this.models[model].height * data[at + 4])]);
  }
  /** How tall this one is (m). */
  tall(tile: TileData, at: number, model: number) { return this.models[model].height * tile.plants.data[at + 4]; }
}
