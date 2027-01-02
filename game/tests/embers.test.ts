import { describe, expect, it } from 'vitest';
import { kindle, type Fire } from '../src/camp/camping';
import { HOBS, freeOn, ironFor, placeAt, placesFor } from '../src/camp/hobs';
import { bowlOf, dishesOf, ironOf, putOn, takeOff } from '../src/camp/recipes';
import { liftedOf, partsOf } from '../src/camp/whole';
import { GEAR_IN, Pack, Pockets } from '../src/loot/loot';
import { found, nameOf, restOf, simmered } from '../src/world/placed';
import { restore } from '../src/save/save';

const AT = { x: 3, y: 1, z: 4 }, pack = (...all: [Parameters<Pack['count']>[0], number][]) => { const p = new Pack(); for (const [id, n] of all) p.add({ id, n }); return p; };
describe('a campfire without a grate', () => {
  it('is what you make', () => { const fires: Fire[] = []; expect(kindle(fires, AT, 5).grate).toBeUndefined(); });
  it('has one place for a pan, in the embers, and none for a pot', () => { expect(placesFor('bare', 'fire')).toEqual([0]); expect(placesFor('bare', 'grate')).toEqual([0]); expect(placesFor('bare', 'pot')).toEqual([]); expect(placeAt('bare', 0).y).toBeLessThan(placeAt('ring', 0).y - 0.1); expect(HOBS.bare.grate).toBeNull(); });
  it('cooks one thing at a time', () => { const d = putOn(AT, 'steak', 1, pack(['raw', 1]), 0)!; expect(freeOn([d], AT, 'bare', 'fire')).toEqual([]); });
  it('has its four places with a grate', () => { expect(placesFor('ring', 'fire')).toHaveLength(4); expect(placesFor('ring', 'pot')).toHaveLength(4); });
});
describe('your own pans and pots', () => {
  it('you bring them to your own fires, and not to a stove or to a fire somebody else left', () => {
    expect([ironFor('bare', 'steak'), ironFor('bare', 'patties'), ironFor('ring', 'patties'), ironFor('ring', 'stew'), ironFor('barrel', 'steak')]).toEqual(['skillet', 'skillet', null, 'cookpot', 'skillet']);
    for (const k of ['stove', 'camp', 'tripod'] as const) for (const id of ['steak', 'stew', 'patties'] as const) expect(ironFor(k, id)).toBeNull();
  });
  it('the pan comes off with what was in it, however far it was', () => { for (const secs of [0, 5, 12, 25, 99]) { const d = { ...putOn(AT, 'steak', 1, pack(['raw', 1]), 0)!, secs, iron: true as const }; expect(takeOff(d)?.at(-1) ?? ironOf(d)[0]).toEqual({ id: 'skillet', n: 1 }); } const free = { ...putOn(AT, 'steak', 1, pack(['raw', 1]), 0)!, secs: 13 }; expect(takeOff(free)!.some((s) => s.id === 'skillet')).toBe(false); });
  it('the pot only with the last bowl, and once', () => { const d = { ...putOn(AT, 'berryTea', 3, pack(['berries', 6], ['water', 3]), 0)!, secs: 9, iron: true as const }; let n = 0; for (let i = 0; i < 3; i++) { const got = bowlOf(d)!.filter((s) => s.id === 'cookpot').length; expect(got).toBe(i === 2 ? 1 : 0); n += got; } expect(n).toBe(1); });
  it('they lie in kitchens, and fishing gear in garages', () => {
    let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, p = new Pockets(rnd), had = (spot: 'cupboard' | 'tools' | 'dresser', ids: string[]) => { let n = 0; for (let i = 0; i < 2000; i++) if (p.in(spot, 0, 0).some((k) => ids.includes(k.id))) n++; return n / 2000; };
    expect(had('cupboard', ['skillet'])).toBeGreaterThan(0.12); expect(had('cupboard', ['cookpot'])).toBeGreaterThan(0.1); expect(had('tools', ['rod', 'fishline'])).toBeGreaterThan(0.12); expect(had('dresser', ['skillet', 'cookpot'])).toBe(0); expect(JSON.stringify(GEAR_IN)).not.toContain('grate');
  });
});
describe('the grate', () => {
  const f: Fire = { ...AT, until: 20, grate: true };
  it('comes back when you take the fire apart or carry it off', () => { expect(partsOf({ is: 'fire', p: f })).toContainEqual({ id: 'grate', n: 1 }); expect(liftedOf({ is: 'fire', p: f })).toContainEqual({ id: 'grate', n: 1 }); expect(liftedOf({ is: 'fire', p: { ...AT, until: 20 } })).toHaveLength(1); });
  it('is kept, and the other player sees it', () => {
    const s = restore({ v: 1, hours: 9, home: { x: 0, z: 0, yaw: 0 }, fires: [f, { ...AT, x: 9, until: 20 }] })!; expect(s.fires.map((q) => !!q.grate)).toEqual([true, false]);
    for (const one of [f, { ...AT, until: 20 }]) { const [key, row] = [...restOf({ things: [], boxes: [], rolls: [], fires: [one], beds: [], gen: null })][0]!; expect(key).toBe(nameOf.fire(one)); const g = found(key, row); expect(g?.is === 'fire' && !!g.f.grate).toBe(!!one.grate); }
  });
  it('a pan of yours stays yours in a save and over the line', () => {
    const d = { ...putOn(AT, 'steak', 1, pack(['raw', 1]), 0)!, iron: true as const }; expect(dishesOf([d])[0]!.iron).toBe(true); const all = [...restOf({ things: [], boxes: [], rolls: [], fires: [f], beds: [], gen: null, dishes: [d] })], row = all.find(([k]) => k === nameOf.dish(d))!, g = found(row[0], row[1]); expect(g?.is === 'dish' && g.d.iron).toBe(true);
    const mine = { ...d, iron: undefined }; simmered(mine, d); expect(mine.iron).toBe(true);
  });
});
