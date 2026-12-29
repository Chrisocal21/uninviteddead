import { describe, expect, it } from 'vitest';
import { PAGES, ZOOMS, about, entries, hold, saveLine, step, tabs } from '../src/menu/rules';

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
describe('the pause menu\'s tabs', () => {
  it('open on the map, and only show the test tools to somebody testing', () => { expect(tabs(false)).toEqual(['map', 'gear', 'mate', 'settings', 'keys']); expect(tabs(true).at(-1)).toBe('tools'); for (const t of tabs(true)) expect(PAGES[t]).toBeTruthy(); });
  it('leave only Resume and Quit in the list', () => { expect(entries({ started: true, saved: true }).map((e) => e.id)).toEqual(['play', 'quit']); });
  it('say what a thing is good for', () => { const k = { eat: '4', medicine: '5' }; expect(about({ id: 'soda', n: 2 }, k)).toBe('Warm soda, 2 of them. Gives back 6 food, 30 water. 4 uses the best one for you.'); expect(about({ id: 'kit', n: 1 }, k)).toContain('80 health. 5 uses'); expect(about({ id: 'raw', n: 1 }, k)).toContain('campfire'); expect(about({ id: 'cap', n: 1 }, k)).toBe('Ball cap.'); });
});
describe('the big map', () => {
  const land = { half: 800, top: -900, bottom: 700 };
  it('never shows past the edge of the land', () => { const h = hold({ u: 5000, v: -5000, zoom: 4 }, land, 800, 800, 0.5); expect(h.u).toBe(800 - 200); expect(h.v).toBe(-900 + 200); });
  it('sits in the middle where all of it fits, and keeps its zoom within bounds', () => { expect(hold({ u: 300, v: 300, zoom: 0.1 }, land, 1600, 800, 0.5)).toEqual({ u: 0, v: -100, zoom: ZOOMS[0] }); expect(hold({ u: 0, v: 0, zoom: 99 }, land, 800, 800, 0.5).zoom).toBe(ZOOMS[1]); expect(hold({ u: 0, v: 0, zoom: 0.1 }, land, 800, 800, 1, 0.5).zoom).toBe(0.5); });
});
it('goes round the list with the arrow keys', () => { expect(step(-1, 1, 4)).toBe(0); expect(step(-1, -1, 4)).toBe(3); expect(step(3, 1, 4)).toBe(0); expect(step(0, -1, 4)).toBe(3); });
