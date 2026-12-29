import { describe, expect, it } from 'vitest';
import { entries, saveLine, step } from '../src/menu/rules';

const labels = (s: { started: boolean; saved: boolean }) => entries(s).map((e) => e.label);
describe('the home menu', () => {
  it('starts a new game when there is no save, with nothing to erase', () => { expect(labels({ started: false, saved: false })).toEqual(['New game', 'Settings', 'Controls', 'Credits']); });
  it('continues a save, and asks before it erases one', () => {
    const list = entries({ started: false, saved: true });
    expect(list.map((e) => e.id)).toEqual(['play', 'fresh', 'settings', 'keys', 'credits']);
    expect(list.filter((e) => e.sure).map((e) => e.id)).toEqual(['fresh']);
  });
  it('says when your save is from', () => { expect(saveLine({ started: false, hours: 24 + 18.7, now: 0 })).toBe('Your save: Day 02, 18:42'); expect(saveLine({ started: false, hours: null, now: 0 })).toBe(''); });
});
describe('the pause menu', () => {
  it('goes back to the game first, and never offers to erase', () => { for (const saved of [true, false]) { const ids = entries({ started: true, saved }).map((e) => e.id); expect(ids[0]).toBe('play'); expect(ids).not.toContain('fresh'); } });
  it('warns you before you quit, saved or not', () => { expect(entries({ started: true, saved: false }).at(-1)!.sure).toMatch(/Nothing is saved/); expect(entries({ started: true, saved: true }).at(-1)!.sure).toMatch(/last save/); });
  it('says how old your save is', () => { expect(saveLine({ started: true, hours: 10, now: 13.5 })).toContain('3 hours ago'); expect(saveLine({ started: true, hours: 10, now: 11 })).toContain('1 hour ago'); expect(saveLine({ started: true, hours: 10, now: 10.4 })).not.toContain('ago'); expect(saveLine({ started: true, hours: null, now: 10 })).toMatch(/Not saved yet/); });
});
it('goes round the list with the arrow keys', () => { expect(step(-1, 1, 4)).toBe(0); expect(step(-1, -1, 4)).toBe(3); expect(step(3, 1, 4)).toBe(0); expect(step(0, -1, 4)).toBe(3); });
