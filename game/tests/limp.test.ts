/** Dead weight: a shot deer on the ground, and a pile of them in the truck. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { Heap, JOINTS, SHAPES, STANDS, ground, type Carcass, type Joint } from '../src/animals/limp';
import { PILE, cellAt, type Game, type Stowed } from '../src/car/bed';
import { BED } from '../src/car/car';
import { Bedload } from '../src/car/heap';

const flat = () => ground(() => 0), shot = (kind: Carcass, solid = flat()) => { const h = new Heap(solid); h.add({ kind, size: 1, horns: true, x: 0, y: STANDS[kind], z: 0, yaw: 0.4, roll: 0.22 }, 0.2, 2, 0.9); return h; };
const far = (h: Heap, b: number, i: Joint, j: Joint) => Math.hypot(...h.at(b, i).map((v, k) => v - h.at(b, j)[k])), high = (h: Heap, b: number) => Math.max(...JOINTS.filter((j) => !/^horn|^tine|^crown/.test(j)).map((j) => h.at(b, j)[1]));
const deer: Game = { kind: 'deer', size: 1, buck: true }, doe: Game = { kind: 'deer', size: 0.9, buck: false }, boar: Game = { kind: 'boar', size: 1, buck: false }, load = (...all: Game[]): Stowed[] => all.map((game, i) => ({ game, at: PILE[i] }));

describe('dead weight', () => {
  it.each(['deer', 'boar'] as const)('goes down and lies still: %s', (kind) => {
    const h = shot(kind), stood = high(h, 0); h.settle(); expect(h.still).toBe(true); expect(high(h, 0)).toBeLessThan(stood * 0.6); for (const j of JOINTS) expect(h.at(0, j)[1], j).toBeGreaterThan(0);
  });
  it('bends, and does not stretch', () => {
    const h = shot('deer').settle(), was = SHAPES.deer.at, long = (a: Joint, b: Joint) => Math.hypot(...was[a].map((v, k) => v - was[b][k]));
    for (const [a, b] of [['neck', 'nape'], ['head', 'nose'], ['elbL', 'kneL'], ['hocR', 'hofR'], ['top0', 'top3']] as [Joint, Joint][]) expect(Math.abs(far(h, 0, a, b) / long(a, b) - 1), `${a} to ${b}`).toBeLessThan(0.12);
    expect(far(h, 0, 'top0', 'nose')).toBeLessThan(long('top0', 'nose') * 1.02);
  });
  it('lies along a slope', () => { const h = shot('deer', ground((x) => x * 0.4)).settle(); for (const j of JOINTS) { const [x, y] = h.at(0, j); expect(y, j).toBeGreaterThan(x * 0.4 - 0.01); } });
  it('falls the same way every time, so both players see the same', () => { const a = shot('deer').settle(), b = shot('deer').settle(); expect([...a.p]).toEqual([...b.p]); });
  it('fits the models: every bone is where the rules think it is', () => {
    const LONG = { deer: 1.8608, boar: 0.9643 }, side = { deer: 0.08, boar: 0 }, names: Record<Carcass, Partial<Record<Joint, string>>> = { deer: { neck: 'neck1', nape: 'neck2', shoL: 'frontUpr.L', kneL: 'frontHorselink.L', stiR: 'rearLwr.R' }, boar: { neck: 'neck1', nape: 'neck2', shoL: 'frontLwr.L', hipR: 'rearUpr.R' } };
    for (const kind of ['deer', 'boar'] as const) {
      const b = readFileSync(`public/assets/animals/${kind}.glb`), nodes = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString()).nodes as { name: string; children?: number[]; translation?: number[]; rotation?: number[]; scale?: number[] }[], up = new Map<number, number>(); nodes.forEach((n, i) => n.children?.forEach((c) => up.set(c, i)));
      const place = (i: number): number[] => { let v = [0, 0, 0]; for (let n: number | undefined = i; n !== undefined; n = up.get(n)) { const { translation: t = [0, 0, 0], rotation: [x, y, z, w] = [0, 0, 0, 1], scale: s = [1, 1, 1] } = nodes[n]; const p = v.map((c, k) => c * s[k]), a = [y * p[2] - z * p[1] + w * p[0], z * p[0] - x * p[2] + w * p[1], x * p[1] - y * p[0] + w * p[2]]; v = [p[0] + 2 * (y * a[2] - z * a[1]) + t[0], p[1] + 2 * (z * a[0] - x * a[2]) + t[1], p[2] + 2 * (x * a[1] - y * a[0]) + t[2]]; } return v.map((c) => c * LONG[kind]); };
      for (const [j, n] of Object.entries(names[kind])) { const at = place(nodes.findIndex((q) => q.name === n)), want = SHAPES[kind].at[j as Joint]; expect(Math.hypot(at[0] - side[kind] - want[0], at[1] - want[1], at[2] - want[2]), `${kind} ${n}`).toBeLessThan(0.06); }
    }
  });
});

describe('the deer in the truck', () => {
  it.each([['one', load(deer)], ['two', load(deer, doe)], ['four', load(deer, doe, boar, deer)], ['four bucks', load(deer, deer, deer, deer)], ['two boar and two deer', load(boar, boar, deer, doe)]] as const)('stay in the bed: %s', (_, all) => {
    const l = new Bedload(); l.set(all, false); expect(l.heap.count).toBe(all.length);
    for (const [x, y, z, r] of l.balls()) { expect(y - r).toBeGreaterThan(BED.floor - 0.03); expect(z + r).toBeLessThan(BED.cab + 0.03); if (y + r < BED.rim) { expect(Math.abs(x)).toBeLessThan(0.76); expect(z).toBeGreaterThan(BED.gate); } expect(y).toBeLessThan(BED.floor + 1); }
  });
  it('lie next to each other, two on the floor', () => { const l = new Bedload(); l.set(load(deer, doe), false); const [a, b] = [0, 1].map((i) => l.heap.at(i, 'top1')); expect(Math.abs(a[0] - b[0])).toBeGreaterThan(0.35); expect(Math.abs(a[1] - b[1])).toBeLessThan(0.3); });
  it('do not lie inside each other', () => { const l = new Bedload(); l.set(load(deer, doe, boar, deer), false); const { heap } = l, trunk = JOINTS.filter((j) => /^(top|low)/.test(j)); for (let a = 0; a < 4; a++) for (let b = a + 1; b < 4; b++) for (const i of trunk) for (const j of trunk) { const [p, q] = [heap.at(a, i), heap.at(b, j)]; expect(Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2])).toBeGreaterThan((heap.thick(a, i) + heap.thick(b, j)) * 0.7); } });
  it('come down while you watch, and lie there already when you load a game', () => { const l = new Bedload(), one = load(deer); l.set(one, false); expect(l.heap.still).toBe(true); l.set(load(deer, doe), true); expect(l.heap.still).toBe(false); for (let i = 0; i < 400; i++) l.heap.update(1 / 60); expect(l.heap.still).toBe(true); });
  it('make room for a box, and sink when the top one goes', () => {
    const l = new Bedload(), all = load(deer, doe); l.set(all, false); l.set([...all, { box: 'case', stacks: [{ id: 'beer', n: 12 }], at: 6 }], true); expect(l.heap.count).toBe(2); expect(l.heap.still).toBe(false); l.heap.settle(); for (const v of l.heap.p) expect(Number.isFinite(v)).toBe(true);
    l.set([all[0]], true); expect(l.heap.count).toBe(1); l.set([], true); expect(l.heap.count).toBe(0); expect(l.heap.still).toBe(true);
  });
  it('are what you look at, wherever they lie', () => { const l = new Bedload(), all = load(deer, doe); l.set(all, false); const [x, y, z] = l.heap.at(1, 'top2'), eye = { x, y: 1.7, z: -3.6 }, d = Math.hypot(y - eye.y, z - eye.z); expect(cellAt(eye, { x: 0, y: (y - eye.y) / d, z: (z - eye.z) / d }, 3.2, all, [...l.balls()])?.cell).toBe(0); });
});
