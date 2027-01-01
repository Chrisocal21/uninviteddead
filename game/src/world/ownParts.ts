/** What the buildings with a drawing of their own (`ownView.ts`) are put together from: walls in the building's own frame, gables, and roofs of flat pieces. The windows and doors come from `facade.ts`. */
import { luck, since } from './age';
import { quad, shaded, wallFace, windowIn, type Crew, type Pair, type V, type WindowLook } from './facade';
import { look } from './fronts';
import type { Hole } from './inside';
import type { Kit, Look } from './kit';
import type { Base } from './own';
import { written } from './painted';
import type { Behind } from './panes';
import { dice } from './shards';

export const BASE = look('concrete', 0.72), BARE = look('planks', 0.5, 0.42, 0.34), METAL = look('plain', 0.3, 0.3, 0.29, 0.5), IRON = look('plain', 0.05, 0.05, 0.052, 0.5);
const THICK = 0.14;
/** Wood with fresh paint on it. The picture is laid so small that its grain runs into one: bare, it looks like plaster from near by. */
export const smooth = (r: number, g: number, b: number, rough = 0.6): Look => ({ ...look('plain', r, g, b, rough), span: 0.25 });

/** Works in the building's own frame until `done`. `floor`: how high its floor is over the sea. */
export class Frame {
  constructor(readonly c: Crew, base: Base, readonly floor: number, readonly low: number) { for (const k of this.all) k.base = base; this.home(); }
  private get all() { const { shell, trim, panes, close } = this.c; return close ? [shell, trim, panes, close] : [shell, trim, panes]; }
  private get kits() { const { shell, trim, close } = this.c; return close ? [shell, trim, close] : [shell, trim]; }
  /** The building's own middle, on its floor. */
  home(y = 0): this { for (const k of this.kits) { k.at(0, this.floor + y, 0); k.top = null; } return this; }
  /** The outside of the wall from `a` to `b`, with the building behind it on the left hand: x along it, z out. How long it is. */
  wall([ax, az]: readonly [number, number], [bx, bz]: readonly [number, number], top: number | null): number {
    const L = Math.hypot(bx - ax, bz - az), yaw = Math.atan2(-(bz - az) / L, (bx - ax) / L); for (const k of this.all) k.at(ax, this.floor, az, yaw); for (const k of this.kits) k.top = top; return L;
  }
  /** What it stands on, down into the ground. */
  foot(L: number, l: Look, from = -0.12, out = 0.03): void { const { shell } = this.c, top = shell.top; shell.top = null; quad(shell, 0, L, this.low - this.floor, from, out, l, [0, 0, 0]); if (out > 0) shell.face([[0, from, out], [L, from, out], [L, from, 0], [0, from, 0]], l); shell.top = top; }
  done(): void { this.home(); for (const k of this.all) k.base = null; }
}
/** The corners of a flat piece, in the order in which it is seen from the side `n` points to. */
export const seen = (p: V[], n: V): V[] => { const [a, b, c] = p, u = b.map((v, i) => v - a[i]), w = c.map((v, i) => v - a[i]); return (u[1] * w[2] - u[2] * w[1]) * n[0] + (u[2] * w[0] - u[0] * w[2]) * n[1] + (u[0] * w[1] - u[1] * w[0]) * n[2] < 0 ? [...p].reverse() : p; };
/** Letters on what is being drawn, in place: `z` over the wall. */
export function writing({ trim }: Pick<Crew, 'trim'>, text: string, x: number, y: number, high: number, step: number, z: number, l: ReturnType<typeof look>) { for (const s of written(text, x, y, high, step)) trim.face([[s.l0, s.y0, z], [s.r0, s.y0, z], [s.r1, s.y1, z], [s.l1, s.y1, z]], l, [0, 0, 0], [0, 0, 1], [1, 0, 0]); }
export const room = (x0: number, x1: number, y0: number, high: number, deep: number, kind: Behind['kind'], lot: number): Behind => ({ x0, x1, y0, y1: y0 + high, deep, kind, luck: lot });

