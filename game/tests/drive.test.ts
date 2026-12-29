import { describe, expect, it } from 'vitest';
import { LIMIT, choices, loadOf, stow, weighs, type Stowed } from '../src/car/bed';
import { SIZE, onCar, type Pose } from '../src/car/car';
import { Drive, FORD, STEEP, STUCK, TRUCK, UNDER, inWay, knock, roadsUnder, stepOut, torque, type Pedals, type Under } from '../src/car/drive';
import { HOLDS, firstBoxes, rummage, small, tuck } from '../src/car/glovebox';
import { CRANK, ENDS, PAIRS, TWIST, WIRES, Wiring } from '../src/car/wires';
import { ITEMS, Pack, pounds, type ItemId, type Stack } from '../src/loot/loot';
import type { Ground } from '../src/player/walker';
import { restore } from '../src/save/save';
import { walls } from '../src/world/solid';

const open: Ground = { heightAt: () => 0, waterDepthAt: () => 0, trunksNear: () => [], inside: () => true }, off: Pedals = { go: 0, turn: 0, brake: false }, gas = { ...off, go: 1 };
const start = (g: Partial<Ground> = {}, u: Under = UNDER.road, load = 0, p: Pose = { x: 0, z: 0, yaw: 0 }) => new Drive({ ...p }, { ...open, ...g }, () => u, () => load);
const run = (d: Drive, s: number, want: Pedals, engine = true, each: () => void = () => {}) => { for (let t = 0; t < s; t += 1 / 60) { d.update(1 / 60, want, engine); each(); } return d; };
const sane = (d: Drive) => { for (const v of [d.at.x, d.at.z, d.at.yaw, d.y, d.pitch, d.lean, d.speed, d.slide, d.turn, d.rpm]) expect(Number.isFinite(v)).toBe(true); };

