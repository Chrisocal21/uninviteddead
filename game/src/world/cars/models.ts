/** The parked cars there are, as numbers for `body.ts`, and which one stands where in which color. All made up: no maker, no badge, no lettering. Metres, x forward from the middle, y up from the road. */
import { mulberry32 } from '../../land/util/rng';
import type { Kind } from '../clutter';
import type { Stuff, Tools } from './body';
import type { RigName } from './rigs';

type Lamps = readonly [number, number, number, number];
/** Openings round the face of a wheel: how many, from and to where (1 is the edge of the rim), how much of the way round they take; and its nuts and its cap (how big). */
export type Vents = { n: number; from: number; to: number; wide: number; nuts: number; cap: number };
export type Spec = {
  long: number; wide: number; high: number; /** Foot of the sides, and of the front and the back. */ sill: number; chin: number; belt: number; /** Wheel and tire, how far the arch is off it, and how round the arch is. */ wheel: number; arch: number; flat: number; tire: number; rim: number; axles: readonly [number, number];
  /** The upper edge of the lower body, from tail to nose. */ line: readonly (readonly [number, number])[]; /** The windshield's foot and head, the rear window's head and foot. */ cowl: number; head: number; rear: number; back: number;
  /** How far the nose and the tail lean, how deep the corners are, how square (tail, nose; 2 is round), how soft all of it is (0 to 1), and how high the hood arches. */ nose: number; tail: number; corner: number; round: readonly [number, number]; soft: number; crown: number; roof: number; bow: number;
  /** From the back: foot, head, width, and what it is made of. */ posts: readonly (readonly [number, number, number, Stuff?])[]; /** Between which posts there is sheet metal in place of a window. */ blind?: readonly number[]; /** What comes off with the doors: from where to where. */ doors: readonly [number, number]; seams: readonly number[]; handles: readonly number[]; handleY: number;
  bumper: { y: number; tall: number; out: number; stuff: Stuff; /** How far round the corner. */ wrap: number; rubber?: boolean }; trim: 'chrome' | 'black'; rub?: readonly [number, number, Stuff];
  face: { lamps: Lamps; split?: boolean; grille?: readonly [number, number, number]; bars: number; ribs: number; /** The grille and the frames of the lamps, if not like the rest. */ trim?: Stuff; blink?: readonly [number, number, number, number, number?] }; rump: { lamps: Lamps; amber?: readonly [number, number]; white?: readonly [number, number]; plate: number };
  seat: number; sitting: number; rows: number; bench?: boolean; /** The floor of a truck's bed. */ bed?: number; hub: readonly (readonly [number, number])[]; vents: Vents; second?: number; more?: (t: Tools) => void;
};
const DISH = [[0.62, 0.95], [0.56, 0.88], [0.6, 0.8], [0.74, 0.62], [0.72, 0.42], [0.66, 0.34], [0.68, 0.2], [0.68, 0]] as const, COVER = [[0.82, 0.96], [0.93, 0.9], [0.86, 0.82], [0.88, 0.6], [0.98, 0.48], [0.92, 0.4], [1, 0.18], [1.02, 0]] as const;
const ALLOY = [[0.8, 0.96], [0.86, 0.88], [0.84, 0.6], [0.78, 0.3], [0.7, 0.24], [0.72, 0]] as const, TRUCK = [[0.5, 0.95], [0.42, 0.86], [0.5, 0.74], [0.6, 0.56], [0.56, 0.4], [0.72, 0.3], [0.9, 0.24], [0.94, 0]] as const;
/** Slots in plain steel, a pressed cover, five or six spokes, and the deep steel wheel of a truck. */
const slots = (n: number): Vents => ({ n, from: 0.66, to: 0.79, wide: 0.42, nuts: 5, cap: 0.2 }), pressed: Vents = { n: 14, from: 0.62, to: 0.8, wide: 0.42, nuts: 0, cap: 0.24 }, spokes = (n: number): Vents => ({ n, from: 0.4, to: 0.87, wide: 0.56, nuts: 5, cap: 0.18 }), deep = (n: number): Vents => ({ n, from: 0.6, to: 0.74, wide: 0.36, nuts: 6, cap: 0 });
const rails = (from: number, to: number) => (t: Tools) => t.on('body', true, () => { for (const x of [from, (from + to) / 2, to]) t.box([x, t.H + 0.012, t.zt - 0.07], [0.07, 0.05, 0.03], 'black'); t.box([(from + to) / 2, t.H + 0.045, t.zt - 0.07], [to - from + 0.1, 0.022, 0.028], 'chrome'); });

