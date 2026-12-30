import { describe, expect, it } from 'vitest';
import { cast, type Solid, type World } from '../src/gun/cast';
import { ITEMS } from '../src/loot/loot';
import { climbs } from '../src/world/climbs';
import { COMFORTS, FURNISH, FURN_IDS, MOST, PAGES, WAY, WIRED, bedBy, comfortAt, farFrom, furn, keepThings, lightAt, onPage, pointedAt, restedFor, settled, shines, shining, solidOf, spotFor, storeBy, thingOf, townComfort, type Around, type FurnId, type Placed } from '../src/build/furnish';
import { WHERE, lines } from '../src/build/stuff';
import { restore, type Save } from '../src/save/save';
import { cross } from '../src/save/cross';
import { GATES } from '../src/world/places';
import { Needs, RESTED } from '../src/life/needs';

/** A room of 6 by 6 with walls 0.2 thick and a ceiling at 2.6, a doorway in the wall toward +z, and what stands in it. */
const wall = (x0: number, x1: number, z0: number, z1: number, y0 = 0, y1 = 2.6): Solid => ({ points: [{ x: x0, z: z0 }, { x: x1, z: z0 }, { x: x1, z: z1 }, { x: x0, z: z1 }], y0, y1 });
const walls = [wall(-3.2, 3.2, -3.2, -3), wall(-3.2, -3, -3.2, 3.2), wall(3, 3.2, -3.2, 3.2), wall(-3.2, -0.5, 3, 3.2), wall(0.5, 3.2, 3, 3.2)];
const room = (all: Placed[]): Around => {
  const now = (): Solid[] => [...walls, ...all.flatMap((p) => solidOf(p) ?? [])], world = (): World => ({ solids: now(), heightAt: () => 0, trunksNear: () => [] });
  return {
    cast: (o, d, far) => cast(o, d, far, world()), floor: () => 0, top: (x, z, most) => Math.max(0, climbs(all.flatMap((p) => solidOf(p) ?? [])).topAt(x, z, most)),
    push: (x, z, r, feet) => climbs(now()).push(x, z, r, feet), over: (x, z) => (Math.abs(x) < 3 && Math.abs(z) < 3 ? 2.6 : Infinity), doors: (x, z, r) => (Math.hypot(x, z - 3.1) < r ? [{ x: 0, z: 3.1 }] : []), wet: () => false,
  };
};
const me = { x: 0, y: 0, z: 1 }, eye = { x: 0, y: 1.6, z: 1 };
const toward = (x: number, y: number, z: number, from = eye) => { const d = { x: x - from.x, y: y - from.y, z: z - from.z }, l = Math.hypot(d.x, d.y, d.z); return { x: d.x / l, y: d.y / l, z: d.z / l }; };
const put = (id: FurnId, all: Placed[], x: number, y: number, z: number, turn = 0, loose = false) => spotFor(id, eye, toward(x, y, z), turn, loose, room(all), all, me);

describe('what there is to put down', () => {
  it('has a name, a use and a price made of things you can find', () => {
    expect(FURN_IDS.length).toBeGreaterThan(80); for (const p of PAGES) expect(onPage(p).length, p).toBeGreaterThan(5);
    for (const id of FURN_IDS) { const q = furn(id); expect(q.about.length, id).toBeGreaterThan(8); expect(lines(q.cost).length, id).toBeGreaterThan(0); for (const [s, n] of lines(q.cost)) { expect(WHERE[s], s).toBeTruthy(); expect(n).toBeGreaterThan(0); } expect(q.x1 > q.x0 && q.y1 > q.y0 && q.z1 > q.z0, id).toBe(true); for (const v of [q.x0, q.x1, q.y0, q.y1, q.z0, q.z1]) expect(Number.isFinite(v) && Math.abs(v) < 6, id).toBe(true); if (q.cosy) expect(COMFORTS[q.cosy]).toBeTruthy(); }
    expect(new Set(FURN_IDS.map((id) => furn(id).name)).size).toBe(FURN_IDS.length);
  });
  it('has a kind of comfort for each one it counts', () => { for (const c of Object.keys(COMFORTS)) expect(FURN_IDS.some((id) => furn(id).cosy === c), c).toBe(true); });
});

