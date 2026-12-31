import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { afterEach, describe, expect, it } from 'vitest';
import { sampleHeight, type HeightGrid } from '../src/land/valley/generate/shape';
import { sdPolygon } from '../src/land/valley/geom';
import { unpack } from '../src/land/valley/real';
import type { Pt } from '../src/land/valley/types';
import { town } from '../src/world/age';
import { climbs } from '../src/world/climbs';
import { into, outOf, placed, type Place } from '../src/world/grounds';
import { Kit } from '../src/world/kit';
import { Panes } from '../src/world/panes';
import { BOARD, CLEAR, GOALS_, SCHOOL, SCHOOL_ROUND, STAND, TRACK, WINGS, fieldFits, fieldGround, floorOf, outOfTrack, schoolFits, schoolSolids } from '../src/world/school';
import { raiseField, raiseSchool } from '../src/world/schoolView';

const b = gunzipSync(readFileSync('public/assets/map/land.dat'));
const g: HeightGrid = { grid: 2049, size: 1600, cell: 1600 / 2048, h: unpack(b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer, 2049, 0.02, -100) };
/** Real ground to try it on: a street that falls a little, and the town's ball field. The pieces themselves know nothing of it. */
const real = (x: number, z: number) => sampleHeight(g, x, z), STREET: Place = { x: -261, z: 194.5, yaw: 0 }, BALL: Place = { x: -235, z: 109, yaw: 0 }, TURNED: Place = { x: -235, z: 109, yaw: 0.7 };
const land = (x: number, z: number) => real(x + STREET.x, z + STREET.z), grass = (x: number, z: number) => real(x + BALL.x, z + BALL.z), solids = schoolSolids(land), FLOOR = floorOf(land), under: Pt[] = [];
for (let z = SCHOOL.z0 - 1; z <= SCHOOL.z1 + 1; z += 0.5) for (let x = -5; x <= 5; x += 0.5) under.push({ x: SCHOOL.x + x, z });
const middle = (p: readonly Pt[]) => ({ x: p.reduce((s, v) => s + v.x, 0) / p.length, z: p.reduce((s, v) => s + v.z, 0) / p.length });
afterEach(() => { town.age = 1; });

