/**
 * Puts the school over the road, its field, and what was set up there in 2019 where they belong. Each is a piece built round its own middle (`school.ts`, `zone.ts`), and `placed` turns it and sets it down:
 * what the town draws, what stops you, what has to be off the ground, how high its floors are, and what is written on it. `Area.sites` says which of them stand in an area, and where.
 */
import type { Bare } from '../land/index';
import type { Pt } from '../land/valley/types';
import type { Solid } from '../gun/cast';
import { town } from './age';
import type { Crew } from './facade';
import { groundBare, groundFloor, groundPaint, groundSolids, laid, runwayPaint, standing } from './groundwork';
import { raiseGroundwork } from './groundworkView';
import { OFF, PAINTS, shapeOf, type Mark } from './marks';
import { PAINT_, SCHOOL, SCHOOL_ROUND, roadMiddle, fieldFits, fieldGround, fieldSolids, schoolFits, schoolFloor, schoolGround, schoolSolids } from './school';
import { raiseField, raiseSchool } from './schoolView';
import { westBare, westOf, westSolids } from './west';
import { marketBare, marketOf, marketSolids } from './market';
import { raiseMarket } from './marketView';
import { raiseWest } from './westView';
import { WAY_IN, busFloor, spotOf, zoneGround, zoneOf, zoneSolids, type Part } from './zone';
import { raiseZone } from './zoneView';

type Land = (x: number, z: number) => number;
export type Paint = { tar: Pt[][]; slabs: Pt[][] };
/** Where the middle of a piece is, and how it is turned about it (0: as it was built). */
export type Place = { x: number; z: number; yaw: number };
export type Placed = {
  /** For the town's own meshes. */ draw: (pairAt: (x: number, z: number) => Crew, at: Land) => void; /** For the land: no trees, no grass, cinders on the track. */ bare: Bare[];
  /** What stops you and bullets, only you, only bullets; and how high a floor is that you walk on, for feet this high. */ solids: (at: Land) => { solids: Solid[]; mesh: Solid[]; hard: Solid[] }; floor: (at: Land) => (x: number, z: number, feet: number) => number;
  /** What people wrote there, or pinned up. */ marks: (at: Land) => Mark[];
  /** Painted over the land with the streets and the sidewalks: asphalt, and slabs. */ paint?: Paint;
};
/** From a piece's own ground to the world's, and back. */
export const outOf = (p: Place, u: number, v: number): Pt => ({ x: p.x + u * Math.cos(p.yaw) + v * Math.sin(p.yaw), z: p.z - u * Math.sin(p.yaw) + v * Math.cos(p.yaw) });
export const into = (p: Place, x: number, z: number): Pt => { const dx = x - p.x, dz = z - p.z, c = Math.cos(p.yaw), s = Math.sin(p.yaw); return { x: dx * c - dz * s, z: dx * s + dz * c }; };

