/** The deer and boar in the bed of the El Cajon, as dead weight: where each one comes down, and what they lie against. Pure rules, no drawing. In the car's own metres, like `bed.ts`. */
import { Heap, JOINTS, N, type Put, type Solid } from '../animals/limp';
import { SIDE, big, heightOf, placeOf, tallOf, type Game, type Stowed } from './bed';
import { BED } from './car';

/** Half the width between the sides (m). */
const HALF = 0.755, LAST = JOINTS.length;
/** The wheels stand up into the bed on both sides: from here out, up to here, and this far along (m). */
const WELL = { x: 0.565, top: 0.86, z0: -1.72, z1: -0.88 };
type Block = { x0: number; x1: number; z0: number; z1: number; top: number };
const blocks = (all: readonly Stowed[]): Block[] => all.filter((s) => SIDE.includes(s.at)).map((s) => { const { x, z } = placeOf(s.at); return { x0: x - 0.175, x1: x + 0.175, z0: z - 0.285, z1: z + 0.285, top: BED.floor + heightOf(all, s.at) + tallOf(s) }; });
/** The floor, the cab, the sides and the tailgate, and whatever else stands in the bed. A leg may hang out over a side. */
export function bedSolid(all: readonly Stowed[]): Solid {
  const boxes = blocks(all);
  return (p, i, r) => {
    let hit = false;
    if (p[i + 1] < BED.floor + r) { p[i + 1] = BED.floor + r; hit = true; }
    if (p[i + 2] > BED.cab - r) { p[i + 2] = BED.cab - r; hit = true; }
    const up = BED.rim + r - p[i + 1]; // over the top edge it is free, and lower than that nothing gets out
    if (up > 0) {
      const x = Math.abs(p[i]) - (HALF - r); if (x > 0) { if (up < x && up < 0.06) p[i + 1] += up; else p[i] -= Math.sign(p[i]) * x; hit = true; }
      const z = BED.gate + 0.11 + r - p[i + 2]; if (z > 0) { if (up < z && up < 0.06) p[i + 1] += up; else p[i + 2] += z; hit = true; }
    }
    { const x = Math.abs(p[i]) + r - WELL.x, t = WELL.top + r - p[i + 1], z = Math.min(p[i + 2] + r - WELL.z0, WELL.z1 + r - p[i + 2]); if (x > 0 && t > 0 && z > 0 && Math.abs(p[i]) < HALF) { hit = true; if (t < x) p[i + 1] += t; else if (z < x) p[i + 2] += p[i + 2] < (WELL.z0 + WELL.z1) / 2 ? -z : z; else p[i] -= Math.sign(p[i]) * x; } }
    for (const b of boxes) {
      const l = p[i] - (b.x0 - r), h = b.x1 + r - p[i], n = p[i + 2] - (b.z0 - r), f = b.z1 + r - p[i + 2], t = b.top + r - p[i + 1]; if (l <= 0 || h <= 0 || n <= 0 || f <= 0 || t <= 0) continue;
      const m = Math.min(l, t, h > 0.2 ? 9 : h, n, f); hit = true; if (m === t) p[i + 1] += t; else if (m === l) p[i] -= l; else if (m === h) p[i] += h; else if (m === n) p[i + 2] -= n; else p[i + 2] += f;
    }
    return hit;
  };
}
/** Where each of the four comes down: across (-1 to 1 between what is on both sides), along (m), which way its nose points, and which side it falls on. Two next to each other, back to the sides and legs to the middle, and the others on those, each a little turned: nobody lays them down neatly. */
const DOWN = [[-0.52, 0.02, 0.05, 1], [0.55, -0.05, Math.PI - 0.12, 1], [-0.08, 0.1, 0.34, -1], [0.16, -0.12, Math.PI + 0.42, 1]] as const;
const MIDDLE = (BED.cab + BED.gate) / 2;
export class Bedload {
  readonly heap: Heap; private keys: string[] = []; private boxes = ''; private around: Solid = () => false;
  constructor() { this.heap = new Heap((p, i, r) => this.around(p, i, r)); }
  /** The bed holds this now. `live`: the last one laid on it comes down while you watch, and a box shoves aside what lies there; otherwise all of it lies there already. */
  set(all: readonly Stowed[], live: boolean): void {
    const deer = all.filter(big).sort((a, b) => a.at - b.at).map((s) => (s as { game: Game }).game), boxes = JSON.stringify(blocks(all)), keys = deer.map((g) => JSON.stringify(g)), { heap } = this, same = keys.slice(0, this.keys.length).every((k, i) => k === this.keys[i]) && this.keys.length - keys.length < 2;
    if (!live || !same) heap.clear(); else if (keys.length < this.keys.length) heap.pop();
    if (boxes !== this.boxes) { this.around = bedSolid(all); this.boxes = boxes; heap.wake(); }
    this.keys = keys; const wide = blocks(all).length ? 0.19 : HALF;
    for (let i = heap.count; i < deer.length; i++) { heap.add(this.put(deer[i], i, wide)); if (!live || !same) heap.settle(); }
  }
  private put(g: Game, i: number, right: number): Put {
    const [across, along, yaw, side] = DOWN[i % DOWN.length], x = (right - HALF) / 2 + across * ((right + HALF) / 2), z = MIDDLE + along; let y = BED.floor + 0.3; const { p } = this.heap;
    for (let q = 0; q < p.length; q += 3) if (Math.abs(p[q] - x) < 0.4 && !/^horn|^tine|^crown/.test(JOINTS[(q / 3) % N])) y = Math.max(y, p[q + 1] + 0.34);
    // its back to the side it lies nearest to
    return { kind: g.kind === 'boar' ? 'boar' : 'deer', size: g.size, horns: g.kind === 'deer' && g.buck, x, y, z, yaw, roll: (Math.PI / 2) * side * (Math.cos(yaw) > 0 === x < 0 ? 1 : -1) * 0.94 };
  }
  /** Round things to look at or to run into: middle and thickness (m). */
  *balls(): Generator<readonly [number, number, number, number]> { const { heap } = this; for (let b = 0; b < heap.count; b++) for (let j = 0; j < LAST; j++) if (!/^horn|^tine/.test(JOINTS[j])) yield [...heap.at(b, JOINTS[j]), heap.thick(b, JOINTS[j])]; }
}