describe('where something goes', () => {
  it('stands with its back to the wall you look at, and turns with you', () => {
    const s = put('wardrobe', [], 0, 1, -3)!; expect(s.no).toBeNull(); expect(s.z).toBeCloseTo(-3 + 0.3 + 0.012, 2); expect(Math.cos(s.yaw)).toBeCloseTo(1, 5);
    const t = put('wardrobe', [], 0, 1, -3, 6)!; expect(t.no).toBeNull(); expect(t.z).toBeCloseTo(-3 + 0.58, 1); expect(put('wardrobe', [], 0, 1, -3, 0, true)!.yaw).toBeCloseTo(0, 5);
  });
  it('stands square to the room, however you look at it, unless snapping is off', () => {
    for (const x of [-0.8, -0.3, 0.4, 1.1]) { const s = put('table', [], x, 0, -0.9)!, q = s.yaw / (Math.PI / 2); expect(Math.abs(q - Math.round(q)), String(x)).toBeLessThan(1e-6); } const off = put('table', [], 1.1, 0, -0.9, 0, true)!.yaw / (Math.PI / 2); expect(Math.abs(off - Math.round(off))).toBeGreaterThan(0.05);
    const dresser = thingOf('dresser', { x: 0, y: 0, z: -1.6, yaw: 0.4 }), tv = put('tv', [dresser], 0.2, 0.88, -1.5)!; expect(tv.y).toBeCloseTo(0.88, 3); expect(Math.sin((tv.yaw - 0.4) * 2)).toBeCloseTo(0, 5);
  });
  it('is pulled to a wall from a hand away, not when snapping is off', () => { const near = put('dresser', [], 0, 0, -2.45)!, off = put('dresser', [], 0, 0, -2.45, 0, true)!; expect(near.z).toBeCloseTo(-3 + 0.24 + 0.012, 2); expect(off.z).toBeCloseTo(-2.45, 1); });
  it('lines up with the next one, side to side', () => {
    const first = put('counter', [], 0, 0.6, -3)!, all = [thingOf('counter', first)], next = put('counter', all, 1.32, 0.6, -3)!; expect(next.no).toBeNull(); expect(next.x - first.x).toBeCloseTo(1.2, 1); expect(Math.abs(next.x - first.x - 1.2)).toBeLessThan(0.02);
  });
  it('goes in a row with the one you look at: on the half you look at, backs in line', () => {
    const bed = thingOf('bed', { x: 0, y: 0, z: -1.9, yaw: 0 }), right = put('nightstand', [bed], 0.3, 0.6, -1.6)!, left = put('nightstand', [bed], -0.3, 0.6, -1.6)!; expect(right.no).toBeNull(); expect(right.x).toBeCloseTo(0.51 + 0.24, 1); expect(left.x).toBeCloseTo(-0.75, 1); expect(right.z - 0.2).toBeCloseTo(-1.9 - 1.03, 2);
    const row: Placed[] = []; let s = put('counter', row, -1.6, 0.6, -3)!; for (let i = 0; i < 3; i++) { expect(s.no).toBeNull(); row.push(thingOf('counter', s)); s = put('counter', row, s.x + 0.5, 0.6, -2.4)!; } expect(row.map((p) => p.z)).toEqual([row[0].z, row[0].z, row[0].z]); expect(row[2].x - row[0].x).toBeCloseTo(2.4, 1);
  });
  it('puts a chair to a table, and turns it to the table', () => {
    const table = thingOf('table', { x: 0, y: 0, z: -1.6, yaw: 0 }), near = put('chair_dining', [table], 0.3, 0.76, -1.3)!, far = put('chair_dining', [table], 0.3, 0.76, -1.95)!, end = put('chair_dining', [table], 0.78, 0.76, -1.6)!;
    expect(near.no).toBeNull(); expect(near.z).toBeGreaterThan(-1.6 + 0.43); expect(Math.cos(near.yaw)).toBeCloseTo(-1, 5); expect(far.no).toBeNull(); expect(far.z).toBeLessThan(-1.6 - 0.43); expect(Math.cos(far.yaw)).toBeCloseTo(1, 5); expect(end.x).toBeGreaterThan(0.8); expect(Math.sin(end.yaw)).toBeCloseTo(-1, 5);
  });
  it('goes into the corner when that is near', () => { const s = put('dresser', [], 2.3, 0.6, -3)!; expect(s.no).toBeNull(); expect(s.x).toBeCloseTo(3 - 0.58, 1); });
  it('does not stand in a wall, in you, in another thing or before the door', () => {
    expect(put('table', [], 0, 0, 0.6)!.no).toBe('You are standing there'); const all = [thingOf('table', { x: 0, y: 0, z: -1.2, yaw: 0 })]; const over = put('armchair', all, 0, 0, -0.9, 0, true)!; expect(over.no !== null || Math.abs(over.z + 1.2) > 0.6 || Math.abs(over.x) > 0.9).toBe(true);
    const from = { x: 0, y: 1.6, z: -1 }, s = spotFor('crate', from, toward(0, 0, 2.7, from), 0, false, room([]), [], { x: 0, y: 0, z: -1 })!; expect(s.no).toBe('Too close to the door'); expect(WAY).toBeGreaterThan(0.6);
  });
  it('hangs things on a wall, level with each other, and nowhere else', () => {
    const a = put('frame', [], -0.6, 1.6, -3)!; expect(a.no).toBeNull(); expect(a.z).toBeCloseTo(-3 + 0.012, 3); const all = [thingOf('frame', a)], b = put('frame', all, 0.5, 1.56, -3)!; expect(b.no).toBeNull(); expect(b.y).toBe(a.y); expect(put('frame', all, -0.6, 1.6, -3)!.no).toBe('Something hangs there already');
    expect(put('frame', [], 0, 0, -1)).toBeNull(); expect(put('mirror', [], 0, 0.1, -3)!.no).toBe('Too low');
    const back = { x: 0, y: 1.6, z: 0 }; expect(spotFor('quilt', back, toward(0.6, 1.6, 3, back), 0, false, room([]), [], { x: 0, y: 0, z: 0 })!.no).toBe('It needs more wall'); // half of it over the doorway
  });
  it('hangs a lamp from the ceiling', () => { const s = put('lamp_shop', [], 0, 2.6, -1)!; expect(s.no).toBeNull(); expect(s.y).toBeCloseTo(2.6, 5); });
  it('puts small things on a table, on a shelf, or on the floor', () => {
    const all = [thingOf('table', { x: 0, y: 0, z: -1.4, yaw: 0 }), thingOf('bookshelf', { x: 0, y: 0, z: -2.8, yaw: 0 })], on = put('oil_lamp', all, 0.3, 0.76, -1.3)!; expect(on.no).toBeNull(); expect(on.y).toBeCloseTo(0.76, 3);
    const shelf = put('books', [all[1]], 0, 1.3, -2.7)!; expect(shelf.no).toBeNull(); expect(furn('bookshelf').tops!.some((y) => Math.abs(y - shelf.y) < 1e-6)).toBe(true); expect(put('basket', all, 1.6, 0, -0.5)!.y).toBe(0);
    const two = [...all, thingOf('oil_lamp', on)]; expect(put('oil_lamp', two, 0.3, 0.76, -1.3)!.no).toBe('Something stands there already');
  });
  it('never says yes to a place where it stands in a wall', () => {
    for (const id of ['bed', 'table', 'wardrobe', 'cabinet', 'armchair', 'stove', 'workbench', 'shelves', 'crate'] as const) for (let i = 0; i < 40; i++) {
      const a = i * 0.7, s = put(id, [], Math.sin(a) * 3, (i % 5) * 0.5, Math.cos(a) * 3 - 0.5, i % 12, i % 7 === 0); if (!s || s.no) continue;
      const { points } = solidOf(thingOf(id, s))!, w = room([]); points.forEach((p, k) => { const q = points[(k + 1) % 4]; for (let n = 0; n <= 20; n++) expect(w.push(p.x + ((q.x - p.x) * n) / 20, p.z + ((q.z - p.z) * n) / 20, 0.0005, 0.2), `${id} ${i}`).toBeNull(); });
    }
  });
});

