/** Boards over windows and doors get weak outside, by the days: how fast, what is left of them, what makes them good again, and that nothing comes back for free. */
import { describe, expect, it } from 'vitest';
import { BAD, DRY, FRESH, LEAST, ageing, comesOff, might, olderBy, sayBoards, stepOf } from '../src/life/boards';
import { read, wayMsgs, write, type Msg } from '../src/net/msg';
import { cross } from '../src/save/cross';
import { load, restore } from '../src/save/save';
import { shelfWith } from '../src/save/starts';
import { OPEN, PLOTS } from '../src/world/concrete';
import { nailUp } from '../src/world/boardsView';
import { doorsOf } from '../src/world/doors';
import { insideOf } from '../src/world/inside';
import { GATES } from '../src/world/places';
import { Kit } from '../src/world/kit';
import { Shared } from '../src/world/shared';
import { BOARD, COST, FULL, bang, holds, jobOf, jobsOf, keepWays, pry, refund, stand, waysOf, weakest, work, type Way } from '../src/world/ways';

const insides = OPEN.map((o) => insideOf(PLOTS[o.plot], o.plan, () => 0)), all = (kept = {}) => waysOf(insides, doorsOf(insides), kept), house = (n: number, old = 0) => { const s = insides.find((k) => k.plan === 'house')!, own = all().filter((w) => w.s === s); for (const w of own) { if (w.door) w.door.open = false; w.boards = n; w.old = n ? old : 0; } return own; };
const pane = (n = 1, old = 0) => { const w = house(n, old).find((k) => !k.door && !k.glass)!; return w; }, blows = (w: Way) => { let n = 0; const was = w.boards; while (w.boards === was && n < 99) { bang(w); n++; } return n; };

