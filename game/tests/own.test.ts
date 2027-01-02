import { describe, expect, it } from 'vitest';
import { sdPolygon } from '../src/land/valley/geom';
import { AREA, CONCRETE, PLOTS } from '../src/world/concrete';
import { computeCover } from '../src/land/valley/generate/biomes';
import type { Walk } from '../src/land/valley/types';
import { FIXTURES, GREEN, HALL, HEDGE, OWNS, ROPE, WHITE, alongWalk, churchGround, churchHedge, fixtureSolids, greenSteps, hallOutline, keptFree, ownSolids, partsOf, spotOf, stays, walkGround } from '../src/world/own';
import { street } from '../src/world/plots';
import { climbs } from '../src/world/climbs';
import { walls } from '../src/world/solid';
import { Walker } from '../src/player/walker';
import type { Solid } from '../src/gun/cast';
import type { Pt } from '../src/land/valley/types';

describe('the town hall', () => {
  const at = PLOTS.findIndex((q) => q.own === 'hall'), q = PLOTS[at];
  it('is the public building on Main Street, with the number and the outline it always had', () => {
    expect(at).toBe(230); expect(q.kind).toBe('public'); expect(AREA.trades.get(at) ?? null).toBeNull(); expect(AREA.open.some((o) => o.plot === at)).toBe(false);
    for (const p of hallOutline()) expect(Math.min(...q.p.map((v) => Math.hypot(v.x - p.x, v.z - p.z)))).toBeLessThan(0.2);
  });
  it('is a schoolhouse: the gable on the street is higher than the wing, and both are higher than the eaves', () => { expect(HALL.ridge).toBeGreaterThan(HALL.low + 0.5); expect(HALL.low).toBeGreaterThan(HALL.eave + 2); });
  it('keeps the way to its old door free', () => { const s = q.sides[q.front], door = { x: s.a.x + s.ux * q.door, z: s.a.z + s.uz * q.door }, { porch, east, corner } = HALL; for (const [u, v] of [[porch.out, 0], [porch.out + 3.7, 0], [porch.out, -porch.deep]]) { const p = spotOf(HALL.base, east + u, corner + v); expect(Math.hypot(p.x - door.x, p.z - door.z)).toBeGreaterThan(2); } });
});

describe('what stands round the real places', () => {
  const flat = () => 0;
  it.each(FIXTURES.map((f) => [f.what, f] as const))('%s stands clear of roads, walks, houses and what lies about', (_, f) => {
    if (f.what === 'steps') return; const near = (p: { x: number; z: number }) => Math.hypot(p.x - f.x, p.z - f.z) < 45, plots = PLOTS.filter((q) => q.p.some(near)), items = AREA.clutter.items.filter((i) => i.kind !== 'paper' && near(i)); for (const { points } of fixtureSolids(f, flat)) for (const p of points) {
      expect(street(p, CONCRETE.roads ?? []).d).toBeGreaterThan(1.5);
      for (const w of CONCRETE.walks ?? []) if (!w.solid) for (let i = 1; i < w.points.length; i++) { const a = w.points[i - 1], b = w.points[i], L = (b.x - a.x) ** 2 + (b.z - a.z) ** 2 || 1, t = Math.max(0, Math.min(1, ((p.x - a.x) * (b.x - a.x) + (p.z - a.z) * (b.z - a.z)) / L)); expect(Math.hypot(p.x - a.x - (b.x - a.x) * t, p.z - a.z - (b.z - a.z) * t)).toBeGreaterThan(w.half); }
      for (const q of plots) expect(sdPolygon(p, q.p)).toBeGreaterThan(1.4);
      for (const i of items) expect(sdPolygon(p, i.points)).toBeGreaterThan(0.8);
    }
  });
  it('makes way for what somebody put down there', () => { for (const f of FIXTURES) { expect(stays(f, [])).toBe(true); if (!partsOf(f).length) continue; expect(stays(f, [{ x: f.x + 1, z: f.z }])).toBe(false); expect(stays(f, [{ x: f.x + 12, z: f.z }])).toBe(true); } });
  it('is thin: you can walk between the posts of a shelter', () => { for (const f of FIXTURES) if (f.what === 'shelter') expect(partsOf(f).filter((p) => p.z > 0).every((p) => p.w < 0.2)).toBe(true); });
  it('has a drawing for each plot of its own', () => { for (const o of OWNS) expect(PLOTS.filter((q) => q.own === o)).toHaveLength(1); });
});

