import { describe, expect, it } from 'vitest';
import { task } from '../src/hud/rules';
import { SHELVES, heart, homeKey, homeName, homesOf, keepHomes, nearestHome, settle, shut, type Homes } from '../src/life/homes';
import { Pack } from '../src/loot/loot';
import { restore } from '../src/save/save';
import { OPEN, PLOTS } from '../src/world/concrete';
import { doorsOf } from '../src/world/doors';
import { insideOf } from '../src/world/inside';
import { housed, waysOf } from '../src/world/ways';

const insides = OPEN.map((o) => insideOf(PLOTS[o.plot], o.plan, () => 0)), house = insides.find((s) => s.plan === 'house')!;
const ways = () => waysOf(insides, doorsOf(insides)).filter((w) => w.s === house), close = (all = ways()) => { for (const w of all) if (w.door) w.door.open = false; return all; };
describe('a house of your own', () => {
  it('is yours once you slept there with the doors shut, and only becomes so once', () => {
    const homes: Homes = new Map(), all = ways(); expect(shut(all)).toBe(false); expect(settle(homes, house, all)).toBe(false); expect(homes.size).toBe(0);
    close(all); expect(settle(homes, house, all)).toBe(true); homes.get(homeKey(house))!.add({ id: 'beans', n: 2 }); expect(settle(homes, house, all)).toBe(false); expect(homes.get(homeKey(house))!.count('beans')).toBe(2);
  });
  it('counts a broken door as open until it is boarded', () => { const all = close(), w = all.find((k) => k.door)!; w.door!.open = w.door!.broken = true; expect(shut(all)).toBe(false); w.boards = 1; expect(shut(all)).toBe(true); });
  it('has a name of its own, and its middle is inside it', () => { expect(new Set(insides.map(homeKey)).size).toBe(insides.length); for (const s of insides) { const p = heart(s); expect(housed(insides, { ...p, y: s.floor + 0.5 })).toBe(s); expect(homeName(s)).toMatch(/^Your \w+$/); } });
  it('is found again: the nearest one', () => { const homes = homesOf({ [homeKey(insides[0])]: [], [homeKey(house)]: [] }); expect(nearestHome(homes, insides, heart(house))).toBe(house); expect(nearestHome(homes, insides, heart(insides[0]))).toBe(insides[0]); expect(nearestHome(new Map(), insides, heart(house))).toBeNull(); });
  it('keeps your things through a save, and old saves have none', () => {
    const homes: Homes = new Map(); settle(homes, house, close()); homes.get(homeKey(house))!.add({ id: 'nails', n: 90 });
    const s = restore(JSON.parse(JSON.stringify({ hours: 30, home: { x: 1, z: 2 }, homes: keepHomes(homes) })))!, back = homesOf(s.homes).get(homeKey(house))!;
    expect(back.count('nails')).toBe(90); expect(back.places).toBe(SHELVES); expect(restore({ hours: 30, home: { x: 1, z: 2 } })!.homes).toEqual({}); expect(restore({ hours: 30, home: { x: 1, z: 2 }, homes: { a: [{ id: 'gold', n: 2 }] } })!.homes).toEqual({ a: [] });
  });
  it('is where the task line sends you at night, and what it asks for when all else is done', () => {
    const s = { health: 100, food: 80, water: 80, hour: 22, loaded: 12, camp: true }, key = { eat: '4', medicine: '5', make: 'X' }, fort = { hammer: true, stock: true, up: 6, eve: 3 };
    expect(task(new Pack(), { ...s, house: '120 m north' }, key)).toEqual({ title: 'Get home', more: '120 m north' }); expect(task(new Pack(), { ...s, house: '' }, key)!.title).toBe('Get some sleep'); expect(task(new Pack(), { ...s, house: null }, key)!.title).toBe('Find shelter');
    expect(task(new Pack(), { ...s, hour: 10, house: null, fort }, key)!.title).toBe('Make a house yours'); expect(task(new Pack(), { ...s, hour: 10, house: '', fort }, key)).toBeNull();
  });
});
