/** A deer or a boar over somebody's shoulder, and on the hood of the truck. */
import { describe, expect, it, vi } from 'vitest';
import { BODY, FIST, GLASS, LID, RACK, heldAt, racked, slung, type Slung } from '../src/animals/carried';
import { JOINTS, SHAPES, type Heap, type Joint } from '../src/animals/limp';

const ALL: [string, Slung][] = [['a big buck', { kind: 'deer', size: 1.06, horns: true }], ['a doe', { kind: 'deer', size: 0.95, horns: false }], ['a yearling', { kind: 'deer', size: 0.8, horns: false }], ['a boar', { kind: 'boar', size: 1, horns: false }]];
const HORN = /^horn|^tine/, joints = (g: Slung) => JOINTS.filter((j) => g.horns || !HORN.test(j)), trunk = JOINTS.filter((j) => /^(top|low)/.test(j));
/** How deep a ball is inside the body of whoever carries it (m). */
const inside = ([x, y, z]: number[], r: number) => Math.max(...BODY.map(({ a, b, thick, deep }) => {
  let least = 9; for (let i = 0; i <= 40; i++) { const p = a.map((v, k) => v + ((b[k] - v) * i) / 40), d = Math.hypot(x - p[0], y - p[1], z - p[2]); least = Math.min(least, d - r - thick * (d ? Math.hypot(x - p[0], y - p[1], (z - p[2]) * deep) / d : 1)); } return -least;
}));
const LINKS: [Joint, Joint][] = [['top0', 'low0'], ['neck', 'nape'], ['nape', 'head'], ['head', 'nose'], ['shoL', 'elbL'], ['elbR', 'kneR'], ['kneL', 'toeL'], ['hipR', 'stiR'], ['stiL', 'hocL'], ['hocR', 'hofR'], ['top0', 'top1'], ['top2', 'top3']];
const stretch = (h: Heap, g: Slung) => Math.max(...LINKS.map(([a, b]) => { const s = SHAPES[g.kind].at, p = h.at(0, a), q = h.at(0, b); return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) / (g.size * Math.hypot(s[a][0] - s[b][0], s[a][1] - s[b][1], s[a][2] - s[b][2])) - 1; }));

describe.each(ALL)('%s over a shoulder', (_, g) => {
  const h = slung(g), at = (j: Joint) => h.at(0, j);
  it('does not go through whoever carries it', () => { for (const j of joints(g)) expect(inside(at(j), h.thick(0, j)), j).toBeLessThan(0.035); });
  it('does not stretch', () => expect(stretch(h, g)).toBeLessThan(0.1));
  it('lies over the right shoulder, its belly to the neck, and both ends hang down', () => {
    const mid = (s: 'top' | 'low') => at(`${s}1`).map((v, k) => (v + at(`${s}2`)[k]) / 2), [x, y] = mid('low'); expect(x).toBeLessThan(-0.1); expect(x).toBeGreaterThan(-0.35); expect(y).toBeGreaterThan(0.1);
    expect(mid('top')[0]).toBeLessThan(x); for (const s of ['top', 'low'] as const) expect(Math.max(at(`${s}0`)[1], at(`${s}3`)[1]), s).toBeLessThan(mid(s)[1] - 0.05);
  });
  it('has its head down the back and its hind legs down the front, where the fist holds them', () => {
    expect(at('head')[2]).toBeLessThan(-0.12); expect(at('head')[1]).toBeLessThan(-0.1); expect(at('nape')[1]).toBeLessThan(at('top0')[1] - 0.05); for (const j of ['hofL', 'hofR', 'hocL', 'hocR'] as const) expect(at(j)[2], j).toBeGreaterThan(0.1);
    const held = heldAt(h); expect(Math.hypot(...held.map((v, k) => v - FIST[g.kind][k]))).toBeLessThan(0.05);
  });
});
describe.each(ALL)('%s on the hood', (_, g) => {
  const h = racked(g), at = (j: Joint) => h.at(0, j);
  it('lies on the rack, not in it, and not through the windshield', () => {
    for (const j of joints(g)) { const [x, y, z] = at(j), r = h.thick(0, j); expect(z - r, j).toBeGreaterThan(GLASS - 0.03); if (Math.abs(x) < RACK.x - 0.05 && z > RACK.z0 + 0.05 && z < RACK.z1 - 0.05) expect(y - r, j).toBeGreaterThan(RACK.top - 0.03); else if (Math.abs(x) < LID.x - 0.05 && z < LID.z1 - 0.05) expect(y - r, j).toBeGreaterThan(LID.top - 0.03); }
  });
  it('does not stretch', () => expect(stretch(h, g)).toBeLessThan(0.1));
  it('leaves the driver the road: its trunk is on the passenger\'s side, and low', () => { for (const j of trunk) { const [x, y] = at(j); expect(x, j).toBeLessThan(0); expect(y + h.thick(0, j), j).toBeLessThan(1.62); } });
});
describe('a carried animal', () => {
  it('hangs the same way every time, so both players see the same', async () => {
    const [, g] = ALL[0], over = [...slung(g).p], on = [...racked(g).p]; vi.resetModules(); const again = await import('../src/animals/carried'); expect(again.slung).not.toBe(slung); expect([...again.slung(g).p]).toEqual(over); expect([...again.racked(g).p]).toEqual(on);
  });
  it('is worked out once', () => { const [, g] = ALL[1]; expect(slung({ ...g })).toBe(slung(g)); expect(slung({ ...g, size: 0.9 })).not.toBe(slung(g)); });
});
