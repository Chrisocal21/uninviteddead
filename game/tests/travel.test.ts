import { describe, expect, it } from 'vitest';
import { roadFrom, roadPoint, SR20, tripHash } from '../src/travel/route';
import { GATES, TOWNS } from '../src/world/places';

describe('SR 20 travel map', () => {
  it('meets each town entrance and stays in the mapped corridor', () => {
    for (const place of ['concrete', 'rockport'] as const) {
      const [x, z] = roadPoint(place, 0), [gate] = GATES[place], town = TOWNS[place];
      expect(Math.hypot(x - town.x - gate.x, z - town.z - gate.z)).toBeLessThan(35);
    }
    const [west, north, east, south] = SR20.bounds;
    expect(SR20.points.every(([x, z]) => x > west && x < east && z > north && z < south)).toBe(true);
    expect(SR20.distance).toBeGreaterThan(10500);
    expect(SR20.distance).toBeLessThan(12000);
  });

  it('follows the same road in reverse with no out-of-bounds frame', () => {
    for (let i = 0; i <= 100; i++) {
      const [x, z] = roadPoint('concrete', i / 100);
      const [rx, rz] = roadPoint('rockport', 1 - i / 100);
      expect(rx).toBeCloseTo(x);
      expect(rz).toBeCloseTo(z);
    }
    expect(roadPoint('concrete', -1)).toEqual(roadPoint('concrete', 0));
    expect(roadPoint('rockport', 2)).toEqual(roadPoint('rockport', 1));
  });

  it('shows the trip only on an arrival from the connected town', () => {
    expect(roadFrom(tripHash('concrete'), 'rockport', true)).toBe('concrete');
    expect(roadFrom(tripHash('rockport'), 'concrete', true)).toBe('rockport');
    expect(roadFrom(tripHash('concrete'), 'rockport', false)).toBeNull();
    expect(roadFrom(tripHash('rockport'), 'rockport', true)).toBeNull();
    expect(roadFrom('', 'rockport', true)).toBeNull();
  });
});
