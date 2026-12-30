import { describe, expect, it } from 'vitest';
import { draw } from '../src/build/buildView';
import { SLOTS } from '../src/build/catalogue';
import { cabin } from '../src/build/house';
import { CELL, COSTS, KINDS, LOW, STOREY, THICK, against, costOf, falls, isWall, onEdge, pack, place, pointed, rests, skinsOf, slots, unpack, type Kind, type Land, type Piece, type Plan } from '../src/build/pieces';
import { known, lockOf, row, sight, stretch, total } from '../src/build/plans';
import { mend, mends, refund, siegeOf, strengthOf, strike } from '../src/build/siege';
import { LININGS } from '../src/build/skins';
import { standOf, stepsOf } from '../src/build/stand';
import { enough, lacking, lines, payFrom, plus, stockOf, told } from '../src/build/stuff';
import { Pack } from '../src/loot/loot';
import { Walker } from '../src/player/walker';
import { Kit } from '../src/world/kit';

const flat: Land = { heightAt: () => 0, taken: () => null }, plan = (kind: Kind, turn = 0, mat = 0): Plan => ({ kind, mat, paint: 0, turn, yaw: 0 }), eye = { x: 0, y: 1.67, z: 0 };
const toward = (x: number, y: number, z: number, from = eye) => { const d = { x: x - from.x, y: y - from.y, z: z - from.z }, L = Math.hypot(d.x, d.y, d.z); return { x: d.x / L, y: d.y / L, z: d.z / L }; };
const one = (kind: Kind, x = 0, z = 0, yaw = 0, y = 0.6, mat = 0): Piece => ({ kind, x, y, z, yaw, w: kind === 'post' ? 0.5 : CELL, d: onEdge(kind) ? THICK : kind === 'post' ? 0.5 : kind === 'steps' ? 1 : CELL, mat, paint: 0, up: 0, open: false });
const base = one('foundation'), ring = (kind: Kind) => [0, 1, 2, 3].map((k) => one(kind, Math.sin((k * Math.PI) / 2) * 1.5, Math.cos((k * Math.PI) / 2) * 1.5, (k * Math.PI) / 2));
const walk = (all: Piece[], from: [number, number], frames = 180) => { const s = standOf(all, () => 0), w = new Walker({ heightAt: (x: number, z: number, feet?: number) => Math.max(0, s.floorAt(x, z, feet)), waterDepthAt: () => 0, trunksNear: () => [], inside: () => true, wallPush: (x: number, z: number, r: number, feet = -Infinity) => s.push(x, z, r, feet), roofAt: s.roofAt, topAt: s.topAt } as ConstructorParameters<typeof Walker>[0]); w.place(...from, 0); for (let i = 0; i < frames; i++) w.update(1 / 60, { forward: 1, strafe: 0, run: false, crouch: false, jump: false }); return w; };

