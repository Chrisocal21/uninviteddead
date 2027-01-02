/**
 * The groundwork: every place of the town that gets its own look (docs/THE_LIST.md) has its spot here, one line each, before any of them is built out. This is the one table of them.
 * Pure: what is where, how big, what lies on the ground there and what stops you. Drawing is in `groundworkView.ts`, and `grounds.ts` sets it all down with the other big pieces.
 * x runs east and z south (m). A door looks to a compass direction in degrees (0 north, 90 east, 180 south, 270 west).
 */
import type { Bare } from '../land/index';
import { sdPolygon } from '../land/valley/geom';
import type { Pt } from '../land/valley/types';
import type { Solid } from '../gun/cast';
import { ballDirt, ballGrass } from './ballfield';
import { WEST_LAYS } from './west';

/** 0 not placed, 1 groundwork, 2 real shape, 3 detail, 4 aged, 5 inside. */
export type Stage = 0 | 1 | 2 | 3 | 4 | 5;
export type Roof = 'flat' | 'gable' | 'shed' | 'round';
/** `new`: a plain block by this table. `stands`: a building of the town is this place already. `ground`: a field, a lot, a trail. */
export type How = 'new' | 'stands' | 'ground';
export type Row = {
  n: number; name: string; how: How; x: number; z: number; /** Along the side with the door, and back from it (m). */ long: number; wide: number; high: number; /** Which way the door looks. Null: it has none. */ door: number | null; stage: Stage; roof?: Roof;
  /** The real spot was not found: this is the best one. */ guess?: true; /** The real spot is outside of the land we have: this is the nearest that fits. */ moved?: true; /** The same building as that number. */ same?: number; /** No sign and no stakes: it stays quiet. */ quiet?: true; /** Where its number stands, if not beside its door. */ post?: [number, number];
};
type More = { guess?: true; moved?: true; same?: number; quiet?: true; post?: [number, number]; roof?: Roof };
const row = (n: number, name: string, how: How, x: number, z: number, long: number, wide: number, high: number, door: number | null, stage: Stage, more: More = {}): Row => ({ n, name, how, x, z, long, wide, high, door, stage, ...more });
const GUESS = { guess: true } as const, MOVED = { guess: true, moved: true } as const;

