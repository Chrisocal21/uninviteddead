import { describe, expect, it } from 'vitest';
import { cutsOf } from '../src/animals/cutting';
import { thingOf, type Placed } from '../src/build/furnish';
import { craft } from '../src/camp/craft';
import { dries, hang, takeDown } from '../src/camp/dryRack';
import { blend, mixOf, readMix } from '../src/camp/mix';
import { FOODS, MIXES, SALT } from '../src/camp/numbers';
import { batch, prepare } from '../src/camp/prep';
import { addTo, bowlOf, dishesOf, goodsOf, portions, putOn, takeOff, RECIPES } from '../src/camp/recipes';
import { thingsOf, things } from '../src/net/msg';
import { Pack, Pockets, item, type ItemId } from '../src/loot/loot';
import { goodsIn } from '../src/loot/shops';

const luck = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647, AT = { x: 0, y: 0, z: 0 }, rack = (): Placed => thingOf('drying_rack', { ...AT, yaw: 0 }, '', [], 0), pack = (...all: [ItemId, number][]) => { const p = new Pack(); for (const [id, n] of all) p.add({ id, n }); return p; };
describe('what you cook with when you rough it', () => {
  it('fat comes off big animals, and melts to tallow that keeps for a month', () => { expect(cutsOf('rabbit', 'hunting').some((s) => s.id === 'fat')).toBe(false); const p = pack(['fat', 2]), d = putOn(AT, 'tallow', 2, p)!; d.secs = RECIPES.tallow.secs; expect(takeOff(d)).toEqual([{ id: 'tallow', n: 2 }]); expect(item('tallow').keeps).toBe(30 * 24); });
  it('vegetables, berries and corn dry on the rack, and the corn goes through the mortar', () => { const r = rack(), p = pack(['carrot', 1], ['onion', 1], ['oyster', 1], ['huckle', 1], ['strawberry', 1], ['corn', 2]); for (const id of ['carrot', 'onion', 'oyster', 'huckle', 'strawberry', 'corn'] as const) hang(r, id, p); dries(r, 14); takeDown(r, p); expect(['dryVeg', 'dryBerries', 'dryCorn'].map((id) => p.count(id as ItemId))).toEqual([3, 2, 2]); prepare('meal', p); expect(p.count('cornmeal')).toBe(2); });
  it('salt is in kitchens, the diner and the grocery store, and a block from the feed store is good for twenty', () => { const p = pack(['saltBlock', 1]); craft(p, 'salt'); expect(p.count('salt')).toBe(SALT.block); for (const shop of ['diner', 'grocery'] as const) expect(goodsIn(shop, { spot: 'till' })!.of.salt).toBeGreaterThan(0); expect(goodsIn('feed', { spot: 'till' })!.of.saltBlock).toBeGreaterThan(0); const k = new Pockets(luck(5)); let salts = 0; for (let i = 0; i < 400; i++) if (k.in('cupboard').some((s) => s.id === 'salt')) salts++; expect(salts).toBeGreaterThan(30); });
  it('keeps as long as it says', () => { for (const [id, f] of Object.entries(FOODS)) expect(item(id as ItemId).keeps, id).toBe((f as { keeps?: number }).keeps); });
});
describe('mixes', () => {
  it('camp salt takes old pepper or dried herbs, at the table and by hand, and no more than it says', () => {
    for (const how of [(p: Pack) => { prepare('campSalt', p); }, (p: Pack) => { craft(p, 'campSalt'); }]) for (const spice of ['herbs', 'pepper'] as const) { const p = pack(['salt', 3], ['onion', 3], [spice, 3]); how(p); expect(p.count('campSalt')).toBe(MIXES.campSalt); expect([p.count('salt'), p.count('onion'), p.count(spice)]).toEqual([2, 2, 2]); }
    expect(batch('campSalt', pack(['salt', 1], ['onion', 1]))).toBe(0);
  });
  it('a bag of stew mix, water and any meat is a stew', () => { const p = pack(['dryVeg', 2], ['campSalt', 1]); prepare('stewMix', p); expect(p.count('stewMix')).toBe(2); p.add({ id: 'river', n: 1 }); p.add({ id: 'dried', n: 1 }); const d = putOn(AT, 'bagStew', 1, p)!; d.secs = RECIPES.bagStew.secs; expect(bowlOf(d)![0]).toMatchObject({ id: 'stew', n: 1 }); });
  it('sausage is ground meat, fat and camp salt', () => { const p = pack(['ground', 2], ['fat', 2], ['campSalt', 2]); prepare('sausage', p); expect(p.count('sausage')).toBe(4); expect(p.stacks).toHaveLength(1); });
});
describe('how a dish was made', () => {
  it('meat takes one camp salt if you want it, and keeps you warm for 3 hours then', () => { const p = pack(['raw', 2], ['campSalt', 1]); expect(portions('steak', p, 4)).toBe(2); expect(portions('steak', p, 4, ['salt'])).toBe(1); const d = putOn(AT, 'steak', 1, p, 0, ['salt'])!; expect(p.count('campSalt')).toBe(0); d.secs = RECIPES.steak.secs; const [s] = takeOff(d)!; expect(goodsOf('cooked', s.mix)).toEqual([{ what: 'warm', hours: 3 }]); expect(goodsOf('cooked')).toEqual([]); });
  it('tallow makes what a dish does last an hour longer', () => { expect(goodsOf('mushrooms', mixOf(['tallow']))[0].hours).toBe(goodsOf('mushrooms')[0].hours + 1); expect(goodsOf('potatoes', mixOf(['tallow']))).toEqual([{ what: 'full', hours: 1 }]); });
  it('salted and plain never lie on one pile, and you eat the one you picked', () => { const mix = mixOf(['salt'])!, p = new Pack(); p.add({ id: 'cooked', n: 1 }); p.add({ id: 'cooked', n: 2, mix }); p.add({ id: 'cooked', n: 1, mix }); expect(p.stacks.map((s) => s.n)).toEqual([1, 3]); p.take('cooked', mix); expect(p.stacks.map((s) => s.n)).toEqual([1, 2]); p.take('cooked', ''); expect(p.stacks.map((s) => s.mix)).toEqual([mix]); });
  it('comes through a save and to the other player, and nonsense does not', () => { const mix = mixOf(['salt'], ['carrot', 'raw'])!; expect(thingsOf(things([{ id: 'stew', n: 2, by: 5, mix }]))).toEqual([{ id: 'stew', n: 2, by: 5, mix }]); expect(thingsOf(things([{ id: 'stew', n: 2, mix }]))).toEqual([{ id: 'stew', n: 2, mix }]); const d = { ...AT, id: 'stew', n: 1, secs: 3, used: [], mix }; expect(dishesOf([d, { ...d, mix: 'zz:gold,raw' }, { ...d, mix: 7 }]).map((q) => q.mix)).toEqual([mix, ':raw', undefined]); expect(readMix('zz:')).toEqual({}); });
  it('a pot is only called salted when all of it is', () => { expect(blend('s:raw', ':carrot')).toBe(':raw,carrot'); expect(blend('s:', 's:raw')).toBe('s:raw'); const p = pack(['carrot', 8], ['river', 4]), d = putOn(AT, 'vegBroth', 1, p)!; expect(addTo(d, 2, p)).toBe(2); expect(d.n).toBe(3); });
});
describe('food that keeps', () => {
  const days = (id: ItemId) => item(id).keeps! / 24;
  it('pemmican: dried meat, with or without salt, tallow and dried berries make two bars', () => { for (const meat of ['dried', 'saltJerky'] as const) { const p = pack([meat, 1], ['tallow', 1], ['dryBerries', 1]); craft(p, 'pemmican'); expect(p.stacks.map((s) => [s.id, s.n])).toEqual([['pemmican', 2]]); } expect(days('pemmican')).toBe(45); expect(goodsOf('pemmican')).toEqual([{ what: 'full', hours: 8 }, { what: 'strong', hours: 4 }]); });
  it('salt on the meat before the rack makes it keep twice as long', () => { const p = pack(['cubes', 3], ['salt', 3]), r = rack(); prepare('salted', p); expect(p.count('salted')).toBe(3); hang(r, 'salted', p); dries(r, 8); takeDown(r, p); expect(p.count('saltJerky')).toBe(3); expect(days('saltJerky')).toBe(2 * days('dried')); });
  it('a sausage dries on the rack in a day', () => { const p = pack(['sausage', 1]), r = rack(); hang(r, 'sausage', p); dries(r, 23); takeDown(r, p); expect(p.count('drySausage')).toBe(0); dries(r, 1); takeDown(r, p); expect(p.count('drySausage')).toBe(1); expect(goodsOf('drySausage')).toEqual([{ what: 'strong', hours: 5 }]); });
  it('hardtack is flour or cornmeal, and you keep the bottle', () => { for (const meal of ['flour', 'cornmeal'] as const) { const d = putOn(AT, 'hardtack', 1, pack([meal, 1], ['salt', 1], ['river', 1]))!; d.secs = RECIPES.hardtack.secs / 2; expect(takeOff(d)).toBeNull(); d.secs *= 2; expect(takeOff(d)).toEqual([{ id: 'hardtack', n: 2 }, { id: 'bottle', n: 1 }]); } expect(days('hardtack')).toBe(60); });
  it('corn is dried, then parched, then mixed with berries', () => { const d = putOn(AT, 'parched', 1, pack(['dryCorn', 1]))!; d.secs = RECIPES.parched.secs; const p = pack(['dryBerries', 1]); for (const s of takeOff(d)!) p.add(s); craft(p, 'trailMix'); expect(p.count('trailMix')).toBe(1); expect(goodsOf('trailMix')).toEqual([{ what: 'awake', hours: 5 }]); });
  it('the eating key leaves food for the road alone as long as there is anything else', () => { const hungry = { health: 100, food: 40, water: 100 }; expect(pack(['pemmican', 1], ['trailMix', 1], ['potato', 1]).useful(hungry)).toBe('potato'); expect(pack(['pemmican', 1]).useful(hungry)).toBe('pemmican'); });
});
