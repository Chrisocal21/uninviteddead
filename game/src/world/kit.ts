/**
 * A small carpenter: boxes, beams and flat faces in the building photos, merged into as few meshes as possible.
 * From Open Most Days (`game/src/world/kit.ts`), with only the layers this game uses, and for each corner how high it is, how far under the top of its wall, and whether it is indoors.
 */
import { BufferAttribute, BufferGeometry } from 'three/webgpu';
import { town } from './age';
import props from './props.json';

/** The order the pictures are stacked in. The photos (`tools/assets/walls.py`) come first, then the pictures we painted (`tools/assets/signs.py`, `goods.py`). */
export const PHOTOS = ['brick', 'paintbrick', 'concrete', 'stucco', 'siding', 'cedar', 'shakes', 'planks', 'boards', 'tin', 'steel', 'block', 'stone', 'seam', 'shutter', 'shingles', 'shingle', 'bitumen', 'paint', 'wood', 'plywood', 'plain', 'panel', 'floor', 'checker', 'tile', 'lino', 'carpet', 'ceiling', 'cloth', 'leather'] as const;
export const PAINTINGS = ['signs1', 'signs2', 'signs3', 'signs4', 'boards_', 'papers', 'paper1', 'paper2', 'paper3', 'goods1', 'goods2'] as const;
/** The pictures of the things that stand about (`things.ts`, `tools/assets/props.py`). */
export const SHEETS = Array.from({ length: props.sheets }, (_, i) => `props${i + 1}` as const);
export const LAYERS: readonly ((typeof PHOTOS)[number] | (typeof PAINTINGS)[number] | (typeof SHEETS)[number])[] = [...PHOTOS, ...PAINTINGS, ...SHEETS];
const FIRST_SHEET = PHOTOS.length + PAINTINGS.length;
/** Kinds that are one of the photos in a color of their own. */
const PAINTED = {
  trim: ['paint', [0.93, 0.93, 0.93]], house_trim: ['paint', [1, 1, 1]], door: ['paint', [0.25, 0.149, 0.155]], green: ['boards', [0.093, 0.16, 0.117]], house_roof: ['seam', [0.162, 0.182, 0.2]], asphalt: ['shingles', [0.91, 1, 1]],
} as const satisfies Record<string, [(typeof LAYERS)[number], [number, number, number]]>;
export type Layer = (typeof LAYERS)[number] | keyof typeof PAINTED;
/** Metres across one repeat of a photo, by the size of its bricks and boards. */
const SPAN: Record<(typeof PHOTOS)[number], number> = {
  brick: 1.6, paintbrick: 1.65, concrete: 3, stucco: 2.6, siding: 1.5, cedar: 1.8, shakes: 1.4, planks: 1.45, boards: 1.9, tin: 1.5, steel: 1.6, block: 2.1, stone: 2, seam: 2, shutter: 2, shingles: 2.3, shingle: 2.8, bitumen: 2.7,
  paint: 1.3, wood: 1.2, plywood: 1.2, plain: 2.4, panel: 1.4, floor: 1.6, checker: 1.24, tile: 0.7, lino: 1.3, carpet: 1.7, ceiling: 3.6, cloth: 0.4, leather: 0.5,
};
/** `span`: metres across one repeat, when it is not the usual. */
export type Look = { layer: Layer; tint?: [number, number, number]; rough?: number; span?: number };
export type V = [number, number, number];
/** Something with a shape and pictures of its own: `n` corners as parts of its box (`lo`, and `by` for each of 65535 steps), which sheet each is on, and how much of the sky it sees (255: all of it). */
export type Shape = { n: number; pos: Uint16Array; uv: Uint16Array; idx: Uint16Array; nor: Int8Array; sheet: Uint8Array; shade: Uint8Array; lo: V; by: V };
/** Which photo a kind is, and the color it is washed in. */
export function photoOf(layer: Layer): { index: number; wash: readonly [number, number, number] } { const p = (PAINTED as Record<string, readonly [string, readonly [number, number, number]]>)[layer]; return { index: LAYERS.indexOf((p ? p[0] : layer) as (typeof LAYERS)[number]), wash: p ? p[1] : [1, 1, 1] }; }

const sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const len = (a: V) => Math.hypot(...a);
const unit = (a: V): V => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
/** Under nothing: as far below a top as is still told apart (m). */
const OPEN = 9;

/** Ends of boards smaller than this are left out (m²): nobody sees them, and there are a great many. */
const TINY = 0.0045;
const part = (v: number) => Math.round(Math.min(1, Math.max(0, v)) * 65535);
/** Room for as much again. */
const twice = <T extends Float32Array | Int8Array | Uint8Array | Uint16Array | Uint32Array>(a: T): T => { const b = new (a.constructor as new (n: number) => T)(a.length * 2); b.set(a as never); return b; };
/**
 * What `_layer` holds, each as a part of one in 16 bits: which picture, how high over its floor the corner is, how far under the top of its wall, and whether it is indoors with how old it is (`whereOf`).
 * Not half floats: three r186 stores those twice as wide as it then reads them, and every second number comes out as 0.
 */
export const PACK = { pictures: 65535 / 256, low: -16, tall: 80, under: OPEN } as const;
/** The picture a corner has, from the first number of `_layer`. */
export const pictureAt = (part: number) => Math.round(part * PACK.pictures);
/** Indoors and how old go into one number: 0 is outdoors and 1 indoors with all their years, and the newer it is, the nearer to the middle. */
const YOUNG = 0.49;
export const whereOf = (part: number) => ({ indoors: part > 0.5, age: 1 - Math.min(part, 1 - part) / YOUNG });
const placed = (indoors: boolean, age: number) => { const young = (1 - age) * YOUNG; return Math.round((indoors ? 1 - young : young) * 65535); };

/** Takes a stretch out of a finished mesh: its triangles shrink to nothing, and nothing else is drawn again. */
export function blank(g: BufferGeometry, from: number, to: number) { const i = g.index!; if (to <= from) return; i.array.fill(i.array[from], from, to); i.needsUpdate = true; }

/** The same, for a stretch that may come back: gives what was there. */
export function hide(g: BufferGeometry, from: number, to: number): Uint16Array | Uint32Array { const was = (g.index!.array as Uint16Array | Uint32Array).slice(from, to); blank(g, from, to); return was; }
/** And puts it back. */
export function unhide(g: BufferGeometry, from: number, was: Uint16Array | Uint32Array) { const i = g.index!; (i.array as Uint16Array | Uint32Array).set(was, from); i.needsUpdate = true; }
/** What is for sale on a shelf, and what lies there once that is gone. Only one of the two shows. */
export type Ware = 'goods' | 'rest';

export class Kit {
  /** Corners and thirds of triangles so far, and the packed numbers: they grow by themselves. */
  private n = 0; private m = 0;
  private pos = new Float32Array(192); private nor = new Int8Array(256); private uv = new Float32Array(128); private col = new Uint8Array(256); private lay = new Uint16Array(256); private idx = new Uint32Array(384);
  private ox = 0; private oy = 0; private oz = 0; private c = 1; private s = 0;
  private riseX = 0; private riseZ = 0;
  /** Everything is drawn from here, turned like this, as long as it is set: for a big thing of many frames that is built round its own middle (`grounds.ts`). */
  base: { x: number; z: number; yaw: number } | null = null;
  /** The top of the wall being drawn, over the frame's own zero: rain runs down from there, and the eaves shade it. Null when there is none. */
  top: number | null = null;
  /** What is drawn now is in a room: it gets stains and dust there, and no moss. */
  indoors = false;
  /** How old what is drawn now is (`age.ts`): 0 clean, 1 eighteen years. Dirt, streaks and moss follow from it. */
  age = town.age;

