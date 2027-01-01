/**
 * What was set up on the school's field when the town had to leave: tents in two rows, a fence with a gate, tables with lists, a school bus with its door still open, lamps on masts, a place to land, and the helicopter that never left.
 * Where each thing stands and what of it stops you. Pure rules, no drawing (`zoneView.ts`). None of it was there before (`town.age` 0).
 * x and z count from the middle of the field, whose long side runs along x (`grounds.ts` puts it where it belongs). The way in is on the side of +z.
 */
import type { Bare } from '../land/index';
import { sdPolygon } from '../land/valley/geom';
import type { Pt } from '../land/valley/types';
import type { Solid } from '../gun/cast';
import { luck, town } from './age';
import { TRACK } from './school';

export type ZoneKind = 'tent' | 'sunk' | 'ribs' | 'canopy' | 'panel' | 'bus' | 'heli' | 'pad' | 'mast' | 'table' | 'board' | 'crates' | 'drums';
/** `x`, `z`: its middle, on the ground. Its front looks to its own +z, and `yaw` turns that; `long` runs along its own x and `wide` along z. `state`: which way it went. */
export type Part = { kind: ZoneKind; x: number; z: number; yaw: number; long: number; wide: number; state: number };
const part = (kind: ZoneKind, x: number, z: number, yaw: number, long: number, wide: number, state = 0): Part => ({ kind, x, z, yaw, long, wide, state });
/** A spot of a part's own, in the world. */
export const spotOf = (p: { x: number; z: number; yaw: number }, u: number, v: number): Pt => ({ x: p.x + u * Math.cos(p.yaw) + v * Math.sin(p.yaw), z: p.z - u * Math.sin(p.yaw) + v * Math.cos(p.yaw) });
const boxOf = (p: Part, u0: number, u1: number, v0: number, v1: number): Pt[] => [spotOf(p, u0, v0), spotOf(p, u1, v0), spotOf(p, u1, v1), spotOf(p, u0, v1)];
/** All of the ground a part takes. */
export const roundOf = (p: Part) => boxOf(p, -p.long / 2, p.long / 2, -p.wide / 2, p.wide / 2);

/** The middle of the gate. */
export const WAY_IN: Pt = { x: 18, z: 42.5 };
/** How wide the gate is, how long one piece of the fence and how high (m), and how far it stands outside the track. */
export const GATE = 6.4, PIECE = 2.45, FENCE_HIGH = 1.9, OUT = 0.9;
/** Never more pieces than this stand side by side: the dead find a way through everywhere. */
const ROW_ = 6;
/** The fence along the side with the gate and round both ends of the field: what of it is up (0), leans (1), lies flat (2). The rest is gone. `busy`: what stood there first. */
export function fenceOf(busy: readonly Pt[][]): Part[] {
  const hl = TRACK.long / 2 + OUT, hw = TRACK.wide / 2 + OUT, r = TRACK.round + OUT, way: Pt[] = [], all: Part[] = []; let row = 0;
  const bow = (cx: number, from: number) => { for (let i = 0; i <= 24; i++) { const a = from + (i / 24) * (Math.PI / 2); way.push({ x: cx + Math.cos(a) * r, z: hw - r + Math.sin(a) * r }); } };
  way.push({ x: hl, z: -6 }); bow(hl - r, 0); bow(-hl + r, Math.PI / 2); way.push({ x: -hl, z: -6 });
  let left = PIECE / 2; for (let i = 1; i < way.length; i++) {
    const a = way[i - 1], b = way[i], d = Math.hypot(b.x - a.x, b.z - a.z); if (d < 0.01) continue; let at = left;
    for (; at < d; at += PIECE + 0.03) {
      const x = a.x + ((b.x - a.x) * at) / d, z = a.z + ((b.z - a.z) * at) / d, yaw = Math.atan2(b.z - a.z, a.x - b.x); if (Math.abs(x - WAY_IN.x) < GATE / 2 + PIECE / 2 && z > 0) { row = 0; continue; }
      const p = part('panel', x, z, yaw, PIECE, 0.1), l = luck(x, z, 'fence'); if (busy.some((q) => roundOf({ ...p, wide: 1 }).some((c) => sdPolygon(c, q) < 0.7) || q.some((c) => sdPolygon(c, roundOf({ ...p, wide: 1 })) < 0.7))) { row = 0; continue; }
      if (l > 0.88) { row = 0; continue; } p.state = l > 0.74 || row >= ROW_ ? 2 : l > 0.62 ? 1 : 0; row = p.state === 2 ? 0 : row + 1; all.push(p);
    } left = at - d;
  }
  return all;
}

