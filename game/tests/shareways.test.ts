/** Doors, windows and boards for two players: one of you changes something, and it changes for the other. */
import { describe, expect, it } from 'vitest';
import { LONGEST, lootMsgs, read, tookMsgs, wayMsgs, write, type Msg } from '../src/net/msg';
import { Paced } from '../src/net/paced';
import { lasting, type Heard } from '../src/net/room';
import type { Stack } from '../src/loot/loot';
import { bang, pry, work, type Way } from '../src/world/ways';
import { CROSSED, Same, Shared, equal } from '../src/world/shared';
import { felled, treeKey, trunkKey, trunkOf } from '../src/camp/felling';

const house = (): Way[] => [0, 1, 2, 3].map((i) => ({ key: `${i}.0,-12.5`, s: {} as never, side: {} as never, hole: {} as never, door: i === 0 ? ({ open: true } as never) : null, glass: i > 1, boards: 0, hurt: 0, old: 0 }));
const over = (from: Shared, to: Shared, all = from.changes()) => wayMsgs('aaaa', all).flatMap((m) => to.hear((read(write(m)) as Extract<Msg, { t: 'way' }>).w));
describe('what one of you does to a door or a window', () => {
  it('is so for the other one too: boards, glass, blows, and doors', () => {
    const a = house(), b = house(), A = new Shared(a), B = new Shared(b); expect(A.changes()).toEqual([]);
    work(a[1], 'board'); work(a[1], 'board'); a[2].glass = false; a[0].door!.open = false; bang(a[0], 30); expect(over(A, B)).toHaveLength(3); expect(b).toEqual(a);
    pry(a[1]); over(A, B); expect(b[1].boards).toBe(1); bang(a[0], 200); over(A, B); expect(b[0].door).toEqual({ open: true, broken: true }); work(a[0], 'door'); over(A, B); expect(b[0].door).toEqual({ open: false, broken: false });
  });
  it('is said once, and is not said back', () => { const a = house(), b = house(), A = new Shared(a), B = new Shared(b); work(a[1], 'board'); over(A, B); expect(A.changes()).toEqual([]); expect(B.changes()).toEqual([]); });
  it('says what it was before, so it can be heard and seen', () => { const a = house(), b = house(), A = new Shared(a), B = new Shared(b); a[2].glass = false; const [k] = over(A, B); expect(k.way).toBe(b[2]); expect(k.was.glass).toBe(true); expect(k.way.glass).toBe(false); });
  it('is all there for somebody who comes later, also what happened before they came', () => { const a = house(), b = house(), A = new Shared(a), B = new Shared(b); work(a[1], 'board'); a[2].glass = false; A.changes(); over(A, B, A.all()); expect(b).toEqual(a); expect(A.all()).toHaveLength(2); });
  it('knows nothing of a house that is not there', () => { const B = new Shared(house()); expect(B.hear([{ key: '99.0,99.0', boards: 3, hurt: 0, glass: false, open: null, broken: false }])).toEqual([]); });
});
describe('on the way', () => {
  it('fits however much there is, and stays within bounds', () => {
    const many = Array.from({ length: 90 }, (_, i) => ({ key: `-${100 + i}.5,-${200 + i}.5`, boards: 3, hurt: 57.25, glass: false, open: i % 2 ? true : null, broken: false })), msgs = wayMsgs('a'.repeat(36), many); for (const m of msgs) expect(write(m).length).toBeLessThanOrEqual(LONGEST);
    expect(msgs.flatMap((m) => (read(write(m)) as Extract<Msg, { t: 'way' }>).w)).toEqual(many); expect(wayMsgs('aaaa', [])).toEqual([]);
    const odd = read(JSON.stringify({ t: 'way', id: 'aaaa', w: [['1.0,2.0', 99, 1e9, 255], ['<script>', 1, 1, 1], 7, ['1.0,2.0', 'x', 1, 1]] })) as Extract<Msg, { t: 'way' }>; expect(odd.w).toEqual([{ key: '1.0,2.0', boards: 3, hurt: 100, glass: true, open: true, broken: true }]);
  });
});
describe('when both of you touch the same door in the same moment', () => {
  const cross = (at: number) => { const a = house(), b = house(), A = new Shared(a), B = new Shared(b); work(a[1], 'board'); const fromA = A.changes(5); b[1].glass = false; work(b[1], 'board'); work(b[1], 'board'); const fromB = B.changes(5); A.hear(fromB, at, true); B.hear(fromA, at); return { a, b, A, B }; };
  it('it ends up the same for both: whoever has the game says once more how it is', () => { const { a, b, A, B } = cross(5.1); const again = A.changes(5.2); expect(again).toHaveLength(1); B.hear(again, 5.3); expect(b).toEqual(a); expect(A.changes(5.4)).toEqual([]); expect(B.changes(5.4)).toEqual([]); });
  it('and is not said again when it was a while ago', () => { const a = house(), b = house(), A = new Shared(a), B = new Shared(b); work(a[1], 'board'); B.hear(A.changes(5), 5.1); work(b[1], 'board'); A.hear(B.changes(5 + CROSSED + 1), 5 + CROSSED + 1.1, true); expect(A.changes(9)).toEqual([]); expect(b).toEqual(a); });
  it('a door that is back as it was is told too, to somebody whose line was gone', () => { const a = house(), b = house(), A = new Shared(a), B = new Shared(b); a[0].door!.open = false; over(A, B); a[0].door!.open = true; over(A, B, A.all()); expect(b).toEqual(a); });
});
describe('a drawer one of you looked through', () => {
  const shelf = () => { const all = new Map<string, Stack[]>(); return { all, same: new Same<Stack[]>(() => all, (k) => all.get(k), (k, v) => (k.startsWith('nowhere') ? false : void all.set(k, v))) }; };
  it('is the same for the other one, with what is left in it, and is told once', () => {
    const a = shelf(), b = shelf(); expect(a.same.changes()).toEqual([]); a.all.set('cupboard:1.0,2.0', [{ id: 'beans', n: 2 }]); a.all.set('desk:3.0,4.0', []);
    const m = lootMsgs('aaaa', a.same.changes().map(([key, has]) => ({ key, has }))); expect(m).toHaveLength(1); const { l } = read(write(m[0])) as Extract<Msg, { t: 'loot' }>; expect(b.same.hear(l.map((k) => [k.key, k.has]))).toHaveLength(2); expect(b.all).toEqual(a.all); expect(a.same.changes()).toEqual([]); expect(b.same.changes()).toEqual([]);
  });
  it('that is not there is left alone', () => { const b = shelf(); expect(b.same.hear([['nowhere:1.0,2.0', []]])).toEqual([]); expect(b.all.size).toBe(0); });
  it('fits however many there are', () => { const many = Array.from({ length: 80 }, (_, i) => ({ key: `cupboard:-${100 + i}.5,-${200 + i}.5`, has: Array.from({ length: i % 9 }, () => ({ id: 'beans', n: 2 }) as Stack) })), msgs = lootMsgs('a'.repeat(36), many); for (const m of msgs) expect(write(m).length).toBeLessThanOrEqual(LONGEST); expect(msgs.flatMap((m) => (read(write(m)) as Extract<Msg, { t: 'loot' }>).l)).toEqual(many); });
  it('is nothing if it is nonsense', () => { for (const bad of [[7, []], ['<b>', []], ['x'.repeat(200), []], ['desk:1.0,2.0']]) expect((read(JSON.stringify({ t: 'loot', id: 'aaaa', l: [bad] })) as Extract<Msg, { t: 'loot' }>).l, JSON.stringify(bad)).toEqual([]); expect(read(JSON.stringify({ t: 'loot', id: 'aaaa' }))).toBeNull(); });
});
describe('a lot to tell at once', () => {
  it('goes out bit by bit and in order, and the first of it at once', () => {
    const p = new Paced<number>(0.25); p.add([1, 2, 3]); expect(p.due(0)).toEqual([1]); expect(p.due(0.1)).toEqual([]); expect(p.due(0.26)).toEqual([2]); p.add([4]); expect(p.due(0.52)).toEqual([3]); expect(p.due(0.78)).toEqual([4]); expect(p.due(2)).toEqual([]); p.add([5]); expect(p.due(2)).toEqual([5]);
    p.add([6, 7]); p.clear(); expect(p.due(9)).toEqual([]);
  });
  it('is never more than the relay lets through', () => { const p = new Paced<number>(0.25); p.add(Array.from({ length: 100 }, (_, i) => i)); let n = 0; for (let t = 0; t < 1; t += 1 / 60) n += p.due(t).length; expect(n).toBeLessThanOrEqual(5); });
});
describe('what comes in while your page is still loading', () => {
  it('waits for you when it tells how the town is, and is forgotten when it was only for that moment', () => {
    const ways: Heard = { ways: [] }, left: Heard = { left: [] }, dead = { dead: { t: 'lain' } } as unknown as Heard, hit = { dead: { t: 'hit' } } as unknown as Heard; expect((['came', ways, { shot: 'pistol' } as Heard, left, 'swap', hit, dead] as Heard[]).filter(lasting)).toEqual([ways, left, dead]);
  });
});
describe('what one of you takes from the land or takes apart', () => {
  const back = (all: [string, number[]][]) => tookMsgs('a'.repeat(36), all).flatMap((m) => (read(write(m)) as Extract<Msg, { t: 'took' }>).k);
  it('is gone for the other one too, until the same hour', () => { const all: [string, number[]][] = [['berry:12.5,-80.0', [130.25]], ['strip:-3.0,7.5,1', [1e9]], ['hood:-3.0,7.5', [1e9]], ['wild:cattail:4.0,-5.5', [99]], ['12.0,-3.5', [48.5]], ['pipe:1.0,2.0,14', [1e9]], ['gas:first', [1e9]]]; expect(back(all)).toEqual(all); });
  it('fits however much there is', () => { const many = Array.from({ length: 200 }, (_, i): [string, number[]] => [`berry:-${100 + i}.5,-${200 + i}.5`, [1234.56]]), msgs = tookMsgs('a'.repeat(36), many); for (const m of msgs) expect(write(m).length).toBeLessThanOrEqual(LONGEST); expect(back(many)).toEqual(many); });
  it('is nothing if it is nonsense', () => { const m = read(JSON.stringify({ t: 'took', id: 'aaaa', k: [['<b>', 5], [7, 5], ['berry:1.0,2.0'], ['berry:1.0,2.0', 'x'], ['berry:1.0,2.0', null], ['berry:1.0,2.0', 1, 2, 3, 4, 5, 6], ['berry:1.0,2.0', 5]] })) as Extract<Msg, { t: 'took' }>; expect(m.k).toEqual([['berry:1.0,2.0', [5]]]); expect(read(JSON.stringify({ t: 'took', id: 'aaaa' }))).toBeNull(); });
  it('a tree that lies there is told with the way it fell and the wood still on it', () => { const p = { x: -12.34, z: 56.78 }, k = trunkKey(p); expect(trunkOf(k)).toEqual({ x: -12.3, z: 56.8 }); expect(trunkOf(treeKey(p))).toBeNull(); expect(felled([k])).toEqual([]); expect(back([[k, [2.5, 4, 3]]])).toEqual([[k, [2.5, 4, 3]]]); });
  it('is told once, also when it is written down anew without a change', () => { const all = new Map<string, number[]>(), s = new Same<number[]>(() => all, (k) => all.get(k), (k, v) => void all.set(k, v), equal); all.set('a', [5]); expect(s.changes()).toHaveLength(1); all.set('a', [5]); expect(s.changes()).toEqual([]); all.set('a', [6]); expect(s.changes()).toEqual([['a', [6]]]); expect(equal([{ id: 'beans', n: 1 }], [{ id: 'beans', n: 1 }])).toBe(true); });
});
