import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { alongRoad } from '../src/land/valley/generate/places';
import { gradeStreets } from '../src/land/valley/generate/streets';
import { sampleHeight } from '../src/land/valley/generate/shape';
import { unpack } from '../src/land/valley/real';
import { AREA as CONCRETE } from '../src/world/concrete';
import { AREA as ROCKPORT } from '../src/world/rockport';
import { isCar, laneWidth, parkedPose } from '../src/world/clutter';
import { roundCorners, street } from '../src/world/plots';
import { DECK_TOP } from '../src/land/valley/types';
import { curbRise, walkOutline, walkSections } from '../src/land/valley/walkway';
import { sdPolygon } from '../src/land/valley/geom';

it('ends concrete square to the path and lowers curbs at driveways and path ends', () => {
  const outline = walkOutline(walkSections([{ x: 0, z: 0 }, { x: 10, z: 0 }]), 0.9);
  expect(sdPolygon({ x: -0.15, z: 0 }, outline)).toBeCloseTo(0.15);
  expect(sdPolygon({ x: 0.15, z: 0 }, outline)).toBeCloseTo(-0.15);
  const lots = [[{ x: 4, z: -2 }, { x: 6, z: -2 }, { x: 6, z: 2 }, { x: 4, z: 2 }]];
  expect(curbRise({ x: 0, z: 0 }, 0, 10, lots)).toBe(0);
  expect(curbRise({ x: 3, z: 0 }, 3, 10, lots)).toBeGreaterThan(0);
  expect(curbRise({ x: 5, z: 0 }, 5, 10, lots)).toBe(0);
  expect(curbRise({ x: 8, z: 0 }, 8, 10, lots)).toBeCloseTo(0.15);
});

it('runs a sidewalk round a street corner into the next one, with the curb on the street side', () => {
  const roads = [{ name: 'a', kind: 'paved' as const, half: 3, paint: 1, points: [{ x: -40, z: 0 }, { x: 40, z: 0 }] }, { name: 'b', kind: 'paved' as const, half: 3, paint: 1, points: [{ x: 0, z: 0 }, { x: 0, z: 40 }] }];
  const line = (n: number, at: (k: number) => { x: number; z: number }) => Array.from({ length: n }, (_, k) => at(k));
  const make = () => [{ half: 0.9, sidewalk: true as const, curbSide: 1 as const, points: line(10, (k) => ({ x: 23 - k * 1.8, z: 3.9 })) }, { half: 0.9, sidewalk: true as const, curbSide: -1 as const, points: line(10, (k) => ({ x: 3.9, z: 23 - k * 1.8 })) }];
  const walks: Parameters<typeof roundCorners>[0] = make(); roundCorners(walks, roads, []);
  expect(walks.length).toBe(1); const [w] = walks; expect(w.tar?.length).toBe(1);
  for (const p of w.points) expect(street(p, roads).d).toBeGreaterThan(0.7);
  for (let i = 1; i < w.points.length; i++) expect(Math.hypot(w.points[i].x - w.points[i - 1].x, w.points[i].z - w.points[i - 1].z)).toBeLessThan(2);
  const [s] = walkSections(w.points), curb = { x: s.p.x + s.nx * w.half * w.curbSide!, z: s.p.z + s.nz * w.half * w.curbSide! }; expect(street(curb, roads).d).toBeLessThan(0.1);
  const shut: Parameters<typeof roundCorners>[0] = make(); roundCorners(shut, roads, [[{ x: 2, z: 2 }, { x: 5.5, z: 2 }, { x: 5.5, z: 5.5 }, { x: 2, z: 5.5 }]]); expect(shut.length).toBe(2); // not through a building
});

const decode = (base: string, name: string) => Uint8Array.from(gunzipSync(readFileSync(new URL(`../public${base}${name}.dat`, import.meta.url))));

