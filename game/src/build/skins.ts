/** What walls, floors and roofs are made of. The town's houses and whatever you build pick from this one list, so they belong on the same street. A save names them by their place in the list: new ones go at the end. */
import type { Layer, Look } from '../world/kit';

type Tint = [number, number, number];
export const look = (layer: Layer, r = 1, g = r, b = r, rough = 0.92): Look => ({ layer, tint: [r, g, b], rough });
/** What it is at heart: that decides what it costs and how it breaks. */
export type Sort = 'wood' | 'stone' | 'metal';
/**
 * `raw`: its color when nobody painted it. `brushed`: the photo it has under paint, and how much of the paint shows, if paint needs a lighter one. `inside`: the room sees plaster, if nothing else was chosen, and not the same boards.
 * `corners`: it has a board down each corner. `frame`: nothing covers its studs on the inside. `tough`: how much it takes, against wood.
 */
export type Skin = { name: string; layer: Layer; raw: Tint; brushed: [Layer, number]; inside: boolean; corners: boolean; frame: boolean; sort: Sort; tough: number };
const skin = (name: string, layer: Layer, raw: Tint, more: Partial<Skin> = {}): Skin => ({ name, layer, raw, brushed: [layer, 1], inside: true, corners: true, frame: false, sort: 'wood', tough: 1, ...more });
export const WALLS: readonly Skin[] = [
  skin('Siding', 'siding', [0.95, 0.93, 0.88]), skin('Rough planks', 'planks', [0.8, 0.72, 0.62], { inside: false, frame: true, brushed: ['boards', 0.86] }), skin('Timber', 'wood', [0.8, 0.74, 0.66], { inside: false, tough: 1.3 }), skin('Painted boards', 'boards', [0.12, 0.2, 0.145], { brushed: ['boards', 0.86] }),
  skin('Brick', 'brick', [1, 0.95, 0.9], { corners: false, sort: 'stone', tough: 1.9, brushed: ['paintbrick', 0.86] }), skin('Concrete', 'concrete', [0.95, 0.9, 0.82], { corners: false, sort: 'stone', tough: 2.4, brushed: ['stucco', 0.8] }),
  skin('Sheet metal', 'tin', [0.95, 0.95, 0.95], { inside: false, frame: true, sort: 'metal', tough: 1.5, brushed: ['seam', 0.8] }), skin('Plaster', 'plain', [0.36, 0.33, 0.25], { corners: false, tough: 0.8, brushed: ['plain', 0.72] }),
  skin('Cedar shingles', 'shakes', [1, 0.94, 0.84]), skin('Painted brick', 'paintbrick', [0.58, 0.55, 0.49], { corners: false, sort: 'stone', tough: 1.9, brushed: ['paintbrick', 0.86] }), skin('Cinder block', 'block', [0.4, 0.39, 0.36], { inside: false, corners: false, sort: 'stone', tough: 1.7, brushed: ['block', 0.83] }),
  skin('Stone', 'stone', [0.92, 0.88, 0.8], { corners: false, sort: 'stone', tough: 2.1 }), skin('Stucco', 'stucco', [0.56, 0.49, 0.38], { corners: false, sort: 'stone', tough: 1.5, brushed: ['stucco', 0.84] }), skin('Ribbed steel', 'seam', [0.24, 0.29, 0.3], { inside: false, frame: true, sort: 'metal', tough: 1.8, brushed: ['seam', 0.85] }),
  skin('Wood panel', 'panel', [1.5, 1.4, 1.25], { inside: false, corners: false }), skin('Plywood', 'plywood', [0.92, 0.86, 0.76], { inside: false, frame: true, corners: false, tough: 0.8 }),
];
/** The first is no paint at all. */
export const PAINTS: { name: string; tint: Tint | null }[] = [
  { name: 'No paint', tint: null }, { name: 'White', tint: [0.95, 0.93, 0.88] }, { name: 'Sage', tint: [0.62, 0.7, 0.6] }, { name: 'Blue', tint: [0.55, 0.63, 0.7] }, { name: 'Tan', tint: [0.82, 0.71, 0.54] },
  { name: 'Grey', tint: [0.62, 0.62, 0.6] }, { name: 'Barn red', tint: [0.6, 0.36, 0.3] }, { name: 'Dark', tint: [0.34, 0.32, 0.3] },
  { name: 'Cream', tint: [0.9, 0.8, 0.58] }, { name: 'Mustard', tint: [0.68, 0.5, 0.2] }, { name: 'Forest', tint: [0.17, 0.28, 0.2] }, { name: 'Teal', tint: [0.24, 0.42, 0.41] }, { name: 'Navy', tint: [0.14, 0.2, 0.32] }, { name: 'Rust', tint: [0.55, 0.26, 0.13] }, { name: 'Rose', tint: [0.7, 0.47, 0.42] }, { name: 'Charcoal', tint: [0.13, 0.13, 0.135] },
];
const under = (paint: number, [layer, much]: [Layer, number]): Look | null => { const t = PAINTS[paint]?.tint; return t ? look(layer, t[0] * much, t[1] * much, t[2] * much) : null; };
export const wallLook = (mat: number, paint: number): Look => { const m = WALLS[mat] ?? WALLS[0]; return under(paint, m.brushed) ?? look(m.layer, ...m.raw); };
/** What the town's houses are made of, as [wall, paint]. */
export const HOUSE_SKINS: [number, number][] = [[0, 1], [0, 2], [0, 3], [0, 4], [0, 5], [0, 6], [1, 0], [2, 0], [3, 0]];

