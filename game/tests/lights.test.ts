import { describe, expect, it } from 'vitest';
import { HEAD, Lights, headAt, tailAt } from '../src/car/lights';

describe('headlights', () => {
  it('come on by themselves in the dark, but only with the engine', () => {
    const l = new Lights(); expect(l.lit(true, false)).toBe(false); expect(l.lit(true, true)).toBe(true); expect(l.lit(false, true)).toBe(false);
  });
  it('do what you ask from then on, until you get out', () => {
    const l = new Lights(); expect(l.flick(true)).toBe(false); expect(l.lit(true, true)).toBe(false); expect(l.flick(true)).toBe(true); expect(l.lit(true, false)).toBe(true);
    l.reset(); expect(l.lit(true, false)).toBe(false); expect(l.lit(true, true)).toBe(true);
  });
  it('dim for a wall, and the back ones brighten when you brake', () => {
    expect(headAt(1)).toBeLessThan(headAt(5)); expect(headAt(40)).toBe(HEAD.bright);
    expect(tailAt(false, false)).toBe(0); expect(tailAt(true, true)).toBeGreaterThan(tailAt(true, false)); expect(tailAt(false, true)).toBeGreaterThan(0);
  });
});
