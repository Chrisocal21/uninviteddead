/** Taking things apart: what everything in the towns gives, with what, and what a save remembers of it. */
import { describe, expect, it } from 'vitest';
import { CAR, DOES, FIXED, NEEDS, carKey, inWords, isGone, meets, nearest, stripKey, stripOf, stripStreet, together, toolFor, withTool, type Tool } from '../src/build/strip';
import { townHouse } from '../src/build/house';
import { ITEMS, type ItemId } from '../src/loot/loot';
import { anchorOf } from '../src/player/anchors';
import { doing, reachAt, toil } from '../src/player/deeds';
import { AREA } from '../src/world/concrete';
import { isCar } from '../src/world/clutter';
import { insideOf, isWall, type Block, type Inside } from '../src/world/inside';
import { AREA as ROCKPORT } from '../src/world/rockport';

const rooms: { s: Inside; storey: number }[] = [AREA, ROCKPORT].flatMap((a) => [...a.open.map((o) => ({ s: insideOf(a.plots[o.plot], o.plan, () => 0), storey: 0 })), ...a.kit.flatMap((i) => townHouse(a.plots[i]).rooms.map((s, storey) => ({ s, storey })))]);
/** The fire engine is no furniture (`station.test.ts`). */
const things = rooms.flatMap(({ s, storey }) => s.blocks.filter((b) => !isWall(b) && b.what !== 'boards' && b.what !== 'rig').map((b) => ({ s, b, storey, p: s.at((b.x0 + b.x1) / 2, (b.d0 + b.d1) / 2) })));
const street = [...AREA.clutter.items, ...ROCKPORT.clutter.items];
const count = (gives: { n: number }[]) => gives.reduce((n, g) => n + g.n, 0);

describe('what comes apart', () => {
  it('is nearly everything in the rooms, and the rest is part of the building', () => {
    const left = things.filter(({ s, b }) => !stripOf(b, s.plan)), names = new Set(left.map(({ b }) => b.thing ?? b.fit ?? b.what));
    expect([...names].filter((n) => !(FIXED as readonly string[]).includes(n))).toEqual([]); expect(things.length).toBeGreaterThan(700); expect(left.length / things.length).toBeLessThan(0.03);
  });
  it('is what lies in the streets, but no pole, no paper and not the ambulance', () => {
    const left = new Set(street.filter((i) => !stripStreet(i.kind)).map((i) => i.kind)); for (const k of ['fence', 'pallets', 'bench', 'bin', 'bags', 'dumpster', 'mailbox', 'tires'] as const) expect(left.has(k), k).toBe(false); for (const i of street) if (isCar(i.kind)) expect(stripStreet(i.kind)?.tool).toBe('wrench');
    expect([...left].every((k) => /pole|paper|ambulance|cone|sign|hydrant|light|leaves|barrier|post/.test(k)), [...left].join()).toBe(true);
  });
  it('gives real things, a sensible amount of them, in a sensible time', () => {
    for (const g of [...things.map(({ s, b }) => stripOf(b, s.plan)), ...street.map((i) => stripStreet(i.kind)), ...CAR.map((_, i) => stripStreet('sedan', CAR.slice(0, i)))]) {
      if (!g) continue; expect(g.gives.length, g.name).toBeGreaterThan(0); expect(count(g.gives), g.name).toBeLessThanOrEqual(30); expect(g.long, g.name).toBeGreaterThanOrEqual(0.8); expect(g.long, g.name).toBeLessThan(12);
      for (const { id, n } of g.gives) { expect(ITEMS[id], `${g.name}: ${id}`).toBeDefined(); expect(Number.isInteger(n) && n > 0, `${g.name}: ${id}`).toBe(true); } expect(g.say.startsWith('take the ')).toBe(true); expect(NEEDS[g.tool]).toBeTruthy();
    }
  });
  it('gives no less than the wooden things gave before', () => {
    const plank = (g: { gives: { id: ItemId; n: number }[] } | null) => g?.gives.find((s) => s.id === 'plank')?.n ?? 0;
    expect(plank(stripStreet('pallets'))).toBeGreaterThanOrEqual(3); expect(plank(stripStreet('fence'))).toBeGreaterThanOrEqual(2); expect(plank(stripStreet('bench'))).toBeGreaterThanOrEqual(2);
    for (const { s, b } of things) if (!b.thing && !b.fit && (b.what === 'table' || b.what === 'crate' || b.what === 'books')) expect(plank(stripOf(b, s.plan)), b.what).toBeGreaterThanOrEqual(2);
  });
  it('takes a car apart in three goes, and then it is only a shell', () => {
    const goes = CAR.map((_, i) => stripStreet('pickup', CAR.slice(0, i))!); expect(goes.map((g) => g.say)).toEqual(['take the wheels off the car', 'take the engine out of the car', 'take the doors and seats out of the car']); expect(stripStreet('pickup', CAR)).toBeNull();
    expect(together(goes.flatMap((g) => g.gives)).find((g) => g.id === 'scrap')!.n).toBeGreaterThanOrEqual(5);
  });
  it('gives more for a long one, but not without end', () => {
    const shelf = (m: number) => ({ what: 'shelf', x0: 0, x1: m, d0: 0, d1: 0.5, y0: 0, y1: 2 }) as Block, n = (m: number) => count(stripOf(shelf(m), 'house')!.gives); expect(n(4)).toBeGreaterThan(n(1)); expect(n(30)).toBe(n(12));
  });
});

