import { describe, expect, it } from 'vitest';
import { cast } from '../src/gun/cast';
import { Raid, isBig, nightOf, sizeOf, until, warning } from '../src/life/raid';
import { Pack } from '../src/loot/loot';
import { OPEN, PLOTS } from '../src/world/concrete';
import { doorsOf } from '../src/world/doors';
import { insideOf } from '../src/world/inside';
import { BEAT, BOARD, COST, DOOR, FULL, bang, boardsOf, gapes, holds, housed, jobOf, keepWays, meets, pry, risk, round, solidsOf, stand, tooClose, wayBy, waysOf, weakest, work, type Way } from '../src/world/ways';

const insides = OPEN.map((o) => insideOf(PLOTS[o.plot], o.plan, () => 0)), fresh = () => { const doors = doorsOf(insides); return waysOf(insides, doors); }, none = () => 0;
const of = (all: Way[], k = 1) => all.filter((w) => w.s === insides[k]);
const blows = (w: Way, until: () => boolean) => { let n = 0; while (!until() && n < 500) { bang(w); n++; } return n; };

describe('the ways in', () => {
  it('are every door and every low window, each with a name of its own, two more in a deep house, and two windows of a house are broken', () => {
    const all = fresh(); expect(new Set(all.map((w) => w.key)).size).toBe(all.length);
    for (const s of insides) { const own = all.filter((w) => w.s === s); expect(own.filter((w) => w.door)).toHaveLength(2); if (s.plan === 'house') { expect(own).toHaveLength(s.zones!.length > 4 ? 10 : 8); expect(own.filter((w) => !w.door && !w.glass)).toHaveLength(2); } }
  });
  it('go door or glass first, then board by board: about 20 s for a door and 12 for a board', () => {
    const all = of(fresh()), d = all.find((w) => w.door && !w.door.open)!, g = all.find((w) => w.glass)!;
    work(d, 'board'); expect(d.boards).toBe(1);
    const n = blows(d, () => !!d.door!.broken); expect(n * BEAT).toBeGreaterThan(18); expect(n * BEAT).toBeLessThan(22); expect(gapes(d)).toBe(false);
    const m = blows(d, () => gapes(d)); expect(m * BEAT).toBeGreaterThan(11); expect(m * BEAT).toBeLessThan(14); expect(bang(d)).toBeNull();
    work(g, 'board'); expect(bang(g)).toBe('glass'); expect(gapes(g)).toBe(false); expect(holds(g)).toBe(BOARD);
  });
  it('are mended, hung and boarded in that order, and a board comes off again', () => {
    const d = of(fresh()).find((w) => w.door)!; d.door!.open = true; expect(jobOf(d)).toBeNull(); d.door!.open = false; expect(jobOf(d)).toBe('board');
    bang(d); expect(jobOf(d)).toBe('mend'); work(d, 'mend'); blows(d, () => !!d.door!.broken); expect(jobOf(d)).toBe('door'); work(d, 'door'); expect(gapes(d)).toBe(false); expect(holds(d)).toBe(DOOR);
    for (let i = 0; i < FULL; i++) work(d, 'board'); expect(jobOf(d)).toBeNull(); expect(pry(d)).toBe(true); expect(d.boards).toBe(FULL - 1);
  });
  it('leave a gap at your eyes until the third board, and then let nothing through', () => {
    const w = of(fresh()).find((k) => !k.door)!, y = (boardsOf({ ...w, boards: 2 })[0][1] + boardsOf({ ...w, boards: 2 })[1][0]) / 2 + w.s.floor, a = stand(w, true), b = stand(w, false), L = Math.hypot(b.x - a.x, b.z - a.z), d = { x: (b.x - a.x) / L, y: 0, z: (b.z - a.z) / L };
    const hit = (n: number, at: number) => cast({ ...a, y: at }, d, 2, { solids: solidsOf({ ...w, boards: n }), heightAt: () => -Infinity, trunksNear: () => [] });
    expect(hit(0, y)).toBeNull(); expect(hit(2, y)).toBeNull(); expect(hit(3, y)?.what).toBe('wood'); expect(hit(1, w.s.floor + w.hole.y0 + 0.1)?.what).toBe('wood');
    expect(meets(w, { ...a, y }, d)).toBeLessThan(1); expect(meets(w, { ...a, y }, { x: -d.x, y: 0, z: -d.z })).toBe(Infinity); expect(wayBy(of(fresh()), { ...b, y }, { x: -d.x, y: 0, z: -d.z })?.key).toBe(w.key);
  });
  it('have room to stand on both sides, outside and in', () => { for (const w of fresh()) { const y = w.s.floor + 0.5; expect(housed(insides, { ...stand(w, true), y })).toBeNull(); expect(housed(insides, { ...stand(w, false), y })).toBe(w.s); } });
  it('are kept in a save', () => { const all = fresh(), w = all.find((k) => k.door)!; w.boards = 2; w.hurt = 7; w.door!.broken = true; const doors = doorsOf(insides), again = waysOf(insides, doors, JSON.parse(JSON.stringify(keepWays(all)))).find((k) => k.key === w.key)!; expect(again.boards).toBe(2); expect(again.hurt).toBe(7); expect(again.door!.open && again.door!.broken).toBe(true); });
});

