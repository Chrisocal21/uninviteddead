/** The old woman with the barge: her days, what she has, fair swaps, and what she remembers. */
import { describe, expect, it } from 'vitest';
import { isBig } from '../src/life/raid';
import { mulberry32 } from '../src/land/util/rng';
import { ITEM_IDS, Pack, type ItemId } from '../src/loot/loot';
import { RECIPES } from '../src/camp/craft';
import { EVERY, FIRST, MOST, NEED, SHARE, cargo, castOff, fair, gives, givesFor, isHere, meet, onDeck, scared, shortOf, stepAt, stranger, swap, swapsFor, traded, visit, visitAt, type Deal } from '../src/trade/trader';
import { SHORT, WARES, asks, lotOf, wants, worthOf } from '../src/trade/worth';

const at = (day: number, hour: number) => (day - 1) * 24 + hour, packed = (all: Partial<Record<ItemId, number>>, places = 40) => { const p = new Pack(places); for (const [id, n] of Object.entries(all)) p.add({ id: id as ItemId, n: n! }); return p; }, on = (n: number, points = 0): Deal => ({ ...stranger(), n, points });
/** All you have and she has, at what she asks for it. */
const worth = (p: Pack) => p.stacks.reduce((s, k) => s + (Number.isFinite(asks(k.id)) ? asks(k.id) * k.n : 0), 0);