describe('what stands there', () => {
  it('is found by looking at it, the nearest first', () => { const all = [thingOf('table', { x: 0, y: 0, z: -1.2, yaw: 0 }), thingOf('wardrobe', { x: 0, y: 0, z: -2.7, yaw: 0 })]; expect(pointedAt(all, eye, toward(0, 0.7, -1.2))!.p.id).toBe('table'); expect(pointedAt(all, eye, toward(0, 1.7, -2.7))!.p.id).toBe('wardrobe'); expect(pointedAt(all, eye, toward(0, 2.5, 1.2))).toBeNull(); });
  it('opens what you look at, or what you stand at', () => {
    const all = [thingOf('workbench', { x: 0, y: 0, z: -0.4, yaw: 0 }), thingOf('toolbox', { x: 0.4, y: 0.92, z: -0.4, yaw: 0 }), thingOf('table', { x: 3, y: 0, z: 0, yaw: 0 })], at = { ...me, yaw: 0 };
    expect(storeBy(all, at, eye, toward(0.4, 1, -0.4), () => true)!.id).toBe('toolbox'); expect(storeBy(all, at, eye, toward(-0.5, 0.6, -0.1), () => true)!.id).toBe('workbench'); expect(storeBy(all, { ...at, z: 0.6 }, eye, { x: 0, y: 0, z: -1 }, () => true)!.pack).toBeTruthy(); expect(storeBy(all, { ...at, yaw: Math.PI }, eye, { x: 0, y: 0, z: 1 }, () => true)).toBeNull(); expect(storeBy([all[2]], at, eye, toward(3, 0.7, 0), () => true)).toBeNull();
  });
  it('is a bed you can sleep in when you stand at it', () => { const all = [thingOf('bed', { x: 0, y: 0, z: 0, yaw: 0 })]; expect(bedBy(all, { x: 1.2, y: 0, z: 0.6 })).toBe(all[0]); expect(bedBy(all, { x: 2, y: 0, z: 0 })).toBeNull(); expect(bedBy(all, { x: 0.8, y: 2.8, z: 0 })).toBeNull(); expect(farFrom(all[0], { x: 1.51, z: 0 })).toBeCloseTo(1, 5); });
  it('comes down when the wall behind it is gone', () => { const at = put('wall_cabinet', [], 0, 1.7, -3)!, p = thingOf('wall_cabinet', at), w = room([p]); expect(settled(p, w)).toBe('stays'); expect(settled(p, { ...w, cast: () => null })).toBe('falls'); const lamp = thingOf('lamp_shop', { x: 0, y: 2.6, z: 0, yaw: 0 }); expect(settled(lamp, w)).toBe('stays'); expect(settled(lamp, { ...w, over: () => Infinity })).toBe('falls'); });
  it('is nothing to bump into when it is a rug, a lamp or a picture', () => { for (const id of ['rug_red', 'lamp_shop', 'frame', 'curtains'] as const) expect(solidOf(thingOf(id, { x: 0, y: 0, z: 0, yaw: 0 })), id).toBeNull(); expect(solidOf(thingOf('table', { x: 0, y: 1, z: 0, yaw: 0 }))!.y1).toBeCloseTo(1.76, 5); });
});

