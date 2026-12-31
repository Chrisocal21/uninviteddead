/** The volunteer fire station: where the axe hangs and where the generator stands. The people of the town left with the engine and never came back. Pure rules, no drawing. */
import { yawOf } from './fronts';
import type { Inside } from './inside';

type At = { x: number; y: number; z: number; yaw: number };
/** Measured from the far end of the hall where the engine stood: along the front, and from the back wall (m). */
const GENERATOR = { side: 3.7, back: 1.35 }, AXE = { side: 6.4, high: 1.66 };
/** The key in a save that says somebody took it off the wall. */
export const TAKEN = 'axe:first';
const at = (all: Inside[], x: (s: Inside) => number, d: (s: Inside) => number, y: number): At | null => { const s = all.find((i) => i.plan === 'fire'); if (!s) return null; const p = s.at(x(s), d(s)); return { x: p.x, y: s.floor + y, z: p.z, yaw: yawOf(s.front) }; };
/** The one generator there is, when nobody has moved it yet. */
export const powerAt = (all: Inside[]) => at(all, (s) => s.W - GENERATOR.side, (s) => s.D - GENERATOR.back, 0);
/** The middle of the axe on its board, on the back wall. */
export const axeAt = (all: Inside[]) => at(all, (s) => s.W - AXE.side, (s) => s.D - 0.22 - 0.05, AXE.high);
