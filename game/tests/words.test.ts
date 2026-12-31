import { describe, expect, it } from 'vitest';
import { also, rows, wake } from '../src/hud/words';
import { bedLine } from '../src/life/bedline';
import { inView, spotFor } from '../src/camp/hearth';
import type { Way } from '../src/world/ways';

describe('the line at the bottom', () => {
  it('says first what the key does, and the rest smaller under it', () => {
    expect(rows('G to climb out through the window. It takes 1 plank and 2 nails to board it up')).toEqual({ first: 'G to climb out through the window', more: 'It takes 1 plank and 2 nails to board it up' });
    expect(rows('G to pick berries')).toEqual({ first: 'G to pick berries', more: '' }); expect(rows('')).toEqual({ first: '', more: '' });
    expect(rows('Took: 0.5 oz of tea. Your pack is full')).toEqual({ first: 'Took: 0.5 oz of tea', more: 'Your pack is full' });
  });
  it('never says three things: taking something apart waits until you look at that alone', () => {
    expect(also('G to sit down', 'Hold G to take the couch apart')).toBe('G to sit down. Hold G to take the couch apart');
    expect(also('G to climb out through the window. It takes 1 plank and 2 nails to board it up', 'Hold G to take the couch apart')).toBe('G to climb out through the window. It takes 1 plank and 2 nails to board it up');
    expect(also('', 'Hold G to take the couch apart')).toBe('');
  });
  it('tells you in the morning what you died of, and where your things are', () => {
    expect(wake('You died of thirst', false)).toBe('You died of thirst'); expect(wake('They got you', true)).toBe('They got you. Your bag is where you fell'); expect(wake('', true)).toBe('Your bag is where you fell');
  });
});

const way = (o: Partial<Way> & { is?: 'open' | 'shut' | 'broken' }): Way => ({ key: '', glass: false, boards: 0, hurt: 0, hole: { from: 0, to: 1, y0: 0, y1: 1 }, door: o.is ? { open: o.is !== 'shut', broken: o.is === 'broken' } : null, ...o } as unknown as Way);
describe('the line at the bed', () => {
  const pane = way({ glass: true }), hole = way({}), shut = way({ is: 'shut' }), open = way({ is: 'open' }), gone = way({ is: 'broken' });
  it('says what to do, not just that it is bad', () => {
    expect(bedLine(1, [open, pane], false)).toBe('Shut the door first, or they walk in'); expect(bedLine(1, [open, open], false)).toBe('Shut the doors first, or they walk in');
    expect(bedLine(1, [gone, pane], false)).toBe('The door is broken. Hang a new one or board it up first');
    expect(bedLine(0.5, [shut, hole, hole, pane], false)).toBe('Not safe yet: board up 2 broken windows'); expect(bedLine(0.5, [shut, hole], false)).toBe('Not safe yet: board up the broken window');
    expect(bedLine(0.5, [shut, pane], false)).toBe('Not safe yet: nail a board over the door');
  });
  it('says so when it is good, and what you get', () => {
    const d = way({ is: 'shut', boards: 1 }), w = way({ glass: true, boards: 1 });
    expect(bedLine(0.05, [d, w], false)).toBe('Safe'); expect(bedLine(0.2, [d, pane], true)).toBe('Fairly safe. Sleep here once and the house is yours');
    expect(bedLine(0.5, [shut, hole], true)).toBe('Not safe yet: board up the broken window'); // one thing at a time
    expect(bedLine(0.5, null, false)).toBe('Not safe out in the open'); expect(bedLine(0.35, null, false)).toBe('Fairly safe'); expect(bedLine(1, null, false)).toBe('A door is open');
  });
});

describe('a fire you turn away from', () => {
  const eye = { x: 0, y: 1.62, z: 0 }, fire = { x: 0, y: 0, z: -1.3 }, look = (yaw: number, pitch: number) => ({ x: -Math.sin(yaw) * Math.cos(pitch), y: Math.sin(pitch), z: -Math.cos(yaw) * Math.cos(pitch) });
  it('says nothing to you while it is out of your sight', () => {
    expect(inView(eye, look(0, 0), fire)).toBe(true); expect(inView(eye, look(0, -0.8), fire)).toBe(true); expect(inView(eye, look(0.5, -0.3), fire)).toBe(true);
    expect(inView(eye, look(1.4, 0), fire)).toBe(false); expect(inView(eye, look(Math.PI, -0.3), fire)).toBe(false); expect(inView(eye, look(0, 0.7), fire)).toBe(false);
  });
});

describe('where the campfire goes', () => {
  const flat = { floorAt: () => 0, wet: () => false, blocked: () => false }, you = { x: 0, z: 0, yaw: 0 };
  it('is right in front of you where that is good', () => { const p = spotFor(you, [], [], flat); expect(p).toMatchObject({ y: 0 }); expect((p as { z: number }).z).toBeCloseTo(-1.4); });
  it('is the nearest level spot when it is steep in front of you', () => {
    const bank = { ...flat, floorAt: (x: number, z: number) => (z < -0.7 ? (-0.7 - z) * 2 : 0) }, p = spotFor(you, [], [], bank); // a bank before you, level behind and beside you
    expect(typeof p).toBe('object'); const q = p as { x: number; z: number }; expect(q.z).toBeGreaterThan(-0.7); expect(Math.hypot(q.x, q.z)).toBeLessThan(2.6); expect(Math.hypot(q.x, q.z)).toBeGreaterThan(0.9); // never under your own feet
  });
  it('says why when there is no such spot anywhere near', () => {
    expect(spotFor(you, [], [], { ...flat, floorAt: (x, z) => -z * 2 })).toBe('The ground is too steep here'); expect(spotFor(you, [], [], { ...flat, wet: () => true })).toBe('It is too wet for a fire here');
    expect(spotFor(you, [{ x: 0, y: 0, z: -1.4, until: 9 }], [], flat)).toBe('There is a fire here already'); // not a second one beside it
  });
});