export const PLACES: readonly Row[] = [
  // the school and the south
  row(1, 'High School', 'stands', -936, 892, 46, 84, 12, 0, 4, { post: [-944, 845] }),
  row(2, 'School Gym', 'new', -880.9, 917.75, 43.5, 47.8, 9, 270, 1, { roof: 'flat' }),
  row(3, 'School Field', 'ground', -727, 903, 176, 76, 0, null, 4, { post: [-727, 808] }),
  row(4, 'Middle School', 'new', -860, 955.75, 88, 27, 6, 180, 1, { roof: 'gable' }),
  row(5, 'Elementary School', 'stands', -1247, 925, 37, 173, 3.6, 135, 3),
  row(6, 'School District Office', 'new', -1010.5, 933.5, 47, 25, 4.5, 180, 1, { roof: 'gable', ...GUESS }),
  row(7, 'School Garden', 'stands', -1170, 870, 21, 11, 3.6, 188, 3),
  row(8, 'School Woods', 'ground', -870, 830, 100, 60, 0, null, 1, { post: [-870, 862], ...GUESS }),
  // Main Street and the town
  row(9, 'The Silos', 'stands', -875.5, 414.7, 42, 13, 39, 180, 4, { post: [-862, 430] }),
  row(10, 'Old Cement Office', 'new', -795.5, 235.5, 13, 15, 7.5, 0, 1, { roof: 'flat' }),
  row(11, 'Silo Park', 'ground', -880, 300, 110, 115, 0, null, 1, { post: [-904, 300] }),
  row(12, 'Town Hall', 'stands', -407, 176, 9, 28, 7.7, 89, 4),
  row(13, 'Main Street Ball Field', 'ground', -237, 67, 90, 90, 0, null, 4, { post: [-212, 141] }),
  row(14, 'Movie Theater', 'stands', 1, 171, 10, 29, 6.7, 0, 4),
  row(15, 'Fire Hall', 'stands', -830, 230, 23, 14, 7, 0, 5, { post: [-816, 212.5] }),
  row(16, 'Green Church', 'stands', -341, 127, 12, 19, 3.6, 182, 4),
  row(17, 'Church on the Hill', 'stands', -493, 6, 9, 23, 14, 357, 4),
  row(18, 'Lodge Hall', 'stands', -355, 173, 11, 30, 5.8, 357, 4),
  row(19, 'Old Hospital', 'stands', 757, 350, 11, 39, 6.6, 218, 4),
  row(20, 'Old Hotel', 'stands', 51, 120, 32, 15, 8.8, 271, 4),
  row(21, 'Tavern', 'stands', 17, 171, 8, 29, 5.2, 0, 4),
  row(22, 'Newspaper Office', 'stands', -8, 127, 8, 18, 8.2, 182, 4),
  row(23, 'Bank', 'stands', 40, 165, 7, 17, 4.9, 0, 4, GUESS),
  row(24, 'Library', 'stands', -222, 170, 31, 18, 5.6, 357, 4, GUESS),
  row(25, 'Post Office', 'stands', -423, 177, 16, 33, 4.4, 180, 4),
  row(26, 'Town Museum', 'stands', 42, 201, 11, 24, 4.7, 177, 4),
  row(27, 'Riders Club House', 'stands', -778, 177, 13, 20, 5.5, 101, 4, GUESS),
  row(28, 'Birdhouse Garden', 'ground', -892.5, 226, 75, 26, 0, 0, 1, { post: [-892, 211.5] }),
  row(29, 'Laundromat', 'stands', -23, 123, 8, 25, 4.9, 182, 4),
  row(30, 'Grocery Store', 'new', -1284, 475, 32, 16, 6, 0, 1, { roof: 'flat', ...MOVED }),
  row(31, 'Bear Square', 'new', 12, 137, 1.4, 1.4, 2.6, 180, 1, { roof: 'flat', ...GUESS }),
  row(32, 'Little Library', 'new', -760, 196.5, 0.7, 0.5, 1.6, 180, 1, { roof: 'gable', ...MOVED }),
  // the river, the dam and the hills
  row(33, 'Old Bridge', 'stands', 140, -47, 60, 7, 12, null, 4, { post: [110, -36] }),
  row(34, 'Cement Works Ruins', 'stands', 440, 292, 7, 177, 14.5, 70, 4),
  row(35, 'Cableway', 'new', 616, -1061, 3, 3, 12, null, 1, { roof: 'flat', ...GUESS }),
  row(36, 'The Dam', 'ground', 379, -855, 99, 34, 74, null, 2, { post: [327, -854.5] }),
  row(37, 'Power House', 'new', 363, -444, 26, 15, 12, 180, 1, { roof: 'shed' }),
  row(38, 'Fish Trap', 'new', 282, 150, 16, 9, 4, 90, 1, { roof: 'flat', ...GUESS }),
  row(39, 'Weather Station', 'new', 273, 79, 1.4, 1.4, 1.8, 90, 1, { roof: 'flat' }),
  row(40, 'Kayak Launch', 'ground', 580, 676, 10, 28, 0, null, 1, { post: [588, 655] }),
  row(41, 'The Overlook', 'ground', 490, -790, 13, 20, 0, null, 1, { post: [484, -779], ...GUESS }),
  row(42, 'Substation', 'ground', 297, -207, 43, 74, 0, null, 1, { post: [275, -186] }),
  row(43, 'Lake Boat Ramp', 'ground', 432, -1078, 40, 22, 0, null, 1, { post: [454, -1070] }),
  row(44, 'Quarry', 'ground', 800, -1190, 285, 275, 0, null, 1, { post: [742, -1142] }),
  // the edges
  row(45, 'Airfield', 'ground', -895, 1165.8, 864, 18, 0, null, 1, { post: [-898, 1072] }),
  row(46, 'River Camp', 'ground', 191, 917, 38, 55, 0, null, 1, { post: [194, 887], ...GUESS }),
  row(47, 'Old Railroad Trail', 'ground', -545, 330, 1200, 4, 0, null, 1, { post: [-256, 217] }),
  row(48, 'Quiet Meadow', 'ground', -350, -58, 19, 15, 0, null, 1, { quiet: true, ...GUESS }),
  // the new ones
  row(49, 'Siren', 'new', -250, 195, 0.7, 0.7, 20, 180, 1, { roof: 'round' }),
  row(50, 'Clinic', 'new', -445.75, 358, 31.6, 12, 4.5, 325, 1, { roof: 'gable' }),
  row(51, 'Dentist', 'stands', -87, 167, 25, 21, 7.2, 0, 4),
  row(52, 'Ambulance Hall', 'stands', -12, 71, 23, 14, 5, 90, 4),
  row(53, 'Food Bank', 'stands', 32, 170, 9, 28, 5.9, 0, 4),
  row(54, 'Community Center', 'stands', -97, 233, 17, 30, 6.1, 278, 4),
  row(55, 'Gas Station and Burger Place', 'stands', -1004, 508, 19.6, 13.3, 4.7, 3, 3),
  row(56, 'Hardware Store', 'stands', -37, 176, 15, 38, 5.2, 0, 4),
  row(57, 'Auto Parts and Tow Yard', 'stands', 74, 168, 16, 25, 4.2, 0, 4, GUESS),
  row(58, 'County Road Yard', 'stands', 394, 304, 64, 16, 6.8, 209, 4, GUESS),
  row(59, 'Cement Company Office', 'new', -795.5, 235.5, 13, 15, 7.5, 0, 1, { same: 10 }),
  row(60, 'Motel and Restaurant', 'stands', 637, 530, 5, 113, 8.8, 16, 4, GUESS),
  row(61, 'Transfer Station', 'new', 862, 560, 24, 12, 6, 0, 1, { roof: 'shed', ...GUESS }),
];
/** What else belongs to the groundwork and has no number of its own on the list: the trail's bridges, and the ways out of town. */
export const ALSO: readonly { letter: string; name: string; x: number; z: number; guess?: true }[] = [
  { letter: 'A', name: 'Trail Trestle', x: 250, z: 368.5, guess: true }, { letter: 'B', name: 'Railcar Bridge', x: 388, z: 349.5, guess: true }, { letter: 'C', name: 'Spot for the Boxcar', x: -893, z: 430, guess: true },
  { letter: 'D', name: 'Way Out: School Field', x: -684, z: 862 }, { letter: 'E', name: 'Way Out: Airfield', x: -938, z: 1116 }, { letter: 'F', name: 'Way Out: Boat Landing', x: 903, z: 574, guess: true }, { letter: 'G', name: 'Way Out: Roadblock West', x: -1322, z: 398.5 }, { letter: 'H', name: 'Way Out: The Trail', x: -1366, z: 356 }, { letter: 'I', name: 'Way Out: The Hill', x: -715, z: 774, guess: true },
  { letter: 'J', name: 'Hangars', x: -798, z: 1121 }, { letter: 'K', name: 'School Ball Fields', x: -1194, z: 1104 }, { letter: 'L', name: 'Cement Yard', x: 158, z: 285 }, { letter: 'M', name: 'Green Plus', x: 74, z: 364.5 }, { letter: 'N', name: 'Hunting Trail', x: -1062, z: 136.5 }, { letter: 'P', name: 'Way to the Backcountry', x: -902, z: -86, guess: true }, { letter: 'Q', name: 'Trees at the Edge', x: 850, z: 1320 }, { letter: 'R', name: 'The Dirt Road', x: -1302.2, z: 638 }, { letter: 'S', name: 'Self Storage', x: -1321.4, z: 485 }, { letter: 'T', name: 'Swap Meet', x: -1164.4, z: 486.6 },
];

