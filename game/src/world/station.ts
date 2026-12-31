/** The volunteer fire station: where the axe hangs and where the generator stands. The people of the town left with the engine and never came back. Pure rules, no drawing. */
import { yawOf } from './fronts';
import type { Inside } from './inside';

type At = { x: number; y: number; z: number; yaw: number };
/** Measured from the far end of the hall where the engine stood: along the front, and from the back wall (m). */
const GENERATOR = { side: 3.7, back: 1.35 }, AXE = { side: 5.45, high: 1.62 };
/** The key in a save that says somebody took it off the wall. */
export const TAKEN = 'axe:first';
/** And the one that says the glass in front of it is broken. It was the axe of one of theirs who died, so it hangs like something over a mantel. */
export const BROKEN = 'axe:glass';
/** What the brass plate says. No name until Chris gives one, and never one of a real person. */
export const PLATE = ['In memory', '1978'] as const;
/** The glass: half as wide, half as high, and so far in front of the middle of the axe (m). */
export const PANE = { half: 0.6, high: 0.29, out: 0.13 };
export const caseNow = (gone: { has(key: string): boolean }): 'shut' | 'open' | 'empty' => (gone.has(TAKEN) ? 'empty' : gone.has(BROKEN) ? 'open' : 'shut');
const at = (all: Inside[], x: (s: Inside) => number, d: (s: Inside) => number, y: number): At | null => { const s = all.find((i) => i.plan === 'fire'); if (!s) return null; const p = s.at(x(s), d(s)); return { x: p.x, y: s.floor + y, z: p.z, yaw: yawOf(s.front) }; };
/** The one generator there is, when nobody has moved it yet. */
export const powerAt = (all: Inside[]) => at(all, (s) => s.W - GENERATOR.side, (s) => s.D - GENERATOR.back, 0);
/** The middle of the axe on its board, on the back wall. */
export const axeAt = (all: Inside[]) => at(all, (s) => s.W - AXE.side, (s) => s.D - 0.22 - 0.05, AXE.high);
/** How far along a look, a blow or a shot (`d`, one long) the glass is, or Infinity. Only from the hall. */
export function glassAt(a: At | null, eye: { x: number; y: number; z: number }, d: { x: number; y: number; z: number }): number {
  if (!a) return Infinity; const nx = Math.sin(a.yaw), nz = Math.cos(a.yaw), into = d.x * nx + d.z * nz; if (into > -0.05) return Infinity;
  const t = ((a.x + nx * PANE.out - eye.x) * nx + (a.z + nz * PANE.out - eye.z) * nz) / into, along = (eye.x + d.x * t - a.x) * nz - (eye.z + d.z * t - a.z) * nx;
  return t > 0 && Math.abs(along) < PANE.half && Math.abs(eye.y + d.y * t - a.y) < PANE.high ? t : Infinity;
}
