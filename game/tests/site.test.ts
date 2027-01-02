import { describe, expect, it } from 'vitest';
import { bladeIn, carve, cutSecs, cutsOf } from '../src/animals/cutting';
import { CUTTING, HELPS } from '../src/camp/numbers';
import { SITE_IDS, asThing, fits, gets, inWords, isFull, merged, missing, needsOfSite, partsIn, siteOf, stillNeeds, throwIn, workAt, type Site } from '../src/camp/site';
import { Pack } from '../src/loot/loot';
import { leftOf } from '../src/save/cross';
import { restore } from '../src/save/save';
import { found, nameOf, restOf } from '../src/world/placed';

const tent = (): Site => ({ id: 'tent', x: 3, y: 1, z: 4, yaw: 0.5, has: {} });
const pack = (...all: [Parameters<Pack['add']>[0]['id'], number][]) => { const p = new Pack(30); for (const [id, n] of all) p.add({ id, n }); return p; };

describe('something you marked out', () => {
  it('takes what each of you carries, no more than it needs, until all of it is there', () => {
    const s = tent(), you = pack(['branch', 7], ['tarp', 1], ['plank', 5]), them = pack(['branch', 8], ['rope', 1], ['tarp', 1]);
    expect(inWords(throwIn(s, [you]))).toBe('7 branches and 1 tarp'); expect(you.count('branch')).toBe(0); expect(you.count('plank')).toBe(5); expect(isFull(s)).toBe(false);
    throwIn(s, [them]); expect(them.count('branch')).toBe(5); expect(missing(s)).toEqual({ rope: 3 }); expect(stillNeeds(s)).toBe('still needs 3 ropes'); expect(fits(s, [you, them])).toEqual([]);
    throwIn(s, [pack(['rope', 9])]); expect(isFull(s)).toBe(true); expect(Object.fromEntries(partsIn(s).map((q) => [q.id, q.n]))).toEqual(needsOfSite('tent'));
  });
  it('is there again after a save, in the other town and for the other player, and nonsense is not', () => {
    const s = { ...tent(), has: { branch: 4, rope: 1 } }; expect(siteOf(JSON.parse(JSON.stringify(s)))).toEqual(s); expect(siteOf({ ...s, id: 'moon' })).toBeNull(); expect(siteOf({ ...s, has: { branch: 99, beans: 3 } })!.has).toEqual({ branch: 10 });
    const kept = restore({ hours: 30, home: { x: 1, z: 2 }, sites: [s, null, { id: 'x' }] })!; expect(kept.sites).toEqual([s]); expect(leftOf(kept, null).sites).toEqual([s]); expect(restore({ hours: 30, home: { x: 1, z: 2 } })!.sites).toBeUndefined();
    const rows = [...restOf({ things: [], boxes: [], rolls: [], fires: [], beds: [], gen: null, sites: [s] })]; expect(rows.length).toBe(1); expect(rows[0][0]).toBe(nameOf.site(s)); expect(found(rows[0][0], JSON.parse(JSON.stringify(rows[0][1])))).toEqual({ is: 'site', s });
  });
  it('loses nothing when both put something in at once', () => { const mine = { ...tent(), has: { branch: 4 } }, theirs = { ...tent(), has: { rope: 2, branch: 1 } }; merged(mine, theirs); expect(mine.has).toEqual({ branch: 4, rope: 2 }); });
  it('has a place to stand beside it for everything you can mark out', () => { for (const id of SITE_IDS) { const s = { ...tent(), id }; expect(workAt(s)).toBeGreaterThan(0.5); expect(workAt(s)).toBeLessThan(3); expect(asThing(s).id).toBe(id); } });
});
describe('what a companion gets for it', () => {
  const none = () => 0;
  it('is branches, logs and stones for the thing itself, and fiber and logs for what you still have to make', () => {
    expect(gets({ branch: 4, tarp: 1 }, none, none)).toEqual([{ id: 'branch', task: 'wood', brings: false }]); expect(gets({ branch: 4 }, (id) => (id === 'branch' ? 4 : 0), none)).toEqual([]);
    expect(gets({ rope: 2 }, none, none)).toEqual([{ id: 'fiber', task: 'fiber', brings: true }]); expect(gets({ rope: 2 }, none, (id) => (id === 'fiber' ? 6 : 0))).toEqual([]); expect(gets({ rope: 2 }, none, (id) => (id === 'rope' ? 2 : 0))).toEqual([]);
    expect(gets({ plank: 60 }, none, (id) => (id === 'log' ? HELPS.logs : 0))).toEqual([]); expect(gets({ nails: 9, cloth: 2 }, none, none)).toEqual([]); expect(gets({ log: 4 }, none, none)).toEqual([{ id: 'log', task: 'logs', brings: false }]);
  });
});
describe('cutting up an animal', () => {
  it('gives meat, a hide and bones, and a better blade is quicker and gets you more', () => {
    const steaks = (b: Parameters<typeof cutsOf>[1]) => cutsOf('deer', b).find((s) => s.id === 'raw')!.n;
    expect(cutsOf('deer', 'hunting')).toEqual([{ id: 'leg', n: 2 }, { id: 'ribs', n: 2 }, { id: 'raw', n: 2 }, { id: 'hide', n: 1 }, { id: 'bones', n: 3 }, { id: 'fat', n: 1 }]); expect(['boar', 'bear'].map((k) => cutsOf(k as 'boar' | 'bear', 'knife').find((s) => s.id === 'fat')?.n)).toEqual([2, 5]); expect(cutsOf('rabbit', 'hunting')).toEqual([{ id: 'rabbit', n: 1 }, { id: 'pelt', n: 1 }, { id: 'bones', n: 1 }]);
    expect(cutsOf('deer', 'hunting', true).at(-1)).toEqual({ id: 'antlers', n: 1 }); expect(cutsOf('boar', 'hunting', true)[0].id).toBe('raw');
    expect(steaks('knife')).toBeGreaterThan(2); expect(cutSecs('deer', 'knife')).toBeLessThan(cutSecs('deer', 'hunting')); expect(steaks('stone')).toBe(1); expect(cutSecs('deer', 'hunting')).toBe(CUTTING.takes.deer);
  });
  it('uses the best blade you have, and what does not fit is not lost', () => {
    expect(bladeIn(pack(['hunting', 1], ['knife', 1], ['hatchet', 1]))).toBe('knife'); expect(bladeIn(pack(['pickaxe', 1]))).toBeNull();
    const p = new Pack(2); p.add({ id: 'hunting', n: 1 }); const over: string[] = []; expect(carve('deer', p, (s) => over.push(...s.map((q) => q.id))).length).toBe(6); expect(p.count('leg')).toBe(2); expect(over).toEqual(['ribs', 'raw', 'hide', 'bones', 'fat']);
  });
});
