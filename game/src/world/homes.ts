/**
 * Houses by the real thing: each is put together from boxes with roofs of their own, as the laser survey has them (`tools/map/homes.py`), on the spot where the aerial photo shows them, and is one of the kinds people really built here.
 * Pure rules, no drawing (`homesView.ts`). A house keeps its number in the list and its front door, so an old save still knows it.
 * In a house's own frame x runs east and z south before `yaw` turns it, and y counts from its floor.
 */
import type { Pt } from '../land/valley/types';
import { spotOf, type Base } from './own';
import { sidesOf, wound, type Plot } from './plots';

export type HomeKind = 'cottage' | 'bungalow' | 'farmhouse' | 'ranch' | 'split' | 'mobile' | 'cabin' | 'duplex' | 'plain' | 'workshop' | 'storage' | 'strip' | 'station';
export type Way = 'n' | 'e' | 's' | 'w';
/** From west to east, from north to south (m). */
export type Rect = readonly [number, number, number, number];
export type Box = {
  /** Its walls. */ at: Rect; floors: 1 | 2; /** Top of its walls, and of its roof. */ top: number; peak: number;
  /** Two slopes with the ridge along x or z, or a single slope that is high on that side. */ ridge: 'x' | 'z' | Way;
  /** What its roof covers, where that is more than its walls: a porch or a walk under the same roof. */ roof?: Rect;
};
export type Door = { box: number; side: Way; /** Its middle, along that wall: x on the north and south side, z on the others. */ at: number; kind?: 'panels' | 'half' | 'glass' | 'planks'; /** The doors for cars and the like: how wide. */ wide?: number; high?: number; hood?: 'gable' | 'shed'; /** Boards nailed over it. */ shut?: true };
export type Porch = { at: Rect; /** Where it stands against the house. */ on: Way; roof: 'shed' | 'gable' | 'flat' | 'none'; /** Its roof at the outer edge, and at the wall. */ low: number; high: number; /** On which side one goes up, and where. */ steps: Way; step: number; rail?: false; /** Broad posts on brick feet. */ stout?: true };
export type Dormer = { side: Way; at: number; wide: number };
export type Dress = { /** In `HOUSES` and the ones after them (`homesView.ts`). */ wall: number; cover: number; edge: number; paint: number; /** Something else on the lowest part of the walls, and in the gables. */ low?: number; gable?: number };
export type Home = Base & {
  n: number; kind: HomeKind; /** The lowest and the highest ground along its walls, over the sea. */ ground: readonly [number, number]; /** How high the floor is over that. */ up: number; boxes: readonly Box[]; /** The first one is its front door. */ doors: readonly Door[]; porches?: readonly Porch[]; dormers?: readonly Dormer[];
  /** On the roof, or up along a wall. */ chimney?: readonly [number, number]; dress: Dress; /** All its windows are boarded up. */ shut?: true; /** Where the path from the front door goes. */ path?: readonly [number, number];
  /** Its windows one by one, instead of by its kind: the box, the side, the floor, the middle along that wall, and how wide if not as usual. */ panes?: readonly (readonly [number, Way, 0 | 1, number, number?])[];
  /** Units that stand open: a room one can walk into. */ units?: readonly { side: Way; at: number }[];
};

const DEG = Math.PI / 180, box = (at: Rect, floors: 1 | 2, top: number, peak: number, ridge: Box['ridge'], roof?: Rect): Box => ({ at, floors, top, peak, ridge, ...(roof ? { roof } : {}) });
/** What the survey calls the ground lies so much lower than ours (m): it measures the height of the sea another way. */
const SEA = 0.31, g = (low: number, high: number) => [low + SEA, high + SEA] as const;
/** The same two-floor house was built here nine times: its tall part, 8.9 by 7.3 m, and a low one across its front or its back. */
const TALL: Rect = [-4.45, 4.45, -3.65, 3.65], two = (at: Rect, ridge: 'x' | 'z') => box(at, 2, 5.15, 6.95, ridge), d = (wall: number, cover: number, edge: number, paint: number, more: Partial<Dress> = {}): Dress => ({ wall, cover, edge, paint, ...more });

