/** Draws old tires (`tires.ts` says how they lie) with the real ones of the pack, into the town's own meshes: nothing extra to draw. */
import { look, type Pair, type V } from './fronts';
import { loadThings, type Shapes } from './things';
import type { Lain } from './tires';

const RUBBER = look('plain', 0.03, 0.03, 0.031, 0.95), ROUND = 14;
/** The town is put up in one go, so their shapes have to be here before it. */
let ready: Shapes | null = null;
export const loadTires = async () => { ready = await loadThings(); };

/** `light`: how pale the sun has made them. The heap's middle is where both kits are now. */
export function layTires({ shell, trim }: Pair, laid: readonly Lain[], light = 1, shapes = ready!) {
  for (const t of laid) {
    (t.thing === 'wheel' ? shell : trim).thing(shapes(t.thing), t.x, t.y, t.z, t.yaw, 1, [light, light, light], 0.92, t.lean);
    if (t.thing !== 'tires') continue;
    // fine work casts no shadow. A plain drum inside the stack does it for a hundredth of the cost, hidden in the rubber, and from far off it is all there is
    const edge = (i: number, y: number): V => { const a = (i / ROUND) * Math.PI * 2; return [t.x + Math.cos(a) * 0.31, y, t.z - Math.sin(a) * 0.31]; };
    for (let i = 0; i < ROUND; i++) shell.face([edge(i, 0.03), edge(i + 1, 0.03), edge(i + 1, 0.77), edge(i, 0.77)], RUBBER);
  }
}
