/** What stands about for two players: walls, furniture, boxes, bedrolls, fires, planters and the generator. */
import { describe, expect, it } from 'vitest';
import { boxesOf, type Box } from '../src/camp/boxes';
import type { Roll } from '../src/camp/bedroll';
import type { Fire } from '../src/camp/camping';
import type { Bed } from '../src/farm/garden';
import type { Generator } from '../src/life/power';
import { thingOf, type Placed } from '../src/build/furnish';
import { keyOf, type Piece } from '../src/build/pieces';
import { LONGEST, read, setMsgs, write, type Msg } from '../src/net/msg';
import { Same, equal } from '../src/world/shared';
import { bowlOf, stageAt } from '../src/camp/recipes';
import { found, nameOf, rowsOf, simmered, type Row, type Standing, fuelled, tended } from '../src/world/placed';

const wall = (x: number, more: Partial<Piece> = {}): Piece => ({ kind: 'wall', x, y: 12.345, z: -7.5, yaw: 1.570796, w: 3, d: 0.22, mat: 1, paint: 2, up: 0, open: false, ...more });
const town = (): Standing => ({ pieces: [], worn: {}, things: [] as Placed[], boxes: [] as Box[], rolls: [] as Roll[], fires: [] as Fire[], beds: [{ x: 1, z: 2, yaw: 0, seed: 3, wet: 0, crop: null, grown: 0 }] as Bed[], gen: null as Generator | null });
const full = (): Standing => ({ ...town(), pieces: [wall(10), wall(13, { kind: 'door', open: true, hurt: 40 }), wall(16, { kind: 'window', gone: true, lining: 1 })], worn: { '3:1.0,2.0,3.0': [1, 0, 0] },
  things: [thingOf('crate', { x: 4.5, y: 12, z: -3.25, yaw: 0.5 }, 'Food', [{ id: 'beans', n: 3 }]), thingOf('barrel', { x: 6, y: 12, z: -3, yaw: 0 }, '', [], 130.5)], boxes: boxesOf([{ x: 1.1, y: 2.2, z: 3.3, yaw: 0.4, label: 'Nails', stacks: [{ id: 'nails', n: 40 }] }]),
  rolls: [{ x: 8, y: 1, z: 9, yaw: 2, cans: true }], fires: [{ x: 5, y: 1, z: 5, until: 77.25 }], beds: [{ x: 1, z: 2, yaw: 0, seed: 3, wet: 1, crop: 'potato', grown: 12 } as Bed], gen: { x: 1, y: 2, z: 3, yaw: 0, left: 6, on: true, held: false } });
const over = (rows: readonly (readonly [string, Row])[]) => setMsgs('a'.repeat(36), rows).flatMap((m) => { const s = write(m); expect(s.length).toBeLessThanOrEqual(LONGEST); return (read(s) as Extract<Msg, { t: 'set' }>).k; });