/** Between the highway and the woods, at the western edge of the map. */
export const HOMES: readonly Home[] = [
  // the short dirt road, from its corner: the west side, then the east side, then its end
  { n: 212, kind: 'farmhouse', x: -1327.93, z: 659.99, yaw: 0.5 * DEG, ground: g(7.44, 7.58), up: 0.5, dress: d(0, 0, 0, 1, { gable: 10 }), boxes: [two(TALL, 'z'), box([-4.45, 0.9, -8, -3.65], 1, 2.45, 3.6, 's')], porches: [{ at: [0.9, 6, -8, -3.65], on: 's', roof: 'shed', low: 2.45, high: 3.6, steps: 'n', step: 3.2 }], doors: [{ box: 0, side: 'n', at: 2.9, kind: 'half' }, { box: 0, side: 's', at: -2 }], chimney: [-1.2, 1.4], path: [-1324.5, 637.6] },
  { n: 195, kind: 'ranch', x: -1328.78, z: 683.4, yaw: 0.5 * DEG, ground: g(7.39, 7.43), up: 0.3, dress: d(4, 1, 2, 3, { low: 0 }), boxes: [box([-6.65, 6.65, -5.05, 5.05], 1, 2.5, 4.6, 'x'), box([6.65, 8.5, -0.4, 5.05], 1, 2.4, 3.55, 'x')], porches: [{ at: [6.65, 8.3, -5.05, -0.4], on: 'w', roof: 'shed', low: 2.3, high: 2.75, steps: 'e', step: -2.6, rail: false }], doors: [{ box: 0, side: 'e', at: -2.6 }, { box: 1, side: 'e', at: 2.35, wide: 4.6 }, { box: 0, side: 'w', at: 2, kind: 'glass' }], chimney: [-3.4, -1.2], path: [-1309, 680.9] },
  { n: 70, kind: 'duplex', x: -1331.94, z: 717.85, yaw: -3.5 * DEG, ground: g(7.85, 8.06), up: 0.35, dress: d(5, 3, 0, 2, { low: 1 }), boxes: [two(TALL, 'z'), box([-4.15, 5.95, 3.65, 7.65], 1, 2.45, 3.65, 'n')], doors: [{ box: 0, side: 'e', at: -1.1, hood: 'gable' }, { box: 0, side: 'e', at: 1.1, hood: 'gable' }, { box: 1, side: 'w', at: 5.6, kind: 'half' }], path: [-1309, 715.4] },
  { n: 66, kind: 'bungalow', x: -1284.38, z: 659.5, yaw: 0, ground: g(7.64, 7.66), up: 0.55, dress: d(11, 2, 4, 5, { gable: 9 }), boxes: [box([-6.55, 6.55, -2.55, 4.95], 1, 2.55, 4.75, 'x', [-6.55, 6.55, -4.95, 4.95]), box([-8.3, -6.55, 0.2, 4.95], 1, 2.3, 2.85, 'e')], porches: [{ at: [-6.55, 6.55, -4.95, -2.55], on: 's', roof: 'none', low: 2.55, high: 2.55, steps: 'n', step: 1.4, stout: true }], dormers: [{ side: 'n', at: 1.4, wide: 2.3 }], doors: [{ box: 0, side: 'n', at: 1.4, kind: 'half' }, { box: 0, side: 's', at: -3, kind: 'half' }], chimney: [6.9, 1.6], path: [-1282.98, 637.6] },
  { n: 240, kind: 'farmhouse', x: -1287.88, z: 683.25, yaw: 0, ground: g(7.45, 7.56), up: 0.45, dress: d(7, 4, 0, 0), boxes: [box([-3.05, 3.05, -5.15, 5.15], 2, 5.2, 6.65, 'z'), box([-3.05, 3.05, 5.15, 8.15], 1, 2.45, 3.85, 'z')], porches: [{ at: [-4.9, -3.05, -5.15, 2.6], on: 'e', roof: 'shed', low: 2.35, high: 3, steps: 'w', step: -1.2 }], doors: [{ box: 0, side: 'w', at: -1.2, kind: 'half' }, { box: 1, side: 'e', at: 6.6 }], chimney: [0.6, 2.2], path: [-1303.2, 682.05] },
  { n: 39, kind: 'split', x: -1280, z: 712.25, yaw: 0, ground: g(7.66, 7.78), up: 0.3, dress: d(2, 0, 0, 3, { low: 1 }), boxes: [two(TALL, 'z'), box([-5.95, 4.15, 3.65, 7.65], 1, 2.45, 3.75, 'x')], doors: [{ box: 1, side: 'w', at: 5.4, hood: 'shed' }, { box: 0, side: 'w', at: -0.6, wide: 4.4 }, { box: 1, side: 'e', at: 5.6, kind: 'half' }], path: [-1303.2, 717.65] },
  { n: 151, kind: 'duplex', x: -1287.39, z: 743.07, yaw: 24.5 * DEG, ground: g(7.88, 8.17), up: 0.35, dress: d(8, 1, 3, 6, { gable: 9 }), boxes: [two([-3.65, 3.65, -4.35, 4.35], 'x'), box([3.65, 7.35, -5.75, 4.05], 1, 2.45, 3.6, 'w')], doors: [{ box: 0, side: 'n', at: -1.1, hood: 'shed' }, { box: 0, side: 'n', at: 1.1, hood: 'shed' }, { box: 1, side: 'e', at: 1.5 }], path: [-1299.5, 727.5] },
  // the biggest one: a garage for two cars in the middle of its front, under a gable of its own
  { n: 296, kind: 'plain', x: -1307.5, z: 744.5, yaw: 0, ground: [7.95, 8.14], up: 0.35, dress: d(0, 0, 5, 1, { gable: 10 }), shut: true, boxes: [box([-9, 9, -6.5, 6.5], 2, 5.5, 8.9, 'x'), box([-3.7, 3.7, -7, 0], 2, 5.5, 7.5, 'z')], porches: [{ at: [3.7, 7.5, -8.3, -6.5], on: 's', roof: 'shed', low: 2.45, high: 2.95, steps: 'n', step: 5.6 }],
    doors: [{ box: 0, side: 'n', at: 5.6 }, { box: 1, side: 'n', at: 0, wide: 5, high: 2.45 }, { box: 0, side: 'w', at: 1.9, kind: 'half', shut: true }], chimney: [9.3, -2.6], path: [-1305, 730.2],
    panes: [[0, 'n', 0, -7.2], [0, 'n', 0, -5.3], [0, 'n', 1, -6.3], [0, 'n', 1, 6.3], [1, 'n', 1, 0, 1.5], [0, 'e', 0, -4.9], [0, 'e', 0, 1.9], [0, 'e', 0, 4.4], [0, 'e', 1, -4], [0, 'e', 1, 3.6], [0, 's', 0, 6.2, 1.5], [0, 's', 0, 1, 1.9], [0, 's', 1, 6.8], [0, 's', 1, 3.6], [0, 's', 1, -6.6, 0.8], [0, 's', 0, -4.4, 0.8], [0, 'w', 0, -4.2], [0, 'w', 1, -4]] },
  // the lane behind them, along the edge of the woods
  { n: 134, kind: 'duplex', x: -1354.91, z: 658.43, yaw: -0.5 * DEG, ground: g(7.06, 7.36), up: 0.35, dress: d(1, 1, 0, 1, { low: 0 }), boxes: [two([-3.55, 3.55, -4.45, 4.45], 'x'), box([3.55, 7.9, -5.95, 3.95], 1, 2.45, 3.65, 'w')], doors: [{ box: 0, side: 'w', at: -1.1, hood: 'gable' }, { box: 0, side: 'w', at: 1.1, hood: 'gable' }, { box: 1, side: 'e', at: 2 }], path: [-1369.2, 657.33] },
  { n: 152, kind: 'cabin', x: -1360.72, z: 692.33, yaw: 0.5 * DEG, ground: g(7.23, 7.4), up: 0.45, dress: d(11, 6, 4, 5), boxes: [box([-4.95, 4.95, -3.05, 3.05], 2, 4.9, 6.45, 'x'), box([-7.95, -4.95, -3.05, 3.05], 1, 2.4, 3.9, 'x')], porches: [{ at: [-1.2, 4.95, -4.75, -3.05], on: 's', roof: 'shed', low: 2.3, high: 2.85, steps: 'n', step: 0.4 }], doors: [{ box: 0, side: 'n', at: 0.4, kind: 'planks' }], chimney: [5.25, 0], path: [-1369.2, 684.6] },
  { n: 108, kind: 'farmhouse', x: -1357.53, z: 708.96, yaw: 0.5 * DEG, ground: g(7.52, 7.87), up: 0.5, dress: d(14, 4, 0, 3), boxes: [two(TALL, 'z'), box([-3.95, 5.95, 3.65, 7.95], 1, 2.45, 3.75, 'x')], porches: [{ at: [-6.2, -4.45, -3.65, 3.65], on: 'e', roof: 'shed', low: 2.35, high: 2.95, steps: 'w', step: 0.8 }], doors: [{ box: 0, side: 'w', at: 0.8, kind: 'half' }, { box: 1, side: 's', at: 1 }], chimney: [1.5, -1.6], path: [-1369.2, 709.8] },
  // along the street to the south, and behind it
  { n: 141, kind: 'split', x: -1251, z: 660.5, yaw: 0, ground: g(8.02, 8.33), up: 0.3, dress: d(13, 3, 0, 4, { low: 0 }), boxes: [two(TALL, 'z'), box([-4.15, 5.95, -7.95, -3.65], 1, 2.45, 3.75, 'x')], doors: [{ box: 1, side: 'e', at: -6, hood: 'shed' }, { box: 0, side: 'e', at: 0.3, wide: 4.4 }, { box: 0, side: 'w', at: 1.5, kind: 'glass' }], path: [-1231.2, 654.5] },
  { n: 91, kind: 'mobile', x: -1251.38, z: 688, yaw: 0, ground: g(7.87, 8.02), up: 0.7, dress: d(3, 5, 0, 4), boxes: [box([-4, 4, -6.6, 6.6], 1, 2.35, 3.2, 'z')], porches: [{ at: [4, 6.2, -0.4, 2.8], on: 'w', roof: 'flat', low: 2.3, high: 2.4, steps: 'e', step: 1.2 }], doors: [{ box: 0, side: 'e', at: 1.2 }, { box: 0, side: 'w', at: -2 }], path: [-1231.2, 689.2] },
  { n: 187, kind: 'farmhouse', x: -1249.54, z: 715.28, yaw: 0.5 * DEG, ground: g(7.93, 8.13), up: 0.5, dress: d(6, 0, 2, 0, { gable: 10 }), boxes: [two(TALL, 'z'), box([-4.45, 5.95, 3.65, 8.05], 1, 2.45, 3.7, 'n')], porches: [{ at: [4.45, 6.3, -3.65, 3.65], on: 'w', roof: 'shed', low: 2.4, high: 3, steps: 'e', step: -0.6 }], doors: [{ box: 0, side: 'e', at: -0.6, kind: 'half' }, { box: 1, side: 's', at: 2 }], path: [-1231.2, 714.6] },
  { n: 148, kind: 'mobile', x: -1244.86, z: 744.71, yaw: -3 * DEG, ground: g(7.93, 8.21), up: 0.65, dress: d(8, 4, 5, 1), boxes: [box([-4.05, 4.05, -6.2, 6.2], 1, 2.4, 3.3, 'z')], porches: [{ at: [-7.2, -4.05, -3.6, 1.6], on: 'e', roof: 'flat', low: 2.3, high: 2.4, steps: 'w', step: -1, rail: false }], doors: [{ box: 0, side: 'e', at: -3.2, hood: 'shed' }, { box: 0, side: 'w', at: -1 }], path: [-1231, 741] },
  { n: 227, kind: 'cottage', x: -1261.01, z: 761.28, yaw: -0.5 * DEG, ground: g(7.59, 7.81), up: 0.45, dress: d(3, 2, 0, 3), boxes: [box([-5, 5, -4, 4], 1, 2.75, 4.5, 'x')], doors: [{ box: 0, side: 'n', at: -0.9, hood: 'gable' }, { box: 0, side: 's', at: 2, kind: 'half' }], chimney: [1.8, 0.5], path: [-1261.8, 751] },
  { n: 28, kind: 'cabin', x: -1238.12, z: 767.25, yaw: 0, ground: g(7.56, 7.8), up: 0.45, dress: d(9, 7, 4, 1), boxes: [box([-4.05, 4.05, -4, 4], 1, 2.9, 5, 'z')], porches: [{ at: [-4.05, 4.05, -5.8, -4], on: 's', roof: 'shed', low: 2.3, high: 2.85, steps: 'n', step: 0 }], doors: [{ box: 0, side: 'n', at: 0, kind: 'planks' }], chimney: [-4.35, 1], path: [-1238.1, 756.5] },
  // north of the street
  { n: 272, kind: 'ranch', x: -1259.55, z: 598.06, yaw: -0.5 * DEG, ground: g(7.53, 7.83), up: 0.3, dress: d(13, 1, 3, 1, { low: 1 }), boxes: [box([-10.05, 10.05, -4.65, 4.65], 1, 2.45, 4.05, 'x'), box([-10.05, -2.15, 4.65, 16.15], 1, 2.45, 3.85, 'z')], porches: [{ at: [-2.15, 5.4, 4.65, 6.5], on: 'n', roof: 'shed', low: 2.25, high: 2.6, steps: 's', step: 1.3, rail: false }], doors: [{ box: 0, side: 's', at: 1.3, kind: 'half' }, { box: 1, side: 's', at: -6.1, wide: 4.8 }, { box: 0, side: 'n', at: 4, kind: 'glass' }], chimney: [7.2, 0.4], path: [-1258.2, 628.4] },
  { n: 176, kind: 'cottage', x: -1293.71, z: 594.98, yaw: 0.5 * DEG, ground: g(7.63, 7.79), up: 0.4, dress: d(1, 1, 2, 5), boxes: [box([-3.15, 3.15, -5.65, 5.65], 1, 2.5, 4.4, 'z')], porches: [{ at: [-1.5, 1.5, 5.65, 7.1], on: 'n', roof: 'gable', low: 2.3, high: 2.3, steps: 's', step: 0, rail: false }], doors: [{ box: 0, side: 's', at: 0, kind: 'half' }, { box: 0, side: 'n', at: 1 }], chimney: [0.9, -2], path: [-1293.6, 616] },
  { n: 299, kind: 'workshop', x: -1350, z: 590, yaw: -2 * DEG, ground: g(7.1, 7.35), up: 0.12, dress: d(16, 5, 5, 5), boxes: [box([0, 12, -7.2, 2.5], 1, 3.1, 4.6, 's'), box([-18.2, 11.4, 2.5, 7.3], 1, 3.5, 4.5, 'n'), box([1.5, 6.5, 7.3, 11], 1, 2.5, 3.1, 'n')], doors: [{ box: 1, side: 's', at: -3, kind: 'planks' }, { box: 1, side: 's', at: -10, wide: 3.6, high: 2.9 }, { box: 0, side: 'n', at: 6, wide: 4, high: 2.7 }], path: [-1353, 606] },
  { n: 138, kind: 'workshop', x: -1332.15, z: 593.64, yaw: -16.5 * DEG, ground: g(7.24, 7.41), up: 0.1, dress: d(17, 5, 5, 5), boxes: [box([-2, 2, -5.7, 5.7], 1, 2.9, 3.6, 'e')], doors: [{ box: 0, side: 'e', at: 2, kind: 'planks' }, { box: 0, side: 'e', at: -2.5, wide: 3, high: 2.5 }] },
  { n: 107, kind: 'mobile', x: -1367.2, z: 504, yaw: 0, ground: g(6.73, 6.86), up: 0.6, dress: d(16, 5, 0, 0), boxes: [box([-1.85, 1.85, -6.3, 6.3], 1, 2.3, 2.7, 'z')], doors: [{ box: 0, side: 'e', at: 1.5, hood: 'shed' }, { box: 0, side: 'w', at: -3 }] },
  // the strip mall: three shops under one roof, with a walk along their front
  { n: 264, kind: 'strip', x: -1347.55, z: 479.8, yaw: 1 * DEG, ground: g(6.72, 7.05), up: 0.15, dress: d(18, 7, 4, 1), boxes: [box([-12.45, 12.45, -4.9, 7.15], 1, 3.2, 7.1, 'x', [-12.45, 12.45, -7.15, 7.15])], doors: [{ box: 0, side: 'n', at: 0, kind: 'glass' }, { box: 0, side: 'n', at: -8.3, kind: 'glass' }, { box: 0, side: 'n', at: 8.3, kind: 'glass' }, { box: 0, side: 's', at: -4 }, { box: 0, side: 's', at: 5 }] },
  // the self storage
  ...([
    // number, middle, half as wide as long (x, z), top of the walls and of the roof, on which side its first door is, and the units that stand open
    [86, -1355.95, 513.6, 2.7, 18.1, 2.75, 3.7, 'e', [-7.5]], [286, -1340.19, 513.3, 5, 18.1, 2.75, 4.4, 'w', [4.5]], [68, -1320.53, 513.06, 3.5, 17.9, 4, 5.3, 'e', [-11]], [43, -1304.63, 512.83, 4.5, 18.1, 2.6, 4.2, 'w', []], [8, -1288.78, 512.6, 3.5, 18.1, 2.65, 3.9, 'e', [1.5, 13.5]], [56, -1273.05, 512.37, 3.7, 17.9, 4, 5.4, 'w', [7]],
    [52, -1292.54, 559.84, 4.2, 20.8, 4.4, 5.9, 'e', [-8]], [85, -1273.48, 552.21, 3.7, 12, 2.6, 3.9, 'e', [4.5]], [137, -1258.23, 551.97, 3.7, 12, 2.6, 3.9, 'w', []], [154, -1243.88, 553.25, 2.6, 13.5, 2.7, 3.7, 'w', [-4.5]], [222, -1260.02, 576.28, 19.5, 4.2, 2.5, 4, 'n', [-7.5, 10.5]],
  ] as const).map(([n, x, z, w, e, top, peak, side, open]): Home => ({ n, kind: 'storage', x, z, yaw: n === 222 || n === 154 ? 0 : 1 * DEG, ground: g(6.78, 6.9), up: 0.06, dress: d(19, 5, n % 3, 0), boxes: [box([-w, w, -e, e], 1, top, peak, w > e ? 'x' : 'z')], doors: [{ box: 0, side, at: -1.5 }], units: open.map((at) => ({ side, at })) })),
];
/** The gas station with the burger place under the same roof, by the highway. The ground falls away behind it, so it stands on a high foot there. */
export const STATION: Home = { n: 99, kind: 'station', x: -1003.9, z: 508.35, yaw: 2.5 * DEG, ground: [11.94, 13.72], up: 0.1, dress: d(0, 7, 4, 1), boxes: [box([-9.8, 9.8, -6.65, 6.65], 1, 3.1, 4.7, 'x', [-10.5, 10.5, -7.3, 7.3])], doors: [{ box: 0, side: 'n', at: 5, kind: 'glass' }, { box: 0, side: 'n', at: -4.6, kind: 'glass' }, { box: 0, side: 'w', at: -3.6 }] };

