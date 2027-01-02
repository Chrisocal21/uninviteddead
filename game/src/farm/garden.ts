/**
 * Growing food: planter boxes in back yards, seeds, water and picking. Pure rules, no drawing (`gardenView.ts` draws it).
 * Damp soil grows what is in it; dry soil only makes it wait. Nothing dies. From Open Most Days, made much smaller.
 */
import type { Bare } from '../land';
import type { Pt } from '../land/valley/types';
import type { Climb } from '../world/climbs';
import type { PlaceId } from '../world/places';

/** `full`, `ripe`: damp game hours until it is full size, and until it can be picked. `food`: how many you pick. `seeds`: how many packets of its own kind come with it. `again`: damp hours to the next picking, for what keeps bearing. `fiber`: plant fiber from the stalks. */
type Crop = { name: string; full: number; ripe: number; food: number; seeds: number; again?: number; fiber?: number };
export const CROPS = {
  lettuce: { name: 'lettuce', full: 6, ripe: 8, food: 3, seeds: 2 }, carrot: { name: 'carrots', full: 7, ripe: 10, food: 4, seeds: 2 }, onion: { name: 'onions', full: 8, ripe: 11, food: 4, seeds: 2 }, potato: { name: 'potatoes', full: 8, ripe: 12, food: 5, seeds: 2 },
  corn: { name: 'corn', full: 10, ripe: 14, food: 4, seeds: 2 }, strawberry: { name: 'strawberries', full: 8, ripe: 12, food: 3, seeds: 1, again: 7 }, tomato: { name: 'tomatoes', full: 9, ripe: 13, food: 4, seeds: 1, again: 8 },
  // out of the woods: both come up again from the root
  nettle: { name: 'nettles', full: 6, ripe: 9, food: 3, seeds: 1, again: 6, fiber: 1 }, yarrow: { name: 'yarrow', full: 6, ripe: 10, food: 3, seeds: 1, again: 7 },
} as const satisfies Record<string, Crop>;
export type CropId = keyof typeof CROPS;
export const CROP_IDS = Object.keys(CROPS) as CropId[];
/** Game hours a soaked box stays damp, and how dry it is before it can be watered again. A game hour is a real minute. */
export const DAMP = 8, THIRSTY = 0.6, /** How much faster it grows with fertilizer. */ FED = 1.6;

/** What is in a box. */
export type Soil = { /** 0 dry to 1 soaked. */ wet: number; crop: CropId | null; /** Damp hours it has had. */ grown: number; /** Fertilizer was dug in: it grows faster until it is picked. */ fed?: boolean };
export type Bed = Soil & { x: number; z: number; yaw: number; seed: number };
export type Yard = { x: number; z: number; yaw: number; beds: Bed[] };
/** A box's side, the way from one box's middle to the next, and how high its soil and its rim are (m). */
export const BOX = 1, APART = 2.05, SOIL = 0.25, RIM = 0.38;

/** A spot in a yard's own frame, on the map. */
export const inYard = (y: { x: number; z: number; yaw: number }, x: number, z: number): Pt => ({ x: y.x + x * Math.cos(y.yaw) + z * Math.sin(y.yaw), z: y.z - x * Math.sin(y.yaw) + z * Math.cos(y.yaw) });
/** Back yards of three homes you can go into, and what has gone on growing there by itself: what, and how far along (1 is ripe). */
const PLACES: { x: number; z: number; yaw: number; wild: ([CropId, number] | null)[] }[] = [
  { x: 74.6, z: 81.5, yaw: 1.57, wild: [['potato', 1], ['tomato', 0.6], null, null] },
  { x: 80.6, z: 47.2, yaw: 3.09, wild: [null, ['strawberry', 1], null, null] },
  { x: 5.2, z: -57.3, yaw: -1.76, wild: [null, null, ['carrot', 1], null] },
];
/** Only Concrete has any yet. */
export const newYards = (place: PlaceId = 'concrete'): Yard[] => (place === 'concrete' ? PLACES : []).map(({ wild, ...y }, i) => ({
  ...y, beds: wild.map((w, k): Bed => ({ ...inYard(y, (k % 2 ? 0.5 : -0.5) * APART, (k < 2 ? -0.5 : 0.5) * APART), yaw: y.yaw, seed: i * 10 + k + 1, wet: 0, crop: w ? w[0] : null, grown: w ? CROPS[w[0]].ripe * w[1] : 0 })),
}));

