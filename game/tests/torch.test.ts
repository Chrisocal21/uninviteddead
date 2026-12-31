import { describe, expect, it } from 'vitest';
import { restore, standard } from '../src/player/keys';
import { BEAM, GLARE, Torch, softer, calmer, wideFor } from '../src/player/torch';

const eye = { x: 0, y: 1.6, z: 0 }, north = { x: 0, y: 0, z: -1 }, east = { x: 1, y: 0, z: 0 }, dt = 1 / 60;
describe('flashlight', () => {
  it('is out until you turn it on, and whenever your hands are not your own', () => {
    const t = new Torch(); expect(t.update(dt, eye, north, 50, true)).toBe(0);
    t.flick(); expect(t.update(dt, eye, north, 50, true)).toBeCloseTo(BEAM.bright); expect(t.update(dt, eye, north, 50, false)).toBe(0);
    expect(t.update(dt, eye, north, 50, true)).toBeCloseTo(BEAM.bright); // it was never switched off
    t.flick(); expect(t.update(dt, eye, north, 50, true)).toBe(0);
  });
  it('comes after your eyes, and gets there', () => {
    const t = new Torch(); t.flick(); t.update(dt, eye, north, 50, true); expect(t.way.z).toBeCloseTo(-1);
    t.update(dt, eye, east, 50, true); expect(t.way.x).toBeGreaterThan(0.05); expect(t.way.x).toBeLessThan(0.9);
    for (let i = 0; i < 60; i++) t.update(dt, eye, east, 50, true);
    expect(t.way.x).toBeCloseTo(1); expect(Math.hypot(t.way.x, t.way.y, t.way.z)).toBeCloseTo(1);
  });
  it('turns right round without going out', () => { const t = new Torch(); t.flick(); t.update(dt, eye, north, 50, true); for (let i = 0; i < 60; i++) t.update(dt, eye, { x: 0, y: 0, z: 1 }, 50, true); expect(t.way.z).toBeCloseTo(1); });
  it('is held left of you, and never beyond the wall in front', () => {
    const t = new Torch(); t.flick(); t.update(dt, eye, north, 50, true); expect(t.at.x).toBeLessThan(0); expect(t.at.z).toBeCloseTo(-0.75);
    t.update(dt, eye, north, 0.6, true); expect(t.at.z).toBeGreaterThan(-0.6); expect(softer(0.6)).toBeLessThan(0.3); expect(softer(20)).toBe(1); expect(wideFor(0.6)).toBeGreaterThan(wideFor(5)); expect(wideFor(20)).toBe(BEAM.wide);
  });
  it('gets its key even if flying was saved on it', () => {
    const { light: _, ...old } = { ...standard(), fly: ['KeyF', ''] as [string, string] }, b = restore(old);
    expect(b.light[0]).toBe('KeyF');
    const mine = restore({ ...old, fly: ['KeyP', ''] }); expect(mine.light[0]).toBe('KeyF');
  });
  it('does not turn a wall in your face white', () => {
    // what falls on the wall, next to what falls on one at the end of the garden
    const on = (gap: number) => (softer(gap) * calmer(gap)) / Math.max(0.3, gap - Math.min(0.75, Math.max(0.05, gap - 0.4))) ** BEAM.thins, far = on(GLARE + 0.75);
    for (const gap of [0.6, 1, 1.5, 2]) expect(on(gap) / far).toBeLessThan(0.45); expect(on(5) / far).toBeGreaterThan(0.6); expect(calmer(20)).toBe(1); for (let g = 0.5; g < 9; g += 0.5) expect(calmer(g + 0.5)).toBeGreaterThanOrEqual(calmer(g));
  });
});
