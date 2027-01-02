/** From the deer to the grate: grind, crush, mix, and four of them side by side over the fire. */
import { describe, expect, it } from 'vitest';
import { HOBS, HOOK, dishesAt, freeOn, lookedAt, placeAt, placeOn, placesFor, type HobKind } from '../src/camp/hobs';
import { RECIPES as HAND, TABLES, TABLE_IDS } from '../src/camp/craft';
import { FLAT, LONGEST, PREPS, PREP_IDS, TABLE, batch, prepare, sayPrep, secsFor, wanting } from '../src/camp/prep';
import { POT, RECIPES, STILL_RAW, addTo, bowlOf, cook, goodsOf, perPlace, portions, putOn, stageAt, takeOff, type Dish } from '../src/camp/recipes';
import { furn } from '../src/build/furnish';
import { Pack, item, type ItemId } from '../src/loot/loot';
import { doing, overAndOver, reachAt } from '../src/player/deeds';
import { Use } from '../src/player/use';
import { CAMPS, ROUND } from '../src/world/camps';

const pack = (...s: [ItemId, number][]) => { const p = new Pack(); for (const [id, n] of s) p.add({ id, n }); return p; }, FIRE = { x: 10, y: 2, z: -5, yaw: 0.7 };
const run = (p: Pack) => (['cut', 'grind', 'crush', 'mix'] as const).map((id) => prepare(id, p).made);

describe('the prep table', () => {
  it('takes one deer through in four goes, however much it is', () => {
    const p = pack(['raw', 4], ['nettle', 2], ['onion', 2]); expect(run(p)).toEqual([6, 4, 4, 8]); expect(p.count('patty')).toBe(8); for (const id of ['raw', 'cubes', 'nettle', 'onion', 'chopped', 'ground', 'rub'] as const) expect(p.count(id), id).toBe(0);
  });
  it('never takes long, and more of it takes a little longer', () => { for (const id of PREP_IDS) { expect(secsFor(id, 1)).toBeLessThan(3); expect(secsFor(id, 4)).toBeGreaterThan(secsFor(id, 1)); expect(secsFor(id, 99)).toBe(LONGEST); } });
  it('cuts and crushes only as many greens as the meat needs, so there are onions left for a stew', () => {
    const p = pack(['raw', 2], ['nettle', 8], ['onion', 8]); expect(batch('cut', p)).toBe(3); prepare('cut', p); expect([p.count('cubes'), p.count('chopped'), p.count('onion')]).toEqual([2, 1, 7]); expect(batch('crush', p)).toBe(1); prepare('crush', p); expect([batch('cut', p), batch('crush', p), p.count('nettle')]).toEqual([0, 0, 7]);
    expect(batch('cut', pack(['onion', 8]))).toBe(1); expect(batch('cut', pack(['raw', 3]))).toBe(3); expect(batch('grind', pack(['raw', 3]))).toBe(0);
  });
  it('says what it will do, and what is missing', () => {
    expect(sayPrep('cut', pack(['raw', 1]))).toBe('cut up the steak'); expect(sayPrep('cut', pack(['raw', 4], ['onion', 2]))).toBe('cut up 4 steaks and 2 onions'); expect(sayPrep('grind', pack(['cubes', 4]))).toBe('grind 4 pieces of meat'); expect(sayPrep('crush', pack(['nettle', 1], ['chopped', 1]))).toBe('crush a nettle and an onion'); expect(sayPrep('mix', pack(['ground', 2], ['rub', 2]))).toBe('mix it and shape 4 patties');
    expect(wanting(pack())).toContain('raw steaks'); expect(wanting(pack(['ground', 1]))).toContain('nettles and onions'); expect(wanting(pack(['ground', 1], ['onion', 1]))).not.toContain('onion'); expect(prepare('grind', pack())).toEqual({ made: 0, say: 'Something is missing' });
    expect(prepare('cut', pack(['raw', 2], ['onion', 1])).say).toBe('Ready: Cut meat x2, Chopped onion');
  });
  it('loses nothing when the pack is full', () => {
    const p = new Pack(2); p.add({ id: 'ground', n: 6 }); p.add({ id: 'rub', n: 12 }); const { made, say } = prepare('mix', p); expect(made).toBe(0); expect(say).toBe('Your pack is full'); expect([p.count('ground'), p.count('rub'), p.count('patty')]).toEqual([6, 12, 0]);
  });
  it('has everything on it, and nothing over the edge', () => { const { x0, x1, z0, z1, y1, does } = furn('prep'); expect(does).toBe('prep'); expect([x1 - x0, z1 - z0, y1]).toEqual([TABLE.long, TABLE.deep, TABLE.high]); for (const [at, r] of [[TABLE.grinder, 0.09], [TABLE.tray, 0.078], [TABLE.mortar, 0.066], [TABLE.bowl, 0.13], [TABLE.board, 0.22]] as const) { expect(at.x - r).toBeGreaterThan(0); expect(at.x + r).toBeLessThan(TABLE.long); expect(at.z).toBeGreaterThan(0.1); expect(at.z).toBeLessThan(TABLE.deep - 0.1); } });
});