/** One plain block: `yaw` turns its front (own +z). `y`: what its floor is level with is the ground at its door. */
export type Block = { n: number; main?: true; x: number; z: number; long: number; wide: number; high: number; yaw: number; roof: Roof; door: boolean };
/** A compass direction as a turn of something whose front looks to +z. */
export const yawOfDoor = (deg: number) => Math.PI - (deg * Math.PI) / 180;
const DOOR = { half: 0.5, high: 2.1 } as const;
const part = (n: number, x: number, z: number, long: number, wide: number, high: number, roof: Roof = 'flat', yaw = 0): Block => ({ n, x, z, long, wide, high, yaw, roof, door: false });
/** Towers of the old cableway, from the quarry to the silos, where the line crosses nobody's roof or street. */
const TOWERS = [[541, -992], [218, -693], [20, -509], [-179, -325], [-378, -141]] as const;
/** Every block: the new ones of the table, and what belongs to a place beside its main one. */
export const BLOCKS: readonly Block[] = [
  ...PLACES.filter((p) => p.how === 'new' && p.same === undefined).map((p): Block => ({ n: p.n, main: true, x: p.x, z: p.z, long: p.long, wide: p.wide, high: p.high, yaw: p.door === null ? 0 : yawOfDoor(p.door), roof: p.roof ?? 'flat', door: p.door !== null && p.long > 3 })),
  part(2, -878.5, 886.5, 16, 16, 7, 'round'), part(10, -795.5, 246.5, 13, 7, 4), ...TOWERS.map(([x, z]) => part(35, x, z, 3, 3, 12)),
  part(39, 276, 82, 0.3, 0.3, 8, 'round'), part(49, -250, 192.6, 1, 0.6, 1.4), part(45, -931, 1108, 3, 3, 5, 'round'),
  // both ends of the roadblock: the highway between them stays free
  part(0, -1331.4, 413.2, 3, 0.6, 0.9, 'flat', 1.2), part(0, -1328.5, 397.4, 3, 0.6, 0.9, 'flat', 1.2),
  // the contractor's yard: what is left of a heap in the middle, to drive around, and the bins for sand and stones along the far edge
  part(0, 160, 288, 9, 9, 1.6, 'round'), ...[139, 145, 151, 157].map((x) => part(0, x, 312.5, 0.6, 5, 1.8)), part(0, 148, 315.3, 18.6, 0.6, 1.8),
];
const turned = (x: number, z: number, yaw: number, u: number, v: number): Pt => ({ x: x + u * Math.cos(yaw) + v * Math.sin(yaw), z: z - u * Math.sin(yaw) + v * Math.cos(yaw) });
/** All of the ground a block takes, its own four corners. */
export const roundOf = (b: Block, more = 0): Pt[] => b.roof === 'round' ? Array.from({ length: 16 }, (_, i) => turned(b.x, b.z, 0, Math.cos((i / 16) * Math.PI * 2) * (b.long / 2 + more), Math.sin((i / 16) * Math.PI * 2) * (b.long / 2 + more))) : ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as const).map(([a, c]) => turned(b.x, b.z, b.yaw, a * (b.long / 2 + more), c * (b.wide / 2 + more)));
/** The middle of its door, `out` metres in front of it. */
export const doorAt = (b: Block, out = 0): Pt => turned(b.x, b.z, b.yaw, 0, b.wide / 2 + out);
export { DOOR as BLOCK_DOOR };