  /** Work in a frame at (x, y, z) turned by `yaw` about y (yaw 0: front faces +z) until the next call. */
  at(x: number, y: number, z: number, yaw = 0, riseX = 0, riseZ = 0): this { const b = this.base; if (b) { const c = Math.cos(b.yaw), s = Math.sin(b.yaw), u = x; x = b.x + u * c + z * s; z = b.z - u * s + z * c; yaw += b.yaw; } this.ox = x; this.oy = y; this.oz = z; this.c = Math.cos(yaw); this.s = Math.sin(yaw); this.riseX = riseX; this.riseZ = riseZ; return this; }
  /** Moves the frame being worked in, along its own ways. */
  shift(x: number, y: number, z: number): this { const p = this.spot(x, y, z); this.ox = p.x; this.oy = p.y; this.oz = p.z; return this; }
  get triangles() { return this.m / 3; }
  /** Where a spot in the frame being worked in is in the world. */
  spot(x: number, y: number, z: number) { return { x: this.ox + x * this.c + z * this.s, y: this.oy + y, z: this.oz - x * this.s + z * this.c }; }
  /** Corners of triangles so far: what is drawn between two of these can be taken out of the finished mesh again (`blank`). */
  get thirds() { return this.m; }
  /** Corners so far. */
  get points() { return this.n; }
  /** Turns all that was drawn since `since` (`points`) by `angle` round a line through `p`, `about` being the way it runs: what came loose at one end, and hangs. Both in the frame being worked in. */
  tip(since: number, p: V, about: V, angle: number): this {
    const { pos, nor, lay } = this, o = this.spot(...p), [ax, ay, az] = unit([about[0] * this.c + about[2] * this.s, about[1], about[2] * this.c - about[0] * this.s]), c = Math.cos(angle), s = Math.sin(angle);
    const turned = (x: number, y: number, z: number): V => { const d = (ax * x + ay * y + az * z) * (1 - c); return [x * c + (ay * z - az * y) * s + ax * d, y * c + (az * x - ax * z) * s + ay * d, z * c + (ax * y - ay * x) * s + az * d]; };
    for (let i = since; i < this.n; i++) {
      const a = i * 3, b = i * 4, [x, y, z] = turned(pos[a] - o.x, pos[a + 1] - o.y, pos[a + 2] - o.z), n = turned(nor[b], nor[b + 1], nor[b + 2]);
      pos[a] = o.x + x; pos[a + 1] = o.y + y; pos[a + 2] = o.z + z; for (let k = 0; k < 3; k++) nor[b + k] = Math.round(Math.min(127, Math.max(-127, n[k]))); const high = pos[a + 1] - this.oy; lay[b + 1] = part((high - PACK.low) / PACK.tall); if (this.top !== null) lay[b + 2] = part((this.top - high) / OPEN);
    }
    return this;
  }
  /** Every triangle drawn between two counts of `thirds`, as x, y, z of its three corners in the world. The nine numbers are the same array every time. `corner`: its first corner, for `paintAt`. */
  each(from: number, to: number, see: (t: Float32Array, corner: number) => void): void { const t = new Float32Array(9); for (let i = from; i < to; i += 3) { for (let k = 0; k < 3; k++) { const a = this.idx[i + k] * 3; t[k * 3] = this.pos[a]; t[k * 3 + 1] = this.pos[a + 1]; t[k * 3 + 2] = this.pos[a + 2]; } see(t, this.idx[i]); } }
  /** Which picture a corner has, and what that is colored with (0 to 1). */
  paintAt(corner: number): { layer: (typeof LAYERS)[number]; tint: V } { const b = corner * 4; return { layer: LAYERS[this.lay[b] / 256], tint: [this.col[b] / 255, this.col[b + 1] / 255, this.col[b + 2] / 255] }; }

  /** Where the goods are, and the rest, as thirds from and to. Whoever draws it takes them out after each thing (`roomsView.ts`). */
  wares: { as: Ware; from: number; to: number }[] = [];
  /** Whatever `draw` draws in this kit is goods, or the rest. */
  ware(as: Ware, draw: () => void): this { const from = this.m; draw(); const last = this.wares.at(-1); if (this.m > from) { if (last && last.as === as && last.to === from) last.to = this.m; else this.wares.push({ as, from, to: this.m }); } return this; }

