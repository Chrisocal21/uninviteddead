import { describe, expect, it } from 'vitest';
import { bears } from '../src/camp/berries';
import { boiled, dipOut, fillFrom, fillable, isWater } from '../src/camp/cooking';
import { addTo, bowlOf, cook, putOn, takeOff } from '../src/camp/recipes';
import { RECIPE_IDS, canCraft, craft, lacks } from '../src/camp/craft';
import { BufferGeometry, Mesh } from 'three/webgpu';
import { FALLS, LYING, REGROWS, SHOWS, chops, felled, grownTo, logsIn, over, stumpKey, treeKey, trunksOf, under, woodIn } from '../src/camp/felling';
import { createFelling, type Down } from '../src/camp/fellingView';
import { DEEP, FAR, Line, NEAR, PULL, WAIT, castAt, tired } from '../src/life/fishing';
import { CHAPTERS, GOALS, TO_DO, doneOf, extraPlaces, forHordes, nextGoal, type GoalId } from '../src/life/goals';
import { ILL, Needs } from '../src/life/needs';
import { PLACES, Pack, item, leaves, type Stack } from '../src/loot/loot';
import { restore } from '../src/save/save';

const packed = (...s: Stack[]) => { const p = new Pack(); s.forEach((k) => p.add(k)); return p; };
const stuffed = (...s: Stack[]) => { const p = packed(...s); while (p.stacks.length < PLACES) p.add({ id: 'bat', n: 1 }); return p; };
describe('boiling', () => {
  it('makes every bottle safe at once, and loses nothing with a full pack', () => {
    const p = packed({ id: 'raw', n: 7 }, { id: 'river', n: 3 }), pot = { ...putOn({ x: 0, y: 0, z: 0 }, 'boiled', 3, p, 1)!, iron: true as const }; expect(isWater(pot)).toBe(true); expect([p.count('river'), p.count('bottle')]).toEqual([0, 3]); expect(fillable(pot, p)).toBe(0); expect(fillFrom(pot, p)).toBe(0); expect(dipOut(pot)).toBe(false);
    cook(pot, 999); expect(boiled(pot)).toBe(true); expect(bowlOf(pot)).toBeNull(); p.take('bottle'); expect(fillFrom(pot, p)).toBe(2); expect([p.count('water'), p.count('bottle'), p.count('raw'), pot.n]).toEqual([2, 0, 7, 1]);
    p.add({ id: 'river', n: 2 }); expect(addTo(pot, 2, p)).toBe(2); expect(boiled(pot)).toBe(false); cook(pot, 999); expect(dipOut(pot)).toBe(true); expect(pot.n).toBe(2); expect(takeOff(pot)).toEqual([{ id: 'cookpot', n: 1 }]);
    const full = stuffed({ id: 'river', n: 2 }), last = putOn({ x: 0, y: 0, z: 0 }, 'boiled', 2, full)!; expect(full.count('bottle') + last.used.reduce((n, s) => n + s.n, 0)).toBe(2); cook(last, 99); const empty = full.count('bottle'), k = fillFrom(last, full); expect(full.count('water') + full.count('bottle')).toBe(empty); expect(last.n).toBe(2 - k);
  });
});
describe('making things', () => {
  it('takes what it says, and nothing when it cannot be made', () => {
    for (const id of RECIPE_IDS) { const p = packed(); expect(canCraft(p, id)).toBe(false); expect(craft(p, id).made).toBe(0); expect(p.stacks).toHaveLength(0); expect(lacks(p, id).length).toBeGreaterThan(5); }
    const p = packed({ id: 'log', n: 6 }); expect(craft(p, 'planks').made).toBe(0); p.add({ id: 'hatchet', n: 1 }); expect(craft(p, 'planks').made).toBe(12); expect([p.count('log'), p.count('plank'), p.count('hatchet')]).toEqual([0, 12, 1]);
    const c = packed({ id: 'cap', n: 1 }); expect(canCraft(c, 'rags')).toBe(false); c.add({ id: 'jeans', n: 1 }); expect(craft(c, 'rags').made).toBe(2); expect(c.count('jeans')).toBe(0); expect(craft(c, 'rough').made).toBe(1); expect([c.count('rag'), c.count('rough')]).toEqual([0, 1]); expect(item('rough').heals).toBeLessThan(item('bandage').heals!);
    const f = packed({ id: 'fiber', n: 7 }); expect(craft(f, 'rope').made).toBe(1); expect([f.count('fiber'), f.count('rope')]).toEqual([4, 1]);
    const r = packed({ id: 'branch', n: 2 }, { id: 'fiber', n: 4 }, { id: 'nails', n: 1 }); expect(craft(r, 'rod').made).toBe(1); expect(r.stacks).toEqual([{ id: 'rod', n: 1 }]);
  });
  it('gives everything back when there is no room', () => { const p = stuffed({ id: 'branch', n: 3 }, { id: 'fiber', n: 5 }, { id: 'nails', n: 2 }), was = JSON.stringify(p.stacks); expect(craft(p, 'rod').say).toBe('Your pack is full'); expect(JSON.stringify(p.stacks)).toBe(was); });
});
describe('cutting down a tree', () => {
  it('leaves the shape alone when a fallen one is cut up: the trees that still stand share it', () => {
    const shape = new BufferGeometry(), object = new Mesh(shape), view = createFelling(); let gone = false; shape.addEventListener('dispose', () => { gone = true; });
    const d: Down = { x: 0, y: 0, z: 0, r: 0.3, dir: { x: 1, z: 0 }, high: 12, t: 9, flat: 1.5, logs: 0, branches: 0, object, size: 1, landed: true };
    view.lay(d); expect(object.parent).toBe(view.object); view.clear(d); expect(object.parent).toBeNull(); expect(gone).toBe(false);
  });
  it('takes longer for a thicker one, which has more wood', () => { expect(chops(0.15)).toBeLessThan(chops(0.33)); expect(chops(2)).toBe(20); expect(logsIn(0.33, 20)).toBe(4); expect(logsIn(0.15, 10)).toBe(1); expect(logsIn(2, 58)).toBe(10); });
  it('comes down slowly at first, and lies still in the end', () => { expect(over(0)).toBe(0); expect(over(FALLS / 2)).toBeLessThan(0.3); expect(over(FALLS + 9)).toBe(1); let was = 0; for (let t = 0; t < FALLS; t += 0.1) { expect(over(t)).toBeGreaterThanOrEqual(was); was = over(t); } });
  it('lands on whoever is in its way', () => { const at = { x: 0, z: 0 }, dir = { x: 1, z: 0 }; expect(under(at, dir, 15, { x: 9, z: 0.5 })).toBe(true); expect(under(at, dir, 15, { x: 9, z: 3 })).toBe(false); expect(under(at, dir, 15, { x: -3, z: 0 })).toBe(false); expect(under(at, dir, 15, { x: 16, z: 0 })).toBe(false); });
  it('can be reached from behind the stump, where you stood to cut it', () => { const at = { x: 0, z: 0 }, dir = { x: 1, z: 0 }; expect(under(at, dir, 15, { x: -1.2, z: 0.2 }, 1.7, -1.6)).toBe(true); expect(under(at, dir, 15, { x: -2, z: 0 }, 1.7, -1.6)).toBe(false); expect(under(at, dir, 15, { x: -1.2, z: 0 })).toBe(false); });
  it('grows back from its stump in four days: a day of nothing, then more and more of it, and never smaller than before', () => {
    expect(REGROWS).toBe(96); expect(grownTo(REGROWS)).toBe(0); expect(grownTo(REGROWS - SHOWS + 0.01)).toBe(0); expect(grownTo(0)).toBe(1); expect(grownTo(-5)).toBe(1);
    let was = 0; for (let left = REGROWS; left >= 0; left--) { const k = grownTo(left); expect(k).toBeGreaterThanOrEqual(was); was = k; } expect(grownTo(REGROWS - SHOWS)).toBeCloseTo(0.15);
  });
  it('has less wood in it when you cut it early: only branches at first, and never more than the full one', () => {
    for (const [r, high] of [[0.2, 12], [0.33, 20], [0.7, 48]]) {
      const full = woodIn(r, high), at = (k: number) => woodIn(r * k, high * k, k); expect(full).toEqual({ logs: logsIn(r, high), branches: 4 }); expect(at(0.2).logs).toBe(0); expect(at(0.2).branches).toBeGreaterThan(0);
      let was = 0; for (let k = 0.15; k < 1; k += 0.05) { const w = at(k); expect(w.logs).toBeGreaterThanOrEqual(was); expect(w.logs).toBeLessThanOrEqual(full.logs); was = w.logs; }
    }
    const young = { x: 1, z: 2, way: 0, logs: 0, branches: 2, size: 0.4 }; expect(trunksOf([young])).toEqual([young]);
  });
  it('still lies there after loading, with what is left on it, and no more of them than before', () => {
    const t = { x: 3.2, z: -40.1, way: 1.2, logs: 4, branches: 0 }; expect(trunksOf([t, null, { ...t, logs: 0 }, { ...t, way: 'west' }, { ...t, logs: 99 }])).toEqual([t, { ...t, logs: 10 }]); expect(trunksOf(undefined)).toEqual([]); expect(trunksOf(Array.from({ length: 20 }, (_, i) => ({ ...t, x: i })))).toHaveLength(LYING);
    const s = restore({ v: 1, hours: 30, home: { x: 1, z: 2, yaw: 0 }, fires: [], pack: [], trunks: [t] })!; expect(s.trunks).toEqual([t]); expect(restore({ v: 1, hours: 30, home: { x: 1, z: 2, yaw: 0 }, fires: [], pack: [] })!.trunks).toBeUndefined();
  });
  it('is found again in a save', () => { const a = { x: -12.34, z: 5.06 }, b = { x: 3, z: 4 }, all = felled([treeKey(a), treeKey(b), stumpKey(b), 'wood:1.0,2.0', '4.0,5.0', 'tree:x']); expect(all).toEqual([{ x: -12.3, z: 5.1, clear: false }, { x: 3, z: 4, clear: true }]); });
});
describe('fishing', () => {
  const lake = (_: number, z: number) => (z < -4 ? Math.min(2, -4 - z) : 0), me = { x: 0, z: 0, yaw: 0 };
  it('needs deep water in front of you', () => { const at = castAt(me, lake)!; expect(-at.z).toBeGreaterThan(NEAR); expect(-at.z).toBeLessThanOrEqual(FAR); expect(lake(at.x, at.z)).toBeGreaterThan(DEEP); expect(castAt({ ...me, yaw: Math.PI }, lake)).toBeNull(); expect(castAt(me, () => 0.3)).toBeNull(); });
  it('bites after a while, and is only caught while it bites', () => {
    for (const r of [0, 0.5, 0.999]) { const l = new Line(me, 12, 0, () => r); let t = 0, got = null as string | null; expect(l.pull()).toBe(false); while (!got) { got = l.update(0.05); t += 0.05; } expect(got).toBe('bite'); expect(t).toBeGreaterThan(WAIT[0] - 0.1); expect(t).toBeLessThan(WAIT[1] + 0.2); expect(l.pull()).toBe(true); expect(l.update(PULL + 0.1)).toBe('gone'); expect(l.pull()).toBe(false); }
  });
  it('is quicker at dusk, and slower where you just had some', () => { const wait = (hour: number, before: number) => { const l = new Line(me, hour, before, () => 0.5); let t = 0; while (!l.update(0.05)) t += 0.05; return t; }; expect(wait(19, 0)).toBeLessThan(wait(12, 0)); expect(wait(12, 4)).toBeGreaterThan(wait(12, 0) * 2); const c = [{ x: 0, z: 0, hours: 10 }, { x: 90, z: 0, hours: 10 }]; expect(tired(c, me, 12)).toBe(1); expect(tired(c, me, 30)).toBe(0); });
});
describe('berries', () => { it('grow on some bushes, always the same ones', () => { let n = 0; for (let i = 0; i < 4000; i++) { const p = { x: (i % 63) * 1.7, z: Math.floor(i / 63) * 2.3 }; if (bears('blueberry', p)) n++; expect(bears('fern', p)).toBe(false); expect(bears('bush', p)).toBe(bears('bush', { ...p })); } expect(n / 4000).toBeGreaterThan(0.15); expect(n / 4000).toBeLessThan(0.25); }); });
describe('bad water', () => {
  it('makes you thirst faster and heal slower, for a few hours', () => { const a = new Needs(), b = new Needs(); b.sick = ILL; expect(b.mends).toBeLessThan(a.mends); a.pass(2); b.pass(2); expect(80 - b.water).toBeCloseTo(2 * (80 - a.water)); expect(b.food).toBe(a.food); b.pass(9); expect(b.sick).toBe(0); expect(leaves('water')).toBe('bottle'); });
});
describe('the goals', () => {
  it('come one after another, chapter by chapter, and there is always a next one until the last', () => { const done = new Set<GoalId>(); let chapter = 0; for (let i = 0; i < TO_DO.length; i++) { const g = nextGoal(done)!; expect(GOALS[g].in).toBeGreaterThanOrEqual(chapter); chapter = GOALS[g].in; done.add(g); } expect(chapter).toBe(CHAPTERS.length - 1); expect(nextGoal(done)).toBeNull(); });
  it('count hordes, and each one lets you carry more, up to a point', () => { expect(forHordes(0)).toEqual([]); expect(forHordes(4)).toEqual(['horde1', 'horde2', 'horde3']); expect([0, 1, 4, 99].map(extraPlaces)).toEqual([0, 2, 8, 8]); });
  it('are kept, and old saves have the hordes they got through', () => { expect(doneOf(['fish', 'gold', 4])).toEqual(['fish']); expect(doneOf(null)).toEqual([]); const old = restore({ hours: 300, home: { x: 1, z: 2 }, stood: 10 })!; expect([old.hordes, old.done, old.sick]).toEqual([2, [], 0]); });
});
