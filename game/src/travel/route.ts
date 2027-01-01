import { OURS } from '../world/names';
import type { PlaceId } from '../world/places';
import sr20 from './sr20.json';

export type Point = readonly [x: number, z: number];
const points: Point[] = sr20.points.map(([x, z]) => [x, z]);
const metres = [0];
for (let i = 1; i < points.length; i++) {
  const [x, z] = points[i], [prevX, prevZ] = points[i - 1];
  metres.push(metres[i - 1] + Math.hypot(x - prevX, z - prevZ));
}

export const SR20 = { points, bounds: sr20.bounds, distance: metres.at(-1)!, name: OURS['North Cascades Highway'], shield: 'SR 20', image: '/assets/map/sr20.webp' };
export const tripHash = (from: PlaceId) => `#road-from-${from}`;
export function roadFrom(hash: string, to: PlaceId, arriving: boolean): PlaceId | null {
  const from = to === 'concrete' ? 'rockport' : 'concrete';
  return arriving && hash === tripHash(from) ? from : null;
}

/** Distance along the surveyed centerline is independent of its irregularly spaced vertices. */
export function roadPoint(from: PlaceId, progress: number): Point {
  const p = Math.max(0, Math.min(1, progress));
  const at = (from === 'concrete' ? p : 1 - p) * SR20.distance;
  let lo = 0, hi = metres.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >>> 1;
    if (metres[mid] <= at) lo = mid; else hi = mid;
  }
  const [x, z] = points[lo], [nx, nz] = points[hi];
  const t = (at - metres[lo]) / (metres[hi] - metres[lo]);
  return [x + (nx - x) * t, z + (nz - z) * t];
}