/** Two bars across the rails and a basket on them. Chris (Dec 30, 2026): his old wagon needs its roof rack. */
const basket = (from: number, to: number) => (t: Tools) => t.on('body', true, () => {
  const y = t.H + 0.075, w = t.zt - 0.12, x0 = from + 0.14, x1 = to - 0.14, m = (x0 + x1) / 2;
  for (const x of [from + 0.3, to - 0.3]) t.box([x, y - 0.012, 0], [0.05, 0.026, 2 * t.zt - 0.08], 'black', { one: true });
  for (const h of [0.02, 0.17]) { t.box([m, y + h, w], [x1 - x0, 0.022, 0.022], 'black'); for (const x of [x0, x1]) t.box([x, y + h, 0], [0.022, 0.022, 2 * w], 'black', { one: true }); }
  for (const k of [0, 1 / 3, 2 / 3, 1]) t.box([x0 + (x1 - x0) * k, y + 0.095, w], [0.018, 0.15, 0.018], 'black'); for (const x of [x0, x1]) t.box([x, y + 0.095, w * 0.36], [0.018, 0.15, 0.018], 'black');
  for (let i = 1; i < 7; i++) t.box([x0 + ((x1 - x0) * i) / 7, y + 0.02, 0], [0.03, 0.01, 2 * w], 'black', { one: true });
});

