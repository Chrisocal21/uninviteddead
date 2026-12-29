import { describe, expect, it } from 'vitest';
import { cabin } from '../src/build/house';
import { COSTS, STOREY, at, into, pack, unpack, type Piece } from '../src/build/pieces';
import { STRENGTH, doorBetween, flight, mend, mends, panes, refund, siegeOf, strike } from '../src/build/siege';
import { standOf } from '../src/build/stand';
import { Route } from '../src/zombie/route';
import { BLOW, choose, gapes, risk, stand } from '../src/world/ways';

const flat = () => 0, base = (floor = 0.2) => { const all = cabin({ x: 0, z: 0 }, 0, floor, 2, 2, { wall: [1, 0], roof: 5, floor: 0 }); for (const p of all) p.open = false; return all; }, none = () => 0, IN = { x: 0, y: 0.7, z: 0 };
const pound = (p: Piece, all: Piece[]) => { for (let n = 1; n < 999; n++) { const r = strike(p, all); if (r.gave && r.gave !== 'glass') return { ...r, n }; } throw new Error('never'); };

describe('the rooms of a base', () => {
  it('are one inside its walls, and the open is none', () => { const s = siegeOf(base(), flat), r = s.roomAt(IN)!; expect(r.cells).toHaveLength(4); expect(s.roomAt({ x: 9, y: 0.5, z: 0 })).toBeNull(); expect(s.gates).toHaveLength(8); expect(s.gates.every((g) => (g.inner === r) !== (g.outer === r) && (g.inner === null) !== (g.outer === null))).toBe(true); });
  it('are two with a wall across, and the way in counts both', () => {
    const all = base(), f = all.filter((p) => p.kind === 'foundation'); // a wall between the front and back pairs
    for (const c of f.filter((p) => p.z > 0)) all.push({ ...f[0], kind: 'wall', x: c.x, z: 0, y: 0.2, yaw: 0, w: 3, d: 0.22 });
    const s = siegeOf(all, flat), a = s.roomAt({ x: 1, y: 0.7, z: 2 })!, b = s.roomAt({ x: 1, y: 0.7, z: -2 })!; expect(a).not.toBe(b); expect(a.cells).toHaveLength(2);
    expect(s.ways(null, a).every((c) => c.more >= 0)).toBe(true); const through = s.ways(null, a).find((c) => (c.out ? c.way.inner : c.way.outer) === b)!; expect(through.more).toBeGreaterThan(1000); expect(s.ways(a, b)).not.toHaveLength(0);
  });
});
describe('the dead and a base', () => {
  it('take an open door first, then glass, then what is weakest', () => {
    const all = base(), door = all.find((p) => p.kind === 'door')!, from = { x: 0, z: 12 }, go = () => { const s = siegeOf(all, flat); return choose(s.ways(null, s.roomAt(IN)), from, none)!; };
    door.open = true; expect(go().way.piece).toBe(door); expect(gapes(go().way)).toBe(true); door.open = false;
    if (all.some((p) => p.kind === 'window')) expect((go().way.piece as Piece).kind).toBe('window');
    for (const p of all) if (p.kind === 'window') p.kind = 'wall'; expect((go().way.piece as Piece).kind).toBe('door');
  });
  it('stand outside to hit it from outside, and inside from inside', () => { const all = base(), s = siegeOf(all, flat), r = s.roomAt(IN)!; for (const c of s.ways(null, r)) { const p = stand(c.way, c.out); expect(Math.max(Math.abs(p.x), Math.abs(p.z))).toBeGreaterThan(3.4); } for (const c of s.ways(r, null)) { const p = stand(c.way, c.out); expect(Math.max(Math.abs(p.x), Math.abs(p.z))).toBeLessThan(2.6); } });
  it('climb in at a window or a gap over a step, and go for what it stands on when it is too high', () => {
    const all = base(0.8), s = siegeOf(all, flat), w = s.gates.find((g) => g.piece?.kind === 'window'); if (w) { expect(w.climb).toBe(true); expect(w.shut).toBe(false); }
    const i = all.findIndex((p) => p.kind === 'wall' || p.kind === 'window'); all.splice(i, 1); const gap = siegeOf(all, flat).gates.find((g) => !g.piece)!; expect(gapes(gap)).toBe(true); expect(gap.climb).toBe(true);
    const high = siegeOf(base(2.6), flat); expect(high.gates.some((g) => g.piece?.kind === 'foundation')).toBe(true); expect(high.gates.every((g) => g.piece?.kind === 'foundation' || g.piece?.kind === 'door')).toBe(true);
  });
  it('break the glass at once, a door before a wall, and bring down what stood on it', () => {
    const all = base(), door = all.find((p) => p.kind === 'door')!, wall = all.find((p) => p.kind === 'wall' || p.kind === 'window')!; if (wall.kind === 'window') wall.kind = 'wall';
    const d = pound(door, all); expect(d.gave).toBe('door'); expect(door.gone && door.open).toBe(true); expect(d.down).toHaveLength(0); expect(d.n).toBe(Math.ceil(STRENGTH.door! / BLOW));
    const w = pound(wall, all); expect(w.gave).toBe('wall'); expect(w.down[0]).toBe(wall); expect(w.n).toBeGreaterThan(d.n);
    const f = all.find((p) => p.kind === 'foundation')!, one = [f, { ...wall, x: 99, z: 99 }, { ...f, kind: 'wall' as const, ...at(f, 0, 1.5), y: f.y, w: 3, d: 0.22 }]; expect(pound(f, one).down).toHaveLength(3);
  });
  it('never bring down the walls of the town', () => { const all = base(), wall = all.find((p) => p.kind !== 'foundation' && p.kind !== 'door' && p.kind !== 'window')!; for (const p of all) p.town = true; for (let i = 0; i < 300; i++) expect(strike(wall, all).gave).toBeNull(); const s = siegeOf(all, flat); expect(s.ways(null, s.roomAt(IN)).some((c) => (c.way.piece as Piece).kind === 'wall')).toBe(false); expect(s.props(s.roomAt(IN)!)).toHaveLength(0); });
  it('find their way round it on foot', () => {
    const all = base(), st = standOf(all, flat), blocked = (x: number, z: number) => st.push(x, z, 0.32, Math.max(0, st.floorAt(x, z))) !== null, r = new Route(blocked), way = r.path({ x: 0, z: 8 }, { x: 0, z: -4.2 })!;
    expect(way.length).toBeGreaterThan(10); for (const p of way) expect(Math.abs(p.x) < 2.9 && Math.abs(p.z) < 2.9).toBe(false); expect(r.path({ x: 0, z: 8 }, { x: 0, z: 0.5 }, 3000)).toBeNull();
  });
  it('take the stairs after you, up and down', () => {
    const all = cabin({ x: 0, z: 0 }, 0.4, 0.2, 3, 3, { wall: [1, 0], roof: 5, floor: 0 }, 2), st = all.find((p) => p.kind === 'stairs')!, foot = at(st, 0, st.d / 2 + 0.9), top = at(st, 0, -st.d / 2 - 0.5);
    let p = { ...foot, y: 0.2 }; const you = { ...top, y: 0.2 + STOREY }; for (let i = 0; i < 80; i++) { const to = flight(all, p, you); if (!to) break; const L = Math.hypot(to.x - p.x, to.z - p.z) || 1, x = p.x + ((to.x - p.x) / L) * 0.1, z = p.z + ((to.z - p.z) / L) * 0.1, v = into(st, x, z).v; p = { x, z, y: 0.2 + STOREY * Math.max(0, Math.min(1, 0.5 - v / st.d)) }; }
    expect(p.y).toBeGreaterThan(0.2 + STOREY - 0.35); expect(flight(all, { ...foot, y: 0.2 }, { x: 9, y: 0.2, z: 9 })).toBeNull(); expect(flight(all, { ...top, y: 0.2 + STOREY }, { ...foot, y: 0.2 })).not.toBeNull();
  });
});
describe('mending and taking down', () => {
  it('costs more the worse it is, and makes it whole', () => { const w = base().find((p) => p.kind === 'wall' || p.kind === 'window')!; w.kind = 'wall'; expect(mends(w)).toBeNull(); w.hurt = 30; expect(mends(w)).toEqual({ plank: 0, nails: 1 }); w.hurt = 280; expect(mends(w)).toEqual({ plank: 1, nails: 2 }); mend(w); expect(mends(w)).toBeNull(); });
  it('never costs more than taking it down and putting up a new one', () => {
    for (const kind of ['wall', 'window', 'door', 'foundation'] as const) for (const gone of kind === 'window' || kind === 'door' ? [false, true] : [false]) for (let k = 0; k < 20; k++) {
      const p = { ...base()[0], kind, hurt: (STRENGTH[kind]! * k) / 20, ...(gone ? { gone } : {}) }, back = refund(p), m = mends(p) ?? { plank: 0, nails: 0 };
      expect(COSTS[kind].plank - back.plank).toBeGreaterThanOrEqual(m.plank); expect(COSTS[kind].nails - back.nails).toBeGreaterThanOrEqual(m.nails); expect(back.plank).toBeGreaterThanOrEqual(0); if (!k && !gone) expect(back).toEqual(COSTS[kind]);
    }
    expect(refund({ ...base()[0], kind: 'window', gone: true })).toEqual({ plank: 1, nails: 3 });
  });
  it('gives back no more than what is left of it', () => { const w = base().find((p) => p.kind === 'door')!; expect(refund(w)).toEqual({ plank: 3, nails: 5 }); w.hurt = 80; expect(refund(w)).toEqual({ plank: 1, nails: 2 }); w.gone = true; expect(refund(w)).toEqual({ plank: 0, nails: 0 }); mend(w); expect(w.gone).toBeUndefined(); });
  it('is kept in a save, and old saves have none', () => { const all = base(); all[5].hurt = 40; all[6].gone = true; const back = unpack(JSON.parse(JSON.stringify(pack(all)))); expect(back[5].hurt).toBe(40); expect(back[6].gone).toBe(true); expect(back[4].hurt).toBeUndefined(); expect(unpack(pack(all).map((r) => r.slice(0, 11)))[5].hurt).toBeUndefined(); });
});
describe('living in it', () => {
  it('is safer to sleep in shut up than out in the open, and worst with the door open', () => {
    const all = base(), keeps = () => { const s = siegeOf(all, flat); return s.keeps(s.roomAt(IN)!); }, door = all.find((p) => p.kind === 'door')!;
    door.open = true; expect(keeps()).toBe('door'); door.open = false; const now = keeps(); expect(['glass', 'shut']).toContain(now); expect(risk(null, 1, false, now)).toBeLessThan(risk(null, 1)); expect(risk(null, 1, false, 'door')).toBe(1); expect(risk(null, 1, false, 'open')).toBe(risk(null, 1));
    all.splice(all.findIndex((p) => p.kind === 'wall' || p.kind === 'window'), 1); expect(keeps()).toBe('open');
  });
  it('lets your companion through its shut doors', () => { const all = base(), d = all.find((p) => p.kind === 'door')!, out = at(d, 0, 4), within = at(d, 0, -2), b = doorBetween(all, out, within, () => true)!; expect(b.piece).toBe(d); expect(b.side(out)).toBeGreaterThan(0); expect(b.side(within)).toBeLessThan(0); expect(doorBetween(all, out, at(d, 1, 5), () => true)).toBeNull(); d.open = true; expect(doorBetween(all, out, within, () => true)).toBeNull(); });
});
describe('an open way in', () => {
  it('always wins, however many are at it, unless it cannot be got to', () => {
    const all = base(), win = all.find((p) => p.kind === 'window')!; win.gone = true; const s = siegeOf(all, flat), ways = s.ways(null, s.roomAt(IN)), pick = (n: number) => choose(ways, { x: 0, z: 12 }, (w) => (w.piece === win ? n : 0))!.way.piece;
    for (const n of [0, 1, 2, 5, 11]) expect(pick(n)).toBe(win); expect(pick(Infinity)).not.toBe(win);
  });
  it('shares them out when there are two', () => {
    const all = base(), door = all.find((p) => p.kind === 'door')!, win = all.find((p) => p.kind === 'window')!; door.open = true; win.gone = true; const s = siegeOf(all, flat), ways = s.ways(null, s.roomAt(IN)), n = new Map<unknown, number>();
    for (let i = 0; i < 12; i++) { const { way } = choose(ways, { x: 0, z: 12 }, (w) => n.get(w.piece) ?? 0)!; expect(gapes(way)).toBe(true); n.set(way.piece, (n.get(way.piece) ?? 0) + 1); } expect(n.size).toBe(2);
  });
  it('at most two at a shut one', () => { const s = siegeOf(base(), flat); expect(choose(s.ways(null, s.roomAt(IN)), { x: 0, z: 12 }, () => 2)).toBeNull(); });
});
describe('a shot through a window of the kit', () => {
  const all = base(), win = all.find((p) => p.kind === 'window')!, out = { x: Math.sin(win.yaw), y: 0, z: Math.cos(win.yaw) }, c = at(win, 0, 3), eye = { x: c.x, y: win.y + 1.5, z: c.z }, d = { x: -out.x, y: 0, z: -out.z };
  it('meets the glass, from outside and in, and only within range', () => { const [g] = panes(all, eye, d, 20); expect(g.p).toBe(win); expect(g.t).toBeGreaterThan(3); expect(g.t).toBeLessThan(3.3); expect(panes(all, eye, d, 2)).toEqual([]); const q = at(win, 0, -2); expect(panes(all, { x: q.x, y: win.y + 1.5, z: q.z }, out, 9)[0].p).toBe(win); });
  it('misses it over, under and beside the hole, and once it is broken', () => { for (const y of [0.5, 2.4]) expect(panes([win], { ...eye, y: win.y + y }, d, 20)).toEqual([]); const q = at(win, 0.8, 3); expect(panes([win], { x: q.x, y: eye.y, z: q.z }, d, 20)).toEqual([]); expect(panes([{ ...win, gone: true }], eye, d, 20)).toEqual([]); });
});
