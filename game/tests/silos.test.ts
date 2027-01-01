import { afterEach, describe, expect, it } from 'vitest';
import { PLOTS } from '../src/world/concrete';
import { HAS, cut, within, written } from '../src/world/painted';
import { CELLS, DOCK, GALLERY, RUBBLE, RUNS, SILOS, SILOS_ROUND, TOWER, WALL, WORDS, reach, silosGround, silosSolids, silosTops, silosWeeds, wallAt } from '../src/world/silos';
import { town } from '../src/world/age';
import { sdPolygon } from '../src/land/valley/geom';

afterEach(() => { town.age = 1; });
const area = (c: { y0: number; y1: number; l0: number; r0: number; l1: number; r1: number }) => ((c.r0 - c.l0 + c.r1 - c.l1) / 2) * (c.y1 - c.y0);

describe('letters painted on a wall', () => {
  it('has every letter that is written, and each fills its own box from bottom to top', () => {
    for (const w of WORDS) for (const c of w.text) if (c !== ' ') { expect(HAS).toContain(c); const s = written(c, 0, 0.5, 1, 1); expect(Math.min(...s.map((p) => p.y0))).toBeCloseTo(0, 5); expect(Math.max(...s.map((p) => p.y1))).toBeCloseTo(1, 5); for (const p of s) { expect(p.r0).toBeGreaterThanOrEqual(p.l0); expect(p.r1).toBeGreaterThanOrEqual(p.l1); expect(p.y1).toBeGreaterThan(p.y0); } }
  });
  it('has a hole in an O, an opening in a C, and none in a T', () => {
    const at = (c: string, x: number, y: number) => written(c, 0, 0.5, 1, 1).some((s) => within(s, x, y));
    expect(at('O', 0, 0.5)).toBe(false); expect(at('O', 0.3, 0.5)).toBe(true); expect(at('C', 0.3, 0.5)).toBe(false); expect(at('C', -0.3, 0.5)).toBe(true); expect(at('T', 0, 0.5)).toBe(true); expect(at('L', 0.2, 0.6)).toBe(false);
  });
  it('cuts a wall along them without a gap and without anything twice', () => {
    const words = written('CARDTONE', 5, 2, 1.6, 1.4), all = cut(0, 10, 0, 4, words, [1, 3]);
    expect(all.reduce((n, c) => n + area(c), 0)).toBeCloseTo(40, 4);
    for (const c of all) { const x = (c.l0 + c.r0 + c.l1 + c.r1) / 4, y = (c.y0 + c.y1) / 2; expect(all.filter((o) => within(o, x, y)).length).toBe(1); expect(words.some((w) => within(w, x, y))).toBe(c.of.length > 0); }
  });
});

