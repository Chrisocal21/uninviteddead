import { describe, expect, it } from 'vitest';
import '../src/world/concrete';
import { furn, keepThings, thingOf, unkept } from '../src/build/furnish';
import { STANDS } from '../src/camp/craft';
import { RAIN } from '../src/camp/numbers';
import { LEFT_AT, bottlesIn, dips, emptyOnes, fills, gauge, runsIn } from '../src/camp/rainBarrel';
import { stays } from '../src/camp/whole';
import { ITEMS } from '../src/loot/loot';
import { restore } from '../src/save/save';
import { HOMES, STATION } from '../src/world/homes';
import { found, restOf } from '../src/world/placed';

const at = { x: 3, y: 1, z: 4, yaw: 0.5 }, barrel = (rain = 0) => thingOf('rain_barrel', at, '', [], 0, false, false, {}, { rain, tight: true });
describe('the rain barrel', () => {
  it('is made of an empty barrel, and gives back what went in', () => { expect(STANDS.rain_barrel.needs).toMatchObject({ whole_empty_barrel: 1 }); expect(furn('rain_barrel').cost).toEqual(STANDS.rain_barrel.needs); expect(ITEMS.whole_empty_barrel.name).toBe('Empty barrel'); });
  it('fills only when it rains, and never more than it holds', () => { const b = barrel(); fills(b, runsIn(48, 0, 'eaves')); expect(bottlesIn(b)).toBe(0); fills(b, runsIn(RAIN.hours, 1, 'eaves')); expect(bottlesIn(b)).toBe(RAIN.holds); fills(b, runsIn(99, 1, 'eaves')); expect(b.rain).toBe(RAIN.holds); });
  it('takes longer under the open sky, and gets nothing indoors', () => { expect(runsIn(2, 1, 'open')).toBeLessThan(runsIn(2, 1, 'eaves') / 2); expect(runsIn(2, 1, 'open')).toBeGreaterThan(0); expect(runsIn(9, 1, 'inside')).toBe(0); expect(runsIn(2, 0.5, 'eaves')).toBeCloseTo(runsIn(1, 1, 'eaves')); expect(runsIn(-3, 1, 'open')).toBe(0); });
  it('gives what is in it and no more', () => { const b = barrel(2.6); expect(dips(b, 5)).toBe(2); expect(bottlesIn(b)).toBe(0); expect(dips(b, 1)).toBe(0); expect(b.rain).toBeCloseTo(0.6); });
  it('says how full it is, and why it stays empty', () => { expect(gauge(barrel(12.4), 'eaves')).toBe('12 of 20 bottles'); expect(gauge(barrel(), 'inside')).toContain('No rain gets in here'); expect(gauge(barrel(), 'open')).toContain('edge of a roof'); });
  it('is too heavy to carry with water in it', () => { expect(stays({ is: 'thing', p: barrel(5) }, 0)).toContain('water'); expect(stays({ is: 'thing', p: barrel() }, 0)).toBeNull(); });
  it('keeps its water in a save and for the other player', () => {
    const s = restore({ v: 1, hours: 9, home: { x: 0, z: 0, yaw: 0 }, things: keepThings([barrel(7.5)]) })!; expect(unkept(s.things[0]!).rain).toBe(7.5);
    const [key, row] = [...restOf({ things: [barrel(7.5)], boxes: [], rolls: [], fires: [], beds: [], gen: null })][0]!, f = found(key, row); expect(f?.is === 'thing' && f.t.rain).toBe(7);
  });
});
describe('empty barrels', () => {
  it('are at the swap meet, by the storage and behind the gas station', () => {
    const all = emptyOnes(() => true); expect(all).toHaveLength(7); const store = HOMES.filter((h) => h.kind === 'storage'), near = (p: { x: number; z: number }, q: { x: number; z: number }, d: number) => Math.hypot(p.x - q.x, p.z - q.z) < d;
    expect(all.slice(0, 3).every((p) => near(p, { x: -1135, z: 510 }, 60))).toBe(true); expect(all.slice(3, 5).every((p) => store.some((h) => near(p, h, 60)))).toBe(true); expect(all.slice(5).every((p) => near(p, STATION, 14) && p.z > STATION.z)).toBe(true);
  });
  it('go where there is room, and nowhere if there is none', () => { expect(emptyOnes(() => false)).toEqual([]); const first = LEFT_AT[2]!.spots[0]!; expect(emptyOnes((x, z) => x !== first.x || z !== first.z).some((p) => p.x === first.x)).toBe(false); });
});
it('a workbench comes out of a save with all that was in it, and one nobody used is still nobody’s', () => {
  const b = thingOf('home_bench', at, '', [{ id: 'plank', n: 3 }], 0, false, true, { upkeep: [{ id: 'nails', n: 9 }], tools: [{ id: 'hammer', n: 1 }], due: 0.4 }), town = thingOf('home_bench', { ...at, x: 9 }); town.more!.due = -1;
  const s = restore({ v: 1, hours: 9, home: { x: 0, z: 0, yaw: 0 }, things: keepThings([b, town]) })!, [mine, theirs] = s.things.map(unkept); expect(mine!.shut).toBe(b.shut); expect(mine!.pack?.stacks ?? []).toEqual(b.pack?.stacks ?? []); expect(mine!.more!.upkeep.stacks).toEqual([{ id: 'nails', n: 9 }]); expect(mine!.more!.tools.count('hammer')).toBe(1); expect(mine!.more!.due).toBeCloseTo(0.4); expect(theirs!.more!.due).toBe(-1);
});
