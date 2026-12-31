import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { afterEach, describe, expect, it } from 'vitest';
import { sampleHeight, type HeightGrid } from '../src/land/valley/generate/shape';
import { sdPolygon } from '../src/land/valley/geom';
import { unpack } from '../src/land/valley/real';
import type { Pt } from '../src/land/valley/types';
import { town } from '../src/world/age';
import { climbs } from '../src/world/climbs';
import { CLUTTER } from '../src/world/concrete';
import { into } from '../src/world/grounds';
import { Kit } from '../src/world/kit';
import { Panes } from '../src/world/panes';
import { fieldSolids, outOfTrack } from '../src/world/school';
import { BUS, BUS_, GATE, HELI, PAD, PIECE, WAY_IN, roundOf, spotOf, busFloor, zoneGround, zoneOf, zoneSolids, type Part } from '../src/world/zone';
import { raiseZone } from '../src/world/zoneView';

const b = gunzipSync(readFileSync('public/assets/map/land.dat'));
const g: HeightGrid = { grid: 2049, size: 1600, cell: 1600 / 2048, h: unpack(b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer, 2049, 0.02, -100) };
/** Real ground to try it on, with what stands there: the town's ball field. */
const BALL = { x: -235, z: 109, yaw: 0 }, land = (x: number, z: number) => sampleHeight(g, x + BALL.x, z + BALL.z), busy = CLUTTER.items.filter((i) => i.kind !== 'paper').map((i) => i.points.map((q) => into(BALL, q.x, q.z))), parts = zoneOf(busy), { solids, mesh, hard } = zoneSolids(parts, land), all = [...solids, ...mesh], of = (k: Part['kind']) => parts.filter((p) => p.kind === k);
/** Whether somebody this wide can stand here. */
const free = (p: Pt, r: number) => all.every((s) => s.y0 > land(p.x, p.z) + 1.7 || s.y1 < land(p.x, p.z) + 0.3 || sdPolygon(p, s.points) > r);
/** Whether there is a way for somebody `r` wide from one spot to the other, over the field and past its gate. */
function reaches(from: Pt, to: Pt, r: number): boolean { const S = 0.5, key = (i: number, j: number) => `${i},${j}`, seen = new Set<string>(), todo: [number, number][] = [[0, 0]]; seen.add('0,0'); while (todo.length) { const [i, j] = todo.pop()!, p = { x: from.x + i * S, z: from.z + j * S }; if (Math.hypot(p.x - to.x, p.z - to.z) < 0.8) return true; for (const [a, c] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const q = { x: p.x + a * S, z: p.z + c * S }, k = key(i + a, j + c); if (seen.has(k) || q.x < -65 || q.x > 65 || q.z < -39 || q.z > 41 || !free(q, r)) continue; seen.add(k); todo.push([i + a, j + c]); } } return false; }
afterEach(() => { town.age = 1; });

