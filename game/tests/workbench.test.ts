import { describe, expect, it } from 'vitest';
import '../src/world/concrete';
import { OPEN, PLOTS } from '../src/world/concrete';
import { Reach, boardsFor, daysLeft, groundIn, hangAt, keepUp, refuses, weathered, LONG, PEGS } from '../src/camp/bench';
import { ringsOf, roundHouse } from '../src/camp/circle';
import { builtHouses, createKeeper } from '../src/camp/keeper';
import { KEEPS, RING } from '../src/camp/numbers';
import { keepThings, thingOf, packsOf } from '../src/build/furnish';
import { Pack } from '../src/loot/loot';
import { insideOf } from '../src/world/inside';
import { foundThings, STANDS_IN } from '../src/world/found';
import { Stores, moved } from '../src/world/stores';
import { thingsOf } from '../src/net/msg';
import { restOf } from '../src/world/placed';
import type { Piece } from '../src/build/pieces';
import { strengthOf } from '../src/build/siege';

const rect = (x: number, z: number, w: number, d: number) => [{ x, z }, { x: x + w, z }, { x: x + w, z: z + d }, { x, z: z + d }];
const fire = (x: number, z: number, until = 5) => ({ x, z, y: 0, until }), pack = (n: number, ...all: [Parameters<Pack['count']>[0], number][]) => { const p = new Pack(n); for (const [id, k] of all) p.add({ id, n: k }); return p; };
const bench = (x = 0, z = 0) => thingOf('home_bench', { x, y: 0, z, yaw: 0 });

describe('the ring of a camp and of a home', () => {
  it('goes round the house a fire stands at, and the coals still cover it', () => {
    const house = rect(0, 0, 18, 13), [burning] = ringsOf([fire(9, 15)], [], [house], 1), [coals] = ringsOf([fire(9, 15)], [], [house], 6);
    expect(burning.r * 2).toBeGreaterThan(22); expect(burning.r * 2).toBeLessThan(26); expect([burning.x, burning.z]).toEqual([9, 6.5]); expect(coals.r).toBe(burning.r); for (const p of house) expect(Math.hypot(p.x - coals.x, p.z - coals.z)).toBeLessThan(coals.r);
  });
  it('stays small in the open', () => { const at = (now: number) => ringsOf([fire(90, 90)], [], [rect(0, 0, 18, 13)], now)[0].r * 2; expect(at(1)).toBe(RING.open); expect(at(6)).toBe(RING.coals); });
  it('is wider with a workbench', () => { const [r] = ringsOf([], [{ x: 9, z: 6 }], [rect(0, 0, 18, 13)], 1); expect(r.r * 2).toBe(RING.bench); expect(r.home).toBe(true); });
  it('leaves big halls alone', () => { expect(roundHouse(rect(0, 0, 60, 40))).toBeNull(); });
  it('knows a house you built by its foundations', () => { const f = (x: number, z: number) => ({ x, z, w: 3, d: 3, yaw: 0 }), h = builtHouses([f(0, 0), f(3, 0), f(3, 3), f(40, 0)]); expect(h).toHaveLength(2); expect(h.map((p) => Math.round(groundIn(p))).sort((a, b) => a - b)).toEqual([9, 32]); });
});

