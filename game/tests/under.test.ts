import { expect, test } from 'vitest';
import { MOMENT, MOVED, remembered } from '../src/zombie/under';

test('which house somebody is in is worked out again only when they moved or after a moment', () => {
  let asked = 0; const home = { name: 'home' }, r = remembered((p) => { asked++; return p.x > 10 ? home : null; }), one = { x: 0, y: 0, z: 0 }, two = { x: 20, y: 0, z: 0 };
  for (let i = 0; i < 5; i++) expect(r.of(one)).toBe(null);
  expect(asked).toBe(1); expect(r.of(two)).toBe(home); expect(asked).toBe(2);
  one.x += MOVED / 2; r.of(one); expect(asked).toBe(2);
  one.x = 11; expect(r.of(one)).toBe(home); expect(asked).toBe(3); // through a window in one step
  r.tick(MOMENT / 2); r.of(one); expect(asked).toBe(3);
  r.tick(MOMENT); r.of(one); expect(asked).toBe(4); // the wall may be gone by now
  one.y += 3; r.of(one); expect(asked).toBe(5); // up the stairs
});
