import { describe, expect, it } from 'vitest';
import { FIBER, NEEDS, canMake, facing, lay, make, rollBy, undergrowth, type Ground, type Roll } from '../src/camp/bedroll';
import { ITEMS, PLACES, Pack } from '../src/loot/loot';
import { PLANT_KINDS } from '../src/land/plants/species';
import { INSTANCE_STRIDE, type TileData } from '../src/land/valley/types';
import { erase, keep, load, restore, type Save } from '../src/save/save';

const flat: Ground = { floorAt: () => 2, wet: () => false, blocked: () => false }, me = { x: 0, y: 2, z: 0, yaw: 0 };
describe('a bedroll', () => {
  it('takes branches and fiber, and nothing is lost when it cannot be made', () => {
    const p = new Pack(); p.add({ id: 'branch', n: NEEDS.branch }); p.add({ id: 'fiber', n: NEEDS.fiber - 1 }); expect(make(p)).toBe(false); expect(p.count('branch')).toBe(NEEDS.branch);
    p.add({ id: 'fiber', n: 1 }); expect(canMake(p)).toBe(true); expect(make(p)).toBe(true); expect([p.count('bedroll'), p.count('branch'), p.count('fiber')]).toEqual([1, 0, 0]);
    const full = new Pack(); full.add({ id: 'branch', n: 12 }); full.add({ id: 'fiber', n: 12 }); for (let i = 0; i < PLACES - 2; i++) full.add({ id: 'bat', n: 1 });
    expect(make(full)).toBe(false); expect([full.count('branch'), full.count('fiber'), full.count('bedroll')]).toEqual([12, 12, 0]);
  });
  it('lies on dry, open, fairly level ground, one to a spot', () => {
    const r = lay(me, [], flat) as Roll; expect(r.z).toBeLessThan(-1); expect(r.y).toBe(2); expect(rollBy([r], me)).toBe(r); expect(rollBy([r], { ...me, y: 6 })).toBeNull(); expect(rollBy([r], { ...me, x: 9 })).toBeNull();
    for (const g of [{ ...flat, wet: () => true }, { ...flat, blocked: () => true }, { ...flat, floorAt: (x: number) => x }]) expect(typeof lay(me, [], g)).toBe('string');
    expect(typeof lay(me, [r], flat)).toBe('string'); expect(typeof lay(me, [], { ...flat, floorAt: (x) => x * 0.15 })).toBe('object');
  });
  it('finds a fern in front of you, not one behind you, picked, or left out', () => {
    const data = new Float32Array(3 * INSTANCE_STRIDE); [[0.2, 1, -1], [0, 1, 1], [0, -99, -0.5]].forEach((v, i) => { data.set(v, i * INSTANCE_STRIDE); data[i * INSTANCE_STRIDE + 9] = 1; });
    const kind = new Uint8Array(3).fill(PLANT_KINDS.indexOf('fern')), tile = (tz: number): TileData => ({ tx: 12, tz, plants: { kind, variant: new Uint8Array(3), data }, trunks: new Float32Array(0) });
    const near = undergrowth({ size: 1600, tiles: [tile(12)] }, 1); expect(near(me, () => false)?.z).toBe(-1); expect(near(me, () => true)).toBeNull(); expect(near({ ...me, yaw: Math.PI }, () => false)?.z).toBe(1); expect(undergrowth({ size: 1600, tiles: [tile(12)] }, 0)(me, () => false)).toBeNull();
    expect(facing(me, { x: 0, z: 1 }, 2)).toBeNull(); expect(facing(me, { x: 0, z: -1 }, 2)).toBe(1); expect(NEEDS.fiber % FIBER).toBe(0);
  });
});

