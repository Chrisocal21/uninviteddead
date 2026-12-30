/** Draws old tires (`tires.ts` says how they lie) with the real ones of the pack, into the town's own meshes: nothing extra to draw. */
import { look, type Pair, type V } from './fronts';
import type { Pack } from './things';
import type { Lain } from './tires';

const RUBBER = look('plain', 0.03, 0.03, 0.031, 0.95), ROUND = 14;

/** `at`: where the heap is in the frame both kits are in, and how it is turned there. `light`: how pale the sun has made them. */
export function layTires({ shell, trim }: Pair, laid: readonly Lain[], pack: Pack, light = 1, at = { x: 0, z: 0, yaw: 0 }) {
  const c = Math.cos(at.yaw), s = Math.sin(at.yaw);
  for (const t of laid) {
    const x = at.x + t.x * c + t.z * s, z = at.z - t.x * s + t.z * c;
    (t.thing === 'wheel' ? shell : trim).thing(pack(t.thing), x, t.y, z, at.yaw + t.yaw, 1, [light, light, light], 0.92, t.lean);
    if (t.thing !== 'tires') continue;
    // fine work casts no shadow. A plain drum inside the stack does it for a hundredth of the cost, hidden in the rubber, and from far off it is all there is
    const edge = (i: number, y: number): V => { const a = (i / ROUND) * Math.PI * 2; return [x + Math.cos(a) * 0.31, y, z - Math.sin(a) * 0.31]; };
    for (let i = 0; i < ROUND; i++) shell.face([edge(i, 0.03), edge(i + 1, 0.03), edge(i + 1, 0.77), edge(i, 0.77)], RUBBER);
  }
}
