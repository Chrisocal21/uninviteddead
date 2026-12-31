import { describe, expect, it } from 'vitest';
import { mulberry32 } from '../src/land/util/rng';
import { ANSWERS, EXACT, ROUND, clap, behind, darker, dullness, exact, gapBetween, levelOf, roomOf, shares, side, spread } from '../src/sound/rules';
import { createStage } from '../src/sound/stage';

const home = {}, next = {};
describe('what is in the way', () => {
  it('leaves a sound as it is when nothing is', () => { for (const mine of [null, home]) expect(dullness({ clear: true, mine, its: mine, gap: false })).toBe(0); expect(darker(0)).toBeCloseTo(0); expect(levelOf(0)).toBe(1); });
  it('gets duller from a corner to a room, a wall, and two houses', () => {
    const all = [dullness({ clear: false, mine: null, its: null, gap: false }), dullness({ clear: false, mine: home, its: home, gap: false }), dullness({ clear: false, mine: home, its: null, gap: false }), dullness({ clear: false, mine: home, its: next, gap: false })];
    expect(all).toEqual([...all].sort((a, b) => a - b)); expect(new Set(all).size).toBe(4);
    for (let i = 1; i < all.length; i++) { expect(darker(all[i])).toBeLessThan(darker(all[i - 1])); expect(levelOf(all[i])).toBeLessThan(levelOf(all[i - 1])); }
  });
  it('is less so with a door open, and a little so through a window', () => {
    expect(dullness({ clear: false, mine: home, its: null, gap: true })).toBeLessThan(dullness({ clear: false, mine: home, its: null, gap: false }));
    expect(dullness({ clear: false, mine: home, its: next, gap: true })).toBeLessThan(1);
    const pane = dullness({ clear: true, mine: home, its: null, gap: false }); expect(pane).toBeGreaterThan(0); expect(pane).toBeLessThan(0.5); expect(dullness({ clear: true, mine: home, its: null, gap: true })).toBe(0);
  });
  it('never makes anything louder', () => { for (let d = -1; d <= 2; d += 0.1) { expect(levelOf(d)).toBeLessThanOrEqual(1); expect(levelOf(d)).toBeGreaterThan(0.5); expect(darker(d)).toBeLessThanOrEqual(0); expect(darker(d, 1)).toBeGreaterThanOrEqual(-20); } });
  it('only counts a door that is on the way', () => {
    const me = { x: 0, y: 1, z: 0 }, it_ = { x: 10, y: 1, z: 0 };
    expect(gapBetween(me, it_, [{ x: 5, z: 3 }])).toBe(true); expect(gapBetween(me, it_, [{ x: -9, z: 9 }])).toBe(false); expect(gapBetween(me, it_, [])).toBe(false);
  });
});

