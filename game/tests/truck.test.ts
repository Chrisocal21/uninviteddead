import { describe, expect, it } from 'vitest';
import { BAG, CELLS, CRATE, butcher, cellAt, choices, fill, firstLoad, inCell, restow, spotFor, stow, takes, type Box, type Game, type Stowed } from '../src/car/bed';
import { BED, PARKED, carSolids, fromCar, onCar, panelAt, shut, sits, type Pose } from '../src/car/car';
import { ITEMS, Pack, type Stack } from '../src/loot/loot';
import { newCars, oldCars, restore } from '../src/save/save';
import { climbs } from '../src/world/climbs';
import { sdPolygon } from '../src/land/valley/geom';
import { CLUTTER, CONCRETE, PLOTS } from '../src/world/concrete';

const here: Pose = { x: 10, z: -4, yaw: 0.8 }, flat = () => 3, level = sits(here, flat), deer: Game = { kind: 'deer', size: 1, buck: true }, rabbit: Game = { kind: 'rabbit', size: 1, buck: false }, none = () => {};
/** Looking from one of the car's own places at another. */
const from = (a: number[], b: number[]) => { const d = b.map((v, i) => v - a[i]), L = Math.hypot(...d); return [{ x: a[0], y: a[1], z: a[2] }, { x: d[0] / L, y: d[1] / L, z: d[2] / L }] as const; };
const all = (b: Stowed[], p: Pack) => { const n: Record<string, number> = {}; for (const s of [...p.stacks, ...b.flatMap((x) => ('box' in x ? x.stacks : 'roll' in x ? [{ id: 'bedroll' as const, n: 1 }] : []))]) n[s.id] = (n[s.id] ?? 0) + s.n; return n; };

describe('the El Cajon', () => {
  it('sits on a slope, and a look turns with it', () => {
    expect(level).toEqual({ ahead: 0, across: 0, y: 3 });
    const up = sits({ x: 0, z: 0, yaw: 0 }, (x, z) => z * 0.1 + x * 0.2); expect(up.ahead).toBeCloseTo(0.1); expect(up.across).toBeCloseTo(0.2); expect(up.y).toBeCloseTo(0);
    const p = onCar(here, 0.4, -2), l = fromCar(here, level, { ...p, y: 4 }, { x: Math.sin(0.8), y: 0, z: Math.cos(0.8) }); expect(l.eye.x).toBeCloseTo(0.4); expect(l.eye.z).toBeCloseTo(-2); expect(l.eye.y).toBeCloseTo(1); expect(l.ahead.z).toBeCloseTo(1);
  });
  it('knows which part you look at', () => {
    const o = shut(), at = (a: number[], b: number[], open = o) => panelAt(...from(a, b), 1.7, open)?.what ?? null;
    expect(at([0, 1.67, 3.6], [0, 1, 2])).toBe('hood'); expect(at([1.9, 1.67, 0], [0.9, 1, 0])).toBe('left'); expect(at([-1.9, 1.67, 0], [-0.9, 1, 0])).toBe('right'); expect(at([0, 1.67, -3.5], [0, 0.8, -2.7])).toBe('tailgate'); expect(at([1.8, 1.67, -1.6], [0.9, 0.9, -1.6])).toBe('side'); expect(at([0, 1.67, -9], [0, 1, 0])).toBeNull(); expect(at([0, 1.67, -3.5], [0, 1.67, -9])).toBeNull();
    expect(at([0, 1.67, -3.7], [0, 0.42, -3], { ...o, tailgate: true })).toBe('tailgate');
  });
  it('stops you, lets you stand in the bed, and its tailgate gets in the way when it is down', () => {
    const c = climbs(carSolids(here, level, shut())), mid = onCar(here, 0, 0), bed = onCar(here, 0, -1.6), behind = onCar(here, 0, -3.1);
    expect(c.push(mid.x, mid.z, 0.35, 3)).not.toBeNull(); expect(c.topAt(bed.x, bed.z, 4)).toBeCloseTo(3 + BED.floor); expect(c.push(bed.x, bed.z, 0.35, 3 + BED.floor)).toBeNull(); expect(c.push(behind.x, behind.z, 0.3, 3)).toBeNull();
    expect(climbs(carSolids(here, level, { ...shut(), tailgate: true })).push(behind.x, behind.z, 0.3, 3)).not.toBeNull();
  });
  it('starts well away from you and from the others, clear of the houses and of what was left in the street', () => {
    const you = CONCRETE.viewpoints.at(-1)!.pos; PARKED.forEach((p, i) => { expect(Math.hypot(p.x - you.x, p.z - you.z)).toBeGreaterThan(200); PARKED.slice(i + 1).forEach((q) => expect(Math.hypot(p.x - q.x, p.z - q.z)).toBeGreaterThan(200)); });
    for (const park of PARKED) for (const [x, z] of [[1, 2.8], [-1, 2.8], [1, -3.3], [-1, -3.3], [0, 0]]) { const p = onCar(park, x, z); for (const q of PLOTS) expect(sdPolygon(p, q.p)).toBeGreaterThan(0.5); for (const i of CLUTTER.items) if (i.kind !== 'paper') expect(sdPolygon(p, i.points)).toBeGreaterThan(0.4); }
  });
});

