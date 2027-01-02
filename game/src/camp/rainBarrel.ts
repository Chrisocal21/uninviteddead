/** The rain barrel: an empty drum, cut open and set up under the sky. It fills only when it rains, and what is in it is safe to drink. Pure rules, no drawing (`rainBarrelView.ts` draws it). */
import type { Placed } from '../build/furnish';
import { STALLS } from '../world/market';
import { RAIN } from './numbers';

export type Stands = 'eaves' | 'open' | 'inside';
/** How many bottles so many hours of rain bring. `falls`: how hard it rains, 0 to 1. Off a roof much more runs together than what falls into it. */
export const runsIn = (hours: number, falls: number, at: Stands) => (at === 'inside' ? 0 : (Math.max(0, hours) * Math.min(1, Math.max(0, falls)) * RAIN.holds * (at === 'eaves' ? 1 : RAIN.open)) / RAIN.hours);
/** How many it holds: more once it is sealed. */
export const holdsNow = (b: Pick<Placed, 'tight'>) => (b.tight ? RAIN.holds : RAIN.leaky);
export const fills = (b: Pick<Placed, 'rain' | 'tight'>, more: number) => { b.rain = Math.min(holdsNow(b), (b.rain ?? 0) + more); };
/** Whole bottles in it. */
export const bottlesIn = (b: Pick<Placed, 'rain'>) => Math.floor((b.rain ?? 0) + 1e-6);
/** Takes so many out, or what there is. */
export function dips(b: Pick<Placed, 'rain'>, n: number): number { const got = Math.min(n, bottlesIn(b)); b.rain = Math.max(0, (b.rain ?? 0) - got); return got; }
export const gauge = (b: Pick<Placed, 'rain' | 'tight'>, at: Stands): string => {
  const n = bottlesIn(b), dry = at === 'inside' ? 'No rain gets in here' : at === 'open' ? 'It fills when it rains, and much faster at the edge of a roof' : 'It fills when it rains';
  return n ? `${n} of ${holdsNow(b)} bottles${b.tight ? '' : '. It leaks higher up: pitch would seal it'}${at === 'inside' ? `. ${dry}` : ''}` : `It is empty. ${dry}`;
};

type At = { x: number; z: number; yaw: number };
const behind = (s: At, u: number): At => ({ x: s.x + u * Math.cos(s.yaw) - 2.6 * Math.sin(s.yaw), z: s.z - u * Math.sin(s.yaw) - 2.6 * Math.cos(s.yaw), yaw: u });
/** Where empty ones were left: at the swap meet, by the wrecks behind the self storage, and behind the gas station. `n`: how many of these spots get one, the first with room. */
export const LEFT_AT: readonly { where: string; n: number; spots: readonly At[] }[] = [
  { where: 'swap meet', n: 3, spots: STALLS.flatMap((s) => [behind(s, 1.5), behind(s, -1.5)]).filter((_, i) => i % 5 < 2) },
  { where: 'self storage', n: 2, spots: [[-1319.5, 559.5], [-1327, 561.5], [-1341, 556], [-1308.5, 556], [-1349, 556], [-1332, 549.5], [-1306, 563]].map(([x, z]) => ({ x, z, yaw: x % 6 })) },
  { where: 'gas station', n: 2, spots: [[-1000.5, 516.9], [-999.6, 517.3], [-1006, 516.8], [-1008.5, 517.2], [-995, 517.4], [-1012, 517.5]].map(([x, z]) => ({ x, z, yaw: x % 6 })) },
];
/** `free`: there is room for one, on open ground. */
export const emptyOnes = (free: (x: number, z: number) => boolean): At[] => LEFT_AT.flatMap(({ n, spots }) => { const out: At[] = []; for (const s of spots) if (out.length < n && out.every((o) => Math.hypot(o.x - s.x, o.z - s.z) > 0.7) && free(s.x, s.z)) out.push(s); return out; });