/** A wall with its holes, and over it the gable up to `peak` in its middle, if it has one. */
export function gabled(k: Kit, L: number, top: number, holes: Hole[], l: Look, peak: number | null = null, a = 0, b = L) { wallFace(k, L, -0.12, top, holes, l); if (peak !== null) k.face([[a, top, 0], [b, top, 0], [(a + b) / 2, peak, 0]], l, [0, 0, 0]); }
/** Broad boards under the slopes of a gable from `a` to `b`, that stand up on the wall. `w`: how wide. */
export function rakes(k: Kit, a: number, b: number, top: number, peak: number, w: number, l: Look, z = 0.03) {
  const m = (a + b) / 2, rise = (peak - top) / (m - a), down = w * Math.hypot(1, rise); for (const s of [-1, 1]) { const e = s < 0 ? a : b, p: V[] = [[e, top - down, z], [m, peak - down, z], [m, peak, z], [e, top, z]]; k.face(s < 0 ? p : [p[1], p[0], p[3], p[2]], l, undefined, [0, 0, 1], [s * -(m - a), s < 0 ? peak - top : peak - top, 0]).face(s < 0 ? [[a, top - down, 0], [m, peak - down, 0], p[1], p[0]] : [[m, peak - down, 0], [b, top - down, 0], p[0], p[1]], shaded(l, 0.7)); }
}
/** One flat piece of a roof, seen from above and from below: any outline without a dent. `eave`: which way its shingles run. */
export function slab(k: Kit, pts: V[], cover: Look, under: Look, eave: V) {
  const [a, b, c] = pts, u: V = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v: V = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], n: V = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], top = n[1] > 0 ? pts : [...pts].reverse(), up = n[1] > 0 ? n : n.map((w) => -w) as V;
  // the shingles lie the right way up on every slope
  const way = up[2] * eave[0] - up[0] * eave[2] > 0 ? eave.map((w) => -w) as V : eave; k.face(top.map(([x, y, z]): V => [x, y + THICK, z]), cover, undefined, undefined, way).face([...top].reverse(), under);
}
export type Saddle = { x0: number; x1: number; z0: number; z1: number; eave: number; ridge: number; /** How far it hangs over at the eaves, and at the two gables. */ out?: number; ends?: [number, number] };
/** A roof of two slopes with its ridge along z. */
export function saddle(c: Pair, { x0, x1, z0, z1, eave, ridge, out = 0.45, ends = [0.45, 0.45] }: Saddle, cover: Look, edge: Look, rake: [boolean, boolean] = [true, true]) {
  const X = (x0 + x1) / 2, half = (x1 - x0) / 2, low = eave - ((ridge - eave) / half) * out, a = z0 - ends[0], b = z1 + ends[1], under = shaded(edge, 0.6), { shell } = c;
  for (const s of [-1, 1]) { const x = X + s * (half + out); slab(shell, [[x, low, a], [x, low, b], [X, ridge, b], [X, ridge, a]], cover, under, [0, 0, 1]); shell.beam([x, low + 0.05, a], [x, low + 0.05, b], 0.05, 0.22, edge); for (const [i, z] of [a, b].entries()) if (rake[i]) shell.beam([x, low + 0.05, z], [X, ridge + 0.05, z], 0.05, 0.24, edge); }
  shell.beam([X, ridge + THICK, a], [X, ridge + THICK, b], 0.26, 0.05, shaded(cover, 0.85)); return low;
}
/** Where the winters took the shingles: bare boards in rows, on the slope that starts at `o` and goes along `u` and up `v` (each 1 m long). */
export function bare(k: Kit, o: V, u: V, v: V, r: number, seed: number) {
  const rows = Math.max(2, Math.round((2 * r) / 0.3)), at = (x: number, y: number): V => [0, 1, 2].map((i) => o[i] + u[i] * x + v[i] * y + (i === 1 ? THICK + 0.035 : 0)) as V;
  for (let j = 0; j < rows; j++) { const y = -r + ((j + 0.5) * 2 * r) / rows, w = Math.sqrt(Math.max(0.05, r * r - y * y)), a = -w * (0.7 + 0.5 * luck(seed, j, 'bare left')), b = w * (0.7 + 0.5 * luck(seed, j, 'bare right')), p = [at(a, y - r / rows), at(b, y - r / rows), at(b, y + r / rows), at(a, y + r / rows)], up = u[2] * v[0] - u[0] * v[2] > 0; k.face(up ? p : [...p].reverse(), BARE, undefined, undefined, u); }
}
/** The windows of one wall. Some of them were boarded up in the first months. `head`: a broad board over each. */
export function windows(c: Crew, holes: Hole[], o: WindowLook, L: number, head = false, kind: Behind['kind'] = 'work', high = 3.4, share = 0.16) {
  const age = c.years?.age ?? 0; for (const h of holes) {
    const p = c.trim.spot((h.from + h.to) / 2, h.y0, 0), lot = luck(p.x, p.z, 'boarded'), shut = lot < share * since(age, 0.02, 0.1); if (head) c.trim.slab(h.from - 0.2, h.to + 0.2, h.y1 + 0.13, h.y1 + 0.3, 0, 0.05, o.trim).slab(h.from - 0.26, h.to + 0.26, h.y1 + 0.3, h.y1 + 0.35, 0, 0.11, o.trim);
    windowIn(c, h, o, room(0.2, L - 0.2, Math.max(0, h.y0 - 1.1), high, 6, kind, Math.floor(luck(p.x, p.z, 'room') * 1023)), shut ? (lot < share / 2 ? 2 : 1) : 0, dice(p.x, p.z, 'boards'));
  }
}
/** Holes of the same size in a row along a wall, their middles at `at`. */
export const row = (at: number[], w: number, y0: number, y1: number): Hole[] => at.map((x) => ({ from: x - w / 2, to: x + w / 2, y0, y1 }));
