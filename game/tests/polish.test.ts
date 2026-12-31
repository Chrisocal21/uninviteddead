import { describe, expect, it } from 'vitest';
import { Pack, type Stack } from '../src/loot/loot';
import { clearOut, sort, SORT_IDS } from '../src/loot/sort';
import { WIDE, across, aimed, wideOf } from '../src/player/wide';
import { NEAREST, looseAt, stepsOut } from '../src/player/loose';
import { sideOf } from '../src/hud/hitmark';
import { entries } from '../src/menu/rules';

describe('sorting your pack', () => {
  it('does not make food fresh again', () => {
    const all: Stack[] = [{ id: 'venison', n: 2, by: 100 }, { id: 'nails', n: 5 }, { id: 'venison', n: 1, by: 40 }];
    for (const how of SORT_IDS) { const p = new Pack(24); p.stacks.push(...all.map((s) => ({ ...s }))); sort(p, how); const meat = p.stacks.filter((s) => s.id === 'venison'); expect(meat.reduce((n, s) => n + s.by! * s.n, 0)).toBeCloseTo(240); expect(p.stacks.find((s) => s.id === 'nails')!.by).toBeUndefined(); }
  });
});

describe('take everything', () => {
  it('takes what fits, says how it went, and leaves the rest where it was', () => {
    const all: Stack[] = [{ id: 'screwdriver', n: 1 }, { id: 'venison', n: 1, by: 50 }], p = new Pack(24); expect(clearOut(all, p)).toMatch(/^Took: Screwdriver, Huckleberry venison$/); expect(all).toEqual([]); expect(p.stacks.find((s) => s.id === 'venison')!.by).toBe(50);
    const more: Stack[] = [{ id: 'screwdriver', n: 1 }, { id: 'candy', n: 1 }], one = new Pack(1); expect(clearOut(more, one)).toMatch(/Your pack is full/); expect(more).toHaveLength(1); expect(clearOut(more, one)).toBe('Your pack is full'); expect(more).toHaveLength(1);
  });
});

describe('how wide you see', () => {
  it('comes as it always was, and only takes what the slider can say', () => { expect(wideOf(undefined)).toBe(68); expect(wideOf('90')).toBe(68); expect(wideOf(5)).toBe(68); expect(wideOf(WIDE.most)).toBe(WIDE.most); expect(wideOf(WIDE.most + 1)).toBe(68); expect(wideOf(NaN)).toBe(68); });
  it('is said the way other games say it', () => { expect(across(68)).toBe(100); expect(across(WIDE.least)).toBeLessThan(90); expect(across(WIDE.most)).toBeGreaterThan(112); });
  it('gives everybody the same picture over the sights', () => { for (const w of [WIDE.least, 68, WIDE.most]) expect(aimed(w, 20, 1)).toBe(48); expect(aimed(80, 20, 0)).toBe(80); expect(aimed(80, 20, 0.5)).toBe(64); });
});

describe('stuck', () => {
  it('finds the nearest free ground, on any side', () => {
    const at = looseAt({ x: 10, z: 5 }, (x) => x > 11.5)!; expect(at.x).toBeGreaterThan(11.5); expect(at.x).toBeLessThan(12); expect(Math.abs(at.z - 5)).toBeLessThan(0.6);
  });
  it('goes further off each time you say it again, and gives up at some point', () => {
    const free = () => true, far = (n: number) => { const p = looseAt({ x: 0, z: 0 }, free, NEAREST[n])!; return Math.hypot(p.x, p.z); };
    expect(far(0)).toBeLessThan(1); expect(far(1)).toBeGreaterThan(2); expect(far(2)).toBeGreaterThan(5); expect(looseAt({ x: 0, z: 0 }, () => false)).toBeNull();
  });
  it('starts over once you have got away', () => {
    expect(stepsOut(null, { x: 0, z: 0 }, 100)).toBe(0); const last = { n: 0, x: 1, z: 0, t: 100 };
    expect(stepsOut(last, { x: 1.2, z: 0 }, 110)).toBe(1); expect(stepsOut({ ...last, n: 2 }, { x: 1.2, z: 0 }, 110)).toBe(2); expect(stepsOut(last, { x: 9, z: 0 }, 110)).toBe(0); expect(stepsOut(last, { x: 1, z: 0 }, 400)).toBe(0);
  });
  it('is on the pause menu, and not on the title', () => { for (const room of [null, { far: true }]) { expect(entries({ started: true, saved: false, room }).map((e) => e.id)).toContain('loose'); expect(entries({ started: false, saved: false, room }).map((e) => e.id)).not.toContain('loose'); } });
});

describe('the mark where a hit came from', () => {
  // the camera looks along -z at yaw 0, and turns left as yaw grows
  it('is ahead, right, behind and left', () => {
    const you = { x: 0, z: 0, yaw: 0 }; expect(sideOf(you, { x: 0, z: -3 })).toBeCloseTo(0); expect(sideOf(you, { x: 3, z: 0 })).toBeCloseTo(Math.PI / 2); expect(Math.abs(sideOf(you, { x: 0, z: 3 }))).toBeCloseTo(Math.PI); expect(sideOf(you, { x: -3, z: 0 })).toBeCloseTo(-Math.PI / 2);
  });
  it('follows as you turn to it', () => { expect(sideOf({ x: 0, z: 0, yaw: Math.PI / 2 }, { x: -3, z: 0 })).toBeCloseTo(0); expect(sideOf({ x: 2, z: 2, yaw: 9 * Math.PI }, { x: 2, z: 5 })).toBeCloseTo(0); });
});
