/** The camp chests: how the lid swings up, and how what is left inside lies there. Pure rules, no drawing (`campsite.ts` draws it). */
import { item, type ItemId, type Stack } from '../loot/loot';

/** How far back the lid leans when it is open (radians), and how long it takes to get there (s). */
export const LID = { open: 1.85, takes: 0.62 };
/** The lid's angle, `t` seconds after somebody lifts it: up, then a small bounce against its hinges. */
export function lidAt(t: number): number {
  if (t <= 0) return 0;
  const k = Math.min(1, t / LID.takes); if (k < 1) return LID.open * k * k * (3 - 2 * k);
  const after = t - LID.takes; return LID.open - 0.09 * Math.exp(-after * 7) * Math.abs(Math.sin(after * 13));
}

/** The room inside (m): along the front, front to back, and how high its floor is. */
export const ROOM = { long: 0.72, deep: 0.4, floor: 0.036, high: 0.29 };
/** How long each thing really is (m), by its longest side, where its kind is not close enough. */
const LONG: Partial<Record<ItemId, number>> = { fertilizer: 0.4, hatchet: 0.38, stoneaxe: 0.4, pickaxe: 0.45, fireaxe: 0.71, bat: 0.7, wrench: 0.4, crowbar: 0.58, hammer: 0.32, knife: 0.3, hunting: 0.27, stone: 0.2, water: 0.21, beans: 0.11, soda: 0.12, beer: 0.12, jerky: 0.15, candy: 0.13, crackers: 0.2, kit: 0.24, pills: 0.09, bandage: 0.1, cap: 0.24, gloves: 0.22, boots: 0.29, revolver: 0.24, target: 0.26, fish: 0.35, raw: 0.16, cooked: 0.18, tomato: 0.08, onion: 0.08, potato: 0.1, carrot: 0.19, corn: 0.2, lettuce: 0.13, strawberry: 0.1, berries: 0.1, generator: 0.6, gas: 0.45, gascan: 0.45, slottedBarrels: 0.3, longHandle: 0.5, muffler: 0.13, longMag: 0.17, pump: 0.7, rifle: 0.7, whetstone: 0.15, dotSight: 0.05, brake: 0.05 };
const KINDS: Partial<Record<ReturnType<typeof item>['kind'], number>> = { seeds: 0.12, ammo: 0.11, food: 0.14, water: 0.15, medic: 0.14, clothes: 0.32, melee: 0.35, handgun: 0.24, mod: 0.1 };
export const longOf = (id: ItemId): number => LONG[id] ?? KINDS[item(id).kind] ?? 0.2;
/** What there is to see of it: every can and bottle, up to three, but one box of rounds. */
export const shown = ({ id, n }: Stack): number => (['food', 'water', 'medic', 'crop'].includes(item(id).kind) ? Math.min(3, n) : Math.min(1, n));

export type Size = { x: number; y: number; z: number };
/** `x`, `z`: from the middle of the chest. */
export type Laid = { x: number; y: number; z: number };
/** Lays things of these sizes side by side, row by row from the back, and starts again on top when the floor is full. */
export function layOut(sizes: Size[], gap = 0.018): Laid[] {
  let x = 0, z = 0, y = 0, row = 0, tall = 0;
  return sizes.map((s) => {
    if (x > 0 && x + s.x > ROOM.long) { x = 0; z += row + gap; row = 0; }
    if (z > 0 && z + s.z > ROOM.deep) { x = z = row = 0; y += tall; tall = 0; }
    const at = { x: x + s.x / 2 - ROOM.long / 2, y: ROOM.floor + y, z: z + s.z / 2 - ROOM.deep / 2 };
    x += s.x + gap; row = Math.max(row, s.z); tall = Math.max(tall, s.y); return at;
  });
}
