import { describe, expect, it } from 'vitest';
import { cabin, fits, townHouse } from '../src/build/house';
import { CELL, STOREY, against, falls, isRoof, isWall, pack, place, pointed, rests, slots, unpack, wallOn, edges, type Kind, type Land, type Piece, type Plan } from '../src/build/pieces';
import { HOUSE_SKINS, WALLS } from '../src/build/skins';
import { standOf, stepsOf } from '../src/build/stand';
import { Walker } from '../src/player/walker';
import { AREA, KIT, PLOTS } from '../src/world/concrete';
import { along } from '../src/world/plots';
import { HOUSES } from '../src/world/fronts';

const flat: Land = { heightAt: () => 0, taken: () => null }, plan = (kind: Kind, turn = 0): Plan => ({ kind, mat: 0, paint: 0, turn, yaw: 0 }), eye = { x: 0, y: 1.67, z: 0 };
const toward = (x: number, y: number, z: number, from = eye) => { const d = { x: x - from.x, y: y - from.y, z: z - from.z }, L = Math.hypot(d.x, d.y, d.z); return { x: d.x / L, y: d.y / L, z: d.z / L }; };
const ground = (all: Piece[], heightAt: (x: number, z: number) => number = () => 0) => { const s = standOf(all, heightAt); return { s, heightAt: (x: number, z: number, feet?: number) => Math.max(heightAt(x, z), s.floorAt(x, z, feet)), waterDepthAt: () => 0, trunksNear: () => [], inside: () => true, wallPush: (x: number, z: number, r: number, feet = -Infinity) => s.push(x, z, r, feet), roofAt: s.roofAt, topAt: s.topAt }; };

describe('putting pieces together', () => {
  it('starts with a foundation on the ground, and the next one snaps to it at the same height', () => {
    const first = place(plan('foundation'), [], eye, toward(0, 0, -4), flat)!;
    expect(first.no).toBeNull(); expect(first.piece.y).toBeCloseTo(0.2);
    const next = place(plan('foundation'), [first.piece], eye, toward(3, 0.2, first.piece.z), flat)!;
    expect(next.no).toBeNull(); expect(next.piece.x).toBeCloseTo(3); expect(next.piece.z).toBeCloseTo(first.piece.z); expect(next.piece.y).toBeCloseTo(0.2);
  });
  it('puts walls on the edges only, one to an edge, and nothing without a foundation', () => {
    expect(place(plan('wall'), [], eye, toward(0, 1, -4), flat)).toBeNull();
    const f = place(plan('foundation'), [], eye, toward(0, 0, -4), flat)!.piece, all = [f];
    for (let i = 0; i < 4; i++) { const list = slots(plan('wall'), all, eye, toward(0, 1, -4)).filter((p) => p.y < 1); expect(list).toHaveLength(4 - i); all.push(list[0]); }
    expect(slots(plan('wall'), all, eye, toward(0, 1, -4)).every((p) => Math.abs(p.y - 0.2 - STOREY) < 1e-6)).toBe(true); // only the next storey is left
  });
  it('says why something cannot go there', () => {
    const f = place(plan('foundation'), [], eye, toward(0, 0, -4), flat)!.piece;
    expect(against({ ...f, y: -1 }, [], flat)).toMatch(/too high/); expect(against({ ...f, y: 9 }, [], flat)).toMatch(/too far down/);
    expect(against({ ...f, x: f.x + 1 }, [f], flat)).toMatch(/already/); expect(against(f, [], { ...flat, taken: () => 'A tree is in the way' })).toMatch(/tree/);
  });
  it('makes two roof pieces meet over a house two squares deep, and a ridge in the middle of three', () => {
    for (const nd of [2, 3]) {
      const all = cabin({ x: 0, z: 0 }, 0, 0.2, 2, nd), roofs = all.filter((p) => isRoof(p.kind)); let kept = all.filter((p) => !isRoof(p.kind));
      const want = roofs.map((p) => `${p.kind} ${p.up.toFixed(1)}`).sort();
      for (const r of [...roofs].sort((a, b) => a.up - b.up)) {
        const up = { x: r.x, y: 12, z: r.z }, first = !kept.some((p) => isRoof(p.kind)), tries = (first ? [0, 1, 2, 3] : [0]).map((t) => slots(plan(r.kind, t), kept, up, toward(r.x, r.y, r.z + 0.01, up)).find((p) => Math.abs(p.x - r.x) < 0.1 && Math.abs(p.z - r.z) < 0.1)!), got = tries.find((p) => Math.cos(p.yaw - r.yaw) > 0.99) ?? tries[0]; // the first one is up to you, the rest follow it
        expect(Math.cos(got.yaw - r.yaw) * (r.kind === 'ridge' ? Math.sign(Math.cos(got.yaw - r.yaw)) : 1)).toBeCloseTo(1); kept = [...kept, got];
      }
      expect(kept.filter((p) => isRoof(p.kind)).map((p) => `${p.kind} ${p.up.toFixed(1)}`).sort()).toEqual(want);
    }
  });
  it('holds up what stands on it: a wall under a roof stays, a bare one can go', () => {
    const all = cabin({ x: 0, z: 0 }, 0, 0.2), f = all.find((p) => p.kind === 'foundation')!, roof = all.find((p) => isRoof(p.kind))!;
    expect(falls(f, all).length).toBeGreaterThan(0); expect(falls(roof, all)).toHaveLength(0);
    const only = [f, ...slots(plan('wall'), [f], eye, toward(0, 1, -4)).slice(0, 1)]; expect(falls(only[1], only)).toHaveLength(0); expect(falls(f, only)).toEqual([only[1]]);
    // floating things do not hold each other up
    const deck = all.filter((p) => p.kind !== 'foundation'); expect(falls(f, [f, ...deck]).length).toBeGreaterThan(deck.length / 2);
  });
  it('finds the piece you look at', () => {
    const all = cabin({ x: 0, z: -7 }, 0, 0.2), wall = all.filter((p) => isWall(p.kind)).find((p) => wallOn([p], { x: 1.5, z: -4 }, 0.2))!;
    expect(pointed(all, eye, toward(wall.x, 1.4, wall.z))).toBe(wall);
  });
  it('comes back from a save as it was, and throws out nonsense', () => {
    const all = cabin({ x: 12.3456, z: -7 }, 0.4, 0.2), back = unpack(JSON.parse(JSON.stringify(pack(all))));
    expect(back).toHaveLength(all.length); back.forEach((p, i) => { expect(p.kind).toBe(all[i].kind); expect(p.x).toBeCloseTo(all[i].x, 2); expect(p.mat).toBe(all[i].mat); });
    expect(unpack([[1, 2], 'x', null, [99, 0, 0, 0, 0, 3, 3, 0, 0, 0, 0], [1, 9e9, 0, 0, 0, 3, 3, 0, 0, 0, 0]])).toEqual([]); expect(unpack(undefined)).toEqual([]);
  });
});

