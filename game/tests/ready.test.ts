/** How a gun is held from the hip, and what brings it up. */
import { describe, expect, it } from 'vitest';
import { BARREL, DARK, FURTHER, MEETS, NOTICED, READY_AT, RELAXED_AT, SMALL, STAYS, Wary, glimpse, heldAt, inView, pointed, withLines, type Eyes, type Sight } from '../src/gun/ready';
import { GUNS, type GunId } from '../src/gun/rules';

const IDS = Object.keys(GUNS) as GunId[], BIG = 1.25;
/** Where the line of the barrel is this far off (m), as the gun is turned in the game: yaw first, then pitch. */
const lineAt = (at: readonly number[], high: number, far: number) => {
  const [x, y, z] = at, { pitch: a, yaw: b } = pointed(x, y, z, high), way = [-Math.sin(b), Math.cos(b) * Math.sin(a), -Math.cos(b) * Math.cos(a)], from = [x, y + high * Math.cos(a), z + high * Math.sin(a)], t = (-far - from[2]) / way[2];
  return [from[0] + way[0] * t, from[1] + way[1] * t];
};
describe('a gun held from the hip', () => {
  it('points at the dot, relaxed, ready and all the way between', () => { for (const id of IDS) for (const k of [0, 0.3, 0.7, 1]) { const [x, y] = lineAt(heldAt(id, k), BARREL[id] * BIG, MEETS); expect(Math.hypot(x, y), `${id} ${k}`).toBeLessThan(1e-3); } });
  it('is still within a hand of it from across a room to the end of a street', () => { for (const id of IDS) for (const far of [5, 20, 30]) { const [x, y] = lineAt(heldAt(id, 1), BARREL[id] * BIG, far); expect(Math.atan(Math.hypot(x, y) / far), id).toBeLessThan(0.02); } });
  it('comes up and in when it is ready, and never stands in front of the dot', () => {
    for (const id of IDS) { const [a, b] = [RELAXED_AT[id], READY_AT[id]]; expect(b[0]).toBeLessThan(a[0]); expect(b[1]).toBeGreaterThan(a[1] + 0.025); expect(b[0]).toBeGreaterThan(0.06); expect(b[1] + 0.07 * BIG, `${id}: the top of its sights`).toBeLessThan(-0.03); }
  });
});
const eyes = (more: Partial<Eyes> = {}): Eyes => ({ eye: { x: 0, y: 1.6, z: 0 }, ahead: { x: 0, y: 0, z: -1 }, half: 0.8, night: false, lit: () => false, open: () => true, ...more }), at = (far: number, side = 0, more: Partial<Sight> = {}): Sight => ({ x: far * Math.sin(side), y: 1.6, z: -far * Math.cos(side), ...more });
describe('what is in sight', () => {
  it('counts up to 30 meters off, in front of you', () => { expect(NOTICED).toBe(30); expect(inView(at(29), eyes())).toBe(true); expect(inView(at(31), eyes())).toBe(false); expect(inView(at(10, 0.7), eyes())).toBe(true); expect(inView(at(10, 1), eyes())).toBe(false); expect(inView(at(3, Math.PI), eyes())).toBe(false); });
  it('has to be really seen: not behind a wall, but its middle will do when its head is hidden', () => { expect(inView(at(10), eyes({ open: () => false }))).toBe(false); const low = { x: 0, y: 1, z: -10 }; expect(inView(at(10, 0, { mid: low }), eyes({ open: (_, to) => to === low }))).toBe(true); });
  it('is nearer in the dark, unless there is a light on it, and for small things', () => { const night = { night: true }; expect(inView(at(DARK - 1), eyes(night))).toBe(true); expect(inView(at(DARK + 1), eyes(night))).toBe(false); expect(inView(at(29), eyes({ ...night, lit: () => true }))).toBe(true); expect(inView(at(SMALL + 1, 0, { small: true }), eyes())).toBe(false); expect(inView(at(SMALL - 1, 0, { small: true }), eyes())).toBe(true); });
});
describe('being wary', () => {
  const run = (w: Wary, s: number, all: () => Sight[], fires = false) => { let changed = 0, was = w.on; for (let t = 0; t < s; t += 1 / 60) { w.update(1 / 60, fires && t === 0, all, eyes); if (w.on !== was) { changed++; was = w.on; } } return changed; };
  it('starts within a blink of seeing something, and stays a while after', () => { const w = new Wary(); run(w, 0.15, () => [at(20)]); expect(w.on).toBe(true); run(w, STAYS - 0.3, () => []); expect(w.on).toBe(true); run(w, 0.6, () => []); expect(w.on).toBe(false); });
  it('does not flicker when something goes back and forth at the edge of it', () => { const w = new Wary(); let t = 0; expect(run(w, 20, () => [at(NOTICED + 0.8 * FURTHER * Math.sin((t += 0.7)))])).toBeLessThanOrEqual(1); });
  it('comes with a shot too', () => { const w = new Wary(); w.update(1 / 60, true, () => [], eyes); expect(w.on).toBe(true); });
  it('leaves alone what is far away or not there', () => { const w = new Wary(); expect(run(w, 5, () => [at(60), at(20, 2)])).toBe(0); expect(w.on).toBe(false); });
});
describe('the middle of the view', () => {
  it('has the four lines only round a gun that points there', () => { expect(withLines(true, 1, false, false)).toBe(true); expect(withLines(false, 1, true, false)).toBe(false); expect(withLines(true, 0.2, true, false)).toBe(false); });
  it('has the dot alone where you can do something, unless something is about', () => { expect(withLines(true, 1, false, true)).toBe(false); expect(withLines(true, 1, true, true)).toBe(true); });
});
it('shows a hand only now and then at a run', () => {
  let right = 0, left = 0; const n = 200; for (let i = 0; i < n; i++) { const g = glimpse(i * 2 * Math.PI - Math.PI / 2), h = glimpse(i * 2 * Math.PI + Math.PI / 2); right += g.right; left += h.left; }
  expect(right / n).toBeCloseTo(0.2); expect(left / n).toBeCloseTo(0.2); // one time in five for each
  for (let i = 0; i < 30; i += 0.05) { const a = glimpse(i), b = glimpse(i + 0.05); if (a.right !== b.right) expect(Math.sin(i), 'only while it is behind you').toBeGreaterThan(0.99); if (a.left !== b.left) expect(Math.sin(i)).toBeLessThan(-0.99); }
});