  /** One corner: where it is, which way its face looks, where on the picture it lies. */
  private corner(p: V, n: V, u: number, v: number, index: number, tint: V, rough: number) {
    if (this.n * 4 >= this.col.length) { this.pos = twice(this.pos); this.nor = twice(this.nor); this.uv = twice(this.uv); this.col = twice(this.col); this.lay = twice(this.lay); }
    const { c, s, pos, nor, col, lay } = this, i = this.n++, a = i * 3, b = i * 4, [x, y, z] = p;
    pos[a] = this.ox + x * c + z * s; pos[a + 1] = this.oy + y + x * this.riseX + z * this.riseZ; pos[a + 2] = this.oz - x * s + z * c;
    nor[b] = Math.round((n[0] * c + n[2] * s) * 127); nor[b + 1] = Math.round(n[1] * 127); nor[b + 2] = Math.round((n[2] * c - n[0] * s) * 127);
    this.uv[i * 2] = u; this.uv[i * 2 + 1] = v;
    for (let k = 0; k < 3; k++) col[b + k] = Math.round(Math.min(1, tint[k]) * 255); col[b + 3] = Math.round(rough * 255);
    lay[b] = index * 256; lay[b + 1] = part((y - PACK.low) / PACK.tall); lay[b + 2] = this.top === null ? 65535 : part((this.top - y) / OPEN); lay[b + 3] = placed(this.indoors, this.age);
  }
  private three(a: number, b: number, c: number) { if (this.m + 3 > this.idx.length) this.idx = twice(this.idx); this.idx[this.m++] = a; this.idx[this.m++] = b; this.idx[this.m++] = c; }
  private turned(n: V): V { return this.riseX || this.riseZ ? unit([n[0] - n[1] * this.riseX, n[1], n[2] - n[1] * this.riseZ]) : n; }

  /**
   * What is drawn now is thin and fixed to a wall that faces +z: a molding, a picture frame. The light in a room is kept in squares, and one that lies in a wall has the light of
   * the darker room beside it. The edges of such things lean into the room, as if they were softly rounded, so they are lit by it and not by the wall.
   */
  thin = false;
  /** A flat face; corners anticlockwise from outside. `u` runs from the first corner to the second. The picture starts at `from`, so pieces of one wall that share it line up. Bricks and boards on an upright wall are counted from the floor, so they run on round a corner. `facing`: say which way it looks if the first, second and last corner are in one line; or one for each corner, for something that is round. `along`: which way its picture runs, if not from the first corner to the second. */
  face(points: V[], look: Look, from: V = points[0], facing?: V | V[], along?: V, /** A tint for each corner, instead of the one of the look: what shades off softly. */ tints?: readonly V[]): this {
    const { index, wash } = photoOf(look.layer), k = look.span ?? SPAN[LAYERS[index] as keyof typeof SPAN] ?? 0.95, [a, b] = points, ux = unit(along ?? sub(b, a)), round = Array.isArray(facing?.[0]) ? (facing as V[]) : null, n = round ? round[0] : (facing as V | undefined) ?? unit(cross(sub(b, a), sub(points[points.length - 1], a))), vx = cross(n, ux);
    const t = look.tint ?? [1, 1, 1], tint = t.map((v, i) => v * wash[i]) as V, base = this.points, shift = (from[0] * 0.37 + from[2] * 0.61 + from[1] * 0.13) % 1, wall = Math.abs(n[1]) < 0.02 && Math.abs(ux[1]) < 0.02, way = this.turned(this.thin && Math.abs(n[2]) < 0.3 ? unit([n[0], n[1], 0.9]) : n);
    for (let i = 0; i < points.length; i++) {
      const p = points[i], d = sub(p, from);
      this.corner(p, round ? this.turned(round[i]) : way, (d[0] * ux[0] + d[1] * ux[1] + d[2] * ux[2]) / k + shift, wall ? (p[1] * Math.sign(vx[1])) / k : (d[0] * vx[0] + d[1] * vx[1] + d[2] * vx[2]) / k + shift, index, tints ? (tints[i].map((v, j) => v * wash[j]) as V) : tint, look.rough ?? 0.92);
    }
    for (let i = 2; i < points.length; i++) this.three(base, base + i - 1, base + i);
    return this;
  }