/** The place to land, and what stands on it. */
export const PAD = part('pad', -21, -2, 0, 15, 15), HELI = part('heli', -20.6, -1.7, 0.62, 12.6, 2.3), BUS = part('bus', -5.5, 35.6, 0.05, 10.4, 2.5);
const TENTS: Part[] = ([[-1, -11, 'tent'], [5.6, -10.8, 'sunk'], [12.2, -11.2, 'tent'], [18.8, -10.9, 'ribs'], [25.4, -11.1, 'tent'], [32, -10.7, 'sunk'], [-1.2, 9.2, 'ribs'], [5.4, 9, 'tent'], [12, 9.3, 'tent'], [24.6, 9, 'sunk'], [31.2, 9.2, 'tent']] as const).map(([x, z, kind], i) => part(kind, x, z, (z > 0 ? Math.PI : 0) + (luck(x, z, 'tent') - 0.5) * 0.09, 4.7, 6.4, i));
const REST: Part[] = [
  part('canopy', 11.4, 29.2, 0.03, 6.2, 3.8), part('table', 9.4, 29.6, 0.02, 1.8, 0.75, 0), part('table', 11.5, 29.8, -0.06, 1.8, 0.75, 1), part('table', 13.8, 28.5, 0.5, 1.8, 0.75, 2),
  part('board', 23.8, 31.6, -0.42, 2.5, 0.16, 0), part('board', 26.7, 30, -0.6, 2.5, 0.16, 1),
  part('mast', -11.6, 15.4, 0.7, 2.2, 1.3, 0), part('mast', 35.4, 16.4, -0.8, 2.2, 1.3, 0), part('mast', -10.4, -18, 2.3, 2.2, 1.3, 1), part('mast', 36, -15.6, -2.2, 2.2, 1.3, 0),
  part('crates', -5.9, -7.8, 0.2, 2.2, 1.6, 0), part('crates', 22.2, -5.4, -0.3, 1.9, 1.5, 1), part('crates', 27.9, 14.6, 1.45, 2.2, 1.6, 2), part('drums', -10.6, 5.6, 0.4, 2, 1.4, 0), part('drums', -8.4, 12.8, -0.5, 1.8, 1.3, 1),
];
/** Everything on the field now. `busy`: the outlines of what stood there first (cars, poles). `stood`: what somebody built or left in an old save, which stays: what would touch it is not there for them. */
export function zoneOf(busy: readonly Pt[][], stood: readonly Pt[] = []): Part[] {
  if (town.age <= 0) return [];
  const out = (p: Part) => stood.some((s) => sdPolygon(s, roundOf(p)) < 1.4), pad = out(PAD) || out(HELI);
  return [...(pad ? [] : [PAD, HELI]), ...[BUS, ...TENTS, ...REST, ...fenceOf(busy)].filter((p) => !out(p))];
}

/** In a tent: how high its cloth walls and its ridge are, and where the beds stand (each on its own side, from its own back to its front). */
export const TENT = { wall: 1.35, ridge: 2.75 } as const;
export const bedsOf = (p: Part): { u: number; v: number; over: boolean }[] => [-1, 1].flatMap((s) => [-1.9, 0.35].map((v) => ({ u: s * (p.long / 2 - 0.62), v, over: luck(p.x + s, p.z + v, 'bed') < 0.3 }))).filter((b) => luck(p.x + b.u * 3, p.z + b.v, 'gone') > 0.22);
/** The bus: its floor, its body from the back to the hood, half its width, and where one gets in (along it, on its right side). */
export const BUS_ = { floor: 0.7, back: -5.2, hood: 3.35, half: 1.25, door: [2.25, 3.25], roof: 2.72, seats: [-4.45, -3.45, -2.45, -1.45, -0.45, 0.55, 1.5] } as const;

