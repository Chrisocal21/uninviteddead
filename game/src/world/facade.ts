/** The fine points of the outside of a building: windows set back in the wall, doors, cornices, awnings and signs. `fronts.ts` and `rooms.ts` put houses and shops together from these. All of it in the wall's own frame: x along it, y over the floor, z out. */
import type { Stoop } from './stoops';
import { look } from '../build/skins';
import { luck, type Years } from './age';
import { loose } from './askew';
import { blown, paneOf } from './broken';
import type { Hole } from './inside';
import type { Kit, Look } from './kit';
import { brokenAs, type Behind, type Panes, type REST } from './panes';
import { hang, pic, type Pic } from './pictures';
import { crooked, dice, rag, snapped, splinters, type Bar } from './shards';

export type V = [number, number, number];
/** `shell` casts shadows and shows from afar; `trim` is the fine work you only see up close. */
export type Pair = { shell: Kit; trim: Kit; /** How old the building being drawn is, and what it tells. */ years?: Years; /** Gets the steps that are drawn, so that they can be stood on. */ stoops?: Stoop[] };
export type Crew = Pair & { /** The glass. */ panes: Panes; /** What is too fine for `trim`, and would flicker from across the street: single boards, nails. Only drawn from close by, and only there if somebody asked for it. */ close?: Kit; groundAt?(x: number, z: number): number };
export const shaded = (l: Look, k: number): Look => ({ ...l, tint: (l.tint ?? [1, 1, 1]).map((v) => v * k) as V });
const DARK = look('plain', 0.03, 0.03, 0.03), IRON = look('plain', 0.05, 0.05, 0.052, 0.5), STEEL = look('plain', 0.26, 0.26, 0.25, 0.42), BRASS = look('plain', 0.3, 0.21, 0.09, 0.35), LAMP = look('plain', 0.62, 0.58, 0.46, 0.4), BOARD = look('wood', 1, 0.88, 0.72), PLY = look('plywood', 0.62, 0.58, 0.52);

