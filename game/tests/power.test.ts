import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { CAN, TANK, burn, canPour, generatorOf, pour, pull, type Generator } from '../src/life/power';
import { FILES, MOVES, modelFor, slot, type Slot } from '../src/world/furniture';
import { OPEN, PLOTS } from '../src/world/concrete';
import { insideOf } from '../src/world/inside';
import { restore } from '../src/save/save';

const dry = (): Generator => ({ x: 1, y: 2, z: 3, yaw: 0, left: 0, on: false, held: false });
describe('the generator', () => {
  it('needs gas, and starts by the third pull at the latest', () => {
    const g = dry(); expect(pull(g, 1, () => 0)).toBe('dry'); expect(pour(g, 'gas')).toBe(true); expect(pull(g, 1, () => 0.99)).toBe('cough'); expect(pull(g, 2, () => 0.99)).toBe('cough'); expect(g.on).toBe(false); expect(pull(g, 3, () => 0.99)).toBe('runs'); expect(g.on).toBe(true);
  });
  it('holds two cans and burns them', () => {
    const g = dry(); pour(g, 'gas'); pour(g, 'gas'); expect(g.left).toBe(TANK); expect(canPour(g, 'gas')).toBe(false); expect(pour(g, 'gas')).toBe(false); expect(burn(g, 3)).toBe(false); expect(g.left).toBe(TANK); // off
    g.on = true; expect(burn(g, CAN)).toBe(false); expect(burn(g, CAN)).toBe(true); expect(g.on).toBe(false); expect(burn(g, 1)).toBe(false);
  });
  it('is kept in a save, and a save without one or with a broken one still loads', () => {
    const save = { hours: 30, home: { x: 1, z: 2 } }, g = { ...dry(), left: 4, on: true, place: 'rockport' };
    expect(restore({ ...save, power: g })!.power).toEqual(g); expect(restore(save)!.power).toBeUndefined();
    for (const power of [4, null, [], {}, { ...g, x: 'a' }, { ...g, z: 9999 }]) expect(restore({ ...save, power })!.power).toBeUndefined();
    expect(generatorOf({ ...g, left: 900, held: true })).toMatchObject({ left: TANK, on: false, held: true }); expect(generatorOf({ ...g, left: 0 })!.on).toBe(false);
  });
});
describe('furniture with parts that move', () => {
  const names = (s: Slot) => { const d = readFileSync(new URL(`../public/assets/furniture/${s}.glb`, import.meta.url)); return (JSON.parse(d.subarray(20, 20 + d.readUInt32LE(12)).toString()) as { nodes: { name?: string; mesh?: number }[] }).nodes.filter((n) => n.mesh !== undefined).map((n) => n.name); };
  it('has each of those parts in its file', () => { for (const [s, parts] of Object.entries(MOVES) as [Slot, object][]) { expect(FILES).toContain(s); expect(names(s)).toEqual(expect.arrayContaining(Object.keys(parts))); } });
  it('stands in the houses you can go into, but a shop counter is no sink', () => {
    const all = OPEN.map((o) => insideOf(PLOTS[o.plot], o.plan, () => 0)), of = (what: string) => all.flatMap((s) => s.blocks.filter((b) => b.what === what));
    expect(of('toilet').some((b) => modelFor(b)?.slot === 'toilet')).toBe(true); expect(of('counter').filter((b) => b.spot === 'cupboard').some((b) => modelFor(b)?.slot === 'counter')).toBe(true); for (const b of of('counter')) if (b.spot === 'till') expect(modelFor(b)).toBeNull();
    expect(slot('toilet').size[1]).toBeCloseTo(0.71); expect(existsSync(new URL('../public/assets/props/generator.glb', import.meta.url))).toBe(true);
  });
});
