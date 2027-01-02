/**
 * What belongs to the houses between the highway and the woods at the western edge (`homes.ts`): driveways, fences, sheds, the fence round the self storage, the wrecks behind it, and a camp on the open grass.
 * Where each thing is, by the aerial photo and the survey where they show it, and what of it stops you. Pure rules, no drawing (`westView.ts`). x runs east, z south (m).
 */
import type { Bare } from '../land/index';
import { sdPolygon } from '../land/valley/geom';
import type { Pt } from '../land/valley/types';
import type { Solid } from '../gun/cast';
import { luck } from './age';
import { roundOf, spotOf, zoneSolids, type Part } from './zone';

/** From west to east, from north to south. */
type Field = readonly [number, number, number, number];
/** Driveways, lanes and yards: what lies there. */
export const WEST_LAYS: readonly { as: 'tar' | 'gravel' | 'dirt' | 'slab'; p: readonly (readonly [number, number])[] }[] = [
  ...([
    // the strip mall's lot, the lanes between the units, and the way in from the street
    ['tar', [-1362, -1322, 449, 472.4]], ['tar', [-1332, -1323, 447.8, 488]], ['tar', [-1361.5, -1263, 487.4, 535]], ['tar', [-1299.3, -1238.4, 533, 583.4]], ['tar', [-1239, -1230.6, 531.5, 539]],
    // driveways: the short dirt road first, then the lane behind it, then the street
    ['gravel', [-1321.8, -1308, 657.6, 664.4]], ['slab', [-1320, -1308.2, 681.9, 687.2]], ['gravel', [-1326.2, -1308.2, 717.4, 721.6]], ['gravel', [-1303.6, -1293, 656.6, 662.8]], ['slab', [-1303.6, -1293.2, 684.4, 690.6]], ['slab', [-1303.6, -1284.7, 708.9, 714.6]], ['dirt', [-1310.3, -1304.7, 715, 737.3]],
    ['gravel', [-1372.4, -1369.2, 636.8, 712]], ['gravel', [-1369.4, -1362.4, 644.5, 652]], ['gravel', [-1246, -1230.8, 657.9, 663.8]], ['gravel', [-1246.4, -1231, 693.2, 698]], ['gravel', [-1242.8, -1230.6, 716.6, 721]], ['gravel', [-1238, -1224, 734.5, 738.5]], ['gravel', [-1250, -1233, 751.7, 756.2]],
    // the swap meet: its way in and the lane between the stalls
    ['gravel', [-1160.6, -1153.4, 482.4, 499]], ['gravel', [-1182, -1083, 498.4, 503.8]],
    ['slab', [-1268.9, -1262.4, 614.6, 628.9]], ['dirt', [-1298.6, -1295.6, 601.3, 629]], ['dirt', [-1348.5, -1345.3, 601.8, 630.8]],
  ] as const satisfies readonly (readonly ['tar' | 'gravel' | 'dirt' | 'slab', Field])[]).map(([as, [x0, x1, z0, z1]]) => ({ as, p: [[x0, z0], [x1, z0], [x1, z1], [x0, z1]] as const })),
  /* the gas station's lot: open to the highway all along, and round to the east side of the building */ { as: 'tar', p: [[-1046, 461.6], [-1020, 466.2], [-994, 470.8], [-977, 474], [-977, 516.5], [-993.2, 516.5], [-993.2, 500.3], [-1046, 502.2]] },
];

