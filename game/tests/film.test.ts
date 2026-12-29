import { describe, expect, it } from 'vitest';
import { HOME, above, aim, reel, stand } from '../src/menu/film';

const shots = HOME.map((p) => stand(p, () => 10)), near = (a: { x: number; y: number; z: number }, b: typeof a) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
describe('the film behind the home menu', () => {
  it('moves slowly and never jumps except under black', () => {
    const all = shots.reduce((n, s) => n + s.seconds, 0);
    for (let t = 0; t < all * 2; t += 0.1) {
      const a = reel(shots, t), b = reel(shots, t + 0.1);
      if (a.shot === b.shot) expect(near(a.eye, b.eye)).toBeLessThan(0.12); else expect(Math.min(a.dark, b.dark)).toBeGreaterThan(0.9);
    }
  });
  it('is there at once', () => { expect(reel(shots, 0).dark).toBe(0); });
  it('holds still for people who ask for less motion', () => { expect(near(reel(shots, 1, true).eye, reel(shots, 9, true).eye)).toBe(0); });
});
describe('the film over you while paused', () => {
  const hill = (x: number, z: number) => 20 + x * 0.05 + 10 * Math.sin(z / 50);
  it('stays high over the land, inside the map, and never cuts', () => {
    for (const [x, z, yaw] of [[0, 0, 0.7], [790, -790, 2], [-600, 300, -1]]) {
      const s = above({ x, z, yaw }, hill, [], 640);
      for (let t = 0; t < 120; t += 0.5) { const r = reel([s], t); expect(r.dark).toBe(0); expect(r.eye.y - hill(r.eye.x, r.eye.z)).toBeGreaterThan(40); expect(Math.max(Math.abs(r.eye.x), Math.abs(r.eye.z))).toBeLessThan(665); expect(near(r.eye, reel([s], t + 0.5).eye)).toBeLessThan(0.5); }
    }
  });
  it('turns away from the houses', () => { const s = above({ x: 0, z: 0, yaw: 0 }, () => 0, [{ x: 0, z: -100 }, { x: 10, z: -200 }], 640), far = Math.hypot(s.c.x, s.c.z); expect(-s.c.z / far).toBeLessThan(0.75); });
  it('looks back in from the edge', () => { const s = above({ x: 700, z: 0, yaw: -Math.PI / 2 }, () => 0, [], 640); expect(s.c.x).toBeLessThan(s.a.x); });
});
it('faces what it looks at, the way the player turns', () => { const { yaw, pitch } = aim({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: -5 }); expect(yaw).toBeCloseTo(0); expect(pitch).toBeCloseTo(0); expect(aim({ x: 0, y: 0, z: 0 }, { x: 5, y: 0, z: 0 }).yaw).toBeCloseTo(-Math.PI / 2); });