describe('the two churches', () => {
  it.each([['green', 58], ['white', 135]] as const)('the %s one is plot %i, as it always was, and it fills its outline', (own, n) => {
    const q = PLOTS[n]; expect(q.own).toBe(own); expect(AREA.open.some((o) => o.plot === n)).toBe(false);
    const s = ownSolids(q)!; for (const w of s.walls) for (const p of w) expect(sdPolygon(p, q.p)).toBeLessThan(0.45);
    // what you can climb keeps inside the old outline as well: nothing somebody put down beside it is in its way now
    for (const t of s.tops) for (const p of t.points) expect(sdPolygon(p, q.p)).toBeLessThan(0.1);
  });
  it('has stairs you can walk up, step by step, to the door', () => {
    const g = PLOTS[58], up = greenSteps().filter((b) => b.y1 > -2.3 && b.x1 <= GREEN.landing.x0 + 1e-6).map((b) => b.y1); expect(up).toHaveLength(12); expect(ownSolids(g)!.tops.length).toBeGreaterThan(12);
    let last = 0; for (const y of up) { expect(last - y).toBeLessThanOrEqual(0.25); last = y; }
    const f = FIXTURES.find((x) => x.what === 'steps')!, all = fixtureSolids(f, () => 0); last = WHITE.floor; for (const s of all) { expect(last - s.y1).toBeLessThanOrEqual(0.25); last = s.y1; }
    for (const p of all[0].points) expect(sdPolygon(p, PLOTS[135].p)).toBeGreaterThan(-0.05); // they stand before the wall, not in it
  });
  it('has stairs that carry you: whoever walks straight ahead comes up to the door, without a jump', () => {
    const flat = { waterDepthAt: () => 0, trunksNear: () => [], inside: () => true, height: 100 }, walk = (q: (typeof PLOTS)[number], more: Solid[], ground: number, from: Pt, to: Pt) => {
      const own = ownSolids(q)!, house = walls(own.walls), top = climbs([...own.tops, ...more]), w = new Walker({ ...flat, heightAt: () => ground, topAt: top.topAt, wallPush: (x, z, r, feet) => { const a = house(x, z, r), b = top.push(a?.x ?? x, a?.z ?? z, r, feet); return b ?? a; } });
      w.place(from.x, from.z, Math.atan2(from.x - to.x, from.z - to.z)); for (let i = 0; i < 600 && Math.hypot(w.x - to.x, w.z - to.z) > 0.15; i++) w.update(1 / 60, { forward: 1, strafe: 0, run: false, crouch: false, jump: false }); return w;
    };
    const s = WHITE.stairs, z = (s.z0 + s.z1) / 2 + 0.05, white = walk(PLOTS.find((q) => q.own === 'white')!, FIXTURES.filter((f) => f.what === 'steps').flatMap((f) => fixtureSolids(f, () => 0)), WHITE.floor - s.n * s.rise - 0.05, spotOf(WHITE.base, WHITE.block.x0 - s.n * s.run - 0.8, z), spotOf(WHITE.base, WHITE.block.x0 + 0.6, z)); expect(white.y).toBeCloseTo(WHITE.floor, 2);
    const g = GREEN, m = (g.tower.front + g.landing.z1) / 2, green = walk(PLOTS.find((q) => q.own === 'green')!, [], g.floor - g.stairs.n * g.stairs.rise - 0.05, spotOf(g.base, g.landing.x0 - g.stairs.n * g.stairs.run - 0.8, m), spotOf(g.base, 0, m)); expect(green.y).toBeCloseTo(g.floor, 2);
    // and its rail holds you up there, at the far end and at the front
    const low = g.floor - g.stairs.n * g.stairs.rise - 0.05, on = walk(PLOTS.find((q) => q.own === 'green')!, [], low, spotOf(g.base, g.landing.x0 - g.stairs.n * g.stairs.run - 0.8, m), spotOf(g.base, g.landing.x1 + 3, m)); expect(on.y).toBeCloseTo(g.floor, 2);
    const top = climbs(ownSolids(PLOTS.find((q) => q.own === 'green')!)!.tops), edge = spotOf(g.base, 0.5, g.landing.z1); expect(top.push(edge.x, edge.z, 0.3, g.floor)).not.toBeNull();
  });
  it('has a bell rope that hangs in the porch, clear of the door and of where you walk in', () => {
    const { block: B, stairs } = WHITE; expect(ROPE.x).toBeGreaterThan(B.x0); expect(ROPE.x).toBeLessThan(B.door); expect(ROPE.z).toBeGreaterThan(stairs.z1); expect(ROPE.z).toBeLessThan(B.z1);
  });
  it('has a hedge at its foot: none in a wall, on the flight, on the stairs or before the porch, and it comes after everything else that was planted', () => {
    const all = churchHedge(), { base, stairs, block } = WHITE, planted = CONCRETE.planted!; const first = planted.findIndex((p) => p.x === all[0].x && p.z === all[0].z), rim = CONCRETE.size / 2 - 60; expect(planted.slice(first, first + all.length)).toEqual(all); for (const p of planted.slice(first + all.length)) expect(Math.max(Math.abs(p.x), Math.abs(p.z))).toBeGreaterThan(rim); // only the trees along the edge come later
    for (const [i, p] of all.entries()) { const r = 0.55 * HEDGE[i][2]; expect(keptFree(p)).toBe(false); expect(sdPolygon(p, PLOTS[135].p)).toBeGreaterThan(r); expect(sdPolygon(p, walkGround(0.16))).toBeGreaterThan(r); expect(sdPolygon(p, [[-1.9, stairs.z0], [block.x0, stairs.z0], [block.x0, stairs.z1], [-1.9, stairs.z1]].map(([x, z]) => spotOf(base, x, z)))).toBeGreaterThan(r * 0.5); }
  });
  it('changes only what is drawn of the ground, not the land', () => {
    const was = CONCRETE.walks!.filter((w) => w.drawn !== 'only').map(({ drawn: _, ...w }) => w), now = churchGround(was, PLOTS[135]); expect(now.map(({ drawn: _, ...w }) => w).slice(0, was.length)).toEqual(was);
    expect(now.filter((w) => w.drawn === 'no')).toHaveLength(1); for (const w of now.slice(was.length)) expect([w.solid, w.drawn, w.doorstep]).toEqual([true, 'only', undefined]);
    const q = PLOTS[135].p, mid = { x: q.reduce((s, p) => s + p.x, 0) / q.length, z: q.reduce((s, p) => s + p.z, 0) / q.length }; expect(sdPolygon(mid, now.find((w) => w.drawn === 'no')!.points)).toBeLessThan(0);
    const M = 1025, land = (walks: Walk[]) => computeCover({ mapGrid: M, kind: new Uint8Array(M * M) } as never, { ...CONCRETE, overgrown: undefined, walks }, 1600); expect(Buffer.compare(land(was), land(now))).toBe(0);
  });
  it('has a flight up the hill that runs from the stairs to the street without a corner', () => {
    const all = alongWalk(); expect(all.length).toBeGreaterThan(45); for (let i = 1; i < all.length; i++) expect(all[i].dx * all[i - 1].dx + all[i].dz * all[i - 1].dz).toBeGreaterThan(0.9);
    for (const p of walkGround()) { for (const q of PLOTS) expect(sdPolygon(p, q.p)).toBeGreaterThan(0.5); for (const i of AREA.clutter.items) if (i.kind !== 'paper') expect(sdPolygon(p, i.points)).toBeGreaterThan(0.2); }
  });
});