export type FenceKind = 'link' | 'boards' | 'rails';
/** Each from one end to the other. `link` stands all along, of the others a board or a piece is gone here and there. */
const FENCES: readonly [FenceKind, number, number, number, number][] = [
  // round the self storage. Its gates are in the front and on the street
  ['link', -1362.3, 487.6, -1332.6, 487.6], ['link', -1322.4, 487.6, -1262.4, 487.6], ['link', -1262.4, 487.6, -1262.4, 532.4], ['link', -1262.4, 532.4, -1238, 532.4], ['link', -1238, 539, -1238, 584], ['link', -1238, 584, -1299.8, 584], ['link', -1299.8, 584, -1299.8, 535.6], ['link', -1299.8, 535.6, -1362.3, 535.6], ['link', -1362.3, 535.6, -1362.3, 487.6],
  // between the yards
  ['boards', -1344.9, 643.6, -1327, 643.6], ['boards', -1344.9, 643.6, -1344.9, 671.4], ['boards', -1344.9, 671.4, -1326, 671.4], ['rails', -1346, 699.6, -1324, 699.6], ['boards', -1341, 709.5, -1341, 726],
  ['boards', -1291, 671, -1267.6, 671], ['boards', -1267.6, 645, -1267.6, 698.4], ['boards', -1283, 698.4, -1267.6, 698.4], ['rails', -1265.6, 673.2, -1240, 673.2], ['boards', -1266, 700.9, -1236, 700.9], ['rails', -1296.5, 645.2, -1286, 645.2], ['rails', -1280, 645.2, -1270, 645.2],
  ['rails', -1271, 589.5, -1271, 622], ['boards', -1248.4, 589, -1248.4, 604], ['link', -1352, 616, -1352, 630], ['rails', -1262, 729.5, -1236, 729.5],
];
export type Piece = { kind: FenceKind; x: number; z: number; yaw: number; long: number; /** 0 up, 1 leaning, 2 flat on the ground. */ state: 0 | 1 | 2; nth: number };
export const LINK_HIGH = 2.05, BOARDS_HIGH = 1.7, RAILS_HIGH = 1.15;
const EACH: Record<FenceKind, number> = { link: 3, boards: 2.4, rails: 2.6 };
export const PIECES: readonly Piece[] = FENCES.flatMap(([kind, x0, z0, x1, z1], k) => {
  const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / EACH[kind])), yaw = Math.atan2(-(z1 - z0), x1 - x0); return Array.from({ length: n }, (_, i): Piece | null => { const t = (i + 0.5) / n, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t, lot = luck(x, z, 'yard fence'); return kind !== 'link' && lot < 0.12 ? null : { kind, x, z, yaw, long: L / n, state: kind === 'link' ? (lot < 0.02 ? 1 : 0) : lot < 0.2 ? 2 : lot < 0.3 ? 1 : 0, nth: k * 100 + i }; }).filter((p) => p !== null);
});
/** The two gates of the storage: the post each leaf hangs on, how long it is, and how far it stands open (radians from shut). */
export const LEAVES = [{ x: -1332.6, z: 487.6, yaw: 0, long: 5, open: 0.14 }, { x: -1322.4, z: 487.6, yaw: Math.PI, long: 5, open: -1.25 }, { x: -1238, z: 532.4, yaw: -Math.PI / 2, long: 3.2, open: 1.45 }, { x: -1238, z: 539, yaw: Math.PI / 2, long: 3.2, open: -0.5 }] as const;

/** Small buildings of a yard, by the survey: middle, how they are turned, long, wide, high, and what they are. */
export type Shed = { x: number; z: number; yaw: number; long: number; wide: number; high: number; as: 'shed' | 'trailer' | 'box' };
const shed = (as: Shed['as'], x: number, z: number, long: number, wide: number, high: number, yaw = 0): Shed => ({ as, x, z, yaw, long, wide, high });
export const SHEDS: readonly Shed[] = [
  shed('shed', -1329.5, 668.3, 6.6, 3, 2.2, 0.05), shed('trailer', -1288.2, 694.9, 6.2, 2.4, 2.5, -0.03), shed('shed', -1247, 668.6, 3, 2.5, 2.1), shed('shed', -1257.5, 703.4, 2.8, 2.4, 2.1, 0.03), shed('shed', -1251.8, 703.6, 3.8, 2.8, 2.2), shed('shed', -1264.5, 738.5, 3.6, 2.9, 2.2, -0.05), shed('shed', -1267, 754.1, 2.8, 2.8, 2.1),
  // behind the storage
  shed('box', -1323.5, 555, 10, 2.6, 2.6, -0.16), shed('trailer', -1313.5, 548.5, 7.6, 2.5, 2.6, -0.1),
];
/** Parked and left: where, how turned, and which kind. They come last of all, behind everything that had a number. */
export const CARS_: readonly { kind: 'sedan' | 'wagon' | 'pickup'; x: number; z: number; yaw: number }[] = [
  { kind: 'wagon', x: -1315, z: 661.6, yaw: 0.05 }, { kind: 'sedan', x: -1299.2, z: 659.5, yaw: 3.1 }, { kind: 'pickup', x: -1298.4, z: 687.4, yaw: 0.04 }, { kind: 'sedan', x: -1236.8, z: 695.6, yaw: 3.2 }, { kind: 'pickup', x: -1265.6, z: 622, yaw: 1.6 },
  { kind: 'sedan', x: -1347, z: 548.5, yaw: 0.5 }, { kind: 'wagon', x: -1337.5, z: 561.5, yaw: 1.9 }, { kind: 'pickup', x: -1331, z: 567, yaw: -0.7 }, { kind: 'sedan', x: -1344.6, z: 568, yaw: 1.3 }, { kind: 'sedan', x: -1313.6, z: 562.5, yaw: 0.9 },
  // at the swap meet, still half full, and at the gas station
  { kind: 'pickup', x: -1172.5, z: 511.9, yaw: 1.35 }, { kind: 'wagon', x: -1157.2, z: 513.6, yaw: -1.7 }, { kind: 'pickup', x: -1141.2, z: 514, yaw: 1.62 }, { kind: 'wagon', x: -1127.5, z: 513, yaw: 1.4 }, { kind: 'pickup', x: -1108.3, z: 512.4, yaw: -1.5 }, { kind: 'sedan', x: -1099, z: 513.2, yaw: 1.7 }, { kind: 'pickup', x: -1136, z: 501.2, yaw: 0.12 },
  { kind: 'sedan', x: -998.6, z: 492.3, yaw: 0.06 }, { kind: 'wagon', x: -987.5, z: 508.2, yaw: 3.1 }, { kind: 'sedan', x: -1034.5, z: 494.8, yaw: 0.3 },
];