  /** A flat piece with one part of a picture on it, not repeated: a sign, a poster, a rug. `part`: left, bottom, right and top of it on its sheet (0 to 1). Corners as in `face`, from the lower left one. */
  picture(points: [V, V, V, V], look: Look, [u0, v0, u1, v1]: readonly [number, number, number, number]): this {
    const { index, wash } = photoOf(look.layer), [a, b, , d] = points, n = this.turned(unit(cross(sub(b, a), sub(d, a)))), tint = (look.tint ?? [1, 1, 1]).map((v, i) => v * wash[i]) as V, base = this.points;
    points.forEach((p, i) => this.corner(p, n, i === 1 || i === 2 ? u1 : u0, i > 1 ? v1 : v0, index, tint, look.rough ?? 0.92));
    this.three(base, base + 1, base + 2); this.three(base, base + 2, base + 3); return this;
  }

  /** A squared timber or slab from `a` to `b`: `w` across, `h` tall (measured square to it), its middle on the line. `cut`: its two ends can be seen; thin ones have none otherwise. */
  beam(a: V, b: V, w: number, h: number, look: Look, up: V = [0, 1, 0], cut = w * h >= TINY): this {
    const d = unit(sub(b, a)), r = unit(cross(d, Math.abs(d[0] * up[0] + d[1] * up[1] + d[2] * up[2]) > 0.99 ? [1, 0, 0] : up)), u = cross(r, d);
    const q = (e: V, i: number, j: number): V => [0, 1, 2].map((k) => e[k] + r[k] * i * (w / 2) + u[k] * j * (h / 2)) as V;
    this.face([q(a, 1, -1), q(b, 1, -1), q(b, 1, 1), q(a, 1, 1)], look).face([q(b, -1, -1), q(a, -1, -1), q(a, -1, 1), q(b, -1, 1)], look);
    this.face([q(a, 1, 1), q(b, 1, 1), q(b, -1, 1), q(a, -1, 1)], look).face([q(b, 1, -1), q(a, 1, -1), q(a, -1, -1), q(b, -1, -1)], look);
    return !cut ? this : this.face([q(a, -1, -1), q(a, 1, -1), q(a, 1, 1), q(a, -1, 1)], look).face([q(b, 1, -1), q(b, -1, -1), q(b, -1, 1), q(b, 1, 1)], look);
  }

