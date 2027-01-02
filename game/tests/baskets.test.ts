/** Baskets, crates, the wood box and the rack they stand in. */
import { describe, expect, it } from 'vitest';
import { furn, keepThings, pointedAt, solidOf, spotAt, spotFor, thingOf, type Around, type FurnId, type Placed } from '../src/build/furnish';
import { STANDS, STAND_IDS, type Stand } from '../src/camp/craft';
import { cast, type Solid, type World } from '../src/gun/cast';
import { found, nameOf, restOf } from '../src/world/placed';
import { climbs } from '../src/world/climbs';

const field = (all: Placed[]): Around => {
  const solids = () => all.flatMap((p) => solidOf(p) ?? []), world = (): World => ({ solids: solids().filter((s) => !(s as Solid).wire), heightAt: () => 0, trunksNear: () => [] });
  return { cast: (o, d, far) => cast(o, d, far, world()), floor: () => 0, top: (x, z, most) => Math.max(0, climbs(solids()).topAt(x, z, most)), push: (x, z, r, feet) => climbs(solids()).push(x, z, r, feet), over: () => Infinity, doors: () => [], wet: () => false };
};
/** You stand before the rack and look at one of its shelves, a bit to one side. */
const into = (id: FurnId, all: Placed[], u: number, shelf: number) => {
  const rack = all[0]!, at = spotAt(rack, u, 0.05), me = { ...spotAt(rack, u, 1.5), y: 0 }, eye = { ...me, y: 1.6 }, y = furn('storage_rack').tops![shelf]!, d = { x: at.x - eye.x, y: y - eye.y, z: at.z - eye.z }, l = Math.hypot(d.x, d.y, d.z);
  const s = spotFor(id, eye, { x: d.x / l, y: d.y / l, z: d.z / l }, 0, false, field(all), all, me); if (s && !s.no) all.push(thingOf(id, s)); return s;
};

describe('baskets and boxes', () => {
  it('hold 6, 12 and 18, and the sticks need no hammer', () => {
    expect([furn('stick_basket').holds, furn('stick_crate').holds, furn('wood_box').holds]).toEqual([6, 12, 18]);
    expect(STAND_IDS.filter((id) => (STANDS[id] as Stand).hand).sort()).toEqual(['drying_rack', 'log_stool', 'rain_barrel', 'snare', 'stick_basket', 'stick_crate', 'storage_rack', 'tent']);
    for (const id of ['stick_basket', 'stick_crate', 'wood_box'] as const) expect(furn(id).tag, id).toBeGreaterThan(0);
  });
  for (const yaw of [0, 0.7]) it(`three boxes or six baskets stand in a rack, turned by ${yaw}`, () => {
    const empty = (): Placed[] => [thingOf('storage_rack', { x: 4, y: 0, z: -2, yaw })], boxes = empty(), baskets = empty(), front = (p: Placed) => Math.abs(Math.sin((p.yaw - yaw) / 2));
    for (const [n, id] of (['wood_box', 'stick_crate', 'wood_box'] as const).entries()) { const s = into(id, boxes, 0.1, n); expect(s?.no, `${id} on ${n}`).toBeNull(); expect(s!.y).toBeCloseTo(furn('storage_rack').tops![n]!, 3); }
    for (let n = 0; n < 3; n++) for (const u of [-0.25, 0.25]) expect(into('stick_basket', baskets, u, n)?.no, `basket ${n} ${u}`).toBeNull();
    expect([boxes.length, baskets.length]).toEqual([4, 7]); for (const p of [...boxes, ...baskets]) expect(front(p)).toBeLessThan(0.01);
    expect(into('stick_basket', boxes, 0.25, 1)?.no).toBeTruthy(); expect(into('stick_basket', baskets, 0.25, 1)?.no).toBeTruthy(); // full
    expect(new Set(baskets.map(nameOf.thing)).size).toBe(7);
    const look = (p: Placed) => { const eye = { ...spotAt(all_[0]!, 0, 1.4), y: 1.4 }, d = { x: p.x - eye.x, y: p.y + 0.12 - eye.y, z: p.z - eye.z }, l = Math.hypot(d.x, d.y, d.z); return pointedAt(all_, eye, { x: d.x / l, y: d.y / l, z: d.z / l })?.p; }, all_ = baskets;
    for (const p of baskets.slice(1)) expect(look(p), `${p.y} ${p.x}`).toBe(p); // the one you look at, not the rack
    expect(pointedAt(baskets.slice(0, 1), { ...spotAt(baskets[0]!, 0, 1.4), y: 1 }, { x: -Math.sin(yaw), y: 0, z: -Math.cos(yaw) })?.p).toBe(baskets[0]);
  });
  it('keep their name and what is in them, saved and for the other player', () => {
    const b = thingOf('stick_basket', { x: 1, y: 0.66, z: 2, yaw: 0.5 }, 'Seeds', [{ id: 'nails', n: 12 }]), k = keepThings([b])[0]!; expect([k.label, k.stacks]).toEqual(['Seeds', [{ id: 'nails', n: 12 }]]);
    const [key, row] = [...restOf({ things: [b], boxes: [], rolls: [], fires: [], beds: [], gen: null })][0]!, there = found(key, row); expect(there).toMatchObject({ is: 'thing', t: { id: 'stick_basket', label: 'Seeds' } });
    expect(there?.is === 'thing' && there.t.pack?.stacks).toEqual([{ id: 'nails', n: 12 }]);
  });
});
