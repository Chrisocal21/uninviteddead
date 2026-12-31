import { describe, expect, it } from 'vitest';
import { panelAt, shut } from '../src/car/car';
import { choices, type Stowed } from '../src/car/bed';
import { rummage } from '../src/car/glovebox';
import { Fitting, PARTS, PART_IDS, RACK, SLOTS, extra, fit, options, soft, tough, type Rig } from '../src/car/parts';
import { ITEMS, PLACES, Pack } from '../src/loot/loot';
import { ROOF, newCars, oldCars, restore } from '../src/save/save';

const bare = (): Rig => ({ parts: {}, roof: [], hood: null }), carrying = (...ids: (typeof PART_IDS)[number][]) => { const p = new Pack(); for (const id of ids) p.add({ id, n: 1 }); return p; };
const count = (r: Rig, p: Pack) => PART_IDS.map((id) => p.count(id) + Object.values(r.parts).filter((x) => x === id).length);

describe('parts on a vehicle', () => {
  it('are items, each with a slot', () => { for (const id of PART_IDS) { expect(ITEMS[id].kind).toBe('part'); expect(SLOTS).toContain(PARTS[id].slot); } for (const s of SLOTS) expect(PART_IDS.some((id) => PARTS[id].slot === s)).toBe(true); });
  it('go on, swap and come off, and none is lost or doubled', () => {
    const r = bare(), p = carrying('bullbar', 'rambar'), before = count(r, p);
    expect(fit(r, 'front', 'bullbar', p).ok).toBe(true); expect(r.parts.front).toBe('bullbar'); expect(count(r, p)).toEqual(before);
    expect(fit(r, 'front', 'rambar', p).ok).toBe(true); expect(p.count('bullbar')).toBe(1); expect(count(r, p)).toEqual(before);
    expect(fit(r, 'front', null, p).ok).toBe(true); expect(r.parts).toEqual({}); expect(count(r, p)).toEqual(before);
    expect(fit(r, 'front', null, p).ok).toBe(false); expect(fit(r, 'roof', 'bullbar', p).ok).toBe(false); expect(fit(r, 'hood', 'hoodrack', p).ok).toBe(false); expect(count(r, p)).toEqual(before);
  });
  it('need room in a full pack to come off, but not to be swapped', () => {
    const r: Rig = { ...bare(), parts: { front: 'bullbar' } }, p = carrying('rambar'); while (p.stacks.length < PLACES) p.add({ id: 'bat', n: 1 });
    expect(fit(r, 'front', null, p).ok).toBe(false); expect(r.parts.front).toBe('bullbar'); expect(fit(r, 'front', 'rambar', p).ok).toBe(true); expect(p.count('bullbar')).toBe(1);
  });
  it('stay on while something is on them', () => {
    const r: Rig = { parts: { hood: 'hoodrack', roof: 'roofrack' }, roof: [{ id: 'beans', n: 1 }], hood: { kind: 'deer', size: 1, buck: true } }, p = new Pack();
    expect(fit(r, 'roof', null, p).ok).toBe(false); expect(fit(r, 'hood', null, p).ok).toBe(false); r.roof = []; r.hood = null; expect(fit(r, 'roof', null, p).ok).toBe(true); expect(fit(r, 'hood', null, p).ok).toBe(true);
  });
  it('do what they say', () => { expect([soft({}), tough({})]).toEqual([1, 0]); expect(soft({ front: 'rambar' })).toBeLessThan(soft({ front: 'bullbar' })); expect(soft({ front: 'rambar' })).toBeGreaterThan(0); expect(tough({ front: 'rambar' })).toBeGreaterThan(tough({ front: 'bullbar' })); expect(extra(bare())).toBe(0); expect(extra({ parts: { hood: 'hoodrack' }, roof: [], hood: { kind: 'deer', size: 1, buck: true } })).toBe(160); });
  it('are tried on in the menu before anything changes', () => {
    const r: Rig = { ...bare(), parts: { front: 'bullbar' } }, p = carrying('rambar'), m = new Fitting(r, p); expect(options(r, 'front', p)).toEqual([null, 'bullbar', 'rambar']); expect(m.changed).toBe(false);
    m.turn(1); expect(m.trying).toBe('rambar'); expect(m.preview.front).toBe('rambar'); expect(r.parts.front).toBe('bullbar'); m.move(1); expect(m.slot).toBe('hood'); expect(m.preview).toEqual(r.parts); m.move(-1); expect(m.trying).toBe('bullbar');
    m.turn(-1); expect(m.trying).toBeNull(); expect(m.apply().ok).toBe(true); expect(r.parts).toEqual({}); expect(m.apply().ok).toBe(false);
  });
});
describe('the racks', () => {
  it('hold things on the roof, parts too, and give them back', () => {
    const roof: Rig['roof'] = [], p = carrying('rambar'); for (const id of ['beans', 'bat', 'shirt', 'corn', 'bedroll', 'jeans'] as const) p.add({ id, n: 1 });
    for (const c of rummage(roof, p, ROOF)) c.act(); expect(roof).toHaveLength(RACK); expect(p.stacks).toHaveLength(1); expect(rummage(roof, p, ROOF).at(-1)!.act()).toBe('The roof rack is full'); expect(rummage(roof, p, ROOF)[0].say).toBe('take ram bumper off the roof rack');
    for (let i = 0; i < RACK; i++) rummage(roof, p, ROOF)[0].act(); expect(roof).toEqual([]); expect(p.stacks).toHaveLength(7);
  });
  it('are found by looking up at the roof, only when there is one', () => { const eye = { x: 1.7, y: 1.67, z: 0 }, ahead = { x: -0.98, y: 0.13, z: 0 }; expect(panelAt(eye, ahead, 1.7, shut())?.what).not.toBe('roof'); expect(panelAt(eye, ahead, 1.7, shut(), true)?.what).toBe('roof'); expect(panelAt(eye, { x: -0.9, y: -0.4, z: 0 }, 1.7, shut(), true)?.what).toBe('left'); });
  it('a part does not go in a bag in the bed', () => { expect(choices([] as Stowed[], 0, carrying('rambar'), null, false, () => {})).toEqual([]); });
});
describe('a save', () => {
  it('from before there were parts has what a new game has, and nonsense is dropped', () => {
    const old = oldCars().map(({ x, z, yaw, bed, box, wired }) => ({ x, z, yaw, bed, box, wired })), at = { hours: 9, home: { x: 0, z: 0 } }; expect(restore({ ...at, cars: old })!.cars).toEqual(oldCars());
    const [c] = restore({ ...at, cars: [{ ...newCars()[0], parts: { front: 'roofrack', hood: 'x', roof: null }, roof: [{ id: 'beans', n: 1 }], hood: { kind: 'deer' } }] })!.cars; expect([c.parts, c.roof, c.hood]).toEqual([{}, [], null]);
  });
});
