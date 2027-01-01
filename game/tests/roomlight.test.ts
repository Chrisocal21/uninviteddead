import { describe, expect, it } from 'vitest';
import { SLOTS, type Indoors } from '../src/land/world/indoors';
import { bare, lightOf, openingsOf, type Lit } from '../src/world/daylight';
import type { Helper } from '../src/world/daylightClient';
import { insideOf } from '../src/world/inside';
import { plotOf } from '../src/world/plots';
import { createRoomLight } from '../src/world/roomLight';

/** A street of houses, a little further apart than they are wide. */
const road = [{ name: 'r', kind: 'paved' as const, half: 3, paint: 0, points: [{ x: -200, z: 12 }, { x: 200, z: 12 }] }];
const rooms = Array.from({ length: 6 }, (_, i) => i * 14 - 40).map((x) => insideOf(plotOf({ kind: 'house', low: 0, high: 0, points: [{ x, z: 0 }, { x: x + 10, z: 0 }, { x: x + 10, z: 8 }, { x, z: 8 }] }, 3, road, []), 'house', () => 0));
const eye = { x: 0, y: 1.6, z: 11 }, sun = (a: number) => ({ x: Math.cos(a) * 0.8, y: 0.6, z: Math.sin(a) * 0.8, power: 1 });
function street(helper: Helper | null = null) {
  const puts: number[] = [], doors = rooms.map((s) => openingsOf(s).map((o): number => (o.door ? 0.03 : 0.72)));
  const indoors = { eyes: 1, put: (slot: number) => { puts.push(slot); }, clear: () => {} } as unknown as Indoors;
  return { puts, doors, light: createRoomLight(indoors, rooms, (n) => doors[n], helper) };
}

describe('the light in the rooms round you', () => {
  it('has a slot for every house here', () => { expect(rooms.length).toBeLessThanOrEqual(SLOTS); });
  it('is not painted again while nothing changes', () => {
    const { light, puts } = street(); light.fill(eye, sun(1)); const n = puts.length; expect(n).toBe(rooms.length);
    for (let i = 0; i < 300; i++) light.update(1 / 60, eye, sun(1)); expect(puts.length).toBe(n);
  });
  it('follows the sun in small steps, one house in a frame', () => {
    const { light, puts } = street(); light.fill(eye, sun(1)); let most = 0; const n = puts.length;
    for (let i = 0; i < 60 * 60; i++) { const was = puts.length; light.update(1 / 60, eye, sun(1 + (i / 3600) * (Math.PI / 12))); most = Math.max(most, puts.length - was); } // a minute is an hour on the clock
    expect(most).toBe(1); expect(puts.length - n).toBeGreaterThan(rooms.length); expect(puts.length - n).toBeLessThan(rooms.length * 24);
  });
  it('shows a door that opens at once, before any house that only follows the sun', () => {
    const { light, puts, doors } = street(); light.fill(eye, sun(1)); const k = openingsOf(rooms[2]).findIndex((o) => o.door), slots = [...light.now]; puts.length = 0;
    doors[2] = doors[2].map((v, i) => (i === k ? 1 : v)); light.changed(); light.update(1 / 60, eye, sun(2.2)); expect(puts).toEqual([slots.indexOf(2)]);
    for (let i = 0; i < 60; i++) light.update(1 / 60, eye, sun(2.2)); expect(new Set(puts).size).toBeGreaterThan(1);
  });
  it('can be sent to the worker as it is, and comes out the same there', () => {
    for (const s of rooms.slice(0, 2)) expect(lightOf(structuredClone(bare(s)))).toEqual(lightOf(s));
  });
  it('has the worker do one house after the other, and nothing in the game itself', () => {
    const asked: { s: unknown; done: (l: Lit | null) => void }[] = [], { light, puts } = street((s, done) => asked.push({ s, done }));
    for (let i = 0; i < 90; i++) light.update(1 / 60, eye, sun(1)); expect(asked.length).toBe(1); expect(puts.length).toBe(0);
    for (let k = 0; k < rooms.length; k++) { asked[k].done(lightOf(rooms[rooms.indexOf(asked[k].s as never)])); light.update(1 / 60, eye, sun(1)); light.update(1 / 60, eye, sun(1)); expect(puts.length).toBe(k + 1); }
    expect(asked.length).toBe(rooms.length); expect(new Set(asked.map((a) => a.s)).size).toBe(rooms.length);
  });
  it('asks again when something was taken out of the house meanwhile', () => {
    const asked: { s: unknown; done: (l: Lit | null) => void }[] = [], { light, puts } = street((s, done) => asked.push({ s, done }));
    light.update(1 / 60, eye, sun(1)); const s = asked[0].s as (typeof rooms)[0]; light.moved(s); asked[0].done(lightOf(s)); light.update(1 / 60, eye, sun(1));
    expect(puts.length).toBe(0); expect(asked.length).toBe(2); expect(asked[1].s).toBe(s);
  });
  it('does it in the game when the worker gives up', () => {
    const { light, puts } = street((_, done) => done(null)); const until = performance.now() + 20_000;
    while (puts.length < rooms.length && performance.now() < until) light.update(1 / 60, eye, sun(1)); expect(puts.length).toBe(rooms.length);
  });
});