describe('the hand at it', () => {
  const at = (id: (typeof PREP_IDS)[number], n: number) => { const u = new Use(), { how } = PREPS[id], long = secsFor(id, n), ks: number[] = []; expect(u.start('search', how, undefined, long)).toBe(true); let done = 0; for (let t = 0; t < long + 2; t += 1 / 60) { if (u.update(1 / 60)) done = t; if (u.deed) ks.push(u.deed.k); } return { ks, done, long, how }; };
  it('goes over and over for as long as it takes, and never jumps', () => {
    for (const id of PREP_IDS) for (const n of [1, 3, 9]) { const { ks, done, long, how } = at(id, n); expect(done).toBeCloseTo(long, 1); let was = reachAt(how, ks[0]); for (const k of ks) { const now = reachAt(how, k); expect(Math.hypot(...now.at.map((v, j) => v - was.at[j])), `${id} ${n} at ${k}`).toBeLessThan(0.075); was = now; } }
  });
  it('turns the crank always the same way, and comes round to where it was', () => { const { beat, round } = doing('crank'); expect(round).toBe(true); const a = reachAt('crank', 0.3).at, b = reachAt('crank', 0.7).at; expect(Math.hypot(...a.map((v, i) => v - b[i]))).toBeLessThan(1e-6); expect(overAndOver('crank', 99, 5)).toBe(0.7); expect(beat).toBeGreaterThan(0.5); });
});