describe('driving', () => {
  it('pulls away, changes up, reaches its top speed and no more, and sits level', () => {
    const d = run(start(), 5, gas); expect(d.speed).toBeGreaterThan(11); expect(d.speed).toBeLessThan(22); expect(d.gear).toBeGreaterThan(1); expect(Math.abs(d.at.x)).toBeLessThan(0.01);
    run(d, 40, gas); expect(d.speed).toBeGreaterThan(TRUCK.top - 4); expect(d.speed).toBeLessThan(TRUCK.top + 0.5); expect(Math.abs(d.pitch)).toBeLessThan(0.06); expect(Math.abs(d.y)).toBeLessThan(0.05); expect(d.rpm).toBeLessThan(5000); sane(d);
  });
  it('does nothing with the engine off, and rolls to a stop when it dies', () => { const d = run(start(), 3, gas, false); expect(d.at).toEqual({ x: 0, z: 0, yaw: 0 }); run(d, 4, gas); run(d, 60, gas, false); expect(d.speed).toBe(0); });
  it('brakes in a sensible distance, and only then backs up, slowly', () => { const d = run(start(), 6, gas), v = d.speed, z = d.at.z; let n = 0; while (d.speed > 0.6 && n++ < 600) d.update(1 / 60, { ...off, go: -1 }, true); expect(d.at.z - z).toBeLessThan((v * v) / 2 / 6); run(d, 6, { ...off, go: -1 }); expect(d.speed).toBeLessThan(-3); expect(d.speed).toBeGreaterThan(-TRUCK.reverse - 0.5); });
  it('turns the way you ask, tightly when slow and without spinning when fast', () => {
    const slow = run(start(), 1.2, gas); let y = slow.at.yaw; run(slow, 2, { ...off, go: 0.2, turn: 1 }); expect(slow.at.yaw).toBeGreaterThan(y + 0.5); expect(slow.at.x).toBeGreaterThan(0);
    const right = run(run(start(), 1.2, gas), 2, { ...off, go: 0.2, turn: -1 }); expect(right.at.yaw).toBeCloseTo(-slow.at.yaw, 3);
    for (const u of [UNDER.road, UNDER.grass, UNDER.wet]) { const d = run(start({}, u), 14, gas); let most = 0; run(d, 4, { ...gas, turn: 1 }, true, () => { most = Math.max(most, Math.abs(Math.atan2(d.slide, Math.abs(d.speed)))); }); expect(most, JSON.stringify(u)).toBeLessThan(0.6); expect(Math.abs(d.lean)).toBeLessThan(0.25); sane(d); }
    const back = run(start(), 2, { ...off, go: -1 }); y = back.at.yaw; run(back, 2, { ...off, go: -1, turn: 1 }); expect(back.at.yaw).toBeLessThan(y - 0.2);
  });
  it('slides its tail with the hand brake, more than without', () => { const slid = (brake: boolean) => { const d = run(start({}, UNDER.grass), 6, gas); let most = 0; run(d, 1.5, { go: 0, turn: 1, brake }, true, () => { most = Math.max(most, Math.abs(d.slide)); }); return most; }; expect(slid(true)).toBeGreaterThan(slid(false) * 1.3); });
  it('is slower on grass and with a load in the bed', () => { const far = (u: Under, load = 0) => run(start({}, u, load), 5, gas).at.z; expect(far(UNDER.grass)).toBeLessThan(far(UNDER.road)); expect(far(UNDER.road, 159)).toBeLessThan(far(UNDER.road) * 0.98); const d = run(start({}, UNDER.road, 159), 2, off, false); expect(Math.abs(d.pitch)).toBeLessThan(0.02); expect(Math.abs(d.at.z)).toBeLessThan(0.01); });
  it('stops at a wall however it comes at it, never goes through, and can back away', () => {
    const wall = walls([[{ x: -30, z: 30 }, { x: 30, z: 30 }, { x: 30, z: 31 }, { x: -30, z: 31 }]]);
    for (const yaw of [0, 0.5, -0.9, 1.2]) { const d = start({ wallPush: wall }, UNDER.road, 0, { x: 0, z: 0, yaw }); run(d, 9, gas, true, () => { for (const a of [-1.82, 0, 1.82]) { const p = onCar(d.at, 0, a); if (Math.abs(p.x) < 29) expect(p.z).toBeLessThan(29.2); } }); sane(d); if (!yaw) { expect(d.knocked).toBeGreaterThan(5); expect(Math.abs(d.speed)).toBeLessThan(1); const z = d.at.z; run(d, 3, { ...off, go: -1 }); expect(d.at.z).toBeLessThan(z - 3); } }
  });
  it('goes round a tree, over a log, and not through', () => { const tree = { x: 0.1, z: 20, r: 0.3 }, near = (top: number) => ({ trunksNear: (x: number, z: number, r: number) => (Math.hypot(x - tree.x, z - tree.z) <= r + tree.r ? [{ ...tree, top }] : []) }); const d = start(near(Infinity)); let least = 9; run(d, 5, gas, true, () => { for (const a of [-1.8, 0, 1.8]) { const p = onCar(d.at, 0, a); least = Math.min(least, Math.hypot(p.x - tree.x, p.z - tree.z)); } }); expect(least).toBeGreaterThan(1.15); expect(run(start(near(0.2)), 5, gas).at.z).toBeGreaterThan(24); });
  it('is stopped by deep water and cliffs, but always gets out', () => {
    const wet = run(start({ waterDepthAt: (_, z) => Math.max(0, z - 20) * 0.2 }), 9, gas); expect((wet.at.z + SIZE.front - 20) * 0.2).toBeLessThan(FORD + 0.02); const z = wet.at.z; run(wet, 4, { ...off, go: -1 }); expect(wet.at.z).toBeLessThan(z - 3);
    const cliff = run(start({ heightAt: (_, q) => Math.max(0, q - 20) * 1.4 }), 9, gas); expect(cliff.at.z).toBeLessThan(23); run(cliff, 4, { ...off, go: -1 }); expect(cliff.at.z).toBeLessThan(18); expect(STEEP).toBeLessThan(1);
  });
  it('can be rocked free when it is wedged', () => {
    let shut: ReturnType<typeof walls> | null = null; const d = start({ wallPush: (x, z, r) => shut?.(x, z, r) ?? null }), bar = (z: number) => [{ x: -20, z }, { x: 20, z }, { x: 20, z: z + 1 }, { x: -20, z: z + 1 }]; run(d, 4, gas); run(d, 6, { ...off, brake: true }); expect(d.still).toBe(true);
    const z = d.at.z; shut = walls([bar(z + 2.9), bar(z - 3.9)]); run(d, 4, gas); expect(Math.abs(d.at.z - z)).toBeLessThan(0.5); expect(d.strain).toBeGreaterThan(STUCK); expect(d.free()).toBe(true); expect(d.at.z).toBeLessThan(z - 6); shut = null; run(d, 2, gas); expect(d.strain).toBe(0); expect(d.speed).toBeGreaterThan(3); const lost = start(); expect(lost.free()).toBe(true); expect(Math.hypot(lost.at.x, lost.at.z)).toBeCloseTo(3); expect(start({ inside: () => false }).free()).toBe(false);
  });
  it('climbs a hill, stays put on it with nobody driving, and lands a drop', () => {
    const hill = { heightAt: (_: number, z: number) => z * 0.2 }, d = run(start(hill), 6, gas); expect(d.speed).toBeGreaterThan(5); expect(Math.abs(d.pitch - Math.atan(0.2))).toBeLessThan(0.08);
    const p = start(hill); run(p, 20, { ...off, brake: true }, false); expect(Math.abs(p.at.z)).toBeLessThan(0.3);
    const step = run(start({ heightAt: (_, z) => (z > 30 ? -1.2 : 0) }), 1, gas); let air = 0; run(step, 5, gas, true, () => { if (step.springs.every((s) => s <= -TRUCK.droop)) air++; expect(Math.abs(step.pitch)).toBeLessThan(0.9); }); run(step, 2, off); sane(step); expect(step.at.z).toBeLessThan(200);
  });
  it('goes the same at 20 frames a second as at 60', () => { const at = (fps: number) => { const d = start(); for (let i = 0; i < 4 * fps; i++) d.update(1 / fps, { ...gas, turn: i > 2 * fps ? 0.4 : 0 }, true); return d.at; }; const a = at(20), b = at(60); expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeLessThan(1); });
  it('knows roads from grass, who is in the way, and where you can climb out', () => {
    const u = roadsUnder([{ half: 3, points: [{ x: -50, z: 0 }, { x: 50, z: 0 }] }, { half: 2, kind: 'gravel', points: [{ x: 0, z: 0 }, { x: 0, z: 90 }] }]); expect(u(10, 2)).toBe(UNDER.road); expect(u(1, 70)).toBe(UNDER.gravel); expect(u(20, 9)).toBeNull(); expect(torque(9999)).toBe(0);
    const p = { x: 4, z: 4, yaw: 0.7 }, nose = onCar(p, 0, 2.9), by = onCar(p, 1.6, 0); expect(inWay(p, nose.x, nose.z, 0.3)).toBe(true); expect(inWay(p, by.x, by.z, 0.3)).toBe(false);
    const out = stepOut(p, open, 0)!; expect(inWay(p, out.x, out.z, 0.34)).toBe(false); expect(onCar(p, 2, 0).x > p.x).toBe(out.x > p.x); expect(stepOut(p, { ...open, wallPush: (x, z) => ({ x: x + 1, z }) }, 0)).toBeNull();
  });
});

