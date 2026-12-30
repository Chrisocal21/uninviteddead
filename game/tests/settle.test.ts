import { describe, expect, it } from 'vitest';
import { CELL, CLEAR, STOREY, THICK, falls, groundUnder, pack, unpack, type Kind, type Piece } from '../src/build/pieces';
import { townHouse } from '../src/build/house';
import { sdPolygon } from '../src/land/valley/geom';
import { GENERATOR_VERSION } from '../src/land/valley/types';
import { cross } from '../src/save/cross';
import { restore, type Save } from '../src/save/save';
import { bases, settle } from '../src/save/settle';
import { AREA as CONCRETE } from '../src/world/concrete';
import { along } from '../src/world/plots';
import { GATES } from '../src/world/places';
import { AREA as ROCKPORT } from '../src/world/rockport';
import { landOf } from './land';

const piece = (kind: Kind, x: number, y: number, z: number, more: Partial<Piece> = {}): Piece => ({ kind, x, y, z, yaw: 0, w: CELL, d: kind === 'wall' || kind === 'door' ? THICK : CELL, mat: 0, paint: 0, up: 0, open: false, ...more });
/** Two foundations, a wall between two storeys, a floor on it, and a second base a little way off. */
const home = (y: number) => [piece('foundation', 0, y, 0), piece('foundation', CELL, y, 0), piece('wall', 0, y, 1.5), piece('door', CELL, y, 1.5), piece('floor', 0, y + STOREY, 0), piece('wall', 0, y + STOREY, 1.5)], shed = (y: number) => [piece('foundation', 12, y, 0)];
const save = (built: Piece[], more: Partial<Save> = {}): Save => ({ ...restore({ hours: 30, home: { x: 1, z: 2 } })!, built: pack(built), ...more });
const OUT = [[{ x: -6, z: -6 }, { x: 20, z: -6 }, { x: 20, z: 6 }, { x: -6, z: 6 }]];

describe('an old save, when the ground has changed', () => {
  it('lifts a base out of ground that was filled up, in one piece, with all that stands on it', () => {
    const box = { x: 0.5, y: 10.2, z: 0.4, yaw: 0, label: 'Food', stacks: [{ id: 'beans' as const, n: 3 }] }, up = { x: 0.2, y: 10.2 + STOREY, z: 0.1, stacks: [{ id: 'can' as const, n: 1 }] }, off = { x: 5.5, y: 10, z: 4, stacks: [{ id: 'can' as const, n: 2 }] }, roll = { x: CELL, y: 10.2, z: 0, yaw: 1 };
    const old = save([...home(10.2), ...shed(10.2)], { boxes: [box], bags: [up, off], rolls: [roll], plans: pack([piece('floor', CELL, 10.2 + STOREY, 0)]) }), now = settle(old, (x) => (x < 8 ? 11.5 : 10), [], OUT), at = unpack(now.built);
    expect(at.map((p) => +p.y.toFixed(3))).toEqual([...home(11.7), ...shed(10.2)].map((p) => +p.y.toFixed(3))); expect(falls(at[5], at)).toEqual([]);
    expect(now.boxes[0].y).toBeCloseTo(11.7); expect(now.bags[0].y).toBeCloseTo(11.7 + STOREY); expect(now.bags[1].y).toBe(10); expect(now.rolls[0].y).toBeCloseTo(11.7); expect(unpack(now.plans)[0].y).toBeCloseTo(11.7 + STOREY); expect(now.land).toBe(GENERATOR_VERSION);
    expect(settle(now, () => 50, [], OUT)).toBe(now); // once is enough
  });
  it('brings one down that would hang over ground that was dug away, and leaves alone what is right', () => {
    const y = (s: Save) => unpack(s.built)[0].y;
    expect(y(settle(save(home(10.2)), () => 8.4, [], OUT))).toBeCloseTo(8.4 + CLEAR); for (const g of [10, 10.21, 9.75]) expect(y(settle(save(home(10.2)), () => g, [], OUT))).toBe(10.2);
    expect(y(settle(save(home(10.2)), (x) => (x > 2 ? 10 : 7), [], OUT))).toBe(10.2); // it goes down a slope: the high end stands right
    expect(y(settle(save(home(10.2)), () => 12, [], [[{ x: 100, z: 0 }, { x: 110, z: 0 }, { x: 110, z: 9 }]]))).toBe(10.2); // nothing was dug out here
  });
  it('knows what hangs on a house of the town, which stays where it is', () => {
    const { pieces } = townHouse(CONCRETE.plots[CONCRETE.kit[0]]), f = pieces.find((p) => p.kind === 'wall')!, own = { ...f, town: undefined, y: f.y + STOREY } as Piece;
    expect(bases([own, ...home(10.2)], pieces).map((b) => b.length)).toEqual([6]); expect(pack([...pieces]).length).toBe(0);
  });
  it('is settled when you come back to a place you left before, too', () => {
    const g = GATES.concrete[0], there = save(home(3)), s = cross({ ...save([]), land: GENERATOR_VERSION, away: { [g.to]: { ...there, home: null } } }, g, null, null);
    expect(s.land).toBeUndefined(); expect(s.away.concrete!.land).toBe(GENERATOR_VERSION); expect(restore(JSON.parse(JSON.stringify(s)))!.away.concrete!.land).toBe(GENERATOR_VERSION); expect(settle(s, () => 5, [], OUT).built.length).toBe(6);
    expect(restore({ ...save([]), land: 'x' as unknown as number })!.land).toBeUndefined();
  });
});

describe.each([['Concrete', CONCRETE], ['Rockport', ROCKPORT]] as const)('beside every building of %s', (_, { layout, plots, kit }) => {
  it('no base of yours is buried or left hanging', () => {
    const land = landOf(layout), was = land.at(land.streets), now = land.at(land.now), outlines = plots.map((q) => q.p), town = kit.flatMap((i) => townHouse(plots[i]).pieces), built: Piece[] = [];
    for (const q of plots) for (const s of q.sides) for (const out of [2.2, 6, 11]) { const p = piece('foundation', along(s, s.L / 2, out).x, 0, along(s, s.L / 2, out).z, { yaw: Math.atan2(-s.uz, s.ux) }); if (Math.abs(p.x) > 780 || Math.abs(p.z) > 780 || outlines.some((o) => sdPolygon(p, o) < 1) || built.some((b) => Math.hypot(b.x - p.x, b.z - p.z) < 5)) continue; p.y = groundUnder(p, was).hi + CLEAR; built.push(p); }
    const at = unpack(settle(save(built), now, town, outlines).built); let moved = 0;
    expect(at.length).toBe(built.length); expect(at.length).toBeGreaterThan(plots.length);
    at.forEach((p, i) => { const { hi } = groundUnder(p, now); expect(hi - p.y, `buried at ${p.x.toFixed(0)}, ${p.z.toFixed(0)}`).toBeLessThan(0.03); expect(p.y - hi, `hangs at ${p.x.toFixed(0)}, ${p.z.toFixed(0)}`).toBeLessThan(CLEAR + 0.31); if (Math.abs(p.y - built[i].y) > 0.01) moved++; });
    expect(moved).toBeGreaterThan(10);
  });
});