describe('what was set up on the field', () => {
  it('was not there before', () => { town.age = 0; expect(zoneOf(busy)).toEqual([]); });
  it('has all of it: tents standing and fallen in, tables, lists, lamps, a bus, a helicopter on its circle', () => { expect(of('tent').length).toBeGreaterThanOrEqual(5); expect(of('sunk').length).toBeGreaterThanOrEqual(2); expect(of('ribs').length).toBeGreaterThan(0); for (const [k, n] of [['table', 3], ['board', 2], ['mast', 4], ['bus', 1], ['heli', 1], ['pad', 1]] as const) expect(of(k).length).toBe(n); });
  it('no two things stand in each other, and none in what was there first', () => {
    const big = parts.filter((p) => !['pad', 'table', 'canopy'].includes(p.kind)); for (const p of big) for (const q of big) if (p !== q && !(p.kind === 'panel' && q.kind === 'panel')) for (const c of roundOf(p)) expect(sdPolygon(c, roundOf(q)), `${p.kind} ${q.kind}`).toBeGreaterThan(0.2);
    for (const s of all) for (const o of busy) { for (const c of s.points) expect(sdPolygon(c, o)).toBeGreaterThan(0.25); for (const c of o) expect(sdPolygon(c, s.points)).toBeGreaterThan(0.25); }
    for (const s of fieldSolids(land)) for (const o of all) for (const c of o.points) expect(sdPolygon(c, s.points)).toBeGreaterThan(0.4);
  });
  it('all of it is on the field or just outside its track', () => { for (const p of parts) for (const c of roundOf(p)) expect(outOfTrack(c.x, c.z)).toBeLessThan(2.4); });
  it('the gate is wide enough for a truck, which gets as far as the tents and the helicopter', () => {
    for (const s of all) expect(sdPolygon(WAY_IN, s.points)).toBeGreaterThan(GATE / 2 - 0.4); const lane = { x: 18, z: -1 };
    expect(reaches({ x: 18, z: 37 }, lane, 1.3)).toBe(true); expect(reaches(lane, spotOf(HELI, 0, 4), 1.3)).toBe(true);
  });
  it('the dead get through the fence every few steps, and into every tent', () => {
    for (const p of of('tent')) expect(reaches({ x: -15, z: 37 }, spotOf(p, 0.6, 2), 0.35), `${p.x} ${p.z}`).toBe(true);
    const up = of('panel').filter((p) => p.state < 2); expect(up.length).toBeGreaterThan(12); for (const p of up) { let row = 1; for (const s of [-1, 1]) for (let k = 1; k < 20; k++) { const at = spotOf(p, s * k * PIECE, 0); if (!up.some((q) => Math.hypot(q.x - at.x, q.z - at.z) < 1.2 + k * 0.1)) break; row++; } expect(row).toBeLessThan(9); }
  });
  it('one can step into the bus, walk to its back, and stand up in there', () => {
    const tops = climbs(all), floor = busFloor(parts, land); let y = land(BUS.x, BUS.z); const base = y; let [u, v] = [2.7, 1.9];
    for (const [a, c] of [[2.55, 0], [-4.6, 0]]) for (let k = 0; k < 90 && Math.hypot(a - u, c - v) > 0.04; k++) { const d = Math.max(0.1, Math.hypot(a - u, c - v)); u += ((a - u) / d) * 0.1; v += ((c - v) / d) * 0.1; const p = spotOf(BUS, u, v), was = y; y = Math.max(Math.abs(v) < BUS_.half ? -1e9 : land(p.x, p.z), floor(p.x, p.z, y)); expect(y - was).toBeLessThan(0.4); expect(tops.push(p.x, p.z, 0.3, y), `${u.toFixed(1)} ${v.toFixed(1)}`).toBeNull(); }
    expect(y - base).toBeCloseTo(BUS_.floor, 1); expect(floor(BUS.x, BUS.z, base)).toBe(-Infinity); expect(hard.length).toBeGreaterThan(3);
  });
  it('makes room for what somebody built there, and keeps the rest', () => { const p = of('tent')[0], rest = zoneOf(busy, [{ x: p.x + 1, z: p.z }]); expect(rest.some((q) => q.kind === 'tent' && q.x === p.x)).toBe(false); expect(rest.length).toBe(parts.length - 1); expect(zoneOf(busy, [{ x: PAD.x + 6, z: PAD.z }]).some((q) => q.kind === 'heli')).toBe(false); });
  it('no grass in the tents', () => { expect(zoneGround(parts).length).toBe(of('tent').length + 2); });
});
describe('its shape', () => {
  const build = (list: Part[]) => { const pair = { shell: new Kit(), trim: new Kit(), panes: new Panes() }; raiseZone(list, () => pair, land); return pair; }, kinds = [...new Set(parts.map((p) => p.kind))];
  it.each(kinds)('every face of a %s looks the way it is lit', (kind) => {
    const pair = build(parts.filter((p) => p.kind === kind)); for (const k of [pair.shell, pair.trim]) { if (!k.triangles) continue; const q = k.geometry(), p = q.getAttribute('position'), n = q.getAttribute('normal'), ix = q.index!; let bad = 0;
      for (let i = 0; i < ix.count; i += 3) { const [a, c, d] = [0, 1, 2].map((e) => ix.getX(i + e)), v = (e: number) => [p.getX(e), p.getY(e), p.getZ(e)], A = v(a), B = v(c), C = v(d), u = B.map((s, e) => s - A[e]), w = C.map((s, e) => s - A[e]), m = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...m); expect(Number.isFinite(l)).toBe(true); if (l < 1e-6) continue; const lit = [0, 1, 2].map((e) => (n.getX(a) + n.getX(c) + n.getX(d)) * (e === 0 ? m[0] : 0) + (n.getY(a) + n.getY(c) + n.getY(d)) * (e === 1 ? m[1] : 0) + (n.getZ(a) + n.getZ(c) + n.getZ(d)) * (e === 2 ? m[2] : 0)).reduce((s, x) => s + x, 0) / l; if (lit < -0.3) bad++; }
      expect(bad / (ix.count / 3)).toBeLessThan(0.01); }
  });
  it('costs little', () => { const { shell, trim } = build(parts); expect(shell.triangles).toBeLessThan(22000); expect(trim.triangles).toBeLessThan(30000); if (process.env.ZONE_OUT) throw new Error(`${shell.triangles} ${trim.triangles} ${kinds.map((k) => { const q = build(parts.filter((p) => p.kind === k)); return `${k}:${of(k).length}:${q.shell.triangles}+${q.trim.triangles}`; }).join(' ')}`); });
});
