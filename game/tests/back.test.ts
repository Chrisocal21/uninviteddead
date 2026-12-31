import { describe, expect, it } from 'vitest';
import { back, strays, type Layers } from '../src/menu/back';
import { tabs } from '../src/menu/rules';
describe('Esc is a back button', () => {
  it('goes from the menu to the game, whatever else is still open under it', () => { expect(back({ menu: true })).toBe('game'); expect(back({ menu: true, building: true, phone: true })).toBe('game'); });
  it('opens the menu only when nothing is open', () => { expect(back({})).toBe('pause'); for (const k of ['wheel', 'question', 'talk', 'phone', 'building', 'fitting'] as const) expect(back({ [k]: true })).toBe(k); });
  it('takes one layer at a time, the one on top first', () => {
    const open: Layers = { wheel: true, question: true, phone: true, building: true, fitting: true }, order: string[] = [];
    for (let at = back(open); at !== 'pause'; at = back(open)) { order.push(at); open[at as keyof Layers] = false; }
    expect(order).toEqual(['wheel', 'question', 'phone', 'building', 'fitting']);
  });
  it('starts the menu on the same first tab, with or without the tools for testing', () => { expect(tabs(true)[0]).toBe(tabs(false)[0]); });
});
describe('keys that would take you out of the game', () => {
  const key = (code: string, o = {}) => ({ code, ctrlKey: true, metaKey: false, shiftKey: false, ...o });
  it('are held back: Ctrl with W, T or N', () => { for (const c of ['KeyW', 'KeyT', 'KeyN', 'KeyR']) expect(strays(key(c))).toBe(true); });
  it('leave the developer tools and plain keys alone', () => { expect(strays(key('KeyI', { shiftKey: true }))).toBe(false); expect(strays(key('KeyW', { ctrlKey: false }))).toBe(false); expect(strays(key('ControlLeft'))).toBe(false); });
});
