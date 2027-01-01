/**
 * The ball field on Main Street, and the playground behind it: where each thing stands and what of it is solid. Pure rules, no drawing (`ballfieldView.ts`).
 * The grass, the backstop at its north end and the playground in its corner are where the public aerial photo shows them. The field opens to the south, to the street.
 */
import type { Pt } from '../land/valley/types';

/** Whether it is there at all. */
export const FIELD_OPEN: boolean = true;
export const FIELD_KINDS = ['backstop', 'dugout', 'stand', 'gear', 'bases', 'swings', 'slide', 'spinner'] as const;
export type FieldKind = (typeof FIELD_KINDS)[number];
/** One solid piece in its thing's own frame. `wire`: you bump into it, but a shot and a look go through. */
export type Part = { x: number; z: number; w: number; d: number; y0: number; y1: number; yaw?: number; wire?: true; stair?: true };
/** Home plate, and which way the field opens. In its own frame the outfield is at +z, first base at -x and third at +x. */
export const HOME = { x: -237, z: 67, yaw: 0.262 } as const;
/** From base to base, and from home to the pitcher (m). */
export const BASE_LINE = 27.4, MOUND = 18.4;
/** The field south of the elementary school: it opens to the northeast. */
export const SCHOOL_HOME = { x: -1203, z: 1094.5, yaw: (Math.PI * 3) / 4 } as const;
type Plate = { x: number; z: number; yaw: number };
const on = (x: number, z: number, yaw = 0, home: Plate = HOME) => { const c = Math.cos(home.yaw), s = Math.sin(home.yaw); return { x: home.x + x * c + z * s, z: home.z - x * s + z * c, yaw: home.yaw + yaw }; };
/** Beside a foul line: so far along it and so far out, looking at the field. `side` 1 is third base. */
const beside = (side: 1 | -1, along: number, out: number, home: Plate = HOME) => { const h = Math.SQRT1_2; return on(side * (along + out) * h, (along - out) * h, (-side * Math.PI) / 4, home); };
export const FIELD: readonly { what: FieldKind; x: number; z: number; yaw: number }[] = [
  { what: 'backstop', ...on(0, -7.5) }, { what: 'dugout', ...beside(-1, 12.5, 7.5) }, { what: 'dugout', ...beside(1, 12.5, 7.5) }, { what: 'stand', ...beside(-1, 25, 8.6) }, { what: 'gear', ...beside(1, 22, 8) }, { what: 'bases', ...on(0, 0) },
  { what: 'swings', x: -277, z: 56.5, yaw: Math.PI / 2 }, { what: 'slide', x: -264.5, z: 54, yaw: -0.35 }, { what: 'spinner', x: -271, z: 49.6, yaw: 0.5 },
];
/** What stands on the one by the school. */
export const SCHOOL_FIELD: readonly { what: FieldKind; x: number; z: number; yaw: number }[] = [
  { what: 'backstop', ...on(0, -6, 0, SCHOOL_HOME) }, { what: 'dugout', ...beside(-1, 13, 7, SCHOOL_HOME) }, { what: 'dugout', ...beside(1, 13, 7, SCHOOL_HOME) }, { what: 'bases', ...on(0, 0, 0, SCHOOL_HOME) },
];
/** The dugout on the side of first base is the home team's. */
export const isHome = (f: { x: number; z: number }) => { const h = Math.hypot(f.x - HOME.x, f.z - HOME.z) < 100 ? HOME : SCHOOL_HOME; return (f.x - h.x) * Math.cos(h.yaw) - (f.z - h.z) * Math.sin(h.yaw) < 0; };
/** Its bare earth, in pieces without a dent: a strip along each of the four base lines, wider behind the two far ones, round home plate and under the pitcher. */
export function ballDirt(): Pt[][] {
  const h = Math.SQRT1_2, at = (u: number, v: number) => { const p = on((u - v) * h, (u + v) * h, 0, SCHOOL_HOME); return { x: p.x, z: p.z }; }, box = (u0: number, u1: number, v0: number, v1: number) => [at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1)], B = BASE_LINE, disc = (d: number, r: number) => { const m = on(0, d, 0, SCHOOL_HOME); return Array.from({ length: 12 }, (_, i) => ({ x: m.x + Math.cos((i / 6) * Math.PI) * r, z: m.z + Math.sin((i / 6) * Math.PI) * r })); };
  return [box(2, B - 2, -1.4, 1.4), box(-1.4, 1.4, 2, B - 2), box(B - 3, B + 8, -1.4, B + 3), box(-1.4, B - 3, B - 3, B + 8), disc(0, 3.6), disc(MOUND, 2.7)];
}
/** All of that field, out to where the grass was mown: nothing grew on it but grass. */
export function ballGrass(): Pt[] { const at = (x: number, z: number) => { const p = on(x, z, 0, SCHOOL_HOME); return { x: p.x, z: p.z }; }; return [at(-5, -6), at(5, -6), ...Array.from({ length: 9 }, (_, i) => { const a = (i / 8 - 0.5) * (Math.PI / 2 + 0.16); return at(Math.sin(a) * -72, Math.cos(a) * 72); }).reverse()]; }
export const BACKSTOP = { half: 3.2, wing: 5.66, high: 4.6, low: 3, boards: 0.95 } as const;
export const DUGOUT = { wide: 8, deep: 2.4, high: 2.25, /** The low fence before it leaves this much free at each end. */ way: 1.75 } as const;
export const STAND = { wide: 8, rows: 4, run: 0.62, first: 0.42, rise: 0.38 } as const;
/** The shed for the bats and the balls: its door stands open. */
export const GEAR = { wide: 3.2, deep: 2.6, high: 2.35, door: 1.05, floor: 0.1 } as const;
export const SWINGS = { wide: 5.2, high: 2.5, foot: 1.15, seats: 3 } as const;
export const SLIDE = { half: 0.62, deck: 1.6, steps: 7, run: 0.24, long: 3 } as const;
export const SPINNER = { r: 1.35, high: 0.36 } as const;