describe('the silos', () => {
  it('stand where the aerial photo shows them, and nothing of them is inside the old map', () => {
    const xs = SILOS_ROUND.map((p) => p.x), zs = SILOS_ROUND.map((p) => p.z);
    expect(Math.max(...xs)).toBeLessThan(-840); expect(Math.min(...xs)).toBeGreaterThan(-902); expect(Math.min(...zs)).toBeGreaterThan(404); expect(Math.max(...zs)).toBeLessThan(424);
    for (const q of PLOTS) for (const p of q.p) expect(sdPolygon(p, SILOS_ROUND)).toBeGreaterThan(5);
  });
  it('are five round cells in one row, as long and as deep as in the photo', () => {
    const xs = WALL.map((p) => p.a.x), zs = WALL.map((p) => p.a.z);
    expect(Math.max(...xs) - Math.min(...xs)).toBeCloseTo(46.1, 1); expect(Math.max(...zs) - Math.min(...zs)).toBeCloseTo(12.5, 1);
    expect(WALL.filter((p) => p.strip).length).toBe(8);
    for (let i = 0; i < WALL.length; i++) { const p = WALL[i], q = WALL[(i + 1) % WALL.length]; expect(Math.hypot(p.b.x - q.a.x, p.b.z - q.a.z)).toBeLessThan(1e-6); expect(q.s === 0 || Math.abs(q.s - p.e) < 1e-9).toBe(true); }
    expect(reach(0)).toBeCloseTo(6.25, 5); expect(reach(4.2)).toBeLessThan(5.1); expect(reach(-24)).toBe(0);
  });
  it('are far higher than anything else in town', () => {
    const highest = Math.max(...PLOTS.map((q) => q.top)); expect(SILOS.y + CELLS.high + GALLERY.high).toBeGreaterThan(50); expect(TOWER.high).toBeGreaterThan(CELLS.high + GALLERY.high + 3); expect(TOWER.high).toBeGreaterThan(2 * Math.max(...PLOTS.map((q) => q.top - q.floor))); expect(highest).toBeGreaterThan(0);
  });
  it('have a wall without a gap, at any age, and not too many pieces', () => {
    for (const age of [0, 0.5, 1]) {
      const all = wallAt(age), of = new Map<number, number>(); for (const c of all) of.set(c.side, (of.get(c.side) ?? 0) + ((c.at[1] - c.at[0] + c.at[2] - c.at[3]) / 2) * (c.y1 - c.y0));
      expect(of.size).toBe(WALL.length); for (const v of of.values()) expect(v).toBeCloseTo(CELLS.high, 3);
      expect(all.length).toBeLessThan(12500); // the light shades off from corner to corner, so the wall is cut evenly and not only along the words
    }
  });
  it('are pale and whole when new, with the words in a strong red', () => {
    const all = wallAt(0), wall = all.filter((c) => !c.paint), red = all.filter((c) => c.paint);
    expect(Math.min(...wall.flatMap((c) => c.tints.map((t) => t[0])))).toBeGreaterThan(0.6); expect(red.length).toBeGreaterThan(100); for (const c of red) expect(c.tints[0][0]).toBeGreaterThan(c.tints[0][1] * 3);
  });
  it('have faded words and dark runs after eighteen years, but can still be read', () => {
    const size = (l: ReturnType<typeof wallAt>) => l.filter((c) => c.paint).reduce((n, c) => n + ((c.at[1] - c.at[0] + c.at[2] - c.at[3]) / 2) * (c.y1 - c.y0) * (WALL[c.side].e - WALL[c.side].s), 0);
    const then = wallAt(0), now = wallAt(1), left = size(now) / size(then); expect(left).toBeGreaterThan(0.75); expect(left).toBeLessThan(0.99);
    expect(Math.min(...now.map((c) => c.tints[0][0]))).toBeLessThan(0.25); expect(RUNS.length).toBeGreaterThan(6); expect(wallAt(1)).toEqual(now);
    const mean = (l: typeof now) => { const p = l.filter((c) => c.paint); return p.reduce((n, c) => n + c.tints[0][1], 0) / p.length; }; expect(mean(now)).toBeGreaterThan(mean(then) * 2);
  });
  it('stop you all the way round, and nothing stands off from the wall', () => {
    const all = silosSolids(), hit = (x: number, z: number, y: number) => all.some((s) => y > s.y0 && y < s.y1 && sdPolygon({ x: SILOS.x + x, z: SILOS.z + z }, s.points) < 0);
    for (const p of WALL) { const x = (p.a.x + p.b.x) / 2, z = (p.a.z + p.b.z) / 2, n = { x: p.na.x + p.nb.x, z: p.na.z + p.nb.z }, l = Math.hypot(n.x, n.z); expect(hit(x - (n.x / l) * 0.3, z - (n.z / l) * 0.3, 21), `${x.toFixed(2)}, ${z.toFixed(2)}`).toBe(true); if (x < TOWER.neck - 1) expect(hit(x + (n.x / l) * 0.35, z + (n.z / l) * 0.35, 21)).toBe(false); }
    expect(hit(25, -3, 21)).toBe(true); expect(hit(0, 0, SILOS.y + CELLS.high + 2)).toBe(true); expect(hit(0, 5, SILOS.y + CELLS.high + 1)).toBe(false);
  });
  it('have a ramp on the town side that is walked up in small steps to the steel door, and nothing solid in the way', () => {
    const all = silosTops(), z = SILOS.z + (DOCK.z0 + DOCK.ramp.z1) / 2, at = (x: number) => Math.max(...all.filter((t) => sdPolygon({ x: SILOS.x + x, z }, t.points) < 0.01).map((t) => t.y1 - SILOS.y), -9);
    expect(at(DOCK.ramp.x1 + 0.2)).toBe(-9); let last: number = DOCK.ramp.low; for (let x = DOCK.ramp.x1 - 0.05; x > DOCK.x0; x -= 0.1) { const y = at(x); expect(y - last, `${x}`).toBeLessThan(0.16); expect(y).toBeGreaterThanOrEqual(last - 1e-9); last = y; } expect(last).toBeCloseTo(DOCK.top, 5);
    const before = { x: SILOS.x + DOCK.door.x, z: SILOS.z + DOCK.frame.z - 0.5 }; for (const t of all.filter((t) => t.y1 > SILOS.y + DOCK.top + 0.1)) expect(sdPolygon(before, t.points)).toBeGreaterThan(0.5);
  });
  it('stand on gravel without grass, with bushes only along its edge, and nothing that broke off lies inside the wall', () => {
    const [g] = silosGround(); for (const p of SILOS_ROUND) expect(g.inside!(p.x, p.z)).toBe(true); for (const t of silosTops()) for (const p of t.points) expect(g.inside!(p.x, p.z)).toBe(true);
    for (const w of silosWeeds()) expect(g.inside!(w.x, w.z), `${w.x - SILOS.x}, ${w.z - SILOS.z}`).toBe(false); for (const r of RUBBLE) expect(Math.abs(r.z) > reach(r.x) + 0.3).toBe(true);
  });
});