/** The camp: cloth between poles, tables with things on them, and a fire with somewhere to sit. */
export const CAMP = { x: -1329.5, z: 612.5, fire: { x: -1327, z: 613.5 } } as const;
export type Tarp = { x: number; z: number; yaw: number; long: number; deep: number; /** How high its front and its back hang. */ front: number; back: number; tint: readonly [number, number, number] };
export const TARPS: readonly Tarp[] = [
  { x: -1333.6, z: 606.4, yaw: 0.25, long: 4.4, deep: 3.2, front: 2.25, back: 0.9, tint: [0.1, 0.2, 0.36] }, { x: -1321.6, z: 608.2, yaw: -0.55, long: 3.6, deep: 2.8, front: 2, back: 0.55, tint: [0.3, 0.33, 0.2] }, { x: -1336.8, z: 616.2, yaw: 1.5, long: 3.4, deep: 2.6, front: 2.1, back: 1.2, tint: [0.42, 0.3, 0.16] },
];
export type Goods = 'food' | 'tools' | 'clothes' | 'dishes' | 'records';
export type Table = { x: number; z: number; yaw: number; long: number; wide: number; goods: Goods; /** One end broke down. */ down?: true };
export const TABLES: readonly Table[] = [{ x: -1332.9, z: 606.9, yaw: 0.25, long: 2.4, wide: 0.8, goods: 'food' }, { x: -1336.2, z: 616.1, yaw: 1.5, long: 2.2, wide: 0.8, goods: 'tools' }, { x: -1330.9, z: 619.8, yaw: 0.1, long: 2, wide: 0.75, goods: 'clothes' }];
/** What is made like the things on the school's field. */
export const THINGS: readonly Part[] = ([['canopy', -1331.2, 619.6, 0.1, 5, 3.2, 0], ['crates', -1337.6, 608.6, 0.7, 2.2, 1.6, 0], ['crates', -1320.4, 605.2, -0.5, 1.9, 1.5, 1], ['drums', -1325.2, 620.8, 0.4, 2, 1.4, 0], ['drums', -1341.5, 575.5, 1, 1.8, 1.3, 1], ['crates', -1352.4, 578, 0.2, 2.2, 1.6, 2]] as const).map(([kind, x, z, yaw, long, wide, state]) => ({ kind, x, z, yaw, long, wide, state }));
/** Logs to sit on, round the fire. */
export const SEATS = [0.4, 1.9, 3.6, 5].map((a) => ({ x: CAMP.fire.x + Math.cos(a) * 1.9, z: CAMP.fire.z + Math.sin(a) * 1.9, yaw: -a + Math.PI / 2 }));