describe.each([['Concrete', CONCRETE], ['Rockport', ROCKPORT]] as const)('%s street layout', (_, { layout, clutter, bridges, plots: every, open, kit, first }) => {
  const plots = every.slice(0, first?.plots); // this reads the fine square in the middle; what stands on the land round it is in ring.test.ts
  it('uses roof survey elevations on closed buildings and preserves the authored interiors', () => {
    const fitted = plots.filter((p) => p.roofPeak !== undefined);
    expect(fitted.length).toBeGreaterThan(plots.length * 0.4);
    for (const p of fitted) {
      expect(p.top).toBeGreaterThanOrEqual(p.floor + 2.4 - 1e-6);
      expect(p.roofPeak!).toBeGreaterThanOrEqual(p.top);
    }
    // the survey leaves these alone: any peak they have was traced with the building
    // the fire hall has the ridge we gave it, like the real one, and not one from the survey
    const hall = open.find((o) => o.plan === 'fire')?.plot; if (hall !== undefined) { expect(every[hall].roofPeak! - every[hall].top).toBeCloseTo(2.1); expect(every[hall].top - every[hall].floor).toBeCloseTo(4.9); }
    for (const i of [...open.map((o) => o.plot), ...kit]) if (i !== hall && !every[i].measured) expect(every[i].roofPeak).toBeUndefined();
  });
  it('reduces cross-slope on the survey and keeps the bridge approaches at deck height', () => {
    const base = layout.real!.base, grid = 2049, size = 1600, mapGrid = 1025;
    const h = unpack(decode(base, 'land').buffer, grid, 0.02, -100);
    const raw = { grid, size, h, cell: size / (grid - 1) }, graded = { ...raw, h: h.slice() };
    const water = decode(base, 'water').subarray(0, mapGrid * mapGrid);
    gradeStreets(graded, layout, { mapGrid, kind: water, level: new Float32Array(0), flow: new Float32Array(0) });
    // no building gets the ground through its floor, or a new cliff at its door
    for (const p of plots) {
      const xs = p.p.map((v) => v.x), zs = p.p.map((v) => v.z);
      for (let x = Math.min(...xs); x <= Math.max(...xs); x += 1.2) for (let z = Math.min(...zs); z <= Math.max(...zs); z += 1.2) if (sdPolygon({ x, z }, p.p) < -0.4) expect(sampleHeight(graded, x, z)).toBeLessThan(p.floor);
      const s = p.sides[p.front], door = { x: s.a.x + s.ux * p.door, z: s.a.z + s.uz * p.door };
      expect(Math.abs(sampleHeight(graded, door.x, door.z) - sampleHeight(raw, door.x, door.z))).toBeLessThan(0.75);
    }
    // the hills stay the surveyed ones
    let moved = 0; for (let c = 0; c < h.length; c++) if (Math.abs(graded.h[c] - h[c]) > 1.5) moved++;
    expect(moved / h.length).toBeLessThan(0.002);
    const dry = (x: number, z: number) => !water[Math.round((z + 800) / 1600 * 1024) * 1025 + Math.round((x + 800) / 1600 * 1024)];
    const roads = layout.roads!;
    const slopes = roads.filter((r) => r.kind === 'paved').flatMap((r) => {
      const line = alongRoad(r, 5);
      return line.slice(2, -2).flatMap((p, j) => {
        const a = line[j + 1], b = line[j + 3], dx = b.x - a.x, dz = b.z - a.z, off = (r.half - 0.9) / Math.hypot(dx, dz);
        const x = p.x - dz * off, z = p.z + dx * off, u = p.x + dz * off, v = p.z - dx * off;
        if (Math.abs(x) >= 798 || Math.abs(z) >= 798 || !dry(x, z) || !dry(u, v)) return [];
        return [{ before: Math.abs(sampleHeight(raw, x, z) - sampleHeight(raw, u, v)), after: Math.abs(sampleHeight(graded, x, z) - sampleHeight(graded, u, v)) }];
      });
    });
    const avg = (k: 'before' | 'after') => slopes.reduce((sum, p) => sum + p[k], 0) / slopes.length;
    expect(avg('after')).toBeLessThan(avg('before') * 0.45);
    for (const { a, b } of bridges) for (const p of [a, b]) expect(Math.abs(sampleHeight(graded, p.x, p.z) - p.y)).toBeLessThan(0.18);
    for (const end of layout.bridgeEnds!) for (const across of [-end.half + 0.65, 0, end.half - 0.65]) {
      const out = 0.25, x = end.x + end.nx * out - end.nz * across, z = end.z + end.nz * out + end.nx * across;
      expect(Math.abs(sampleHeight(graded, x, z) - (end.y + DECK_TOP + end.pitch * out))).toBeLessThan(0.12);
    }

    /* the ones on the new land, on its own ground: ring.test.ts */ const sidewalks = layout.walks!.slice(0, first?.walks).filter((w) => w.sidewalk).flatMap((w) => w.points.slice(1, -1));
    const above = sidewalks.flatMap((p) => {
      const { d, at, road } = street(p, roads);
      if (d < 0.55 || d > 1.2 || road.kind !== 'paved' || !dry(p.x, p.z)) return [];
      const t = (road.half - 0.55) / (d + road.half), x = at.x + (p.x - at.x) * t, z = at.z + (p.z - at.z) * t;
      return [sampleHeight(graded, p.x, p.z) - sampleHeight(graded, x, z)];
    });
    expect(above.length).toBeGreaterThan(50);
    expect(above.filter((h) => h > 0.05).length / above.length).toBeGreaterThan(0.75);
  });

  it('keeps parked cars outside the passing lanes and settles their tyres on a grade', () => {
    const roads = layout.roads!;
    const cars = clutter.items.filter((i) => isCar(i.kind) && !i.line); // the line out of town stands in one lane: queue.test.ts
    expect(cars.length).toBeGreaterThan(5);
    for (const car of cars) {
      for (const p of car.points) {
        const { d, road } = street(p, roads);
        expect(d + road.half).toBeGreaterThanOrEqual(Math.min(road.half, laneWidth(road)) - 0.05);
      }
      const pitch = 0.08, roll = -0.03;
      const pose = parkedPose(car, (x, z) => {
        const c = Math.cos(car.yaw), s = Math.sin(car.yaw), dx = x - car.x, dz = z - car.z;
        return 12 + pitch * (dx * c - dz * s) + roll * (dx * s + dz * c);
      });
      expect(pose.y).toBeCloseTo(12);
      expect(pose.pitch).toBeCloseTo(pitch);
      expect(pose.roll).toBeCloseTo(roll);
    }
  });
});
