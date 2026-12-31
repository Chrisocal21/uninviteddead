/** Lays a piece of real land from somewhere else over the map: to look at a place before the map reaches that far. Ours. */
import type { Over } from './types';

/** How high such a piece is at a spot of the map (bilinear), or null outside it. */
export function overAt(o: Over, h: ArrayLike<number>, x: number, z: number): number | null {
  const u = (x - o.x) / o.step, v = (z - o.z) / o.step; if (u < 0 || v < 0 || u > o.across - 1 || v > o.down - 1) return null;
  const i = Math.min(o.across - 2, Math.floor(u)), j = Math.min(o.down - 2, Math.floor(v)), a = u - i, b = v - j, c = j * o.across + i;
  return o.lift + (h[c] * (1 - a) + h[c + 1] * a) * (1 - b) + (h[c + o.across] * (1 - a) + h[c + o.across + 1] * a) * b;
}
/** Changes the heights of a square map (`grid` samples across `size` metres) where the piece lies. */
export function layOver(land: Float32Array, grid: number, size: number, o: Over, h: ArrayLike<number>) {
  const cell = size / (grid - 1), half = size / 2, wide = (o.across - 1) * o.step, deep = (o.down - 1) * o.step, at = (v: number) => Math.min(grid - 1, Math.max(0, Math.round((v + half) / cell)));
  for (let j = at(o.z); j <= at(o.z + deep); j++) for (let i = at(o.x); i <= at(o.x + wide); i++) {
    const x = i * cell - half, z = j * cell - half, y = overAt(o, h, x, z); if (y === null) continue;
    const t = Math.min(1, Math.max(0, Math.min(x - o.x, o.x + wide - x, z - o.z, o.z + deep - z) / o.soft)), w = t * t * (3 - 2 * t), c = j * grid + i; land[c] += (y - land[c]) * w;
  }
}
