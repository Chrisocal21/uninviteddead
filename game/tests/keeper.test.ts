import { describe, expect, it } from 'vitest';
import { entries, saveLine } from '../src/menu/rules';
import { EVERY, Keeper, mayKeep, type Moment } from '../src/save/keeper';
import { restore } from '../src/save/save';

const calm: Moment = { started: true, room: false, horde: false, down: false, asleep: false, flying: false, leaving: false };
describe('the game keeps itself', () => {
  it('whenever you are playing on your own feet, and never in the middle of a horde, dead, asleep, or in a room with somebody', () => {
    expect(mayKeep(calm)).toBe(true); expect(mayKeep({ ...calm, started: false })).toBe(false);
    for (const k of ['room', 'horde', 'down', 'asleep', 'flying', 'leaving'] as const) expect(mayKeep({ ...calm, [k]: true }), k).toBe(false);
  });
  it('every few minutes, once', () => {
    const k = new Keeper(); let n = 0; for (let t = 0; t < EVERY * 3 + 1; t += 0.5) if (k.due(0.5, true)) n++;
    expect(n).toBe(3); expect(EVERY).toBeGreaterThanOrEqual(60); expect(EVERY).toBeLessThanOrEqual(300);
  });
  it('as soon as it can again, when it could not at that moment', () => {
    const k = new Keeper(); expect(k.due(EVERY + 50, false)).toBe(false); expect(k.due(0.02, true)).toBe(true); expect(k.due(0.02, true)).toBe(false);
  });
  it('counts from the last time it was kept, whoever did it', () => { const k = new Keeper(); k.due(EVERY - 1, true); k.kept(); expect(k.due(2, true)).toBe(false); });
});

describe('a save made anywhere', () => {
  const least = { v: 1, hours: 30, home: { x: 1, z: 2, yaw: 0 } };
  it('knows which floor you stood on, and which one your bed is on', () => {
    const s = restore({ ...least, home: { ...least.home, y: 27.5 }, at: { x: 5, z: 6, yaw: 1, y: 30.25, stay: 'still' } })!; expect(s.at!.y).toBe(30.25); expect(s.home.y).toBe(27.5);
  });
  it('from before that still loads, without a height', () => { const s = restore({ ...least, at: { x: 5, z: 6, yaw: 1, y: 'up', stay: 'still' } })!; expect(s.at).toEqual({ x: 5, z: 6, yaw: 1, car: null, mate: false, stay: 'still' }); expect(s.home).toEqual({ x: 1, z: 2, yaw: 0 }); });
  it('remembers that you have not slept anywhere yet', () => { expect(restore({ ...least, unslept: true })!.unslept).toBe(true); expect(restore(least)!.unslept).toBeUndefined(); });
});

describe('what the menu says about it', () => {
  it('that it saves itself, and when it last did', () => {
    expect(saveLine({ started: true, hours: null, now: 9, safe: true })).toBe('The game saves itself every few minutes, and when you close it.');
    expect(saveLine({ started: true, hours: 33.5, now: 34, safe: true })).toBe('Last saved Day 02, 09:30. The game saves itself every few minutes, and when you close it.');
    expect(saveLine({ started: true, hours: 116.5, now: 118, horde: true })).toBe('Last saved Day 05, 20:30. It saves again when the horde is over.');
  });
  it('and quitting only asks when something would be lost', () => {
    const quit = (o: object) => entries({ started: true, saved: true, ...o }).find((e) => e.id === 'quit')!;
    expect(quit({ safe: true }).label).toBe('Save and quit'); expect(quit({ safe: true }).sure).toBeUndefined();
    expect(quit({}).label).toBe('Quit to main menu'); expect(quit({}).sure).toMatch(/last save/);
  });
});
