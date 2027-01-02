/**
 * Whatever you put down yourself, you can move (Chris, Dec 31, 2026): pick it up whole and put it down somewhere else, or take it apart for its parts. One way for all of it: furniture and the two tables, storage boxes, fires, bedrolls and cans on a string.
 * What belongs to the world is not in here. Pure rules, no drawing (`movingView.ts` shows where it would go), and `moving.ts` does it.
 */
import { furn, packsOf, round, thingOf, type FurnId, type Placed } from '../build/furnish';
import type { Strip } from '../build/strip';
import { lines } from '../build/stuff';
import type { Pt } from '../land/valley/types';
import { ITEMS, Pack, type ItemId, type Stack } from '../loot/loot';
import { isWhole, type Kept, type WholeId } from '../loot/whole';
import { LONG, NEEDS as ROLL_NEEDS, WIDE, onRoll, type Roll } from './bedroll';
import { BOX_NEEDS, BOX_PLACES, SIZE, outline, type Box } from './boxes';
import { WOOD } from './numbers';
import { CANS_NEED, FIRE_NEEDS, RING, lit, sticks, type Fire } from './camping';

export type Mine = { is: 'thing'; p: Placed } | { is: 'box'; p: Box } | { is: 'fire'; p: Fire } | { is: 'roll'; p: Roll } | { is: 'cans'; p: Roll };
/** All that can be in your pack whole. A bedroll always could. */
export type Whole = WholeId | 'bedroll' | 'sleepbag';
export const canPutDown = (id: ItemId): id is Whole => isWhole(id) || id === 'bedroll' || id === 'sleepbag';
export const itemOf = (m: Mine): Whole => (m.is === 'roll' ? (m.p.bag ? 'sleepbag' : 'bedroll') : m.is === 'thing' ? `whole_${m.p.id}` : `whole_${m.is}`);
/** Which piece of furniture it is, or null for a box, a fire, a bedroll and the cans. */
export const furnOf = (id: Whole): FurnId | null => (id === 'bedroll' || id === 'sleepbag' || id === 'whole_box' || id === 'whole_fire' || id === 'whole_cans' ? null : (id.slice('whole_'.length) as FurnId));
/** As in "the ...". */
export const nameOf = (m: Mine): string => (m.is === 'thing' ? furn(m.p.id).name : ITEMS[itemOf(m)].name).toLowerCase();

/** Branches that did not burn. The rest of what a campfire took went up in it, so nobody gets a fire for nothing. */
const UNBURNT = FIRE_NEEDS.branch - WOOD.slots;
const listed = (need: Partial<Record<ItemId, number>>): Stack[] => (Object.entries(need) as [ItemId, number][]).map(([id, n]) => ({ id, n }));
/** What you get out of it: what went in, or a part of it, and never more. */
export function partsOf(m: Mine): Stack[] {
  if (m.is === 'thing') return lines(furn(m.p.id).back ?? furn(m.p.id).cost).map(([id, n]) => ({ id, n }));
  return listed(m.is === 'box' ? BOX_NEEDS : m.is === 'roll' ? (m.p.bag ? { sleepbag: 1 } : ROLL_NEEDS) : m.is === 'cans' ? CANS_NEED : { branch: UNBURNT, ...(m.p.grate ? { grate: 1 } : {}) });
}
/** How long each piece of it takes (s). */
const TAKES: Partial<Record<ItemId, number>> = { plank: 0.4, scrap: 0.4, parts: 0.3, cloth: 0.2, stones: 0.2, branch: 0.1, rope: 0.1, log: 0.4 }, LEAST = 1.2, AT_MOST = 5;
/** Taking it apart, as everything in town comes apart: a hammer for whatever was nailed or hammered together, and your hands for the rest. */
export function apart(m: Mine): Strip {
  const gives = partsOf(m), has = (...ids: ItemId[]) => gives.some((g) => ids.includes(g.id)), name = nameOf(m), by_hammer = has('plank', 'nails', 'scrap', 'parts');
  return { name, say: `take the ${name} apart`, tool: by_hammer ? 'hammer' : 'hands', long: Math.round(Math.min(AT_MOST, LEAST + gives.reduce((s, g) => s + g.n * (TAKES[g.id] ?? 0), 0)) * 10) / 10, gives, yours: true, ...(by_hammer && !has('plank') ? { rings: true as const } : {}) };
}

