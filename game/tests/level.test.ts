import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { Companion, FIRST } from '../src/friend/companion';
import { BITE } from '../src/zombie/mind';
import { LEVELS, LEVEL_IDS, biteFor, dropBag, lastBag, spill, levelOf, whereTo, type Bag, type Level } from '../src/life/level';
import { Raid, sizeOf } from '../src/life/raid';
import { Pockets, type Stack } from '../src/loot/loot';
const at = (x: number) => ({ x, y: 0, z: 0 }), some = (): Stack[] => [{ id: 'beans', n: 2 }];
describe('how hard it is', () => {
  it('goes up from easy to hard in everything, and normal changes nothing', () => {
    const { easy, normal, hard } = LEVELS;
    for (const k of ['bite', 'dead', 'run', 'horde', 'break', 'needs', 'wake'] as const) { expect(normal[k]).toBe(1); expect(easy[k]).toBeLessThan(1); expect(hard[k]).toBeGreaterThan(1); }
    expect(easy.finds).toBeGreaterThan(1); expect(hard.finds).toBeLessThan(1); expect(LEVEL_IDS).toEqual(['easy', 'normal', 'hard']); expect(levelOf(undefined)).toBe('normal'); expect(levelOf('toString')).toBe('normal'); expect(levelOf('hard')).toBe('hard');
  });
  it('makes the horde bigger and finds rarer', () => {
    const r = new Raid(0, LEVELS.hard.horde); r.update(4 * 24 + 21, 0); expect(r.coming).toBe(Math.round(sizeOf(0) * 1.5));
    const n = (plenty: number) => { let s = 9, k = 0; const p = Object.assign(new Pockets(() => (s = (s * 16807) % 2147483647) / 2147483647), { plenty }); for (let i = 0; i < 3000; i++) k += Number(p.in('fridge').length > 0); return k; };
    expect(n(LEVELS.easy.finds)).toBeGreaterThan(n(1)); expect(n(LEVELS.hard.finds)).toBeLessThan(n(1));
  });
});
describe('your bag', () => {
  it('takes everything and stays where you fell; an empty pack leaves nothing', () => { const bags: Bag[] = [], pack = some(); dropBag(bags, pack, at(3), 5); expect(pack).toEqual([]); expect(bags).toEqual([{ ...at(3), stacks: some() }]); dropBag(bags, [], at(9), 5); expect(bags).toHaveLength(1); });
  it('on hard, only the last one waits, even if you die with nothing', () => { const bags: Bag[] = []; dropBag(bags, some(), at(1), 1); dropBag(bags, some(), at(2), 1); expect(bags.map((b) => b.x)).toEqual([2]); dropBag(bags, [], at(3), 1); expect(bags).toEqual([]); });
  it('is not the same as what your pack had no room for, which stays until you pick it up', () => {
    const bags: Bag[] = []; spill(bags, [{ id: 'can', n: 1 }], at(0)); expect(lastBag(bags)).toBeNull(); spill(bags, [{ id: 'can', n: 1 }, { id: 'plank', n: 2 }], at(1)); expect(bags).toEqual([{ ...at(0), spare: true, stacks: [{ id: 'can', n: 2 }, { id: 'plank', n: 2 }] }]);
    dropBag(bags, some(), at(20), 1); dropBag(bags, some(), at(40), 1); expect(bags.map((b) => b.x)).toEqual([0, 40]); expect(lastBag(bags)!.x).toBe(40); dropBag(bags, [], at(3), 1); expect(bags.map((b) => b.x)).toEqual([0]); spill(bags, [], at(90)); expect(bags).toHaveLength(1);
  });
  it('is found again by how far and which way', () => { const me = { x: 0, z: 0 }; expect(whereTo(me, { x: 0, z: -123 })).toBe('120 m north'); expect(whereTo(me, { x: 20, z: 20 })).toBe('28 m southeast'); expect(whereTo(me, { x: -80, z: 0 })).toBe('80 m west'); expect(whereTo(me, { x: 1, z: 1 })).toBe('Right here'); });
});

describe('a bite', () => {
  it('follows the level for your companion just as it does for you', () => {
    expect(biteFor(LEVELS.normal)).toBe(BITE); expect(biteFor(LEVELS.easy)).toBeLessThan(BITE); expect(biteFor(LEVELS.hard)).toBeGreaterThan(BITE);
    const bitesToDown = (l: Level) => { const m = new Companion({ ...FIRST, met: true, health: 100 }); let n = 1; while (!m.hurt(biteFor(l))) n++; return n; };
    expect([LEVELS.easy, LEVELS.normal, LEVELS.hard].map(bitesToDown)).toEqual([12, 8, 5]);
  });
  it('is what the game takes off both of you when one of them gets you', () => {
    const bitten = readFileSync(new URL('../src/main.ts', import.meta.url), 'utf8').split('\n').find((l) => l.includes('bitten: (')) ?? '';
    expect(bitten.match(/biteFor\(hard\(\)\)/g)?.length).toBe(2); expect(bitten).not.toMatch(/\bBITE\b/);
  });
});