export const MODELS = {
  /** The long square wagon with the upright tail that you still see everywhere up here. Chris had a gold one. */
  brick: {
    long: 4.7, wide: 1.72, high: 1.46, sill: 0.26, chin: 0.3, belt: 0.9, wheel: 0.315, arch: 0.055, flat: 0.97, tire: 0.185, rim: 0.63, axles: [-1.2, 1.45], line: [[-2.35, 0.9], [-1, 0.905], [0.8, 0.915], [0.95, 0.91], [2.05, 0.83], [2.35, 0.8]],
    cowl: 0.86, head: 0.3, rear: -2.1, back: -2.24, nose: 0.05, tail: 0.05, corner: 0.42, round: [6.6, 6.2], soft: 0.16, crown: 0.036, roof: 1.3, bow: 0.05,
    posts: [[-2.17, -2.06, 0.13], [-0.98, -0.98, 0.075, 'black'], [-0.08, -0.12, 0.08, 'black'], [0.76, 0.3, 0.065]], doors: [-0.79, 0.86], seams: [-0.79, -0.08, 0.85], handles: [-0.62, 0.1], handleY: 0.1,
    bumper: { y: 0.5, tall: 0.15, out: 0.085, stuff: 'rubber', wrap: 0.97 }, trim: 'black', rub: [0.56, 0.05, 'rubber'],
    face: { lamps: [0.66, 0.36, 0.61, 0.765], grille: [0.31, 0.61, 0.775], bars: 0, ribs: 13, trim: 'chrome', blink: [0.82, 0.685, 0.61, 0.765] }, rump: { lamps: [0.6, 0.86, 0.6, 0.86], amber: [0.6, 0.68], plate: 0.7 },
    seat: -0.04, sitting: 0.13, rows: 2, hub: DISH, vents: slots(8),
    more: (t) => { rails(-1.9, -0.1)(t); basket(-1.8, -0.25)(t); t.on('body', true, () => { t.strip(2.87, 2.9, 0.6, 0.79, 0.018, 'chrome', { deep: true, n: 1 }); t.skin([0, 1], [0, 1], (u, v) => [-2.3 + v * 0.05, 1.0 + v * 0.02, u * 0.35], { stuff: 'black' }); }); },
  },
  /** A square family sedan. */
  boxy: {
    long: 4.45, wide: 1.72, high: 1.4, sill: 0.26, chin: 0.3, belt: 0.89, wheel: 0.305, arch: 0.055, flat: 0.96, tire: 0.18, rim: 0.62, axles: [-1.25, 1.35], line: [[-2.22, 0.88], [-1.5, 0.9], [0.8, 0.905], [1.95, 0.83], [2.22, 0.79]],
    cowl: 0.74, head: 0.14, rear: -0.98, back: -1.46, nose: 0.04, tail: 0.06, corner: 0.42, round: [8, 8], soft: 0.2, crown: 0.03, roof: 1.26, bow: 0.06,
    posts: [[-1.36, -1.0, 0.2], [-0.98, -0.88, 0.03, 'black'], [-0.18, -0.2, 0.08, 'black'], [0.64, 0.14, 0.06]], doors: [-0.86, 0.75], seams: [-0.86, -0.18, 0.74], handles: [-0.68, 0], handleY: 0.1,
    bumper: { y: 0.5, tall: 0.14, out: 0.085, stuff: 'chrome', wrap: 0.95, rubber: true }, trim: 'chrome', rub: [0.6, 0.032, 'chrome'],
    face: { lamps: [0.74, 0.44, 0.6, 0.75], split: true, grille: [0.4, 0.59, 0.77], bars: 6, ribs: 0, blink: [0.72, 0.46, 0.565, 0.595] }, rump: { lamps: [0.42, 0.84, 0.63, 0.8], white: [0.42, 0.5], plate: 0.7 },
    seat: -0.14, sitting: 0.13, rows: 2, hub: COVER, vents: pressed,
  },
  /** A small hatchback with three doors. */
  hatch: {
    long: 3.85, wide: 1.62, high: 1.38, sill: 0.24, chin: 0.27, belt: 0.88, wheel: 0.285, arch: 0.05, flat: 1, tire: 0.165, rim: 0.6, axles: [-1.12, 1.23], line: [[-1.92, 0.9], [-1, 0.9], [0.75, 0.88], [1.6, 0.76], [1.92, 0.68]],
    cowl: 0.8, head: 0.12, rear: -1.28, back: -1.76, nose: 0.1, tail: 0.1, corner: 0.42, round: [6, 6], soft: 0.4, crown: 0.035, roof: 1.18, bow: 0.08,
    posts: [[-1.6, -1.24, 0.26], [-0.32, -0.36, 0.08, 'black'], [0.7, 0.12, 0.06]], doors: [-0.42, 0.82], seams: [-0.42, 0.8], handles: [-0.24], handleY: 0.12,
    bumper: { y: 0.46, tall: 0.2, out: 0.05, stuff: 'rubber', wrap: 0.98 }, trim: 'black', rub: [0.52, 0.045, 'rubber'],
    face: { lamps: [0.76, 0.46, 0.575, 0.695], grille: [0.43, 0.585, 0.685], bars: 3, ribs: 0, blink: [0.92, 0.78, 0.575, 0.695] }, rump: { lamps: [0.56, 0.9, 0.62, 0.8], amber: [0.8, 0.9], white: [0.56, 0.64], plate: 0.7 },
    seat: 0.02, sitting: 0.13, rows: 2, hub: DISH, vents: slots(10),
  },
  /** The round sedan everybody's aunt drove. */
  soft: {
    long: 4.5, wide: 1.78, high: 1.42, sill: 0.24, chin: 0.24, belt: 0.9, wheel: 0.315, arch: 0.05, flat: 1.02, tire: 0.195, rim: 0.62, axles: [-1.25, 1.42], line: [[-2.25, 0.92], [-1.6, 0.96], [-0.6, 0.93], [0.9, 0.89], [1.8, 0.77], [2.25, 0.63]],
    cowl: 0.98, head: 0.14, rear: -0.92, back: -1.62, nose: 0.16, tail: 0.12, corner: 0.62, round: [3.6, 3.2], soft: 0.9, crown: 0.055, roof: 1.18, bow: 0.12,
    posts: [[-1.5, -0.95, 0.2], [-1.02, -0.82, 0.03, 'black'], [-0.18, -0.24, 0.08, 'black'], [0.86, 0.14, 0.06]], doors: [-0.86, 0.82], seams: [-0.86, -0.18, 0.8], handles: [-0.68, 0], handleY: 0.13,
    bumper: { y: 0.42, tall: 0.24, out: 0.028, stuff: 'paint', wrap: 0.98 }, trim: 'black', rub: [0.5, 0.05, 'paint'],
    face: { lamps: [0.86, 0.42, 0.575, 0.69], grille: [0.26, 0.6, 0.68], bars: 2, ribs: 0, blink: [0.92, 0.84, 0.58, 0.68] }, rump: { lamps: [0.4, 0.94, 0.68, 0.82], white: [0.4, 0.5], plate: 0.72 },
    seat: -0.06, sitting: 0.14, rows: 2, hub: ALLOY, vents: spokes(5),
  },
  /** A coupe with a long hood and a short tail. */
  coupe: {
    long: 4.5, wide: 1.8, high: 1.3, sill: 0.23, chin: 0.27, belt: 0.86, wheel: 0.32, arch: 0.045, flat: 1, tire: 0.21, rim: 0.6, axles: [-1.28, 1.36], line: [[-2.25, 0.88], [-1.5, 0.91], [-0.6, 0.87], [0.5, 0.86], [1.9, 0.79], [2.25, 0.74]],
    cowl: 0.6, head: -0.06, rear: -0.86, back: -1.62, nose: 0.02, tail: 0.1, corner: 0.42, round: [6, 7], soft: 0.45, crown: 0.045, roof: 1.12, bow: 0.1,
    posts: [[-1.42, -0.86, 0.34], [-0.52, -0.5, 0.06], [0.48, -0.06, 0.06]], doors: [-0.62, 0.66], seams: [-0.62, 0.66], handles: [-0.44], handleY: 0.12,
    bumper: { y: 0.46, tall: 0.13, out: 0.07, stuff: 'chrome', wrap: 0.93 }, trim: 'chrome',
    face: { lamps: [0.72, 0.42, 0.57, 0.71], split: true, grille: [0.4, 0.56, 0.72], bars: 7, ribs: 0, blink: [0.7, 0.5, 0.33, 0.375, 0.01] }, rump: { lamps: [0.24, 0.86, 0.64, 0.77], white: [0.24, 0.32], plate: 0.36 },
    seat: -0.3, sitting: 0.1, rows: 2, hub: ALLOY, vents: spokes(5),
  },
  /** The big one with wood on its sides. */
  woody: {
    long: 4.7, wide: 1.82, high: 1.45, sill: 0.25, chin: 0.29, belt: 0.88, wheel: 0.325, arch: 0.05, flat: 0.94, tire: 0.2, rim: 0.6, axles: [-1.22, 1.45], line: [[-2.35, 0.88], [0.8, 0.88], [2.05, 0.84], [2.35, 0.81]],
    cowl: 0.84, head: 0.18, rear: -2.02, back: -2.22, nose: 0.02, tail: 0.04, corner: 0.4, round: [8, 9], soft: 0.25, crown: 0.03, roof: 1.34, bow: 0.08,
    posts: [[-2.08, -1.94, 0.2], [-1.02, -1, 0.09], [-0.1, -0.14, 0.08], [0.74, 0.18, 0.06]], doors: [-0.8, 0.84], seams: [-0.8, -0.1, 0.83], handles: [-0.62, 0.08], handleY: 0.1,
    bumper: { y: 0.49, tall: 0.15, out: 0.09, stuff: 'chrome', wrap: 0.95, rubber: true }, trim: 'chrome',
    face: { lamps: [0.78, 0.46, 0.6, 0.76], split: true, grille: [0.42, 0.59, 0.78], bars: 0, ribs: 16, blink: [0.93, 0.8, 0.6, 0.76] }, rump: { lamps: [0.76, 0.9, 0.56, 0.84], white: [0.76, 0.8], plate: 0.7 },
    seat: -0.06, sitting: 0.14, rows: 2, bench: true, hub: COVER, vents: pressed,
    more: (t) => { rails(-1.8, -0.2)(t); for (const [a, b, p] of [[1.0, t.qAt(-1.6), 'body'], [t.qAt(-0.78), t.qAt(0.83), 'doors'], [t.qAt(0.84), t.qAt(1.06), 'body'], [t.qAt(1.84), 1.98, 'body']] as const) t.on(p, false, () => { t.strip(a, b, 0.5, 0.76, 0.004, 'wood'); }); t.on('body', true, () => { for (const [a, b] of [[1.0, t.qAt(-1.6)], [t.qAt(-0.78), t.qAt(1.06)], [t.qAt(1.84), 1.98]]) for (const y of [0.49, 0.755]) t.strip(a, b, y, y + 0.016, 0.01, 'chrome'); }); },
  },
  /** A van for a family of seven. */
  minivan: {
    long: 4.65, wide: 1.8, high: 1.7, sill: 0.25, chin: 0.27, belt: 0.95, wheel: 0.315, arch: 0.05, flat: 0.98, tire: 0.19, rim: 0.61, axles: [-1.35, 1.45], line: [[-2.33, 0.97], [0.6, 0.96], [1.3, 0.93], [2, 0.78], [2.33, 0.7]],
    cowl: 1.28, head: 0.42, rear: -2.06, back: -2.24, nose: 0.1, tail: 0.05, corner: 0.42, round: [7, 5.5], soft: 0.42, crown: 0.045, roof: 1.42, bow: 0.08,
    posts: [[-2.16, -2.04, 0.12], [-1.2, -1.18, 0.07, 'black'], [-0.06, -0.08, 0.1, 'black'], [1.14, 0.42, 0.06]], doors: [-0.2, 0.98], seams: [-1.02, -0.06, 0.97], handles: [-0.2, 0.08], handleY: 0.14,
    bumper: { y: 0.44, tall: 0.22, out: 0.04, stuff: 'rubber', wrap: 0.98 }, trim: 'black', rub: [0.52, 0.06, 'rubber'],
    face: { lamps: [0.8, 0.44, 0.585, 0.71], grille: [0.41, 0.6, 0.7], bars: 3, ribs: 0, blink: [0.94, 0.82, 0.585, 0.71] }, rump: { lamps: [0.76, 0.93, 0.62, 0.93], amber: [0.76, 0.93], plate: 0.72 },
    seat: 0.2, sitting: 0.26, rows: 3, hub: COVER, vents: pressed, more: (t) => t.on('body', true, () => { t.strip(t.qAt(-2.05), t.qAt(-0.16), 0.79, 0.805, 0.006, 'black'); }),
  },
  /** A square four by four. */
  trail: {
    long: 4.15, wide: 1.74, high: 1.76, sill: 0.42, chin: 0.44, belt: 1.08, wheel: 0.37, arch: 0.085, flat: 0.93, tire: 0.23, rim: 0.56, axles: [-1.18, 1.3], line: [[-2.07, 1.1], [0.6, 1.1], [1.8, 1.04], [2.07, 1.02]],
    cowl: 0.72, head: 0.34, rear: -1.92, back: -2.02, nose: 0.02, tail: 0.02, corner: 0.34, round: [10, 10], soft: 0.08, crown: 0.022, roof: 1.4, bow: 0.04,
    posts: [[-1.95, -1.88, 0.13], [-0.78, -0.78, 0.09], [-0.08, -0.1, 0.09], [0.62, 0.34, 0.07]], doors: [-0.72, 0.72], seams: [-0.7, -0.08, 0.7], handles: [-0.56, 0.08], handleY: 0.12,
    bumper: { y: 0.55, tall: 0.13, out: 0.1, stuff: 'steel', wrap: 0.9 }, trim: 'black', rub: [0.72, 0.05, 'rubber'],
    face: { lamps: [0.74, 0.46, 0.76, 0.93], grille: [0.42, 0.74, 0.95], bars: 0, ribs: 7, blink: [0.88, 0.76, 0.76, 0.93] }, rump: { lamps: [0.72, 0.88, 0.72, 0.98], amber: [0.8, 0.88], plate: 0.78 },
    seat: -0.05, sitting: 0.26, rows: 2, hub: TRUCK, vents: deep(6),
    more: (t) => { rails(-1.7, 0.1)(t); t.on('body', false, () => t.turned([-t.L - 0.13, 1.0, 0.3], [[-0.11, 0.2], [-0.11, 0.34], [0, 0.37], [0.09, 0.34], [0.09, 0.2], [0.07, 0]], 'tire', 16, { one: true, axis: 'x' })); },
  },
  /** An old square pickup with a bench seat. */
  hauler: {
    long: 5.15, wide: 1.9, high: 1.74, sill: 0.42, chin: 0.44, belt: 1.05, wheel: 0.37, arch: 0.075, flat: 0.92, tire: 0.23, rim: 0.56, axles: [-1.42, 1.62], line: [[-2.57, 1.06], [-0.6, 1.06], [0.9, 1.08], [2.2, 1.05], [2.57, 1.03]],
    cowl: 0.98, head: 0.5, rear: -0.48, back: -0.6, nose: 0.02, tail: 0.02, corner: 0.36, round: [11, 9], soft: 0.15, crown: 0.03, roof: 1.42, bow: 0.06, bed: 0.68,
    posts: [[-0.52, -0.44, 0.13], [0.88, 0.5, 0.07]], doors: [-0.4, 0.96], seams: [-0.4, 0.95], handles: [-0.24], handleY: 0.13,
    bumper: { y: 0.55, tall: 0.17, out: 0.1, stuff: 'chrome', wrap: 0.9 }, trim: 'chrome', rub: [0.8, 0.026, 'chrome'],
    face: { lamps: [0.76, 0.5, 0.74, 0.91], grille: [0.47, 0.72, 0.95], bars: 5, ribs: 6, blink: [0.74, 0.52, 0.685, 0.725] }, rump: { lamps: [0.84, 0.95, 0.68, 0.97], white: [0.84, 0.87], plate: 0.55 },
    seat: 0.14, sitting: 0.28, rows: 1, bench: true, hub: TRUCK, vents: deep(8),
  },
  /** A newer, rounder pickup with a longer cab. */
  crew: {
    long: 5.2, wide: 1.9, high: 1.75, sill: 0.4, chin: 0.38, belt: 1.06, wheel: 0.375, arch: 0.065, flat: 0.98, tire: 0.24, rim: 0.58, axles: [-1.5, 1.62], line: [[-2.6, 1.08], [-0.9, 1.08], [1, 1.06], [2.1, 0.99], [2.6, 0.92]],
    cowl: 1.14, head: 0.52, rear: -0.86, back: -1, nose: 0.05, tail: 0.02, corner: 0.5, round: [9, 4.6], soft: 0.55, crown: 0.06, roof: 1.4, bow: 0.09, bed: 0.7,
    posts: [[-0.9, -0.82, 0.12], [-0.12, -0.14, 0.09], [1.02, 0.52, 0.065]], doors: [-0.72, 1.02], seams: [-0.72, -0.12, 1.0], handles: [0.06], handleY: 0.14,
    bumper: { y: 0.52, tall: 0.22, out: 0.07, stuff: 'chrome', wrap: 0.9 }, trim: 'black',
    face: { lamps: [0.86, 0.52, 0.72, 0.87], grille: [0.46, 0.66, 0.87], bars: 3, ribs: 0, blink: [0.94, 0.86, 0.72, 0.87] }, rump: { lamps: [0.84, 0.97, 0.7, 0.99], white: [0.84, 0.88], plate: 0.55 },
    seat: 0.24, sitting: 0.28, rows: 2, hub: ALLOY, vents: spokes(6),
  },
  /** A small pickup with a shell over its bed. */
  camper: {
    long: 4.6, wide: 1.68, high: 1.6, sill: 0.38, chin: 0.4, belt: 0.98, wheel: 0.33, arch: 0.06, flat: 0.95, tire: 0.2, rim: 0.57, axles: [-1.28, 1.42], line: [[-2.3, 0.98], [0.6, 0.98], [1.9, 0.93], [2.3, 0.9]],
    cowl: 0.92, head: 0.42, rear: -0.38, back: -0.5, nose: 0.03, tail: 0.02, corner: 0.36, round: [10, 8], soft: 0.2, crown: 0.03, roof: 1.24, bow: 0.06, bed: 0.62,
    posts: [[-0.42, -0.34, 0.13], [0.82, 0.42, 0.065]], doors: [-0.32, 0.9], seams: [-0.32, 0.89], handles: [-0.16], handleY: 0.12,
    bumper: { y: 0.5, tall: 0.13, out: 0.08, stuff: 'black', wrap: 0.92 }, trim: 'black', rub: [0.74, 0.022, 'black'],
    face: { lamps: [0.76, 0.48, 0.67, 0.82], grille: [0.45, 0.66, 0.83], bars: 6, ribs: 0, blink: [0.9, 0.78, 0.67, 0.82] }, rump: { lamps: [0.82, 0.94, 0.62, 0.88], amber: [0.82, 0.94], plate: 0.5 },
    seat: 0.12, sitting: 0.24, rows: 1, hub: TRUCK, vents: deep(6),
    more: (t) => { const x0 = -t.L + 0.05, x1 = -0.56, w = t.W - 0.07, y = 0.97, h = 0.5; t.on('body', false, () => { t.skin([x0, x1], [0, 1], (x, v) => [x + (x === x0 ? v * 0.08 : 0), y + v * h * 0.86, w - v * 0.07], { stuff: 'plate' }); t.skin([x0 + 0.08, x1], [0, 0.6, 0.88, 1], (x, k) => [x, y + h - 0.07 * k ** 4, (w - 0.07) * k], { stuff: 'plate' }); for (const x of [x0, x1]) t.skin([0, 1], [0, 1], (k, v) => [x + (x === x0 ? v * 0.08 : 0), y + v * h * 0.9, (w - v * 0.07) * k], { stuff: 'plate' }); });
      t.on('body', true, () => { t.skin([x0 + 0.3, x1 - 0.3], [0, 1], (x, v) => [x, y + 0.12 + v * 0.22, w - (0.12 + v * 0.22) / (h * 0.86) * 0.07 + 0.006], { stuff: 'black' }); t.skin([0, 0.8], [0, 1], (k, v) => [x0 - 0.006 + (0.12 + v * 0.26) / h * 0.08, y + 0.12 + v * 0.26, (w - 0.05) * k], { stuff: 'black' }); }); },
  },
} as const satisfies Record<string, Spec>;
export type ModelName = keyof typeof MODELS;
export const MODEL_NAMES = Object.keys(MODELS) as ModelName[];
/** Which of them can stand where a sedan, a wagon or a pickup stood: never longer or wider than the spot was measured for. */
export const FITTING: Record<'sedan' | 'wagon' | 'pickup', readonly ModelName[]> = { sedan: ['boxy', 'soft', 'hatch', 'coupe'], wagon: ['brick', 'minivan', 'trail', 'woody'], pickup: ['hauler', 'crew', 'camper'] };