describe('comfort', () => {
  const at = { x: 0, y: 0, z: 0 };
  it('counts each kind once, from near by', () => { const all = [thingOf('bed', at as never), thingOf('cot', { ...at, yaw: 0 }), thingOf('rug_red', { ...at, yaw: 0 }), thingOf('stove', { x: 30, y: 0, z: 0, yaw: 0 }), thingOf('pot', { ...at, yaw: 0 })]; expect([...comfortAt(all, at)].sort()).toEqual(['bed', 'rug']); expect(comfortAt(all, at, ['bed', 'clock']).size).toBe(3); });
  it('leaves you rested longer the better it is', () => { expect(restedFor(0)).toBe(3); expect(restedFor(12)).toBe(18); expect(restedFor(5)).toBeGreaterThan(restedFor(4)); });
  it('knows what a room of the town has', () => { expect(townComfort({ plan: 'house', blocks: [{ what: 'bed' }, { what: 'bed' }, { what: 'wall' }, { what: 'sofa' }] }).sort()).toEqual(['bed', 'curtain', 'picture', 'rug', 'seat']); expect(townComfort({ plan: 'store', blocks: [{ what: 'shelf' }] })).toEqual([]); });
  it('makes running cheaper and healing faster until it wears off', () => {
    const a = new Needs(), b = new Needs(); b.rested = 2; a.breathe(10, true); b.breathe(10, true); expect((100 - b.energy) / (100 - a.energy)).toBeCloseTo(RESTED.runs, 5); expect(b.mends / a.mends).toBeCloseTo(RESTED.mends, 5); b.pass(1.5); expect(b.rested).toBeCloseTo(0.5, 5); b.pass(3); expect(b.rested).toBe(0); expect(b.mends).toBe(a.mends);
  });
});