describe('hot-wiring', () => {
  const luck = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  it('always has every partner, one end that only looks right, and no two wires alike', () => { expect(new Set(WIRES.map((w) => w.name)).size).toBe(WIRES.length); for (let s = 1; s < 200; s++) { const w = new Wiring(false, luck(s * 977)); expect(w.left).toHaveLength(PAIRS); expect(new Set(w.right).size).toBe(ENDS); for (const l of w.left) expect(w.right).toContain(l); expect(w.left.some((l) => w.right.includes(l ^ 1))).toBe(true); } });
  const solve = (tool: boolean, wired = false) => { const w = new Wiring(wired, luck(5)); let t = 0, joined = 0; for (; t < 60; t += 1 / 60) { while (!w.cranking && w.right[w.pick] !== w.left[w.joined.length]) w.move(1); const did = w.update(1 / 60, true, tool); if (did === 'joined') joined++; if (did === 'joined') w.update(1 / 60, false, tool); if (did === 'started') break; } return { t, joined }; };
  it('starts once all three are right, quicker with a screwdriver, and at once if it is wired already', () => { const hand = solve(false), tool = solve(true), again = solve(false, true); expect(hand.joined).toBe(PAIRS); expect(hand.t).toBeLessThan(PAIRS * TWIST.hand + CRANK.least + CRANK.more + 0.5); expect(tool.t).toBeLessThan(hand.t - 2); expect(again.joined).toBe(0); expect(again.t).toBeLessThan(1); });
  it('sparks at the wrong ones, needs the key let go between, and keeps what is twisted when you are pulled off', () => {
    const w = new Wiring(false, luck(5)), hold = (s: number) => { const out: string[] = []; for (let t = 0; t < s; t += 0.05) { const d = w.update(0.05, true, false); if (d) out.push(d); } return out; };
    while (w.right[w.pick] === w.left[0]) w.move(1); expect(hold(9)).toEqual(['spark']); expect(w.joined).toEqual([]); w.update(0.1, false, false); while (w.right[w.pick] !== w.left[0]) w.move(-1); expect(hold(9)).toEqual(['joined']);
    w.update(0.1, false, false); hold(0.8); expect(w.k).toBeGreaterThan(0.3); w.stop(); expect(w.k).toBe(0); expect(hold(3)).toEqual([]); expect(w.joined).toHaveLength(1); for (let i = 0; i < 12; i++) { w.move(1); expect(w.joined).not.toContain(w.right[w.pick]); }
  });
});

