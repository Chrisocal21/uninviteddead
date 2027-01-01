import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { afterEach, describe, expect, it } from 'vitest';
import { sampleHeight, type HeightGrid } from '../src/land/valley/generate/shape';
import { sdPolygon } from '../src/land/valley/geom';
import { unpack } from '../src/land/valley/real';
import { town } from '../src/world/age';
import { yardsOf, type InYard } from '../src/world/backyards';
import { corners } from '../src/world/clutter';
import { AREA, CLUTTER, CONCRETE, KIT, PLOTS } from '../src/world/concrete';
import { Kit } from '../src/world/kit';
import { putLeft } from '../src/world/leftView';
import { along, street } from '../src/world/plots';

const b = gunzipSync(readFileSync('public/assets/map/land.dat'));
const g: HeightGrid = { grid: 2049, size: 1600, cell: 1600 / 2048, h: unpack(b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer, 2049, 0.02, -100) };
const land = (x: number, z: number) => sampleHeight(g, x, z), ROADS = CONCRETE.roads!, YARD = CLUTTER.left!.filter((d): d is InYard => 'plot' in d), box = (d: InYard) => corners(d.x, d.z, d.yaw, d.long, d.wide);
afterEach(() => { town.age = 1; });

describe('what stands in the yards', () => {
  it('there is some of each, and most of it where people tell of themselves', () => {
    expect(YARD.length).toBeGreaterThan(25); expect(YARD.length).toBeLessThan(110); for (const k of ['line', 'bike', 'chair', 'barrow', 'hose', 'grill']) expect(YARD.filter((d) => d.kind === k).length, k).toBeGreaterThan(1);
    const people = PLOTS.slice(0, AREA.first!.plots).map((q, i) => (AREA.years![i].fate === 'people' && q.kind === 'house' && !new Set<number>(KIT).has(i) && Math.abs(q.p[0].x) < 680 ? i : -1)).filter((i) => i >= 0), has = new Set(YARD.map((d) => d.plot)); expect(people.filter((i) => has.has(i)).length).toBeGreaterThan(people.length * 0.7);
  });
  it('none at a house that is kept or can be rebuilt', () => { for (const d of YARD) { expect(AREA.years![d.plot].fate).not.toBe('kept'); expect(new Set<number>(KIT).has(d.plot)).toBe(false); } });
  it('never on the way to a door, in a wall, in a street or in something else', () => {
    for (const d of YARD) for (const p of box(d)) {
      expect(street(p, ROADS).d).toBeGreaterThan(1.3);
      for (const q of PLOTS) if (Math.hypot(q.p[0].x - p.x, q.p[0].z - p.z) < 60) { expect(sdPolygon(p, q.p)).toBeGreaterThan(0.05); const s = q.sides[q.front]; for (let out = 0.2; out < 3; out += 0.4) expect(Math.hypot(along(s, q.door, out).x - p.x, along(s, q.door, out).z - p.z)).toBeGreaterThan(1); }
      for (const o of CLUTTER.items) if (o.kind !== 'paper' && Math.hypot(o.x - p.x, o.z - p.z) < 8) expect(sdPolygon(p, o.points)).toBeGreaterThan(0.3);
    }
  });
  it('never two of a kind side by side', () => { for (const d of YARD) for (const o of YARD) if (o !== d && o.kind === d.kind) expect(Math.hypot(o.x - d.x, o.z - d.z), d.kind).toBeGreaterThan(12); });
  it('stands on the ground, is whole, and costs little to draw', () => {
    const pair = { shell: new Kit(), trim: new Kit() }, cost = new Map<string, number>();
    for (const d of YARD) {
      const from = pair.shell.thirds, was = pair.shell.triangles + pair.trim.triangles; putLeft(pair, d, land); let low = Infinity, high = -Infinity, far = 0; cost.set(d.kind, Math.max(cost.get(d.kind) ?? 0, pair.shell.triangles + pair.trim.triangles - was));
      pair.shell.each(from, pair.shell.thirds, (t) => { for (let k = 0; k < 9; k += 3) { const h = t[k + 1] - land(t[k], t[k + 2]); low = Math.min(low, h); high = Math.max(high, h); far = Math.max(far, Math.hypot(t[k] - d.x, t[k + 2] - d.z)); } });
      expect(low, `${d.kind} ${d.x.toFixed(0)} ${d.z.toFixed(0)}`).toBeGreaterThan(d.kind === 'line' ? -0.7 : -0.16); expect(low, d.kind).toBeLessThan(0.1); expect(high, d.kind).toBeLessThan(2.5); expect(far, d.kind).toBeLessThan(d.long / 2 + 1.1);
    }
    if (process.env.SHOW) console.log(YARD.length, Object.fromEntries(cost), pair.shell.triangles, pair.trim.triangles); expect(pair.shell.triangles + pair.trim.triangles).toBeLessThan(60000);
  });
  it('in 2019 none of it lay there', () => { town.age = 0; expect(yardsOf({ plots: PLOTS, years: AREA.years!, roads: ROADS, taken: [], ways: [], keep: [], not: new Set(), grills: new Set() })).toEqual([]); });
});
if (process.env.YARD_OUT) it('writes them down', async () => { (await import('node:fs')).writeFileSync(process.env.YARD_OUT!, JSON.stringify(YARD)); });
