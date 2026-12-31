import { describe, expect, it } from 'vitest';
import { dose, hotbar, task } from '../src/hud/rules';
import { Pack } from '../src/loot/loot';
import { restore } from '../src/save/save';
import { BAD, STRIPS, Wound } from '../src/life/wound';

const packOf = (...s: [id: 'cloth' | 'bandage' | 'candy', n: number][]) => { const p = new Pack(); for (const [id, n] of s) p.add({ id, n }); return p; };
describe('a bad wound', () => {
  it('opens when something leaves you under half your health, and says so once', () => {
    const w = new Wound(); expect(w.hit(BAD + 1)).toBe(false); expect(w.open).toBe(false);
    expect(w.hit(BAD - 1)).toBe(true); expect(w.open).toBe(true); expect(w.hit(BAD - 20)).toBe(false);
  });
  it('is not what kills you', () => { const w = new Wound(); expect(w.hit(0)).toBe(false); expect(w.open).toBe(false); });
  it('does not get better by itself, and hunger still wears you down', () => { const w = new Wound(true); expect(w.mends(12)).toBe(0); expect(w.mends(-0.5)).toBe(-0.5); });
  it('gets better again once it is seen to', () => { const w = new Wound(true); w.shut(); expect(w.mends(12)).toBe(12); });
});
describe('seeing to it yourself', () => {
  it('takes medicine first, and two pieces of cloth if there is none', () => {
    expect(dose(packOf(['cloth', 4], ['bandage', 1]), 40, true)).toBe('bandage');
    expect(dose(packOf(['cloth', STRIPS]), 40, true)).toBe('cloth'); expect(dose(packOf(['cloth', STRIPS - 1]), 40, true)).toBeNull();
  });
  it('wastes no cloth on a scratch', () => expect(dose(packOf(['cloth', 9]), 80, false)).toBeNull());
  it('shows the cloth on the medicine slot', () => { const at = { held: 'pistol', food: 90, water: 90, using: null } as const; expect(hotbar(packOf(['cloth', 6]), { ...at, health: 40, wound: true }).at(-1)).toMatchObject({ what: 'cloth', n: 6 }); });
  it('is the next thing to do, also above the health where that was said before', () => {
    const at = { health: 45, food: 90, water: 90, hour: 12, loaded: 12, camp: true }, key = { medicine: 'H', eat: 'Q' } as never;
    expect(task(packOf(['cloth', 2]), { ...at, wound: true }, key)?.title).toBe('Treat your wounds'); expect(task(packOf(), { ...at, wound: true }, key)).toMatchObject({ title: 'Find medicine', more: expect.stringContaining('cloth') });
    expect(task(packOf(['cloth', 2]), at, key)?.title).not.toBe('Treat your wounds');
  });
});
describe('a save', () => {
  const kept = { v: 1, hours: 8, home: { x: 0, z: 0, yaw: 0 }, health: 40 };
  it('keeps an open wound', () => expect(restore({ ...kept, wound: true })?.wound).toBe(true));
  it('from before there were any has none', () => expect(restore(kept)?.wound).toBeUndefined());
});
