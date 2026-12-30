import { describe, expect, it } from 'vitest';
import { BOX_PLACES, LETTERS, MANY, boxBy, boxesOf, called, keepBoxes, stand, written, type Box } from '../src/camp/boxes';
import { Pack, type Stack } from '../src/loot/loot';
import { everything, matching, nameFor, sort, SORT_IDS } from '../src/loot/sort';
import { restore } from '../src/save/save';
import { leftOf } from '../src/save/cross';

const packOf = (all: Stack[], places = 24) => { const p = new Pack(places); p.stacks.push(...all.map((s) => ({ ...s }))); return p; }, ids = (p: Pack) => p.stacks.map((s) => s.id);
const mixed: Stack[] = [{ id: 'jeans', n: 1 }, { id: 'nails', n: 50 }, { id: 'beans', n: 2 }, { id: 'plank', n: 5 }, { id: 'rounds', n: 20 }, { id: 'beans', n: 1 }, { id: 'bandage', n: 2 }, { id: 'nails', n: 30 }];
const total = (p: Pack) => Object.fromEntries([...new Set(ids(p))].sort().map((id) => [id, p.count(id)]));

describe('sorting', () => {
  it('never loses or adds anything, and never takes more places', () => { for (const how of SORT_IDS) { const p = packOf(mixed), was = total(p), n = p.stacks.length; sort(p, how); expect(total(p)).toEqual(was); expect(p.stacks.length).toBeLessThanOrEqual(n); } });
  it('goes by kind, name, amount or weight', () => {
    const p = packOf(mixed);
    sort(p, 'kind'); expect(ids(p)).toEqual(['rounds', 'bandage', 'beans', 'nails', 'nails', 'plank', 'jeans']);
    sort(p, 'name'); expect(ids(p)).toEqual(['bandage', 'beans', 'jeans', 'nails', 'nails', 'rounds', 'plank'].sort((a, b) => ({ bandage: 0, beans: 1, jeans: 2, nails: 3, rounds: 4, plank: 5 })[a]! - ({ bandage: 0, beans: 1, jeans: 2, nails: 3, rounds: 4, plank: 5 })[b]!));
    sort(p, 'amount'); expect(ids(p).slice(0, 3)).toEqual(['nails', 'nails', 'rounds']); expect(p.stacks[0].n).toBe(60);
    sort(p, 'weight'); expect(ids(p)[0]).toBe('plank'); expect(ids(p).at(-1)).toBe('rounds');
  });
});
describe('moving things', () => {
  it('puts away only what matches', () => { const a = packOf(mixed), b = packOf([{ id: 'beans', n: 1 }]); expect(matching(a, b)).toBe(3); expect(b.count('beans')).toBe(4); expect(a.count('beans')).toBe(0); expect(a.count('nails')).toBe(80); expect(matching(a, b)).toBe(0); });
  it('takes everything that fits, and leaves the rest', () => { const a = packOf(mixed), b = packOf([], 2), n = mixed.reduce((t, s) => t + s.n, 0), went = everything(a, b); expect(b.stacks.length).toBe(2); expect(a.stacks.reduce((t, s) => t + s.n, 0) + went).toBe(n); });
  it('names a box by what is mostly in it', () => { expect(nameFor([])).toBe(''); expect(nameFor([{ id: 'beans', n: 1 }, { id: 'corn', n: 1 }, { id: 'rounds', n: 60 }])).toBe('Food'); });
});
describe('a storage box', () => {
  const flat = { floorAt: () => 2, wet: () => false, blocked: () => false }, me = { x: 0, y: 2, z: 0, yaw: 0 }, made = (at: object, label = ''): Box => ({ x: 0, y: 2, z: 0, yaw: 0, label, pack: new Pack(BOX_PLACES), ...at });
  it('stands in front of you with its front to you', () => { expect(stand(me, [], [], flat)).toEqual({ x: 0, y: 2, z: -1.1, yaw: 0 }); });
  it('says why it cannot', () => {
    expect(stand(me, [], [], { ...flat, wet: () => true })).toMatch(/wet/); expect(stand(me, [], [], { ...flat, blocked: () => true })).toMatch(/room/); expect(stand(me, [], [{ x: 0, z: -1, r: 1 }], flat)).toMatch(/camp/);
    expect(stand(me, [], [], { ...flat, floorAt: (x) => x })).toMatch(/steep/); expect(stand(me, Array.from({ length: MANY }, () => made({})), [], flat)).toMatch(/already/);
  });
  it('leaves you alone when you look past it', () => { const a = made({ z: -1.2 }); expect(boxBy([a], { ...me, yaw: 0.3 })).toBe(a); expect(boxBy([a], { ...me, yaw: 0.6 })).toBeNull(); expect(boxBy([a], { ...me, yaw: -0.6 })).toBeNull(); });
  it('is the one you face, on your own floor', () => { const a = made({ z: -1.1 }), b = made({ z: 1.1 }), up = made({ z: -1, y: 4.75 }); expect(boxBy([b, up, a], me)).toBe(a); expect(boxBy([a, b], { ...me, yaw: Math.PI })).toBe(b); expect(boxBy([a], { ...me, yaw: Math.PI / 2 })).toBeNull(); });
  it('takes a label of one short line', () => { expect(written('  Ammo \n and\t guns ')).toBe('Ammo and guns'); expect(written('x'.repeat(99))).toHaveLength(LETTERS); expect(called({ label: '' })).toBe('Storage box'); });
  it('keeps its things and its label through a save and a trip to another town, and old saves have none', () => {
    const b = made({ x: 5 }, 'Food'); b.pack.add({ id: 'beans', n: 7 }); const s = restore(JSON.parse(JSON.stringify({ hours: 30, home: { x: 1, z: 2 }, boxes: keepBoxes([b]) })))!, [back] = boxesOf(s.boxes);
    expect(back).toMatchObject({ x: 5, y: 2, label: 'Food' }); expect(back.pack.count('beans')).toBe(7); expect(back.pack.places).toBe(BOX_PLACES); expect(leftOf(s, null).boxes).toEqual(s.boxes);
    expect(restore({ hours: 30, home: { x: 1, z: 2 } })!.boxes).toEqual([]); expect(restore({ hours: 30, home: { x: 1, z: 2 }, boxes: [null, { x: 1 }, { x: 1, y: 2, z: 3, label: 9, stacks: 'no' }] })!.boxes).toEqual([{ x: 1, y: 2, z: 3, yaw: 0, label: '', stacks: [] }]);
  });
});