describe('everything that stands about', () => {
  it('has a name of its own and gets there whole', () => {
    const rows = [...rowsOf(full())]; expect(new Set(rows.map(([k]) => k)).size).toBe(rows.length); const there = over(rows); expect(there).toEqual(rows); const got = there.map(([k, r]) => found(k, r)!); expect(got.every(Boolean)).toBe(true);
    const f = full(), of = <T extends string>(is: T) => got.filter((g) => g.is === is) as Extract<(typeof got)[number], { is: T }>[];
    expect(of('piece').map((g) => g.p)).toEqual(f.pieces); expect(of('town')[0].v).toEqual([1, 0, 0]); expect(of('thing').map((g) => g.t)).toEqual(f.things); expect(of('box')[0].b).toEqual(f.boxes[0]); expect(of('roll')[0].r).toEqual(f.rolls[0]); expect(of('fire')[0].f).toEqual(f.fires[0]); expect(of('bed')[0]).toMatchObject({ i: 0, crop: 'potato', wet: 1 }); expect(of('gen')[0].g).toEqual(f.gen);
  });
  it('a wall that becomes a window is still the same place', () => { expect(keyOf(wall(10))).toBe(keyOf(wall(10, { kind: 'window', hurt: 5 }))); expect(keyOf(wall(10))).not.toBe(keyOf(wall(10, { kind: 'floor' }))); });
  it('says nothing new while a planter only dries a little and a tank empties a little', () => { const a = full(), b = full(); b.beds[0].wet = 0.97; b.beds[0].grown = 12.4; b.gen!.left = 5.9; expect([...rowsOf(b)]).toEqual([...rowsOf(a)]); });
  it('so do an animal you laid down, a bag that was dropped, and bait', () => {
    const laid = [{ kind: 'deer' as const, size: 1.06, buck: true, x: 4.5, y: 12.25, z: -3.5, yaw: 1.57 }, { kind: 'rabbit' as const, size: 0.8, buck: false, x: 9, y: 1, z: 2, yaw: 0 }], bags = [{ x: 1.5, y: 2, z: 3, stacks: [{ id: 'beans' as const, n: 2 }, { id: 'raw' as const, n: 1, by: 40.5 }] }, { x: 7, y: 2, z: 3, stacks: [{ id: 'cloth' as const, n: 1 }], spare: true as const }], baits = [{ x: 5, y: 1, z: 6, left: 2 }];
    const rows = [...rowsOf({ ...town(), laid, bags, baits })].filter(([k]) => !k.startsWith('bed')), got = over(rows).map(([k, r]) => found(k, r)!); expect(rows).toHaveLength(5); expect(got.flatMap((g) => (g.is === 'game' ? [g.l] : []))).toEqual(laid); expect(got.flatMap((g) => (g.is === 'bag' ? [g.b] : []))).toEqual(bags); expect(got.flatMap((g) => (g.is === 'bait' ? [g.b] : []))).toEqual(baits);
    for (const [k, r] of [['game:1,2', [1, 2, 3, 0, 99, 1, 0]], ['game:1,2', [1, 2]], ['game:1,2', [1, 2, 3, 0, 3, 1, 0]], ['bag:1,2', [1, 2, 'x', 0, []]], ['bait:1,2', [1, 2, 3, 0]], ['bait:1,2', [9e9, 2, 3, 1]]] as const) expect(found(k, r as unknown as Row), JSON.stringify(r)).toBeNull(); // 3: nobody carries a bear
  });
  it('two bags in the very same spot are told one after the other, not in turns forever', () => { const s = { ...town(), bags: [{ x: 1, y: 2, z: 3, stacks: [{ id: 'beans' as const, n: 2 }] }, { x: 1, y: 2, z: 3, stacks: [{ id: 'cloth' as const, n: 5 }] }] }, all = new Same<Row>(() => rowsOf(s), () => undefined, () => {}, equal, null); expect(all.changes()).toEqual([]); s.bags[0].stacks[0].n = 1; expect(all.changes()).toHaveLength(1); expect(all.changes()).toEqual([]); s.bags.shift(); const next = all.changes(); expect(next).toHaveLength(1); expect(next[0][1]).not.toBeNull(); expect(all.changes()).toEqual([]); });
  it('so do what is over a fire, a fire in one of the town\'s camps, and what is marked out but not built', () => {
    const dishes = [{ x: 5, y: 1, z: 5, id: 'stew' as const, n: 2, secs: 12, used: [{ id: 'potato' as const, n: 2 }, { id: 'river' as const, n: 1 }] }], camps = [[3, 77.25]] as const, plans = [wall(40), wall(43, { kind: 'window', mat: 2 })];
    const rows = [...rowsOf({ ...town(), dishes, camps, plans })].filter(([k]) => !k.startsWith('bed')), got = over(rows).map(([k, r]) => found(k, r)!); expect(rows).toHaveLength(4); expect(got.flatMap((g) => (g.is === 'dish' ? [g.d] : []))).toEqual(dishes); expect(got.flatMap((g) => (g.is === 'camp' ? [[g.i, g.until]] : []))).toEqual([[3, 77.25]]); expect(got.flatMap((g) => (g.is === 'plan' ? [g.p] : []))).toEqual(plans);
    expect(rows.filter(([k]) => k.startsWith('plan:')).map(([k]) => k.slice(5))).toEqual(plans.map(keyOf)); // built, it has the same name without the word in front
    for (const [k, r] of [['dish:5,5', [5, 1, 5, 99, 1, 0, []]], ['dish:5,5', [5, 1, 5]], ['camp:-1', [5]], ['camp:x', [5]], ['camp:2', ['x']], ['plan:kit:1', [1, 2]]] as const) expect(found(k, r as unknown as Row), JSON.stringify([k, r])).toBeNull();
  });
  it('four pieces lie over one fire, each in its own place, and one of them comes off alone', () => {
    const four = [0, 1, 2, 3].map((slot) => ({ x: 5, y: 1, z: 5, id: 'patties' as const, n: 1, secs: 8, used: [{ id: 'patty' as const, n: 1 }], slot })), dishes = (l: typeof four) => over([...rowsOf({ ...town(), dishes: l })].filter(([k]) => k.startsWith('dish')));
    const rows = dishes(four); expect(new Set(rows.map(([k]) => k)).size).toBe(4); expect(rows.flatMap(([k, r]) => { const f = found(k, r); return f?.is === 'dish' ? [f.d] : []; })).toEqual(four);
    const names = (l: typeof four) => dishes(l).map(([k]) => k), left = names([four[0], four[1], four[3]]); expect(names(four).filter((k) => !left.includes(k))).toEqual([nameOf.dish(four[2])]);
  });
  it('a pot that is done stays done when the other one takes a bowl out of it', () => {
    const mine = { x: 5, y: 1, z: 5, id: 'chili' as const, n: 8, secs: 18.18, used: [{ id: 'beans' as const, n: 8 }], slot: 4 }, theirs = structuredClone(mine); expect(stageAt('chili', mine.secs)).toBe('done'); expect(bowlOf(theirs)).toBeTruthy();
    const [k, r] = over([...rowsOf({ ...town(), dishes: [theirs] })]).find(([k]) => k.startsWith('dish'))!, f = found(k, r)!; if (f.is === 'dish') simmered(mine, f.d); expect(mine.n).toBe(7); expect(mine.used).toEqual([]); expect(stageAt('chili', mine.secs)).toBe('done');
  });
  it('a dish that cooks says nothing new for a while, and then so much that both go on together', () => {
    const at = (secs: number) => [...rowsOf({ ...town(), dishes: [{ x: 5, y: 1, z: 5, id: 'stew', n: 1, secs, used: [] }] })].find(([k]) => k.startsWith('dish'))!; expect(at(12.9)).toEqual(at(12)); expect(at(16)).not.toEqual(at(12));
    const mine = { x: 5, y: 1, z: 5, id: 'stew' as const, n: 1, secs: 12.9, used: [] }; simmered(mine, { ...mine, secs: 12 }); expect(mine.secs).toBe(12.9); simmered(mine, { ...mine, secs: 40 }); expect(mine.secs).toBe(40);
  });
  it('a full storage box fits in one message', () => { const box = boxesOf([{ x: -512.25, y: 112.225, z: -503.37, yaw: 1.234567, label: 'Everything we found', stacks: Array.from({ length: 12 }, () => ({ id: 'beans' as const, n: 9, by: 1234.56 })) }]); expect(over([...rowsOf({ ...town(), boxes: box })])).toHaveLength(2); });
});
describe('what comes in', () => {
  it('is only taken if it makes sense', () => {
    for (const [k, r] of [['kit:e:1.0,2.0,3.0', [1, 2, 3]], ['kit:e:1.0,2.0,3.0', [99, 10, 0, 0, 0, 3, 0.2, 0, 0, 0, 0]], ['thing:nothing:1.0,2.0,3.0', [1, 2, 3, 0, '', 0, 0, []]], ['thing:crate:1.0,2.0,3.0', [1, 'x', 3, 0, '', 0, 0, []]], ['box:1.0,2.0', [1e9, 0, 0, 0, '', []]], ['box:1.0,2.0', []], ['fire:1.0,2.0', [1, 2, 3, null]], ['bed:77x', [0, 0, 0]], ['gen', ['a']], ['roll:1.0,2.0', [1]], ['what:1.0,2.0', [1]], ['town:3:1.0,2.0,3.0', [1]]] as [string, Row][]) expect(found(k, r), k).toBeNull();
    const m = read(JSON.stringify({ t: 'set', id: 'aaaa', k: [['<b>', [1]], ['box:1.0,2.0', 7], ['box:1.0,2.0', { a: 1 }], ['box:1.0,2.0'], ['box:1.0,2.0', null], 5] })) as Extract<Msg, { t: 'set' }>; expect(m.k).toEqual([['box:1.0,2.0', null]]); expect(read(JSON.stringify({ t: 'set', id: 'aaaa' }))).toBeNull();
  });
  it('has its label cleaned like one you typed', () => { const [[k, r]] = [...rowsOf({ ...town(), boxes: boxesOf([{ x: 1, y: 2, z: 3, yaw: 0, label: 'ok', stacks: [] }]) })]; const evil = [...(r as unknown[])]; evil[4] = 'a\n\u0000b'.repeat(40); const b = found(k, evil) as { is: 'box'; b: Box }; expect(b.b.label.length).toBeLessThan(40); expect(b.b.label).not.toMatch(/\n|\u0000/); });
});
describe('something that was taken away', () => {
  it('is told once as gone, also to somebody who comes later', () => {
    const a = town(), s = new Same<Row>(() => rowsOf(a), () => undefined, () => {}, equal, null); expect(s.changes()).toEqual([]); a.boxes.push(...boxesOf([{ x: 1, y: 2, z: 3, yaw: 0, label: '', stacks: [] }])); expect(s.changes()).toHaveLength(1); a.boxes.length = 0; expect(s.changes()).toEqual([['box:1.0,3.0', null]]); expect(s.changes()).toEqual([]); expect(s.all()).toEqual([['box:1.0,3.0', null]]);
    a.boxes.push(...boxesOf([{ x: 1, y: 2, z: 3, yaw: 0, label: '', stacks: [] }])); expect(s.changes()).toHaveLength(1); expect(s.all()).toHaveLength(1);
  });
  it('and is not said back by the one who was told', () => { const b = town(); b.boxes.push(...boxesOf([{ x: 1, y: 2, z: 3, yaw: 0, label: '', stacks: [] }])); const s = new Same<Row>(() => rowsOf(b), () => undefined, (_, r) => { if (!r) b.boxes.length = 0; }, equal, null); s.hear([['box:1.0,3.0', null]]); expect(b.boxes).toEqual([]); expect(s.changes()).toEqual([]); });
});