export const quad = (k: Kit, a: number, b: number, y0: number, y1: number, z: number, l: Look, from?: V) => k.face([[a, y0, z], [b, y0, z], [b, y1, z], [a, y1, z]], l, from);
/** The sides, the head and the sill of an opening, from `z0` back to `z1`. */
export function sides(k: Kit, { from: a, to: b, y0, y1 }: Hole, z0: number, z1: number, l: Look, sill: Look | null = l) {
  k.face([[a, y0, z0], [a, y0, z1], [a, y1, z1], [a, y1, z0]], l).face([[b, y0, z1], [b, y0, z0], [b, y1, z0], [b, y1, z1]], l).face([[a, y1, z1], [b, y1, z1], [b, y1, z0], [a, y1, z0]], shaded(l, 0.8));
  if (sill) k.face([[a, y0, z0], [b, y0, z0], [b, y0, z1], [a, y0, z1]], sill);
}
/** A frame in an opening: `w` wide, its front at `z`, `t` thick. What is left of the opening. */
export function frameIn(k: Kit, h: Hole, w: number, z: number, t: number, l: Look, foot = true): Hole {
  const { from: a, to: b, y0, y1 } = h, i: Hole = { from: a + w, to: b - w, y0: foot ? y0 + w : y0, y1: y1 - w };
  quad(k, a, i.from, y0, y1, z, l); quad(k, i.to, b, y0, y1, z, l); quad(k, i.from, i.to, i.y1, y1, z, l); if (foot) quad(k, i.from, i.to, y0, i.y0, z, l);
  sides(k, i, z, z - t, l, foot ? l : null); return i;
}
/** Boards round an opening, on the face of the wall, the top one running over the others. */
export function casing(k: Kit, { from: a, to: b, y0, y1 }: Hole, w: number, t: number, l: Look, foot = false) {
  k.slab(a - w, a, y0, y1, 0, t, l).slab(b, b + w, y0, y1, 0, t, l).slab(a - w - 0.02, b + w + 0.02, y1, y1 + w * 1.15, 0, t + 0.012, l); if (foot) k.slab(a - w, b + w, y0 - w, y0, 0, t, l);
}
/** `across`, `up`: panes in each sash. `slides`: up and down, sideways, or not at all. */
export type Sash = { across: number; up: number; slides: 'up' | 'side' | null };
export type WindowLook = { /** How far back the glass is. */ deep: number; lining: Look; sill: Look; frame: Look; sash: Sash; /** Boards round it, a stone over it, or nothing. */ round: 'boards' | 'stone' | 'none'; trim: Look; /** Half as wide as the bars between its panes. */ bar?: number };
/** A window in a hole that is already in the wall. `behind`: the room that is not there, or null where there is a real one: then it has no glass of its own. */
export function windowIn(c: Crew, h: Hole, o: WindowLook, behind: Behind | null, boarded = 0, rnd: () => number = Math.random) {
  const { trim, panes } = c, { from: a, to: b, y0, y1 } = h, t = o.round === 'boards' ? 0.035 : 0;
  sides(trim, h, t, -o.deep, o.lining, o.sill);
  if (o.round === 'boards') { casing(trim, h, 0.1, t, o.trim); trim.slab(a - 0.14, b + 0.14, y1 + 0.115, y1 + 0.15, 0, 0.085, o.trim).slab(a - 0.14, b + 0.14, y0 - 0.06, y0, 0, 0.085, o.sill).slab(a - 0.1, b + 0.1, y0 - 0.15, y0 - 0.06, 0, 0.025, o.trim); }
  else if (o.round === 'stone') trim.slab(a - 0.18, b + 0.18, y1, y1 + 0.22, 0, 0.035, o.trim).slab(a - 0.12, b + 0.12, y0 - 0.12, y0, 0, 0.08, o.sill);
  const i = frameIn(trim, h, 0.05, -o.deep + 0.045, 0.045, o.frame);
  if (behind) panes.add(i.from, i.to, i.y0, i.y1, -o.deep + 0.012, behind, false, boarded ? (barsIn(trim, h, o), 0) : smashed(c, h, i, o));
  if (boarded) boardsOver(trim, h, rnd, boarded > 1);
}
/** The bars between the panes, and the rail where two sashes meet. `rest`: what is left of the glass. Where nothing holds them any more they are snapped, by `rnd`. */
export function barsIn(k: Kit, { from: a, to: b, y0, y1 }: Hole, { deep, sash, frame, bar: thin = 0.011 }: WindowLook, rest: keyof typeof REST = 'whole', rnd?: () => number) {
  const w = b - a, i = { from: a + 0.05, to: b - 0.05, y0: y0 + 0.05, y1: y1 - 0.05 }, z0 = -deep + 0.015, mid = (y0 + y1) / 2, loose_ = (y: number) => rest === 'rim' || (rest === 'low' && y < mid) || (rest === 'high' && y > mid), rail = sash.slides === 'up' ? [i.from, i.to, mid - 0.025, mid + 0.025] : sash.slides === 'side' ? [(a + b) / 2 - 0.028, (a + b) / 2 + 0.028, i.y0, i.y1] : null;
  const bar = (x0: number, x1: number, v0: number, v1: number) => { const o: Bar = { x0, x1, y0: v0, y1: v1, z0, z1: z0 + 0.02 }; if (rnd && loose_((v0 + v1) / 2)) snapped(k, o, frame, rnd); else k.slab(x0, x1, v0, v1, z0, o.z1, frame); };
  if (rail) { // the rail of an empty window may have come out at one end
    const since = k.points, [x0, x1, v0, v1] = rail, falls = !!rnd && rest === 'rim' && rnd() < 0.34, short = falls && sash.slides === 'up' ? 0.05 : 0, left = falls && !!rnd && rnd() < 0.5; k.slab(x0 + (left ? 0 : short), x1 - (left ? short : 0), v0, v1, z0, z0 + 0.04, frame);
    if (falls && rnd) { if (sash.slides === 'up') k.tip(since, [left ? x0 : x1, mid, z0], [0, 0, 1], (left ? -1 : 1) * Math.min(Math.asin(Math.min(0.9, (mid - i.y0 - 0.03) / (x1 - x0))), 0.3 + rnd() * 0.4)); else k.tip(since, [x0, i.y0, z0], [0, 0, 1], (rnd() < 0.5 ? -1 : 1) * (0.1 + rnd() * 0.14)); }
  }
  const halves = sash.slides === 'up' ? 2 : 1, n = sash.across * (sash.slides === 'side' ? 2 : 1), split = halves > 1 && !!rnd; for (let s = 1; s < n; s++) if (!(sash.slides === 'side' && s === n / 2)) { const x = a + (w * s) / n; if (split) { bar(x - thin, x + thin, i.y0, mid); bar(x - thin, x + thin, mid, i.y1); } else bar(x - thin, x + thin, i.y0, i.y1); }
  for (let s = 0; s < halves; s++) for (let r = 1; r < sash.up; r++) { const y = y0 + ((y1 - y0) * (s + r / sash.up)) / halves; bar(i.from, i.to, y - thin, y + thin); }
}
/** Draws what lies under a broken window and hangs out of it, its bars, and the boards over it. How its glass is, for `Panes`. */
function smashed({ trim, years, groundAt }: Crew, h: Hole, i: Hole, o: WindowLook): number {
  const x = (i.from + i.to) / 2, p = trim.spot(x, i.y0, 0), how = paneOf(years, p.x, p.z, i.y0); if (how === 'whole') { barsIn(trim, h, o); return 0; }
  const rnd = dice(p.x, p.z, `shards ${Math.round(i.y0)}`), top = trim.top, half = how !== 'cracked' && o.sash.slides === 'up' ? rnd() : 1, rest = how === 'cracked' ? 'holed' : half < 0.2 ? 'low' : half < 0.3 ? 'high' : 'rim'; trim.top = null;
  if (groundAt) splinters(trim, i, (u, v) => { const q = trim.spot(u, 0, v); return groundAt(q.x, q.z) - q.y; }, rnd, how === 'cracked' ? 5 : 16);
  if (how === 'gapes' && rest !== 'high' && blown(p.x, p.z, 0.33)) rag(trim, i, -o.deep + 0.02, rnd, o.round === 'none' ? 0 : 0.085); trim.top = top;
  barsIn(trim, h, o, rest, rnd); if (how !== 'shut') return brokenAs(rest); const with_ = rnd(); if (with_ < 0.6) { crooked(trim, h, rnd); return brokenAs(rest); }
  return brokenAs(rest, with_ < 0.8 ? 'sheet' : 'boards');
}
/** Somebody nailed it shut: boards across it, or one sheet of plywood. */
export function boardsOver(k: Kit, { from: a, to: b, y0, y1 }: Hole, rnd: () => number, sheet = false) {
  if (sheet) { const t = (rnd() - 0.5) * 0.02; k.slab(a - 0.09, b + 0.09, y0 - 0.07 + t, y1 + 0.07 + t, 0.036, 0.055, PLY); for (const x of [a, b]) for (let y = y0; y <= y1; y += 0.4) quad(k, x - 0.012, x + 0.012, y - 0.012, y + 0.012, 0.058, IRON); return; }
  for (let y = y0 + 0.1; y < y1 - 0.06; y += 0.23 + rnd() * 0.16) { const t = (rnd() - 0.5) * 0.16; k.beam([a - 0.14, y - t, 0.06], [b + 0.14, y + t, 0.06], 0.026, 0.15 + rnd() * 0.05, BOARD); }
}