const shelf = () => { const m = new Map<string, string>(); return { m, getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v); }, removeItem: (k: string) => { m.delete(k); } }; };
const full: Save = { v: 1, saw: true, worn: { bags: { back: 'daypack', satchel: 'satchel' }, clothes: { shirt: 'jacket' } }, place: 'concrete', away: {}, level: 'hard', bags: [{ x: 4, y: 1.5, z: -9, stacks: [{ id: 'beans', n: 2 }] }], who: 'him', doors: { '1.0,2.0': false }, houses: { '3:1.0,2.0,3.0': [1, 40, 0] }, ways: { '1.0,2.0': { boards: 2, hurt: 12, glass: false, broken: true } }, stood: 5, phone: 41, fit: 63.5, sick: 2, rested: 4, things: [{ id: 'wardrobe', x: 4, y: 1.2, z: -9, yaw: 0.5, label: 'Coats', stacks: [{ id: 'cloth', n: 3 }] }], done: ['search', 'fish'], hordes: 1, tier: 1, boxes: [{ x: 3, y: 1, z: 4, yaw: 0.5, label: 'Food', stacks: [{ id: 'beans', n: 3 }] }], plans: [], built: [[1, 4, 1.2, -9.5, 0.5, 3, 0.22, 4, 2, 0, 0, 40, 0]], fires: [{ x: 3, y: 1, z: 4, until: 60 }], homes: { '3.0,4.0': [{ id: 'plank', n: 9 }] }, hours: 54.25, home: { x: 12, z: -40, yaw: 1 }, health: 70, food: 33, water: 44, energy: 55, pack: [{ id: 'rounds', n: 9 }, { id: 'bedroll', n: 1 }], held: 'shotgun', ammo: { pistol: 3, shotgun: 1, pump: 0, rifle: 0 }, beds: [{ wet: 0.5, crop: 'corn', grown: 4 }, { wet: 0, crop: null, grown: 0 }], rolls: [{ x: 11, y: 5, z: -41, yaw: 2 }], looked: { 'fridge:1.0,2.0': [], 'trunk:3.0,4.0': [{ id: 'bat', n: 1 }] }, picked: { '1.0,2.0': 60 }, cars: [{ x: 5, z: 6, yaw: 1, bed: [{ box: 'crate', stacks: [{ id: 'corn', n: 7 }], at: 7 }], box: [{ id: 'pills', n: 2 }], wired: true, parts: { front: 'rambar', hood: 'hoodrack', roof: 'roofrack' }, roof: [{ id: 'bullbar', n: 1 }, { id: 'beans', n: 2 }], hood: { kind: 'deer', size: 1, buck: false } }], laid: [{ kind: 'deer', size: 1.06, buck: true, x: 1, y: 2, z: 3, yaw: 0.5 }], friend: { x: 3, z: 4, yaw: 1, health: 60, order: 'follow', manner: 'aggressive', met: true, pack: [{ id: 'hatchet', n: 1 }, { id: 'bandage', n: 2 }], weapon: 'hatchet', trip: { went: 53, back: 56, places: 6 } } };
describe('the save', () => {
  it('comes back just as it was', () => { const s = shelf(); expect(load(s)).toBeNull(); expect(keep(s, full)).toBe(true); expect(load(s)).toEqual(full); for (const k of s.m.keys()) expect(k.startsWith('uninvited-dead:')).toBe(true); erase(s); expect(load(s)).toBeNull(); expect(s.m.size).toBe(0); });
  it('counts the hordes you cleared, and older saves go on where they were', () => { expect(restore({ hours: 300, home: { x: 1, z: 2 }, stood: 10 })!.tier).toBe(2); expect(restore({ hours: 300, home: { x: 1, z: 2 }, stood: 10, tier: 0 })!.tier).toBe(0); expect(restore({ hours: 3, home: { x: 1, z: 2 } })!.tier).toBe(0); });
  it('from before a horde takes you back to where you stood, and keeps what your pack had no room for', () => {
    const s = shelf(), at = { x: 5, z: 6, yaw: 1, car: 0, mate: true, stay: 'running' as const }, bags = [{ x: 1, y: 2, z: 3, stacks: [{ id: 'can' as const, n: 1 }], spare: true as const }]; keep(s, { ...full, at, bags }); expect(load(s)!.at).toEqual(at); expect(load(s)!.bags).toEqual(bags);
    expect(restore({ ...full, at: { x: 5, z: 6, stay: 'x' } })!.at).toEqual({ x: 5, z: 6, yaw: 0, car: null, mate: false });
  });
  it('loads when it is old and most of it is missing', () => { const s = restore({ hours: 30, home: { x: 1, z: 2 } })!; expect(s.health).toBe(100); expect(s.energy).toBe(100); expect(s.pack).toEqual([{ id: 'shotgun', n: 1 }]); expect(s.ammo).toEqual({ pistol: 0, shotgun: 0, pump: 0, rifle: 0 }); expect(s.held).toBe('pistol'); });
  it('drops what makes no sense and keeps the rest', () => {
    const s = restore({ ...full, health: -5, food: 'x', held: 'laser', ammo: { pistol: 900 }, pack: [{ id: 'gold', n: 3 }, { id: 'toString', n: 1 }, { id: 'beans', n: 2 }, null], beds: [{ wet: 9, crop: 'weed', grown: 99 }], rolls: [{ x: 1 }, 4] })!;
    expect(s.health).toBe(1); expect(s.food).toBe(80); expect(s.held).toBe('pistol'); expect(s.ammo.pistol).toBe(12); expect(s.pack).toEqual([{ id: 'beans', n: 2 }]); expect(s.beds[0]).toEqual({ wet: 1, crop: null, grown: 0 }); expect(s.rolls).toEqual([]);
    for (const bad of [null, 4, 'x', [], {}, { hours: 3 }, { hours: NaN, home: { x: 0, z: 0 } }, { hours: 3, home: { x: 9999, z: 0 } }]) expect(restore(bad)).toBeNull();
  });
  it('falls back to the save before when the last one is damaged', () => { const s = shelf(); keep(s, full); keep(s, { ...full, hours: 60 }); s.m.set('uninvited-dead:save', '{"hours":'); expect(load(s)!.hours).toBe(54.25); keep(s, { ...full, hours: 61 }); s.m.set('uninvited-dead:save', '{'); expect(load(s)!.hours).toBe(54.25); });
  it('says so when the browser will not keep it', () => { const s = shelf(); expect(keep({ ...s, setItem: () => { throw new Error('full'); } }, full)).toBe(false); });
  it('knows every item there is', () => { const all = Object.keys(ITEMS).map((id) => ({ id, n: 1 })); expect(restore({ ...full, pack: all })!.pack).toHaveLength(all.length); });
});