/** How wide a unit's door is and one unit, and how far one can go in. */
export const UNIT = { door: 2.5, every: 3, tall: 2.15, deep: 2.2 } as const;
/** The middles of the units along a wall that runs from `a` to `b`: as many as fit, the same distance from both ends. */
export function unitsAlong(a: number, b: number): number[] { const n = Math.floor((b - a - 0.4) / UNIT.every), from = (a + b) / 2 - ((n - 1) * UNIT.every) / 2; return Array.from({ length: n }, (_, i) => from + i * UNIT.every); }
/** The unit nearest to a spot along that wall. */
export const unitAt = (a: number, b: number, at: number) => unitsAlong(a, b).reduce((p, q) => (Math.abs(q - at) < Math.abs(p - at) ? q : p));

/** Along the wall on that side: from, to, and where it stands. */
export const wallOf = ([x0, x1, z0, z1]: Rect, side: Way) => (side === 'n' ? { a: x0, b: x1, at: z0 } : side === 's' ? { a: x0, b: x1, at: z1 } : side === 'w' ? { a: z0, b: z1, at: x0 } : { a: z0, b: z1, at: x1 });
/** A spot in its own frame: so far along that side, and so far out from it. */
export function off(r: Rect, side: Way, along: number, out: number): [number, number] { const { at } = wallOf(r, side); return side === 'n' ? [along, at - out] : side === 's' ? [along, at + out] : side === 'w' ? [at - out, along] : [at + out, along]; }
/** What is open to the sky or to the street: a unit's inside, as a piece cut out of its building. */
const cut = (h: Home): Rect[] => (h.units ?? []).map(({ side, at }) => { const r = h.boxes[0].at, { a, b } = wallOf(r, side), m = unitAt(a, b, at), [p, q] = [off(r, side, m - UNIT.door / 2, 1), off(r, side, m + UNIT.door / 2, -UNIT.deep)]; return [Math.min(p[0], q[0]), Math.max(p[0], q[0]), Math.min(p[1], q[1]), Math.max(p[1], q[1])]; });