/** Paint, linear: what cars were sold in from the seventies to 2019. Eighteen years of sun come on top (`carsView.ts`). */
export const COLORS = {
  gold: [0.33, 0.225, 0.085], cream: [0.5, 0.45, 0.33], white: [0.52, 0.52, 0.49], silver: [0.34, 0.35, 0.355], gray: [0.13, 0.135, 0.14], black: [0.022, 0.023, 0.025], navy: [0.022, 0.04, 0.1], sky: [0.14, 0.24, 0.34], teal: [0.03, 0.13, 0.13], forest: [0.022, 0.07, 0.035],
  sage: [0.16, 0.2, 0.13], maroon: [0.115, 0.014, 0.018], red: [0.3, 0.022, 0.016], rust: [0.27, 0.075, 0.02], brown: [0.085, 0.045, 0.024], tan: [0.28, 0.215, 0.135], mustard: [0.36, 0.22, 0.03],
} as const satisfies Record<string, readonly [number, number, number]>;
export type ColorName = keyof typeof COLORS;
export const COLOR_NAMES = Object.keys(COLORS) as ColorName[];
export type Look = { model: ModelName | RigName; color: ColorName };

type Parked = { kind: Kind; x: number; z: number; seed: number };
/**
 * Which car stands where, and in which color. Chris (Dec 30, 2026): not the same car splattered all over the place, and two of the same never in the same color.
 * No car has a twin next to it, no two of one model share a color before every color has been used once, and what stands close together differs in color as well.
 * `gold`: where the first one you see stands. That is the gold wagon.
 */
