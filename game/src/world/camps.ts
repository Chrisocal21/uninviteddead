/** Abandoned camps in the woods: where they are, how each is set out, and what of it is solid. Pure rules, no drawing (`campsite.ts` draws it). */
import type { Bare } from '../land';
import type { Spot, Stack } from '../loot/loot';
import { mulberry32 } from '../land/util/rng';
import type { Pt } from '../land/valley/types';
import { HANGS, HOBS, placeAt } from '../camp/hobs';
import type { Climb } from './climbs';
import { HERE } from './here';
import type { PlaceId } from './places';

/** Chris's models, by file name, and what is drawn in code. */
export type Prop = 'campfire' | 'campfire_grate' | 'cooking_tripod' | 'cooking_pot' | 'frying_pan' | 'bedroll' | 'tent' | 'tarp' | 'rain_barrel' | 'drying_rack' | 'storage_chest' | 'table_rustic' | 'workbench_metal';
/** `x`, `z`: from the fire. `up`: how high its foot is over the ground. `solid`: length, width and height to bump into. */
export type Part = { what: Prop | 'log' | 'tarp'; x: number; z: number; yaw: number; up?: number; solid?: [number, number, number] };
export type Camp = { x: number; z: number; yaw: number; seed: number; parts: Part[] };
/** How far out from the fire the trees and brush are cleared (m). */
export const CLEARED = 5.5;

/** The middle of a pan is this far from the middle of its model, away from the handle (m). */
export const ROUND = -0.068;
/** On the first of the four places round the fire, with its handle outward. */
const panAt = (wiggle: number): Pick<Part, 'x' | 'z' | 'yaw'> => { const { u, v, turn } = placeAt('camp', 0), yaw = turn + (wiggle - 0.5) * 0.5; return { x: u - ROUND * Math.cos(yaw), z: v + ROUND * Math.sin(yaw), yaw }; };
/** The hook hangs this far from the middle of the tripod's model (m): that is what goes over the fire, so its feet stand round the stones and the pot is in the hook. */
export const HOOKED = 0.18;
/** The shelter's open side looks at the fire. */
function setOut(seed: number): Part[] {
  const rnd = mulberry32(seed), off = (v: number) => (rnd() - 0.5) * v, hung = rnd() < 0.5, parts: Part[] = [{ what: 'campfire', x: 0, z: 0, yaw: rnd() * 6, solid: [0.7, 0.7, 0.2] }];
  if (hung) { const yaw = rnd() * 6; rnd(); parts.push({ what: 'cooking_tripod', x: HOOKED * Math.cos(yaw), z: -HOOKED * Math.sin(yaw), yaw }, { what: 'cooking_pot', x: 0, z: 0, yaw: yaw + Math.PI / 2, up: HANGS }); } // its hook goes across the handle
  else parts.push({ what: 'campfire_grate', x: 0, z: 0, yaw: rnd() * 6, up: 0.2 }, { what: 'frying_pan', ...panAt(rnd()), up: HOBS.camp.top });
  parts.push({ what: 'tarp', x: 0, z: -2.9, yaw: off(0.1) }, { what: 'bedroll', x: off(0.3), z: -3, yaw: Math.PI / 2 + off(0.15) + (rnd() < 0.5 ? Math.PI : 0) });
  parts.push({ what: 'storage_chest', x: 2.5 + off(0.3), z: -2.2 + off(0.3), yaw: -0.5 + off(0.4), solid: [0.8, 0.49, 0.36] });
  const table = { x: -2.9 + off(0.3), z: 0.1 + off(0.5), yaw: Math.PI / 2 + off(0.3) };
  parts.push({ what: 'table_rustic', ...table, solid: [1.75, 1, 0.9] });
  if (hung) parts.push({ what: 'frying_pan', x: table.x + 0.1, z: table.z - 0.35, yaw: rnd() * 6, up: 0.9 }); else parts.push({ what: 'cooking_pot', x: table.x + 0.05, z: table.z + 0.4, yaw: rnd() * 6, up: 0.9 });
  parts.push({ what: 'log', x: 1.8 + off(0.2), z: 0.7, yaw: Math.PI / 2 - 0.3 + off(0.3), solid: [1.6, 0.36, 0.36] }, { what: 'log', x: -0.3 + off(0.5), z: 2.1, yaw: off(0.4), solid: [1.6, 0.36, 0.36] });
  return parts;
}
/** Flat spots in the woods, picked from the map: off the roads, and away from houses and water. The first is the nearest to where you start. */
const SPOTS: Record<PlaceId, readonly (readonly [x: number, z: number, yaw: number])[]> = {
  concrete: [[240, -70, 0.6], [160, 200, 2.4], [225, 435, -0.7], [620, 640, 1.2], [-215, -330, 0.2], [-520, 470, 3.6]],
  rockport: [[150, 330, 0.8], [-420, 60, 2.1], [560, 330, -0.6], [-300, 620, 1.4]],
};
export const campsOf = (place: PlaceId): Camp[] => SPOTS[place].map(([x, z, yaw], i) => { const seed = (place === 'concrete' ? 4100 : 7300) + i * 53; return { x, z, yaw, seed, parts: setOut(seed) }; });
export const CAMPS: Camp[] = campsOf(HERE);