/** One outline round all of these, without what is cut out. */
export function outlineOf(rects: readonly Rect[], less: readonly Rect[] = []): [number, number][] {
  const all = [...rects, ...less], of = (i: number) => [...new Set(all.flatMap((r) => [r[i], r[i + 1]]))].sort((p, q) => p - q), xs = of(0), zs = of(2), within = (l: readonly Rect[], x: number, z: number) => l.some((r) => x > r[0] && x < r[1] && z > r[2] && z < r[3]);
  const full = (i: number, j: number) => { if (i < 0 || j < 0 || i >= xs.length - 1 || j >= zs.length - 1) return false; const x = (xs[i] + xs[i + 1]) / 2, z = (zs[j] + zs[j + 1]) / 2; return within(rects, x, z) && !within(less, x, z); };
  const next = new Map<string, [number, number][]>(), edge = (a: [number, number], b: [number, number]) => { const k = a.join(); next.set(k, [...(next.get(k) ?? []), b]); };
  for (let j = 0; j < zs.length - 1; j++) for (let i = 0; i < xs.length - 1; i++) if (full(i, j)) { if (!full(i, j - 1)) edge([i, j], [i + 1, j]); if (!full(i + 1, j)) edge([i + 1, j], [i + 1, j + 1]); if (!full(i, j + 1)) edge([i + 1, j + 1], [i, j + 1]); if (!full(i - 1, j)) edge([i, j + 1], [i, j]); }
  const loops: [number, number][][] = []; for (const k of [...next.keys()]) { const loop: [number, number][] = []; let at = k; while (next.get(at)?.length) { const to = next.get(at)!.pop()!; loop.push(to); at = to.join(); } if (loop.length) loops.push(loop); }
  const wide = (l: [number, number][]) => Math.abs(l.reduce((s, [i, j], k) => { const [m, n] = l[(k + 1) % l.length]; return s + xs[i] * zs[n] - xs[m] * zs[j]; }, 0)), l = loops.sort((a, b) => wide(b) - wide(a))[0];
  return l.filter(([i, j], k) => { const [a, b] = l[(k + l.length - 1) % l.length], [c, e] = l[(k + 1) % l.length]; return !((a === i && i === c) || (b === j && j === e)); }).map(([i, j]) => [xs[i], zs[j]]);
}

