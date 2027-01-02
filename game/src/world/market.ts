/**
 * The swap meet in the field along the dirt road, and the lot of the gas station beside it (`marketView.ts` draws both). A Saturday morning, while they were still setting up: some had everything laid out, some had not got their roof up yet, and nobody came back for any of it.
 * Where each thing is, and what of it stops you. Pure rules, no drawing. The field is flat up to the bank on its south side, and nothing stands on the bank. x runs east, z south (m).
 */
import type { Bare } from '../land/index';
import { sdPolygon } from '../land/valley/geom';
import type { Pt } from '../land/valley/types';
import type { Solid } from '../gun/cast';
import { luck } from './age';
import { STATION } from './homes';
import { spotOf } from './own';
import { rect, westBare, westOf, westSolids, type Goods, type Lot, type Table, type Tarp, type West } from './west';
import type { Part } from './zone';

type Spot = { x: number; z: number; yaw: number };
/** A light roof on four legs, as long as it is wide. `state`: 0 it still stands, 1 two of its legs gave way, 2 only the frame is left. */
export type Popup = Spot & { size: number; state: 0 | 1 | 2; tint: readonly [number, number, number] };
/** A bar on two stands with clothes on hangers. */
export type Rack = Spot & { long: number };
/** Where one drives in, and how wide that is: across from the road that comes down from the highway. */
export const ENTRY = { x: -1157, wide: 11 } as const;
const TINTS = [[0.16, 0.24, 0.42], [0.46, 0.16, 0.12], [0.62, 0.6, 0.53], [0.17, 0.3, 0.2], [0.56, 0.42, 0.2], [0.34, 0.33, 0.31]] as const, WARES: readonly Goods[] = ['tools', 'dishes', 'clothes', 'records', 'food', 'dishes', 'tools', 'records'];
/** One row of stalls, its front on `z`: from, to, and which way they look. They stand as people happened to put them. */
const ROWS: readonly { z: number; from: number; to: number; yaw: number }[] = [{ z: 494.9, from: -1177, to: -1088, yaw: 0 }, { z: 507.2, from: -1179, to: -1087, yaw: Math.PI }];
type Stall = Spot & { roof: 'popup' | 'tarp' | 'none'; goods: Goods; nth: number };
export const STALLS: readonly Stall[] = ROWS.flatMap(({ z, from, to, yaw }, r) => {
  const out: Stall[] = []; let x = from, last = ''; for (let i = 0; x < to; i++) {
    const lot = (about: string) => luck(i * 7.3 + r * 41, z, `stall ${about}`), here = { x, z: z + (lot('out') - 0.5) * 1.3, yaw: yaw + (lot('turn') - 0.5) * 0.24 }; x += 5.3 + lot('gap') * 2.9;
    if ((r === 0 && Math.abs(here.x - ENTRY.x) < ENTRY.wide / 2 + 2) || lot('free') < 0.08) continue; let roof: Stall['roof'] = lot('roof') < 0.52 ? 'popup' : lot('roof') < 0.76 ? 'tarp' : 'none'; if (roof === 'tarp' && last === 'tarp') roof = 'popup'; last = roof; out.push({ ...here, roof, goods: WARES[(i * 3 + r * 5) % WARES.length], nth: r * 100 + i });
  } return out;
});
const of = (s: Stall, about: string) => luck(s.x, s.z, `stall ${about}`), put = (s: Spot, u: number, v: number, turn = 0): Spot => ({ ...spotOf(s, u, v), yaw: s.yaw + turn }), tintOf = (s: Stall) => TINTS[Math.floor(of(s, 'tint') * TINTS.length)];
export const POPUPS: readonly Popup[] = STALLS.filter((s) => s.roof === 'popup').map((s) => ({ ...put(s, 0, 0), size: of(s, 'size') < 0.3 ? 3.6 : 3, state: of(s, 'state') < 0.55 ? 0 : of(s, 'state') < 0.8 ? 1 : 2, tint: tintOf(s) }));
/** At the front of a stall, often one along its side too, and now and then one that broke down. */
const tables: Table[] = STALLS.flatMap((s) => [{ ...put(s, (of(s, 'shift') - 0.5) * 0.3, 1), long: 2.2, wide: 0.75, goods: s.goods, ...(of(s, 'broke') < 0.16 ? { down: true as const } : {}) }, ...(of(s, 'second') < 0.6 ? [{ ...put(s, of(s, 'side') < 0.5 ? -1.35 : 1.35, -0.55, Math.PI / 2), long: 1.8, wide: 0.7, goods: WARES[Math.floor(of(s, 'more') * WARES.length)] }] : [])]);
const tarps: Tarp[] = STALLS.filter((s) => s.roof === 'tarp').map((s) => ({ ...put(s, 0, -0.1), long: 3.4, deep: 2.9, front: 2.15, back: 1.35, tint: tintOf(s) }));
/** What was not unpacked yet stands behind the tables. */
const things: Part[] = STALLS.filter((s) => of(s, 'crates') < 0.45).map((s) => ({ kind: 'crates', ...put(s, (of(s, 'box') - 0.5) * 1.2, -2.5, (of(s, 'box turn') - 0.5) * 0.8), long: 1.9, wide: 1.3, state: Math.floor(of(s, 'box kind') * 3) }));
export const RACKS: readonly Rack[] = STALLS.filter((s) => s.goods === 'clothes').map((s) => ({ ...put(s, 2.35, 0.3, Math.PI / 2 + 0.2), long: 1.7 }));
/** Painted by hand, at the way in. Its front looks to the road. */
export const BOARD = { x: -1149.6, z: 489.4, yaw: Math.PI + 0.12, long: 3.4 } as const;
export const MARKET: Lot = { pieces: [], leaves: [], sheds: [], tarps, tables, things, fire: null };

