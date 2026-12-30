/** Sword ferns: fronds that rise from one crown and arch over. */
import { type Vec3, v3, add, scale, norm } from '../../util/vec';
import { between } from '../../util/rng';
import type { PlantMesh } from '../generator';
import { DEG, UP, MeshBuilder, bough, part, smooth, strip, type Lit } from '../mesh';

/** Both LODs of a fern of `n` fronds about `length` m long. */
export function buildFern(rng: () => number, length: number, n: number): [PlantMesh, PlantMesh] {
  const fronds = Array.from({ length: n }, (_, i) => {
    // the young ones in the middle stand; last year's lie round them
    const old = i / n, az = i * 137.5 * DEG + (rng() - 0.5) * 0.5, l = length * between(rng, 0.78, 1.04) * (1 - 0.12 * old), rise = between(rng, 76, 86) - 34 * old, over = 62 + 40 * old + rng() * 22;
    return { path: bough(v3(0.03 * Math.cos(az), -0.02, 0.03 * Math.sin(az)), az, l, 8, (s) => (rise - over * s ** 1.35) * DEG, (rng() - 0.5) * 0.7, 0.03), l, frond: (i % 3) as 0 | 1 | 2, roll: (rng() - 0.5) * 0.9, az, phase: rng() };
  });
  const lit = (l: number): Lit => (p: Vec3, face) => { const r = Math.hypot(p.x, p.z); return { n: norm(add(add(scale(UP, 0.7), scale(v3(p.x, 0, p.z), 0.5 / Math.max(0.2, r))), scale(face, 0.4))), light: 0.3 + 0.7 * smooth(0.02, 0.62, r / l + 0.4 * p.y) }; };
  const lod = (near: boolean) => {
    const mb = new MeshBuilder();
    for (const [i, f] of fronds.entries()) {
      if (!near && i % 2) continue;
      const side = v3(-Math.sin(f.az), 0, Math.cos(f.az));
      strip(mb, { picture: 'fern', frond: f.frond, path: part(f.path, 0, 1, near ? 5 : 2), up: norm(add(UP, scale(side, f.roll * 0.6))), wide: f.l * (near ? 0.56 : 0.86), sway: [0, 0.035 * f.l], flutter: 0.012, phase: f.phase }, lit(length));
    }
    return mb.build();
  };
  return [lod(true), lod(false)];
}
