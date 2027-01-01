import { describe, expect, it, vi } from 'vitest';
import { keep, load, restore, type Save } from '../src/save/save';
import { brief } from '../src/save/brief';
import { HEROES } from '../src/friend/duo';
import { lead, open, told } from '../src/menu/slotsPage';
import { TOWNS } from '../src/world/places';
import { SLOTS, Shelf, ago, clear, firstFree, lastSlot, slotsOf, touch, want, wanted } from '../src/save/slots';

const game = (hours: number, more: object = {}): Save => restore({ v: 1, hours, home: { x: 12, z: -40, yaw: 1 }, ...more })!;
describe('five games side by side', () => {
  it('the game from before there were slots is in slot 1, as it was', () => { const s = brief(); keep(s, game(50)); expect(slotsOf(s).map((q) => q.save?.hours ?? null)).toEqual([50, null, null, null, null]); expect(lastSlot(s)).toBe(1); expect(firstFree(s)).toBe(2); });
  it('a new game never touches another slot, whatever it writes', () => {
    const s = brief(); keep(s, game(50)); keep(s, game(51)); s.setItem('uninvited-dead:notes', 'mine'); const before = ['uninvited-dead:save', 'uninvited-dead:save:before', 'uninvited-dead:notes'].map((k) => s.getItem(k));
    for (let n = 2; n <= SLOTS; n++) { const shelf = new Shelf(s, n); expect(load(shelf)).toBeNull(); expect(shelf.getItem('uninvited-dead:notes')).toBeNull(); keep(shelf, game(n)); keep(shelf, game(n + 0.5)); shelf.setItem('uninvited-dead:notes', `${n}`); touch(s, n, n * 1000, 'data:image/jpeg;base64,x'); }
    expect(['uninvited-dead:save', 'uninvited-dead:save:before', 'uninvited-dead:notes'].map((k) => s.getItem(k))).toEqual(before); expect(slotsOf(s).map((q) => q.save!.hours)).toEqual([51, 2.5, 3.5, 4.5, 5.5]); expect(firstFree(s)).toBeNull(); expect(lastSlot(s)).toBe(5);
  });
  it('deleting one leaves the others, and Continue goes on with the one played most recently', () => {
    const s = brief(); for (const n of [1, 2, 3]) { keep(new Shelf(s, n), game(n)); touch(s, n, n === 2 ? 9000 : n); } touch(s, 3, 10000); clear(s, 3); expect(slotsOf(s).map((q) => q.save?.hours ?? null)).toEqual([1, 2, null, null, null]); expect(slotsOf(s)[2]).toMatchObject({ played: null, picture: null }); expect(lastSlot(s)).toBe(2); clear(s, 1); clear(s, 2); expect(lastSlot(s)).toBeNull();
  });
  it('holds on to its picture, and keeps the save when there is no room for one', () => {
    const s = brief(); touch(s, 2, 5, 'data:image/jpeg;base64,x'); touch(s, 2, 6); expect(slotsOf(s)[1]).toMatchObject({ played: 6, picture: 'data:image/jpeg;base64,x' });
    const tight = brief(), set = tight.setItem; tight.setItem = (k, v) => { if (v.length > 400) throw new Error('full'); set(k, v); }; touch(tight, 1, 7, `data:image/jpeg;base64,${'x'.repeat(900)}`); expect(slotsOf(tight)[0]).toMatchObject({ played: 7, picture: null });
  });
});
describe('one New Game leads straight into it', () => {
  it('the page remembers what was wanted over the reload, once', () => { const s = brief(); expect(wanted(s)).toBeNull(); want(s, { slot: 3, fresh: { who: 'him', level: 'hard' }, go: true }); const i = wanted(s)!; expect(i).toEqual({ slot: 3, fresh: { who: 'him', level: 'hard' }, go: true }); expect(wanted(s)).toBeNull(); want(s, { slot: 2, fresh: null, go: false }); expect(wanted(s)).toEqual({ slot: 2, fresh: null, go: false }); });
  it('nonsense in there does nothing', () => { for (const v of ['x', '{}', '{"slot":9}', '{"slot":"a"}', 'null']) { const s = brief(); s.setItem('uninvited-dead:wanted', v); expect(wanted(s)).toBeNull(); } });
});
it('says how long ago', () => { const now = 1e12, m = 60000; expect(ago(null, now)).toBe(''); expect(ago(now - m, now)).toBe('Just now'); expect(ago(now - 5 * m, now)).toBe('5 minutes ago'); expect(ago(now - 60 * m, now)).toBe('1 hour ago'); expect(ago(now - 2880 * m, now)).toBe('2 days ago'); });
describe('the page with your games', () => {
  const empty = { n: 2, save: null, played: null, picture: null }, mine = { n: 1, save: game(50, { who: 'him' }), played: 1e12, picture: null };
  it('says who, which day, where and when you last played', () => { const t = told(mine, false, 1e12 + 3 * 3600000); expect(t.name).toBe(HEROES.him.name); expect(t.lines[0]).toBe('Day 03, 02:00'); expect(t.lines[1]).toBe(TOWNS[mine.save.place].name); expect(t.lines[2]).toBe('Last played: 3 hours ago'); });
  it('begins only in an empty place, and goes on only with a game', () => { expect([mine, empty].map((s) => open(s, true))).toEqual([false, true]); expect([mine, empty].map((s) => open(s, false))).toEqual([true, false]); });
  it('says what to do when all are taken', () => { expect(lead([mine], true)).toMatch(/Delete/); expect(lead([mine, empty], true)).toMatch(/stay as they are/); });
});
describe('what the page opens with', () => {
  const visit = async (disk: Storage, once = brief()) => { vi.resetModules(); vi.stubGlobal('window', { localStorage: disk, sessionStorage: once }); const h = await import('../src/world/here'); vi.unstubAllGlobals(); return h; };
  it('goes on with the game played last', async () => { const s = brief(); keep(s, game(50)); keep(new Shelf(s, 3), game(9)); touch(s, 3, 5); const h = await visit(s); expect([h.SHELF!.slot, h.SAVED!.hours, h.INTENT]).toEqual([3, 9, null]); });
  it('one New Game is a new game, straight away, and the old one is as it was', async () => {
    const s = brief(), once = brief(); keep(s, game(50)); const before = s.getItem('uninvited-dead:save'); want(once, { slot: 2, fresh: { who: 'him', level: 'normal' }, go: true }); const h = await visit(s, once);
    expect([h.SHELF!.slot, h.SAVED, h.INTENT!.go, h.INTENT!.fresh!.who]).toEqual([2, null, true, 'him']); keep(h.STORE!, game(1)); expect(s.getItem('uninvited-dead:save')).toBe(before); expect((await visit(s, once)).INTENT).toBeNull();
  });
  it('a new game never goes into a place that is taken, and a game that is gone is not opened', async () => {
    const s = brief(), once = brief(); keep(s, game(50)); want(once, { slot: 1, fresh: { who: 'her', level: 'normal' }, go: true }); expect((await visit(s, once)).SHELF!.slot).toBe(2); for (let n = 2; n <= SLOTS; n++) keep(new Shelf(s, n), game(n)); want(once, { slot: 4, fresh: { who: 'her', level: 'normal' }, go: true }); const full = await visit(s, once); expect(full.INTENT).toBeNull(); expect(full.SAVED).not.toBeNull();
    clear(s, 5); want(once, { slot: 5, fresh: null, go: true }); expect((await visit(s, once)).INTENT).toBeNull();
  });
});
