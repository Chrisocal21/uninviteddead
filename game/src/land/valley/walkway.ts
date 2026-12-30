/** Cross-sections of a sidewalk or paved path, with square ends and bounded mitres. */
import { sdPolygon } from './geom';
import type { Pt } from './types';

type Section = { p: Pt; nx: number; nz: number; s: number };
const normal = (a: Pt, b: Pt) => {
  const dx = b.x - a.x, dz = b.z - a.z, length = Math.hypot(dx, dz) || 1;
  return { x: -dz / length, z: dx / length };
};

export function walkSections(points: Pt[]): Section[] {
  const line = points.filter((p, i) => !i || Math.hypot(p.x - points[i - 1].x, p.z - points[i - 1].z) > 0.01);
  if (line.length < 2) return [];
  let s = 0;
  return line.map((p, i) => {
    const before = normal(line[Math.max(0, i - 1)], line[Math.max(1, i)]);
    const after = normal(line[Math.min(i, line.length - 2)], line[Math.min(i + 1, line.length - 1)]);
    const half = Math.max(0.66, 1 + before.x * after.x + before.z * after.z);
    if (i) s += Math.hypot(p.x - line[i - 1].x, p.z - line[i - 1].z);
    return { p, nx: (before.x + after.x) / half, nz: (before.z + after.z) / half, s };
  });
}

export const sideAt = ({ p, nx, nz }: Section, offset: number): Pt => ({ x: p.x + nx * offset, z: p.z + nz * offset });

export function walkOutline(sections: Section[], half: number): Pt[] {
  return [...sections.map((s) => sideAt(s, half)), ...sections.toReversed().map((s) => sideAt(s, -half))];
}

/** A 15 cm curb drops over roughly 2 m at path ends and across driveway aprons. */
export function curbRise(at: Pt, along: number, length: number, lots: Pt[][]): number {
  let share = Math.min(1, along / 1.9, (length - along) / 1.9);
  for (const lot of lots) share = Math.min(share, Math.max(0, sdPolygon(at, lot) / 1.9));
  return 0.15 * Math.max(0, share);
}
