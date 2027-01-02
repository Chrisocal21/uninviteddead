/** The bed of a camp: a tent for two, one tarp on the ground and one over it, with both sleeping bags inside (Chris, Jan 1, 2027). And how well you sleep where. Pure rules, no drawing. */
import { furn, spotAt, type Placed } from '../build/furnish';
import { rollBy, type Roll } from './bedroll';
import { REST } from './numbers';

/** How far each sleeping bag lies from the middle (m), and how near one has to be to fill a place. */
const BESIDE = 0.47, FILLED = 0.6;
/** Where the two of them lie: along the tent, heads at the back. */
export const bagsIn = (t: Pick<Placed, 'x' | 'y' | 'z' | 'yaw'>): Roll[] => [-BESIDE, BESIDE].map((u) => ({ ...spotAt(t, u, 0), y: t.y + 0.04, yaw: t.yaw }));
export const freeIn = (t: Placed, rolls: readonly Roll[]): Roll[] => bagsIn(t).filter((b) => !rolls.some((r) => Math.hypot(r.x - b.x, r.z - b.z) < FILLED && Math.abs(r.y - b.y) < 0.8));
/** The tent you stand at, or in. */
export function tentBy(things: readonly Placed[], at: { x: number; y: number; z: number }, reach = 2.2): Placed | null {
  let best: Placed | null = null, near = reach; for (const t of things) { const d = Math.hypot(t.x - at.x, t.z - at.z); if (t.id === 'tent' && d < near && Math.abs(t.y - at.y) < 1.5) { near = d; best = t; } } return best;
}
/** What holds you up when you walk into it: its two sides, where the canvas comes down. */
export const sidesOf = (t: Placed) => { const q = furn('tent'); return [-1, 1].map((s) => ({ points: ([[0.86, q.z0], [1, q.z0], [1, q.z1], [0.86, q.z1]] as const).map(([k, v]) => spotAt(t, s * k * q.x1, v)), y0: t.y, y1: t.y + 0.5, wire: true as const })); };

/** What you sleep on. */
export type On = keyof typeof REST;
/** `bed`: a real one is beside you. Else whatever lies under you, and if nothing does, the ground. */
export const sleepsOn = (rolls: Roll[], at: { x: number; y: number; z: number }, bed: boolean, /** The bedroll of a camp in town. */ camps = false): On => { const r = rollBy(rolls, at); return r ? (r.bag ? 'bag' : 'roll') : bed ? 'bed' : camps ? 'roll' : 'ground'; };
/** How much of the red is left in the morning. */
export const redLeft = (on: On) => 1 - REST[on];
export const SAID: Record<On, string> = { bed: '', bag: 'A night in your own sleeping bag. You are well rested, but a real bed is better', roll: 'A night on a makeshift bed. You are only half rested', ground: 'A night on the bare ground. You are hardly rested at all' };

/** A place to wake up at: a bed you slept in, or your tent. */
export type Wake = { x: number; y: number; z: number; yaw: number; on: On };
/** So many are remembered, and nearer than this (m) it is the same one. */
export const WAKES = 12, SAME = 3;
/** You slept here. The last one comes first. */
export const sleptAt = (all: readonly Wake[], w: Wake): Wake[] => [w, ...all.filter((o) => Math.hypot(o.x - w.x, o.z - w.z) > SAME || Math.abs(o.y - w.y) > 2)].slice(0, WAKES);
