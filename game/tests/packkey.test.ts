import { describe, expect, it } from 'vitest';
import { ALL, MODS, actionOf, standard } from '../src/player/keys';
describe('the keys', () => {
  it('open the pack on Tab and the map on M', () => { expect(actionOf(standard(), 'Tab')).toBe('pack'); expect(actionOf(standard(), 'KeyM')).toBe('map'); });
  it('keep the ones for testing apart: jumping to a place and skipping hours', () => { expect(MODS).toEqual([actionOf(standard(), 'KeyN'), actionOf(standard(), 'KeyT')]); for (const a of MODS) expect(ALL).toContain(a); });
});
