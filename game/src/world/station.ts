/** The volunteer fire station: where the axe hangs, where the generator stands, where the engine is, and what stands in front of the hall. Pure rules, no drawing (that is `firehall.ts`). */
import type { Pt } from '../land/valley/types';
import { NOSE, RIGS } from './cars/rigs';
import type { Climb } from './climbs';
import { corners, type Item } from './clutter';
import { yawOf } from './fronts';
import type { Inside } from './inside';
import { along, type Side } from './plots';

type At = { x: number; y: number; z: number; yaw: number };
/** Measured from the far end of the hall where there is no engine: along the front, and from the back wall (m). */
const GENERATOR = { side: 3.7, back: 1.35 }, AXE = { side: 5.45, high: 1.62 };
/** The key in a save that says somebody took it off the wall. */
export const TAKEN = 'axe:first';
/** And the one that says the glass in front of it is broken. It was the axe of one of theirs who died, so it hangs like something over a mantel. */
export const BROKEN = 'axe:glass';
/** The name on the brass plate. Empty until Chris gives one, and never one of a real person: put it between the quotes, and it stands on the plate between the two lines. */
export const NAME: string = '';
/** What the brass plate says, line by line. */
export const plateOf = (name: string) => ['In memory', ...(name ? [name] : []), '1978'];
export const PLATE = plateOf(NAME);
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