describe('the workbench', () => {
  it('takes only what belongs in each tab', () => { expect(refuses('upkeep', 'plank')).toBeNull(); expect(refuses('upkeep', 'can')).not.toBeNull(); expect(refuses('tools', 'hammer')).toBeNull(); expect(refuses('tools', 'plank')).not.toBeNull(); expect(refuses('small', 'generator')).not.toBeNull(); });
  it('keeps the place up as long as it has material, and says for how long', () => {
    const p = pack(6, ['plank', 20], ['nails', 30]), load = { plank: 10, nails: 10 }; expect(daysLeft(p, load, 0, 5)).toBeCloseTo(10); const a = keepUp(p, load, 0, 5, 5); expect(a.kept).toBe(5); expect(p.count('plank')).toBe(10); expect(daysLeft(p, load, a.due, 5)).toBeCloseTo(5);
    const b = keepUp(p, load, a.due, 8, 5); expect(b.kept).toBeCloseTo(5); expect(p.count('plank')).toBe(0); expect(p.count('nails')).toBe(10);
  });
  it('takes the same in small steps as in one', () => { const p = pack(6, ['plank', 20]); let due = 0; for (let i = 0; i < 240; i++) due = keepUp(p, { plank: 10 }, due, 5 / 240, 5).due; expect(p.count('plank')).toBe(10); });
  it('has less lumber beside it the less there is', () => { expect(boardsFor(0)).toBe(0); expect(boardsFor(0.1)).toBe(1); expect(boardsFor(RING.days)).toBeLessThan(boardsFor(2 * RING.days)); expect(boardsFor(Infinity)).toBe(boardsFor(99)); });
  it('lets a place wear down, but never to nothing, and mends it again', () => { const worn = weathered(0, 100, 0, 1000); expect(worn).toBeCloseTo(100 * (1 - KEEPS.least)); expect(weathered(90, 100, 0, 5)).toBe(90); expect(weathered(worn, 100, 1, 0)).toBeLessThan(worn); });
  it('has room on its board for every tool', () => { const at = hangAt(Object.fromEntries(PEGS.map((id) => [id, [0.1, LONG[id] > 0.8 ? 0.2 : LONG[id]]]))); for (const id of PEGS) { expect(at[id]!.x).toBeGreaterThan(0.05); expect(at[id]!.x).toBeLessThan(1.75); } });
  it('reaches into what is near, uses your pack last, and never uses up a tool on the board', () => {
    const own = pack(10, ['plank', 2]), box = pack(8, ['plank', 3]), r = new Reach(own, [box], [pack(8, ['hammer', 1])]); expect(r.count('plank')).toBe(5); expect(r.count('hammer')).toBe(1); expect(r.spend('plank', 4)).toBe(true); expect([box.count('plank'), own.count('plank')]).toEqual([0, 1]); expect(r.spend('hammer', 1)).toBe(false); r.add({ id: 'rope', n: 1 }); expect(own.count('rope')).toBe(1);
  });
  it('is saved with its tabs', () => { const b = bench(); b.more!.upkeep.add({ id: 'plank', n: 7 }); b.more!.due = 0.25; b.shut = true; const k = JSON.parse(JSON.stringify(keepThings([b])))[0], n = thingOf(k.id, k, k.label, k.stacks, k.until, k.off, k.shut, k.more); expect(n.more!.upkeep.count('plank')).toBe(7); expect(n.more!.due).toBe(0.25); expect(n.shut).toBe(true); expect(packsOf(n)).toHaveLength(3); });
  it('starts the decay, and a full one stops it', () => {
    const wall = { kind: 'wall', mat: 'wood', x: 1, y: 0, z: 1, yaw: 0, w: 3, d: 0.2, h: 2.5 } as unknown as Piece, b = bench(), none: ReturnType<typeof bench>[] = [], all = [b], keep = (benches: typeof all) => createKeeper({ houses: [], fires: [], benches: () => benches, pieces: () => [wall], turns: () => 0, ways: [], hours: () => 0 });
    expect(keep(none).pass(3, true)!.hurt).toEqual([]); expect(keep(all).pass(3, true)!.hurt[0][1]).toBeGreaterThan(0); for (const id of ['plank', 'nails'] as const) b.more!.upkeep.add({ id, n: 50 }); expect(keep(all).pass(3, true)!.hurt).toEqual([]); wall.hurt = strengthOf(wall) / 2; expect(keep(all).pass(1, true)!.hurt[0][1]).toBeLessThan(wall.hurt);
  });
});

describe('two players at one box', () => {
  const rows = (b: ReturnType<typeof bench>) => restOf({ things: [b], boxes: [], rolls: [], fires: [], beds: [], gen: null });
  it('the first one gets it, and nothing is doubled or lost', () => {
    const host = bench(), guest = bench(); for (const b of [host, guest]) b.pack!.add({ id: 'rope', n: 3 }); const told = new Stores(rows(guest)); guest.pack!.spend('rope', 3); guest.pack!.add({ id: 'plank', n: 2 }); host.pack!.spend('rope', 2); // both at the same moment
    const { set, moves } = told.out([...rows(guest)].filter(([k]) => k.startsWith('thing'))); expect(set).toEqual([]); expect(moves).toHaveLength(1); const [, less, more] = JSON.parse(JSON.stringify(moves[0])), back = moved(host.pack!, thingsOf(less), thingsOf(more));
    expect(back.short.map((s) => [s.id, s.n])).toEqual([['rope', 2]]); expect(back.over).toEqual([]); expect(host.pack!.count('rope')).toBe(0); expect(host.pack!.count('plank')).toBe(2); expect(told.out([...rows(guest)]).moves).toEqual([]);
  });
  it('gives back what there is no room for, or when the box is gone', () => { const full = pack(1, ['rope', 1]); full.stacks[0].n = 999; expect(moved(full, [], [{ id: 'hammer', n: 1 }]).over).toEqual([{ id: 'hammer', n: 1 }]); expect(moved(null, [{ id: 'rope', n: 1 }], [{ id: 'plank', n: 2 }])).toEqual({ short: [{ id: 'rope', n: 1 }], over: [{ id: 'plank', n: 2 }] }); });
});

describe('the ones in town', () => {
  const insides = OPEN.map((o) => insideOf(PLOTS[o.plot], o.plan, () => 0)), all = foundThings(insides);
  it('stand inside, one of each in every building that has them', () => { const want = insides.flatMap((i) => STANDS_IN[i.plan] ?? []); expect(all.length).toBe(want.length); for (const t of all) expect(insides.some((i) => { const p = i.into(t.x, t.z); return p.x > 0.2 && p.x < i.W - 0.2 && p.d > 0.2 && p.d < i.D - 0.2; })).toBe(true); });
  it('are nobody\'s home until they are opened', () => { for (const t of all) if (t.more) { expect(t.more.due).toBe(-1); const k = keepThings([t])[0]; expect(thingOf(k.id, k, '', [], 0, undefined, undefined, k.more).more!.due).toBe(-1); } });
});
