import { describe, expect, it } from 'vitest';
import { Arms, BASH, GUNS, strayOf } from '../src/gun/rules';
import { actionOf, rebind, refused, restore, standard } from '../src/player/keys';
import { Stance } from '../src/player/stance';
import { EYE, Walker, type Ground, type Wish } from '../src/player/walker';
import { climbs } from '../src/world/climbs';

const flat: Ground = { heightAt: () => 0, waterDepthAt: () => 0, trunksNear: () => [], inside: () => true };
const go = (w: Walker, seconds: number, wish: Partial<Wish>) => { for (let t = 0; t < seconds; t += 1 / 60) w.update(1 / 60, { forward: 0, strafe: 0, run: false, crouch: false, jump: false, ...wish }); };
/** A box ahead of you (you face -z from z = 0), from `near` to `far` metres away. */
const withBox = (near: number, far: number, high: number, more: Partial<Ground> = {}) => {
  const c = climbs([{ points: [{ x: -1, z: -far }, { x: 1, z: -far }, { x: 1, z: -near }, { x: -1, z: -near }], y0: 0, y1: high }]);
  const w = new Walker({ ...flat, wallPush: c.push, topAt: c.topAt, ...more }); w.place(0, 0, 0); return w;
};

describe('keys', () => {
  it('moves a key from one action to another, and says so', () => {
    const { binds, taken } = rebind(standard(), 'bash', 0, 'KeyR');
    expect(taken).toBe('reload'); expect(actionOf(binds, 'KeyR')).toBe('bash'); expect(binds.reload).toEqual(['', '']); expect(actionOf(binds, 'KeyV')).toBeNull();
  });
  it('refuses keys the browser needs, and reads back what was saved', () => {
    expect(refused('ControlLeft')).toBeTruthy(); expect(refused('Escape')).toBeTruthy(); expect(refused('KeyG')).toBeNull();
    const { binds } = rebind(standard(), 'crawl', 0, 'KeyX');
    expect(restore(JSON.parse(JSON.stringify(binds)))).toEqual(binds);
    expect(restore('junk')).toEqual(standard()); expect(restore({ jump: ['KeyW', 7] }).jump).toEqual(['KeyW', '']); expect(restore({ jump: ['KeyW', 7] }).forward).toEqual(['', 'ArrowUp']);
  });
  it('gives no key to two actions', () => { const all = Object.values(standard()).flat().filter(Boolean); expect(new Set(all).size).toBe(all.length); });
});

describe('standing, crouching and crawling', () => {
  const ask = { crouch: false, crawl: false, jump: false, run: false, crouchHeld: false };
  it('goes down and up again, and a jump from low down only gets you up', () => {
    const s = new Stance();
    s.update({ ...ask, crouch: true }, false); expect(s.mode).toBe('crouch');
    s.update({ ...ask, crawl: true }, false); expect(s.mode).toBe('crawl');
    expect(s.update({ ...ask, jump: true }, false)).toBe(false); expect(s.mode).toBe('stand'); expect(s.update({ ...ask, jump: true }, false)).toBe(true);
  });
  it('can crouch only while the key is held', () => { const s = new Stance(); s.update({ ...ask, crouch: true, crouchHeld: true }, true); expect(s.mode).toBe('crouch'); s.update(ask, true); expect(s.mode).toBe('stand'); });
  it('crawls low and slow', () => {
    const w = new Walker(flat); w.place(0, 0, 0); go(w, 1, { crouch: true, crawl: true });
    expect(EYE - w.eyeY).toBeGreaterThan(1.2); go(w, 1, { crouch: true, crawl: true, forward: 1 }); expect(w.speed).toBeGreaterThan(0.8); expect(w.speed).toBeLessThan(1.3);
  });
  it('stays down where there is no room to stand', () => { const w = new Walker({ ...flat, roofAt: () => 0.8 }); w.place(0, 0, 0); go(w, 1, {}); expect(w.prone).toBe(1); });
});