/** The concrete ramp down from the three big doors to the street, in the hall's own frame: from here to there along the front, so far out, and so wide a slope down its sides (m). The floor is most of a metre over the street. */
export const RAMP = { from: 9.4, to: 22.6, out: 12.2, side: 1.5 } as const;
/** The way down at the back, where the ground lies lower than the floor: a landing, steps of poured concrete, and a wall on either side. How far it goes past the door on each side, how deep the landing is, and how deep and high a step is (m). */
export const STEPS = { past: 0.3, land: 1.1, run: 0.3, rise: 0.17, wall: 0.2, high: 0.9 } as const;
/** The bell on its post and the flag pole, both to the left of the ramp and clear of the way to the office door: how far along the front, how far out, half as wide and how high (m). */
export const BELL = { x: 7.25, out: 2, half: 0.3, high: 1.95 } as const, POLE = { x: 0.9, out: 2.5, half: 0.07, high: 8.6 } as const;
/** The fire engine: across which part of the front its middle is, and how deep in the hall (m). Its nose looks out of the first door, and that stands open just far enough for it. */
export const ENGINE = { x: 11.9, d: RIGS.engine.long / 2 - NOSE } as const, AJAR = 1.93;
/** Where it stands, to be drawn with the cars. */
export function engineOf(all: Inside[]): Item | null {
  const s = all.find((i) => i.plan === 'fire'); if (!s) return null; const { long, wide, high } = RIGS.engine, p = s.at(ENGINE.x, ENGINE.d), yaw = yawOf(s.front) - Math.PI / 2;
  return { kind: 'engine', x: p.x, z: p.z, yaw, long, wide, high, seed: 1957, points: corners(p.x, p.z, yaw, long, wide), level: s.floor, look: { model: 'engine', color: 'red' } };
}
/** The last locker on its left side is bent shut (`PRIED`: somebody opened it with a crowbar), and there is a valve on the pump with what is left in the tank behind it. Along the front and into the hall (m). */
export const LOCKER = { x: ENGINE.x + RIGS.engine.wide / 2, d: ENGINE.d + 2.78, half: 0.34 } as const, VALVE = { x: ENGINE.x + RIGS.engine.wide / 2, d: ENGINE.d - 0.32 } as const, PRIED = 'locker:bent';
export const onEngine = (all: Inside[], { x, d }: { x: number; d: number }) => at(all, () => x, () => d, 0);
/** The old water in the tank: so many bottles in all, and no more than so many before the pipe has to run full again, which takes a day. It has to be boiled. */
export const TANKFUL = { all: 24, day: 3, back: 24 } as const;
type Gone = { has(key: string): boolean; get(key: string): number | undefined };
/** How many bottles are left in it, and how many of them come out now. What was taken is kept with what you picked, so it is saved and the other player has it too. */
export function waterLeft(gone: Gone, now: number): { all: number; now: number } {
  let all = 0, out = 0; for (let i = 0; i < TANKFUL.all; i++) if (!gone.has(`pumper:${i}`)) all++; for (let i = 0; i < TANKFUL.day; i++) if ((gone.get(`pumperday:${i}`) ?? 0) <= now) out++; return { all, now: Math.min(all, out) };
}
/** One bottle out of it: what to note down, or null when nothing comes. */
export function fromTank(gone: Gone, now: number): [key: string, until: number][] | null {
  if (!waterLeft(gone, now).now) return null; const of = (n: number, name: string, free: (k: string) => boolean) => { for (let i = 0; i < n; i++) if (free(name + i)) return name + i; return name; };
  return [[of(TANKFUL.all, 'pumper:', (k) => !gone.has(k)), 1e9], [of(TANKFUL.day, 'pumperday:', (k) => (gone.get(k) ?? 0) <= now), now + TANKFUL.back]];
}
/** The ambulance that did not make it home: beside the road out of town, crooked, its back doors open. Off both lanes, like every parked car. */
const AMBULANCE = { x: 110.1, z: 92.2, yaw: -1.13 } as const;
export const ambulance = (): Item => { const { long, wide, high } = RIGS.ambulance; return { kind: 'ambulance', ...AMBULANCE, long, wide, high, seed: 1986, points: corners(AMBULANCE.x, AMBULANCE.z, AMBULANCE.yaw, long, wide), look: { model: 'ambulance', color: 'white' } }; };
type Ground = (x: number, z: number) => number;
/** How high the ramp is over the hall's floor (so below 0) at a place in the hall's frame, and never lower than the ground. */
export function rampHeight(s: Inside, groundAt: Ground, x: number, out: number): number {
  const { from, to, out: far, side } = RAMP, low = (u: number, o: number) => { const p = s.at(u, -o); return groundAt(p.x, p.z) - s.floor; }, here = low(x, out), end = low(Math.min(to, Math.max(from, x)), far) + 0.02, top = -0.02 + (end + 0.02) * Math.min(1, Math.max(0, out / far)), off = Math.min(1, Math.max(0, from - x, x - to) / side);
  return Math.max(here, top + (here - top) * off);
}
/** Where the ramp lies on the ground. `front`: the front of the hall. */
export const rampOn = (front: Side): Pt[] => ([[RAMP.from - RAMP.side, 0], [RAMP.to + RAMP.side, 0], [RAMP.to + RAMP.side, RAMP.out], [RAMP.from - RAMP.side, RAMP.out]] as const).map(([x, out]) => along(front, x, out));
/** The ramp and the steps at the back as something to walk on: how high they are at a place, or -Infinity beside them. */
export function rampOf(all: Inside[], groundAt: Ground): { at: Ground } | null {
  const s = all.find((i) => i.plan === 'fire'); if (!s) return null; const { from, to, out, side } = RAMP, a = from - side, b = to + side, back = stepsOf(s, groundAt);
  return { at: (x, z) => { const p = s.into(x, z); if (p.d > s.D) return back && p.x >= back.x0 && p.x <= back.x1 && p.d <= s.D + back.out ? Math.max(s.floor + stepHeight(back.n, p.d - s.D), groundAt(x, z)) : -Infinity; return p.x < a || p.x > b || p.d > 0 || p.d < -out ? -Infinity : s.floor + rampHeight(s, groundAt, p.x, -p.d); } };
}
/** The steps at the back: across which part of the hall, how many, and how far out they reach. Null where the ground is as good as level with the door. */
export function stepsOf(s: Inside, groundAt: Ground): { x0: number; x1: number; n: number; out: number } | null {
  const door = s.doors.find((d) => d.out > 0); if (!door) return null; const { past, land, run, rise } = STEPS, x0 = door.hole.from - past, x1 = door.hole.to + past;
  const low = (out: number) => Math.min(...[x0, (x0 + x1) / 2, x1].map((x) => { const p = s.at(x, s.D + out); return groundAt(p.x, p.z) - s.floor; }));
  let n = 0; while (n < 30 && -n * rise > low(land + n * run) + rise) n++; return n ? { x0, x1, n, out: land + n * run } : null;
}
/** How high they are over the hall's floor, so far out from the back wall: a slope, so a foot does not catch on them. */
const stepHeight = (n: number, out: number) => -0.02 - Math.min(n, Math.max(0, out - STEPS.land) / STEPS.run) * STEPS.rise;
/** The walls beside them, in pieces that come down with the steps: across and out (m), and how high over the floor they end. */
export const cheeksOf = ({ x0, x1, n, out }: { x0: number; x1: number; n: number; out: number }): { x0: number; x1: number; from: number; to: number; top: number }[] => {
  const { land, run, rise, wall, high } = STEPS, cuts = [0, land]; for (let i = 3; i < n; i += 3) cuts.push(land + i * run); cuts.push(out);
  return [[x0 - wall, x0], [x1, x1 + wall]].flatMap(([a, b]) => cuts.slice(1).map((to, i) => ({ x0: a, x1: b, from: cuts[i], to, top: high - Math.max(0, (cuts[i] - land) / run) * rise })));
};
/** What is solid in front of the hall, and the walls beside the steps behind it. */
export function yardOf(all: Inside[], groundAt: Ground): Climb[] {
  const s = all.find((i) => i.plan === 'fire'); if (!s) return [];
  const back = stepsOf(s, groundAt), box = (x0: number, x1: number, d0: number, d1: number, top: number): Climb => { const points = [s.at(x0, d0), s.at(x1, d0), s.at(x1, d1), s.at(x0, d1)]; return { points, y0: Math.min(...points.map((p) => groundAt(p.x, p.z))) - 0.3, y1: s.floor + top }; };
  return [...[BELL, POLE].map(({ x, out, half, high }) => { const points = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => s.at(x + u * half, -out + v * half)), low = Math.min(...points.map((p) => groundAt(p.x, p.z))); return { points, y0: low - 0.3, y1: low + high }; }), ...(back ? cheeksOf(back).map((c) => box(c.x0, c.x1, s.D + c.from, s.D + c.to, c.top)) : [])];
}
/** No pole stands in the way of the engines: one that would stand on the ramp stands past its far end. Everything else stays where it is. `front`: the front of the hall. */
export function clearRamp(front: Side, items: readonly Item[]) {
  const a = RAMP.from - RAMP.side, b = RAMP.to + RAMP.side;
  for (const it of items) if (it.kind === 'pole') { const dx = it.x - front.a.x, dz = it.z - front.a.z, x = dx * front.ux + dz * front.uz, out = dz * front.ux - dx * front.uz; if (x < a || x > b || out < 0 || out > RAMP.out + 1) continue; const by = b + 0.45 - x, move = (p: Pt) => { p.x += front.ux * by; p.z += front.uz * by; }; move(it); it.points.forEach(move); }
}