/** The last arrow of all, on the wall one passes first when one comes up from the town: on under the school, to the field behind it. */
function under(at: Land): Mark[] {
  if (town.age <= 0) return []; const x = SCHOOL.b - OFF, z = SCHOOL.z0 + 1.35, w = 3, h = w / shapeOf('wall2'), ww = 2.3, wh = ww / shapeOf('w_field'), y = Math.max(at(x - 1, z - 1.5), at(x - 1, z + 1.5)) + 0.75, on = { on: 'wall' as const, paint: [...PAINTS.orange] as Mark['paint'], x, z, ux: 0, uz: 1, age: town.age };
  return [{ ...on, pic: 'wall2', y: y + wh + h / 2, w, h, turn: 0.03 }, { ...on, pic: 'w_field', y: y + wh / 2, z: z + 0.15, w: ww, h: wh, turn: -0.03 }];
}
/** The crosswalk and the line down the middle of the road that runs under it. The two yellow lines of the road stop there (`SCHOOL_LINED`). */
function lines(at: Land): Mark[] {
  const { cross, line } = PAINT_, flat = (x: number, z: number, w: number, h: number, paint: Mark['paint']): Mark => ({ pic: 'bar', on: 'street', x, y: at(x, z), z, ux: 0, uz: 1, w, h, turn: 0, age: town.age, paint });
  return [...cross.at.map((x) => flat(x, cross.z, cross.wide, cross.long, [0.8, 0.79, 0.74])), ...Array.from({ length: Math.floor((line.to - line.from) / line.every) }, (_, i) => flat(roadMiddle(line.from + (i + 0.5) * line.every), line.from + (i + 0.5) * line.every, line.wide, line.long, [0.75, 0.46, 0.07]))];
}
/** Papers on the two boards behind the gate, and on the fence beside it, where people stood in line. */
function pinned(parts: readonly Part[], at: Land): Mark[] {
  const on = (p: Part, pic: Mark['pic'], u: number, y: number, off: number, w: number): Mark => { const s = spotOf(p, u, off); return { pic, paper: true, on: 'wall', x: s.x, y: at(p.x, p.z) + y, z: s.z, ux: Math.cos(p.yaw), uz: -Math.sin(p.yaw), w, h: w / shapeOf(pic), turn: Math.sin(u * 40 + p.x) * 0.07, age: town.age }; };
  const boards = parts.filter((p) => p.kind === 'board'), row = [['n_where', 'n_bring', 'n_noon'], ['n_curfew', 'n_bus', 'n_water']] as const, fence = parts.filter((p) => p.kind === 'panel' && p.state === 0 && Math.hypot(p.x - WAY_IN.x, p.z - WAY_IN.z) < 11).slice(0, 3), left = ['n_him', 'n_sister', 'n_hand', 'n_her', 'n_dog', 'n_where2', 'n_rag', 'n_scrap', 'n_him'] as const;
  return [...boards.flatMap((p, i) => row[i % 2].map((pic, k) => on(p, pic, -0.8 + k * 0.78, 1.5 - (k % 2) * 0.12, 0.07, 0.42))), ...fence.flatMap((p, i) => [0, 1, 2].map((k) => on(p, left[i * 3 + k], -0.7 + k * 0.5 + i * 0.1, 1.42 - ((k + i) % 3) * 0.13, 0.075, 0.27)))];
}