describe('climbing', () => {
  it('goes over something thin and lands beyond it', () => { const w = withBox(0.8, 1.3, 0.9); go(w, 0.05, { jump: true }); expect(w.climbing).not.toBeNull(); go(w, 1.5, {}); expect(w.climbing).toBeNull(); expect(w.y).toBe(0); expect(w.z).toBeLessThan(-1.3); });
  it('gets on top of something thick, and walks off it', () => { const w = withBox(0.8, 4, 2); go(w, 1.5, { jump: true }); expect(w.y).toBeCloseTo(2); expect(w.z).toBeLessThan(-0.8); go(w, 2, { forward: 1 }); expect(w.y).toBe(0); expect(w.z).toBeLessThan(-4); });
  it('leaves alone what is too high, too far, or has no room above', () => {
    for (const w of [withBox(0.8, 4, 2.6), withBox(1.6, 4, 1), withBox(0.8, 4, 1, { roofAt: () => 2 })]) { go(w, 0.02, { jump: true }); expect(w.climbing).toBeNull(); }
  });
  it('is stopped by its side when it does not climb', () => { const w = withBox(0.8, 4, 1); go(w, 1, { forward: 1 }); expect(w.y).toBe(0); expect(w.z).toBeGreaterThan(-0.5); });
});

describe('handling', () => {
  const how = { aim: 0, speed: 0, grounded: true, crouched: 0, prone: 0, heat: 0 };
  it('is steadier low, still and aimed', () => {
    const p = GUNS.pistol, still = strayOf(p, how);
    expect(strayOf(p, { ...how, aim: 1 })).toBeLessThan(0.0025); expect(strayOf(p, { ...how, crouched: 1 })).toBeLessThan(still);
    expect(strayOf(p, { ...how, speed: 4.4 })).toBeGreaterThan(still); expect(strayOf(p, { ...how, grounded: false })).toBeGreaterThan(3 * still);
  });
  it('hits out once, drops a reload, and cannot fire meanwhile', () => {
    const a = new Arms({ pistol: 50, shotgun: 5, pump: 5, rifle: 0 }, undefined, undefined, () => ['pistol', 'shotgun']), out: string[] = [];
    a.update(1 / 60, { fire: true }); for (let t = 0; t < 0.3; t += 1 / 60) a.update(1 / 60, {});
    a.update(1 / 60, { reload: true }); expect(a.reloading).not.toBeNull();
    out.push(...a.update(1 / 60, { bash: true })); expect(a.reloading).toBeNull();
    for (let t = 0; t < BASH.seconds - 0.05; t += 1 / 60) out.push(...a.update(1 / 60, { fire: true, bash: true }));
    expect(out).toEqual(['swing', 'bash']); for (let i = 0; i < 6; i++) a.update(1 / 60, {}); expect(a.bashing).toBeNull(); expect(a.update(1 / 60, { fire: true })).toEqual(['shot']);
  });
  it('picks a gun by name', () => { const a = new Arms({ pistol: 5, shotgun: 5, pump: 5, rifle: 0 }, undefined, undefined, () => ['pistol', 'shotgun']); expect(a.update(0.1, { pick: 'pistol' })).toEqual([]); expect(a.update(0.1, { pick: 'shotgun' })).toEqual(['swap']); expect(a.id).toBe('shotgun'); });
});

describe('a log across your way', () => {
  /** A slope that falls away in front of you by `fall`, with a log across it two metres off, `thick` m high. */
  const slope = (fall: number, thick = 0.44) => { const heightAt = (_: number, z: number) => fall * z, log = Array.from({ length: 9 }, (_, i) => ({ x: (i - 4) * 0.4, z: -2, r: 0.32, top: heightAt(0, -2) + thick })), w = new Walker({ ...flat, heightAt, trunksNear: (x, z, r) => log.filter((t) => Math.hypot(t.x - x, t.z - z) < t.r + r) }); w.place(0, 0, 0); return w; };
  it('is stepped over if it is no higher than your knee, and has to be jumped if it is', () => {
    for (const fall of [0.5, 0, -0.15, -0.4]) { const w = slope(fall); go(w, 1.6, { forward: 1 }); expect(w.z).toBeLessThan(-3); expect(w.y).toBeCloseTo(fall * w.z, 1); }
    for (const fall of [0, -0.3]) { const w = slope(fall, 0.7); go(w, 1.2, { forward: 1 }); expect(w.z).toBeGreaterThan(-1.5); }
    const over = slope(0, 0.7); go(over, 0.9, { forward: 1, jump: true }); go(over, 0.8, { forward: 1 }); expect(over.z).toBeLessThan(-3);
  });
  it('lifts your eyes smoothly', () => { const w = slope(0.5); let was = w.eyeY, most = 0; for (let i = 0; i < 40; i++) { go(w, 1 / 61, { forward: 1 }); most = Math.max(most, w.eyeY - was); was = w.eyeY; } expect(most).toBeLessThan(0.08); });
});