/** What stops you, trucks and bullets; what only stops you (`mesh`: bullets fly through the fence); and what only stops bullets (`hard`: you walk on it). */
export function zoneSolids(parts: readonly Part[], groundAt: (x: number, z: number) => number): { solids: Solid[]; mesh: Solid[]; hard: Solid[] } {
  const solids: Solid[] = [], mesh: Solid[] = [], hard: Solid[] = [];
  for (const p of parts) {
    const y = groundAt(p.x, p.z), add = (u0: number, u1: number, v0: number, v1: number, y0: number, y1: number, wood = false, to = solids) => { to.push({ points: boxOf(p, u0, u1, v0, v1), y0: y + y0, y1: y + y1, ...(wood ? { wood } : {}) }); }, h = p.long / 2, w = p.wide / 2;
    if (p.kind === 'tent') { for (const s of [-1, 1]) { add(s * h - 0.06, s * h + 0.06, -w, w, -1, TENT.wall, true, mesh); add(-0.05, 0.05, s * w - 0.05, s * w + 0.05, -1, TENT.ridge, true); } add(-h, h, -w - 0.05, -w + 0.05, -1, 2, true, mesh); for (const b of bedsOf(p)) if (!b.over) add(b.u - 0.36, b.u + 0.36, b.v - 0.95, b.v + 0.95, -1, 0.44, true); }
    else if (p.kind === 'ribs') for (const s of [-1, 1]) add(-0.05, 0.05, s * w - 0.05, s * w + 0.05, -1, TENT.ridge, true);
    else if (p.kind === 'sunk') add(-0.2, 0.2, w * 0.55 - 0.2, w * 0.55 + 0.2, -1, 1.9, true);
    else if (p.kind === 'canopy') for (const s of [-1, 1]) for (const t of [-1, 1]) add(s * (h - 0.05) - 0.04, s * (h - 0.05) + 0.04, t * (w - 0.05) - 0.04, t * (w - 0.05) + 0.04, -1, 2.3);
    else if (p.kind === 'panel') { if (p.state < 2) add(-h, h, -0.05, 0.05, -1, FENCE_HIGH, false, mesh); }
    else if (p.kind === 'table') { if (p.state < 2) add(-h, h, -w, w, -1, 0.74, true); }
    else if (p.kind === 'board') add(-h, h, -0.05, 0.05, -1, 1.95, true);
    else if (p.kind === 'mast') { add(-h, h, -w, w, -1, 0.95); if (!p.state) add(-0.08, 0.08, -0.08, 0.08, 0, 8.4); }
    else if (p.kind === 'crates') add(-h, h, -w, w, -1, 0.9, true);
    else if (p.kind === 'drums') add(-h, h - 0.7, -w, w, -1, 0.88);
    else if (p.kind === 'heli') { add(-2.1, 3.3, -1.08, 1.08, -1, 2.3); add(3.3, 4.3, -0.75, 0.75, -1, 1.6); add(-7.6, -2.1, -0.28, 0.28, 0.9, 1.95); }
    else if (p.kind === 'bus') {
      const { floor, back, hood, half, door: [d0, d1], roof, seats } = BUS_; add(back, hood, -half, half, -1, floor - 0.02, false, hard); add(hood, h, -1.05, 1.05, -1, 1.55); add(back, hood, -half, half, roof, roof + 0.2);
      const wall = (u0: number, u1: number, v0: number, v1: number) => { add(u0, u1, v0, v1, -1, roof, false, mesh); add(u0, u1, v0, v1, floor, 1.5, false, hard); }; wall(back, hood, -half, -half + 0.08); wall(back, d0, half - 0.08, half); wall(d1, hood, 0.3, half); wall(back, back + 0.08, -half, half); wall(hood - 0.4, hood, -half, 0.1);
      for (const u of seats) for (const s of [-1, 1]) if (u < 1.4 || s < 0) add(u - 0.3, u + 0.24, s < 0 ? -half + 0.08 : 0.5, s < 0 ? -0.5 : half - 0.08, 0.6, floor + 0.45, true);
    }
  }
  return { solids, mesh, hard };
}
/** The floor of the bus and the steps at its door, for feet that are high enough to get up there. */
export function busFloor(parts: readonly Part[], groundAt: (x: number, z: number) => number): (x: number, z: number, feet: number) => number {
  const p = parts.find((q) => q.kind === 'bus'), { floor, back, hood, half, door: [d0] } = BUS_; if (!p) return () => -Infinity;
  const y = groundAt(p.x, p.z), c = Math.cos(p.yaw), s = Math.sin(p.yaw);
  return (x, z, feet) => { const dx = x - p.x, dz = z - p.z; if (Math.abs(dx) + Math.abs(dz) > 9) return -Infinity; const u = dx * c - dz * s, v = dx * s + dz * c; if (u < back || u > hood || Math.abs(v) > half) return -Infinity; const up = y + (u < d0 || v < 0.25 ? floor : v < 0.7 ? 0.48 : 0.25); return feet > up - 0.42 ? up : -Infinity; };
}

/** No grass comes up through a floor. */
export const zoneGround = (parts: readonly Part[]): Bare[] => parts.filter((p) => p.kind === 'tent' || p.kind === 'pad' || p.kind === 'bus').map((p) => { const o = roundOf(p); return { x0: Math.min(...o.map((v) => v.x)), x1: Math.max(...o.map((v) => v.x)), z0: Math.min(...o.map((v) => v.z)), z1: Math.max(...o.map((v) => v.z)), inside: (x: number, z: number) => sdPolygon({ x, z }, o) < 0, gravel: false as const }; });
