/** An old roadblock on Main Street: concrete barriers and stacked crates, to take cover behind and climb. Pure rules; the town draws it. */
import type { Pt } from '../land/valley/types';
import type { Climb } from './climbs';
import type { Layer } from './kit';

export type Piece = Climb & { layer: Layer; x: number; z: number; yaw: number; long: number; wide: number };
/** Along the road from the first spot towards the second, and to its right (m); then length across the road, width, height, and turn. */
const PIECES: [number, number, number, number, number, number, Layer][] = [
  [13, -2.5, 3, 0.5, 0.85, 0.06, 'concrete'], [13.6, 2.6, 3, 0.5, 0.85, -0.12, 'concrete'],
  [19, -3, 1.2, 1.2, 1.15, 0.2, 'planks'], [20.6, -3.2, 1.3, 1.3, 2.05, -0.1, 'planks'], [20.4, 2.8, 2.4, 1.1, 1.15, 0.1, 'planks'],
];
export function roadblock(a: Pt, b: Pt, groundAt: (x: number, z: number) => number): Piece[] {
  const L = Math.hypot(b.x - a.x, b.z - a.z), ux = (b.x - a.x) / L, uz = (b.z - a.z) / L;
  return PIECES.map(([along, right, long, wide, high, turn, layer]) => {
    const x = a.x + ux * along - uz * right, z = a.z + uz * along + ux * right, yaw = Math.atan2(-ux, -uz) + turn, c = Math.cos(yaw), s = Math.sin(yaw); // the long side runs across the road
    const points = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => ({ x: x + (i * long * c) / 2 + (j * wide * s) / 2, z: z - (i * long * s) / 2 + (j * wide * c) / 2 }));
    return { points, y0: Math.min(...points.map((p) => groundAt(p.x, p.z))) - 0.1, y1: groundAt(x, z) + high, layer, x, z, yaw, long, wide };
  });
}