/** The roof over the pumps, from the survey: its middle, how long and wide, and how high it is from below. Its ground is level. */
export const PUMPS = { x: -997.1, z: 495.1, yaw: STATION.yaw, long: 8.8, wide: 8.9, under: 4.35, thick: 0.75, island: { long: 7, wide: 1.1, high: 0.16 }, at: [-1.75, 1.45], posts: [-3.15, 3.15] } as const;
/** The tall sign at the highway. It can be read from both sides. */
export const PYLON = { x: -1023.5, z: 469.6, yaw: Math.PI / 2 - 0.2, wide: 3.4, high: 7.6 } as const;

const post = (p: Spot, u: number, v = 0, r = 0.1): Pt[] => rect({ ...spotOf(p, u, v), yaw: p.yaw }, r * 2, r * 2);
/** Everything that is not there for somebody who built or left something on its spot before. */
export function marketOf(stood: readonly Pt[]) { const free = (p: Pt[]) => stood.every((s) => sdPolygon(s, p) > 1.2); return { west: westOf(stood, MARKET), popups: POPUPS.filter((p) => free(rect(p, p.size, p.size))), racks: RACKS.filter((r) => free(rect(r, r.long, 0.6))) }; }
export type Market = { west: West; popups: readonly Popup[]; racks: readonly Rack[] };
type Land = (x: number, z: number) => number;
export function marketSolids(m: Market, at: Land): { solids: Solid[]; mesh: Solid[]; hard: Solid[] } {
  const w = westSolids(m.west, at), stand = (points: Pt[], high: number, p: Spot, wood = false): Solid => ({ points, y0: at(p.x, p.z) - 0.6, y1: at(p.x, p.z) + high, ...(wood ? { wood } : {}) }), y = at(PUMPS.x, PUMPS.z);
  const pumps: Solid[] = [...PUMPS.at.map((u) => stand(rect({ ...spotOf(PUMPS, u, 0), yaw: PUMPS.yaw }, 0.8, 0.55), 1.9, PUMPS)), ...PUMPS.posts.map((u) => stand(post(PUMPS, u, 0, 0.16), PUMPS.under, PUMPS)), { points: rect(PUMPS, PUMPS.long, PUMPS.wide), y0: y + PUMPS.under, y1: y + PUMPS.under + PUMPS.thick }];
  return { mesh: [...w.mesh, ...m.racks.map((r) => stand(rect(r, r.long, 0.45), 1.5, r, true))], hard: w.hard, solids: [...w.solids, ...pumps, ...m.popups.flatMap((p) => [-1, 1].flatMap((s) => [-1, 1].map((t) => stand(post(p, (s * p.size) / 2, (t * p.size) / 2, 0.04), p.state === 1 && s > 0 ? 0.9 : 2, p)))), ...[-1, 1].map((s) => stand(post(BOARD, s * 1.5, 0, 0.07), 2.3, BOARD, true)), ...[-1, 1].map((s) => stand(post(PYLON, s * 1.2, 0, 0.12), PYLON.high, PYLON))] };
}
export const marketBare = (m: Market, houses: readonly (readonly Pt[])[]): Bare[] => [...westBare(m.west, houses), ...westBare({ ...westOf([], { ...MARKET, tarps: [], tables: [], things: [], sheds: m.popups.map((p) => ({ ...p, long: p.size, wide: p.size, high: 2, as: 'shed' as const })) }) }, [])];