describe('what things take', () => {
  it('is stone for stone, scrap for metal and planks for wood', () => {
    const wood = costOf('wall', 1), brick = costOf('wall', 4), steel = costOf('wall', 13); expect(wood).toEqual(COSTS.wall); expect(brick).toEqual({ stones: 4 }); expect(steel.scrap).toBeGreaterThan(0); expect(costOf('door', 4).plank).toBe(1); expect(costOf('floor', 7).cloth).toBe(1);
    for (const k of KINDS) skinsOf(k).forEach((_, m) => { const c = costOf(k, m); expect(lines(c).length).toBeGreaterThan(0); for (const [, n] of lines(c)) expect(Number.isInteger(n) && n > 0).toBe(true); });
  });
  it('comes back whole when it is not damaged, and mending never costs more than that', () => {
    for (const k of KINDS) skinsOf(k).forEach((_, mat) => { const p = one(k, 0, 0, 0, 0.6, mat); expect(refund(p)).toEqual(costOf(k, mat)); expect(mends(p)).toBeNull(); const most = strengthOf(p); if (!Number.isFinite(most)) return; for (const share of [0.1, 0.4, 0.9]) { p.hurt = most * share; const back = refund(p), m = mends(p)!; for (const [s, n] of lines(costOf(k, mat))) expect(n - (back[s] ?? 0)).toBeGreaterThanOrEqual(m[s] ?? 0); expect(lines(m).length).toBeGreaterThan(0); } mend(p); expect(mends(p)).toBeNull(); });
  });
  it('adds up, says what is short, and is paid from several places at once', () => {
    expect(total([one('wall', 0, 0, 0, 0, 1), one('wall', 3, 0, 0, 0, 4)])).toEqual({ plank: 2, nails: 3, stones: 4 }); expect(plus({ plank: 1 }, { plank: 2, cloth: 1 })).toEqual({ plank: 3, cloth: 1 }); expect(lacking({ plank: 3, nails: 1 }, { plank: 1, nails: 4 })).toEqual({ plank: 2 });
    expect(told({ plank: 2, nails: 1 })).toBe('2 planks and 1 nail'); expect(told({})).toBe('nothing'); expect(told({ stones: 1, scrap: 2, cloth: 3 })).toBe('1 stone, 2 scrap metal and 3 cloth');
    const a = new Pack(), b = new Pack(); a.add({ id: 'plank', n: 2 }); b.add({ id: 'plank', n: 2 }); b.add({ id: 'nails', n: 3 }); expect(payFrom([a, b], { plank: 5 })).toBe(false); expect(a.count('plank')).toBe(2); expect(payFrom([a, b], { plank: 3, nails: 3 })).toBe(true); expect(stockOf([a, b])).toMatchObject({ plank: 1, nails: 0 }); expect(enough({ plank: 1 }, stockOf([a, b]))).toBe(true);
  });
  it('makes brick and steel stand longer than boards', () => { const blows = (mat: number) => { const w = one('wall', 0, 1.5, 0, 0.6, mat), all = [base, w]; let n = 0; while (all.includes(w) && !strike(w, all).gave && n < 999) n++; return n; }; expect(blows(4)).toBeGreaterThan(blows(1) * 1.7); expect(blows(13)).toBeGreaterThan(blows(1) * 1.5); expect(blows(15)).toBeLessThan(blows(1)); });
});

