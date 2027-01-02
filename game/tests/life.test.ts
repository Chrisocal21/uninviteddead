import { existsSync, readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { HERDS, Herds, feeding, type Place } from '../src/animals/herds';
import { KINDS, NATURE, TEMPER } from '../src/animals/kinds';
import { sampleHeight, type HeightGrid } from '../src/land/valley/generate/shape';
import { sdPolygon } from '../src/land/valley/geom';
import { unpack } from '../src/land/valley/real';
import { FED, MORNING, MOST, Needs, WATERED, clockText, crowd, crowdOn, isNight, leftText, runners, sleepy, turn } from '../src/life/needs';
import { LEVELS } from '../src/life/level';
import { ITEMS, Pack } from '../src/loot/loot';
import { CAMPS, campAt, inCamp } from '../src/world/camps';
import { PLOTS } from '../src/world/concrete';

describe('the day', () => {
  it('has a night you can sleep through, and wakes you in the light', () => { expect([12, 20, 21, 0, 4, 5].map(isNight)).toEqual([false, false, true, true, true, false]); expect(sleepy(19)).toBe(true); expect(sleepy(12)).toBe(false); expect(isNight(MORNING)).toBe(false); for (let h = 0; h < 24; h += 0.25) if (isNight(h)) expect(sleepy(h)).toBe(true); });
  it('brings more of the dead at night, and a few more every night', () => { expect(crowd(12, 1)).toBeLessThan(crowd(23, 1)); expect(crowd(23, 2)).toBeGreaterThan(crowd(23, 1)); expect(crowd(23, 99)).toBe(MOST); expect(crowd(12, 99)).toBe(crowd(12, 1)); expect(runners(23, 1)).toBeGreaterThan(runners(12, 1)); expect(runners(23, 99)).toBeLessThan(0.7); });
  it('reads the clock', () => { expect([0, 6.5, 12, 14.5, 23.999].map(clockText)).toEqual(['00:00', '06:30', '12:00', '14:30', '23:59']); });
});
describe('food and water', () => {
  it('run down, slower asleep, and stop at nothing', () => { const n = new Needs(), s = new Needs(); n.pass(6); s.pass(6, true); expect(n.food).toBeCloseTo(80 - 600 / FED); expect(n.water).toBeCloseTo(80 - 600 / WATERED); expect(s.food).toBeGreaterThan(n.food); n.pass(500); expect([n.food, n.water]).toEqual([0, 0]); });
  it('decide how you mend', () => { const n = new Needs(); expect(n.mends).toBe(12); n.water = 10; expect(n.mends).toBeLessThan(12); expect(n.mends).toBeGreaterThan(0); n.food = 0; expect(n.mends).toBeLessThan(0); n.take({ feeds: 45, wets: 50 }); expect(n.mends).toBe(12); });
  it('last a night, so that nobody goes to bed well and wakes up dying', () => { const n = new Needs(); n.food = n.water = 40; n.pass(11, true); expect(Math.min(n.food, n.water)).toBeGreaterThan(5); });
  it('are met by what you need most', () => { const k = new Pack(); k.add({ id: 'water', n: 1 }); k.add({ id: 'cooked', n: 1 }); k.add({ id: 'raw', n: 2 }); k.add({ id: 'bandage', n: 1 }); expect(k.useful({ health: 90, food: 20, water: 60 })).toBe('cooked'); expect(k.useful({ health: 90, food: 60, water: 20 })).toBe('water'); expect(k.useful({ health: 40, food: 10, water: 10 })).toBe('bandage'); expect(k.useful({ health: 90, food: 99, water: 99 })).toBe('bandage'); expect('feeds' in ITEMS.raw).toBe(false); });
});
const read = (f: string) => { const b = gunzipSync(readFileSync(`public/assets/map/${f}.dat`)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer; };
const g: HeightGrid = { grid: 2049, size: 1600, cell: 1600 / 2048, h: unpack(read('land'), 2049, 0.02, -100) }, land = (x: number, z: number) => sampleHeight(g, x, z), wet = new Uint8Array(read('water')), woods = new Uint8Array(read('woods')), M = 1025, node = (x: number, z: number) => Math.round(((z + 800) / 1600) * (M - 1)) * M + Math.round(((x + 800) / 1600) * (M - 1));
const place = { heightAt: land, waterDepthAt: (x: number, z: number) => (wet[node(x, z)] ? 1 : 0), trunksNear: () => [], inside: (x: number, z: number, m = 0) => Math.abs(x) < 800 - m && Math.abs(z) < 800 - m, biomeAt: (x: number, z: number) => ({ forest: woods[node(x, z)] / 255 }), wallPush: (x: number, z: number, r: number) => (PLOTS.some((q) => Math.abs(q.p[0].x - x) < 90 && Math.abs(q.p[0].z - z) < 90 && sdPolygon({ x, z }, q.p) < r) ? { x, z } : null) } as unknown as Place;
const still = (x: number, z: number) => ({ x, z, crouching: false, running: false, moving: false });
describe('the animals', () => {
  it('have somewhere open to stand, by day and by night, and a file each', () => { for (const h of [8, 13]) for (const a of new Herds(place, h, 1, HERDS.slice(0, 10)).animals) { const spot = feeding(h) ? HERDS[a.herd].feed : HERDS[a.herd].cover; expect(place.waterDepthAt(a.x, a.z), HERDS[a.herd].name).toBe(0); expect(place.wallPush(a.x, a.z, 0.5)).toBeNull(); expect(Math.hypot(a.x - spot.x, a.z - spot.z)).toBeLessThan(spot.r * 3); } for (const k of KINDS) expect(existsSync(`public/assets/animals/${k}.glb`)).toBe(true); });
  it('keep the bear and the boar away from houses and camps', () => { for (const h of HERDS) if (h.kind && TEMPER[h.kind]) for (const s of [h.feed, h.cover]) { for (const c of CAMPS) expect(Math.hypot(c.x - s.x, c.z - s.z), h.name).toBeGreaterThan(60); if (h.kind === 'bear') for (const q of PLOTS) expect(Math.hypot(q.p[0].x - s.x, q.p[0].z - s.z)).toBeGreaterThan(200); } });
  const meet = (kind: string, away: number, seconds: number, step?: (h: Herds, t: number) => void) => { const h = new Herds(place, 8, 3), a = h.animals.find((k) => k.kind === kind)!, told: string[] = []; const x = a.x + Math.sin(a.yaw) * away, z = a.z + Math.cos(a.yaw) * away; for (let t = 0; t < seconds; t += 0.05) { step?.(h, t); h.update(0.05, 8, { x, z }, { ...still(x, z), moving: true }); told.push(...h.told.map((b) => b.what)); } return { h, a, told, far: Math.hypot(a.x - x, a.z - z) }; };
  it('run if they are deer or rabbits', () => { expect(meet('deer', 12, 5).far).toBeGreaterThan(25); expect(meet('rabbit', 6, 5).far).toBeGreaterThan(18); });
  it('warn, charge and hit if they are the bear or a boar', () => { for (const [k, d] of [['bear', 14], ['boar', 8]] as const) { const { told } = meet(k, d, 14); expect(told.indexOf('growl')).toBeGreaterThanOrEqual(0); expect(told.indexOf('roar')).toBeGreaterThan(told.indexOf('growl')); expect(told.indexOf('hit'), k).toBeGreaterThan(told.indexOf('roar')); } });
  it('let you walk past a boar well off', () => { expect(meet('boar', 30, 6).told).not.toContain('roar'); });
  it('go down, can be butchered once, and others come later', () => {
    const h = new Herds(place, 8, 3), a = h.animals[0], from = { x: a.x + 10, z: a.z }; const at = { x: a.x + 10, y: a.y + NATURE.deer.high, z: a.z };
    expect(h.hit(at, { x: -1, y: 0, z: 0 }, 30)?.animal).toBe(a); expect(h.hit(at, { x: 1, y: 0, z: 0 }, 30)?.animal).not.toBe(a); expect(h.strike(a, 25, from)).toBe(false); expect(a.state).toBe('flee'); expect(h.strike(a, 25, from)).toBe(true); expect(h.fallen(a, 2)).toBe(a); a.taken = true; expect(h.fallen(a, 2)).not.toBe(a);
    for (let i = 0; i < 700; i++) h.update(1, 8, { x: 700, z: -700 }, null); expect(a.state).not.toBe('dead');
  });
});
describe('the camps', () => { it('have a bed and a fire you can get to', () => { for (const c of CAMPS) for (const what of ['bedroll', 'campfire'] as const) { const p = c.parts.find((q) => q.what === what)!; expect(campAt(what, inCamp(c, p.x, p.z + 0.9))).toBe(c); } expect(campAt('bedroll', { x: 0, z: 0 })).toBeNull(); }); });

describe('the countdown', () => {
  it('counts down to nightfall by day and to first light by night', () => {
    expect(turn(8)).toEqual({ night: false, left: 12.5 });
    expect(turn(20.5)).toEqual({ night: true, left: 8.25 });
    expect(turn(1)).toEqual({ night: true, left: 3.75 });
    for (let h = 0; h < 24; h += 0.05) { const t = turn(h); expect(t.left).toBeGreaterThan(0); expect(t.night).toBe(isNight(h)); expect(isNight((h + t.left + 0.01) % 24)).toBe(!t.night); }
  });
  it('reads as minutes and seconds, and says 0:00 only once it is over', () => { expect(leftText(12.5)).toBe('12:30'); expect(leftText(0.99)).toBe('1:00'); expect(leftText(0.001)).toBe('0:01'); expect(leftText(0)).toBe('0:00'); });
});

describe('how many are about on each level', () => {
  it('has more of them on a harder level every night, however late, and never more than the horde can draw', () => {
    const { easy, normal, hard } = LEVELS;
    for (let day = 1; day <= 60; day++) for (const hour of [21, 23, 2]) {
      const [e, n, h] = [easy, normal, hard].map((l) => crowdOn(hour, day, l));
      expect(e).toBeLessThan(n); expect(n).toBeLessThan(h); expect(h).toBeLessThanOrEqual(MOST);
    }
    expect([5, 6, 7, 8, 30].map((d) => crowdOn(23, d, hard))).toEqual([12, 12, 12, 12, 12]);
    expect([5, 6, 7, 8, 30].map((d) => crowdOn(23, d, normal))).toEqual([11, 11, 11, 11, 11]);
  });
  it('keeps the first nights and the day as they were', () => {
    expect([1, 2, 3, 4].map((d) => crowdOn(23, d, LEVELS.normal))).toEqual([8, 9, 10, 11]);
    expect(crowdOn(23, 1, LEVELS.hard)).toBe(11); expect(crowdOn(12, 9, LEVELS.normal)).toBe(5); expect(crowdOn(12, 9, LEVELS.hard)).toBeGreaterThan(5);
  });
});
