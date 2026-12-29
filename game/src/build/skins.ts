/** What walls, floors and roofs are made of. The town's houses and whatever you build pick from this one list, so they belong on the same street. */
import type { Layer, Look } from '../world/kit';

type Tint = [number, number, number];
export const look = (layer: Layer, r = 1, g = r, b = r, rough = 0.92): Look => ({ layer, tint: [r, g, b], rough });
/** `raw`: its color when nobody painted it. `inside`: what the room sees, if not the same boards. `corners`: it has a board down each corner. */
export type Skin = { name: string; layer: Layer; raw: Tint; inside: boolean; corners: boolean };
const skin = (name: string, layer: Layer, raw: Tint, inside = true, corners = true): Skin => ({ name, layer, raw, inside, corners });
export const WALLS = [
  skin('Siding', 'siding', [0.95, 0.93, 0.88]), skin('Rough planks', 'planks', [0.8, 0.72, 0.62], false), skin('Timber', 'wood', [0.8, 0.74, 0.66], false), skin('Painted boards', 'green', [0.95, 1, 0.92]),
  skin('Brick', 'brick', [1, 0.95, 0.9], true, false), skin('Concrete', 'concrete', [0.95, 0.9, 0.82], true, false), skin('Sheet metal', 'tin', [0.95, 0.95, 0.95], false), skin('Plaster', 'plain', [0.36, 0.33, 0.25], true, false),
] as const;
/** The first is no paint at all. */
export const PAINTS: { name: string; tint: Tint | null }[] = [
  { name: 'No paint', tint: null }, { name: 'White', tint: [0.95, 0.93, 0.88] }, { name: 'Sage', tint: [0.62, 0.7, 0.6] }, { name: 'Blue', tint: [0.55, 0.63, 0.7] }, { name: 'Tan', tint: [0.82, 0.71, 0.54] },
  { name: 'Grey', tint: [0.62, 0.62, 0.6] }, { name: 'Barn red', tint: [0.6, 0.36, 0.3] }, { name: 'Dark', tint: [0.34, 0.32, 0.3] },
];
export const wallLook = (mat: number, paint: number): Look => { const m = WALLS[mat] ?? WALLS[0]; return look(m.layer, ...(PAINTS[paint]?.tint ?? m.raw)); };
/** What the town's houses are made of, as [wall, paint]. */
export const HOUSE_SKINS: [number, number][] = [[0, 1], [0, 2], [0, 3], [0, 4], [0, 5], [0, 6], [1, 0], [2, 0], [3, 0]];

export const COVERS = [
  { name: 'Black shingles', look: look('asphalt', 0.75) }, { name: 'Brown shingles', look: look('asphalt', 0.9, 0.8, 0.7) }, { name: 'Wood shakes', look: look('shingle', 0.9) },
  { name: 'Slate', look: look('house_roof', 0.85) }, { name: 'Green shingles', look: look('asphalt', 0.65, 0.75, 0.68) }, { name: 'Sheet metal', look: look('tin', 0.85) },
];
export const FLOORS = [{ name: 'Floorboards', look: look('planks', 0.5, 0.4, 0.31) }, { name: 'Pale boards', look: look('wood', 0.72, 0.64, 0.54) }, { name: 'Concrete', look: look('concrete', 0.62) }];
export const PLASTER = look('plain', 0.36, 0.33, 0.25);
