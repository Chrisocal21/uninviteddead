import type { Object3D } from 'three/webgpu';
import { Rig } from '../src/body/rig';
import { posing } from '../src/zombie/gait';
import { BODIES, CLIPS } from '../src/zombie/horde';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { MEMORY, Mind, canSee, struck, type Sense } from '../src/zombie/mind';
import { Route } from '../src/zombie/route';

const at = (x: number, z: number) => ({ x, z });
const sense = (s: Partial<Sense>): Sense => ({ me: at(0, 0), you: at(20, 0), sees: false, noise: null, ...s });
const run = (m: Mind, seconds: number, s: Sense) => { let hits = 0; for (let t = 0; t < seconds; t += 1 / 60) if (m.update(1 / 60, s)) hits++; return hits; };

describe('a straggler', () => {
  it('sees ahead but not behind, unless you are right beside it', () => {
    expect(canSee(at(0, 0), at(1, 0), at(20, 5))).toBe(true); expect(canSee(at(0, 0), at(1, 0), at(-20, 0))).toBe(false);
    expect(canSee(at(0, 0), at(1, 0), at(-2, 0))).toBe(true); expect(canSee(at(0, 0), at(1, 0), at(60, 0))).toBe(false);
  });
  it('comes for you when it sees you, goes where it last knew you were, and gives up', () => {
    const m = new Mind('walker', () => 0.5);
    run(m, 0.1, sense({ sees: true }));
    expect(m.state).toBe('hunt'); expect(m.goal).toEqual(at(20, 0));
    run(m, 1, sense({ you: at(50, 50) })); expect(m.goal).toEqual(at(20, 0));
    run(m, MEMORY, sense({ you: at(50, 50) })); expect(m.state).toBe('wander');
  });
  it('comes to a noise', () => { const m = new Mind('walker', () => 0.5); m.update(1 / 60, sense({ noise: at(9, 9) })); expect([m.state, m.goal]).toEqual(['hunt', at(9, 9)]); });
  it('strikes once a swing, and misses if you step back', () => {
    const near = sense({ sees: true, you: at(1, 0) }), m = new Mind('walker', () => 0.5);
    expect(run(m, 1.1, near)).toBe(1);
    const n = new Mind('walker', () => 0.5); run(n, 0.2, near);
    expect(n.state).toBe('strike'); expect(run(n, 0.6, sense({ sees: true, you: at(3, 0) }))).toBe(0);
  });
  it('takes four pistol rounds, and knows where they came from', () => {
    const m = new Mind('walker', () => 0.5);
    expect([m.hurt(25, at(5, 5)), m.state, m.goal]).toEqual([false, 'reel', at(5, 5)]);
    m.hurt(25, at(5, 5)); m.hurt(25, at(5, 5));
    expect(m.hurt(25, at(5, 5))).toBe(true); expect(run(m, 3, sense({ sees: true, you: at(1, 0) }))).toBe(0); expect(m.state).toBe('dead');
  });
  it('is hit in the head, the body, or not at all', () => {
    const feet = { x: 0, y: 0, z: -10 }, head = { x: 0, y: 1.65, z: -9.9 }, aim = (y: number, x = 0) => { const d = Math.hypot(x, y - 1.6, 10); return struck({ x: 0, y: 1.6, z: 0 }, { x: x / d, y: (y - 1.6) / d, z: -10 / d }, feet, head); };
    expect(aim(1.65)!.head).toBe(true); expect(aim(1)!.head).toBe(false); expect(aim(1)!.distance).toBeCloseTo(9.8, 0); expect(aim(1, 0.6)).toBeNull(); expect(aim(2.2)).toBeNull();
  });
});

describe('the way to you', () => {
  // a long wall with one door in it, at z = 8
  const route = new Route((x, z) => Math.abs(x) < 0.3 && Math.abs(z) < 20 && Math.abs(z - 8) > 0.7);
  it('goes through the door and never through the wall', () => {
    const you = at(5, 0), me = at(-5, 0);
    for (let i = 0; i < 60; i++) route.update(you);
    expect(route.clear(me, you)).toBe(false);
    let crossed = NaN;
    for (let i = 0; i < 400 && Math.hypot(me.x - you.x, me.z - you.z) > 1; i++) {
      const to = route.clear(me, you) ? you : route.step(me)!, L = Math.hypot(to.x - me.x, to.z - me.z), x = me.x;
      me.x += ((to.x - me.x) / L) * 0.1; me.z += ((to.z - me.z) / L) * 0.1;
      if (x < 0 && me.x >= 0) crossed = me.z;
    }
    expect(crossed).toBeGreaterThan(7); expect(crossed).toBeLessThan(9); expect(Math.hypot(me.x - 5, me.z)).toBeLessThan(1.1);
  });
  it('knows no way from somewhere shut in', () => {
    const shut = new Route((x, z) => Math.abs(Math.hypot(x, z) - 5) < 1);
    for (let i = 0; i < 60; i++) shut.update(at(20, 0));
    expect(shut.step(at(0, 0))).toBeNull();
  });
});

describe('the zombie files', () => {
  const open = (n: string) => { const b = readFileSync(`public/assets/zombies/${n}.glb`); return JSON.parse(b.toString('utf8', 20, 20 + b.readUInt32LE(12))); };
  const bodies = Object.keys(BODIES).map(open), moves = ['moves'].map(open);
  it('have every move the game plays', () => {
    const names = moves.flatMap((m) => m.animations.map((a: { name: string }) => a.name));
    expect(CLIPS.length).toBeGreaterThan(5); for (const n of CLIPS) expect(names).toContain(n);
  });
  it('have every bone the falling, climbing and hammering need', () => {
    for (const b of bodies) { const names = b.nodes.map((n: { name: string }) => n.name); expect(() => new Rig({ getObjectByName: (n: string) => (names.includes(n) ? {} : undefined) } as unknown as Object3D)).not.toThrow(); }
  });
  it('leave the length of the bones to each body, or a short one would be stretched', () => {
    for (const m of moves) for (const a of m.animations) for (const c of a.channels) if (c.target.path !== 'rotation') expect([c.target.path, m.nodes[c.target.node].name]).toEqual(['translation', 'mixamorig:Hips']);
  });
  it('move only bones that every body has', () => {
    for (const b of bodies) {
      const bones = new Set(b.skins[0].joints.map((k: number) => b.nodes[k].name));
      for (const m of moves) for (const a of m.animations) for (const c of a.channels) expect(bones).toContain(m.nodes[c.target.node].name);
    }
  });
});

it('bodies are posed every frame near by and less often far off or out of sight', () => { expect([5, 30, 80].map((d) => posing(d, true))).toEqual([1, 2, 3]); expect([5, 30, 80].map((d) => posing(d, false))).toEqual([3, 3, 6]); });