/** What lies on the ground. `tar` and `slab` are painted over the land like the streets and the sidewalks, `gravel` like the yards; `dirt` is trodden bare; on `grass` only trees are cleared. None of it moves the land: an old save may have something standing there. */
export type Lay = { n: number; as: 'tar' | 'slab' | 'gravel' | 'dirt' | 'grass'; round: Pt[]; /** Stakes along its edge. */ marked: boolean };
const box = (x0: number, x1: number, z0: number, z1: number): Pt[] => [{ x: x0, z: z0 }, { x: x1, z: z0 }, { x: x1, z: z1 }, { x: x0, z: z1 }], line = (...p: [number, number][]): Pt[] => p.map(([x, z]) => ({ x, z })), disc = (x: number, z: number, r: number): Pt[] => Array.from({ length: 20 }, (_, i) => ({ x: x + Math.cos((i / 20) * Math.PI * 2) * r, z: z + Math.sin((i / 20) * Math.PI * 2) * r }));
const lot = (n: number, as: Lay['as'], round: Pt[], marked = true): Lay => ({ n, as, round, marked });
/** A way: one piece for each stretch, a little longer than it is, so that two of them close at a corner. */
const way = (n: number, as: Lay['as'], half: number, ...p: [number, number][]): Lay[] => p.slice(1).map(([bx, bz], i) => { const [ax, az] = p[i], d = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / d, uz = (bz - az) / d, a = i ? half * 0.6 : 0, b = i < p.length - 2 ? half * 0.6 : 0; return { n, as, marked: false, round: line([ax - ux * a - uz * half, az - uz * a + ux * half], [ax - ux * a + uz * half, az - uz * a - ux * half], [bx + ux * b + uz * half, bz + uz * b - ux * half], [bx + ux * b - uz * half, bz + uz * b + ux * half]) }; });
export const RUNWAY = { x0: -1327, x1: -463, half: 9, /** Its middle line is not quite straight west to east. */ at: (x: number) => 1167.5 - ((x + 1318) / 846) * 3.5, /** Numbers and bars begin this far in from each end (m). */ bars: 8, figures: 26 } as const;
/** The top of the dam, from one side of the gorge to the other. */
export const CREST: readonly Pt[] = line([333, -858], [345, -864], [360, -867], [372, -866.5], [387, -862.5], [402, -855], [413, -846], [425, -834]);
/** A line, `by` metres to its right: for the crest that is down the river. */
const beside = (l: readonly Pt[], by: number): Pt[] => l.map((p, i) => { const a = l[Math.max(0, i - 1)], b = l[Math.min(l.length - 1, i + 1)], d = Math.hypot(b.x - a.x, b.z - a.z); return { x: p.x - ((b.z - a.z) / d) * by, z: p.z + ((b.x - a.x) / d) * by }; });
export const downstream = (by: number): Pt[] => beside(CREST, by);
/** The walk on top of it. The land there is a crooked ridge, up to three metres too low, so this lies level over it: its middle, how high, half its width, its walls, and how deep it goes into the ridge. In the west it begins level with the ground, in the east it runs into the rock. */
export const WALK = { mid: [{ x: 329.5, z: -856.2 }, ...downstream(2.1).slice(1, -1)] as readonly Pt[], high: 80.2, half: 2.5, wall: 0.3, rail: 1, deep: 10 } as const;
/** It in pieces, each from corner to corner: between these two lines along it. */
export const walkOf = (from: number = -WALK.half, to: number = WALK.half): Pt[][] => { const a = beside(WALK.mid, from), b = beside(WALK.mid, to); return a.slice(1).map((p, i) => [b[i], b[i + 1], p, a[i]]); };
/**
 * Streets, alleys and trails that the register did not have. They lie on the land and are on the maps, but they are no roads of the town: a new road would roll other cars and boxes, and those of an old save have their place.
 * `half`: half as wide (m).
 */