export type DoorKind = 'panels' | 'half' | 'glass' | 'planks';
/** A shut door, `deep` back in its hole. `pair`: two leaves. */
export function doorIn({ shell, trim, panes }: Crew, h: Hole, kind: DoorKind, paint: Look, frame: Look, behind: Behind | null, deep = 0.12, t = 0.035, pair = false, sill: Look = look('wood', 0.8, 0.72, 0.62)) {
  sides(trim, h, t, -deep, frame, sill); const z = -deep + 0.03, i = frameIn(trim, { ...h }, 0.045, z + 0.02, 0.05, frame, false), leaves = pair ? [[i.from, (i.from + i.to) / 2 - 0.004], [(i.from + i.to) / 2 + 0.004, i.to]] : [[i.from, i.to]], Y0 = h.y0 + 0.02, H = i.y1 - Y0, edge = shaded(paint, 0.9);
  leaves.forEach(([a, b], n) => {
    const w = b - a, knob = pair ? (n ? a + 0.07 : b - 0.07) : b - 0.08, st = kind === 'glass' ? 0.1 : 0.12, holes: Hole[] = kind === 'glass' ? [{ from: a + st, to: b - st, y0: Y0 + 0.24, y1: i.y1 - st }] : kind === 'half' ? [{ from: a + st, to: b - st, y0: Y0 + H * 0.5, y1: i.y1 - st }] : [];
    if (holes.length) { const g = holes[0]; quad(shell, a, b, Y0, g.y0, z, paint); quad(shell, a, b, g.y1, i.y1, z, paint); quad(shell, a, g.from, g.y0, g.y1, z, paint); quad(shell, g.to, b, g.y0, g.y1, z, paint); sides(trim, g, z, z - 0.03, edge); if (behind) panes.add(g.from, g.to, g.y0, g.y1, z - 0.028, behind, true); if (kind === 'half') trim.slab((g.from + g.to) / 2 - 0.012, (g.from + g.to) / 2 + 0.012, g.y0, g.y1, z - 0.028, z, paint).slab(g.from, g.to, (g.y0 + g.y1) / 2 - 0.012, (g.y0 + g.y1) / 2 + 0.012, z - 0.028, z, paint); else trim.slab(a + 0.05, b - 0.05, Y0 + 0.98, Y0 + 1.03, z, z + 0.05, BRASS); }
    else quad(shell, a, b, Y0, i.y1, z, kind === 'planks' ? { ...paint, layer: 'boards' } : paint);
    if (kind === 'planks') for (const y of [0.25, H - 0.4]) trim.slab(a + 0.02, b - 0.06, Y0 + y, Y0 + y + 0.14, z, z + 0.03, edge);
    else { // the sunk panels
      const rows = kind === 'panels' ? [[0.16, 0.42], [0.5, 0.78], [0.84, 0.95]] : kind === 'half' ? [[0.09, 0.44]] : [];
      for (const [u, v] of rows) for (let c = 0; c < 2; c++) { const x0 = a + 0.11 + c * (w / 2 - 0.045), x1 = x0 + w / 2 - 0.175; if (x1 - x0 < 0.08) continue; const p: Hole = { from: x0, to: x1, y0: Y0 + u * H, y1: Y0 + v * H }; frameIn(trim, p, 0.022, z + 0.012, 0.012, edge); quad(trim, x0 + 0.05, x1 - 0.05, p.y0 + 0.05, p.y1 - 0.05, z + 0.009, paint); }
    }
    if (!pair || n) { trim.slab(knob - 0.025, knob + 0.025, Y0 + 0.88, Y0 + 1.06, z, z + 0.012, BRASS); trim.box(knob, Y0 + 0.95, z + 0.045, 0.05, 0.05, 0.06, BRASS); }
  });
}
/** A door that rolls or tips up: `n` boards high. */
export function rollDoor({ shell, trim }: Crew, h: Hole, paint: Look, frame: Look, deep = 0.14, glazed = false) {
  sides(trim, h, 0.03, -deep, frame, look('concrete', 0.8)); const { from: a, to: b, y0, y1 } = h, z = -deep + 0.01; quad(shell, a, b, y0, y1, z, paint);
  if (paint.layer !== 'shutter' && paint.layer !== 'steel') { const n = 4, m = Math.max(2, Math.round((b - a) / 0.65)), high = (y1 - y0) / n; for (let r = 0; r < n; r++) { trim.slab(a, b, y0 + r * high - 0.006, y0 + r * high + 0.012, z, z + 0.004, DARK); for (let c = 0; c < m; c++) { const x = a + ((c + 0.5) * (b - a)) / m, w = (b - a) / m / 2 - 0.07; frameIn(trim, { from: x - w, to: x + w, y0: y0 + r * high + 0.09, y1: y0 + (r + 1) * high - 0.09 }, 0.025, z + 0.014, 0.014, shaded(paint, 0.92)); if (glazed && r === 2) quad(trim, x - w + 0.03, x + w - 0.03, y0 + r * high + 0.12, y0 + (r + 1) * high - 0.12, z + 0.006, look('plain', 0.04, 0.05, 0.055, 0.1)); } } }
  trim.slab((a + b) / 2 - 0.09, (a + b) / 2 + 0.09, y0 + 0.62, y0 + 0.66, z, z + 0.05, STEEL).slab(a, b, y0, y0 + 0.05, z, z + 0.03, DARK);
}

