import { Group } from 'three/webgpu';
import { describe, expect, it } from 'vitest';
import { HERDS } from '../src/animals/herds';
import { furn, keepThings, solidOf, thingOf, unkept } from '../src/build/furnish';
import { STANDS } from '../src/camp/craft';
import { SNARE } from '../src/camp/numbers';
import { emptied, freshTrap, oddsAt, setAgain, trapOf, trapRow, trapText, waits } from '../src/camp/snare';
import { createSnares } from '../src/camp/snareView';
import { stays } from '../src/camp/whole';
import { mulberry32 } from '../src/land/util/rng';

const at = { x: 3, y: 1, z: 4, yaw: 0.5 }, rabbits = HERDS.filter((h) => h.kind === 'rabbit');
describe('a snare', () => {
  it('is tied by hand from a rope and two sticks, outdoors, and you walk over it', () => { expect(STANDS.snare).toMatchObject({ needs: { rope: 1, branch: 2 }, hand: true }); expect(STANDS.snare.about).toContain('close to where they eat'); expect(furn('snare').sky).toBe(true); expect(solidOf(thingOf('snare', at))).toBeNull(); });
  it('catches about every second time where rabbits are, and hardly ever where none are', () => {
    for (const h of rabbits) { expect(oddsAt(h.feed, rabbits)).toBe(SNARE.good); expect(oddsAt({ x: (h.feed.x + h.cover.x) / 2, z: (h.feed.z + h.cover.z) / 2 }, rabbits)).toBe(SNARE.good); } expect(oddsAt({ x: 9000, z: 9000 }, rabbits)).toBeCloseTo(SNARE.poor, 6);
    const rnd = mulberry32(4); let got = 0; for (let i = 0; i < 400; i++) { const t = freshTrap(); waits(t, SNARE.hours - 0.5, SNARE.good, rnd); expect(t.is).toBe('set'); waits(t, 1, SNARE.good, rnd); got += Number(t.is === 'rabbit'); } expect(got / 400).toBeGreaterThan(0.42); expect(got / 400).toBeLessThan(0.58);
  });
  it('loses the rabbit if you wait too long', () => { const t = freshTrap(); waits(t, 12, 1, () => 0.5); expect(t).toMatchObject({ is: 'rabbit', n: 1 }); waits(t, SNARE.spoils - 1, 1, () => 0.5); expect(t.is).toBe('rabbit'); waits(t, 2, 1, () => 0.5); expect(t.is).toBe('bad'); const u = freshTrap(); waits(u, 12, 1, () => 0); waits(u, SNARE.safe, 1, () => 0); expect(u.is).toBe('rabbit'); waits(u, 2, 1, () => 0); expect(u.is).toBe('robbed'); });
  it('is set again by hand, and worn out after a few', () => { const t = freshTrap(); for (let i = 1; i <= SNARE.wears; i++) { waits(t, 12, 1, () => 0.5); expect(t.is).toBe('rabbit'); expect(emptied(t)).toBe(i < SNARE.wears); expect(t.is).toBe('loose'); waits(t, 50, 1, () => 0); expect(t.is).toBe('loose'); setAgain(t); } });
  it('is kept in a save, and an old or a broken one is a fresh one', () => { const s = thingOf('snare', at); Object.assign(s.trap!, { is: 'rabbit', h: 3.5, n: 2 }); expect(unkept(JSON.parse(JSON.stringify(keepThings([s])))[0]).trap).toEqual({ is: 'rabbit', h: 3.5, n: 2 }); for (const v of [undefined, 'x', [9, NaN, -3], [null]]) expect(trapOf(v)).toEqual(freshTrap()); expect(trapOf(trapRow({ is: 'bad', h: 1, n: 1 }))).toEqual({ is: 'bad', h: 1, n: 1 }); expect(thingOf('crate', at).trap).toBeUndefined(); });
  it('says how it is, and stays while a rabbit is in it', () => { const s = thingOf('snare', at); expect(stays({ is: 'thing', p: s }, 0)).toBeNull(); s.trap!.is = 'rabbit'; expect(stays({ is: 'thing', p: s }, 0)).toContain('rabbit'); expect(trapText(freshTrap(), SNARE.good)).not.toBe(trapText(freshTrap(), SNARE.poor)); });
  it('is drawn anew only when something happened', () => { let made = 0; const v = createSnares(() => { made++; return new Group(); }), s = thingOf('snare', at); v.show([s]); expect(v.object.children.length).toBe(1); expect(made).toBe(0); s.trap!.is = 'rabbit'; v.show([s]); v.show([s]); expect(made).toBe(1); expect(v.object.children.length).toBe(1); v.show([]); expect(v.object.children.length).toBe(0); });
});
