/** What eighteen winters did to the roof of a house: a ridge that sinks, bare boards where the shingles blew off, a hole with the rafters in it, and a porch that came down on one side. Which house has what (`tiredOf`, `porchDown`), and how such a slope is drawn (`slope`). */
import type { Pt } from '../land/valley/types';
import { look } from '../build/skins';
import { luck, since, type Years } from './age';
import type { Kit, Look, V } from './kit';
import { along, type Plot } from './plots';

export type Tired = { /** How far the ridge has sunk in its middle (m). */ sag: number; /** So many patches without shingles. */ bare: number; /** A hole you see the sky through. Only on what nobody can go into. */ hole: boolean };
export const SOUND: Tired = { sag: 0, bare: 0, hole: false };
/** Of the quiet houses this share is a little tired too. */
const LIGHT = 0.4;
export function tiredOf(q: Plot, years: Years | undefined, closed: boolean): Tired {
  if (!years || years.fate === 'kept' || !years.age || q.roof === 'flat' || (q.kind !== 'house' && q.kind !== 'other')) return SOUND;
  const { x, z } = q.p[0], lot = (about: string) => luck(x, z, about), old = since(years.age, 0.3), /** One with wings by its main part: its first two walls may be a step of half a metre. */ main = q.home?.boxes[0].at, wide = main ? Math.min(main[1] - main[0], main[3] - main[2]) : Math.min(q.sides[0].L, q.sides[1].L), most = q.roof === 'gable' ? Math.min(0.6, wide * 0.075) : 0;
  if (years.fate === 'fallen') return { sag: most * (0.55 + 0.45 * lot('sag')) * old, bare: Math.round((2 + 2.4 * lot('bare')) * old), hole: closed && old > 0.6 && lot('hole') < 0.5 };
  return lot('tired') < LIGHT ? { sag: most * (0.2 + 0.3 * lot('sag')) * old, bare: Math.round((0.6 + 1.6 * lot('bare')) * old), hole: false } : SOUND;
}

/** A porch that came down: `held` is the end that still stands on its post (-1 left, 1 right), from `a` to `b` along the front, `out` from the wall, tipped by `by` (radians) so that its other end lies on the ground. */
export type PorchDown = { a: number; b: number; out: number; held: 1 | -1; by: number };
/** How high the edge of a porch roof is over the floor (m). */
export const PORCH = 2.36;
export function porchDown(q: Plot, years: Years | undefined, closed: boolean): PorchDown | null {
  const s = q.sides[q.front], { x, z } = q.p[0]; if (q.home || !closed || !years || years.fate !== 'fallen' || q.kind !== 'house' || s.L < 5.5 || since(years.age, 0.5) < 0.4 || luck(x, z, 'porch') > 0.6) return null;
  const wide = 3.2, a = Math.max(0.15, Math.min(s.L - 0.15 - wide, q.door - wide / 2)); return { a, b: a + wide, out: 1.55, held: luck(x, z, 'porch end') < 0.5 ? 1 : -1, by: Math.asin((PORCH - 0.2) / wide) };
}
/** Where the part of it that lies too low to walk under stands on the ground. */
export function porchSolid(q: Plot, { a, b, out, held, by }: PorchDown): Pt[] {
  const s = q.sides[q.front], clear = 0.75 / Math.tan(by), end = (b - a) * Math.cos(by) + 0.1, [u, v] = held < 0 ? [a + clear, a + end] : [b - end, b - clear]; return [along(s, u, 0), along(s, v, 0), along(s, v, out), along(s, u, out)];
}

const BOARDS = look('planks', 0.5, 0.42, 0.34), SPAR = look('wood', 0.34, 0.27, 0.21), GLOOM = look('planks', 0.12, 0.1, 0.085), LAID = 0.3;
type Patch = { x: number; y: number; r: number; hole: boolean };
/** Which patches are on this slope: where they are along it and up it (m), and how wide. */
export function patchesOf(q: Plot, t: Tired, nth: number, slopes: number, wide: number, up: number): Patch[] {
  const { x, z } = q.p[0], out: Patch[] = [], home = Math.floor(luck(x, z, 'hole side') * slopes);
  for (let i = 0; i < t.bare; i++) { if (Math.floor(luck(x, z, `patch ${i} side`) * slopes) !== nth) continue; const r = 0.55 + 0.95 * luck(x, z, `patch ${i} wide`) ** 1.5; out.push({ x: wide * (0.12 + 0.76 * luck(x, z, `patch ${i} along`)), y: up * (0.2 + 0.75 * luck(x, z, `patch ${i} up`)), r, hole: false }); }
  if (t.hole && home === nth && up > 2) out.push({ x: wide * (0.3 + 0.4 * luck(x, z, 'hole along')), y: up * (0.48 + 0.2 * luck(x, z, 'hole up')), r: Math.min(1.35, up * 0.3), hole: true });
  return out;
}
/**
 * One slope of a roof, from the eave `a`-`b` up to `d`-`c`, in rows as the shingles lie. `drop`: how far it has sunk at a spot along the top edge (0 to 1 from `d` to `c`). `lift`: how thick it is; `under`: what it looks like from below.
 * Where shingles blew off there are bare boards, in steps, because they went one by one. In a hole there is nothing but rafters.
 */