describe('what it carries', () => {
  const count = (p: Pack, all: Stack[]) => { const n: Record<string, number> = {}; for (const s of [...p.stacks, ...all]) n[s.id] = (n[s.id] ?? 0) + s.n; return n; };
  it('has a glovebox for four small things, and nothing is lost', () => {
    const p = new Pack(), box: Stack[] = []; for (const id of ['screwdriver', 'rounds', 'pills', 'hunting', 'beans', 'bat', 'jacket', 'corn'] as ItemId[]) p.add({ id, n: 1 }); const was = count(p, box);
    expect(rummage(box, p).some((c) => /bat |jacket|corn/.test(c.say))).toBe(false); for (let i = 0; i < HOLDS; i++) rummage(box, p).find((c) => c.say.startsWith('put'))!.act(); expect(box).toHaveLength(HOLDS); expect(count(p, box)).toEqual(was); expect(rummage(box, p).find((c) => c.say.startsWith('put'))!.act()).toMatch(/full/); expect(count(p, box)).toEqual(was);
    while (box.length) rummage(box, p)[0].act(); expect(count(p, box)).toEqual(was); expect(tuck(box, { id: 'hatchet', n: 1 })).toBe(1); for (const s of firstBoxes().flat()) expect(small(s.id)).toBe(true);
  });
  it('carries so many pounds and no more, and what does not go stays in your pack', () => {
    const bed: Stowed[] = [], p = new Pack(), lift = () => {}; stow(bed, { game: { kind: 'boar', size: 1.5, buck: false } }); p.add({ id: 'branch', n: 144 });
    for (let i = 0; i < 9; i++) for (const cell of [6, 7, 8]) choices(bed, cell, p, null, false, lift).find((c) => c.say.startsWith('put'))?.act();
    expect(loadOf(bed)).toBeLessThanOrEqual(LIMIT); expect(loadOf(bed)).toBeGreaterThan(LIMIT - 6); expect(p.count('branch') + bed.flatMap((s) => ('box' in s ? s.stacks : [])).reduce((n, s) => n + s.n, 0)).toBe(144); expect(choices(bed, 6, p, null, false, lift).find((c) => c.say.startsWith('put'))!.act()).toMatch(/more than the truck/);
    expect(choices([{ box: 'bag', stacks: [{ id: 'branch', n: 72 }], at: 6 }, { box: 'bag', stacks: [{ id: 'branch', n: 60 }], at: 7 }], 0, p, { kind: 'deer', size: 1, buck: true }, false, lift)).toEqual([]);
    for (const id of Object.keys(ITEMS) as ItemId[]) expect(pounds([{ id, n: 1 }])).toBeGreaterThan(0); expect(weighs({ game: { kind: 'deer', size: 1, buck: true } })).toBe(130);
  });
  it('is in the save, and an older save gets what the glovebox first had', () => { const s = (c: object) => restore({ hours: 9, home: { x: 0, z: 0 }, cars: [{ x: 1, z: 2, yaw: 0, bed: [], ...c }] })!.cars[0]; expect(s({}).box).toEqual(firstBoxes()[0]); expect(s({}).wired).toBe(false); expect(s({ box: [], wired: true })).toMatchObject({ box: [], wired: true }); expect(s({ box: [{ id: 'bat', n: 1 }, { id: 'pills', n: 1 }] }).box).toEqual([{ id: 'pills', n: 1 }]); });
});

describe('hitting somebody', () => {
  const at = { x: 0, z: 0, yaw: 0 };
  it('throws them the way the truck goes, higher and with more tumble the faster it is', () => {
    const slow = knock(at, 0, 4, 0, 2), fast = knock(at, 0, 16, 0, 2);
    expect(slow.v.z).toBeGreaterThan(3); expect(fast.v.z).toBeGreaterThan(slow.v.z * 3); expect(fast.v.y).toBeGreaterThan(slow.v.y * 2); expect(fast.spin).toBeGreaterThan(slow.spin * 1.8);
    expect(slow.v.x).toBeCloseTo(0);
  });
  it('sends them off to the side they were struck on, whichever way it points', () => {
    expect(knock(at, 0, 10, 0.8, 2).v.x).toBeGreaterThan(1); expect(knock(at, 0, 10, -0.8, 2).v.x).toBeLessThan(-1);
    expect(knock({ ...at, yaw: Math.PI / 2 }, 10, 0, 2, -0.8).v.z).toBeLessThan(-1);
  });
});