describe('how old boards are', () => {
  it('goes by the days, and by how wet it is: twice as wet, twice as fast', () => { expect(DRY).toBe(1); expect(olderBy(2, 3)).toBe(5); expect(olderBy(2, 3, 2)).toBe(8); expect(olderBy(2, 3, 0)).toBe(2); expect(olderBy(2, -5)).toBe(2); expect(olderBy(0, 1e6)).toBeLessThanOrEqual(99); });
  it('they are as good as new for the first days, clearly weaker after a week, bad after two, and never nothing', () => {
    for (const d of [0, 1, FRESH]) expect(might(d)).toBe(1); expect(might(7)).toBeLessThan(0.8); expect(might(7)).toBeGreaterThan(0.6); expect(might(BAD)).toBeCloseTo(LEAST); expect(BAD).toBe(14); expect(might(14)).toBeLessThan(0.45); expect(might(500)).toBe(LEAST); expect(LEAST).toBeGreaterThan(0.2);
    let was = 1; for (let d = 0; d < 20; d += 0.25) { expect(might(d)).toBeLessThanOrEqual(was); was = might(d); }
  });
  it('look it in four steps', () => { expect([0, 2.9, 3, 6.9, 7, 12.9, 13, 40].map(stepOf)).toEqual([0, 0, 1, 1, 2, 2, 3, 3]); expect(sayBoards(1)).toBe(''); expect(sayBoards(7)).toBe('The boards are weak'); expect(sayBoards(15)).toBe('The boards barely hold'); });
});
describe('weak boards', () => {
  it('take fewer blows: about 11 when new, 8 after a week, 4 after two', () => { expect([0, 7, 14].map((d) => blows(pane(1, d)))).toEqual([11, 8, 4]); });
  it('never fall off by themselves, however long you are away', () => { const w = pane(3); ageing([w], 400); expect(w.boards).toBe(3); expect(w.hurt).toBe(0); expect(holds(w)).toBeCloseTo(3 * LEAST * BOARD); const hit = pane(1); hit.hurt = 50; ageing([hit], 30); expect(hit.boards).toBe(1); expect(holds(hit)).toBeGreaterThan(0); expect(bang(hit)).toBe('board'); });
  it('are what the dead go for', () => { const own = house(2); const old = own.findLast((w) => !w.door && !w.glass)!; for (const w of own) w.glass = false; old.old = 14; expect(weakest(own, stand(own[0], true), () => 0)).toBe(old); });
  it('do not make the door behind them weaker', () => { const d = house(1, 14).find((w) => w.door)!, n = house(1).find((w) => w.door)!; let a = 0, b = 0; while (!d.door!.broken) { bang(d); a++; } while (!n.door!.broken) { bang(n); b++; } expect(a).toBe(b); });
  it('are drawn as old as they are, always the same way, and never by leaving any out', () => { const drawn = (old: number) => { const k = new Kit(); for (const w of house(3, old)) nailUp(k, w); return k.triangles; }, at = [0, 4, 8, 15].map(drawn); expect(at[0]).toBeGreaterThan(0); for (let i = 1; i < 4; i++) expect(at[i]).toBeGreaterThan(at[i - 1]); expect(at[3]).toBeLessThan(at[0] * 2.5); expect(drawn(15)).toBe(at[3]); });
  it('tell which of them look different now, so only those are drawn again', () => { const own = house(1); expect(ageing(own, 2)).toEqual([]); expect(ageing(own, 1.5)).toHaveLength(own.length); expect(ageing(own, 0.1)).toEqual([]); const bare = house(0); ageing(bare, 9); expect(bare.every((w) => w.old === 0)).toBe(true); });
});
describe('a plank and nails', () => {
  it('make them good again', () => { const w = pane(FULL, 15); expect(jobOf(w)).toBe('patch'); expect(COST.patch.plank).toBe(1); expect(COST.patch.nails).toBeLessThanOrEqual(4); work(w, 'patch'); expect(w.old).toBe(0); expect(w.boards).toBe(FULL); expect(holds(w)).toBe(FULL * BOARD); expect(jobOf(w)).toBeNull(); });
  it('are not asked for while the boards are sound, and come before another board', () => { expect(jobsOf(pane(FULL, 5))).toEqual([]); expect(jobsOf(pane(2, 5))).toEqual(['board']); expect(jobsOf(pane(2, 9))).toEqual(['patch', 'board']); const w = pane(2, 9); w.hurt = 5; expect(jobsOf(w)).toEqual(['patch', 'mend']); });
  it('are what they cost when they were hit too: more than mending, and never nothing', () => { const w = pane(1, 15); w.hurt = 10; work(w, 'patch'); expect(w.hurt).toBe(0); for (const c of Object.values(COST)) expect(c.plank + c.nails).toBeGreaterThan(0); expect(COST.patch.nails).toBeGreaterThan(COST.mend.nails); });
  it('another board next to old ones does not make those new', () => { const w = pane(2, 12); work(w, 'board'); expect(w.boards).toBe(3); expect(w.old).toBeCloseTo(8); });
});
describe('nothing comes back for free', () => {
  it('what you get for a board is never more than what is left of it', () => {
    for (let d = 0; d < 20; d += 0.5) for (const hurt of [0, 1, 10, 30, 59]) { const w = pane(1, d); w.hurt = Math.min(hurt, might(d) * BOARD); const share = Math.max(0, might(d) - w.hurt / BOARD), got = refund(w); expect(got.plank / COST.board.plank, `${d} ${hurt}`).toBeLessThanOrEqual(share + 1e-9); expect(got.nails / COST.board.nails, `${d} ${hurt}`).toBeLessThanOrEqual(share + 1e-9); }
  });
  it('a sound board is still the plank and a nail', () => { expect(comesOff(0, 0)).toEqual({ plank: 1, nails: 1 }); expect(comesOff(FRESH, 0)).toEqual({ plank: 1, nails: 1 }); expect(comesOff(8, 0)).toEqual({ plank: 0, nails: 1 }); expect(comesOff(15, 0)).toEqual({ plank: 0, nails: 0 }); });
  it('a door that was beaten on is not mended by taking a board off it', () => { const d = house(2).find((w) => w.door)!; d.hurt = 70; expect(refund(d)).toEqual({ plank: 1, nails: 1 }); pry(d); expect(d.hurt).toBe(70); const w = pane(2); w.hurt = 40; expect(refund(w).plank).toBe(0); pry(w); expect(w.hurt).toBe(0); });
  it('taking old boards off and nailing them up again costs more than patching them', () => {
    const w = pane(FULL, 15); let plank = 0, nails = 0; while (w.boards) { const got = refund(w); pry(w); plank -= got.plank; nails -= got.nails; } expect(w.old).toBe(0); for (let i = 0; i < FULL; i++) { work(w, 'board'); plank += COST.board.plank; nails += COST.board.nails; }
    expect(plank).toBeGreaterThan(COST.patch.plank); expect(nails).toBeGreaterThan(COST.patch.nails);
  });
  it('a whole house after two weeks away is a few planks, not a new house', () => {
    const own = house(FULL); ageing(own, 14); let plank = 0, nails = 0; for (const w of own) for (let j = jobOf(w); j; j = jobOf(w)) { plank += COST[j].plank; nails += COST[j].nails; work(w, j); }
    const anew = { plank: own.length * FULL * COST.board.plank, nails: own.length * FULL * COST.board.nails }; expect(plank).toBeGreaterThanOrEqual(6); expect(plank).toBeLessThanOrEqual(12); expect(nails).toBeLessThanOrEqual(36); expect(plank / anew.plank).toBeLessThan(0.4); expect(nails / anew.nails).toBeLessThan(0.55); expect(own.every((w) => holds(w) >= FULL * BOARD)).toBe(true);
  });
});
describe('kept and shared', () => {
  it('a save has it, and one from before counts as new from the day it is loaded', () => {
    const w = pane(2, 8.123456), kept = JSON.parse(JSON.stringify(keepWays([w]))), again = all(kept).find((k) => k.key === w.key)!; expect(again.old).toBeCloseTo(8.12, 1); delete kept[w.key].old; expect(all(kept).find((k) => k.key === w.key)!.old).toBe(0);
    const s = restore({ v: 1, hours: 400, home: { x: 1, z: 2, yaw: 0 }, ways: { a: { boards: 3, hurt: 0, glass: false, broken: false }, b: { boards: 3, hurt: 0, glass: false, broken: false, old: 6.5 }, c: { boards: 3, old: 'x' }, d: { boards: 0, old: 9 }, e: { boards: 1, old: 1e9 } } })!; expect(s.ways.a.old ?? 0).toBe(0); expect(s.ways.b.old).toBe(6.5); expect(s.ways.c.old ?? 0).toBe(0); expect(s.ways.d.old ?? 0).toBe(0); expect(s.ways.e.old).toBeLessThanOrEqual(99);
  });
  it('goes on in the place you left, for as long as you were gone', () => {
    const s = restore({ v: 1, hours: 100, home: { x: 1, z: 2, yaw: 0 }, ways: { a: { boards: 3, hurt: 0, glass: false, broken: false, old: 2 }, b: { boards: 0, hurt: 0, glass: false, broken: false } } })!, gone = cross(s, GATES.concrete[0], null, null), back = cross({ ...gone, hours: 100 + 24 * 10 }, GATES.rockport[0], null, null); expect(back.ways.a.old).toBeCloseTo(12); expect(back.ways.b.old ?? 0).toBe(0); expect(gone.ways).toEqual({});
  });
  it('the other player has the same boards: when they come, and when one of you patches them', () => {
    const over = (from: Shared, to: Shared, news = from.changes()) => wayMsgs('aaaa', news).flatMap((m) => to.hear((read(write(m)) as Extract<Msg, { t: 'way' }>).w)), pair = () => [0, 1].map(() => [pane(0), pane(0)].slice(0, 1)), [a, b] = pair(), A = new Shared(a), B = new Shared(b);
    work(a[0], 'board'); ageing(a, 9); over(A, B); expect(b[0].old).toBeCloseTo(9); ageing(a, 0.3); expect(A.changes()).toEqual([]); // the days go by for both: that is not told
    ageing(b, 0.3); work(b[0], 'patch'); const [k] = over(B, A); expect(a[0].old).toBe(0); expect(k.was.old).toBeGreaterThan(8); expect(A.changes()).toEqual([]);
    ageing(a, 5); expect(over(A, B)).toHaveLength(1); expect(b[0].old).toBeCloseTo(5); expect(B.changes()).toEqual([]); // one of you slept, the other one did not
  });
  it('a row from before there was an age still reads, as new boards', () => { const m = read(JSON.stringify({ t: 'way', id: 'aaaa', w: [['1.0,2.0', 2, 5, 0], ['1.0,2.0', 2, 5, 0, 7.5], ['1.0,2.0', 2, 5, 0, 'x'], ['1.0,2.0', 2, 5, 0, 1e9]] })) as Extract<Msg, { t: 'way' }>; expect(m.w.map((w) => w.old ?? 0)).toEqual([0, 7.5, 0, 99]); });
  it('the start with a base shows it off: old boards on every way in, some of them a week old', () => { const { ways, homes } = load(shelfWith('base'))!, steps = Object.values(ways).map((w) => stepOf(w.old ?? 0)); expect(steps.every((k) => k > 1)).toBe(true); expect(new Set(steps).size).toBe(2); const [own] = Object.values(homes), has = (id: string) => own.find((k) => k.id === id)?.n ?? 0; expect(has('plank')).toBeGreaterThanOrEqual(steps.length * COST.patch.plank); expect(has('nails')).toBeGreaterThanOrEqual(steps.length * COST.patch.nails); });
});