export function looksOf<T extends Parked>(cars: readonly T[], gold?: { x: number; z: number }): Map<T, Look> {
  const out = new Map<T, Look>(), used = new Map<Look['model'], ColorName[]>(), far = (a: Parked, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z);
  const put = (c: T, look: Look) => { out.set(c, look); (used.get(look.model) ?? used.set(look.model, []).get(look.model)!).push(look.color); };
  const first = gold && cars.filter((c) => c.kind === 'wagon').sort((a, b) => far(a, gold) - far(b, gold))[0]; if (first) put(first, { model: 'brick', color: 'gold' });
  for (const c of cars) {
    if (out.has(c)) continue; const rnd = mulberry32(c.seed ^ 0x5ca1), near = [...out].filter(([o]) => far(c, o) < 70).sort((a, b) => far(c, a[0]) - far(c, b[0])).map(([, l]) => l), pick = <K>(all: readonly K[], cost: (k: K) => number): K => { let best = all[0], least = Infinity; for (const k of all) { const v = cost(k) + rnd() * 0.9; if (v < least) { least = v; best = k; } } return best; };
    const model = pick(FITTING[c.kind as keyof typeof FITTING], (m) => near.reduce((s, l, i) => s + (l.model === m ? 6 / (i + 1) : 0), 0) + (used.get(m)?.length ?? 0) * 0.35), mine = used.get(model) ?? [];
    put(c, { model, color: pick(COLOR_NAMES, (k) => mine.filter((q) => q === k).length * 50 + near.slice(0, 4).filter((l) => l.color === k).length * 4) });
  }
  return out;
}
