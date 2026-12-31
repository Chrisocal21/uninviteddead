/** A branch the wind brought down: it lies on the ground on its own twigs, mossy on top and long without a leaf. */
import { v3 } from '../../util/vec';
import { between } from '../../util/rng';
import type { BranchSpec } from '../species';
import type { PlantMesh } from '../generator';
import { MeshBuilder, tube } from '../mesh';
import { growLimb, sprout } from './limbs';

/** A branch, close by; further off than the props' near edge there is nothing to see of it, and nothing is drawn. About `length` m long. It lies along x with its middle at the origin. */
export function buildBranch(s: BranchSpec, rng: () => number, length: number): [PlantMesh, PlantMesh] {
  const thick = s.radius * between(rng, 0.85, 1.15), stem = growLimb(rng, v3(-length / 2, thick * 1.15, 0), v3(1, 0.07, between(rng, -0.12, 0.12)), length, thick, 0, 2, -0.05, 8);
  const forks = sprout(rng, stem, length, { count: 7, lengthFrac: 0.46, angle: 46, gravity: -0.1, maxSegs: 4, azimuth: 34, from: 0.22 }, 2), twigs = forks.flatMap((f) => sprout(rng, f, length * 0.5, { count: 4, lengthFrac: 0.5, angle: 42, gravity: 0, maxSegs: 2, azimuth: 50, from: 0.3 }, 3));
  const lod = (all: typeof forks, sides: (level: number) => number) => {
    const mb = new MeshBuilder(); mb.begin('bark');
    for (const l of all) tube(mb, l.pts, l.rad.map((r, i) => (l === stem ? Math.max(r, thick * 0.3) : Math.max(r, 0.006 + 0.004 * (1 - i / l.rad.length)))), sides(l.level), l.level, (p) => [0, Math.min(1, 0.55 + p.y * 1.4)], () => 0, l === stem ? { start: true } : {});
    return mb.build();
  };
  return [lod([stem, ...forks, ...twigs], (k) => [7, 4, 3][Math.min(2, k)]), new MeshBuilder().build()];
}