describe('walking in what you built', () => {
  const house = cabin({ x: 0, z: -6 }, 0, 0.6, 2, 2), door = house.find((p) => p.kind === 'door')!;
  it('goes up the steps, in at the open door, and is stopped by walls and by a shut door', () => {
    expect(stepsOf(door, house, () => 0)!.drop).toBeCloseTo(0.6);
    const go = (all: Piece[], x: number) => { const w = new Walker(ground(all)); w.place(x, 0, 0); for (let i = 0; i < 150; i++) w.update(1 / 60, { forward: 1, strafe: 0, run: false, crouch: false, jump: false }); return w; };
    const inside = go(house, door.x); expect(inside.z).toBeLessThan(-4); expect(inside.y).toBeCloseTo(0.6);
    const shut = house.map((p) => (p === door ? { ...p, open: false } : p)); expect(go(shut, door.x).z).toBeGreaterThan(-3); expect(go(house, -door.x).z).toBeGreaterThan(-3);
  });
  it('climbs the stairs to the floor above, and does not fall through it', () => {
    const f = { x: 0, y: 0.2, z: 0, yaw: 0, w: CELL, d: CELL, mat: 0, paint: 0, up: 0, open: false } as const, all: Piece[] = [{ ...f, kind: 'foundation' }, { ...f, kind: 'foundation', z: -3 }, { ...f, kind: 'stairs' }, { ...f, kind: 'floor', z: -3, y: 0.2 + STOREY }];
    const w = new Walker(ground(all)); w.place(0, 2.5, 0); for (let i = 0; i < 90; i++) w.update(1 / 60, { forward: 1, strafe: 0, run: false, crouch: false, jump: false });
    expect(w.y).toBeCloseTo(0.2 + STOREY, 1); expect(w.z).toBeLessThan(-1.5);
    const under = new Walker(ground(all)); under.place(0, -3, 0); expect(under.y).toBeCloseTo(0.2); under.update(0.5, { forward: 0, strafe: 0, run: false, crouch: false, jump: true }); expect(under.y).toBeLessThan(1.2);
  });
});

describe('the town house made of the same pieces', () => {
  const q = PLOTS[KIT[0]], all = townHouse(q).pieces;
  it('is one of the real ones, on its real outline, and fits as so many of them would', () => {
    expect(AREA.kit).toEqual(KIT); expect(q.kind).toBe('house'); expect(fits(q)).toBe(true); expect(PLOTS.filter((p) => p.kind === 'house' && fits(p)).length).toBeGreaterThan(100);
    const s = q.sides[q.front], outer = all.filter((p) => isWall(p.kind) && p.mat !== 7), long = q.sides.reduce((n, v) => n + v.L, 0);
    expect(outer.filter((p) => Math.abs(p.y - q.floor) < 0.1).reduce((n, p) => n + p.w, 0)).toBeCloseTo(long, 0);
    const mid = along(s, q.door); expect(Math.min(...all.filter((p) => p.kind === 'door').map((p) => Math.hypot(p.x - mid.x, p.z - mid.z)))).toBeLessThan(1.7);
  });
  it('stands up by the same rules as yours, belongs to the town, and is not kept in your save', () => {
    expect(all.every((p) => p.town)).toBe(true); expect(pack(all)).toEqual([]);
    for (const p of all) if (p.kind !== 'foundation') expect(rests(p, all).length, p.kind).toBeGreaterThan(0);
    expect(all.some((p) => p.kind === 'stairs')).toBe(q.floors > 1);
  });
  it('lets you build on to it', () => {
    const f = all.find((p) => p.kind === 'foundation' && edges(p).some((e) => wallOn(all, e, p.y)))!, e = edges(f).find((k) => wallOn(all, k, f.y) && !all.some((g) => g.kind === 'foundation' && g !== f && edges(g).some((h) => Math.hypot(h.x - k.x, h.z - k.z) < 0.3)))!;
    const from = { x: e.x + Math.sin(e.yaw) * 4, y: f.y + 1.6, z: e.z + Math.cos(e.yaw) * 4 }, got = slots(plan('foundation'), all, from, toward(e.x, f.y, e.z, from)); expect(got.length).toBeGreaterThan(0); expect(got.every((p) => Math.abs(p.y - f.y) < 0.01)).toBe(true);
  });
  it('picks from the same list of walls as you do', () => { expect(HOUSES).toHaveLength(HOUSE_SKINS.length); for (const [mat] of HOUSE_SKINS) expect(WALLS[mat]).toBeDefined(); });
});
