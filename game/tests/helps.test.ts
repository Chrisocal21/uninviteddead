import { Group } from 'three/webgpu';
import { describe, expect, it } from 'vitest';
import { FIRST } from '../src/friend/companion';
import { createFriend, type Chore, type FriendOptions } from '../src/friend/friend';
import type { Foe } from '../src/friend/companion';
import { doing } from '../src/friend/talk';

/** A flat field with nothing on it, and somebody on it who helps. */
function field(helps: (not: Set<unknown>) => Chore | null, order: 'follow' | 'wait' = 'follow') {
  const figure = { object: new Group(), update() {}, regard: null, sit() {}, lies: 0 }, ground = { size: 800, heightAt: () => 0, normalAt: () => ({ x: 0, y: 1, z: 0 }), isWater: () => false, waterLevelAt: () => -9, waterDepthAt: () => 0, trunksNear: () => [], inside: () => true }, said: string[] = [];
  const known: Partial<FriendOptions<Foe>> = { ground: () => ground as never, route: { clear: () => true, step: () => null } as never, figure: () => figure as never, open: () => true, hours: () => 10, fires: () => [], taken: () => false, build: () => null, next: () => null, toBuild: () => false, body: () => null, doorTo: () => null, helps: (_from, not) => helps(not), knock: () => { said.push('knock'); }, search: () => { said.push('search'); } };
  const f = createFriend<Foe>({ ...FIRST, x: 0, z: 3, met: true, order }, new Proxy(known, { get: (o, k) => (o as Record<PropertyKey, unknown>)[k] ?? (() => undefined) }) as FriendOptions<Foe>);
  const you = { x: 0, y: 0, z: 0, yaw: 0, speed: 0, running: false, crouched: 0, down: false, eye: { x: 0, y: 1.6, z: 0 } };
  return { f, you, said, run: (s: number, foes: Foe[] = []) => { for (let t = 0; t < s; t += 0.05) f.update(0.05, you, foes, null); } };
}
describe('what a companion does by themselves', () => {
  const job = (then: () => void): Chore => ({ what: 'a', at: { x: 6, z: 3 }, stand: { x: 5, z: 3 }, reach: 0.5, does: 'rummage', long: 1.8, doing: 'Helping with the tent', then });
  it('walks over, does it, and it happens once', () => { let n = 0; const w = field((not) => (not.has('a') ? null : job(() => { n++; }))); w.run(4); expect(w.f.helping).toBe('Helping with the tent'); w.run(12); expect(n).toBe(1); expect(w.f.helping).toBeUndefined(); expect(w.said).not.toContain('search'); });
  it('helps where you told them to wait as well, and not while the dead are after you', () => { let n = 0; const w = field((not) => (not.has('a') ? null : job(() => { n++; })), 'wait'); w.run(16); expect(n).toBe(1); let m = 0; const q = field(() => job(() => { m++; })); q.run(6, [{ x: 14, z: 3, hunts: true } as Foe]); expect(m).toBe(0); });
  it('leaves it when you ask for something else, or go away', () => { let n = 0; const w = field(() => job(() => { n++; })); w.run(3); w.you.x = 200; w.run(0.2); expect(w.f.helping).toBeUndefined(); expect(n).toBe(0); });
  it('says what it is on their page', () => { const now = { order: 'follow' as const, down: false, aboard: false, trek: false, trip: null, back: '', task: null, robbing: false, stance: 'easy' as const }; expect(doing({ ...now, helping: 'Hanging up the meat' })).toBe('Hanging up the meat'); });
});