describe('the new pieces', () => {
  it('fit where they should', () => {
    for (const k of ['arch', 'wide', 'half', 'rail'] as const) { const s = slots(plan(k), [base], eye, toward(0, 0.6, -1)); expect(s).toHaveLength(4); for (const p of s) { expect(rests(p, [base, p])).toContain(base); expect(against(p, [base], flat)).toBeNull(); } }
    expect(slots(plan('post'), [base], eye, toward(0, 0.6, -1))).toHaveLength(4); expect(slots(plan('steps'), [base], eye, toward(0, 0.6, -1))).toHaveLength(4);
    expect(slots(plan('steps'), [base, one('foundation', 3)], eye, toward(0, 0.6, -1)).some((p) => Math.abs(p.x - 1.5) < 0.1 && Math.abs(p.z) < 0.1)).toBe(false); // none into the next foundation
  });
  it('take the place of a wall: one to an edge', () => { for (const k of ['half', 'rail', 'arch'] as const) { const all = [base, one(k, 0, 1.5)]; for (const q of ['wall', 'rail', 'window'] as const) expect(slots(plan(q), all, eye, toward(0, 1, 1)).filter((p) => p.y < 1)).toHaveLength(3); } });
  it('hold a roof up on four posts and no wall', () => {
    const posts = [[-1.5, -1.5], [1.5, -1.5], [1.5, 1.5], [-1.5, 1.5]].map(([x, z]) => one('post', x, z)), roof = { ...one('floor', 0, 0, 0, 0.6 + STOREY) }, all = [base, ...posts, roof]; expect(rests(roof, all)).toHaveLength(4); expect(falls(base, all)).toHaveLength(5); expect(falls(posts[0], all)).toHaveLength(0);
    const spot = place(plan('floor'), [base, ...posts], { x: 0, y: 1.67, z: 6 }, toward(0, 0.6 + STOREY, 0, { x: 0, y: 1.67, z: 6 }), flat); expect(spot?.no ?? null).toBeNull(); expect(spot && Math.abs(spot.piece.y - 0.6 - STOREY) < 0.01).toBe(true);
  });
  it('can be looked at', () => { for (const k of ['rail', 'half', 'post', 'arch'] as const) { const p = one(k, 0, -3, 0, 0.6), y = k === 'rail' || k === 'half' ? 1.1 : 1.7, x = k === 'arch' ? 1.3 : 0; expect(pointed([p], eye, toward(x, y, -3.05))).toBe(p); } });
  it('are put up one at a time or in a row', () => { const e = { x: 0, y: 1.67, z: 5 }, r = one('rail', 0, 1.5); expect(stretch(r, e, toward(6, 1, 1.5, e)).i).toBe(2); expect(stretch(r, e, toward(6, 9, 1.5, e)).j).toBe(0); expect(stretch(one('post'), e, toward(6, 1, 0, e))).toEqual({ i: 0, j: 0 }); const two = [base, one('foundation', 3)]; expect(row(r, { i: 1, j: 0 }, two, flat).filter((t) => !t.no)).toHaveLength(2); });
  it('are one piece for a short click, however far off you look, and grow with your look', () => { const e = { x: 0, y: 1.67, z: 8 }, first = one('foundation', 0, 2), far = toward(0.4, 0, -9, e), from = sight(first, e, far); expect(stretch(first, e, far)).not.toEqual({ i: 0, j: 0 }); expect(stretch(first, e, far, from)).toEqual({ i: 0, j: 0 }); const t = stretch(first, e, toward(6.4, 0, -9, e), from); expect(Math.abs(t.i)).toBeGreaterThan(0); expect(t.j).toBe(0); const wall = one('wall', 0, 1.5), high = toward(0, 4.4, 1.5, e); expect(stretch(wall, e, high, sight(wall, e, high))).toEqual({ i: 0, j: 0 }); });
  it('are on nine keys, all of them', () => { expect(SLOTS).toHaveLength(9); expect(SLOTS.flat().sort()).toEqual([...KINDS].sort()); });
  it('can be had in something from the very first day', () => { const none = new Set<never>(); for (const k of ['arch', 'half', 'rail', 'post', 'steps', 'wide'] as const) expect(lockOf(k, known(k, 0, none), none)).toBeNull(); });
});

describe('walking among them', () => {
  it('stops at a railing, a low wall and a post, and goes through an open doorway', () => {
    for (const k of ['rail', 'half'] as const) { const w = walk([base, ...ring(k)], [0, 1]); expect(w.z).toBeGreaterThan(-1.4); expect(w.y).toBeCloseTo(0.6); }
    expect(walk([base, ...ring('arch')], [0, 1]).z).toBeLessThan(-2.5); expect(walk([base, ...ring('wide')], [0, 1]).z).toBeGreaterThan(-1.4);
  });
  it('goes up the front steps, right across them', () => { const st = one('steps', 0, 1.5), all = [base, st]; expect(stepsOf(st, all, () => 0)!.drop).toBeCloseTo(0.6); for (const x of [-1.2, 0, 1.2]) { const w = walk(all, [x, 5], 66); expect(w.y).toBeCloseTo(0.6); expect(w.z).toBeLessThan(1); } });
});

describe('the dead and the new pieces', () => {
  it('walk in at an open doorway, and climb a low wall', () => {
    const room = (kind: Kind) => { const walls = ring('wall'); walls[0] = one(kind, 0, 1.5); return siegeOf([base, ...walls, one('floor', 0, 0, 0, 0.6 + STOREY)], () => 0); };
    const arch = room('arch').gates.filter((g) => g.piece?.kind !== 'wall'), low = room('half').gates.filter((g) => g.hole.y0 > 0.5); expect(arch.some((g) => !g.piece && g.hole.y0 === 0)).toBe(true); expect(low).toHaveLength(1); expect(low[0].hole.y0).toBe(LOW);
    expect(room('wide').gates.filter((g) => g.glass)).toHaveLength(1);
  });
});

