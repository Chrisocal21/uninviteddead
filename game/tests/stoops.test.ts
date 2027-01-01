import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { sampleHeight, type HeightGrid } from '../src/land/valley/generate/shape';
import { unpack } from '../src/land/valley/real';
import { Walker, type Ground } from '../src/player/walker';
import { climbs } from '../src/world/climbs';
import { AREA, KIT, OPEN, PLOTS } from '../src/world/concrete';
import { outsideOf, raise } from '../src/world/fronts';
import { insideOf } from '../src/world/inside';
import { Kit } from '../src/world/kit';
import { Panes } from '../src/world/panes';
import { along, doorless } from '../src/world/plots';
import { LAND, reachOf, stoopsOf, type Stoop } from '../src/world/stoops';

const b = gunzipSync(readFileSync('public/assets/map/land.dat'));
const g: HeightGrid = { grid: 2049, size: 1600, cell: 1600 / 2048, h: unpack(b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer, 2049, 0.02, -100) };
const land = (x: number, z: number) => sampleHeight(g, x, z), all: Stoop[] = [];
PLOTS.forEach((q, i) => {
  if (KIT.includes(i) || q.own || q.p.some((c) => Math.max(Math.abs(c.x), Math.abs(c.z)) > 790) || AREA.years[i]?.gone) return; const pair = { shell: new Kit(), trim: new Kit(), panes: new Panes(), stoops: all, groundAt: land }, site = { groundAt: land, clear: (side: number) => !q.blind.includes(side), trade: AREA.trades.get(i) ?? null }, plan = OPEN.find((o) => o.plot === i)?.plan;
  if (plan) outsideOf(pair, insideOf(q, plan, land), q, site); else raise(pair, q, site);
});
const on = stoopsOf(all), rails = climbs(on.rails), flat = (s: Stoop): Ground => ({ heightAt: (x, z) => Math.max(s.y - s.drop, on.at(x, z)), waterDepthAt: () => 0, trunksNear: () => [], inside: () => true, wallPush: (x, z, r, feet) => rails.push(x, z, r, feet), topAt: (x, z, most) => rails.topAt(x, z, most) });
/** Somebody who starts `out` from the wall and `side` of the middle, and walks that way until they are at the wall, or for so long (s). Gives how high they got over the ground, on the top step and in all. */
const walk = (s: Stoop, out: number, side: number, to: { out: number; side: number }, secs: number) => {
  const w = new Walker(flat(s)), at = (o: number, u: number) => ({ x: s.x + s.nx * o + s.nz * u, z: s.z + s.nz * o - s.nx * u }), a = at(out, side), e = at(to.out, to.side); w.place(a.x, a.z, Math.atan2(a.x - e.x, a.z - e.z)); let top = false, far = out;
  for (let t = 0; t < secs && far > 0.25; t += 1 / 60) { w.update(1 / 60, { forward: 1, strafe: 0, run: false, crouch: false, jump: false }); const dx = w.x - s.x, dz = w.z - s.z; far = dx * s.nx + dz * s.nz; top ||= far < s.from + LAND && Math.abs(dx * s.nz - dz * s.nx) < s.w / 2; }
  return { y: w.y - s.y, top };
};

describe('the steps in front of the doors', () => {
  it('are there for everybody, as they are drawn', () => {
    expect(all.length).toBeGreaterThan(60);
    for (const s of all) { const at = (o: number) => on.at(s.x + s.nx * o, s.z + s.nz * o) - s.y; expect(at(0.1)).toBeGreaterThan(-0.2); expect(at(reachOf(s) + 1)).toBe(-Infinity); if (!s.long) expect(at(reachOf(s) + 0.29)).toBeCloseTo(-0.02 - s.drop, 1); }
  });
  it('can be walked up to the door, one after the other', () => {
    for (const s of all) { const end = walk(s, reachOf(s) + 1, 0, { out: 0, side: 0 }, 5); expect(end.y, JSON.stringify(s)).toBeGreaterThan(-0.2); }
  });
  it('go down to the ground, also where it falls away', () => { for (const s of all) if (!s.long) expect(land(s.x + s.nx * reachOf(s), s.z + s.nz * reachOf(s)) - s.y + s.drop, JSON.stringify(s)).toBeGreaterThan(-0.35); });
  it('are not there, nor the door, where a front hangs over a cliff: the wall is closed', () => {
    const over = PLOTS.filter((q, i) => !KIT.includes(i) && !q.own && q.p.every((c) => Math.max(Math.abs(c.x), Math.abs(c.z)) < 790) && !AREA.years[i]?.gone && doorless(q, land)); expect(over.length).toBeGreaterThan(0); expect(over.length).toBeLessThan(4);
    for (const q of over) { const s = q.sides[q.front], at = along(s, q.door), pair = { shell: new Kit(), trim: new Kit(), panes: new Panes(), stoops: [] as Stoop[], groundAt: land }; expect(all.some((o) => Math.hypot(o.x - at.x, o.z - at.z) < 1)).toBe(false); raise(pair, q, { groundAt: land, clear: () => true, trade: null }); expect(pair.stoops).toEqual([]); }
  });
  it('stop you from the side where they have a rail', () => {
    const high = all.filter((s) => s.rail); expect(high.length).toBeGreaterThan(5);
    for (const s of high) { const o = s.from + 0.9, end = walk(s, o, s.w / 2 + 1.2, { out: o, side: 0 }, 0.8); expect(end.top, JSON.stringify(s)).toBe(false); }
  });
});
