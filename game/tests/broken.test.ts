import { describe, expect, it } from 'vitest';
import { townHouse } from '../src/build/house';
import { fresh, spotOf, wear, worn, type Worn } from '../src/build/pieces';
import { mend, siegeOf, strike } from '../src/build/siege';
import { KEPT, NEW, NOW, type Years } from '../src/world/age';
import { SINCE, blown, lives, lost, paneOf, sinceNow, whole } from '../src/world/broken';
import { AREA, KIT, OPEN, PLOTS } from '../src/world/concrete';
import { doorsOf } from '../src/world/doors';
import { insideOf } from '../src/world/inside';
import { barsIn, type WindowLook } from '../src/world/facade';
import { Kit } from '../src/world/kit';
import { look } from '../src/build/skins';
import { crooked, dice, rag } from '../src/world/shards';
import { gapes, keepWays, stand, waysOf, weakest, work } from '../src/world/ways';

const OLD: Years = { age: NOW, fate: 'quiet' }, GOOD: Years = { age: KEPT, fate: 'kept' }, spots = Array.from({ length: 3000 }, (_, i) => [i * 1.31, i * -0.77] as const);
const insides = OPEN.map((o) => insideOf(PLOTS[o.plot], o.plan, () => 0)), ages = OPEN.map((o) => AREA.years[o.plot]), ways = (kept = {}, years: (Years | undefined)[] | undefined = ages) => waysOf(insides, doorsOf(insides), kept, years);
const state = (all: ReturnType<typeof ways>) => Object.fromEntries(all.map((w) => [w.key, w.glass]));

describe('windows after eighteen years', () => {
  it('are broken for about every third, for none where somebody looked after the house, and for none when the town is new', () => {
    expect(spots.filter(([x, z]) => lost(OLD, x, z, 0)).length / spots.length).toBeCloseTo(1 / 3, 1); expect(spots.some(([x, z]) => lost(GOOD, x, z, 0) || lost({ age: NEW, fate: 'fallen' }, x, z, 0) || lost(undefined, x, z, 0))).toBe(false);
  });
  it('have a luck of their own on each floor', () => { expect(spots.filter(([x, z]) => lost(OLD, x, z, 0) !== lost(OLD, x, z, 2.9)).length).toBeGreaterThan(500); });
  it('never gape on the ground floor of a building nobody can go into', () => {
    const low = spots.map(([x, z]) => paneOf(OLD, x, z, 0.7)), high = spots.map(([x, z]) => paneOf(OLD, x, z, 3.6)); expect(low).not.toContain('gapes'); expect(low).toContain('shut'); expect(low).toContain('cracked'); expect(high).toContain('gapes'); expect(high).not.toContain('shut');
  });
});

describe('the windows of buildings you can go into', () => {
  it('are about a third broken in a new game, none in the kept ones', () => {
    const all = ways().filter((w) => !w.door), aged = all.filter((w) => ages[insides.indexOf(w.s)].fate !== 'kept'), kept = all.filter((w) => !aged.includes(w)); expect(aged.filter((w) => !w.glass).length / aged.length).toBeGreaterThan(0.2); expect(aged.filter((w) => !w.glass).length / aged.length).toBeLessThan(0.45); expect(kept.every((w) => w.glass)).toBe(true);
  });
  it('are as the save says, whatever the years did', () => {
    const before = waysOf(insides, doorsOf(insides)), save = JSON.parse(JSON.stringify(keepWays(before))); expect(state(ways())).not.toEqual(state(before)); expect(state(ways(save))).toEqual(state(before));
    for (const w of before) if (!w.door) w.glass = true; expect(ways(JSON.parse(JSON.stringify(keepWays(before)))).every((w) => w.door || w.glass)).toBe(true);
  });
  it('are the old two in a building no save knows, when somebody lives there', () => { const old = ways({}, ages.map(() => undefined)); expect(state(old)).toEqual(state(waysOf(insides, doorsOf(insides)))); });
  it('let the dead in when they are broken, until they are boarded up', () => {
    const s = insides.find((r) => { const own = ways().filter((w) => w.s === r && !w.door); return own.some((w) => !w.glass); })!, own = ways().filter((w) => w.s === s); for (const w of own) if (w.door) w.door.open = false;
    const hole = own.find((w) => !w.door && !w.glass)!; expect(gapes(hole)).toBe(true); expect(gapes(weakest(own, stand(hole, true), () => 0)!)).toBe(true); for (const w of own) if (!w.door && !w.glass) work(w, 'board'); expect(own.some(gapes)).toBe(false);
  });
});

