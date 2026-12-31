/** Draws what is left of a broken window: teeth of glass in the frame, splinters under it, a curtain that blew out, and the leaves that blew in. `broken.ts` says which ones. All of it in the wall's own frame: x along it, y up, z out. */
import { look } from '../build/skins';
import { mulberry32 } from '../land/util/rng';
import { luck } from './age';
import { THICK, type Hole } from './inside';
import type { Kit, Look, V } from './kit';

type Rnd = () => number;
const GLASS = look('plain', 0.46, 0.52, 0.5, 0.05), LEAF = [look('plain', 0.2, 0.115, 0.045), look('plain', 0.15, 0.085, 0.04), look('plain', 0.24, 0.17, 0.06), look('plain', 0.11, 0.075, 0.045)];
const CLOTH = [look('cloth', 0.3, 0.29, 0.265, 0.97), look('cloth', 0.24, 0.245, 0.245, 0.97), look('cloth', 0.34, 0.31, 0.26, 0.97), look('cloth', 0.27, 0.235, 0.215, 0.97)];
/** A row of numbers of its own for one thing in one place. */
export const dice = (x: number, z: number, about: string): Rnd => mulberry32(Math.floor(luck(x, z, about) * 4294967296));

/** One tooth: its foot on the frame from the first corner to the second, and its tip. Anticlockwise from outside. */
export type Tooth = [[number, number], [number, number], [number, number], [number, number]];
/** What stays in the frame, all the way round: many small ones and now and then a big one. */
export function teeth({ from: a, to: b, y0, y1 }: Hole, rnd: Rnd): Tooth[] {
  const w = b - a, h = y1 - y0, most = Math.min(w, h), out: Tooth[] = [];
  for (const [x, y, ux, uy, L] of [[a, y0, 1, 0, w], [b, y0, 0, 1, h], [b, y1, -1, 0, w], [a, y1, 0, -1, h]]) {
    const at = (s: number, up: number): [number, number] => [x + ux * s - uy * up, y + uy * s + ux * up];
    for (let s = 0; s < L - 0.01;) { const wide = Math.min(L - s, 0.05 + rnd() ** 1.6 * 0.26), tall = (0.03 + rnd() ** 2.4 * 0.46) * most, tip = Math.min(L - 0.01, Math.max(0.01, s + wide * (rnd() * 1.8 - 0.4))); if (rnd() < 0.86) out.push([at(s, 0), at(s + wide, 0), at(tip, tall), at(tip, tall)]); s += wide; }
  }
  return out;
}
/** Splinters lying in front of it (`way` 1) or behind it (-1). `level`: how high the ground is there. */
export function splinters(k: Kit, { from, to }: Hole, level: (x: number, z: number) => number, rnd: Rnd, n: number, way: 1 | -1 = 1) {
  for (let i = 0; i < n; i++) {
    const x = (from + to) / 2 + (rnd() + rnd() - 1) * (to - from) * 0.8, z = way * (0.08 + rnd() * rnd() * 1.2) - (way < 0 ? THICK : 0), big = i < n / 3 ? 0.06 + rnd() * 0.08 : 0.02 + rnd() * 0.04, a = rnd() * 6.28, y = level(x, z) + 0.012 + rnd() * 0.012;
    const p = [0, 1.7 + rnd() * 0.7, 3.6 + rnd() * 1.2].map((t): V => { const r = big * (0.5 + rnd() * 0.5); return [x + Math.cos(a + t) * r, y, z - Math.sin(a + t) * r]; }), tip = (): number => (rnd() - 0.5) * 0.5; k.face(p, GLASS, p[0], [tip(), 1, tip()]);
  }
}
/** What is left of a curtain that blew out: a few thin strips, gray with dirt, lying over the sill and flat down the wall under it, frayed, with holes, no two as long. `z`: where the glass was. `out`: how far the sill stands out. */
export function rag(k: Kit, { from, to, y0 }: Hole, z: number, rnd: Rnd, out = 0.085) {
  const w = to - from, n = 3 + Math.floor(rnd() * 3), span = Math.min(w - 0.08, 0.26 + rnd() * 0.34), start = from + 0.04 + rnd() * (w - 0.08 - span), color = CLOTH[Math.floor(rnd() * CLOTH.length)], fold = start + span * (0.25 + rnd() * 0.5);
  for (let i = 0, x = start; i < n; i++) {
    const wide = (span / n) * (0.45 + rnd() ** 2 * 1.5), long = 0.16 + rnd() ** 1.5 * 0.9, m = 2 + Math.round(long * 4), dark = 0.72 + rnd() * 0.4, inside = 0.03 + rnd() * 0.1; let drift = 0;
    /** Down along it: how high, how far out, its left and its right edge. It is gathered over the sill, and sags there. */
    const rows: [number, number, number, number][] = [[y0 + inside, z + 0.014, 0.9, 0], [y0 + 0.02, z + 0.04, 0.75, 0.3], [y0 + 0.012, out + 0.012, 0.7, 0.45], [y0 - 0.075 - rnd() * 0.04, out + 0.014, 0.75, 0.4], [y0 - 0.2, 0.034, 0.9, 0.2]].map(([y, d, s, pull]) => { const c = x + wide / 2 + (fold - x) * pull * 0.35; return [y, d, c - (wide * s) / 2, c + (wide * s) / 2]; });
    const c = (rows[4][2] + rows[4][3]) / 2; for (let j = 1; j <= m; j++) { drift += (rnd() - 0.5) * 0.035; const s = (0.45 + rnd() * 0.65) * (1 - 0.35 * (j / m)); rows.push([y0 - 0.2 - (long * j) / m, 0.024 + rnd() * 0.008, c + drift - (wide * s) / 2, c + drift + (wide * s) / 2]); }
    const l = (r: number): Look => ({ ...color, tint: color.tint!.map((v) => v * dark * (1 - 0.05 * r)) as V }), at = (r: number, t: number): V => { const [y, d, u, v] = rows[r]; return [u + (v - u) * t, y, d]; }, piece = (r: number, t0: number, t1: number) => k.face([at(r, t0), at(r, t1), at(r - 1, t1), at(r - 1, t0)], l(r));
    for (let r = 1; r < rows.length; r++) if (r > 4 && rnd() < 0.34) { const h = 0.2 + rnd() * 0.3; piece(r, 0, h); piece(r, h + 0.2 + rnd() * 0.25, 1); } else piece(r, 0, 1); // a hole in it here and there
    const e = rows.length - 1, half = 0.3 + rnd() * 0.4; for (const [t0, t1] of [[0, half], [half, 1]]) { const p = at(e, t0 + (t1 - t0) * rnd()); p[1] -= 0.03 + rnd() ** 2 * 0.22; k.face([p, at(e, t1), at(e, t0)], l(e + 1)); }
    x += span / n;
  }
}
/** A bar between two panes, in the wall's frame. */
export type Bar = { x0: number; x1: number; y0: number; y1: number; z0: number; z1: number };
/** A bar with no glass to hold it any more: gone but for a stub, snapped, with a piece that hangs, or, now and then, whole. */
export function snapped(k: Kit, { x0, x1, y0, y1, z0, z1 }: Bar, l: Look, rnd: Rnd) {
  const up = y1 - y0 > x1 - x0, L = up ? y1 - y0 : x1 - x0, piece = (a: number, b: number) => (up ? k.slab(x0, x1, y0 + a, y0 + b, z0, z1, l) : k.slab(x0 + a, x0 + b, y0, y1, z0, z1, l)), how = rnd(), far = rnd() < 0.5; if (how > 0.88) { piece(0, L); return; }
  const stub = L * (0.04 + 0.1 * rnd()); if (far) piece(L - stub, L); else piece(0, stub); if (how < 0.42) return;
  const long = L * (0.25 + 0.38 * rnd()), since = k.points, a = far ? 0 : L; piece(far ? 0 : L - long, far ? long : L); k.tip(since, up ? [(x0 + x1) / 2, y0 + a, z0] : [x0 + a, (y0 + y1) / 2, z0], [0, 0, 1], (up ? (rnd() < 0.5 ? -1 : 1) : far ? -1 : 1) * (0.1 + rnd() * 0.3));
}
const OLD_BOARD = [look('wood', 0.72, 0.64, 0.53), look('wood', 0.56, 0.52, 0.46), look('wood', 0.82, 0.7, 0.54), look('wood', 0.48, 0.42, 0.35)], NAIL = look('plain', 0.05, 0.045, 0.04, 0.6);
/** Somebody in a hurry nailed it shut: a few boards, crooked, each of its own length, with the dark between them. The nails of one gave way at one end, and it hangs. */
export function crooked(k: Kit, { from: a, to: b, y0, y1 }: Hole, rnd: Rnd) {
  const w = b - a, n = Math.max(2, Math.min(4, Math.round((y1 - y0) / 0.42))), hangs = rnd() < 0.6 ? Math.floor(rnd() * n) : -1;
  for (let i = 0; i < n; i++) {
    const y = y0 + ((i + 0.5 + (rnd() - 0.5) * 0.35) * (y1 - y0)) / n, l = OLD_BOARD[Math.floor(rnd() * OLD_BOARD.length)], u = a - 0.05 - rnd() ** 1.4 * 0.26, v = b + 0.05 + rnd() ** 1.4 * 0.26, tall = 0.12 + rnd() * 0.07, z = 0.056 + (i % 2) * 0.012, since = k.points, held = rnd() < 0.5, tilt = (0.03 + rnd() * 0.1) * (rnd() < 0.5 ? -1 : 1);
    k.beam([u, y, z], [v, y, z], 0.024, tall, l); for (const x of [a - 0.03, b + 0.03]) k.slab(x - 0.009, x + 0.009, y - 0.009, y + 0.009, z + 0.012, z + 0.017, NAIL);
    if (i !== hangs) { k.tip(since, [(u + v) / 2, y, z], [0, 0, 1], tilt); continue; }
    const by = Math.min(1.35, Math.asin(Math.min(0.97, (y - y0 + 0.55) / (w + 0.3))) * (0.75 + rnd() * 0.25)); k.tip(since, [held ? a - 0.03 : b + 0.03, y, z], [0, 0, 1], held ? -by : by);
  }
}
/** Dead leaves on the floor behind it. */
export function blownIn(k: Kit, { from, to }: Hole, rnd: Rnd, n = 16) {
  for (let i = 0; i < n; i++) {
    const x = (from + to) / 2 + (rnd() + rnd() - 1) * (to - from), z = -THICK - 0.06 - rnd() * rnd() * 1.7, a = rnd() * 6.28, long = 0.035 + rnd() * 0.04, y = 0.012 + rnd() * 0.02, c = Math.cos(a), s = Math.sin(a), at = (u: number, v: number, up = 0): V => [x + u * c + v * s, y + up, z - u * s + v * c], p = [at(-long, 0, 0.012), at(0, long * 0.55), at(long, 0, 0.016), at(0, -long * 0.55)];
    k.face(p, LEAF[Math.floor(rnd() * LEAF.length)], p[0], [0, 1, 0]);
  }
}