describe('the school over the road', () => {
  it('a loot truck with a man on its bed gets through under it, over the whole width', () => { for (const p of under) expect(FLOOR - SCHOOL.beam - land(p.x, p.z)).toBeGreaterThan(CLEAR); });
  it('nothing solid stands in the street, nor on a walk beside it', () => {
    for (const p of under.filter((q) => Math.abs(q.x) <= 4.9)) for (const s of solids) if (s.y0 < land(p.x, p.z) + CLEAR - 0.1) expect(sdPolygon(p, s.points)).toBeGreaterThan(0);
    for (let z = -8; z <= 8; z += 0.5) for (const x of [-7.1, 7.1]) for (const s of solids) if (s.y0 < land(x, z) + 2) expect(sdPolygon({ x, z }, s.points)).toBeGreaterThan(0.9);
  });
  it('one walks through under the floor, and does not step up onto it', () => { const tops = climbs(solids); for (let z = SCHOOL.z0 - 4; z < SCHOOL.z1 + 4; z += 0.5) { const y = land(0, z), up = tops.topAt(0, z, y + 0.4); expect(up).toBeLessThan(y + 0.5); } });
  it('its upper floor lies over the ground everywhere', () => { for (const w of WINGS) for (const p of w) expect(land(p.x, p.z)).toBeLessThan(FLOOR - 1.5); });
  it('is not there for somebody who built on that spot', () => { expect(schoolFits([])).toBe(true); expect(schoolFits([middle(WINGS[0])])).toBe(false); expect(schoolFits([{ x: 0, z: 0 }])).toBe(false); expect(schoolFits([{ x: 40, z: 80 }])).toBe(true); expect(fieldFits([{ x: STAND.x, z: STAND.z - 2 }])).toBe(false); expect(fieldFits([{ x: 0, z: 0 }])).toBe(true); });
});
describe('its field', () => {
  it('the track goes all the way round and stays off the grass inside', () => {
    const track = fieldGround().filter((q) => q.gravel); expect(track.length).toBe(2);
    for (let a = 2; a < 360; a += 5) { const c = Math.cos((a * Math.PI) / 180), s = Math.sin((a * Math.PI) / 180); let hit = 0; for (let r = 10; r < 60; r += 0.4) { const p = { x: c * r, z: s * r }; if (track.some((q) => sdPolygon(p, q.gravel as Pt[]) < 0)) { hit++; expect(outOfTrack(p.x, p.z)).toBeLessThan(0.2); expect(outOfTrack(p.x, p.z, true)).toBeGreaterThan(-0.2); } } expect(hit).toBeGreaterThan(6); }
  });
  it('the stand and the board are beside it, the goals inside the track', () => { for (const x of [-STAND.long / 2, 0, STAND.long / 2]) expect(outOfTrack(STAND.x + x, STAND.z)).toBeGreaterThan(0.8); expect(outOfTrack(BOARD.x, BOARD.z)).toBeGreaterThan(0.5); for (const q of GOALS_) for (const s of [-1, 1]) expect(outOfTrack(q.x, q.z + (s * q.apart) / 2, true)).toBeLessThan(0); expect(outOfTrack(TRACK.long / 2 + 1, 0)).toBeCloseTo(1, 5); });
});
describe('one call sets a piece down', () => {
  const crew = () => ({ shell: new Kit(), trim: new Kit(), panes: new Panes() }), corners = (k: Kit) => { const p = k.geometry().getAttribute('position'); return Array.from({ length: p.count }, (_, i) => [p.getX(i), p.getY(i), p.getZ(i)]); };
  it('there and back again', () => { const p = outOf(TURNED, 12, -7), q = into(TURNED, p.x, p.z); expect(q.x).toBeCloseTo(12, 9); expect(q.z).toBeCloseTo(-7, 9); });
  it('turned, all of the school is where its own outline is', () => { const c = crew(); placed('school', TURNED).draw(() => c, () => 20); const all = corners(c.shell); expect(all.length).toBeGreaterThan(2000); for (const [x, , z] of all) { const q = into(TURNED, x, z); expect(sdPolygon(q, SCHOOL_ROUND)).toBeLessThan(1.7); } const f = crew(); placed('field', TURNED).draw(() => f, () => 20); for (const k of [f.shell, f.trim]) for (const [x, , z] of corners(k)) { const q = into(TURNED, x, z); expect(outOfTrack(q.x, q.z)).toBeLessThan(8); } expect(c.shell.base).toBeNull(); expect(c.panes.base).toBeNull(); });
  it('turned, what stops you is where it is drawn', () => { const a = placed('school', TURNED).solids(() => 20).solids, own = schoolSolids(() => 20); expect(a.length).toBe(own.length); a.forEach((s, i) => s.points.forEach((q, k) => { const w = into(TURNED, q.x, q.z); expect(w.x).toBeCloseTo(own[i].points[k].x, 6); expect(w.z).toBeCloseTo(own[i].points[k].z, 6); expect(s.y1).toBeCloseTo(own[i].y1, 6); })); });
  it('turned, the ground is bare where it stands and nowhere else', () => { const all = placed('field', TURNED).bare; expect(all.length).toBeGreaterThan(5); for (const b_ of all) for (let k = 0; k < 40; k++) { const x = b_.x0 + ((b_.x1 - b_.x0) * ((k * 7) % 40)) / 40, z = b_.z0 + ((b_.z1 - b_.z0) * k) / 40, q = into(TURNED, x, z); if (b_.inside!(x, z)) expect(outOfTrack(q.x, q.z)).toBeLessThan(6); } });
  it('is not there at all where somebody built', () => { const at = outOf(TURNED, -20, 1); expect(placed('school', TURNED, [], [at]).solids(() => 20).solids).toEqual([]); expect(placed('school', TURNED, [], [outOf(TURNED, 0, 60)]).solids(() => 20).solids.length).toBeGreaterThan(5); });
  it('the last arrow is in under the school, on its wall, and points along the street to the side of -z', () => { const m = placed('school', TURNED).marks(() => 20).find((q) => q.pic === 'wall2')!, q = into(TURNED, m.x, m.z), to = into(TURNED, m.x + m.ux, m.z + m.uz); expect(q.x).toBeCloseTo(SCHOOL.x - SCHOOL.gate, 1); expect(to.z - q.z).toBeCloseTo(-1, 6); expect(m.y - m.h / 2).toBeGreaterThan(20.9); expect(m.y + m.h / 2).toBeLessThan(floorOf(() => 20) - SCHOOL.beam); });
  it('papers hang on the boards and on the fence at the gate, at the height of eyes', () => { const paper = placed('field', BALL).marks(real).filter((m) => m.paper); expect(paper.length).toBeGreaterThan(8); for (const m of paper) expect(Math.abs(m.y - real(m.x, m.z) - 1.4)).toBeLessThan(0.35); });
  it('nothing people wrote was there before', () => { town.age = 0; expect(placed('school', BALL).marks(real)).toEqual([]); expect(placed('field', BALL).marks(real)).toEqual([]); });
});
describe('its shape', () => {
  const build = (age: number, both = false) => { town.age = age; const pair = { shell: new Kit(), trim: new Kit(), panes: new Panes() }; for (const k of [pair.shell, pair.trim]) k.age = age; raiseSchool(() => pair, land); if (both) raiseField(() => pair, grass); return pair; };
  it('is made of whole numbers of whole things', () => { for (const age of [0, 1]) { const { shell, trim } = build(age, true); for (const k of [shell, trim]) { const p = k.geometry().getAttribute('position'); for (let i = 0; i < p.count; i++) expect(Number.isFinite(p.getX(i) + p.getY(i) + p.getZ(i))).toBe(true); } expect(shell.triangles + trim.triangles).toBeLessThan(26000); } });
  it('hangs nothing lower over the street than a truck needs', () => {
    const { shell, trim } = build(1);
    for (const k of [shell, trim]) { const p = k.geometry().getAttribute('position'); for (let i = 0; i < p.count; i++) if (Math.abs(p.getX(i) - SCHOOL.x) < 4.9 && true) expect(p.getY(i) - land(p.getX(i), p.getZ(i))).toBeGreaterThan(p.getY(i) > FLOOR ? 0 : CLEAR - 0.02); }
  });
  it('stands inside what it says it takes', () => { const { shell } = build(1), p = shell.geometry().getAttribute('position'); for (let i = 0; i < p.count; i++) expect(sdPolygon({ x: p.getX(i), z: p.getZ(i) }, SCHOOL_ROUND)).toBeLessThan(1.7); });
});
