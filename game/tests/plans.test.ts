import { describe, expect, it } from 'vitest';
import { FAR, MOST, ROW, known, learned, learnedLine, lockOf, nextUp, row, stretch, supported, total } from '../src/build/plans';
import { CELL, KINDS, STOREY, THICK, place, type Kind, type Land, type Piece, type Plan } from '../src/build/pieces';
import { COVERS, FLOORS, WALLS } from '../src/build/skins';
import { GOAL_IDS } from '../src/life/goals';

const land: Land = { heightAt: () => 0, taken: () => null }, eye = { x: 0, y: 1.9, z: 0 };
const piece = (kind: Kind, x = 0, z = 0, y = 0.2, yaw = 0): Piece => ({ kind, x, z, y, yaw, w: CELL, d: kind === 'wall' ? THICK : CELL, mat: 0, paint: 0, up: 0, open: false });
const at = (x: number, y: number, z: number, from = eye) => { const d = { x: x - from.x, y: y - from.y, z: z - from.z }, L = Math.hypot(d.x, d.y, d.z); return { x: d.x / L, y: d.y / L, z: d.z / L }; };
const plan = (kind: Kind, more: Partial<Plan> = {}): Plan => ({ kind, mat: 0, paint: 0, turn: 0, yaw: 0, ...more });

describe('dragging a row', () => {
  it('grows to where you look, and no further than a row goes', () => {
    const f = piece('foundation', 0, -3); expect(stretch(f, eye, at(0, 0.2, -3))).toEqual({ i: 0, j: 0 });
    expect(stretch(f, eye, at(6, 0.2, -9))).toEqual({ i: 2, j: -2 });
    const sky = stretch(f, eye, { x: 1, y: 0, z: 0 }); expect(sky.i).toBe(Math.min(ROW - 1, Math.round(FAR / CELL))); expect(stretch(piece('stairs'), eye, at(9, 0, 9))).toEqual({ i: 0, j: 0 });
  });
  it('makes a floor of foundations at one height, and leaves out what is there', () => {
    const f = piece('foundation'), all = row(f, { i: 2, j: 1 }, [], land); expect(all).toHaveLength(6); expect(all.every((t) => !t.no && t.piece.y === f.y)).toBe(true);
    expect(row(f, { i: 2, j: 1 }, [piece('foundation', 3, 0)], land)).toHaveLength(5); expect(row(f, { i: 9, j: 9 }, [], land).length).toBeLessThanOrEqual(MOST);
  });
  it('runs walls along the edge and up, but not out over nothing', () => {
    const base = [piece('foundation', 0, 0), piece('foundation', 3, 0)], w = piece('wall', 0, 1.5), all = row(w, { i: 2, j: 1 }, base, land);
    expect(all.filter((t) => !t.no)).toHaveLength(4); expect(all.filter((t) => t.no)).toHaveLength(2); expect(Math.max(...all.filter((t) => !t.no).map((t) => t.piece.y))).toBeCloseTo(0.2 + STOREY);
  });
});
describe('the plan', () => {
  const f = piece('foundation'), w = piece('wall', 0, 1.5), up = piece('wall', 0, 1.5, 0.2 + STOREY);
  it('is built from the ground up', () => { const all: Piece[] = [], order: Kind[] = []; let left = [up, w, f]; while (left.length) { const p = nextUp(left, all, { x: 0, z: 0 })!; order.push(p.kind); all.push(p); left = left.filter((q) => q !== p); } expect(order).toEqual(['foundation', 'wall', 'wall']); expect(all[1]).toBe(w); });
  it('loses what nothing holds up any more', () => { expect(supported([up, w, f], [])).toHaveLength(3); expect(supported([up, w], [])).toHaveLength(0); expect(supported([up], [f, w])).toEqual([up]); });
  it('passes over what cannot be built now', () => { expect(nextUp([w], [], f)).toBeNull(); expect(nextUp([f], [], f, () => false)).toBeNull(); expect(total([f, w])).toEqual({ plank: 5, nails: 7 }); });
});
describe('snapping and turning', () => {
  it('keeps a loose foundation on the grid, in line with a base near by, unless snapping is off', () => {
    const d = at(0.4, 0, -4.3), on = place(plan('foundation'), [], eye, d, land)!.piece; expect(on.x % 1).toBeCloseTo(0); expect(on.z % 1).toBeCloseTo(0);
    const off = place(plan('foundation', { loose: true, turn: 1 }), [], eye, d, land)!.piece; expect(off.x).toBeCloseTo(0.4, 1); expect(off.yaw).toBeCloseTo(Math.PI / 36);
    const base = piece('foundation', 20, 0.7, 0.2, 0.3), lined = place(plan('foundation'), [base], eye, d, land)!.piece; expect(lined.yaw).toBeCloseTo(0.3);
  });
  it('turns a wall round the edges of its floor', () => {
    const f = piece('foundation', 0, 0), d = at(0, 1.4, -1.5), spots = [0, 1, 2, 3, 4].map((turn) => { const p = place(plan('wall', { turn }), [f], eye, d, land)!.piece; return `${Math.round(p.x)},${Math.round(p.z)}`; }); expect(new Set(spots.slice(0, 4)).size).toBe(4); expect(spots[4]).toBe(spots[0]);
  });
});
describe('learning to build', () => {
  it('has a whole house in it from the start, and everything by the end', () => {
    const none = new Set<never>(), all = new Set(GOAL_IDS); for (const k of ['foundation', 'wall', 'window', 'door', 'floor', 'slope'] as const) expect(lockOf(k, known(k, 0, none), none)).toBeNull();
    for (const k of KINDS) (k === 'slope' || k === 'ridge' ? COVERS : ['wall', 'window', 'door'].includes(k) ? WALLS : FLOORS).forEach((_, i) => expect(lockOf(k, i, all)).toBeNull());
  });
  it('says it in one short line', () => { for (const g of GOAL_IDS) expect(learnedLine(g).length).toBeLessThan(75); expect(learnedLine('build')).toBe('Stairs, Roof ridge'); expect(learnedLine('house')).toBe('16 things for walls, roofs, floors, posts and railings, and paint'); });
  it('says what a goal taught you', () => { expect(learned('build')).toEqual(['Stairs', 'Roof ridge']); expect(learned('tree').join()).toContain('Timber'); expect(learned('fish')).toEqual([]); });
});