/** What was put up in one place. `fire`: a ring of stones with somewhere to sit. */
export type Lot = { pieces: readonly Piece[]; leaves: readonly { x: number; z: number; yaw: number; long: number; open: number }[]; sheds: readonly Shed[]; tarps: readonly Tarp[]; tables: readonly Table[]; things: readonly Part[]; fire: Pt | null };
const ALL: Lot = { pieces: PIECES, leaves: LEAVES, sheds: SHEDS, tarps: TARPS, tables: TABLES, things: THINGS, fire: CAMP.fire };
export const rect = (p: { x: number; z: number; yaw: number }, long: number, wide: number): Pt[] => [spotOf(p, -long / 2, -wide / 2), spotOf(p, long / 2, -wide / 2), spotOf(p, long / 2, wide / 2), spotOf(p, -long / 2, wide / 2)];
/** Everything that is not there for somebody who built or left something on its spot before. */
export function westOf(stood: readonly Pt[], l: Lot = ALL) {
  const free = (p: Pt[]) => stood.every((s) => sdPolygon(s, p) > 1.2); return {
    pieces: l.pieces.filter((p) => free(rect(p, p.long, 0.2))), leaves: l.leaves, sheds: l.sheds.filter((s) => free(rect(s, s.long, s.wide))), tarps: l.tarps.filter((t) => free(rect(t, t.long, t.deep))), tables: l.tables.filter((t) => free(rect(t, t.long, t.wide))), things: l.things.filter((t) => free(roundOf(t))), fire: !!l.fire && free(rect({ ...l.fire, yaw: 0 }, 4.4, 4.4)),
  };
}
export type West = ReturnType<typeof westOf>;
type Land = (x: number, z: number) => number;
export function westSolids(w: West, at: Land): { solids: Solid[]; mesh: Solid[]; hard: Solid[] } {
  const put = (p: { x: number; z: number; yaw: number }, long: number, wide: number, high: number, wood = false): Solid => { const y = at(p.x, p.z); return { points: rect(p, long, wide), y0: y - 0.6, y1: y + high, ...(wood ? { wood } : {}) }; }, z = zoneSolids(w.things, at), leaf = w.leaves.map((l): Solid => { const yaw = l.yaw + l.open, m = spotOf({ ...l, yaw }, l.long / 2, 0); return put({ ...m, yaw }, l.long, 0.08, LINK_HIGH); });
  return {
    solids: [...z.solids, ...w.pieces.filter((p) => p.kind !== 'link' && p.state < 2).map((p) => put(p, p.long, 0.1, p.kind === 'boards' ? BOARDS_HIGH : RAILS_HIGH, true)), ...w.sheds.map((s) => put(s, s.long, s.wide, s.high + 0.3, s.as === 'shed')), ...w.tables.map((t) => put(t, t.long, t.wide, 0.76, true)), ...(w.fire ? SEATS.map((s) => put(s, 1.25, 0.34, 0.36, true)) : []), ...w.tarps.flatMap((t) => [-1, 1].map((s) => put({ ...spotOf(t, (s * t.long) / 2, t.deep / 2), yaw: 0 }, 0.08, 0.08, t.front, true)))],
    mesh: [...z.mesh, ...w.pieces.filter((p) => p.kind === 'link').map((p) => put(p, p.long, 0.08, LINK_HIGH)), ...leaf], hard: z.hard,
  };
}
/** Where nothing grows, or not so high: in a shed, under the tables, round the fire. `houses`: what stands on a new spot. */
export function westBare(w: West, houses: readonly (readonly Pt[])[]): Bare[] {
  const bare = (p: readonly Pt[]): Bare => ({ x0: Math.min(...p.map((q) => q.x)), x1: Math.max(...p.map((q) => q.x)), z0: Math.min(...p.map((q) => q.z)), z1: Math.max(...p.map((q) => q.z)), inside: (x, z) => sdPolygon({ x, z }, p as Pt[]) < 0.35, gravel: false });
  return [...houses.map(bare), ...w.sheds.map((s) => bare(rect(s, s.long, s.wide))), ...w.tables.map((t) => bare(rect(t, t.long + 1, t.wide + 1.4))), ...w.tarps.map((t) => bare(rect(t, t.long, t.deep))), ...(w.fire ? [bare(rect({ ...CAMP.fire, yaw: 0.6 }, 4.6, 4.6))] : [])];
}
