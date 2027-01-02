import { describe, expect, it } from 'vitest';
import { PAGES, about, entries, saveLine, step, tabs } from '../src/menu/rules';

const labels = (s: { started: boolean; saved: boolean }) => entries(s).map((e) => e.label);
describe('the home menu', () => {
  it('has the way to a friend on it, and in a room the way back to your own game', () => {
    for (const saved of [true, false]) expect(entries({ started: false, saved }).map((e) => e.id)).toContain('together');
    const far = (started: boolean) => entries({ started, saved: false, room: { far: true } }); expect(far(false).map((e) => e.id)).toEqual(['play', 'invite', 'alone', 'settings', 'keys', 'credits']); expect(far(true).map((e) => e.id)).toEqual(['play', 'invite', 'loose', 'alone']); expect(far(true).at(-1)!.sure).toBeTruthy();
    expect(entries({ started: false, saved: false, room: { far: false } }).map((e) => e.id)).not.toContain('invite'); expect(entries({ started: true, saved: true }).map((e) => e.id)).toEqual(['play', 'loose', 'quit']);
  });
  it('starts a new game when there is no save, with nothing to erase', () => { expect(labels({ started: false, saved: false })).toEqual(['New game', 'Multiplayer', 'Settings', 'Controls', 'Credits']); });
  it('continues a save, and a new game or another one never erases it', () => {
    const list = entries({ started: false, saved: true });
    expect(list.map((e) => e.id)).toEqual(['play', 'fresh', 'load', 'together', 'settings', 'keys', 'credits']);
    expect(list.filter((e) => e.sure).map((e) => e.id)).toEqual([]);
  });
  it('says when your save is from', () => { expect(saveLine({ started: false, hours: 24 + 18.7, now: 0 })).toBe('Your save: Day 02, 18:42'); expect(saveLine({ started: false, hours: null, now: 0 })).toBe(''); });
});
describe('the pause menu', () => {
  it('goes back to the game first, and never offers to erase', () => { for (const saved of [true, false]) { const ids = entries({ started: true, saved }).map((e) => e.id); expect(ids[0]).toBe('play'); expect(ids).not.toContain('fresh'); } });
  it('warns you before you quit, saved or not', () => { expect(entries({ started: true, saved: false }).at(-1)!.sure).toMatch(/Nothing is saved/); expect(entries({ started: true, saved: true }).at(-1)!.sure).toMatch(/last save/); });
  it('says how old your save is', () => { expect(saveLine({ started: true, hours: 10, now: 13.5 })).toContain('3 hours ago'); expect(saveLine({ started: true, hours: 10, now: 11 })).toContain('1 hour ago'); expect(saveLine({ started: true, hours: 10, now: 10.4 })).not.toContain('ago'); expect(saveLine({ started: true, hours: null, now: 10 })).toMatch(/Not saved yet/); });
});
describe('the pause menu\'s tabs', () => {
  it('open on the map, and only show the test tools to somebody testing', () => { expect(tabs(false)).toEqual(['map', 'goals', 'gear', 'arms', 'craft', 'stash', 'mate', 'settings', 'keys']); expect(tabs(true).at(-1)).toBe('tools'); for (const t of tabs(true)) expect(PAGES[t]).toBeTruthy(); });
  it('leave only Resume, I am stuck and Quit in the list', () => { expect(entries({ started: true, saved: true }).map((e) => e.id)).toEqual(['play', 'loose', 'quit']); });
  it('say what a thing is good for', () => { const k = { eat: '4', medicine: '5' }; expect(about({ id: 'soda', n: 2 }, k)).toBe('Warm soda, 2 of them. Gives back 6 food, 25 water. 4 uses the best one for you.'); expect(about({ id: 'kit', n: 1 }, k)).toContain('80 health. 5 uses'); expect(about({ id: 'raw', n: 1 }, k)).toContain('campfire'); expect(about({ id: 'cap', n: 1 }, k)).toBe('Ball cap.'); });
});
it('goes round the list with the arrow keys', () => { expect(step(-1, 1, 4)).toBe(0); expect(step(-1, -1, 4)).toBe(3); expect(step(3, 1, 4)).toBe(0); expect(step(0, -1, 4)).toBe(3); });