describe('saving them', () => {
  it('keeps what the room sees, and old saves have none', () => { const w = { ...one('wall', 0, 1.5), lining: 5 }, all = [base, w, one('post', 1.5, 1.5), one('steps', 0, 1.5), one('rail', 1.5, 0, Math.PI / 2)], back = unpack(JSON.parse(JSON.stringify(pack(all)))); expect(back).toHaveLength(5); expect(back[1].lining).toBe(5); expect(back[0].lining).toBeUndefined(); expect(back.map((p) => p.kind)).toEqual(all.map((p) => p.kind)); expect(unpack(pack(all).map((r) => r.slice(0, 13)))[1].lining).toBeUndefined(); });
});

describe('drawing them', () => {
  it('works for every piece in every material and lining, and costs little', () => {
    const count = (p: Piece, by: Piece[], plain = false) => { const k = { shell: new Kit(), trim: new Kit(), glass: new Kit() }; draw(k, p, by, () => 0, plain); const a = [k.shell, k.trim, k.glass].flatMap((q) => [...q.geometry().getAttribute('position').array]); expect(a.every(Number.isFinite)).toBe(true); return k.shell.triangles + k.trim.triangles + k.glass.triangles; };
    for (const kind of KINDS) skinsOf(kind).forEach((_, mat) => { const p = one(kind, 0, 0, 0, 0.6, mat), n = count(p, [p]); expect(n).toBeGreaterThan(1); expect(n).toBeLessThan(600); expect(count(p, [p], true)).toBeLessThanOrEqual(n); });
    LININGS.forEach((_, lining) => { const p = { ...one('window'), lining }; expect(count(p, [p])).toBeGreaterThan(10); });
  });
  it('leaves no gap in a wall that runs on, nor in the corner of a room', () => {
    const all = cabin({ x: 0, z: 0 }, 0.3, 0.2, 2, 2, { wall: [0, 0], roof: 0, floor: 0 }), k = { shell: new Kit(), trim: new Kit(), glass: new Kit() }, walls = all.filter((p) => isWall(p.kind)); for (const p of walls) draw(k, p, all, () => 0);
    // from the middle of the room, looking at the height of a wall: whatever way you look you see the room's side of one
    const g = k.shell.geometry(), a = g.getAttribute('position').array, ix = g.index!.array, O = [0, 0.2 + 2.3, 0]; let open = 0;
    for (let i = 0; i < 720; i++) {
      const D = [Math.cos((i * Math.PI) / 360 + 0.0007), 0, Math.sin((i * Math.PI) / 360 + 0.0007)]; let hit = false;
      for (let t = 0; t < ix.length && !hit; t += 3) {
        const v = (n: number) => [a[ix[t + n] * 3] - O[0], a[ix[t + n] * 3 + 1] - O[1], a[ix[t + n] * 3 + 2] - O[2]], [A, B, C] = [v(0), v(1), v(2)], e = B.map((q, j) => q - A[j]), f = C.map((q, j) => q - A[j]), x = (p: number[], q: number[]) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]], dot = (p: number[], q: number[]) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2];
        const n = x(e, f); if (dot(n, D) >= 0) continue; const h = x(D, f), det = dot(e, h); if (Math.abs(det) < 1e-9) continue; const s = A.map((q) => -q), u = dot(s, h) / det; if (u < 0 || u > 1) continue; const q = x(s, e), w = dot(D, q) / det; if (w < 0 || u + w > 1) continue; hit = dot(f, q) / det > 0;
      }
      if (!hit) open++;
    }
    expect(open).toBe(0);
  });
});
