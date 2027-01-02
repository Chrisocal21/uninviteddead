import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it } from 'vitest';
import { sampleHeight } from '../src/land/valley/generate/shape';
import { gradeStreets } from '../src/land/valley/generate/streets';
import { sdPolygon } from '../src/land/valley/geom';
import { loadReal } from '../src/land/valley/real';
import type { Pt } from '../src/land/valley/types';
import { town } from '../src/world/age';
import { climbs } from '../src/world/climbs';
import { AREA } from '../src/world/concrete';
import { into, outOf, placed, type Place } from '../src/world/grounds';
import { Kit } from '../src/world/kit';
import { along, longOf } from '../src/world/ledge';
import { Panes } from '../src/world/panes';
import { BOARD, CLEAR, GOALS_, LEDGES, PAINT_, PORCH, ROWS, SCHOOL, SCHOOL_AT, SCHOOL_POLES, SCHOOL_ROUND, STAIRS, STAND, TRACK, WINGS, fieldFits, fieldGround, floorOf, holds, outOfTrack, rocksOf, schoolFits, schoolFloor, schoolSolids } from '../src/world/school';
import { raiseField, raiseSchool } from '../src/world/schoolView';

globalThis.fetch = (async (u: string) => new Response(readFileSync(`public${u}`))) as unknown as typeof fetch;
const map = AREA.layout, { g, water } = await loadReal(map.real!.base, map.real!.river, map.size, map.real!.inner); gradeStreets(g, map, water);
/** The ground as it is in the game, with its streets, and the piece's own middle on it. */
const real = (x: number, z: number) => sampleHeight(g, x, z), BALL: Place = { x: -1000, z: 960, yaw: 0 }, TURNED: Place = { x: -235, z: 109, yaw: 0.7 };
const land = (x: number, z: number) => real(x + SCHOOL_AT.x, z + SCHOOL_AT.z), grass = (x: number, z: number) => real(x + BALL.x, z + BALL.z), { solids } = schoolSolids(land), FLOOR = floorOf(land), lanes: Pt[] = [];
for (let z = SCHOOL.z0 - 6; z <= SCHOOL.z1 + 6; z += 0.5) for (let x = -3.4; x <= 3.5; x += 0.5) lanes.push({ x, z });
const middle = (p: readonly Pt[]) => ({ x: p.reduce((s, v) => s + v.x, 0) / p.length, z: p.reduce((s, v) => s + v.z, 0) / p.length });
afterEach(() => { town.age = 1; });

