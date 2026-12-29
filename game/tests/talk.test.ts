import { describe, expect, it } from 'vitest';
import { Hold, step, talkHead, talkRows, talkTips, type Now } from '../src/friend/talk';

const now: Now = { order: 'follow', manner: 'protective', health: 100, aboard: false, trek: false };
describe('the companion menu', () => {
  it('offers the order they are not on, and marks how they fight now', () => {
    expect(talkRows(now)[0].say).toBe('Wait here'); expect(talkRows({ ...now, order: 'wait' })[0].say).toBe('Follow me'); expect(talkRows({ ...now, aboard: true })[0].say).toBe('Get out and wait here');
    expect(talkRows(now).filter((r) => r.now).map((r) => r.does)).toEqual(['protective']);
    expect(talkRows({ ...now, trek: true }).some((r) => r.does === 'order')).toBe(false);
  });
  it('sends them to look for things only when they can go', () => {
    const does = (n: Partial<Now>) => talkRows({ ...now, ...n }).map((r) => r.does); expect(does({})).toEqual(expect.arrayContaining(['near', 'trip'])); expect(does({ spare: true })).toContain('give');
    expect(does({ aboard: true })).not.toContain('trip'); expect(does({ trek: true, away: '14:00' })).toEqual(['order']); expect(talkRows({ ...now, away: '14:00' })[0].say).toBe('Come back now'); expect(talkRows({ ...now, looking: true })[0].say).toBe('Follow me');
    expect(talkHead({ ...now, trek: true, away: '14:00' }, 'Wes').more).toBe('Out looking, back about 14:00');
  });
  it('says how they are', () => { expect(talkHead(now, 'Wes').more).toBe('Following you, not hurt'); expect(talkHead({ ...now, order: 'wait', health: 41.6 }, 'Wes').more).toBe('Waiting, 42% health'); });
  it('numbers the choices for a keyboard only, and leaves out a key that is not set', () => {
    const rows = talkRows(now), keys = talkTips(rows, 1, { pick: 'G', move: 'Wheel', shut: 'J', numbers: true }), pad = talkTips(rows, 0, { pick: 'A', move: '', shut: 'B', numbers: false });
    expect(keys.map((t) => t.key)).toEqual(['1', '2', '3', '4', '5', '6', '7', 'Wheel', 'G', 'J']); expect(keys.findIndex((t) => t.on)).toBe(1);
    expect(pad.map((t) => t.key)).toEqual(['', '', '', '', '', '', '', 'A', 'B']);
  });
  it('goes round', () => { expect(step(3, 1, 4)).toBe(0); expect(step(0, -1, 4)).toBe(3); });
});
describe('a tap or a hold', () => {
  it('waits to see which, and says it once', () => {
    const h = new Hold<string>(0.3); h.start('a'); expect(h.update(0.1, () => true)).toBeNull(); expect(h.update(0.05, () => false)).toEqual({ what: 'a', held: false }); expect(h.update(1, () => false)).toBeNull();
    h.start('a'); h.update(0.2, () => true); expect(h.update(0.2, () => true)).toEqual({ what: 'a', held: true }); expect(h.update(1, () => true)).toBeNull();
    h.start('a'); h.drop(); expect(h.update(1, () => true)).toBeNull();
  });
});