describe('the bed', () => {
  it('has places that never overlap', () => {
    const b: Stowed[] = []; expect(stow(b, { game: deer }, 4)).toBe(true); expect(spotFor(b, { game: deer })).toBe(-1); expect(stow(b, { game: { ...deer, kind: 'boar' } })).toBe(false);
    while (stow(b, { game: rabbit })); const cells = b.flatMap((s) => takes(s, s.at)!); expect(new Set(cells).size).toBe(cells.length); expect(cells.length).toBe(CELLS);
  });
  it('puts each thing in the right box, at the place you point at, and nothing is lost', () => {
    const p = new Pack(), b: Stowed[] = []; for (const s of [{ id: 'corn', n: 20 }, { id: 'potato', n: 9 }, { id: 'beer', n: 5 }, { id: 'beans', n: 3 }, { id: 'bedroll', n: 1 }] as Stack[]) p.add(s);
    const before = all(b, p), go = (cell: number, words: RegExp) => { const c = choices(b, cell, p, null, true, none).find((x) => words.test(x.say)); expect(c, String(words)).toBeDefined(); return c!.act(); };
    go(2, /farm goods in a crate/); expect((inCell(b, 2) as { box: Box }).box).toBe('crate'); expect(p.count('corn') + p.count('potato')).toBe(29 - CRATE); expect(all(b, p)).toEqual(before);
    go(5, /beer in a case/); go(8, /beans in a bag/); go(0, /bedroll/); expect(b.length).toBe(4); expect(p.count('bedroll')).toBe(0); expect(all(b, p)).toEqual(before);
    go(2, /take corn/); go(5, /take/); go(8, /take/); go(0, /take the bedroll/); expect(b.length).toBe(1); expect(all(b, p)).toEqual(before);
  });
  it('fills a bag up and then no more', () => { const bag = { box: 'bag' as const, stacks: [] as Stack[] }, ids = ['beans', 'jerky', 'candy', 'crackers', 'shirt', 'jeans', 'boots'] as const; ids.forEach((id, i) => expect(fill(bag, { id, n: 1 })).toBe(i < BAG ? 0 : 1)); expect(fill(bag, { id: 'corn', n: 2 })).toBe(2); });
  it('takes an animal in whole, gives it back, or cuts it up only when there is room for the meat', () => {
    const b: Stowed[] = [], p = new Pack(); let up: Game | null = deer; const lift = (g: Game | null) => { up = g; };
    choices(b, 0, p, up, false, lift)[0].act(); expect(up).toBeNull(); expect(inCell(b, 5)).not.toBeNull(); expect(choices(b, 0, p, rabbit, false, lift).length).toBe(1); expect(choices(b, 0, p, deer, false, lift)).toEqual([]);
    expect(choices(b, 1, p, null, false, lift).length).toBe(1); choices(b, 1, p, null, false, lift)[0].act(); expect(up).toEqual(deer); expect(b).toEqual([]);
    const full = new Pack(); for (let i = 0; i < full.places; i++) full.add({ id: 'bat', n: 1 }); expect(butcher(deer, full)).toBeNull(); expect(full.count('raw')).toBe(0);
    stow(b, { game: deer }); expect(choices(b, 0, p, null, true, lift)[0].act()).toMatch(/Raw meat x4/); expect(b).toEqual([]);
  });
  it('is pointed at from behind, and what stands there is found before the floor behind it', () => {
    const b = firstLoad(), look = (z: number, x = 0, y = BED.floor) => cellAt(...from([0, 1.67, -3.75], [x, y, z]), 3.2, b)?.cell; expect(look(-1.02)).toBe(3); expect(look(-2.22)).toBe(5); expect(look(-1.62)).toBe(4); expect(look(-2.22, 0.45, 0.8)).toBe(8); expect(spotFor(b, { game: deer })).toBe(0); expect(cellAt(...from([0, 1.67, -9], [0, 0.6, -2]), 3.2, b)).toBeNull();
  });
  it('comes back from a save, and an old save gets the trucks, its own load in the first', () => {
    const stacks = (v: unknown) => (Array.isArray(v) ? v : []) as Stack[], b = firstLoad(); stow(b, { roll: true }); stow(b, { game: rabbit }); expect(restow(JSON.parse(JSON.stringify(b)), stacks)).toEqual(b);
    expect(restow([{ box: 'crate', stacks: [{ id: 'beans', n: 1 }], at: 0 }, { game: { kind: 'bear' }, at: 0 }, null, { box: 'x' }], stacks)).toEqual([]);
    const old = restore({ hours: 30, home: { x: 1, z: 2 } })!; expect(old.cars).toEqual(oldCars()); expect(oldCars().length).toBe(PARKED.length); expect(old.laid).toEqual([]); expect(restore({ hours: 30, home: { x: 1, z: 2 }, car: { x: 107, z: -10, yaw: 0, bed: b } })!.cars).toEqual([{ ...oldCars()[0], bed: b }, ...oldCars().slice(1)]); expect(restore({ hours: 30, home: { x: 1, z: 2 }, cars: [{ x: 4, z: 5, yaw: 1, bed: [] }, { x: 'far' }, 3] })!.cars).toMatchObject([{ x: 4, z: 5, yaw: 1, bed: [] }]);
    for (const s of [...newCars(), ...oldCars()].flatMap((c) => c.bed)) if ('box' in s) for (const k of s.stacks) expect(ITEMS[k.id]).toBeDefined();
  });
});