describe('what changes by itself, on both computers', () => {
  const rows = (beds: Bed[], gen: Generator | null) => new Map(rowsOf({ pieces: [], worn: {}, things: [], boxes: [], rolls: [], fires: [], beds, gen }));
  const bed = (crop: Bed['crop'], wet: number, grown: number): Bed => ({ x: 0, z: 0, yaw: 0, crop, wet, grown }) as unknown as Bed;
  it('is afterwards as the other one told it, however it stood: or they would tell each other forever', () => {
    const told = [bed('potato', 1, 0.02), bed('potato', 0.5, 7), bed(null, 0.9, 0), bed('potato', 0.74, 5.99)];
    const here = [bed('potato', 1, 12), bed(null, 0, 0), bed('potato', 1, 12), bed('potato', 0.76, 6.01), bed('potato', 0.2, 1)];
    for (const t of told) for (const h of here) {
      const row = rows([t], null).get('bed:0')!, f = found('bed:0', row)!, b = { ...h }; if (f.is !== 'bed') throw new Error(f.is);
      tended(b, f); expect(rows([b], null).get('bed:0')).toEqual(row);
    }
  });
  it('keeps its own finer count while both say the same', () => {
    const b = bed('potato', 0.7, 5.3), f = found('bed:0', rows([bed('potato', 0.6, 4.2)], null).get('bed:0')!)!; if (f.is !== 'bed') throw new Error(f.is);
    tended(b, f); expect([b.wet, b.grown]).toEqual([0.7, 5.3]);
  });
  it('knows about fertilizer, dug in by one and used up by picking', () => {
    const fed = { ...bed('potato', 0.7, 5.3), fed: true }, plain = bed('potato', 0.7, 5.3);
    for (const [to, was] of [[fed, plain], [plain, fed]]) {
      const f = found('bed:0', rows([to], null).get('bed:0')!)!, b = { ...was }; if (f.is !== 'bed') throw new Error(f.is);
      tended(b, f); expect(!!b.fed).toBe(!!to.fed);
    }
  });
  it('does the same with the gas in the generator', () => {
    const gen = (left: number, on = true): Generator => ({ x: 1, y: 0, z: 2, yaw: 0, left, on, held: false });
    for (const [mine, theirs] of [[5.8, 5.5], [5.4, 6], [0, 6], [6, 0], [5.9, 5.6]]) {
      const row = rows([], gen(theirs, theirs > 0)).get('gen')!, f = found('gen', row)!; if (f.is !== 'gen') throw new Error(f.is);
      expect(rows([], fuelled(gen(mine), f.g)).get('gen')).toEqual(row); expect(rows([], fuelled(null, f.g)).get('gen')).toEqual(row);
    }
    const f = found('gen', rows([], gen(5.6, false)).get('gen')!)!; if (f.is !== 'gen') throw new Error(f.is); const g = gen(5.9), to = fuelled(g, f.g); expect(to).toBe(g); expect([to.left, to.on]).toEqual([5.9, false]);
  });
});
