/** Draws what is left of a broken window: teeth of glass in the frame, splinters under it, a curtain that blew out, and the leaves that blew in. `broken.ts` says which ones. All of it in the wall's own frame: x along it, y up, z out. */
import { look } from '../build/skins';
import { mulberry32 } from '../land/util/rng';
import { luck } from './age';
import { THICK, type Hole } from './inside';
import type { Kit, Look, V } from './kit';

type Rnd = () => number;
const GLASS = look('plain', 0.46, 0.52, 0.5, 0.05), LEAF = [look('plain', 0.2, 0.115, 0.045), look('plain', 0.15, 0.085, 0.04), look('plain', 0.24, 0.17, 0.06), look('plain', 0.11, 0.075, 0.045)];
const CLOTH = [look('cloth', 0.5, 0.45, 0.36, 0.95), look('cloth', 0.3, 0.35, 0.41, 0.95), look('cloth', 0.41, 0.23, 0.19, 0.95), look('cloth', 0.54, 0.52, 0.47, 0.95), look('cloth', 0.28, 0.34, 0.27, 0.95)];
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
/** A curtain that blew out, hung up on the sill and rotted there. `z`: where the glass was. */
export function rag(k: Kit, { from, to, y0, y1 }: Hole, z: number, rnd: Rnd) {
  const wide = Math.min(to - from - 0.1, 0.5 + rnd() * 0.35), left = rnd() < 0.5, c = left ? from + 0.05 + wide / 2 : to - 0.05 - wide / 2, long = 0.55 + rnd() * 0.75, off = (rnd() - 0.5) * 0.3, cloth = CLOTH[Math.floor(rnd() * CLOTH.length)], back: Look = { ...cloth, tint: cloth.tint!.map((v) => v * 0.62) as V }, N = 6, turn = rnd() * 6;
  /** Down along it: how high, how far out, how wide it is there, and how far it has blown to the side. */
  const path: [number, number, number, number][] = [[y1 - 0.03, z + 0.01, 1, 0], [y0 + (y1 - y0) * 0.5, z + 0.03, 0.7, 0], [y0 + 0.09, z + 0.05, 0.5, 0.1], [y0 + 0.035, 0.05, 0.52, 0.2], [y0 - 0.04, 0.14, 0.56, 0.3], [y0 - long * 0.5, 0.13, 0.7, 0.65], [y0 - long, 0.09, 0.85, 1]];
  const frays = Array.from({ length: N + 1 }, () => rnd() ** 1.5 * long * 0.6), at = (r: number, j: number): V => { const [y, out, s, blow] = path[r]; return [c + off * blow + (j / N - 0.5) * wide * s, y + (r === path.length - 1 ? frays[j] : 0), out + Math.sin(j * 2.3 + r * 0.6 + turn) * 0.022 * (r > 3 ? 1.5 : 1)]; };
  for (let r = 1; r < path.length; r++) for (let j = 0; j < N; j++) { if (r > 4 && rnd() < 0.1) continue; const p = [at(r, j), at(r, j + 1), at(r - 1, j + 1), at(r - 1, j)], l = j % 2 ? cloth : { ...cloth, tint: cloth.tint!.map((v) => v * 0.86) as V }; k.face(p, l).face([...p].reverse(), back); }
}
/** Dead leaves on the floor behind it. */
export function blownIn(k: Kit, { from, to }: Hole, rnd: Rnd, n = 16) {
  for (let i = 0; i < n; i++) {
    const x = (from + to) / 2 + (rnd() + rnd() - 1) * (to - from), z = -THICK - 0.06 - rnd() * rnd() * 1.7, a = rnd() * 6.28, long = 0.035 + rnd() * 0.04, y = 0.012 + rnd() * 0.02, c = Math.cos(a), s = Math.sin(a), at = (u: number, v: number, up = 0): V => [x + u * c + v * s, y + up, z - u * s + v * c], p = [at(-long, 0, 0.012), at(0, long * 0.55), at(long, 0, 0.016), at(0, -long * 0.55)];
    k.face(p, LEAF[Math.floor(rnd() * LEAF.length)], p[0], [0, 1, 0]);
  }
}