describe('a big base', () => {
  const many = <T>(n: number, f: (i: number) => T) => Array.from({ length: n }, (_, i) => f(i));
  it('comes back whole, however many pieces, bedrolls and laid animals there are', () => {
    const built = many(4500, (i) => [1, (i % 300) - 150, 1.2, Math.floor(i / 300) - 7, 0.5, 3, 0.22, 4, 2, 0, 0, 0, 0]);
    const rolls = many(80, (i) => ({ x: i, y: 5, z: -41, yaw: 2 })), laid = many(45, (i) => ({ kind: 'deer' as const, size: 1, buck: false, x: i, y: 2, z: 3, yaw: 0.5 }));
    const s = shelf(); expect(keep(s, { ...full, built, rolls, laid })).toBe(true); const back = load(s)!;
    expect(back.built).toEqual(built); expect(back.rolls).toEqual(rolls); expect(back.laid).toEqual(laid);
    const left = restore({ ...full, away: { rockport: { hours: 1, built, rolls, laid } } })!.away.rockport!;
    expect([left.built.length, left.rolls.length, left.laid.length]).toEqual([4500, 80, 45]);
  });
  it('keeps every place looked through, plant picked, door, window and kit-house change, however long the game', () => {
    const keys = many(6000, (i) => `${i}.0,2.0`), by = <T>(v: (i: number) => T) => Object.fromEntries(keys.map((k, i) => [k, v(i)]));
    const looked = by(() => [{ id: 'beans' as const, n: 1 }]), picked = by((i) => i), doors = by((i) => i % 2 === 0), ways = by(() => ({ boards: 1, hurt: 0, glass: false, broken: false })), houses = by((): [number, number, number] => [1, 0, 0]);
    const s = shelf(); expect(keep(s, { ...full, looked, picked, doors, ways, houses })).toBe(true); const back = load(s)!;
    expect(back.looked).toEqual(looked); expect(back.picked).toEqual(picked); expect(back.doors).toEqual(doors); expect(back.ways).toEqual(ways); expect(back.houses).toEqual(houses);
  });
  it('still loads from an old save, with old short rows and nothing for the newer parts', () => {
    const old = restore({ hours: 30, home: { x: 1, z: 2 }, built: many(4200, (i) => [1, i % 200, 1, 0, 0, 3, 0.22, 4, 2, 0, 0]), rolls: many(60, (i) => ({ x: i, y: 1, z: 2 })) })!;
    expect(old.built.length).toBe(4200); expect(old.built[0]).toEqual([1, 0, 1, 0, 0, 3, 0.22, 4, 2, 0, 0, 0, 0]); expect(old.rolls.length).toBe(60); expect(old.laid).toEqual([]);
  });
});
