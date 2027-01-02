/** Storage boxes: what one takes to make, where it can stand, and what is written on it. Pure rules, no drawing (`boxesView.ts` draws them). */
import type { Pt } from '../land/valley/types';
import { Pack, type Stack } from '../loot/loot';
import type { Ground } from './bedroll';

export const BOX_NEEDS = { plank: 4, nails: 8 } as const;
/** How many places one has, how many boxes you can have in one town, and how long a label can be. */
export const BOX_PLACES = 24, MANY = 32, LETTERS = 20;
/** How big it is (m): along its front, front to back, and how high with the lid shut. */
export const SIZE = { long: 0.8, deep: 0.49, high: 0.36 };
/** `yaw`: its front looks that way (sin, cos). */
export type Box = { x: number; y: number; z: number; yaw: number; label: string; pack: Pack; /** Don't pull: a crafting table takes nothing out of it. */ shut?: true };
export type KeptBox = Omit<Box, 'pack'> & { stacks: Stack[] };

/** What you typed, as it goes on the box: one line, no stray spaces, not too long. */
export const written = (text: string) => Array.from(text.replace(/[\p{C}\s]+/gu, ' ').trim()).slice(0, LETTERS).join('').trim();
export const called = (b: { label?: string; name?: string }) => b.label || b.name || 'Storage box';
/** A spot on the map: `u` along its front, `v` out in front of it. */
const on = (b: { x: number; z: number; yaw: number }, u: number, v: number): Pt => ({ x: b.x + u * Math.cos(b.yaw) + v * Math.sin(b.yaw), z: b.z - u * Math.sin(b.yaw) + v * Math.cos(b.yaw) });
export const outline = (b: { x: number; z: number; yaw: number }, spare = 0): Pt[] => ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as const).map(([u, v]) => on(b, u * (SIZE.long / 2 + spare), v * (SIZE.deep / 2 + spare)));

/** Where it would stand in front of somebody, its front to them, or why it cannot. `others`: middles of whatever it must keep clear of, and by how much. */
export function stand(at: { x: number; z: number; yaw: number }, boxes: Box[], others: { x: number; z: number; r: number }[], g: Ground): Omit<Box, 'label' | 'pack'> | string {
  if (boxes.length >= MANY) return `You have ${MANY} boxes here already`;
  const spot = { x: at.x - Math.sin(at.yaw) * 1.1, z: at.z - Math.cos(at.yaw) * 1.1, yaw: at.yaw }, feet = [...outline(spot), spot], y = feet.map((p) => g.floorAt(p.x, p.z));
  if (feet.some((p) => g.wet(p.x, p.z))) return 'It would get wet there';
  if (feet.some((p) => g.blocked(p.x, p.z, 0.04))) return 'No room for a box here. Face a clear bit of floor';
  if (others.some((o) => Math.hypot(o.x - spot.x, o.z - spot.z) < o.r)) return 'Too close to your camp things';
  if (Math.max(...y) - Math.min(...y) > 0.3) return 'The ground is too steep here';
  return { ...spot, y: g.floorAt(spot.x, spot.z) };
}
/** The one somebody is standing at and looks at: what they look past belongs to whatever is behind it. */
export function boxBy(boxes: Box[], at: { x: number; y: number; z: number; yaw: number }, reach = 1.5): Box | null {
  let best: Box | null = null, near = reach;
  for (const b of boxes) {
    const x = b.x - at.x, z = b.z - at.z, far = Math.hypot(x, z), sin = Math.sin(at.yaw), cos = Math.cos(at.yaw); if (Math.abs(b.y - at.y) > 1.2) continue;
    if (far < near && (far < 0.2 || (-sin * x - cos * z > 0 && Math.abs(cos * x - sin * z) < SIZE.long / 2 + 0.1))) { near = far; best = b; }
  }
  return best;
}

export const keepBoxes = (boxes: Box[]): KeptBox[] => boxes.map(({ pack, ...b }) => ({ ...b, stacks: pack.stacks }));
/** Anything that no longer fits is left out. */
export const boxesOf = (kept: KeptBox[] = []): Box[] => kept.map(({ stacks, ...b }) => { const pack = new Pack(BOX_PLACES); for (const s of stacks) pack.add(s); return { ...b, pack }; });