export const STREETS: readonly { n: number; as: 'tar' | 'gravel' | 'dirt'; half: number; p: readonly (readonly [number, number])[] }[] = [
  // the south of the town: a street of pines, two alleys behind the houses, a street that goes on, and one that ends in a round place to turn
  { n: 0, as: 'tar', half: 2.8, p: [[-1225, 543], [-1120, 541.3]] }, { n: 0, as: 'gravel', half: 1.9, p: [[-1120, 541.3], [-1100, 541]] },
  { n: 0, as: 'gravel', half: 1.6, p: [[-1078, 680], [-1000, 680], [-985, 675], [-941, 674]] }, { n: 0, as: 'gravel', half: 1.35, p: [[-1201, 252.3], [-1067, 252.3]] },
  { n: 0, as: 'tar', half: 2.8, p: [[-1080, 734], [-1080, 837]] },
  // north of Main Street: the alley runs through to the next street, and one more street goes up
  { n: 0, as: 'gravel', half: 2, p: [[-1116, 162.2], [-1100, 164], [-1066, 165]] }, { n: 0, as: 'tar', half: 2.7, p: [[-816, 43], [-816, -24]] },
  // two ways up the mountain, along the gentlest slopes there are: the hunters' trail, and from the end of a street into the backcountry
  { n: 0, as: 'dirt', half: 0.75, p: [[-1065, 141], [-1066, 131], [-1075, 118], [-1072, 106], [-1075, 92], [-1078, 78], [-1080, 62], [-1080, 45], [-1083, 32], [-1084, 22], [-1081, 12], [-1079, 4], [-1072, -7], [-1084, -12], [-1082, -26], [-1089, -32], [-1102, -36], [-1113, -43], [-1124, -46], [-1132, -34], [-1148, -22], [-1160, -26], [-1176, -25], [-1190, -31], [-1195, -43], [-1185, -90], [-1187, -107], [-1185, -151], [-1195, -176], [-1203, -203], [-1205, -221], [-1215, -233], [-1239, -254], [-1251, -259], [-1257, -268], [-1257, -291], [-1250, -319], [-1260, -337], [-1263, -356], [-1271, -388], [-1264, -408], [-1251, -419]] },
  { n: 0, as: 'gravel', half: 1.5, p: [[-899, -81], [-895, -93], [-895, -103]] }, { n: 0, as: 'dirt', half: 0.9, p: [[-895, -103], [-906, -132], [-912, -157], [-918, -174], [-936, -202], [-949, -239], [-954, -263], [-961, -286], [-967, -310], [-966, -318], [-942, -391], [-944, -398], [-958, -414], [-959, -419]] },
  // the contractor's yard: up to the highway, and down to the road by the water
  { n: 0, as: 'gravel', half: 3, p: [[132, 310], [138, 326], [137, 333], [126, 337], [118, 340]] }, { n: 0, as: 'gravel', half: 2.6, p: [[188, 311], [200, 321], [208, 333]] },
];
/** For the maps: the same as roads, each by its middle line. */
export const mapped = (): { kind: 'paved' | 'gravel' | 'track'; half: number; points: Pt[] }[] => STREETS.map((s) => ({ kind: s.as === 'tar' ? 'paved' : s.as === 'gravel' ? 'gravel' : 'track', half: s.half, points: line(...s.p.map(([x, z]): [number, number] => [x, z])) }));
/** Where a pool of water stood by the river: filled up to here, it is a concrete contractor's yard (`loadReal` does it, before anything else looks at the land). */
export const FILLED = { high: 11.35, round: line([117, 268], [121.5, 254], [147, 246], [149, 260], [191, 261.5], [194, 268], [196, 285], [194, 306], [186, 315], [150, 319], [124, 313], [111, 298], [110, 280]) } as const;
/** The shop with the green plus: its board stands by the sidewalk. */
export const PLUS = { x: 76.6, z: 367.6, yaw: 0, half: 0.6, low: 1.9 } as const;
export const LAYS: readonly Lay[] = [
  ...STREETS.flatMap((s) => way(s.n, s.as, s.half, ...s.p.map(([x, z]): [number, number] => [x, z]))), lot(0, 'tar', disc(-1037.5, 577, 12.5), false),
  lot(0, 'gravel', line([120, 268], [122.5, 252], [146, 247.5], [149, 260], [190.5, 261.5], [193, 268], [194.5, 285], [193, 306], [185, 313.5], [150, 318], [126, 311], [114, 297], [113, 282]), false),
  // the ball fields by the school: the one with grass inside its bases, and two small ones all of earth
  lot(5, 'grass', ballGrass(), false), ...ballDirt().map((round) => lot(5, 'dirt', round, false)), lot(5, 'dirt', disc(-1102, 1021, 14.5), false), lot(5, 'dirt', disc(-1238, 1076, 13), false),
  // the school
  ...way(2, 'slab', 1.2, [-904.8, 917.75], [-939, 917.75]), lot(4, 'tar', box(-904, -816, 976, 998)), ...way(4, 'tar', 3, [-866, 998], [-866, 1003]), ...way(4, 'slab', 1.2, [-860, 969.25], [-860, 976]),
  ...way(6, 'slab', 1, [-1010.5, 946], [-1010.5, 951]), ...way(6, 'gravel', 1.8, [-1030, 951.5], [-1030, 942]),
  lot(5, 'slab', box(-1311, -1298, 904, 945)), lot(5, 'slab', box(-1350, -1336, 937, 958)), lot(5, 'slab', box(-1330, -1312, 965, 985)), lot(7, 'dirt', box(-1186, -1160, 843, 857)),
  // the airfield: square ends, a place to park the planes, one to land, and the tank
  lot(45, 'tar', line([RUNWAY.x0, RUNWAY.at(RUNWAY.x0) - RUNWAY.half], [RUNWAY.x1, RUNWAY.at(RUNWAY.x1) - RUNWAY.half], [RUNWAY.x1, RUNWAY.at(RUNWAY.x1) + RUNWAY.half], [RUNWAY.x0, RUNWAY.at(RUNWAY.x0) + RUNWAY.half]), false), lot(45, 'tar', box(-925, -900, 1068, 1120)), lot(45, 'slab', disc(-938, 1126, 6)), lot(45, 'slab', box(-935, -927, 1104, 1112), false), lot(45, 'gravel', box(-899, -875, 1066, 1086)),
  // Main Street and the town
  ...way(10, 'slab', 1, [-795.5, 228], [-795.5, 208.2]), ...way(10, 'gravel', 1.8, [-805.5, 208], [-805.5, 240]),
  lot(11, 'slab', box(-908, -864, 254, 276)), lot(11, 'slab', box(-859, -831, 255, 274)), lot(11, 'gravel', box(-930, -905, 282, 365)), lot(11, 'slab', box(-895, -850, 300, 330)), ...way(11, 'gravel', 3, [-938, 300], [-930, 300]),
  lot(28, 'grass', box(-930, -855, 213, 239)), ...way(28, 'dirt', 0.9, [-892, 209.6], [-892, 236]),
  lot(30, 'tar', box(-1304, -1264, 450, 465)), ...way(30, 'gravel', 3, [-1284, 447], [-1284, 450]), ...way(30, 'slab', 1.2, [-1284, 465], [-1284, 467]),
  lot(31, 'slab', box(9.5, 14.5, 134.5, 139.5), false), lot(50, 'tar', line([-478, 350], [-450, 326], [-436.5, 318], [-433, 335], [-462, 355])), ...way(50, 'tar', 2.8, [-436, 325], [-430, 296], [-418, 280], [-404, 276]),
  ...way(49, 'slab', 1, [-250, 191], [-250, 202]), lot(57, 'gravel', box(86, 98.5, 191, 209)),
  // the river, the dam and the hills
  lot(36, 'slab', [...downstream(-1.5), ...downstream(34).reverse()], false), lot(37, 'gravel', box(354, 371, -436, -430), false), ...way(37, 'dirt', 1.2, [357, -431], [345, -400], [335, -370], [322, -340]),
  ...way(38, 'dirt', 1, [286.5, 150], [296, 122], [309, 89]), lot(39, 'gravel', box(269, 278.5, 75, 84.5)), ...way(39, 'dirt', 0.9, [277, 78], [284, 73.5]),
  lot(40, 'slab', box(575, 585, 660, 692)), lot(40, 'gravel', box(566, 590, 632, 653)), ...way(40, 'gravel', 2, [566, 620], [574, 634]), lot(41, 'gravel', box(483.5, 497.5, -800, -780)),
  lot(42, 'gravel', line([275, -240], [318, -240], [318, -170], [262, -170], [262, -215], [275, -215])), ...way(42, 'gravel', 2, [262, -191], [240, -193], [224, -195]),
  lot(43, 'slab', line([405, -1082], [447, -1095], [452, -1076], [412, -1060])), ...way(43, 'gravel', 2.4, [449, -1085], [474, -1088], [515, -1094]),
  lot(44, 'gravel', line([720, -1330], [800, -1290], [870, -1250], [945, -1185], [905, -1140], [850, -1100], [775, -1055], [740, -1080], [710, -1150], [690, -1200], [660, -1290])),
  // the driveways and lots at the western edge, by the aerial photo
  ...WEST_LAYS.map(({ as, p }) => lot(0, as, p.map(([x, z]) => ({ x, z })), false)),
  // the edges
  lot(46, 'gravel', box(172, 210, 890, 945)), ...way(46, 'gravel', 2, [200, 883], [196, 891]), lot(61, 'gravel', box(838, 884, 548, 567)), ...way(61, 'gravel', 3, [848, 541], [848, 549]),
  lot(58, 'gravel', box(338, 366, 238, 266)), ...way(58, 'gravel', 2, [366, 242], [485, 242], [485, 269]),
  // the trail: from its old end to the community center, over the river, and the spot for one boxcar
  ...way(47, 'gravel', 1.3, [-258, 212], [-200, 228], [-150, 240], [-118, 249]), ...way(47, 'dirt', 1.2, [243.8, 371], [245, 367]), ...way(47, 'dirt', 1.2, [385, 347.8], [398, 366], [424, 378], [427, 417]), lot(47, 'gravel', box(-891, -875, 424.5, 429.5)),
  // the boat landing, and the hill over the school
  lot(47, 'gravel', box(905, 925, 568, 582)), ...way(47, 'gravel', 2.4, [918, 560], [916, 569]), ...way(47, 'slab', 2.5, [914, 582], [914, 606]), lot(47, 'dirt', disc(-715, 768, 5)), ...way(47, 'dirt', 0.9, [-727, 811], [-715, 772]),
];