describe('four places round the fire', () => {
  const kinds: HobKind[] = ['ring', 'camp', 'tripod', 'barrel', 'stove'], lay = (all: Dish[], n: number, p: Pack) => { for (let i = 0; i < n; i++) { const free = freeOn(all, FIRE, 'ring', 'grate'); if (!free.length) return; const d = putOn(FIRE, 'patties', 1, p, free[0]); if (d) all.push(d); } };
  it('has nothing right over the flames, but what hangs from a hook', () => { for (const k of kinds) for (const i of placesFor(k, 'fire')) { const { u, v } = placeAt(k, i); expect(Math.hypot(u, v), k).toBeGreaterThan(0.14); } expect(placesFor('tripod', 'pot')).toEqual([HOOK]); expect(placeAt('tripod', HOOK)).toMatchObject({ u: 0, v: 0 }); });
  it('has room for a pan on each, side by side and on the grate', () => {
    for (const k of kinds) { const r = 0.131 * HOBS[k].size, all = placesFor(k, 'fire').map((i) => placeAt(k, i)); expect(all).toHaveLength(k === 'stove' ? 2 : 4); for (const a of all) for (const b of all) if (a !== b) expect(Math.hypot(a.u - b.u, a.v - b.v), k).toBeGreaterThan(r * 2 - 0.002); const g = HOBS[k].grate; if (g) for (const a of all) expect(Math.hypot(a.u, a.v) + r, k).toBeLessThan(0.35 * g.size); }
  });
  it('points every handle away from the fire', () => { for (const k of kinds) for (const i of placesFor(k, 'fire')) { const { u, v, turn } = placeAt(k, i); expect(u * Math.cos(turn) - v * Math.sin(turn), `${k} ${i}`).toBeGreaterThan(0.05); } });
  it('takes four patties, one on each, and no fifth', () => { const all: Dish[] = [], p = pack(['patty', 6]); lay(all, 6, p); expect(all.map((d) => d.slot)).toEqual([0, 1, 2, 3]); expect(p.count('patty')).toBe(2); expect(dishesAt(all, FIRE)).toHaveLength(4); expect(dishesAt(all, { x: 12, z: -5 })).toHaveLength(0); expect(freeOn(all, FIRE, 'ring', 'fire')).toEqual([]); });
  it('lets a pan and a pot stand next to them', () => { const all: Dish[] = [], p = pack(['patty', 2], ['potato', 2], ['raw', 1], ['carrot', 2], ['river', 1]); lay(all, 2, p); all.push(putOn(FIRE, 'potatoes', 1, p, freeOn(all, FIRE, 'ring', 'fire')[0])!, putOn(FIRE, 'stew', 1, p, 3)!); expect(all.map((d) => d.slot)).toEqual([0, 1, 2, 3]); });
  it('needs a pan for them on a stove, and two fit in it', () => { expect(perPlace('patties', true)).toBe(2); expect(perPlace('patties', false)).toBe(1); expect(portions('patties', pack(['patty', 9]), 2)).toBe(2); });
  it('knows which one you look at', () => {
    const spots = [0, 1, 2, 3].map((i) => placeOn(FIRE, 'ring', i)), eye = { x: 10.9, y: 3.6, z: -4.2 }; spots.forEach((s, i) => { const d = Math.hypot(s.x - eye.x, s.y - eye.y, s.z - eye.z); expect(lookedAt(eye, { x: (s.x - eye.x) / d, y: (s.y - eye.y) / d, z: (s.z - eye.z) / d }, spots)).toBe(i); }); expect(lookedAt(eye, { x: 0, y: 1, z: 0 }, spots)).toBe(-1); expect(lookedAt(eye, { x: 1, y: 0, z: 0 }, spots)).toBe(-1);
  });
  it('leaves the pan of a camp on a place of its own, and out of the middle', () => { for (const c of CAMPS) { const p = c.parts.find((q) => q.what === 'frying_pan' && q.up === HOBS.camp.top); if (!p) continue; const { u, v } = placeAt('camp', 0); expect(Math.hypot(p.x + ROUND * Math.cos(p.yaw) - u, p.z - ROUND * Math.sin(p.yaw) - v)).toBeLessThan(1e-6); expect(placesFor('camp', 'grate')).not.toContain(0); } });
});

describe('a patty on the fire', () => {
  const at = (k: number): Dish => ({ ...putOn(FIRE, 'patties', 1, pack(['patty', 1]), 0)!, secs: RECIPES.patties.secs * k });
  it('comes off as it is: raw, red in the middle, right, a bit black, or burnt', () => { expect([0, STILL_RAW + 0.01, 0.95, 1.2, 1.9, 3].map((k) => takeOff(at(k))![0].id)).toEqual(['patty', 'pink', 'pink', 'patties', 'scorched', 'burnt']); });
  it('makes you sick when it is still red, and can go back on', () => { expect(item('pink').ills).toBeGreaterThan(0); const p = pack(['pink', 1]); expect(putOn(FIRE, 'patties', 1, p, 0)).toBeTruthy(); expect(p.count('pink')).toBe(0); });
  it('gives more than the same meat on its own, and does two things', () => { expect(item('patties').feeds! * PREPS.mix.gives.n).toBeGreaterThan(item('cooked').feeds!); expect(RECIPES.patties.also.what).not.toBe(RECIPES.patties.buff.what); });
  it('leaves you time to come back, but not all day', () => { const { secs } = RECIPES.patties; expect(stageAt('patties', secs * 1.6)).toBe('done'); expect(secs * 0.6).toBeGreaterThan(20); expect(secs * 2.4).toBeLessThan(150); });
});