const rule = (id: CropId): Crop => CROPS[id];
/** How big the plant is, 0 to 1, and how ripe what is on it is, 0 to 1. */
export const sizeOf = (b: Soil) => (b.crop ? Math.min(1, b.grown / CROPS[b.crop].full) : 0);
export const ripeOf = (b: Soil) => { if (!b.crop) return 0; const { full, ripe } = CROPS[b.crop]; return Math.min(1, Math.max(0, (b.grown - full) / (ripe - full))); };
/** Lets `hours` pass. One long step and many short ones come to the same thing. */
export function pass(b: Soil, hours: number): void {
  if (!(hours > 0)) return;
  if (b.crop) b.grown = Math.min(rule(b.crop).ripe, b.grown + Math.min(hours, b.wet * DAMP) * (b.fed ? FED : 1));
  b.wet = Math.max(0, b.wet - hours / DAMP);
}
/** The one thing there is to do at a box. */
export type Job = 'pick' | 'water' | 'plant' | 'feed' | 'wait';
/** `sack`: you have a bag of fertilizer. */
export const jobAt = (b: Soil, sack = false): Job => (!b.crop ? 'plant' : ripeOf(b) >= 1 ? 'pick' : b.wet < THIRSTY ? 'water' : sack && !b.fed ? 'feed' : 'wait');
export function plant(b: Soil, crop: CropId): boolean { if (b.crop) return false; b.crop = crop; b.grown = 0; b.fed = false; return true; }
export function feed(b: Soil): boolean { if (!b.crop || b.fed) return false; b.fed = true; return true; }
export function water(b: Soil): boolean { if (b.wet >= THIRSTY) return false; b.wet = 1; return true; }
/** Takes what is ripe: how many, and how many packets of its own seed. The box of what bears once is free again. */
export function pick(b: Soil): { crop: CropId; n: number; seeds: number; fiber: number } | null {
  if (!b.crop || ripeOf(b) < 1) return null;
  const crop = b.crop, { food, seeds, again, ripe, fiber = 0 } = rule(crop);
  b.fed = false; if (again === undefined) { b.crop = null; b.grown = 0; } else b.grown = ripe - again;
  return { crop, n: food, seeds, fiber };
}
/** Pulls up what grows there, for a box of your own that you want to have empty. */
export function pull(b: Soil): void { b.crop = null; b.grown = 0; b.fed = false; }
/** A box of your own as it was kept, or an empty and dry one. */
export function soilOf(kept: unknown): Soil {
  const { wet, crop, grown, fed } = (kept && typeof kept === 'object' ? kept : {}) as Record<string, unknown>, num = (v: unknown, most: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(most, Math.max(0, v)) : 0), c = CROP_IDS.find((id) => id === crop) ?? null;
  return { wet: num(wet, 1), crop: c, grown: c ? num(grown, CROPS[c].ripe) : 0, ...(c && fed === true ? { fed: true } : {}) };
}
/** Whole game hours of damp soil still to go. */
export const left = (b: Soil) => (b.crop ? Math.ceil((CROPS[b.crop].ripe - b.grown) / (b.fed ? FED : 1)) : 0);

export const corners = (b: { x: number; z: number; yaw: number }, r = BOX / 2): Pt[] => ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as const).map(([i, j]) => inYard(b, i * r, j * r));
/** Trodden earth under and round each box. */
export const patch = (b: Bed): Bare => { const r = BOX / 2 + 0.35; return { x0: b.x - 1.3, x1: b.x + 1.3, z0: b.z - 1.3, z1: b.z + 1.3, gravel: false, inside: (x, z) => { const c = Math.cos(b.yaw), s = Math.sin(b.yaw), dx = x - b.x, dz = z - b.z; return Math.abs(dx * c - dz * s) < r && Math.abs(dx * s + dz * c) < r; } }; };
/** How high a box's foot is: let in a little, so no corner hangs over a dip. */
export const footOf = (b: { x: number; z: number; yaw: number }, groundAt: (x: number, z: number) => number) => (Math.min(...corners(b).map((p) => groundAt(p.x, p.z))) + groundAt(b.x, b.z)) / 2 - 0.03;
export const bedSolid = (b: Bed, groundAt: (x: number, z: number) => number): Climb & { wood: boolean } => { const y = footOf(b, groundAt); return { points: corners(b), y0: y - 0.1, y1: y + RIM, wood: true }; };
/** The box somebody at (x, z) is standing at and facing. */
export const bedBy = (yards: Yard[], at: { x: number; z: number; yaw: number }, reach = 1.5): Bed | null => facedBox(yards.flatMap((y) => (Math.abs(y.x - at.x) > 5 || Math.abs(y.z - at.z) > 5 ? [] : y.beds)), at, reach);
export function facedBox<B extends Pt>(all: readonly B[], at: { x: number; z: number; yaw: number }, reach = 1.5): B | null {
  let best: B | null = null, most = 0.6;
  for (const b of all) { const x = b.x - at.x, z = b.z - at.z, far = Math.hypot(x, z), facing = far < 0.2 ? 0 : (-Math.sin(at.yaw) * x - Math.cos(at.yaw) * z) / far; if (far < reach && facing > most) { best = b; most = facing; } }
  return best;
}