export function slope(k: Kit, [a, b, c, d]: [V, V, V, V], cover: Look, under: Look, lift: number, drop: (t: number) => number, patches: Patch[], seed: number) {
  const mix = (p: V, q: V, t: number): V => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t], at = (u: number, v: number, h = 0): V => { const p = mix(mix(a, b, u), mix(d, c, u), v); return [p[0], p[1] - drop(u) * v + h, p[2]]; };
  const wide = Math.hypot(b[0] - a[0], b[2] - a[2]), top = mix(d, c, 0.5), foot = mix(a, b, 0.5), up = Math.hypot(top[0] - foot[0], top[1] - foot[1], top[2] - foot[2]), sunk = drop(0.5) > 0.01, bends = sunk ? Math.max(4, Math.round(wide / 1.6)) : 1, rows = patches.length ? Math.max(2, Math.round(up / LAID)) : 1, over: V = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], from: V = [a[0], a[1] + lift, a[2]];
  const nor = [d, c].map((e, i): V => { const p = i ? b : a, x = over, y: V = [e[0] - p[0], e[1] - p[1], e[2] - p[2]]; return [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]]; }), out = nor[0][1] > 0, /** So the shingles lie the right way up on both slopes. */ way = (out ? over : over.map((v) => -v)) as V;
  const quad = (u0: number, u1: number, v0: number, v1: number, l: Look, h: number, face: boolean) => { const p = [at(u0, v0, h), at(u1, v0, h), at(u1, v1, h), at(u0, v1, h)]; k.face(out === face ? p : [...p].reverse(), l, face ? from : undefined, undefined, face ? way : undefined); };
  /** From `u0` to `u1`, bent with the ridge. */
  const run = (u0: number, u1: number, v0: number, v1: number, l: Look, h: number, face = true) => { let u = u0; for (let i = Math.floor(u0 * bends + 1e-6) + 1; u < u1 - 1e-6; i++) { const e = Math.min(u1, i / bends); if (e > u + 1e-6) quad(u, e, v0, v1, l, h, face); u = Math.max(u, e); } };
  const rough = (i: number, j: number) => luck(seed + i * 13.1, j * 7.7, 'shingle'), hole = patches.find((p) => p.hole);
  for (let j = 0; j < rows; j++) {
    const v0 = j / rows, v1 = (j + 1) / rows, y = ((j + 0.5) / rows) * up, cells = patches.length ? Math.max(1, Math.round(wide / 0.32)) : 1, kind = (i: number) => { const x = ((i + 0.5 + (j % 2) * 0.5) / cells) * wide; let s = 0; patches.forEach((p, n) => { const r = p.r * (0.78 + 0.5 * rough(i * 0.31 + n, j)), e = Math.hypot((x - p.x) * 0.8, y - p.y); if (p.hole && e < r) s = 2; else if (e < r * (p.hole ? 1.45 : 1)) s = Math.max(s, 1); }); return s; };
    if (!patches.length) { run(0, 1, 0, 1, cover, lift); run(0, 1, 0, 1, under, 0, false); break; }
    for (let i = 0; i < cells;) { const s = kind(i); let e = i + 1; while (e < cells && kind(e) === s) e++; if (s < 2) { run(i / cells, e / cells, v0, v1, s ? BOARDS : cover, s ? lift - 0.03 : lift); if (hole) run(i / cells, e / cells, v0, v1, under, 0, false); } i = e; }
  }
  if (patches.length && !hole) run(0, 1, 0, 1, under, 0, false);
  if (hole) { // the rafters, a broken one between them
    const n = Math.round(wide / 0.6), v0 = Math.max(0.05, (hole.y - hole.r * 1.7) / up), v1 = Math.min(0.99, (hole.y + hole.r * 1.7) / up);
    for (let i = 1; i < n; i++) { const u = i / n; if (Math.abs(u * wide - hole.x) > hole.r * 1.9) continue; const snapped = rough(i, 99) < 0.34, m = v0 + (v1 - v0) * (0.3 + 0.25 * rough(i, 5)); if (snapped) { const e = at(u, m, -0.35); k.beam(at(u, v0, -0.07), e, 0.05, 0.14, SPAR).beam(at(u, m + 0.16, -0.07), at(u, v1, -0.07), 0.05, 0.14, SPAR); } else k.beam(at(u, v0, -0.07), at(u, v1, -0.07), 0.05, 0.14, SPAR); }
  }
}
/** What you see through a hole: the floor of the attic, and the gables from inside. `floor`: triangles, or the outline of it, on `y`. */
export function attic(k: Kit, floor: V[][], gables: V[][]) { for (const p of floor) { const [a, b, c] = p, y = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]); k.face(y > 0 ? p : [...p].reverse(), GLOOM); } for (const g of gables) k.face([...g].reverse(), GLOOM); }
/** Shingles that slid off, on the ground under the eaves. `level`: how high it is there. */
export function fallenShingles(k: Kit, a: Pt, b: Pt, out: Pt, cover: Look, level: (x: number, z: number) => number, n: number) {
  for (let i = 0; i < n; i++) {
    const t = luck(a.x + i, a.z, 'slid'), far = 0.3 + 1.7 * luck(a.x, a.z + i, 'slid far') ** 1.6, x = a.x + (b.x - a.x) * t + out.x * far, z = a.z + (b.z - a.z) * t + out.z * far, r = luck(x, z, 'slid turn') * 6.28, w = 0.17 + 0.16 * luck(x, z, 'slid wide'), c = Math.cos(r), s = Math.sin(r), y = level(x, z) + 0.025;
    const p = ([[-w, 0.12], [w, 0.12], [w, -0.12], [-w, -0.12]] as const).map(([u, v], j): V => [x + u * c + v * s, y + (j % 3 ? 0.035 : 0), z - u * s + v * c]); k.face(p, cover, p[0], [0, 1, 0]);
  }
}
