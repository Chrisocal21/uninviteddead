import { describe, expect, it } from 'vitest';
import { HEROES, WHO, other, whoOf } from '../src/friend/duo';
import { restore } from '../src/save/save';
describe('the two you can play', () => {
  it('gives you the other one', () => { for (const w of WHO) { expect(other(w)).not.toBe(w); expect(other(other(w))).toBe(w); } });
  it('keeps who you are, and old saves go on with Wes along', () => { expect(whoOf('him')).toBe('him'); expect(HEROES[other(whoOf(undefined))].name).toBe('Wes'); expect(restore({ hours: 9, home: { x: 0, z: 0, yaw: 0 } })!.who).toBe('her'); expect(restore({ hours: 9, home: { x: 0, z: 0, yaw: 0 }, who: 'him' })!.who).toBe('him'); });
});