const NONE: Placed = { draw: () => undefined, bare: [], solids: () => ({ solids: [], mesh: [], hard: [] }), floor: () => () => -Infinity, marks: () => [] };
/** Everything about one of the two pieces, set down at `p`. `busy`: the outlines of what stands there already (cars, poles). `stood`: what somebody built or left in an old save: it stays, and what would stand in it is not there for them. */
export function placed(piece: 'school' | 'field', p: Place, busy: readonly Pt[][] = [], stood: readonly Pt[] = []): Placed {
  const mine = stood.map((s) => into(p, s.x, s.z)), school = piece === 'school', fits = school ? schoolFits(mine) : fieldFits(mine), parts = school ? [] : zoneOf(busy.map((q) => q.map((s) => into(p, s.x, s.z))), mine); if (school && !fits) return NONE;
  const own = (at: Land): Land => (u, v) => { const w = outOf(p, u, v); return at(w.x, w.z); }, turn = (l: Solid[]) => l.map((s) => ({ ...s, points: s.points.map((q) => outOf(p, q.x, q.z)) }));
  const wide = (b: Bare): Bare => { const c = [[b.x0, b.z0], [b.x1, b.z0], [b.x1, b.z1], [b.x0, b.z1]].map(([u, v]) => outOf(p, u, v)), { inside, gravel } = b; return { ...b, x0: Math.min(...c.map((q) => q.x)), x1: Math.max(...c.map((q) => q.x)), z0: Math.min(...c.map((q) => q.z)), z1: Math.max(...c.map((q) => q.z)), inside: (x, z) => { const q = into(p, x, z); return inside ? inside(q.x, q.z) : q.x > b.x0 && q.x < b.x1 && q.z > b.z0 && q.z < b.z1; }, ...(gravel ? { gravel: gravel.map((q) => outOf(p, q.x, q.z)) } : {}) }; };
  return {
    draw(pairAt, at) {
      const used = new Set<Crew>(), here = (u: number, v: number) => { const w = outOf(p, u, v), c = pairAt(w.x, w.z); used.add(c); for (const k of [c.shell, c.trim, c.panes]) k.base = p; return c; }, land = own(at);
      if (school) raiseSchool(here, land); else { if (fits) raiseField(here, land); raiseZone(parts, here, land); }
      for (const c of used) { for (const k of [c.shell, c.trim, c.panes]) k.base = null; c.shell.top = c.trim.top = null; }
    },
    bare: (school ? schoolGround() : [...(fits ? fieldGround() : []), ...zoneGround(parts)]).map(wide),
    solids: (at) => { const land = own(at); if (school) { const s = schoolSolids(land); return { solids: turn(s.solids), mesh: turn(s.mesh), hard: [] }; } const z = zoneSolids(parts, land); return { solids: turn([...(fits ? fieldSolids(land) : []), ...z.solids]), mesh: turn(z.mesh), hard: turn(z.hard) }; },
    floor: (at) => { const f = school ? schoolFloor(own(at)) : busFloor(parts, own(at)); return (x, z, feet) => { const q = into(p, x, z); return f(q.x, q.z, feet); }; },
    marks: (at) => (school ? [...lines(own(at)), ...under(own(at))] : pinned(parts, own(at))).map((m) => { const w = outOf(p, m.x, m.z), c = Math.cos(p.yaw), s = Math.sin(p.yaw); return { ...m, x: w.x, z: w.z, ux: m.ux * c + m.uz * s, uz: m.uz * c - m.ux * s }; }),
  };
}
/** The first plain blocks and lots of all the places (`groundwork.ts`). They are where the table says, so they are not turned. */
function groundwork(stood: readonly Pt[]): Placed {
  const blocks = standing(stood), lays = laid(stood); return {
    draw: (pairAt, at) => raiseGroundwork(blocks, lays, pairAt, at), bare: groundBare(blocks, lays), paint: groundPaint(lays), floor: groundFloor, solids: (at) => { const s = groundSolids(blocks, at); return { solids: s.solids, mesh: [], hard: s.hard }; },
    marks: (at) => runwayPaint().map((p): Mark => ({ pic: 'bar', on: 'street', x: p.x, y: at(p.x, p.z), z: p.z, ux: 1, uz: 0, w: p.wide, h: p.long, turn: 0, age: town.age, paint: [0.8, 0.79, 0.74] })),
  };
}
/** A big piece of its own, and where it stands. */
export type Site = (Place & { piece: 'school' | 'field' }) | { piece: 'groundwork' } | { piece: 'west'; /** The outlines of the houses that stand where they really are. */ houses: readonly Pt[][] } | { piece: 'market'; houses: readonly Pt[][] };
/** What belongs to the houses at the western edge (`west.ts`). It stands where it says, so it is not turned. */
function west(houses: readonly Pt[][], stood: readonly Pt[]): Placed { const w = westOf(stood); return { ...NONE, draw: (pairAt, at) => raiseWest(w, pairAt, at), bare: westBare(w, houses), solids: (at) => westSolids(w, at) }; }
/** The swap meet, and the lot of the gas station (`market.ts`). */
function market(houses: readonly Pt[][], stood: readonly Pt[]): Placed { const m = marketOf(stood); return { ...NONE, draw: (pairAt, at) => raiseMarket(m, pairAt, at), bare: marketBare(m, houses), solids: (at) => marketSolids(m, at) }; }
/** All of them together, for the game. `stood`: what somebody built or left in an old save. */
export function groundsOf(sites: readonly Site[], busy: readonly Pt[][], stood: readonly Pt[]): Placed {
  const all = sites.map((s) => (s.piece === 'groundwork' ? groundwork(stood) : s.piece === 'west' ? west(s.houses, stood) : s.piece === 'market' ? market(s.houses, stood) : placed(s.piece, s, busy, stood))); return {
    paint: { tar: all.flatMap((p) => p.paint?.tar ?? []), slabs: all.flatMap((p) => p.paint?.slabs ?? []) },
    draw: (pairAt, at) => { for (const p of all) p.draw(pairAt, at); }, bare: all.flatMap((p) => p.bare), marks: (at) => all.flatMap((p) => p.marks(at)),
    solids: (at) => { const l = all.map((p) => p.solids(at)); return { solids: l.flatMap((s) => s.solids), mesh: l.flatMap((s) => s.mesh), hard: l.flatMap((s) => s.hard) }; },
    floor: (at) => { const f = all.map((p) => p.floor(at)); return (x, z, feet) => { let y = -Infinity; for (const g of f) y = Math.max(y, g(x, z, feet)); return y; }; },
  };
}
/** The ground the school takes, for whoever looks for its place (`CLEAR` in `school.ts`: how high it leaves the street free). */
export const schoolAt = (p: Place): Pt[] => SCHOOL_ROUND.map((q) => outOf(p, q.x, q.z));