/** The face of a wall from `y0` to `y1` with holes in it. */
export function wallFace(k: Kit, L: number, y0: number, y1: number, holes: Hole[], l: Look, z = 0) {
  let at = 0; const put = (a: number, b: number, u: number, v: number) => { if (b - a > 1e-3 && v - u > 1e-3) quad(k, a, b, u, v, z, l, [0, 0, 0]); };
  for (const h of [...holes].sort((a, b) => a.from - b.from)) { put(at, h.from, y0, y1); put(h.from, h.to, y0, Math.min(y1, h.y0)); put(h.from, h.to, h.y1, y1); at = h.to; } put(at, L, y0, y1);
}

export type Crown = 'flat' | 'steps' | 'round' | 'gable' | 'teeth' | 'brackets';
/** The top of a front that stands up over its roof. Points from left to right, over the top of the wall. */
export function crownOf(kind: Crown, L: number, rise: number): [number, number][] {
  if (kind === 'steps') return [[0, rise * 0.4], [L * 0.2, rise * 0.4], [L * 0.2, rise * 0.7], [L * 0.33, rise * 0.7], [L * 0.33, rise], [L * 0.67, rise], [L * 0.67, rise * 0.7], [L * 0.8, rise * 0.7], [L * 0.8, rise * 0.4], [L, rise * 0.4]];
  if (kind === 'round') { const w = Math.min(L * 0.32, 2.6), low = rise * 0.42; return [[0, low], [L / 2 - w, low], ...Array.from({ length: 11 }, (_, i): [number, number] => { const a = Math.PI * (1 - i / 10); return [L / 2 + Math.cos(a) * w * 0.94, low + Math.sin(a) * (rise - low)]; }), [L / 2 + w, low], [L, low]]; }
  if (kind === 'gable') return [[0, rise * 0.3], [L * 0.12, rise * 0.3], [L / 2, rise], [L * 0.88, rise * 0.3], [L, rise * 0.3]];
  if (kind === 'teeth') { const n = Math.max(2, Math.round(L / 3.4)), out: [number, number][] = []; for (let i = 0; i <= n; i++) { const x = (L * i) / n, a = Math.max(0, x - 0.42), b = Math.min(L, x + 0.42); out.push([a, rise * 0.62], [a, rise], [b, rise], [b, rise * 0.62]); } return out.slice(1, -1); }
  return [[0, rise], [L, rise]];
}
/** Draws it: the front, the back, and a coping along the top. */
export function crown({ shell, trim }: Pair, kind: Crown, L: number, T: number, rise: number, wall: Look, cope: Look, base = T) {
  const line = crownOf(kind, L, rise), thick = 0.26;
  for (let i = 1; i < line.length; i++) {
    const [a, u] = line[i - 1], [b, v] = line[i];
    if (b - a > 1e-3) { shell.face([[a, base, 0], [b, base, 0], [b, T + v, 0], [a, T + u, 0]], wall, [0, 0, 0]).face([[b, base - 0.5, -thick], [a, base - 0.5, -thick], [a, T + u, -thick], [b, T + v, -thick]], shaded(wall, 0.85)); shell.beam([a - 0.03, T + u + 0.035, -thick / 2], [b + 0.03, T + v + 0.035, -thick / 2], thick + 0.12, 0.08, cope); }
    else if (Math.abs(v - u) > 1e-3) { const lo = T + Math.min(u, v), hi = T + Math.max(u, v); shell.face(v > u ? [[a, lo, -thick], [a, lo, 0], [a, hi, 0], [a, hi, -thick]] : [[a, lo, 0], [a, lo, -thick], [a, hi, -thick], [a, hi, 0]], wall); }
  }
  for (const [x, k] of [[0, 0], [L, line.length - 1]] as const) { const hi = T + line[k][1]; shell.face(k ? [[x, base - 0.5, 0], [x, base - 0.5, -thick], [x, hi, -thick], [x, hi, 0]] : [[x, base - 0.5, -thick], [x, base - 0.5, 0], [x, hi, 0], [x, hi, -thick]], wall); }
  if (kind === 'brackets') { // a wooden cornice on brackets
    const y = T + rise; trim.slab(-0.02, L + 0.02, y - 0.16, y - 0.02, 0, 0.34, cope).slab(0, L, y - 0.62, y - 0.52, 0, 0.09, cope); shell.slab(0, L, y - 0.52, y - 0.16, 0, 0.05, cope);
    const n = Math.max(3, Math.round(L / 0.72)); for (let i = 0; i <= n; i++) { const x = 0.09 + ((L - 0.18) * i) / n; trim.slab(x - 0.055, x + 0.055, y - 0.3, y - 0.16, 0.05, 0.3, cope).slab(x - 0.05, x + 0.05, y - 0.5, y - 0.3, 0.05, 0.16, cope); }
  } else if (kind !== 'round') trim.slab(0, L, T + Math.min(...line.map((p) => p[1])) - 0.3, T + Math.min(...line.map((p) => p[1])) - 0.18, 0, 0.09, cope);
}

