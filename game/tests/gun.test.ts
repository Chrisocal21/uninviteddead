import { describe, expect, it } from 'vitest';
import { cast, scatter, type World } from '../src/gun/cast';
import { Arms, GUNS } from '../src/gun/rules';

const spare = (pistol: number, shotgun = 10) => new Arms({ pistol, shotgun, pump: shotgun, rifle: 0 }, undefined, undefined, () => ['pistol', 'shotgun']);
const run = (a: Arms, seconds: number) => { const out: string[] = []; for (let t = 0; t < seconds; t += 1 / 60) out.push(...a.update(1 / 60, {})); return out; };

describe('the guns', () => {
  it('fires one round a click, no faster than the gun can', () => {
    const a = spare(48);
    expect(a.update(0.016, { fire: true })).toEqual(['shot']);
    expect(a.update(0.016, { fire: true })).toEqual([]);
    run(a, GUNS.pistol.between);
    expect(a.update(0.016, { fire: true })).toEqual(['shot']);
    expect(a.ammo.pistol).toBe(10); expect(a.shots).toBe(2);
  });
  it('clicks when empty and starts to reload', () => {
    const a = spare(5);
    a.ammo.pistol = 0;
    expect(a.update(0.016, { fire: true })).toEqual(['dry', 'reload']);
    expect(a.update(0.016, { fire: true })).toEqual([]); // not while reloading
    expect(run(a, GUNS.pistol.reload + 0.1)).toEqual(['loaded']);
    expect(a.ammo.pistol).toBe(5); expect(a.spare.pistol).toBe(0); // only what there was
    a.ammo.pistol = 0;
    expect(a.update(0.016, { fire: true })).toEqual(['dry']);
  });
  it('keeps every round through a reload cut short by a swap', () => {
    const a = spare(20);
    a.ammo.pistol = 3;
    a.update(0.016, { reload: true }); run(a, 1);
    expect(a.update(0.016, { swap: true })).toEqual(['swap']);
    expect(a.id).toBe('shotgun');
    expect(a.update(0.016, { fire: true })).toEqual([]); // still coming up
    run(a, 3); a.update(0.016, { swap: true });
    expect([a.id, a.ammo.pistol, a.spare.pistol, a.reloading]).toEqual(['pistol', 3, 20, null]);
  });
  it('never fills past the magazine, and does not reload a full gun', () => {
    const a = spare(Infinity);
    expect(a.update(0.016, { reload: true })).toEqual([]);
    a.update(0.016, { fire: true }); a.update(0.2, { reload: true }); run(a, 2);
    expect(a.ammo.pistol).toBe(12); expect(a.spare.pistol).toBe(Infinity);
  });
});

describe('bullets', () => {
  const box = [{ x: -1, z: -10 }, { x: 1, z: -10 }, { x: 1, z: -12 }, { x: -1, z: -12 }];
  const world: World = { solids: [{ points: box, y0: 0, y1: 3 }], heightAt: () => 0, trunksNear: (x, z, r) => (Math.hypot(x - 5, z + 5) < r + 0.5 ? [{ x: 5, z: -5, r: 0.5, top: 20 }] : []) };
  const eye = { x: 0, y: 1.6, z: 0 }, ahead = { x: 0, y: 0, z: -1 };
  it('stops at the near side of a wall, whose face looks back', () => {
    const h = cast(eye, ahead, 50, world)!;
    expect(h.distance).toBeCloseTo(10); expect(h.normal.z).toBeCloseTo(1); expect(h.what).toBe('wall');
  });
  it('goes over a wall, and no further than its range', () => {
    expect(cast({ ...eye, y: 4 }, ahead, 50, world)).toBeNull();
    expect(cast(eye, ahead, 9, world)).toBeNull();
  });
  it('hits trees and the ground', () => {
    const s = Math.SQRT1_2, tree = cast(eye, { x: s, y: 0, z: -s }, 50, world)!;
    expect(tree.what).toBe('wood'); expect(tree.distance).toBeCloseTo(Math.hypot(5, 5) - 0.5);
    const down = cast(eye, { x: 0, y: -s, z: s }, 50, world)!;
    expect(down.what).toBe('ground'); expect(down.at.z).toBeCloseTo(1.6, 1); expect(down.normal.y).toBeCloseTo(1);
  });
  it('scatters pellets inside the cone', () => {
    let k = 0; const rnd = () => (k = (k + 0.618034) % 1);
    for (let i = 0; i < 200; i++) { const d = scatter({ x: 0.6, y: 0, z: -0.8 }, 0.075, rnd); expect(Math.acos(0.6 * d.x - 0.8 * d.z)).toBeLessThan(0.0751); expect(Math.hypot(d.x, d.y, d.z)).toBeCloseTo(1); }
  });
});
