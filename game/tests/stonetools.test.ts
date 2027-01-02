import { describe, expect, it } from 'vitest';
import { canCraft, craft } from '../src/camp/craft';
import { chops, digs, shareOf } from '../src/camp/felling';
import { LASTS, ON_ROCK } from '../src/camp/numbers';
import { chip, stonesIn } from '../src/camp/rocks';
import { AXES, MELEE, isAxe, isHafted } from '../src/gun/rules';
import { wayOf } from '../src/gun/swing';
import { ITEMS, ITEM_IDS, Pack, Pockets, hand } from '../src/loot/loot';
import { lasts, left, wear } from '../src/loot/wear';
import { choices, type Stowed } from '../src/car/bed';
import { FIRST, keptOf } from '../src/friend/companion';
import { things, thingsOf } from '../src/net/msg';
import { about } from '../src/menu/rules';
import { restore } from '../src/save/save';

const keys = { eat: 'V', medicine: 'H' }, made = () => { const p = new Pack(); p.add({ id: 'branch', n: 2 }); p.add({ id: 'stones', n: 2 }); p.add({ id: 'rope', n: 4 }); return p; };
describe('the stone axe and the stone pickaxe', () => {
  it('are made by hand out of a stick, a stone and two ropes each', () => { const p = made(); expect(craft(p, 'stoneaxe').made).toBe(1); expect(p.count('rope')).toBe(2); expect(craft(p, 'pickaxe').made).toBe(1); expect(p.stacks.map((s) => s.id).sort()).toEqual(['pickaxe', 'stoneaxe']); expect(canCraft(p, 'stoneaxe')).toBe(false); });
  it('the axe cuts trees, slower than a hatchet and with less wood, and the pickaxe does not', () => {
    expect(isAxe('stoneaxe')).toBe(true); expect(isAxe('pickaxe')).toBe(false); expect(isHafted('pickaxe')).toBe(true); expect(wayOf('pickaxe', 1)).toBe('chop'); expect(AXES[0]).toBe('hatchet');
    for (const r of [0.1, 0.3, 0.8]) { expect(chops(r, 'stoneaxe')).toBeGreaterThan(chops(r)); expect(chops(r, 'fireaxe')).toBeLessThan(chops(r)); } expect([digs('fireaxe'), digs('hatchet'), digs('stoneaxe')]).toEqual([2, 3, 5]);
    expect([0, 1, 5, 10].map((n) => shareOf(n, 'stoneaxe'))).toEqual([0, 1, 3, 6]); expect(shareOf(10)).toBe(10); expect(MELEE.stoneaxe.damage).toBeLessThan(MELEE.hatchet.damage); expect(MELEE.stoneaxe.seconds).toBeGreaterThan(MELEE.hatchet.seconds);
  });
  it('wear out, the one you have begun first, and nothing else does', () => {
    const p = new Pack(); p.add({ id: 'stoneaxe', n: 1 }); p.add({ id: 'stoneaxe', n: 1 }); p.add({ id: 'hatchet', n: 1 }); let n = 1; while (!wear(p, 'stoneaxe')) n++; expect(n).toBe(LASTS.stoneaxe); expect(p.count('stoneaxe')).toBe(1); expect(left(p.stacks.find((s) => s.id === 'stoneaxe')!)).toBe(1);
    for (let i = 0; i < 500; i++) expect(wear(p, 'hatchet')).toBe(false); expect(p.count('hatchet')).toBe(1); expect(lasts('hatchet')).toBeNull(); expect(wear(p, 'pickaxe')).toBe(false);
  });
  it('stay as worn as they are in another pack, and in a save', () => {
    const a = new Pack(), b = new Pack(); a.add({ id: 'pickaxe', n: 1 }); wear(a, 'pickaxe', 20); hand(a, b, 0); expect(b.stacks[0].kept).toEqual({ worn: 20 }); expect(about(b.stacks[0], keys)).toContain('75 percent'); expect(about({ id: 'pickaxe', n: 1 }, keys)).toContain('new'); expect(about({ id: 'hatchet', n: 1 }, keys)).not.toMatch(/percent|new/);
    const back = (v: unknown) => restore({ v: 1, saw: true, hours: 5, home: { x: 0, y: 0, z: 0, yaw: 0 }, pack: [{ id: 'pickaxe', n: 1, kept: v }] })?.pack.find((s) => s.id === 'pickaxe')?.kept; expect(back({ worn: 20 })).toEqual({ worn: 20 }); expect(back({ worn: 1e9 })!.worn).toBeLessThan(LASTS.pickaxe); for (const junk of [undefined, null, 'x', { worn: -3 }, { worn: 'a' }]) expect(back(junk)).toBeUndefined();
  });
  it('stay as worn in the truck, with your companion, and for the other player', () => {
    const p = new Pack(); p.add({ id: 'stoneaxe', n: 1 }); wear(p, 'stoneaxe', 30); const bed: Stowed[] = []; choices(bed, 6, p, null, true, () => {}).find((c) => c.say.startsWith('put stone axe'))!.act(); expect(p.count('stoneaxe')).toBe(0); choices(bed, 6, p, null, true, () => {}).find((c) => c.say.startsWith('take stone axe'))!.act(); expect(p.stacks[0].kept).toEqual({ worn: 30 });
    expect(thingsOf(JSON.parse(JSON.stringify(things(p.stacks))))).toEqual([{ id: 'stoneaxe', n: 1, kept: { worn: 30 } }]); expect(thingsOf(things([{ id: 'corn', n: 2, by: 50 }, { id: 'hatchet', n: 1 }]))).toEqual([{ id: 'corn', n: 2, by: 50 }, { id: 'hatchet', n: 1 }]);
    expect(keptOf({ ...FIRST, pack: p.stacks }, FIRST, 800).pack[0].kept).toEqual({ worn: 30 });
  });
  it('a rock gives by its size, a big one about fifty, and no more than you can carry', () => {
    expect(stonesIn(0.1)).toBe(ON_ROCK.least); expect(stonesIn(0.8)).toBeGreaterThan(stonesIn(0.5)); expect(stonesIn(3)).toBe(50); let within = 50, got = 0, n = 0; while (within) { const c = chip(within, 99); got += c.got; within = c.within; n++; } expect(got).toBe(50); expect(n).toBeLessThan(LASTS.pickaxe); expect(chip(50, 0)).toEqual({ got: 0, within: 50 }); expect(chip(1, 9)).toEqual({ got: 1, within: 0 });
  });
  it('are only ever made, never found', () => { const p = new Pockets((() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })()); for (let i = 0; i < 4000; i++) for (const s of [...p.of(p.life()), ...p.in('chest')]) expect(['stoneaxe', 'pickaxe']).not.toContain(s.id); expect(ITEM_IDS).toContain('stoneaxe'); expect(ITEMS.pickaxe.name).toBe('Stone pickaxe'); });
});