/** Cloth on a frame, in strips of two colors, sagging, and torn here and there. */
export function awning({ shell, trim }: Pair, x0: number, x1: number, y: number, out: number, fall: number, one: Look, two: Look, rnd: () => number) {
  const n = Math.max(3, Math.round((x1 - x0) / 0.52)), w = (x1 - x0) / n, sag = 0.06 + rnd() * 0.09, both = (p: V[], l: Look) => shell.face(p, l).face([...p].reverse(), shaded(l, 0.5));
  for (let i = 0; i < n; i++) {
    const a = x0 + i * w, b = a + w, l = i % 2 ? two : one, torn = rnd(), m: V = [0, y - fall * 0.55 - sag, out * 0.5], cut = torn < 0.1 ? 0.25 + rnd() * 0.4 : 1;
    both([[a, m[1], m[2]], [b, m[1] + 0.012, m[2]], [b, y, 0.05], [a, y, 0.05]], l); if (torn < 0.04) continue;
    if (cut < 1) { both([[a, m[1] - fall * 0.45 * cut, m[2] + out * 0.5 * cut], [b, m[1] - fall * 0.45 * cut * 0.5, m[2] + out * 0.5 * cut * 0.5], [b, m[1], m[2]], [a, m[1], m[2]]], l); both([[a + w * 0.2, y - fall - 0.5 - rnd() * 0.3, out - 0.05], [a + w * 0.6, y - fall - 0.4, out - 0.04], [a + w * 0.7, y - fall, out], [a + w * 0.1, y - fall, out]], shaded(l, 0.9)); continue; }
    both([[a, y - fall, out], [b, y - fall, out], [b, m[1], m[2]], [a, m[1], m[2]]], l); const d = 0.2 + (i % 2) * 0.02; both([[a, y - fall - d * 0.72, out + 0.012], [(a + b) / 2, y - fall - d, out + 0.014], [b, y - fall - d * 0.72, out + 0.012], [b, y - fall, out + 0.002], [a, y - fall, out + 0.002]], l);
  }
  trim.beam([x0, y - fall, out], [x1, y - fall, out], 0.035, 0.035, IRON); for (const x of [x0 + 0.03, (x0 + x1) / 2, x1 - 0.03]) trim.beam([x, y - fall, out], [x, y - fall - 0.02, 0.03], 0.028, 0.028, IRON).beam([x, y - fall, out - 0.02], [x, y - 0.03, 0.04], 0.025, 0.025, IRON);
}
/** A flat roof over the sidewalk, hung from the wall on rods. */
export function canopy({ shell, trim }: Pair, x0: number, x1: number, y: number, out: number, l: Look, rods = 1.05) {
  shell.box((x0 + x1) / 2, y, out / 2, x1 - x0, 0.16, out, l); trim.slab(x0 - 0.02, x1 + 0.02, y - 0.03, y + 0.02, out, out + 0.03, STEEL).slab(x0 - 0.02, x1 + 0.02, y + 0.14, y + 0.19, out, out + 0.03, STEEL);
  const n = Math.max(1, Math.round((x1 - x0) / 2.6)); for (let i = 0; i <= n; i++) { const x = x0 + 0.12 + ((x1 - x0 - 0.24) * i) / n; trim.beam([x, y + 0.14, out - 0.14], [x, y + rods, 0.03], 0.028, 0.028, IRON).slab(x - 0.07, x + 0.07, y + rods - 0.09, y + rods + 0.09, 0, 0.025, IRON); }
}
/** A steep little roof of shakes along the front, on braces. */
export function pent({ shell, trim }: Pair, x0: number, x1: number, y: number, out: number, high: number, cover: Look, wood: Look) {
  const t = 0.09; shell.face([[x0, y, out], [x1, y, out], [x1, y + high, 0.02], [x0, y + high, 0.02]], cover).face([[x0, y - t, 0.0], [x1, y - t, 0.0], [x1, y - t, out], [x0, y - t, out]], shaded(wood, 0.7)).face([[x0, y - t, out], [x1, y - t, out], [x1, y, out], [x0, y, out]], cover);
  shell.face([[x0, y - t, 0], [x0, y - t, out], [x0, y, out], [x0, y + high, 0]], cover).face([[x1, y - t, out], [x1, y - t, 0], [x1, y + high, 0], [x1, y, out]], cover);
  const n = Math.max(1, Math.round((x1 - x0) / 2.4)); for (let i = 0; i <= n; i++) { const x = x0 + 0.1 + ((x1 - x0 - 0.2) * i) / n; trim.beam([x, y - 0.75, 0.05], [x, y - t - 0.03, out - 0.12], 0.09, 0.09, wood).beam([x, y - t - 0.05, 0.02], [x, y - t - 0.05, out - 0.05], 0.09, 0.09, wood).beam([x, y - 0.95, 0.045], [x, y - t, 0.045], 0.09, 0.09, wood); }
}
/** A painted board on the front, its picture on it, and lamps over it on bent arms. */
/** `low`: how far down it may hang over the floor once one end came off. */
export function sign({ shell, trim, years }: Pair, id: Pic, x: number, y: number, w: number, h: number, z = 0.02, lamps = true, back: Look = look('wood', 0.7, 0.6, 0.5), low = y - h / 2 - 0.5) {
  const since = shell.points;
  shell.slab(x - w / 2, x + w / 2, y - h / 2, y + h / 2, z - 0.02, z + 0.05, back); hang(shell, id, x, y, z + 0.054, w - 0.02, h - 0.02);
  const p = shell.spot(x, y, 0); if (loose(years, p.x, p.z, 'sign')) { const way = luck(p.x, p.z, 'sign end') < 0.5 ? 1 : -1, most = Math.asin(Math.min(0.5, Math.max(0, y - h / 2 - low) / w)), by = Math.min(most, 0.16 + 0.3 * luck(p.x, p.z, 'sign far')); shell.tip(since, [x + way * (w / 2 - 0.12), y + h / 2 - 0.08, z], [0, 0, 1], way * by); shell.tip(since, [x, y + h / 2, z], [1, 0, 0], -0.05); }
  if (lamps) { const n = Math.max(1, Math.round(w / 2.2)); for (let i = 0; i < n; i++) { const u = x - w / 2 + ((i + 0.5) * w) / n, t = y + h / 2; trim.beam([u, t + 0.05, z], [u, t + 0.34, z + 0.16], 0.022, 0.022, IRON).beam([u, t + 0.34, z + 0.16], [u, t + 0.3, z + 0.46], 0.022, 0.022, IRON).box(u, t + 0.15, z + 0.48, 0.21, 0.1, 0.21, IRON).box(u, t + 0.23, z + 0.48, 0.1, 0.09, 0.1, IRON).box(u, t + 0.14, z + 0.48, 0.13, 0.012, 0.13, LAMP); } }
}
/** A square board that hangs out over the sidewalk, painted on both sides. */
export function blade({ shell, trim, years }: Pair, id: Pic, x: number, y: number, size = 0.78, turn = 0) {
  const { layer, part } = pic(id), z0 = 0.16, z1 = z0 + size, l: Look = { layer, tint: [1, 1, 1], rough: 0.85 }, t = 0.022, dip = Math.sin(turn) * size;
  trim.beam([x, y + size + 0.09, 0], [x, y + size + 0.09, z1 + 0.08], 0.035, 0.035, IRON).beam([x, y + size + 0.5, 0.02], [x, y + size + 0.1, z1 - 0.1], 0.018, 0.018, IRON).slab(x - 0.06, x + 0.06, y + size - 0.05, y + size + 0.22, 0, 0.02, IRON);
  const from = [shell.points, trim.points]; for (const z of [z0 + 0.12, z1 - 0.12]) trim.beam([x, y + size - 0.01, z], [x, y + size + 0.08, z], 0.012, 0.012, IRON);
  shell.picture([[x + t, y, z1], [x + t, y - dip, z0], [x + t, y + size - dip, z0], [x + t, y + size, z1]], l, part).picture([[x - t, y - dip, z0], [x - t, y, z1], [x - t, y + size, z1], [x - t, y + size - dip, z0]], l, part);
  const rim = look('wood', 0.5, 0.42, 0.34); trim.beam([x, y + size, z0], [x, y + size, z1], t * 2, 0.03, rim).beam([x, y, z1], [x, y - dip, z0], t * 2, 0.03, rim).beam([x, y, z1], [x, y + size, z1], t * 2, 0.03, rim).beam([x, y - dip, z0], [x, y + size - dip, z0], t * 2, 0.03, rim);
  // one hook gave way: it swings round the other, until its weight is under it
  const p = trim.spot(x, y, 0); if (loose(years, p.x, p.z, 'blade')) { const outer = luck(p.x, p.z, 'blade end') < 0.6 ? 1 : -1; [shell, trim].forEach((k, i) => k.tip(from[i], [x, y + size + 0.08, outer > 0 ? z1 - 0.12 : z0 + 0.12], [1, 0, 0], outer > 0 ? -0.6 : 0.2)); }
}
/** Slats beside a window, from `a` to `b` along the wall. One that lost a hinge hangs by the other. `h`: the window; `nth`: which of the shutters there. */
export function shutter({ trim, years }: Pair, a: number, b: number, h: Hole, l: Look, nth: number) {
  const since = trim.points, tall = h.y1 - h.y0; trim.slab(a, b, h.y0 - 0.06, h.y1 + 0.06, 0, 0.03, l); for (let k = 0; k < 9; k++) { const v = h.y0 + 0.02 + (k * (tall - 0.06)) / 9; trim.face([[a + 0.05, v, 0.044], [b - 0.05, v, 0.044], [b - 0.05, v + (tall - 0.06) / 9 - 0.012, 0.031], [a + 0.05, v + (tall - 0.06) / 9 - 0.012, 0.031]], shaded(l, 0.82)); }
  const p = trim.spot((a + b) / 2, 0, 0); if (!loose(years, p.x, p.z, 'shutter', Math.round(h.y0 / 2.9))) return; const inner = b < h.from ? 1 : -1, far = luck(p.x, p.z, 'shutter far');
  // by the upper hinge, beside the window: it swings in under it. Or by the lower one: it tips out
  if (far < 0.65) trim.tip(since, [inner > 0 ? b : a, h.y1 - 0.12, 0.02], [0, 0, 1], inner * (0.13 + far * 0.26)); else trim.tip(since, [inner > 0 ? b : a, h.y0 + 0.12, 0.02], [0, 0, 1], inner * (0.25 + far - 0.65));
  trim.tip(since, [a, h.y1, 0], [1, 0, 0], -0.035);
}
/** A machine that kept a room cool, in a window or on a wall. */
export function cooler({ trim }: Pair, x: number, y: number, w = 0.62) { trim.slab(x - w / 2, x + w / 2, y, y + 0.4, 0, 0.36, look('paint', 0.9, 0.87, 0.78)); for (let i = 0; i < 7; i++) trim.slab(x - w / 2 + 0.05, x + w / 2 - 0.05, y + 0.06 + i * 0.045, y + 0.075 + i * 0.045, 0.36, 0.366, DARK); }
/** The electric meter with its pipe up the wall. */
export function meter({ trim }: Pair, x: number, y: number, top: number) { trim.slab(x - 0.13, x + 0.13, y, y + 0.36, 0, 0.12, STEEL).slab(x - 0.075, x + 0.075, y + 0.16, y + 0.31, 0.12, 0.19, look('plain', 0.12, 0.14, 0.14, 0.15)).beam([x, y + 0.36, 0.05], [x, top, 0.05], 0.045, 0.045, STEEL).beam([x, y, 0.05], [x, y - 0.8, 0.05], 0.05, 0.05, STEEL); }
/** A pipe down the wall from the gutter. */
export function downpipe({ trim, years }: Pair, x: number, y0: number, y1: number, l: Look) {
  const p = trim.spot(x, 0, 0), since = trim.points; trim.beam([x, y1, 0.36], [x, y1 - 0.24, 0.07], 0.07, 0.07, l).beam([x, y1 - 0.2, 0.06], [x, y0 + 0.16, 0.06], 0.075, 0.06, l).beam([x, y0 + 0.18, 0.05], [x, y0 + 0.08, 0.26], 0.075, 0.06, l); for (const k of [0.25, 0.7]) trim.slab(x - 0.06, x + 0.06, y0 + (y1 - y0) * k, y0 + (y1 - y0) * k + 0.03, 0, 0.1, l);
  // let go at the top: it leans out from the wall and along it
  if (loose(years, p.x, p.z, 'pipe')) { const far = luck(p.x, p.z, 'pipe far'); trim.tip(since, [x, y0 + 0.1, 0.06], [1, 0, 0], 0.1 + 0.16 * far).tip(since, [x, y0 + 0.1, 0.06], [0, 0, 1], (luck(p.x, p.z, 'pipe way') < 0.5 ? 1 : -1) * (0.06 + 0.12 * (1 - far))); }
}
/** A lamp on the wall. */
export function wallLamp({ trim }: Pair, x: number, y: number) { trim.slab(x - 0.05, x + 0.05, y - 0.02, y + 0.14, 0, 0.02, IRON).beam([x, y + 0.1, 0], [x, y + 0.12, 0.12], 0.02, 0.02, IRON).box(x, y - 0.1, 0.13, 0.11, 0.17, 0.11, LAMP).box(x, y + 0.07, 0.13, 0.15, 0.03, 0.15, IRON).box(x, y - 0.12, 0.13, 0.13, 0.02, 0.13, IRON); }
/** Slats over a hole for air. */
export function louver({ trim }: Pair, x: number, y0: number, w: number, h: number, l: Look) { quad(trim, x - w / 2, x + w / 2, y0, y0 + h, 0.012, DARK); casing(trim, { from: x - w / 2, to: x + w / 2, y0, y1: y0 + h }, 0.06, 0.035, l, true); const n = Math.max(3, Math.round(h / 0.085)); for (let i = 0; i < n; i++) { const y = y0 + (h * i) / n; trim.face([[x - w / 2, y, 0.045], [x + w / 2, y, 0.045], [x + w / 2, y + (h / n) * 0.75, 0.014], [x - w / 2, y + (h / n) * 0.75, 0.014]], l); } }