/** A spot in a camp's own frame, on the map. */
export const inCamp = (c: Camp, x: number, z: number): Pt => ({ x: c.x + x * Math.cos(c.yaw) + z * Math.sin(c.yaw), z: c.z - x * Math.sin(c.yaw) + z * Math.cos(c.yaw) });
const box = (c: Camp, p: Part, long: number, wide: number): Pt[] => { const cos = Math.cos(p.yaw), sin = Math.sin(p.yaw); return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => { const u = (i * long) / 2, v = (j * wide) / 2; return inCamp(c, p.x + u * cos + v * sin, p.z - u * sin + v * cos); }); };
export const clearing = (c: Camp): Bare => ({ x0: c.x - CLEARED, x1: c.x + CLEARED, z0: c.z - CLEARED, z1: c.z + CLEARED, inside: (x, z) => Math.hypot(x - c.x, z - c.z) < CLEARED, gravel: false });

/** The shelter: half its length, where its high front and low back are, and their heights. */
export const TARP = { half: 1.5, front: 0.75, back: -1.45, high: 1.55, low: 0.08 };
export function campSolids(c: Camp, groundAt: (x: number, z: number) => number): (Climb & { wood: boolean })[] {
  return c.parts.flatMap((p) => {
    const at = inCamp(c, p.x, p.z), y = groundAt(at.x, at.z);
    if (p.solid) return [{ points: box(c, p, p.solid[0], p.solid[1]), y0: y - 0.15, y1: y + p.solid[2], wood: p.what !== 'campfire' }];
    if (p.what !== 'tarp') return [];
    const back = { ...p, x: p.x + Math.sin(p.yaw) * (TARP.back + 0.3), z: p.z + Math.cos(p.yaw) * (TARP.back + 0.3) }; // where it comes down too low to walk under
    return [{ points: box(c, back, TARP.half * 2, 0.6), y0: y - 0.15, y1: y + 0.45, wood: true }];
  });
}

/** `sure`: what is always in it. */
export type CampChest = { spot: Spot; camp: Camp; sure?: Stack[] };
const chests = CAMPS.map((camp, i): CampChest => ({ spot: 'chest', camp, sure: i || HERE !== 'concrete' ? undefined : [{ id: 'hatchet', n: 1 }, { id: 'stone', n: 1 }] }));
/** The bedroll, the fire or the table somebody at (x, z) is standing at. */
export function campAt(what: 'bedroll' | 'campfire' | 'table_rustic', at: Pt, reach = 1.5): Camp | null { return CAMPS.find((c) => { const p = c.parts.find((q) => q.what === what)!, s = inCamp(c, p.x, p.z); return Math.hypot(s.x - at.x, s.z - at.z) < reach; }) ?? null; }
/** Every chest: where it is, and where to stand for it. */
export const chestPlaces = (): { place: CampChest; at: Pt; stands: Pt[] }[] => chests.map((place) => { const part = place.camp.parts.find((p) => p.what === 'storage_chest')!, at = inCamp(place.camp, part.x, part.z); return { place, at, stands: [0, 1, 2, 3].map((k) => ({ x: at.x + Math.cos((k * Math.PI) / 2) * 0.95, z: at.z + Math.sin((k * Math.PI) / 2) * 0.95 })) }; });
/** The chest somebody at (x, z) is standing at and facing. */
export function chestBy(at: { x: number; z: number; yaw: number }, reach = 1.25): CampChest | null {
  for (const chest of chests) {
    const { camp } = chest;
    if (Math.abs(camp.x - at.x) > 8 || Math.abs(camp.z - at.z) > 8) continue;
    const part = camp.parts.find((p) => p.what === 'storage_chest')!, p = inCamp(camp, part.x, part.z), x = p.x - at.x, z = p.z - at.z, far = Math.hypot(x, z);
    if (far < reach && far > 0.2 && (-Math.sin(at.yaw) * x - Math.cos(at.yaw) * z) / far > 0.5) return chest;
  }
  return null;
}
