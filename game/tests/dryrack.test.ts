import { describe, expect, it } from 'vitest';
import { thingOf, keepThings, unkept, type Placed } from '../src/build/furnish';
import { DRIES, DRY_IDS, dries, hang, hungOf, hungRow, isDone, nextIn, rackText, readyOn, roomOnRack, takeDown } from '../src/camp/dryRack';
import { DRYING, RAIN, TENT } from '../src/camp/numbers';
import { fills, gauge } from '../src/camp/rainBarrel';
import { keptOf, thingAt } from '../src/camp/whole';
import { ITEMS, Pack, item, type ItemId } from '../src/loot/loot';

const at = { x: 3, y: 1, z: 4, yaw: 0.5 }, rack = (): Placed => thingOf('drying_rack', at, '', [], 0), pack = (...all: [ItemId, number][]) => { const p = new Pack(); for (const [id, n] of all) p.add({ id, n }); return p; };

describe('the drying rack', () => {
  it('turns what goes bad in a day into food for a week', () => { expect(item('raw').keeps).toBe(24); for (const id of ['raw', 'cooked', 'fish'] as const) { const to = DRIES[id].to; expect(item(to).keeps, id).toBe(168); expect(item(to).feeds, id).toBeGreaterThan(0); } });
  it('makes a clean bandage out of boiled rags, better than the rough one', () => { const r = rack(), p = pack(['wetRags', 1]); hang(r, 'wetRags', p); dries(r, 3); expect(takeDown(r, p)).toEqual([{ id: 'bandage', n: 1 }]); expect(item('bandage').heals!).toBeGreaterThan(item('rough').heals!); });
  it('takes only what fits on its hooks', () => { const r = rack(), p = pack(['raw', 6], ['fish', 4]); expect(hang(r, 'raw', p)).toBe(6); expect(hang(r, 'fish', p)).toBe(DRYING.hooks - 6); expect(roomOnRack(r)).toBe(0); expect(p.count('fish')).toBe(4 - (DRYING.hooks - 6)); });
  it('dries twice as fast beside a fire, and not at all in the rain', () => { const a = rack(), b = rack(), c = rack(); for (const r of [a, b, c]) hang(r, 'raw', pack(['raw', 1])); dries(a, 4); dries(b, 4, { fire: true }); dries(c, 40, { rain: true }); expect([a, b, c].map(readyOn)).toEqual([0, 1, 0]); expect(nextIn(a)).toBe(4); expect(nextIn(c)).toBe(8); });
  it('gives you what is dry and keeps the rest, or all of it as it is', () => { const r = rack(), p = pack(['raw', 2], ['hide', 1]); hang(r, 'raw', p); hang(r, 'hide', p); dries(r, 8); expect(takeDown(r, p)).toEqual([{ id: 'dried', n: 2 }]); expect(r.dry!.length).toBe(1); expect(takeDown(r, p, true)).toEqual([{ id: 'hide', n: 1 }]); expect(r.dry).toBeUndefined(); });
  it('loses nothing when your pack is full', () => { const r = rack(), p = pack(['raw', 1]); hang(r, 'raw', p); dries(r, 99); const full = new Pack(); for (let i = 0; i < full.places; i++) full.add({ id: 'bat', n: 1 }); expect(takeDown(r, full)).toEqual([]); expect(readyOn(r)).toBe(1); });
  it('is still hanging there after a save, and for the other player', () => { const r = rack(); hang(r, 'raw', pack(['raw', 2])); dries(r, 3.5); const [back] = JSON.parse(JSON.stringify(keepThings([r]))).map(unkept); expect(back.dry).toEqual(r.dry); expect(hungOf(JSON.parse(JSON.stringify(hungRow(r.dry))))).toEqual([{ id: 'raw', h: 3 }, { id: 'raw', h: 3 }]); });
  it('takes no nonsense out of a save', () => { expect(hungOf('x')).toEqual([]); expect(hungOf([['gun', 1], ['raw', 'x'], ['raw', 99], ['raw', -2], null])).toEqual([{ id: 'raw', h: 8 }, { id: 'raw', h: 0 }]); expect(hungOf(Array.from({ length: 50 }, () => ['raw', 1])).length).toBe(DRYING.hooks); });
  it('says what it does', () => { const r = rack(); expect(rackText(r, false)).toContain('Nothing'); hang(r, 'fish', pack(['fish', 1])); expect(rackText(r, false)).toContain('8 hours'); expect(rackText(r, true)).toContain('4 hours'); dries(r, 99); expect(isDone(r.dry![0])).toBe(true); expect(rackText(r, false)).toContain('1 dry'); for (const id of DRY_IDS) expect(ITEMS[DRIES[id].to]).toBeTruthy(); });
});
describe('a sealed rain barrel', () => {
  it('holds more, and stays sealed when you save it or carry it', () => { const b = thingOf('rain_barrel', at, '', [], 0); fills(b, 99); expect(b.rain).toBe(RAIN.leaky); expect(gauge(b, 'open')).toContain('pitch'); b.tight = true; fills(b, 99); expect(b.rain).toBe(RAIN.holds); const [back] = keepThings([b]).map(unkept); expect([back.tight, back.rain]).toEqual([true, RAIN.holds]); delete b.rain; expect(thingAt('rain_barrel', at, keptOf({ is: 'thing', p: b })).tight).toBe(true); });
});
it('asks ten sticks and four ropes for a tent', () => { expect(TENT).toEqual({ branch: 10, rope: 4, tarp: 2 }); });