/** What stops you. `now`: the hour it is. `on`: what is over it or on it. */
export function stays(m: Mine, now: number, on: { /** Food on the fire. */ food?: boolean; /** Your things stand on it. */ things?: boolean; /** Somebody is at work there. */ busy?: boolean } = {}): string | null {
  if (m.is === 'thing' ? packsOf(m.p).some((k) => k.stacks.length) : m.is === 'box' && m.p.pack.stacks.length) return 'Empty it first';
  if (m.is === 'thing' && (m.p.rain ?? 0) >= 1) return 'It is heavy with water. Pour it out first';
  if (m.is === 'thing' && m.p.dry?.length) return 'Take down what hangs on it first';
  if (m.is === 'thing' && m.p.soil?.crop) return 'Something grows in it. Pull it up first';
  if (m.is === 'thing' && m.p.trap?.is === 'rabbit') return 'Take the rabbit out first';
  if (on.food) return 'Take the food off it first';
  if (burns(m, now)) return 'The fire has to be out first';
  return on.things ? 'Take your things off it first' : on.busy ? 'Somebody is at work there' : null;
}
export const burns = (m: Mine, now: number): boolean => (m.is === 'fire' || (m.is === 'thing' && m.p.until !== undefined)) && lit(m.p as Fire, now);
/** What it was like, for when you put it down again. */
export function keptOf(m: Mine): Kept | undefined { const label = m.is === 'box' || m.is === 'thing' ? m.p.label : '', off = m.is === 'thing' && m.p.off, tight = m.is === 'thing' && m.p.tight, wax = m.is === 'thing' ? m.p.wax : undefined; return label || off || tight || wax ? { ...(wax ? { wax } : {}), ...(tight ? { tight } : {}), ...(label ? { label } : {}), ...(off ? { off } : {}) } : undefined; }
/** What goes in your pack: one thing. The cans round a bedroll come along with it, as a thing of their own. */
export const liftedOf = (m: Mine): Stack[] => { const kept = keptOf(m); return [{ id: itemOf(m), n: 1, ...(kept ? { kept } : {}) }, ...(m.is === 'roll' && m.p.cans ? [{ id: 'whole_cans' as const, n: 1 }] : []), ...(m.is === 'fire' && m.p.grate ? [{ id: 'grate' as const, n: 1 }] : [])]; };
/** Is there room for all of it? */
export function fitsIn(p: Pack, all: readonly Stack[]): boolean { const t = new Pack(p.places); t.load(p.stacks.map((s) => ({ ...s }))); return all.every((s) => t.add({ ...s }) === 0); }

/** The same thing again, where it stands now. A fire that was carried is out. */
export const thingAt = (id: FurnId, at: { x: number; y: number; z: number; yaw: number }, kept?: Kept): Placed => thingOf(id, at, furn(id).holds ? kept?.label ?? '' : '', [], 0, kept?.off === true, false, {}, { tight: kept?.tight, wax: kept?.wax });
export const boxAt = (at: { x: number; y: number; z: number; yaw: number }, kept?: Kept): Box => ({ x: at.x, y: at.y, z: at.z, yaw: at.yaw, label: kept?.label ?? '', pack: new Pack(BOX_PLACES) });

/** Its outline on the map, and from where to where it stands up. */
export function shapeOf(m: Mine, from: Pt): { points: Pt[]; y0: number; y1: number } {
  if (m.is === 'thing') { const { y0, y1 } = furn(m.p.id); return { points: round(m.p), y0: m.p.y + y0, y1: m.p.y + y1 }; }
  if (m.is === 'box') return { points: outline(m.p), y0: m.p.y, y1: m.p.y + SIZE.high };
  if (m.is === 'roll') return { points: ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as const).map(([u, v]) => onRoll(m.p, (u * LONG) / 2, (v * WIDE) / 2)), y0: m.p.y, y1: m.p.y + 0.2 };
  const at = m.is === 'cans' ? stringAt(m.p, from) : m.p, r = m.is === 'cans' ? 0.2 : 0.42; return { points: [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => ({ x: at.x + u * r, z: at.z + v * r })), y0: m.p.y, y1: m.p.y + (m.is === 'cans' ? 0.5 : 0.4) };
}
/** The spot of the string that is nearest to you. */
export function stringAt(r: Roll, from: Pt): Pt {
  const all = sticks(r); let best: Pt = all[0], least = Infinity;
  for (let i = 0; i < all.length; i++) { const a = all[i], b = all[(i + 1) % all.length], dx = b.x - a.x, dz = b.z - a.z, t = Math.min(1, Math.max(0, ((from.x - a.x) * dx + (from.z - a.z) * dz) / (dx * dx + dz * dz))), p = { x: a.x + dx * t, z: a.z + dz * t }, d = Math.hypot(p.x - from.x, p.z - from.z); if (d < least) { least = d; best = p; } }
  return best;
}
/** The string you stand at and look down at, from inside or outside. At the bedroll itself it is the bedroll you mean. */
export function stringBy(rolls: readonly Roll[], at: { x: number; y: number; z: number; yaw: number; pitch: number }, reach = 1.1): Roll | null {
  if (at.pitch > -0.2) return null;
  return rolls.find((r) => { if (!r.cans || Math.abs(r.y - at.y) > 1.2 || Math.abs(Math.hypot(r.x - at.x, r.z - at.z) - RING) > reach + 0.4) return false; const p = stringAt(r, at), x = p.x - at.x, z = p.z - at.z, d = Math.hypot(x, z); return d < reach && (d < 0.35 || (-Math.sin(at.yaw) * x - Math.cos(at.yaw) * z) / d > 0.6); }) ?? null;
}
