/** What keeps you from sleeping, and what wakes you. */
import { describe, expect, it } from 'vitest';
import { Herds, angry, type Herd, type Place } from '../src/animals/herds';
import { KINDS, TEMPER } from '../src/animals/kinds';
import { INSIDE, JUMP, PATIENCE, ROAMS, beastClose, cannotRest, heard, outside, restless, visits, wakes } from '../src/life/night';
import { MORNING, sleepy } from '../src/life/needs';
import { mulberry32 } from '../src/land/util/rng';
import { write, type Msg } from '../src/net/msg';
import { BEAT, Room } from '../src/net/room';

const at = (x: number, z = 0) => ({ x, z }), calm = false, mad = true, open = { at: at(0), shut: false }, shut = { at: at(0), shut: true };
describe('lying down', () => {
  it('goes as long as nothing that can hurt you is near', () => {
    expect(restless([open], [], [])).toBe(null); expect(restless([open], [{ at: at(20), mad: calm }], [])).toBe('dead'); expect(restless([shut], [{ at: at(20), mad: calm }], [])).toBe(null);
    expect(restless([open], [], [{ kind: 'bear', at: at(25), mad: calm }])).toBe('bear'); expect(restless([shut], [], [{ kind: 'bear', at: at(25), mad: calm }])).toBe(null); expect(restless([shut], [], [{ kind: 'bear', at: at(25), mad }])).toBe('bear');
  });
  it('a deer or a rabbit at your feet lets you sleep', () => { for (const kind of ['deer', 'rabbit'] as const) for (const b of [open, shut]) expect(restless([b], [], [{ kind, at: at(1), mad: calm }])).toBe(null); });
  it('a bear counts from further off than a boar, and either from further off in the open', () => { for (const shut of [true, false]) { let was = 0; for (const kind of ['boar', 'bear'] as const) { let d = 0; while (beastClose(kind, d, calm, shut)) d++; expect(d).toBeGreaterThan(was); was = d; } } expect(beastClose('boar', 10, calm, false)).toBe(true); expect(beastClose('boar', 10, calm, true)).toBe(false); });
  it('looks at both beds when there are two', () => { const other = { at: at(100), shut: false }; expect(restless([open, other], [{ at: at(110), mad: calm }], [])).toBe('dead'); expect(restless([open, other], [], [{ kind: 'boar', at: at(105), mad: calm }])).toBe('boar'); });
  it('says it the same way for all of them', () => { expect(cannotRest('dead')).toBe('You cannot rest with the dead so close'); expect(cannotRest('bear')).toBe('You cannot rest with a bear so close'); });
});
describe('one from the woods', () => {
  it('comes by only near where it lives, seldom, and less behind shut doors', () => {
    for (const kind of KINDS) for (let d = 0; d < 900; d += 20) for (const s of [true, false]) { const p = visits(kind, d, s); expect(p).toBeGreaterThanOrEqual(0); expect(p).toBeLessThanOrEqual(0.15); if (d >= (ROAMS[kind] ?? 0)) expect(p).toBe(0); }
    expect(visits('bear', 50, true)).toBeLessThan(visits('bear', 50, false)); expect(visits('bear', 50, true)).toBeGreaterThan(0); expect(visits('bear', 240, false)).toBeLessThan(visits('bear', 50, false)); expect(visits('deer', 0, false)).toBe(0);
  });
});
describe('what comes by', () => {
  const land = { heightAt: () => 0, waterDepthAt: () => 0, trunksNear: () => [], inside: () => true, biomeAt: () => ({ forest: 0 }), wallPush: () => null } as unknown as Place;
  const LAND: Herd[] = [{ name: 'deer', count: 1, feed: { x: 0, z: 0, r: 5 }, cover: { x: 20, z: 0, r: 5 } }, { name: 'the bear', kind: 'bear', count: 1, feed: { x: 0, z: 400, r: 10 }, cover: { x: 60, z: 400, r: 10 } }], bed = { x: 0, z: 220 };
  const herds = () => { const h = new Herds(land, 23, 1, LAND); return { h, bear: h.animals.find((a) => a.kind === 'bear')!, deer: h.animals[0] }; }, off = (a: { x: number; z: number }) => Math.hypot(a.x - bed.x, a.z - bed.z);
  it('knows how far its own ground is from your bed', () => { const { h, bear } = herds(); expect(h.fromHome(bear, bed)).toBeCloseTo(180, 5); expect(h.fromHome(bear, { x: 60, z: 380 })).toBeCloseTo(20, 5); });
  it('stands outside, near enough to wake you and too far to be on you', () => { for (let i = 0; i < 20; i++) { const { h, bear } = herds(); expect(h.visit(bear, bed)).toBe(true); expect(off(bear)).toBeGreaterThan(TEMPER.bear!.close * 2); expect(off(bear)).toBeLessThan(TEMPER.bear!.backed); expect(angry(bear.state)).toBe(false); } });
  it('never stands where it may not, and does not come when there is no room', () => { const { h, bear } = herds(); expect(h.visit(bear, bed, (x) => x > bed.x)).toBe(true); expect(bear.x).toBeGreaterThan(bed.x); const was = { x: bear.x, z: bear.z }; expect(h.visit(bear, bed, () => false)).toBe(false); expect(bear).toMatchObject(was); });
  it('noses about a house, does nothing to you, and goes', () => { const { h, bear } = herds(), you = { ...bed, crouching: false, running: false, moving: false }; h.visit(bear, bed, undefined, INSIDE); let mad = false; for (let t = 0; t < INSIDE - 1; t += 0.05) { h.update(0.05, 1, bed, you); mad ||= angry(bear.state); } expect(mad).toBe(false); expect(h.told.some((d) => d.what === 'hit')).toBe(false); for (let t = 0; t < 40; t += 0.05) h.update(0.05, 1, bed, null); expect(off(bear)).toBeGreaterThan(TEMPER.bear!.close); });
  it('the second of you can tell what it was', () => { const { h, bear } = herds(); expect(outside([bed], h.animals)).toBe(null); for (let i = 0; i < 20; i++) { h.visit(bear, bed); expect(outside([{ x: 500, z: 0 }, bed], h.animals)).toBe('bear'); } h.kill(bear); expect(outside([bed], h.animals)).toBe(null); });
  it('a deer does not come, nor one that was shot', () => { const { h, bear, deer } = herds(); expect(h.visit(deer, bed)).toBe(false); h.kill(bear); expect(h.visit(bear, bed)).toBe(false); });
  it('may go for you out there if you stay, never if you back away, and is home again once you are gone', () => {
    const night = (backs: number) => { let hits = 0; for (let i = 0; i < 30; i++) { const h = new Herds(land, 23, i + 1, LAND), bear = h.animals[1], you = { ...bed, crouching: false, running: false, moving: true }; h.visit(bear, bed); let hit = false; for (let t = 0; t < 40 && !hit; t += 0.05) { h.update(0.05, 1, you, you); if (angry(bear.state)) { const d = Math.hypot(you.x - bear.x, you.z - bear.z); you.x += ((you.x - bear.x) / d) * backs * 0.05; you.z += ((you.z - bear.z) / d) * backs * 0.05; } hit = h.told.some((k) => k.what === 'hit'); } hits += Number(hit); } return hits; };
    expect(night(0)).toBeGreaterThan(3); expect(night(2)).toBe(0);
    const { h, bear } = herds(); h.visit(bear, bed); for (let t = 0; t < 5; t += 0.05) h.update(0.05, 12, { x: 700, z: -700 }, null); expect(h.fromHome(bear, bear)).toBeLessThan(40);
  });
  it('noses about a house, does nothing to you, and goes', () => { const { h, bear } = herds(), you = { ...bed, crouching: false, running: false, moving: false }; h.visit(bear, bed, undefined, INSIDE); let mad = false; for (let t = 0; t < INSIDE - 1; t += 0.05) { h.update(0.05, 1, bed, you); mad ||= angry(bear.state); } expect(mad).toBe(false); expect(h.told.some((d) => d.what === 'hit')).toBe(false); for (let t = 0; t < 40; t += 0.05) h.update(0.05, 1, bed, null); expect(off(bear)).toBeGreaterThan(TEMPER.bear!.close); });
  it('the second of you can tell what it was', () => { const { h, bear } = herds(); expect(outside([bed], h.animals)).toBe(null); for (let i = 0; i < 20; i++) { h.visit(bear, bed); expect(outside([{ x: 500, z: 0 }, bed], h.animals)).toBe('bear'); } h.kill(bear); expect(outside([bed], h.animals)).toBe(null); });
  it('a deer does not come, nor one that was shot', () => { const { h, bear, deer } = herds(); expect(h.visit(deer, bed)).toBe(false); h.kill(bear); expect(h.visit(bear, bed)).toBe(false); });
  it('goes for you out there if you stay, and is home again once you are gone', () => {
    const { h, bear } = herds(), you = { ...bed, crouching: false, running: false, moving: true }; h.visit(bear, bed); let hit = false; for (let t = 0; t < 60 && !hit; t += 0.05) { h.update(0.05, 1, bed, you); hit = h.told.some((d) => d.what === 'hit'); } expect(hit).toBe(true);
    for (let t = 0; t < 5; t += 0.05) h.update(0.05, 12, { x: 700, z: -700 }, null); expect(h.fromHome(bear, bear)).toBeLessThan(40);
  });
});
describe('the night', () => {
  const tries = (hour: number, times: number, beds: Parameters<typeof wakes>[2], n = 4000) => { const r = mulberry32(7); return Array.from({ length: n }, () => wakes(hour, times, beds, r)); };
  it('wakes one player as often as it always has', () => { for (const risk of [0.05, 0.2, 0.5, 0.95]) { const all = tries(21, 0, [{ risk, beast: 0 }]).filter(Boolean); expect(all.length / 4000).toBeCloseTo(risk, 1); expect(all.every((w) => w!.by === 'dead')).toBe(true); } });
  it('twice at most, and not just before morning or by day', () => { const beds = [{ risk: 1, beast: 1 }]; expect(wakes(21, 1, beds, () => 0)).not.toBe(null); expect(wakes(21, 2, beds, () => 0)).toBe(null); expect(wakes(3.5, 0, beds, () => 0)).toBe(null); expect(wakes(12, 0, beds, () => 0)).toBe(null); });
  it('it is still the same night when you wake, so you can lie down again', () => { for (const hour of [19, 21, 23.9, 0.5, 2.9]) for (const w of tries(hour, 0, [{ risk: 1, beast: 0 }], 300)) { const h = (hour + w!.slept) % 24; expect(sleepy(h)).toBe(true); expect(heard(24 + hour, 24 + hour + w!.slept)).toBe('woken'); } });
  it('two in one house are as safe as one there, and in two places as safe as the worse of them', () => {
    const one = tries(21, 0, [{ risk: 0.2, beast: 0 }]).filter(Boolean).length, two = tries(21, 0, [{ risk: 0.2, beast: 0 }, { risk: 0.2, beast: 0 }]).filter(Boolean).length; expect(two).toBe(one);
    const all = tries(21, 0, [{ risk: 0.05, beast: 0 }, { risk: 0.5, beast: 0 }]).filter(Boolean); expect(all.length / 4000).toBeCloseTo(0.5, 1); expect(all.every((w) => w!.bed === 1)).toBe(true);
  });
  it('the dead come first, and one from the woods only when they do not', () => { const all = tries(21, 0, [{ risk: 0.5, beast: 0.15 }]).filter(Boolean); expect(all.filter((w) => w!.by === 'beast').length / 4000).toBeCloseTo(0.075, 1); expect(tries(21, 0, [{ risk: 0, beast: 0.15 }]).filter(Boolean).every((w) => w!.by === 'beast')).toBe(true); });
});
describe('the second of two', () => {
  it('wakes in the same hour as the first, by the clock alone', () => {
    for (const [slept, says] of [[0.25, 'woken'], [3.1, 'woken'], [9, 'morning']] as const) {
      const one = new Room('aaaaaaaa', 1), two = new Room('bbbbbbbb', 2), to: Msg[][] = [[], []]; let a = 45, b = 45, from = NaN, done: { at: number; says: string } | null = null;
      for (let t = 0; t < 12 && !done; t += 0.05) {
        for (const [i, r] of [one, two].entries()) for (const m of to[i].splice(0)) { const out: Msg[] = []; r.hear(write(m), t, i ? b : a, out); to[1 - i].push(...out); }
        to[1].push(...one.tick(t, null, a).out); to[0].push(...two.tick(t, null, b).out); a = one.clock(a) ?? a; b = two.clock(b) ?? b; a += 0.05 / 60; b += 0.05 / 60;
        if (Math.abs(t - 3) < 0.01) from = b; if (Math.abs(t - 3.9) < 0.01) a += slept; // both close their eyes, and the first one's night is over at once
        if (t > 3.9 && heard(from, b) !== 'waits') done = { at: t, says: heard(from, b) };
      }
      expect(done?.says).toBe(says); expect(done!.at).toBeLessThan(3 + PATIENCE); expect(Math.abs(a - b)).toBeLessThan(0.04);
    }
  });
  it('hears from the clock whether it is morning', () => { const from = 3 * 24 + 21; expect(heard(from, from + 0.03)).toBe('waits'); expect(heard(from, 3 * 24 + 24 + MORNING)).toBe('morning'); expect(heard(from, 3 * 24 + 24 + 1.5)).toBe('woken'); const late = 4 * 24 + 2; expect(heard(late, late + 0.4)).toBe('woken'); expect(heard(late, 4 * 24 + MORNING)).toBe('morning'); });
  it('cannot mistake the time it waits for a jump, nor a short sleep for waiting', () => { expect((PATIENCE + 1.8) / 60 + 0.01).toBeLessThan(JUMP); expect(JUMP).toBeLessThan(0.2); expect(PATIENCE).toBeGreaterThan(BEAT * 3); });
});