export function fieldParts(what: FieldKind): Part[] {
  const box = (x: number, z: number, w: number, d: number, y0: number, y1: number, more: Partial<Part> = {}): Part => ({ x, z, w, d, y0, y1, ...more });
  if (what === 'backstop') {
    const { half, wing, high, low, boards } = BACKSTOP, u = half + wing * Math.SQRT1_2 / 2, v = (wing * Math.SQRT1_2) / 2, all: [number, number, number, number, number][] = [[0, 0, half * 2, 0, high], [-u, v, wing, Math.PI / 4, low], [u, v, wing, -Math.PI / 4, low]];
    return all.flatMap(([x, z, w, yaw, top]) => [box(x, z, w, 0.12, -0.4, boards, { yaw }), box(x, z, w, 0.08, boards, top, { yaw, wire: true })]);
  }
  if (what === 'dugout') {
    const { wide: w, deep: d, high, way } = DUGOUT;
    return [box(0, -d / 2 + 0.1, w, 0.2, -0.6, high), ...[-1, 1].map((s) => box(s * (w / 2 - 0.1), 0, 0.2, d, -0.6, high)), box(0, 0.2, w + 0.5, d + 0.7, high, high + 0.16), box(0, -d / 2 + 0.44, w - 1, 0.4, 0, 0.48), box(0, d / 2 - 0.06, w - 2 * way, 0.08, -0.2, 1, { wire: true })];
  }
  if (what === 'stand') { const { wide, rows, run, first, rise } = STAND; return [...Array.from({ length: rows }, (_, i) => box(0, -i * run, wide, run, -0.3, first + i * rise)), box(0, -rows * run + run / 2 - 0.04, wide, 0.07, first + (rows - 1) * rise, first + (rows - 1) * rise + 1, { wire: true })]; }
  if (what === 'gear') { const { wide: w, deep: d, high, door } = GEAR, side = (w - door) / 2; return [box(0, -d / 2 + 0.05, w, 0.1, -0.4, high), ...[-1, 1].map((s) => box(s * (w / 2 - 0.05), 0, 0.1, d, -0.4, high)), ...[-1, 1].map((s) => box(s * (door / 2 + side / 2), d / 2 - 0.05, side, 0.1, -0.4, high)), box(0, 0.1, w + 0.4, d + 0.6, high, high + 0.12), box(0, 0, w - 0.2, d - 0.1, -0.4, GEAR.floor)]; }
  if (what === 'swings') { const { wide, high, foot } = SWINGS; return [-1, 1].flatMap((s) => [-1, 1].map((t) => box((s * wide) / 2, t * foot * 0.55, 0.1, foot * 0.9, -0.3, high * 0.75))); }
  if (what === 'slide') { const { half, deck, steps, run, long } = SLIDE, w = half * 2; return [box(0, 0, w, w, -0.3, deck), ...Array.from({ length: steps - 1 }, (_, i) => box(0, -half - (i + 0.5) * run, w * 0.7, run, -0.3, deck - ((i + 1) * deck) / steps)), ...[0, 1, 2].map((i) => box(0, half + ((i + 0.5) * long) / 3, 0.6, long / 3, -0.3, deck * (1 - (i + 0.6) / 3)))]; }
  if (what === 'spinner') return [box(0, 0, SPINNER.r * 1.7, SPINNER.r * 1.7, -0.2, SPINNER.high)];
  return []; // the bases lie on the ground
}
/** Where the grass was cut away for the players to run, while somebody still looked after it: a fan around the bases, without the square of grass inside them. */
export function infield(p: Pt): boolean {
  const c = Math.cos(HOME.yaw), s = Math.sin(HOME.yaw), dx = p.x - HOME.x, dz = p.z - HOME.z, x = dx * c - dz * s, z = dx * s + dz * c;
  if (Math.hypot(x, z) < 4 || Math.hypot(x, z - MOUND) < 2.7) return true; if (z < Math.abs(x) - 2.2 || Math.hypot(x, z - MOUND) > 28) return false;
  const u = (z + x) * Math.SQRT1_2, v = (z - x) * Math.SQRT1_2; return !(u > 1.4 && v > 1.4 && u < BASE_LINE - 2 && v < BASE_LINE - 2);
}
