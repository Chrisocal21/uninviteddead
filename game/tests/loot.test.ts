import { describe, expect, it } from 'vitest';
import { ITEMS, LIVES, PLACES, Pack, Pockets, type Kind, type Life } from '../src/loot/loot';

const luck = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
describe('what the dead have on them', () => {
  const p = new Pockets(luck(7)), N = 20000, found: string[] = [], kinds: Partial<Record<Kind, number>> = {}; let empty = 0, two = 0;
  for (let i = 0; i < N; i++) { const got = p.of(p.life()); if (!got.length) empty++; if (got.length > 1) two++; for (const s of got) { found.push(s.id); kinds[ITEMS[s.id].kind] = (kinds[ITEMS[s.id].kind] ?? 0) + 1; } }
  it('is usually nothing, and hardly ever two things', () => { expect(empty / N).toBeGreaterThan(0.62); expect(empty / N).toBeLessThan(0.76); expect(two / N).toBeLessThan(0.05); });
  it('is a weapon only rarely', () => { expect(kinds.handgun! / N).toBeLessThan(0.012); expect(kinds.melee! / N).toBeLessThan(0.035); expect(kinds.handgun).toBeGreaterThan(0); });
  it('hardly repeats itself', () => { let same = 0; for (let i = 1; i < found.length; i++) if (found[i] === found[i - 1]) same++; expect(same / found.length).toBeLessThan(0.06); expect(new Set(found).size).toBe(Object.keys(ITEMS).length); });
  it('depends on who they were', () => {
    const share = (l: Life, k: Kind) => { const q = new Pockets(luck(3)); let n = 0; for (let i = 0; i < 6000; i++) n += q.of(l).filter((s) => ITEMS[s.id].kind === k).length; return n; };
    expect(share('nurse', 'medic')).toBeGreaterThan(3 * share('neighbor', 'medic')); expect(share('hunter', 'ammo')).toBeGreaterThan(2 * share('worker', 'ammo')); expect(Object.keys(LIVES)).toHaveLength(5);
  });
});
describe('the pack', () => {
  it('stacks, fills up, and says what did not fit', () => { const k = new Pack(); expect(k.add({ id: 'rounds', n: 70 })).toBe(0); expect(k.stacks).toHaveLength(2); for (let i = 0; i < PLACES - 2; i++) expect(k.add({ id: 'bat', n: 1 })).toBe(0); expect(k.add({ id: 'bat', n: 1 })).toBe(1); expect(k.add({ id: 'rounds', n: 5 })).toBe(0); });
  it('picks the right remedy', () => { const k = new Pack(); expect(k.remedy(50)).toBeNull(); for (const id of ['pills', 'kit', 'bandage'] as const) k.add({ id, n: 1 }); expect(k.remedy(15)).toBe('pills'); expect(k.remedy(30)).toBe('bandage'); expect(k.remedy(95)).toBe('kit'); k.take('kit'); expect(k.remedy(95)).toBe('bandage'); });
});