/** Anything laid flat or sloping. */
export type Cover = { name: string; look: Look; sort: Sort; tough: number };
const cover = (name: string, l: Look, sort: Sort = 'wood', tough = 1): Cover => ({ name, look: l, sort, tough });
export const COVERS: readonly Cover[] = [
  cover('Black shingles', look('shingles', 0.78)), cover('Brown shingles', look('shingles', 1, 0.8, 0.62)), cover('Wood shakes', look('shingle', 0.9)), cover('Slate', look('house_roof', 0.85), 'stone', 1.6), cover('Green shingles', look('shingles', 0.62, 0.86, 0.68)), cover('Sheet metal', look('tin', 0.85), 'metal', 1.5),
  cover('Cedar shakes', look('shakes', 1, 0.92, 0.8)), cover('Red metal', look('seam', 0.34, 0.105, 0.08, 0.6), 'metal', 1.6), cover('Green metal', look('seam', 0.1, 0.19, 0.14, 0.6), 'metal', 1.6), cover('Tar paper', look('bitumen', 0.85), 'wood', 0.8),
];
/** The town's houses have one of the first so many. */
export const TOWN_COVERS = 6;
export const FLOORS: readonly Cover[] = [
  cover('Floorboards', look('floor', 0.8)), cover('Pale boards', look('plywood', 0.62)), cover('Concrete', look('concrete', 0.62), 'stone', 1.6),
  cover('Old planks', look('planks', 1.1, 0.9, 0.68)), cover('Checkered tile', look('checker', 1.05, 1.05, 1.05, 0.5), 'stone', 1.2), cover('White tile', look('tile', 0.62, 0.6, 0.54, 0.4), 'stone', 1.2), cover('Linoleum', look('lino', 1.05)),
  cover('Green carpet', look('carpet', 0.24, 0.3, 0.24)), cover('Red carpet', look('carpet', 0.36, 0.08, 0.07)), cover('Tan carpet', look('carpet', 0.44, 0.37, 0.26)), cover('Stone', look('stone', 0.85), 'stone', 2), cover('Brick', look('brick', 0.95, 0.9, 0.84), 'stone', 1.8), cover('Steel plate', look('steel', 0.24, 0.25, 0.25, 0.5), 'metal', 1.7),
];
/** Railings and posts. */
export const BEAMS: readonly Cover[] = [cover('Rough wood', look('plywood', 0.72, 0.57, 0.4)), cover('Planed wood', look('house_trim', 0.95)), cover('Dark wood', look('panel', 1.05, 0.95, 0.85)), cover('Steel', look('steel', 0.4, 0.4, 0.38, 0.5), 'metal', 1.6)];
export const beamLook = (mat: number, paint: number): Look => under(paint, ['paint', 1]) ?? (BEAMS[mat] ?? BEAMS[0]).look;
export const PLASTER = look('plain', 0.36, 0.33, 0.25);

/** What the room sees of a wall. The first is whatever the wall is made of. The rest are the walls of the town's own rooms (`world/finishes.ts`). */
export const LININGS: readonly { name: string; look: Look | null }[] = [
  { name: 'As it comes', look: null }, { name: 'White plaster', look: look('plain', 0.76, 0.74, 0.67) }, { name: 'Warm plaster', look: look('plain', 0.74, 0.58, 0.4) }, { name: 'Green plaster', look: look('plain', 0.5, 0.62, 0.5) }, { name: 'Blue plaster', look: look('plain', 0.42, 0.52, 0.6) },
  { name: 'Striped paper', look: look('paper1', 1.35) }, { name: 'Leaf paper', look: look('paper2', 1.5) }, { name: 'Flower paper', look: look('paper3', 1.7) }, { name: 'Wood panel', look: look('panel', 1.6, 1.5, 1.35) }, { name: 'White boards', look: look('boards', 0.86, 0.84, 0.76) },
  { name: 'White tile', look: look('tile', 0.84, 0.84, 0.78, 0.35) }, { name: 'Green tile', look: look('tile', 0.5, 0.74, 0.66, 0.35) }, { name: 'Brick', look: look('brick', 0.95, 0.88, 0.8) },
];