/** The bridge that carries the trail over the Barlow: wooden bents as far as the water, then old flat railcars end to end, on piers. */
export const OVER = { a: { x: 245.5, z: 366 }, b: { x: 385, z: 347.8 }, half: 1.5, /** How far from `a` the first railcar lies, and how long one is (m). */ wood: 42, car: 17.2, bent: 6, thick: 0.7 } as const;
export const OVER_LONG = Math.hypot(OVER.b.x - OVER.a.x, OVER.b.z - OVER.a.z);
export const overAt = (u: number, v = 0): Pt => { const ux = (OVER.b.x - OVER.a.x) / OVER_LONG, uz = (OVER.b.z - OVER.a.z) / OVER_LONG; return { x: OVER.a.x + ux * u - uz * v, z: OVER.a.z + uz * u + ux * v }; };
type Land = (x: number, z: number) => number;
/** How high its deck is, `u` metres from the west end: as high as the two banks. */
export const overHigh = (at: Land) => { const y0 = at(OVER.a.x, OVER.a.z) + 0.05, y1 = at(OVER.b.x, OVER.b.z) + 0.05; return (u: number) => y0 + ((y1 - y0) * u) / OVER_LONG; };
/** Where its legs stand: none on the gravel road that runs under it, by the water. */
export const legsOf = (): { u: number; wood: boolean }[] => { const all: { u: number; wood: boolean }[] = []; for (let u = OVER.bent; u < OVER.wood; u += OVER.bent) { const p = overAt(u); if (Math.abs(p.x - 281) > 3.4) all.push({ u, wood: true }); } for (let u = OVER.wood; u < OVER_LONG - 4; u += OVER.car) all.push({ u, wood: false }); return all; };

