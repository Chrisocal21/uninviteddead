import { Box3 } from 'three/webgpu';
import { describe, expect, it } from 'vitest';
import { BROTH, BUILT, lumps } from '../src/hud/things';

/** One that never ends stops the whole game while it loads, as the coffee without anything in it did on Jan 1, 2027. */
describe('the things that are made in code', () => {
  it.each(Object.keys(BUILT))('%s can be made, and is there', (id) => { const box = new Box3().setFromObject(BUILT[id as keyof typeof BUILT]()); expect(box.isEmpty()).toBe(false); expect(Number.isFinite(box.min.x + box.max.y)).toBe(true); }, 5000);
  it('a drink with nothing in it has no lumps', () => { expect(lumps(0.3, 0.3, [])).toEqual([]); expect(lumps(0.3, 0.3, BROTH.coffee.bits)).toEqual([]); expect(lumps(0.3, 0.3, BROTH.berryTea.bits).length).toBe(2); });
});