  /** A board on a wall (the wall faces +z): its front and its four edges. */
  slab(x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, look: Look): this {
    const t = z1 - z0, was = this.thin; this.face([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], look); if (this.indoors && t < 0.08 && z0 < 0.03) this.thin = true;
    if ((x1 - x0) * t > TINY) this.face([[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], look).face([[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], look);
    if ((y1 - y0) * t >= TINY) this.face([[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], look).face([[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], look);
    this.thin = was; return this;
  }

  /** A box standing on `y`, centred on (x, z). */
  box(x: number, y: number, z: number, w: number, h: number, d: number, look: Look): this {
    return w >= d ? this.beam([x - w / 2, y + h / 2, z], [x + w / 2, y + h / 2, z], d, h, look) : this.beam([x, y + h / 2, z - d / 2], [x, y + h / 2, z + d / 2], w, h, look);
  }

  /** Something made elsewhere (`things.ts`) at (x, y, z), turned by `yaw`, as big as it is times `size`. `lean`: tipped forward (radians). */
  thing(s: Shape, x: number, y: number, z: number, yaw = 0, size: number | V = 1, tint: V = [1, 1, 1], rough = 0.92, lean = 0): this {
    const [kx, ky, kz] = typeof size === 'number' ? [size, size, size] : size, c = Math.cos(yaw), t = Math.sin(yaw), cl = Math.cos(lean), sl = Math.sin(lean), base = this.n, { pos, nor, uv, idx, sheet, shade, lo, by } = s, paint: V = [0, 0, 0];
    for (let i = 0; i < s.n; i++) {
      const a = i * 3, px = (lo[0] + pos[a] * by[0]) * kx, h = (lo[1] + pos[a + 1] * by[1]) * ky, q = (lo[2] + pos[a + 2] * by[2]) * kz, py = h * cl - q * sl, pz = h * sl + q * cl;
      const l = Math.hypot(nor[a] / kx, nor[a + 1] / ky, nor[a + 2] / kz) || 1, nx = nor[a] / kx / l, m = nor[a + 1] / ky / l, o = nor[a + 2] / kz / l, ny = m * cl - o * sl, nz = m * sl + o * cl, open = shade[i] / 255; for (let j = 0; j < 3; j++) paint[j] = tint[j] * open;
      this.corner([x + px * c + pz * t, y + py, z - px * t + pz * c], [nx * c + nz * t, ny, nz * c - nx * t], (uv[i * 2] / 65535) * 3 - 1, (uv[i * 2 + 1] / 65535) * 3 - 1, FIRST_SHEET + sheet[i], paint, rough);
    }
    for (let i = 0; i < idx.length; i += 3) this.three(base + idx[i], base + idx[i + 1], base + idx[i + 2]);
    return this;
  }

  /** A post, square, from the ground up. */
  post(x: number, y: number, z: number, t: number, h: number, look: Look): this { return this.beam([x, y, z], [x, y + h, z], t, t, look, [0, 0, 1]); }

  /** All of them in one shape, with Uint32 places. `starts` gets where each begins in it: corners, and thirds of triangles. */
  static shapes(all: Kit[], starts: Map<Kit, [points: number, thirds: number]>): BufferGeometry {
    let n = 0, m = 0; for (const k of all) { starts.set(k, [n, m]); n += k.n; m += k.m; }
    const g = new BufferGeometry(), pos = new Float32Array(n * 3), idx = new Uint32Array(m), nor = new Int8Array(n * 4), uv = new Float32Array(n * 2), col = new Uint8Array(n * 4), lay = new Uint16Array(n * 4);
    for (const k of all) { const [a, b] = starts.get(k)!; pos.set(k.pos.subarray(0, k.n * 3), a * 3); nor.set(k.nor.subarray(0, k.n * 4), a * 4); uv.set(k.uv.subarray(0, k.n * 2), a * 2); col.set(k.col.subarray(0, k.n * 4), a * 4); lay.set(k.lay.subarray(0, k.n * 4), a * 4); for (let i = 0; i < k.m; i++) idx[b + i] = k.idx[i] + a; }
    g.setAttribute('position', new BufferAttribute(pos, 3)); g.setAttribute('normal', new BufferAttribute(nor, 4, true)); g.setAttribute('uv', new BufferAttribute(uv, 2)); g.setAttribute('color', new BufferAttribute(col, 4, true)); g.setAttribute('_layer', new BufferAttribute(lay, 4, true)); g.setIndex(new BufferAttribute(idx, 1)); g.computeBoundingSphere(); return g;
  }
  /** Nothing is looked up in it or drawn with it any more: its numbers are in the meshes now, and here they would lie a second time. */
  done(): void { this.pos = new Float32Array(0); this.nor = new Int8Array(0); this.uv = new Float32Array(0); this.col = new Uint8Array(0); this.lay = new Uint16Array(0); this.idx = new Uint32Array(0); }
  geometry(): BufferGeometry {
    const g = new BufferGeometry(), { n } = this;
    g.setAttribute('position', new BufferAttribute(this.pos.slice(0, n * 3), 3));
    g.setAttribute('normal', new BufferAttribute(this.nor.slice(0, n * 4), 4, true));
    g.setAttribute('uv', new BufferAttribute(this.uv.slice(0, n * 2), 2));
    g.setAttribute('color', new BufferAttribute(this.col.slice(0, n * 4), 4, true));
    g.setAttribute('_layer', new BufferAttribute(this.lay.slice(0, n * 4), 4, true));
    g.setIndex(new BufferAttribute(n < 65535 ? new Uint16Array(this.idx.subarray(0, this.m)) : this.idx.slice(0, this.m), 1));
    g.computeBoundingSphere();
    return g;
  }
}