describe('where the dead go', () => {
  it('take a hole before anything else, then the weakest, and no more than two at a shut one', () => {
    const all = of(fresh()); for (const w of all) { if (w.door) w.door.open = false; w.glass = !w.door; w.boards = w.door ? 0 : 1; }
    const from = stand(all[0], true), hole = all.findLast((w) => !w.door)!; hole.glass = false; hole.boards = 0;
    expect(weakest(all, from, none)).toBe(hole); expect(weakest(all, from, (w) => (w === hole ? 5 : 0))).toBe(hole); expect(weakest(all, from, () => 2)).toBe(hole); expect(weakest(all, from, (w) => (w === hole ? Infinity : 0))).not.toBe(hole);
    work(hole, 'board'); for (const w of all) if (w.door) w.boards = 3; const next = weakest(all, from, none)!; expect(next.door).toBeNull(); expect(weakest(all, from, () => 2)).toBeNull();
  });
  it('walk round the house and never through it', () => {
    for (const s of insides) for (const w of of(fresh(), insides.indexOf(s))) for (const v of of(fresh(), insides.indexOf(s))) {
      let p = stand(v, true); const to = stand(w, true);
      for (let i = 0; i < 600 && Math.hypot(p.x - to.x, p.z - to.z) > 0.2; i++) { const t = round(s, p, to), L = Math.hypot(t.x - p.x, t.z - p.z) || 1, k = Math.min(0.2, L); p = { x: p.x + ((t.x - p.x) / L) * k, z: p.z + ((t.z - p.z) / L) * k }; expect(housed([s], { ...p, y: s.floor + 0.5 })).toBeNull(); }
      expect(Math.hypot(p.x - to.x, p.z - to.z)).toBeLessThan(0.3);
    }
  });
});

describe('sleeping', () => {
  it('is safer the better the house is shut, and worse every night', () => {
    const all = of(fresh()); for (const w of all) if (w.door) w.door.open = true; expect(risk(all, 1)).toBe(1);
    expect(tooClose(20, false, false)).toBe(true); expect(tooClose(20, false, true)).toBe(false); expect(tooClose(6, false, true)).toBe(true); // one who wanders by, outside and behind shut doors
    expect(tooClose(30, true, true)).toBe(true); expect(tooClose(60, true, false)).toBe(false); // one who is after you
    for (const w of all) if (w.door) w.door.open = false; expect(risk(all, 1)).toBe(0.5);
    for (const w of all) if (w.door || !w.glass) w.boards = 1; expect(risk(all, 1)).toBe(0.2);
    for (const w of all) w.boards = 1; expect(risk(all, 1)).toBe(0.05); expect(risk(all, 4)).toBeGreaterThan(risk(all, 1)); expect(risk(null, 1)).toBe(0.5); expect(risk(null, 99)).toBeLessThan(1);
  });
});

describe('the big night', () => {
  it('is every fifth, counted by when the night began, and grows', () => {
    expect(nightOf(8)).toBe(1); expect(nightOf(24 + 2)).toBe(1); expect(nightOf(24 + 5)).toBe(2); expect([1, 4, 5, 6, 10].map(isBig)).toEqual([false, false, true, false, true]); expect([0, 1, 2].map(sizeOf)).toEqual([14, 18, 22]); expect(until(5)).toBe(0); expect(until(3)).toBe(2); expect(warning(4)).toContain('tomorrow'); expect(warning(2)).toBe('');
  });
  it('starts at nightfall, ends when the last one falls, and does not come back that night', () => {
    const r = new Raid(), dusk = 4 * 24 + 20.5; expect(r.update(dusk - 1, 5)).toBeNull(); expect(r.waits(dusk - 1)).toBe(true); expect(r.update(dusk + 0.1, 5)).toBe('starts'); expect(r.coming).toBe(sizeOf(0) - 5);
    r.coming = 0; expect(r.update(dusk + 1, 3)).toBeNull(); expect(r.update(dusk + 2, 0)).toBe('cleared'); expect(r.update(dusk + 3, 0)).toBeNull(); expect(r.waits(dusk + 3)).toBe(false); expect(r.stood).toBe(5);
  });
  it('ends at dawn if you only lasted it out', () => { const r = new Raid(); r.update(4 * 24 + 23, 0); expect(r.update(5 * 24 + 4, 9)).toBeNull(); expect(r.update(5 * 24 + 5, 9)).toBe('dawn'); expect(r.on).toBe(false); });
  it('gets bigger only when you clear one, not when you last until dawn', () => {
    const r = new Raid(), dusk = (n: number) => (n - 1) * 24 + 21; r.update(dusk(5), 0); r.update(5 * 24 + 5, 9); expect(r.tier).toBe(0); r.update(dusk(10), 0); expect(r.coming).toBe(14);
    r.came(14); expect(r.update(dusk(10) + 1, 0)).toBe('cleared'); expect(r.tier).toBe(1); r.update(dusk(15), 0); expect(r.coming).toBe(18);
  });
  it('is not cleared by running away: whoever lost you is still to come', () => {
    const r = new Raid(); r.update(4 * 24 + 21, 0); for (let i = 0; i < 14; i++) { r.came(); r.lost(); } expect(r.update(4 * 24 + 22, 0)).toBeNull(); expect(r.coming).toBe(14);
    r.came(14); r.lost(2); expect(r.update(4 * 24 + 22, 0)).toBeNull(); r.came(2); expect(r.update(4 * 24 + 22, 0)).toBe('cleared'); r.lost(); expect(r.coming).toBe(0);
  });
});

it('boards and nails are paid for all at once or not at all', () => { const p = new Pack(); p.add({ id: 'plank', n: 1 }); p.add({ id: 'nails', n: 50 }); expect(p.stacks).toHaveLength(2); expect(p.spend('plank', COST.door.plank)).toBe(false); expect(p.count('plank')).toBe(1); expect(p.spend('nails', 2)).toBe(true); expect(p.count('nails')).toBe(48); });