describe('the school over the road, on its real ground', () => {
  it('a loot truck with a man on its bed gets through under it, on both lanes, and there is a great deal more room from the side of the town', () => { for (const p of lanes) { const low = Math.min(...solids.filter((s) => s.y0 > land(p.x, p.z) + 1 && sdPolygon(p, s.points) < 0).map((s) => s.y0)); expect(low - land(p.x, p.z)).toBeGreaterThan(CLEAR); } expect(FLOOR - SCHOOL.back - land(0, SCHOOL.z0)).toBeGreaterThan(7); });
  it('nothing solid stands on the road, nor on the sidewalk but the posts', () => {
    for (const p of lanes) for (const s of solids) if (s.y0 < land(p.x, p.z) + CLEAR - 0.1) expect(sdPolygon(p, s.points)).toBeGreaterThan(0.2);
    for (let z = SCHOOL.z0 - 6; z <= SCHOOL.z1 + 6; z += 0.4) { const free = [3.9, 4.4, 5, 5.5, 5.85].filter((x) => solids.every((s) => s.y0 > land(x, z) + 2 || sdPolygon({ x, z }, s.points) > 0.28)); expect(free.length).toBeGreaterThan(0); }
  });
  it('the ground under it is the road, from wall to wall: no bank comes up through the stairs', () => { for (let z = SCHOOL.z0; z <= SCHOOL.z1; z += 1) for (let x = SCHOOL.a + 0.2; x < SCHOOL.b; x += 1) expect(Math.abs(land(x, z) - land(0, z))).toBeLessThan(0.25); });
  it('its floor is a step over the terrace, and the banks stay under it', () => { expect(FLOOR - 29).toBeGreaterThan(0.4); expect(FLOOR - 29).toBeLessThan(1.15); expect(Math.abs(FLOOR - 30)).toBeLessThan(0.12); for (const w of WINGS) for (const p of w) expect(land(p.x, p.z)).toBeLessThan(FLOOR + 0.02); });
  it('one walks through under it without stepping up on anything', () => { const tops = climbs(solids); for (const p of lanes) { const y = land(p.x, p.z); expect(tops.topAt(p.x, p.z, y + 0.4)).toBeLessThan(y + 0.3); } });
  it('one walks up both stairs to the door, step by step, and not in under them from the road', () => {
    const at = schoolFloor(land); for (const s of [-1, 1]) {
      const wall = s < 0 ? SCHOOL.a : SCHOOL.b, x = wall - s * 0.75; let y = land(x, STAIRS.z0 + 0.4); for (let z = STAIRS.z0 + 0.4; z > STAIRS.end + 0.5; z -= 0.06) { const up = Math.max(land(x, z), at(x, z, y)); expect(Math.abs(up - y)).toBeLessThan(0.3); y = up; for (const q of solids) if (q.y1 > y + 0.3 && q.y0 < y + 1.8) expect(sdPolygon({ x, z }, q.points)).toBeGreaterThan(0.25); }
      expect(y).toBeCloseTo(FLOOR + STAIRS.y, 5); expect(y - land(0, 1)).toBeGreaterThan(3);
      const side = wall - s * (STAIRS.wide + 0.06); for (let z = STAIRS.end + 0.2; z < STAIRS.z0 - 0.7; z += 0.4) { const g = land(side, z); expect(solids.some((q) => q.y0 < g + 0.2 && q.y1 > g + 0.8 && sdPolygon({ x: side, z }, q.points) < 0)).toBe(true); }
      expect(at(wall - s * 0.7, 1, land(0, 1))).toBe(-Infinity); // somebody down on the road is not lifted up
    }
  });
  it('the walls of blocks hold what is behind them, and are walls: higher than a step', () => { const all = holds(land, FLOOR); expect(all.length).toBeGreaterThan(20); for (const w of all) for (const [z, y] of [[w.z0, w.a], [w.z1, w.b]]) { expect(y - land(5.6, z)).toBeGreaterThan(0.3); expect(y).toBeLessThan(FLOOR); } });
  it('one steps up to the entrance between the piers', () => { const at = schoolFloor(land); let y = land(PORCH.x, SCHOOL.z1 + 6); for (let z = SCHOOL.z1 + 6; z > SCHOOL.z1 + 0.4; z -= 0.05) { const up = Math.max(land(PORCH.x, z), at(PORCH.x, z, y)); expect(up - y).toBeLessThan(0.3); y = up; for (const s of solids) expect(sdPolygon({ x: PORCH.x, z }, s.points)).toBeGreaterThan(0.3); } expect(y).toBeCloseTo(FLOOR - 0.08, 5); });
  it('rock stands on both sides of the road in front of it, in steps, with no way in between the blocks, and leaves the road and the sidewalk free', () => {
    const rocks = rocksOf(land, FLOOR); expect(rocks.length).toBeGreaterThan(60); expect(rocks.length).toBeLessThan(190); const gaps: string[] = [];
    for (const l of LEDGES) for (let s = 3; s < longOf(l) - 3; s += 0.35) { const p = along(l, s), g = land(p.x, p.z), high = FLOOR + p.top - g; for (let h = 0.3; h < high - 0.9; h += 0.4) { const o = h * p.lean + 0.75, q = { x: p.x + p.nx * o, z: p.z + p.nz * o }; if (!(land(q.x, q.z) > g + h || rocks.some((b) => b.y0 < g + h && Math.max(b.y1, b.y2) > g + h && sdPolygon(q, b.points) < 0.15))) gaps.push(`${p.x.toFixed(1)}, ${p.z.toFixed(1)}: ${h.toFixed(1)} of ${high.toFixed(1)}`); } } expect(gaps).toEqual([]);
    for (const b of rocks) for (const p of b.points) { expect(p.x < -4.6 || p.x > 5.15).toBe(true); expect(p.z).toBeLessThan(SCHOOL.z0 + 1.5); }
    const tops = climbs(solids); for (let z = -40; z < -11; z += 0.5) for (const x of [-3, 0, 3, 4.3]) expect(tops.topAt(x, z, land(x, z) + 0.4)).toBeLessThan(land(x, z) + 0.2);
  });
  it('is painted on the road: a crosswalk from edge to edge, and one broken line', () => { town.age = 0; const m = placed('school', { ...SCHOOL_AT }).marks(real), at = m.map((q) => ({ x: q.x - SCHOOL_AT.x, z: q.z - SCHOOL_AT.z })); expect(m.every((q) => q.pic === 'bar' && q.on === 'street')).toBe(true); expect(at.filter((q) => Math.abs(q.z - PAINT_.cross.z) < 1e-6).length).toBe(8); expect(m.length).toBeGreaterThan(25); for (const q of at) expect(Math.abs(q.x)).toBeLessThan(3.5); });
  it('has the yellow line of the real road there, and not the two of a street as well', () => { const all = AREA.layout.unpainted!, m = placed('school', { ...SCHOOL_AT }).marks(real).filter((q) => q.ux === 0 && q.uz === 1 && Math.abs(q.w - PAINT_.line.wide) < 1e-6); expect(m.length).toBeGreaterThan(20); for (const q of m) expect(all.some((b) => q.x > b.x0 && q.x < b.x1 && q.z > b.z0 && q.z < b.z1)).toBe(true); });
  it('has a pole at the foot of the rock, clear of the road and of the rock, and its wire goes across to another', () => {
    const spots = SCHOOL_POLES.map((p) => ({ x: p.x + SCHOOL_AT.x, z: p.z + SCHOOL_AT.z })), last = spots.flatMap((s) => AREA.clutter.items.filter((i) => i.x === s.x && i.z === s.z)); expect(last.map(({ x, z }) => ({ x, z }))).toEqual(spots); expect(AREA.clutter.wires.some(([a, b]) => a === last[0] && b === last[1])).toBe(true); expect(AREA.clutter.wires.filter((w) => w.includes(last[0])).length).toBe(2);
    for (const p of SCHOOL_POLES) { expect(Math.abs(p.x)).toBeGreaterThan(4.5); for (const b of rocksOf(land, FLOOR)) expect(sdPolygon(p, b.points)).toBeGreaterThan(0.15); for (const i of AREA.clutter.items) if (!last.includes(i)) expect(sdPolygon({ x: p.x + SCHOOL_AT.x, z: p.z + SCHOOL_AT.z }, i.points)).toBeGreaterThan(0.3); }
  });
  it('is not there for somebody who built on that spot', () => { expect(schoolFits([])).toBe(true); expect(schoolFits([middle(WINGS[0])])).toBe(false); expect(schoolFits([{ x: 0, z: 0 }])).toBe(false); expect(schoolFits([{ x: 40, z: 80 }])).toBe(true); expect(fieldFits([{ x: STAND.x, z: STAND.z - 2 }])).toBe(false); expect(fieldFits([{ x: 0, z: 0 }])).toBe(true); });
});
describe('its field', () => {
  it('the track goes all the way round and stays off the grass inside', () => {
    const track = fieldGround().filter((q) => q.gravel); expect(track.length).toBe(2);
    for (let a = 2; a < 360; a += 5) { const c = Math.cos((a * Math.PI) / 180), s = Math.sin((a * Math.PI) / 180); let hit = 0; for (let r = 10; r < 100; r += 0.4) { const p = { x: c * r, z: s * r }; if (track.some((q) => sdPolygon(p, q.gravel as Pt[]) < 0)) { hit++; expect(outOfTrack(p.x, p.z)).toBeLessThan(0.2); expect(outOfTrack(p.x, p.z, true)).toBeGreaterThan(-0.2); } } expect(hit).toBeGreaterThan(6); }
  });
  it('the stand and the board are beside it, the goals inside the track', () => { for (const x of [-STAND.long / 2, 0, STAND.long / 2]) expect(outOfTrack(STAND.x + x, STAND.z)).toBeGreaterThan(0.8); expect(outOfTrack(BOARD.x, BOARD.z)).toBeGreaterThan(0.5); for (const q of GOALS_) for (const s of [-1, 1]) expect(outOfTrack(q.x, q.z + (s * q.apart) / 2, true)).toBeLessThan(0); expect(outOfTrack(TRACK.long / 2 + 1, 0)).toBeCloseTo(1, 5); });
});
describe('one call sets a piece down', () => {
  const crew = () => ({ shell: new Kit(), trim: new Kit(), panes: new Panes() }), corners = (k: Kit) => { const p = k.geometry().getAttribute('position'); return Array.from({ length: p.count }, (_, i) => [p.getX(i), p.getY(i), p.getZ(i)]); };
  it('there and back again', () => { const p = outOf(TURNED, 12, -7), q = into(TURNED, p.x, p.z); expect(q.x).toBeCloseTo(12, 9); expect(q.z).toBeCloseTo(-7, 9); });
  it('turned, all of the school is where its own outline is', () => { const c = crew(); placed('school', TURNED).draw(() => c, () => 20); const all = corners(c.shell); expect(all.length).toBeGreaterThan(2000); for (const [x, , z] of all) { const q = into(TURNED, x, z); expect(Math.min(sdPolygon(q, SCHOOL_ROUND) - 1.7, Math.max(Math.abs(q.x) - 24, Math.abs(q.z + 2) - 44))).toBeLessThan(1e-4); } const f = crew(); placed('field', TURNED).draw(() => f, () => 20); for (const k of [f.shell, f.trim]) for (const [x, , z] of corners(k)) { const q = into(TURNED, x, z); expect(outOfTrack(q.x, q.z)).toBeLessThan(8); } expect(c.shell.base).toBeNull(); expect(c.panes.base).toBeNull(); });
  it('turned, what stops you is where it is drawn', () => { const a = placed('school', TURNED).solids(() => 20).solids, own = schoolSolids(() => 20).solids; expect(a.length).toBe(own.length); a.forEach((s, i) => s.points.forEach((q, k) => { const w = into(TURNED, q.x, q.z); expect(w.x).toBeCloseTo(own[i].points[k].x, 6); expect(w.z).toBeCloseTo(own[i].points[k].z, 6); expect(s.y1).toBeCloseTo(own[i].y1, 6); })); });
  it('turned, the ground is bare where it stands and nowhere else', () => { const all = placed('field', TURNED).bare; expect(all.length).toBeGreaterThan(5); for (const b_ of all) for (let k = 0; k < 40; k++) { const x = b_.x0 + ((b_.x1 - b_.x0) * ((k * 7) % 40)) / 40, z = b_.z0 + ((b_.z1 - b_.z0) * k) / 40, q = into(TURNED, x, z); if (b_.inside!(x, z)) expect(outOfTrack(q.x, q.z)).toBeLessThan(6); } });
  it('is not there at all where somebody built', () => { const at = outOf(TURNED, -20, 1); expect(placed('school', TURNED, [], [at]).solids(() => 20).solids).toEqual([]); expect(placed('school', TURNED, [], [outOf(TURNED, 0, 60)]).solids(() => 20).solids.length).toBeGreaterThan(5); });
  it('the last arrow is in under the school, on its wall, and points up the road to the side of +z', () => { const m = placed('school', TURNED).marks(() => 20).find((q) => q.pic === 'wall2')!, q = into(TURNED, m.x, m.z), to = into(TURNED, m.x + m.ux, m.z + m.uz); expect(q.x).toBeCloseTo(SCHOOL.b, 1); expect(to.z - q.z).toBeCloseTo(1, 6); expect(m.y - m.h / 2).toBeGreaterThan(20.9); expect(m.y + m.h / 2).toBeLessThan(floorOf(() => 20) - SCHOOL.front); });
  it('papers hang on the boards and on the fence at the gate, at the height of eyes', () => { const paper = placed('field', BALL).marks(real).filter((m) => m.paper); expect(paper.length).toBeGreaterThan(8); for (const m of paper) expect(Math.abs(m.y - real(m.x, m.z) - 1.4)).toBeLessThan(0.35); });
  it('nothing people wrote was there before', () => { town.age = 0; expect(placed('school', BALL).marks(real).filter((m) => m.pic !== 'bar')).toEqual([]); expect(placed('field', BALL).marks(real)).toEqual([]); });
});
describe('its shape', () => {
  const build = (age: number, both = false) => { town.age = age; const pair = { shell: new Kit(), trim: new Kit(), panes: new Panes() }; for (const k of [pair.shell, pair.trim]) k.age = age; raiseSchool(() => pair, land); if (both) raiseField(() => pair, grass); return pair; };
  it('is made of whole numbers of whole things', () => { for (const age of [0, 1]) { const { shell, trim } = build(age, true); for (const k of [shell, trim]) { const p = k.geometry().getAttribute('position'); for (let i = 0; i < p.count; i++) expect(Number.isFinite(p.getX(i) + p.getY(i) + p.getZ(i))).toBe(true); } expect(shell.triangles + trim.triangles).toBeLessThan(26000); } });
  it('hangs nothing lower over the road than a truck needs, and puts nothing on it', () => { for (const age of [0, 1]) { const { shell, trim } = build(age); for (const k of [shell, trim]) { const p = k.geometry().getAttribute('position'); for (let i = 0; i < p.count; i++) if (Math.abs(p.getX(i)) < 3.5 && p.getZ(i) > SCHOOL.z0 - 8 && p.getZ(i) < SCHOOL.z1 + 40) { const up = p.getY(i) - land(p.getX(i), p.getZ(i)); if (up > 0.02) expect(up).toBeGreaterThan(CLEAR); } } } });
  it('stands inside what it says it takes, but for the walls and the rocks of the cut', () => { const { shell } = build(1), p = shell.geometry().getAttribute('position'); for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); if (Math.abs(x) > 20 || (z > SCHOOL.z0 && z < SCHOOL.z1)) expect(sdPolygon({ x, z }, SCHOOL_ROUND)).toBeLessThan(6); else { expect(z).toBeGreaterThan(-44); expect(z).toBeLessThan(60); } } });
  it('has the same posts where one sees them and where one runs into them', () => { for (const r of ROWS) for (const x of SCHOOL.posts) expect(solids.filter((s) => s.y0 < land(x, r.z) && sdPolygon({ x, z: r.z }, s.points) < 0).length).toBe(1); });
  it('is whole and has all its letters at age 0', () => { const { trim } = build(0), old = build(1); expect(trim.triangles).toBeGreaterThan(old.trim.triangles - 400); });
});