describe('saving it', () => {
  const base = { hours: 30, home: { x: 1, z: 2 } };
  it('comes back where it was, with what is in it', () => {
    const all = FURN_IDS.map((id, i) => thingOf(id, { x: i, y: 1.25, z: -i - 1, yaw: 0.5 }, furn(id).holds ? `Box ${i}` : '', furn(id).holds ? [{ id: 'nails', n: 7 }] : [], furn(id).does === 'stove' ? 44.5 : 0)), kept = JSON.parse(JSON.stringify(keepThings(all)));
    const { things } = restore({ ...base, things: kept, rested: 6 })!; expect(things).toEqual(kept); expect(things.map((t) => thingOf(t.id, t, t.label, t.stacks, t.until)).map((p) => [p.id, p.x, p.z, p.label, p.pack?.stacks, p.until])).toEqual(all.map((p) => [p.id, p.x, p.z, p.label, p.pack?.stacks, p.until])); expect(restore({ ...base, rested: 6 })!.rested).toBe(6);
  });
  it('loads old saves, and leaves out what makes no sense', () => {
    expect(restore(base)!.things).toEqual([]); expect(restore(base)!.rested).toBe(0);
    const things = restore({ ...base, things: [{ id: 'throne', x: 1, y: 1, z: 1, yaw: 0 }, { id: 'toString', x: 1, y: 1, z: 1 }, { id: 'table', x: 1, z: 2 }, { id: 'table', x: 9999, y: 1, z: 2 }, null, 4, { id: 'chest', x: 1, y: 2, z: 3, yaw: 'x', label: 5, stacks: [{ id: 'gold', n: 3 }, { id: 'nails', n: 2 }] }, { id: 'table', x: 1, y: 2, z: 3, yaw: 1, label: 'no', stacks: [{ id: 'nails', n: 2 }] }] })!.things;
    expect(things).toEqual([{ id: 'chest', x: 1, y: 2, z: 3, yaw: 0, stacks: [{ id: 'nails', n: 2 }] }, { id: 'table', x: 1, y: 2, z: 3, yaw: 1 }]);
    expect(restore({ ...base, things: Array.from({ length: MOST + 50 }, () => ({ id: 'mat', x: 1, y: 1, z: 1, yaw: 0 })) })!.things).toHaveLength(MOST);
  });
  it('stays behind when you leave town, and is there when you come back', () => {
    const s = restore({ ...base, things: [{ id: 'bed', x: 1, y: 2, z: 3, yaw: 0 }] }) as Save, there = cross(s, GATES.concrete[0], s.home, null); expect(there.things).toEqual([]); expect(there.away.concrete!.things).toHaveLength(1); const back = cross(restore(JSON.parse(JSON.stringify(there)))!, GATES[there.place][0], null, null); expect(back.place).toBe('concrete'); expect(back.things).toEqual(s.things);
  });
  it('knows its materials as things in your pack', () => { for (const id of FURN_IDS) for (const [s] of lines(furn(id).cost)) expect(Object.hasOwn(ITEMS, s)).toBe(true); });
});

describe('lamps', () => {
  const at = { x: 0, y: 5, z: 0, yaw: 0 };
  it('an oil lamp always shines, an electric one only near a running generator', () => {
    const oil = thingOf('oil_lamp', at), wired = thingOf('lamp_shop', at);
    expect(shines(oil, null)).toBe(true); expect(shines(wired, null)).toBe(false); expect(shines(wired, { x: 30, z: 0 })).toBe(true); expect(shines(wired, { x: WIRED + 1, z: 0 })).toBe(false); expect(shines(thingOf('table', at), { x: 0, z: 0 })).toBe(false);
  });
  it('one that was put out stays out, in a save too', () => {
    const p = thingOf('oil_lamp', at); p.off = true; expect(shines(p, null)).toBe(false);
    const [kept] = keepThings([p]); expect(kept.off).toBe(true); expect(thingOf(kept.id, kept, kept.label, kept.stacks, kept.until, kept.off).off).toBe(true); expect(keepThings([thingOf('oil_lamp', at)])[0]).not.toHaveProperty('off');
  });
  it('the light comes from the bulb, and turns with the lamp', () => {
    const { at: [, y, v] } = FURNISH.desk_lamp.lamp!, p = lightAt(thingOf('desk_lamp', { ...at, yaw: Math.PI / 2 })); expect(p.x).toBeCloseTo(v); expect(p.z).toBeCloseTo(0); expect(p.y).toBeCloseTo(5 + y);
  });
  it('the nearest shine first, and far ones not at all', () => { const l = [50, 3, 90].map((x) => thingOf('oil_lamp', { ...at, x })); expect(shining(l, { x: 0, z: 0 }, null).map((p) => p.x)).toEqual([3, 50]); });
});