describe('the windows of houses made of pieces', () => {
  const plot = KIT.find((i) => i !== KIT[0] && AREA.years[i].fate !== 'kept' && townHouse(PLOTS[i], 1, 'quiet').pieces.filter((p) => p.gone).length > 1)!, house = () => townHouse(PLOTS[plot], 1, 'quiet').pieces, gone = (all: ReturnType<typeof house>) => all.filter((p) => p.kind === 'window' && p.gone).map(spotOf);
  it('are about a third broken, none in a kept one, and nothing else about the house changes', () => {
    const all = KIT.flatMap((i) => townHouse(PLOTS[i], 1, 'quiet').pieces.filter((p) => p.kind === 'window')); expect(all.filter((p) => p.gone).length / all.length).toBeGreaterThan(0.25); expect(all.filter((p) => p.gone).length / all.length).toBeLessThan(0.42);
    expect(townHouse(PLOTS[plot], KEPT, 'kept').pieces.some((p) => p.gone)).toBe(false); expect(house().map(({ gone: _, lost: __, ...p }) => p)).toEqual(townHouse(PLOTS[plot], 1).pieces);
  });
  it('are ways in for the dead, and shut again once they are mended', () => {
    const land = () => PLOTS[plot].floor - 0.2, all = house(), p = all.find((q) => q.kind === 'window' && q.gone && siegeOf(all, land).gates.some((g) => g.piece === q))!, gate = () => siegeOf(all, land).gates.find((g) => g.piece === p)!; expect(gapes(gate())).toBe(true); mend(p); expect(gate().glass).toBe(true); expect(gapes(gate())).toBe(false); expect(strike(p, all).gave).toBe('glass');
  });
  it('stay mended in a save, and stay broken when nobody touched them', () => {
    const all = house(), was = fresh(all), p = all.find((q) => q.gone)!; expect(worn(all, was)).toEqual({}); mend(p); const kept = JSON.parse(JSON.stringify(worn(all, was))), again = house(); wear(again, kept); expect(again.find((q) => spotOf(q) === spotOf(p))!.gone).toBeFalsy(); expect(gone(again)).toEqual(gone(all));
  });
  it('are whole in an old save where somebody lives there, and only there', () => {
    const q = PLOTS[plot], mid = { x: (q.p[0].x + q.p[2].x) / 2, z: (q.p[0].z + q.p[2].z) / 2 }, none = { rolls: [], boxes: [], things: [], built: [], houses: {} as Worn };
    expect(lives(q.p, { ...none, home: mid })).toBe(true); expect(lives(q.p, { ...none, home: mid, unslept: true })).toBe(false); expect(lives(q.p, { ...none, home: { x: mid.x + 60, z: mid.z } })).toBe(false);
    for (const more of [{ rolls: [mid] }, { boxes: [mid] }, { things: [mid] }, { built: [[1, mid.x, 0, mid.z, 0, 3, 0.2, 0, 0, 0, 0, 0, 0]] }]) expect(lives(q.p, { ...none, home: { x: 0, z: 0 }, ...more })).toBe(true);
    const all = house(), pane = all.find((p) => p.kind === 'window')!, door = all.find((p) => p.kind === 'door')!; expect(lives(q.p, { ...none, home: { x: 0, z: 0 }, houses: { [spotOf(pane)]: [0, 0, 1] } })).toBe(true); expect(lives(q.p, { ...none, home: { x: 0, z: 0 }, houses: { [spotOf(door)]: [1, 0, 0] } })).toBe(false);
    wear(all, whole(all)); expect(gone(all)).toEqual([]);
  });
  it('a save says that it knows about the years, and nothing takes that for a window', () => { expect(sinceNow({})).toBe(false); const kept = { ...worn(house(), fresh(house())), [SINCE]: [1, 0, 0] }; expect(sinceNow(kept)).toBe(true); const all = house(); wear(all, kept); expect(gone(all)).toEqual(gone(house())); });
});