/** What stops you. Everything but what somebody has built where it would stand. */
export const standing = (stood: readonly Pt[]) => BLOCKS.filter((b) => stood.every((s) => sdPolygon(s, roundOf(b)) > 1.5));
export const laid = (stood: readonly Pt[]) => LAYS.filter((l) => stood.every((s) => sdPolygon(s, l.round) > 0.5));
/** What is level with a block's floor, and the lowest ground along its walls. */
export function footOf(b: Block, at: Land) { const c = roundOf(b), e = c.flatMap((p, i) => { const q = c[(i + 1) % c.length], n = Math.max(1, Math.ceil(Math.hypot(q.x - p.x, q.z - p.z) / 4)); return Array.from({ length: n }, (_, k) => at(p.x + ((q.x - p.x) * k) / n, p.z + ((q.z - p.z) * k) / n)); }), d = doorAt(b, 0.5); return { y: b.door ? at(d.x, d.z) : Math.max(...e), low: Math.min(...e) - 0.6 }; }
export function groundSolids(blocks: readonly Block[], at: Land): { solids: Solid[]; hard: Solid[] } {
  const y = overHigh(at), strip = (u0: number, u1: number, v0: number, v1: number) => [overAt(u0, v0), overAt(u1, v0), overAt(u1, v1), overAt(u0, v1)];
  const deck: Solid[] = []; for (let u = 0; u < OVER_LONG - 0.1; u += 10) { const e = Math.min(u + 10, OVER_LONG), h = Math.min(y(u), y(e)); deck.push({ points: strip(u, e, -OVER.half, OVER.half), y0: h - OVER.thick, y1: h - 0.05 }); }
  const legs = legsOf().map(({ u, wood }): Solid => { const t = wood ? 0.2 : 0.6, points = strip(u - t, u + t, -OVER.half, OVER.half); return { points, y0: Math.min(...points.map((p) => at(p.x, p.z))) - 1, y1: y(u) - OVER.thick, wood }; });
  const walk = walkOf().map((points): Solid => ({ points, y0: WALK.high - WALK.deep, y1: WALK.high - 0.05 })), rails = [walkOf(-WALK.half, WALK.wall - WALK.half), walkOf(WALK.half - WALK.wall)].flat().map((points): Solid => ({ points, y0: WALK.high - WALK.deep, y1: WALK.high + WALK.rail }));
  const g = at(PLUS.x, PLUS.z), post: Solid = { points: [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => ({ x: PLUS.x + a * 0.08, z: PLUS.z + b * 0.08 })), y0: g - 0.3, y1: g + PLUS.low };
  return { solids: [post, ...blocks.map((b): Solid => { const f = footOf(b, at); return { points: roundOf(b), y0: f.low, y1: f.y + b.high }; }), ...legs, ...rails], hard: [...deck, ...walk] };
}
/** The deck of the bridge and the walk on the dam are floors, for feet that are not far under them. */
export function groundFloor(at: Land) { const y = overHigh(at), walk = walkOf(), ux = (OVER.b.x - OVER.a.x) / OVER_LONG, uz = (OVER.b.z - OVER.a.z) / OVER_LONG; return (x: number, z: number, feet: number) => { if (feet > WALK.high - 0.6 && walk.some((p) => sdPolygon({ x, z }, p) <= 0)) return WALK.high; const dx = x - OVER.a.x, dz = z - OVER.a.z, u = dx * ux + dz * uz; if (u < 0 || u > OVER_LONG || Math.abs(dz * ux - dx * uz) > OVER.half) return -Infinity; const h = y(u); return feet > h - 0.6 ? h : -Infinity; }; }
const around = (p: readonly Pt[]) => ({ x0: Math.min(...p.map((q) => q.x)), x1: Math.max(...p.map((q) => q.x)), z0: Math.min(...p.map((q) => q.z)), z1: Math.max(...p.map((q) => q.z)) });
/** For the land: what grows there is gone, and gravel lies where there is gravel. */
export const groundBare = (blocks: readonly Block[], lays: readonly Lay[]): Bare[] => [
  ...blocks.map((b): Bare => { const p = roundOf(b, 0.4); return { ...around(p), inside: (x, z) => sdPolygon({ x, z }, p) < 0, gravel: false }; }),
  ...lays.map(({ as, round: p }): Bare => ({ ...around(p), inside: (x, z) => sdPolygon({ x, z }, p) < 0, ...(as === 'gravel' ? { gravel: p } : as === 'grass' ? { grass: true as const } : { gravel: false as const }) })),
];
/** Painted over the land with the streets and the sidewalks. */
export const groundPaint = (lays: readonly Lay[]) => ({ tar: lays.filter((l) => l.as === 'tar').map((l) => l.round), slabs: lays.filter((l) => l.as === 'slab').map((l) => l.round) });