/** The plot of a building, moved to where it really stands. Everything about it that hangs on its number stays. */
export function settled(h: Home, was: Plot): Plot {
  const p = wound(outlineOf(h.boxes.map((b) => b.at), cut(h)).map(([x, z]) => spotOf(h, x, z))), sides = sidesOf(p), f = h.doors[0], r = h.boxes[f.box].at, at = h.kind === 'storage' ? unitAt(wallOf(r, f.side).a, wallOf(r, f.side).b, f.at) : f.at, [u, v] = off(r, f.side, at, 0), d_ = spotOf(h, u, v);
  let front = 0, door = 0, best = Infinity; sides.forEach((s, i) => { const t = (d_.x - s.a.x) * s.ux + (d_.z - s.a.z) * s.uz, far = Math.hypot(s.a.x + s.ux * t - d_.x, s.a.z + s.uz * t - d_.z) + Math.max(0, 0.3 - t, t - s.L + 0.3) * 5; if (far < best) { best = far; front = i; door = t; } });
  const b = h.boxes[0], floor = h.ground[1] + h.up, tall = Math.max(...h.boxes.map((o) => o.top)); return { ...was, p, sides, front, door, blind: [], size: Math.abs(p.reduce((s, a, i) => { const c = p[(i + 1) % p.length]; return s + a.x * c.z - c.x * a.z; }, 0)) / 2, floor, floors: b.floors, storey: b.top / b.floors, top: floor + tall, low: h.ground[0] - 0.6, measured: true, roof: 'gable', roofPeak: floor + Math.max(...h.boxes.map((o) => o.peak)), home: h };
}
/** Where one stands in front of the front door, down on the ground: past the porch and its steps. */
export function stepOff(h: Home): Pt { const f = h.doors[0], r = h.boxes[f.box].at, { at } = wallOf(r, f.side), p = h.porches?.find((o) => wallOf(o.at, f.side).at !== at && f.at > wallOf(o.at, f.side).a - 0.1 && f.at < wallOf(o.at, f.side).b + 0.1 && Math.abs(wallOf(o.at, BACK[f.side]).at - at) < 0.1); const [u, v] = p ? off(p.at, p.steps, p.step, 0.3) : off(r, f.side, f.at, 0.25); return spotOf(h, u, v); }
export const BACK: Record<Way, Way> = { n: 's', s: 'n', e: 'w', w: 'e' };
