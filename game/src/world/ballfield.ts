/**
 * The ball field on Main Street, and the playground behind it: where each thing stands and what of it is solid. Pure rules, no drawing (`ballfieldView.ts`).
 * The grass, the backstop at its north end and the playground in its corner are where the public aerial photo shows them. The field opens to the south, to the street.
 */
import type { Pt } from '../land/valley/types';

/** The field is drawn and tested, and waits for its turn: nobody sees it yet. */
export const FIELD_OPEN: boolean = false;
export const FIELD_KINDS = ['backstop', 'dugout', 'stand', 'gear', 'bases', 'swings', 'slide', 'spinner'] as const;
export type FieldKind = (typeof FIELD_KINDS)[number];
/** One solid piece in its thing's own frame. `wire`: you bump into it, but a shot and a look go through. */
export type Part = { x: number; z: number; w: number; d: number; y0: number; y1: number; yaw?: number; wire?: true; stair?: true };
/** Home plate, and which way the field opens. In its own frame the outfield is at +z, first base at -x and third at +x. */
export const HOME = { x: -237, z: 67, yaw: 0.262 } as const;
/** From base to base, and from home to the pitcher (m). */
export const BASE_LINE = 27.4, MOUND = 18.4;
const on = (x: number, z: number, yaw = 0) => { const c = Math.cos(HOME.yaw), s = Math.sin(HOME.yaw); return { x: HOME.x + x * c + z * s, z: HOME.z - x * s + z * c, yaw: HOME.yaw + yaw }; };
/** Beside a foul line: so far along it and so far out, looking at the field. `side` 1 is third base. */
const beside = (side: 1 | -1, along: number, out: number) => { const h = Math.SQRT1_2; return on(side * (along + out) * h, (along - out) * h, (-side * Math.PI) / 4); };
export const FIELD: readonly { what: FieldKind; x: number; z: number; yaw: number }[] = [
  { what: 'backstop', ...on(0, -7.5) }, { what: 'dugout', ...beside(-1, 12.5, 7.5) }, { what: 'dugout', ...beside(1, 12.5, 7.5) }, { what: 'stand', ...beside(-1, 25, 8.6) }, { what: 'gear', ...beside(1, 22, 8) }, { what: 'bases', ...on(0, 0) },
  { what: 'swings', x: -277, z: 56.5, yaw: Math.PI / 2 }, { what: 'slide', x: -264.5, z: 54, yaw: -0.35 }, { what: 'spinner', x: -271, z: 49.6, yaw: 0.5 },
];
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