describe('with what', () => {
  const has = (...ids: ItemId[]) => (id: ItemId) => (ids.includes(id) ? 1 : 0);
  it('picks the best you have, and says when you have none', () => {
    expect(toolFor('hammer', has('hammer', 'crowbar'))).toBe('crowbar'); expect(toolFor('hammer', has('hatchet', 'hammer'))).toBe('hammer'); expect(toolFor('hammer', has('hatchet'))).toBe('hatchet'); expect(toolFor('screwdriver', has('wrench'))).toBe('wrench'); expect(toolFor('wrench', has('hammer'))).toBeNull(); expect(toolFor('hands', has())).toBeUndefined();
  });
  it('takes wood apart faster with a crowbar and gets a board more out of it, and does nothing else for you', () => {
    const wood = { name: 'pallet', say: 'x', tool: 'hammer' as const, long: 2.2, gives: [{ id: 'plank' as const, n: 3 }, { id: 'nails' as const, n: 4 }] }, was = structuredClone(wood), by = withTool(wood, 'crowbar');
    expect(by.long).toBeLessThan(1.3); expect(by.gives).toEqual([{ id: 'plank', n: 4 }, { id: 'nails', n: 4 }]); expect(wood).toEqual(was); expect(withTool(wood, 'hammer')).toBe(wood);
    const tub = { ...wood, tool: 'wrench' as const }; expect(withTool(tub, 'crowbar')).toBe(tub); expect(withTool({ ...wood, gives: [{ id: 'plank', n: 1 }] }, 'crowbar').gives).toEqual([{ id: 'plank', n: 1 }]);
  });
  it('can hold each of them', () => { for (const t of Object.keys(DOES) as Tool[]) for (const id of DOES[t]) expect(anchorOf(id), id).not.toBeNull(); });
  it('shows the tool the whole time it works', () => {
    let was = toil(0); for (let t = 0; t < 3; t += 1 / 50) { const k = toil(t); expect(k).toBeGreaterThanOrEqual(0.299); expect(k).toBeLessThanOrEqual(0.701); expect(Math.abs(k - was)).toBeLessThan(0.05); was = k; for (const how of ['wrench', 'saw'] as const) expect(reachAt(how, k).shows).toBe(true); }
    expect(doing('wrench').does).toBe(0);
  });
});

describe('what a save remembers', () => {
  it('knows each thing in both towns by a name of its own', () => {
    for (const a of [AREA, ROCKPORT]) { const keys = a.clutter.items.filter((i) => stripStreet(i.kind)).map((i) => stripKey(i)); expect(new Set(keys).size).toBe(keys.length); }
    const seen = new Map<string, number>(); for (const { p, storey, b } of things) { const k = `${stripKey(p, storey)} ${b.y0.toFixed(1)}`; seen.set(k, (seen.get(k) ?? 0) + 1); } expect([...seen.values()].filter((n) => n > 1).length).toBeLessThan(things.length * 0.01);
  });
  it('keeps what is gone gone, and leaves the floor above alone', () => {
    const p = { x: 12.34, z: -5.61 }, picked = { [stripKey(p)]: 1e9 }; expect(isGone(picked, 'sofa', p)).toBe(true); expect(isGone(picked, 'sofa', p, 1)).toBe(false); expect(isGone({ [stripKey(p, 1)]: 1e9 }, 'sofa', p, 1)).toBe(true); expect(isGone(undefined, 'sofa', p)).toBe(false); expect(isGone({}, 'sofa', p)).toBe(false);
  });
  it('still knows the wooden things that were taken apart in an older save', () => { const p = { x: 3, z: 4 }, old = { 'wood:3.0,4.0': 1e9 }; for (const k of ['pallets', 'fence', 'bench', 'crate', 'table']) expect(isGone(old, k, p), k).toBe(true); expect(isGone(old, 'fridge', p)).toBe(false); });
  it('names the parts of a car apart', () => { const car = { x: 1.25, z: 2 }; expect(new Set(CAR.map((p) => carKey(car, p))).size).toBe(3); });
});

describe('which one you look at', () => {
  const box = [{ x: 1, z: 1 }, { x: -1, z: 1 }, { x: -1, z: -1 }, { x: 1, z: -1 }], eye = { x: 0, y: 1.6, z: 4 };
  const at = (y: number, x = 0) => { const L = Math.hypot(x - eye.x, y - eye.y, 1 - eye.z); return { x: (x - eye.x) / L, y: (y - eye.y) / L, z: (1 - eye.z) / L }; };
  it('meets its side, over its whole height and not above it', () => {
    expect(meets(box, 0, 1, eye, at(0.5), 9)).toBeCloseTo(Math.hypot(3, 1.1), 2); expect(meets(box, 0, 1, eye, at(0.5), 2)).toBeNull(); expect(meets(box, 0, 1, eye, { x: 0, y: 0, z: -1 }, 9)).toBeNull(); expect(meets(box, 0, 1, eye, { x: 0, y: 0, z: 1 }, 9)).toBeNull(); expect(meets(box, 0, 1, eye, at(0.5, 3), 9)).toBeNull();
  });
  it('meets its top when you look down on it', () => { const far = meets(box, 0, 1, { x: 0, y: 2.6, z: 0 }, { x: 0, y: -1, z: 0 }, 9); expect(far).toBeCloseTo(1.6); });
  it('finds the nearest spot of it', () => { expect(nearest(box, { x: 0.4, z: 5 })).toEqual({ x: 0.4, z: 1 }); expect(nearest(box, { x: 5, z: 5 })).toEqual({ x: 1, z: 1 }); });
});

describe('in words', () => { it('says what you get', () => { expect(inWords([{ id: 'plank', n: 3 }, { id: 'nails', n: 4 }, { id: 'cloth', n: 1 }])).toBe('3 planks, 4 nails and 1 cloth'); expect(inWords([{ id: 'plank', n: 1 }])).toBe('1 plank'); expect(inWords([])).toBe('nothing'); }); });