/** Each figure as strokes of a runway number, 3 wide and 9 high: left, bottom, right, top of each. */
const T = 0.8, FIGURES: Record<string, readonly (readonly [number, number, number, number])[]> = { 0: [[0, 0, T, 9], [3 - T, 0, 3, 9], [T, 9 - T, 3 - T, 9], [T, 0, 3 - T, T]], 7: [[0, 9 - T, 3, 9], [3 - T, 0, 3, 9 - T]], 2: [[0, 9 - T, 3, 9], [3 - T, 4.9, 3, 9 - T], [0, 4.1, 3, 4.9], [0, T, T, 4.1], [0, 0, 3, T]], 5: [[0, 9 - T, 3, 9], [0, 4.9, T, 9 - T], [0, 4.1, 3, 4.9], [3 - T, T, 3, 4.1], [0, 0, 3, T]] };
/** All of the white paint on the runway: `x, z` its middle, `long` along the runway, `wide` across it. Nothing is longer than 3 m, so that it lies on the ground. */
export function runwayPaint(): { x: number; z: number; long: number; wide: number }[] {
  const all: { x: number; z: number; long: number; wide: number }[] = [], put = (x0: number, x1: number, v0: number, v1: number) => { const n = Math.ceil((x1 - x0) / 3); for (let i = 0; i < n; i++) { const x = x0 + ((i + 0.5) * (x1 - x0)) / n; all.push({ x, z: RUNWAY.at(x) + (v0 + v1) / 2, long: (x1 - x0) / n, wide: v1 - v0 }); } };
  for (const [text, x, s] of [['07', RUNWAY.x0, 1], ['25', RUNWAY.x1, -1]] as const) {
    const span = (a: number, b: number): [number, number] => (s > 0 ? [x + a, x + b] : [x - b, x - a]);
    for (const v of [-7.2, -5, -2.8, 1.4, 3.6, 5.8]) put(...span(RUNWAY.bars, RUNWAY.bars + 12), v, v + 1.4);
    [...text].forEach((c, i) => { for (const [l, b, r, t] of FIGURES[c]) { const left = -3.6 + i * 4.2, v = [left + l, left + r].map((q) => q * s).sort((p, q) => p - q); put(...span(RUNWAY.figures + b, RUNWAY.figures + t), v[0], v[1]); } });
  }
  return all;
}
/** Signs with the numbers stand only in the test version. `main.ts` says so before the town is drawn. */
export const shown = { numbers: false };
/** Where the sign of each place stands: by its door, or where the table says. */
export const signsOf = (): { text: string; x: number; z: number; yaw: number }[] => [
  ...PLACES.filter((p) => !p.quiet && p.same === undefined).map((p) => { const yaw = p.door === null ? Math.PI : yawOfDoor(p.door); if (p.post) return { text: String(p.n), x: p.post[0], z: p.post[1], yaw }; const q = turned(p.x, p.z, yaw, Math.min(2, p.long / 2) + 0.4, p.wide / 2 + 0.9); return { text: String(p.n), x: q.x, z: q.z, yaw }; }),
  ...ALSO.map((a) => ({ text: a.letter, x: a.x, z: a.z, yaw: Math.PI })),
];
/** For "Go to" in the test version: six steps in front of each sign, with your eyes on it. */
export const visits = (): { name: string; x: number; z: number; yaw: number }[] => signsOf().map((s) => ({ name: `${s.text}. ${PLACES.find((p) => String(p.n) === s.text)?.name ?? ALSO.find((a) => a.letter === s.text)?.name ?? ''}`, x: s.x + Math.sin(s.yaw) * 5, z: s.z + Math.cos(s.yaw) * 5, yaw: s.yaw }));
/** How many are on the map, for the count. */
export const placedCount = () => ({ of: PLACES.length, placed: PLACES.filter((p) => p.stage > 0).length, guesses: PLACES.filter((p) => p.guess).map((p) => p.n) });