describe('where it comes from', () => {
  it('is as loud straight ahead as it was without a direction, and no ear is ever left with nothing', () => {
    for (const round of [ROUND, 0.5, 1]) { const { there, both } = shares(round); expect(there * Math.SQRT1_2 + both).toBeCloseTo(1); expect(both).toBeGreaterThan(0.2); const near = there + both; expect(near * near + both * both).toBeLessThanOrEqual(2.001); }
  });
  it('tells what is behind you from what is in front, also on plain speakers', () => {
    const ears = { at: { x: 5, y: 1.7, z: 5 }, ahead: { x: 0, y: 0, z: -1 } }, to = (x: number, z: number) => behind(ears, { x: 5 + x, y: 1.7, z: 5 + z });
    expect(to(0, -8)).toBe(0); expect(to(8, 0)).toBeCloseTo(0); expect(to(0, 8)).toBeCloseTo(1); expect(to(-6, 6)).toBeCloseTo(Math.SQRT1_2); expect(to(0, 0.1)).toBe(0); expect(darker(0, 1)).toBeLessThan(darker(0, 0));
  });
  it('knows your left from your right, wherever you look', () => {
    const up = { x: 0, y: 1, z: 0 }, at = { x: 0, y: 0, z: 0 };
    expect(side({ at, up, ahead: { x: 0, y: 0, z: -1 } }, { x: 4, y: 0, z: 0 })).toBeCloseTo(1); expect(side({ at, up, ahead: { x: 0, y: 0, z: 1 } }, { x: 4, y: 0, z: 0 })).toBeCloseTo(-1); expect(side({ at, up, ahead: { x: 1, y: 0, z: 0 } }, { x: 4, y: 0, z: 0 })).toBeCloseTo(0); expect(side({ at, up, ahead: { x: 0, y: 0, z: -1 } }, at)).toBe(0);
  });
  it('lets a river be all round you when you stand in it', () => { expect(spread(0, 20)).toBeCloseTo(0.9); expect(spread(20, 20)).toBeCloseTo(ROUND); expect(spread(500, 20)).toBeCloseTo(ROUND); expect(spread(10, 20)).toBeGreaterThan(ROUND); });
  it('gives the exact kind to the nearest', () => {
    expect(exact([], 40)).toBe(-1); expect(exact([1, 2, 3], 40)).toBe(-1); const full = Array.from({ length: EXACT }, (_, i) => 10 + i);
    expect(exact(full, 40)).toBeNull(); expect(exact(full, 3)).toBe(EXACT - 1); expect(exact([30, 5, 6], 10, 3)).toBe(0);
  });
});

describe('the room you are in', () => {
  it('knows a kitchen from a shop, a hall and a cellar', () => {
    expect(roomOf(null)).toBe('open'); expect(roomOf({ floor: 20, high: 2.6, under: 0, hard: false })).toBe('wood'); expect(roomOf({ floor: 90, high: 3.4, under: 0, hard: true })).toBe('shop');
    expect(roomOf({ floor: 200, high: 4.4, under: 0, hard: true })).toBe('hall'); expect(roomOf({ floor: 30, high: 2.2, under: 2, hard: true })).toBe('cellar');
    expect(roomOf({ floor: 154, high: 3.8, under: 0, hard: true })).toBe('hall'); expect(roomOf({ floor: 154, high: 3.8, under: 0, hard: false })).toBe('wood');
  });
  it('answers longer the bigger it is, and dies away', () => {
    expect(ANSWERS.wood.long).toBeLessThan(ANSWERS.shop.long); expect(ANSWERS.shop.long).toBeLessThan(ANSWERS.hall.long); expect(ANSWERS.cellar.bright).toBeLessThan(ANSWERS.wood.bright);
    const loud = (d: Float32Array, a: number, b: number) => { let e = 0; for (let i = Math.floor(a * d.length); i < Math.floor(b * d.length); i++) e += d[i] * d[i]; return Math.sqrt(e); };
    for (const a of Object.values(ANSWERS)) { const [l, r] = clap(a, 48000, mulberry32(1)); expect(l.length).toBe(Math.floor(a.long * 48000)); expect(l).not.toEqual(r); expect(l.every(Number.isFinite)).toBe(true); expect(l.slice(0, Math.floor(a.first * 48000) - 1).every((v) => v === 0)).toBe(true); expect(loud(l, 0.75, 1)).toBeLessThan(0.08 * loud(l, 0, 0.25)); expect(loud(l, 0, 1)).toBeCloseTo(1, 3); expect(a.loud).toBeLessThan(0.5); }
  });
});

it('says nothing, and breaks nothing, where there is no sound at all', () => {
  const s = createStage(null); s.warm(); s.answer(null as never, null as never); s.knows({ dull: () => 0, room: () => 'hall' }); s.update({ at: { x: 0, y: 0, z: 0 }, ahead: { x: 0, y: 0, z: -1 }, up: { x: 0, y: 1, z: 0 } }, 0.1); expect(s.state.live).toBe(0);
});