describe('a pot', () => {
  const makings = (): [ItemId, number][] => [['raw', 1], ['carrot', 2], ['river', 1]], stew = () => putOn(FIRE, 'stew', 1, pack(...makings()), HOOK)!;
  it('never burns, however long you are away, and what lies on iron does', () => { const d = stew(); for (let i = 0; i < 5; i++) cook(d, 3600); expect(stageAt(d.id, d.secs)).toBe('done'); expect(takeOff(d)![0].id).toBe('stew'); const p = putOn(FIRE, 'patties', 2, pack(['patty', 2]), 0)!; cook(p, 3600); expect(stageAt(p.id, p.secs)).toBe('burnt'); });
  it('gives a bowl at a time until it is empty, and the bottles back with the first', () => { const d = stew(); expect(bowlOf(d)).toBeNull(); d.n = 3; cook(d, 999); expect(bowlOf(d)).toEqual([{ id: 'stew', n: 1, mix: ':raw,carrot' }, { id: 'bottle', n: 1 }]); expect(bowlOf(d)).toEqual([{ id: 'stew', n: 1, mix: ':raw,carrot' }]); expect(bowlOf(d)).toHaveLength(1); expect(d.n).toBe(0); expect(bowlOf(d)).toBeNull(); });
  it('takes more of the same, up to the brim, and has to cook again for that', () => { const d = stew(); cook(d, 999); const p = pack(['raw', 9], ['carrot', 8], ['potato', 8], ['river', 3], ['water', 3]); for (let i = 0; i < 4; i++) p.add({ id: 'river', n: 3 }); expect(addTo(d, 3, p)).toBe(3); expect(d.n).toBe(4); expect(stageAt(d.id, d.secs)).not.toBe('done'); cook(d, 999); expect(stageAt(d.id, d.secs)).toBe('done'); expect(addTo({ ...d, n: POT }, 1, p)).toBe(0); expect(addTo(putOn(FIRE, 'patties', 1, pack(['patty', 2]), 0)!, 1, pack(['patty', 2]))).toBe(0); });
  it('heals an old save where it had burned', () => { const d = { ...stew(), secs: 9999 }; cook(d, 1); expect(stageAt(d.id, d.secs)).toBe('done'); });
});

describe('the rest of the table', () => {
  it('makes skewers, flour, dough and a burger, and gives the bottle back', () => {
    const p = pack(['cubes', 2], ['chopped', 3], ['branch', 2], ['cattail', 2], ['river', 1], ['patties', 1]); expect(prepare('thread', p).made).toBe(4); expect(prepare('mill', p).made).toBe(2); expect(batch('dough', p)).toBe(2); expect(prepare('dough', p).made).toBe(2); expect([p.count('river'), p.count('bottle')]).toEqual([0, 1]);
    p.add({ id: 'bread', n: 1 }); expect(prepare('burger', p)).toEqual({ made: 1, say: 'Ready: Venison burger' }); expect(goodsOf('burger')).toHaveLength(2); expect(batch('dough', pack(['flour', 3]))).toBe(0);
  });
  it('says every job in plain words', () => { const p = pack(['raw', 2], ['cubes', 2], ['ground', 2], ['rub', 1], ['nettle', 2], ['chopped', 2], ['onion', 2], ['branch', 2], ['cattail', 2], ['flour', 2], ['water', 1], ['patties', 2], ['bread', 2]); for (const id of PREP_IDS) { const s = sayPrep(id, p); expect(s, id).toMatch(/^[a-z]/); expect(s, id).not.toMatch(/undefined|NaN/); } });
  it('needs nothing but a knife for some of it', () => { expect(FLAT).toContain('cut'); expect(FLAT).not.toContain('grind'); expect(FLAT).not.toContain('crush'); });
  it('stands on what you have to go out for', () => { for (const id of TABLE_IDS) { expect(furn(id).made).toBe(true); expect(Object.keys(TABLES[id].needs).length).toBeGreaterThan(3); expect(furn(id).cost).toEqual(TABLES[id].needs); } });
  it('has the better things to make at the crafting table, and what keeps you alive in your hands', () => { expect(HAND.rough).not.toHaveProperty('table'); expect(HAND.planks).not.toHaveProperty('table'); expect(HAND.rod.table).toBe(true); expect(HAND.bait.table).toBe(true); });
});
