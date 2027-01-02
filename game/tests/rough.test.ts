import { describe, expect, it } from 'vitest';
import { cutsOf } from '../src/animals/cutting';
import { thingOf, type Placed } from '../src/build/furnish';
import { craft } from '../src/camp/craft';
import { dries, hang, takeDown } from '../src/camp/dryRack';
import { FOODS, SALT } from '../src/camp/numbers';
import { prepare } from '../src/camp/prep';
import { putOn, takeOff, RECIPES } from '../src/camp/recipes';
import { Pack, Pockets, item, type ItemId } from '../src/loot/loot';
import { goodsIn } from '../src/loot/shops';

const luck = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647, AT = { x: 0, y: 0, z: 0 }, rack = (): Placed => thingOf('drying_rack', { ...AT, yaw: 0 }, '', [], 0), pack = (...all: [ItemId, number][]) => { const p = new Pack(); for (const [id, n] of all) p.add({ id, n }); return p; };
describe('what you cook with when you rough it', () => {
  it('fat comes off big animals, and melts to tallow that keeps for a month', () => { expect(cutsOf('rabbit', 'hunting').some((s) => s.id === 'fat')).toBe(false); const p = pack(['fat', 2]), d = putOn(AT, 'tallow', 2, p)!; d.secs = RECIPES.tallow.secs; expect(takeOff(d)).toEqual([{ id: 'tallow', n: 2 }]); expect(item('tallow').keeps).toBe(30 * 24); });
  it('vegetables, berries and corn dry on the rack, and the corn goes through the mortar', () => { const r = rack(), p = pack(['carrot', 1], ['onion', 1], ['oyster', 1], ['huckle', 1], ['strawberry', 1], ['corn', 2]); for (const id of ['carrot', 'onion', 'oyster', 'huckle', 'strawberry', 'corn'] as const) hang(r, id, p); dries(r, 14); takeDown(r, p); expect(['dryVeg', 'dryBerries', 'dryCorn'].map((id) => p.count(id as ItemId))).toEqual([3, 2, 2]); prepare('meal', p); expect(p.count('cornmeal')).toBe(2); });
  it('salt is in kitchens, the diner and the grocery store, and a block from the feed store is good for twenty', () => { const p = pack(['saltBlock', 1]); craft(p, 'salt'); expect(p.count('salt')).toBe(SALT.block); for (const shop of ['diner', 'grocery'] as const) expect(goodsIn(shop, { spot: 'till' })!.of.salt).toBeGreaterThan(0); expect(goodsIn('feed', { spot: 'till' })!.of.saltBlock).toBeGreaterThan(0); const k = new Pockets(luck(5)); let salts = 0; for (let i = 0; i < 400; i++) if (k.in('cupboard').some((s) => s.id === 'salt')) salts++; expect(salts).toBeGreaterThan(30); });
  it('keeps as long as it says', () => { for (const [id, f] of Object.entries(FOODS)) expect(item(id as ItemId).keeps, id).toBe((f as { keeps?: number }).keeps); });
});
