import { describe, expect, it } from 'vitest';
import { roundOf, stride } from '../src/player/figure';
import type { PlayerState } from '../src/player/state';
import { BEHIND, EVERY, Playback, pack, unpack } from '../src/player/wire';

const me = (more: Partial<PlayerState> = {}): PlayerState => ({ x: 1, y: 2, z: 3, yaw: 0.5, pitch: -0.2, speed: 4.4, grounded: true, running: false, crouched: 0, prone: 0, lean: 0, climbing: null, gun: 'shotgun', ammo: 2, aiming: true, reload: null, bash: 0.4, shots: 7, down: false, use: { what: 'bandage', k: 0.4 }, ...more });
describe('a player sent to someone else', () => {
  it('arrives as they were, in a small packet', () => { for (const more of [{ bash: 0.3, off: 'shove' }, { bash: 0.3, off: 'kick' }, { guard: true }, { bash: 0.3 }] as Partial<PlayerState>[]) expect(unpack(pack(me(more)))).toEqual(me(more)); expect(unpack(JSON.parse(JSON.stringify(pack(me()))))).toEqual(me()); expect(JSON.stringify(pack(me({ x: -123.456789, yaw: -3.0123456 }))).length).toBeLessThan(110); });
  it('moves smoothly between packets, even when they come unevenly', () => {
    const b = new Playback(), at: number[] = []; let sent = 0;
    for (let t = 0; t < 1.8; t += 1 / 60) {
      while (sent * EVERY + (sent % 3) * 0.004 <= t) { b.push(pack(me({ x: sent * EVERY * 4.4 })), sent * EVERY + (sent % 3) * 0.004); sent++; }
      if (t > 0.3) at.push(b.at(t)!.x);
    }
    for (let i = 1; i < at.length; i++) { expect(at[i] - at[i - 1]).toBeGreaterThan(0.05); expect(at[i] - at[i - 1]).toBeLessThan(0.1); }
  });
  it('turns the short way round, and does not glide when sent somewhere else', () => {
    const b = new Playback(); b.push(pack(me({ yaw: 3.1 })), 0); b.push(pack(me({ yaw: -3.1 })), 0.05); expect(Math.abs(b.at(BEHIND + 0.025)!.yaw)).toBeGreaterThan(3.05);
    b.push(pack(me({ x: 500 })), 0.1); expect(b.at(BEHIND + 0.075)!.x).toBe(1); expect(b.at(9)!.x).toBe(500);
  });
});
describe('their feet', () => {
  it('stay put while they are down, at any speed', () => { for (const v of [0.8, 2, 4.4, 7.2]) for (let t = 0; t < 1; t += 0.02) { const a = stride(t, v), b = stride(t + 1e-4, v); if (a.down && b.down) expect((b.ahead - a.ahead) / 1e-4).toBeCloseTo(-roundOf(v), 3); } });
  it('both leave the ground in a run, never in a walk', () => { const flying = (v: number) => Array.from({ length: 50 }, (_, i) => i / 50).some((t) => !stride(t, v).down && !stride(t + 0.5, v).down); expect(flying(1.8)).toBe(false); expect(flying(7.2)).toBe(true); });
});
