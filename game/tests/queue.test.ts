import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { afterEach, describe, expect, it } from 'vitest';
import { sampleHeight, type HeightGrid } from '../src/land/valley/generate/shape';
import { sdPolygon } from '../src/land/valley/geom';
import { unpack } from '../src/land/valley/real';
import { town } from '../src/world/age';
import { MODELS, type ModelName } from '../src/world/cars/models';
import { isCar, solidOf } from '../src/world/clutter';
import { AREA, CLUTTER, CONCRETE, PLOTS } from '../src/world/concrete';
import { Kit } from '../src/world/kit';
import { putLeft } from '../src/world/leftView';
import { street } from '../src/world/plots';
import { FREE, droppedOf, queueOf, clearOf, wayOut, type Dropped } from '../src/world/queue';

const b = gunzipSync(readFileSync('public/assets/map/land.dat'));
const g: HeightGrid = { grid: 2049, size: 1600, cell: 1600 / 2048, h: unpack(b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer, 2049, 0.02, -100) };
const land = (x: number, z: number) => sampleHeight(g, x, z), ROADS = CONCRETE.roads!, line = CLUTTER.items.filter((i) => i.line), rest = CLUTTER.items.filter((i) => !i.line), left = CLUTTER.left!.filter((d): d is Dropped => !('plot' in d));
afterEach(() => { town.age = 1; });

describe('the line of cars', () => {
  it('is long, one behind the other, all of them on their way out', () => {
    expect(line.length).toBeGreaterThanOrEqual(15); const way = wayOut(ROADS);
    line.forEach((c, i) => { expect(isCar(c.kind)).toBe(true); const at = way.reduce((m, p) => (Math.hypot(p.x - c.x, p.z - c.z) < Math.hypot(m.x - c.x, m.z - c.z) ? p : m)); expect(Math.cos(c.yaw) * at.ux - Math.sin(c.yaw) * at.uz).toBeGreaterThan(0.94); if (i) expect(c.x).toBeLessThan(line[i - 1].x); });
  });
  it('comes after everything that was there before, and changes none of it', () => { expect(CLUTTER.items.slice(0, AREA.first!.items).slice(-line.length)).toEqual(line); expect(rest.length).toBe(CLUTTER.items.length - line.length); });
  it('nothing touches anything, and between two cars there is room for you or none at all', () => {
    for (const c of line) { for (const o of [...CLUTTER.items, ...PLOTS.map((q) => ({ points: q.p, x: q.p[0].x, z: q.p[0].z, kind: 'house' }))]) if (o !== c && o.kind !== 'paper' && Math.hypot(o.x - c.x, o.z - c.z) < 60) for (const p of c.points) expect(sdPolygon(p, o.points)).toBeGreaterThan(0.12); }
  });
  it('no two alike in a row', () => { line.forEach((c, i) => { if (i) { expect(c.look!.model).not.toBe(line[i - 1].look!.model); expect(c.look!.color).not.toBe(line[i - 1].look!.color); } expect(c.long).toBe(MODELS[c.look!.model as ModelName].long); }); });
  it('a truck gets past all of it on the asphalt, and so do the dead', () => {
    const solid = line.flatMap((c) => solidOf(c, land)).map((s) => s.points);
    for (const p of wayOut(ROADS).filter((_, i) => i % 2 === 0)) {
      // from the left edge of the road inwards: how much is free
      let free = 0; for (let side = -4.9; side < 5; side += 0.1) { const at = { x: p.x - p.uz * side, z: p.z + p.ux * side }; if (solid.some((s) => sdPolygon(at, s) < 0)) break; free = side + 5; } expect(free).toBeGreaterThan(FREE);
    }
  });
  it('leaves the streets that come out on the highway open', () => { const others = ROADS.filter((r) => r.paint !== 2); for (const c of line) for (const p of c.points) expect(street(p, others).d).toBeGreaterThan(1.4); });
  it('most were searched long ago', () => { const n = line.filter((c) => !c.line!.bare).length; expect(n).toBeGreaterThan(1); expect(n).toBeLessThan(line.length / 2); });
  it('makes room for what stood there in an old save', () => { const c = line[3]; expect(clearOf(c, [{ x: c.x + 1, z: c.z }])).toBe(false); expect(clearOf(c, [{ x: c.x, z: c.z + 9.5 }])).toBe(true); expect(clearOf(rest[0], [rest[0]])).toBe(true); });
});
describe('what they let go of on foot', () => {
  const way = wayOut(ROADS), head = line[line.length - 1], along = (p: { x: number; z: number }) => way.reduce((m, q, i) => (Math.hypot(q.x - p.x, q.z - p.z) < Math.hypot(way[m].x - p.x, way[m].z - p.z) ? i : m), 0) / 2;
  it('lies beyond the first car: the big ones first', () => {
    const cases = left.filter((d) => d.kind !== 'clothes' && along(d) > along(head) + 3).sort((a, c) => along(a) - along(c)), third = Math.floor(cases.length / 3), mean = (l: typeof cases) => l.reduce((s, d) => s + d.long, 0) / l.length; expect(cases.length).toBeGreaterThan(15); expect(mean(cases.slice(0, third))).toBeGreaterThan(mean(cases.slice(-third)) + 0.15);
  });
  it('at least one burst open, with clothes beside it', () => { const open = left.filter((d) => d.open); expect(open.length).toBeGreaterThan(0); for (const o of open) expect(left.some((d) => d.kind === 'clothes' && Math.hypot(d.x - o.x, d.z - o.z) < 3)).toBe(true); });
  it('one sees no suitcase from the inside: every face of a shut one looks away from its middle, and cloth looks up', () => {
    for (const d of left.filter((v) => !v.open)) { const k = new Kit(); putLeft({ shell: k, trim: new Kit() }, d, () => 0); const p: number[][] = []; k.each(0, k.thirds, (t) => p.push([...t])); const mid = [0, 1, 2].map((a) => { const all = p.flatMap((t) => [t[a], t[a + 3], t[a + 6]]); return (Math.min(...all) + Math.max(...all)) / 2; });
      for (const t of p) { const u = [t[3] - t[0], t[4] - t[1], t[5] - t[2]], v = [t[6] - t[0], t[7] - t[1], t[8] - t[2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; if (d.kind === 'clothes') expect(n[1]).toBeGreaterThan(-1e-6); else expect(n[0] * (t[0] - mid[0]) + n[1] * (t[1] - mid[1]) + n[2] * (t[2] - mid[2]), `${d.kind} ${d.seed}`).toBeGreaterThan(-1e-5); } }
  });
  it('lies on the ground, and costs little to draw', () => {
    const pair = { shell: new Kit(), trim: new Kit() }; let low = Infinity, high = -Infinity; for (const d of left) { const from = pair.shell.thirds; putLeft(pair, d, land); pair.shell.each(from, pair.shell.thirds, (t) => { for (let k = 0; k < 9; k += 3) { const h = t[k + 1] - land(t[k], t[k + 2]); low = Math.min(low, h); high = Math.max(high, h); } }); }
    expect(low).toBeGreaterThan(-0.12); expect(high).toBeLessThan(0.9); expect(pair.shell.triangles + pair.trim.triangles).toBeLessThan(12000);
  });
});
it('in 2019 there was no line yet', () => { town.age = 0; expect(queueOf(ROADS, rest)).toEqual([]); expect(droppedOf(ROADS, line, rest)).toEqual([]); });
if (process.env.QUEUE_OUT) it('writes them down', async () => { (await import('node:fs')).writeFileSync(process.env.QUEUE_OUT!, JSON.stringify({ line, left })); });