describe('what is left of a broken window', () => {
  const H = { from: 1, to: 1.9, y0: 0.7, y1: 1.95 }, L: WindowLook = { deep: 0.1, lining: look('wood'), sill: look('wood'), frame: look('wood'), sash: { across: 2, up: 1, slides: 'up' }, round: 'boards', trim: look('wood') };
  const box = (draw: (k: Kit, i: number) => void, i: number) => { const k = new Kit(); draw(k, i); const p = k.geometry().getAttribute('position'), at = (f: 'getX' | 'getY' | 'getZ') => Array.from({ length: p.count }, (_, j) => p[f](j)); return { x: at('getX'), y: at('getY'), z: at('getZ'), n: p.count }; }, MANY = Array.from({ length: 60 }, (_, i) => i);
  it('has a rag of a curtain about every eighth time', () => { const n = spots.filter(([x, z]) => blown(x, z)).length / spots.length; expect(n).toBeGreaterThan(0.09); expect(n).toBeLessThan(0.16); });
  it('has the rag lie on the sill and flat on the wall, never out in the air or in the ground', () => {
    const long = MANY.map((i) => { const o = box((k) => rag(k, H, -0.09, dice(i, 1, 'rag')), i); o.y.forEach((y, j) => { expect(o.z[j]).toBeLessThan(0.11); if (y < H.y0 - 0.21) { expect(o.z[j]).toBeGreaterThan(0.015); expect(o.z[j]).toBeLessThan(0.045); } }); expect(Math.min(...o.x)).toBeGreaterThan(H.from - 0.12); expect(Math.max(...o.x)).toBeLessThan(H.to + 0.12); return H.y0 - Math.min(...o.y); });
    expect(Math.max(...long)).toBeLessThan(1.6); expect(Math.max(...long) - Math.min(...long)).toBeGreaterThan(0.4);
  });
  it('has its bars snapped inside the frame, and whole where the glass is', () => {
    for (const i of MANY) { const o = box((k) => barsIn(k, H, L, 'rim', dice(i, 2, 'bars')), i); expect(Math.min(...o.x)).toBeGreaterThan(H.from - 0.03); expect(Math.max(...o.x)).toBeLessThan(H.to + 0.03); expect(Math.min(...o.y)).toBeGreaterThan(H.y0 - 0.03); expect(Math.max(...o.y)).toBeLessThan(H.y1 + 0.03); }
    const whole_ = box((k) => barsIn(k, H, L), 0); expect(Math.max(...whole_.y) - Math.min(...whole_.y)).toBeCloseTo(H.y1 - H.y0 - 0.1, 5);
  });
  it('has crooked boards that stay off the ground and let nobody through', () => {
    for (const i of MANY) { const o = box((k) => crooked(k, H, dice(i, 3, 'boards')), i); expect(Math.min(...o.y)).toBeGreaterThan(-0.05); expect(Math.min(...o.x)).toBeGreaterThan(H.from - 0.75); expect(Math.max(...o.x)).toBeLessThan(H.to + 0.75); expect(Math.min(...o.z)).toBeGreaterThan(0.035); }
  });
});