describe('her days', () => {
  it('she is there every few days, in the daytime, and not in between', () => {
    expect(isHere(at(FIRST, 6.9))).toBe(false); expect(isHere(at(FIRST, 7))).toBe(true); expect(isHere(at(FIRST, 18.9))).toBe(true); expect(isHere(at(FIRST, 19))).toBe(false); for (let k = 1; k < EVERY; k++) for (const h of [0, 9, 14, 22]) expect(isHere(at(FIRST + k, h))).toBe(false); expect(isHere(at(FIRST + EVERY, 12))).toBe(true); expect(isHere(at(1, 12))).toBe(false);
  });
  it('she says when she comes next, and it is true', () => { for (let h = 0; h < 24 * 60; h += 3.7) { const v = visitAt(h); expect(v.till).toBeGreaterThan(h); expect(isHere(h)).toBe(h >= v.from); expect(isHere(v.from + 0.1)).toBe(true); if (v.n) expect(visit(v.n - 1).till).toBeLessThanOrEqual(h); } });
  it('she is off early on the day of a big night', () => { const big = [0, 1, 2, 3, 4, 5, 6].map(visit).find((v) => isBig(v.day))!; expect(big).toBeDefined(); expect(big.till % 24).toBe(15); expect(visit(0).till % 24).toBe(19); });
});
describe('what she has', () => {
  it('is the same whenever you ask, other things each time, and always medicine and seeds', () => {
    const seen = new Set<string>(); for (let n = 0; n < 30; n++) for (const points of [0, 2, 5, 9]) { const all = cargo(on(n, points)); expect(all).toEqual(cargo(on(n, points))); expect(all.length).toBe([6, 9, 12, 14][stepAt(points)]); expect(new Set(all.map((s) => s.id)).size).toBe(all.length); for (const s of all) { expect(s.n).toBeGreaterThan(0); expect(asks(s.id)).toBeLessThan(Infinity); seen.add(s.id); } expect(all.some((s) => s.id === 'pills' || s.id === 'bandage')).toBe(true); expect(all.some((s) => s.id.endsWith('Seed'))).toBe(true); }
    expect(seen.size).toBeGreaterThan(20);
  });
  it('never has planks, nails, a gun, or more than a few rounds', () => { for (const w of WARES) { expect(['plank', 'nails', 'pump', 'rifle', 'revolver', 'target']).not.toContain(w.id); } expect(WARES.find((w) => w.id === 'rounds')!.few[1]).toBeLessThanOrEqual(12); expect(WARES.find((w) => w.id === 'shells')!.few[1]).toBeLessThanOrEqual(4); });
  it('the good things are for people she knows', () => { for (let n = 0; n < 30; n++) { expect(cargo(on(n)).some((s) => WARES.find((w) => w.id === s.id)!.step > 0)).toBe(false); expect(cargo(on(n, 5)).some((s) => WARES.find((w) => w.id === s.id)!.step === 2)).toBe(true); } });
  it('she is short of two things, other ones the next time, and you can get all of them here', () => { for (let n = 0; n < 40; n++) { const [a, b] = shortOf(n); expect(a).not.toBe(b); expect(shortOf(n + 1)).not.toEqual([a, b]); for (const id of [a, b]) { expect(wants(id)).toBe(true); expect(ITEM_IDS).toContain(id); } } expect(new Set(Array.from({ length: 40 }, (_, n) => shortOf(n)).flat()).size).toBe(SHORT.length); });
});
describe('a fair swap', () => {
  it('she never gives more than 95 % of what she asks for the same thing, whoever you are', () => { for (const id of ITEM_IDS) for (let n = 0; n < 12; n++) for (const points of [0, 2, 5, 9, 99]) for (const k of [0, 1, 5, 9, 30]) { const g = gives(on(n, points), id, k); if (wants(id)) expect(g, id).toBeLessThanOrEqual(MOST * asks(id) + 1e-9); else expect(g).toBe(0); } });
  it('no round of swaps leaves you with more than you came with', () => {
    for (let seed = 0; seed < 60; seed++) {
      const rnd = mulberry32(seed + 1), d = on(seed % 14, [0, 2, 5, 9][seed % 4]), p = packed({ fish: 8, corn: 12, onion: 9, raw: 4, beans: 5, stew: 3, rounds: 24, gas: 1, parts: 9, pills: 3, cornSeed: 2 }, 99); let had = worth(p), done = 0;
      for (let i = 0; i < 40; i++) { const deck = onDeck(d); if (!deck.length) break; const all = swapsFor(d, p, deck[Math.floor(rnd() * deck.length)].id); if (!all.length) continue; expect(swap(d, p, all[Math.floor(rnd() * all.length)])).toBe('done'); done++; const now = worth(p); expect(now).toBeLessThan(had); had = now; } expect(done).toBeGreaterThan(1);
    }
  });
  it('nothing you can make by hand out of what she sells is worth more to her than it cost', () => { for (const r of Object.values(RECIPES)) { const cost = Object.entries(r.needs as Record<string, number>).reduce((s, [id, n]) => s + asks(id as ItemId) * n, 0), g = r.gives as { id: ItemId; n: number } | undefined; if (g && Number.isFinite(cost) && wants(g.id)) expect(MOST * asks(g.id) * g.n).toBeLessThanOrEqual(cost); } });
  it('planks and nails are nothing to her', () => { expect(wants('plank')).toBe(false); expect(wants('nails')).toBe(false); expect(swapsFor(on(0), packed({ plank: 60, nails: 200 }), cargo(on(0))[0].id)).toEqual([]); });
  it('is as few of yours as will do, and she takes it', () => {
    const d = on(0), want = cargo(d).find((s) => s.id !== 'beer')!.id, all = swapsFor(d, packed({ fish: 9, stew: 4, jerky: 9 }), want); expect(all.length).toBeGreaterThan(1); for (const s of all) { expect(fair(d, s)).toBe(true); expect(fair(d, { ...s, give: { ...s.give, n: s.give.n - 1 } })).toBe(false); }
  });
  it('what she is short of comes first and counts for more, until she has enough; more of the same counts for less', () => {
    const d = on(3), [need] = shortOf(3), k = lotOf(need); expect(gives(d, need, 0)).toBeCloseTo(asks(need) * SHARE[0] * 1.5); expect(gives(d, need, NEED * k)).toBeLessThan(gives(d, need, 0)); expect(gives(d, need, 10 * k)).toBe(0); const other = SHORT.find((id) => !shortOf(3).includes(id))!; expect(gives(d, other, 0)).toBeCloseTo(asks(other) * SHARE[0]); expect(gives(d, other, 4 * lotOf(other))).toBeLessThan(gives(d, other, 0)); expect(givesFor(d, need, 0)).toBe(0);
  });
  it('takes from you and gives to you, once, and the deck gets emptier', () => { const d = on(0), p = packed({ stew: 6, fish: 9 }), { id, n } = cargo(d)[0], [s] = swapsFor(d, p, id), had = p.count(s.give.id); expect(swap(d, p, s)).toBe('done'); expect(p.count(id)).toBe(s.get.n); expect(p.count(s.give.id)).toBe(had - s.give.n); expect(onDeck(d).find((k) => k.id === id)?.n ?? 0).toBe(n - s.get.n); expect(traded(d)).toBe(true); });
  it('changes nothing with a full pack, or when she has none left', () => { const d = on(0), p = new Pack(1); p.add({ id: 'stew', n: 5 }); const was = JSON.stringify(p.stacks), want = cargo(d).find((s) => p.room(s.id) === 0)!; expect(want).toBeDefined(); const [s] = swapsFor(d, p, want.id); expect(s).toBeDefined(); expect(swap(d, p, s)).toBe('full'); expect(JSON.stringify(p.stacks)).toBe(was); expect(traded(d)).toBe(false); d.sold[want.id] = want.n; expect(swap(d, p, s)).toBe('no'); expect(swapsFor(d, p, want.id)).toEqual([]); });
  it('is possible for somebody new: a day of fishing or a full garden gets you medicine', () => { for (let n = 0; n < 12; n++) { const d = on(n), med = cargo(d).find((s) => s.id === 'pills' || s.id === 'bandage')!; expect(swapsFor(d, packed({ fish: 4 }), med.id).length + swapsFor(d, packed({ corn: 14, potato: 14 }), med.id).length).toBeGreaterThan(0); } });
  it('every meal is worth more than nothing, and nothing that makes you sick is', () => { expect(worthOf('stew')!.ask).toBe(10); expect(worthOf('cooked')!.ask).toBe(6); for (const id of ['pink', 'burnt', 'scorched', 'baneberry', 'bait'] as ItemId[]) expect(wants(id), id).toBe(false); });
});
describe('what she remembers', () => {
  const trade = (d: Deal, id: ItemId, n: number) => { d.got[id] = (d.got[id] ?? 0) + n; return d; };
  it('she warms up slowly, by days and not by how much', () => { let d = on(0); expect(stepAt(d.points)).toBe(0); trade(d, 'soda', 90); d = meet(d, 1); expect(stepAt(d.points)).toBe(0); trade(d, 'soda', 1); d = meet(d, 2); expect(stepAt(d.points)).toBe(1); for (let n = 3; n < 12; n++) d = meet(trade(d, 'soda', 1), n); expect(stepAt(d.points)).toBe(3); });
  it('bringing what she was short of counts twice, and she keeps something good for you the next time only', () => {
    const [need] = shortOf(0), d = meet(trade(on(0), need, NEED * lotOf(need)), 1); expect(d.points).toBe(2); expect(d.kept).toBe(true); expect(d.brought).toBe(need); expect(cargo(d).length).toBeGreaterThanOrEqual(cargo({ ...d, kept: undefined }).length); expect(cargo(d)).not.toEqual(cargo({ ...d, kept: undefined })); expect(meet(d, 2).kept).toBeUndefined(); expect(meet(trade(on(0), need, NEED * lotOf(need)), 4).kept).toBeUndefined();
  });
  it('she does not mind if you stay away', () => { const d = on(2, 5); expect(meet(d, 9).points).toBe(5); expect(meet(d, 9).sold).toEqual({}); expect(meet(d, 1)).toBe(d); expect(meet({ ...d, last: 1 }, 9).last).toBe(1); });
  it('a shot beside her sends her off for this time, and she knows it the next', () => { const d = on(3, 5); scared(d); scared(d); expect(castOff(d)).toBe(true); expect(d.points).toBe(4); const next = meet(d, 4); expect(castOff(next)).toBe(false); expect(next.shot).toBe(3); expect(meet(next, 6).shot).toBeUndefined(); });
});
