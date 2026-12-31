import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { beforeAll, describe, expect, it } from 'vitest';
import { cast, type World } from '../src/gun/cast';
import { sdPolygon } from '../src/land/valley/geom';
import { sampleHeight, type HeightGrid } from '../src/land/valley/generate/shape';
import { unpack } from '../src/land/valley/real';
import { DECK_TOP } from '../src/land/valley/types';
import { EDGE, INSET, LITTLE, RIB, banks, columns, feet, inner, joints, legsOf, outer, shotStops, towers, type Arch } from '../src/world/arch';
import { bridge } from '../src/world/bridge';
import { BRIDGES } from '../src/world/concrete';
import { Kit } from '../src/world/kit';
import { AREA as ROCKPORT } from '../src/world/rockport';
import { RAIL, deckOf, onDeck, piers, walls, type Deck } from '../src/world/solid';

const file = (f: string) => { const b = gunzipSync(readFileSync(`public/assets/map/${f}.dat`)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer; };
const old = BRIDGES[1], a: Arch = old.arch!, d: Deck = deckOf(old), W = d.half - INSET;
let g: HeightGrid, level: Float32Array, kind: Uint8Array;
const ground = (x: number, z: number) => sampleHeight(g, x, z), node = (v: number) => Math.min(1024, Math.max(0, Math.round((v + 800) / 1.5625)));
const depth = (x: number, z: number) => { const c = node(z) * 1025 + node(x); return kind[c] ? Math.max(0, level[c] - ground(x, z)) : 0; };
const at = (t: number, side = 0) => ({ x: d.x + d.ux * t - d.uz * side, z: d.z + d.uz * t + d.ux * side }), road = (t: number) => d.y0 + ((d.y1 - d.y0) * t) / d.length + DECK_TOP;

beforeAll(() => {
  g = { grid: 2049, size: 1600, cell: 1600 / 2048, h: unpack(file('land'), 2049, 0.02, -100) };
  level = unpack(file('level'), 1025, 0.02, -100); kind = new Uint8Array(file('water'), 0, 1025 * 1025);
});

describe('the old arch bridge', () => {
  it('is only the old one at the end of town', () => {
    expect(BRIDGES.map((b) => !!b.arch)).toEqual([false, true]); expect(ROCKPORT.bridges.every((b) => !b.arch)).toBe(true);
    expect(legsOf(BRIDGES[0], deckOf(BRIDGES[0]), ground)).toEqual(piers(deckOf(BRIDGES[0]), ground).map((p) => p.points));
  });
  it('leaves the deck where it was', () => {
    const { arch: _, ...plain } = old; expect(deckOf(plain)).toEqual(d); expect(d.half).toBe(3.6); expect(d.length).toBeCloseTo(104, 0);
    expect(onDeck(d, at(61).x, at(61).z)).toBeCloseTo(road(61));
  });
  it('is one flat arch: highest in the middle, the same on both sides, and thicker toward the towers', () => {
    for (let t = 0; t < a.half; t++) { expect(inner(a, a.mid + t)).toBeCloseTo(inner(a, a.mid - t)); expect(inner(a, a.mid + t + 1)).toBeLessThan(inner(a, a.mid + t)); expect(outer(a, a.mid + t) - inner(a, a.mid + t)).toBeGreaterThan(1.8); }
    const rise = inner(a, a.mid) - inner(a, a.mid + a.half); expect((a.half * 2) / rise).toBeGreaterThan(4); expect((a.half * 2) / rise).toBeLessThan(5);
    expect(inner(a, a.mid)).toBeLessThan(EDGE - 2); expect(outer(a, a.mid + 10)).toBeCloseTo(LITTLE.spring, 0); // where it stops being solid, the last small arch comes down to the rib
  });
  it('starts on the banks, out of the water, with three openings at each end', () => {
    const c = columns(a); expect(c).toEqual([a.mid - 20, a.mid - 15, a.mid + 15, a.mid + 20]);
    for (const [t0, t1] of towers(a)) for (const t of [t0, t1]) for (const s of [-W, 0, W]) expect(depth(at(t, s).x, at(t, s).z), `tower at ${t}`).toBeLessThan(0.05);
    for (const t of [a.mid - a.half, a.mid + a.half]) { const { x, z } = at(t); expect(road(t) + inner(a, t)).toBeGreaterThan(level[node(at(a.mid).z) * 1025 + node(at(a.mid).x)] + 3); expect(road(t) + inner(a, t) - ground(x, z)).toBeGreaterThan(-0.5); }
  });
  it('has nothing standing in the river', () => {
    let wet = 0; for (const o of feet(a, d, ground)) for (const p of o) wet = Math.max(wet, depth(p.x, p.z)); expect(wet).toBeLessThan(0.05);
    for (let t = 44; t < 82; t += 0.5) for (const s of [-W, -1, 0, 1, W]) expect(feet(a, d, ground).every((o) => sdPolygon(at(t, s), o) > 0.35)).toBe(true);
    expect(piers(d, ground).some((p) => depth(at(p.t).x, at(p.t).z) > 1)).toBe(true); // as it was before
  });
  it('lets you through under the ways over the banks, between the legs, and not through a tower', () => {
    const push = walls(feet(a, d, ground)); for (const t of [16, 27]) expect(push(at(t).x, at(t).z, 0.35)).toBeNull();
    for (const [t0, t1] of towers(a)) { const m = at((t0 + t1) / 2), out = push(m.x, m.z, 0.35)!; expect(out).not.toBeNull(); expect(push(out.x, out.z, 0.34)).toBeNull(); }
    const [leg] = banks(a, d.length)[0].legs; expect(push(at(leg, W - 0.4).x, at(leg, W - 0.4).z, 0.35)).not.toBeNull(); expect(push(at(leg).x, at(leg).z, 0.35)).toBeNull();
  });
  it('has a rib only where a head would hit it', () => {
    const push = walls(feet(a, d, ground));
    for (let t = a.mid - a.half + 0.5; t < a.mid + a.half; t += 0.5) for (const s of [-1, 1]) { const p = at(t, s * (W - RIB / 2)); if (road(t) + inner(a, t) - ground(p.x, p.z) < 1.8) expect(push(p.x, p.z, 0.35), `${t}`).not.toBeNull(); }
  });
  it('has a parapet that stops a shot and can be looked over', () => {
    const solids = shotStops(a, d, ground), world: World = { solids, heightAt: () => -Infinity, trunksNear: () => [] }, o = at(61), side = { x: -d.uz, y: 0, z: d.ux };
    for (const s of [-1, 1]) for (const t of [3, 30, 61, 88, 101]) { const o = at(t), look = { x: side.x * s, y: 0, z: side.z * s }; expect(cast({ ...o, y: road(t) + 0.7 }, look, 40, world)?.distance).toBeCloseTo(d.half - 0.2, 1); expect(cast({ ...o, y: road(t) + 1.55 }, look, 40, world)).toBeNull(); }
    expect(cast({ ...o, y: road(61) + 0.7 }, { x: d.ux, y: 0, z: d.uz }, 40, world)).toBeNull(); // along the road nothing is in the way
    expect(cast({ ...at(61, 30), y: road(61) - 8 }, { x: -side.x, y: 0, z: -side.z }, 60, world)).toBeNull(); // nor under the arch
    expect(cast({ ...at(61, 30), y: road(61) - 2 }, { x: -side.x, y: 0, z: -side.z }, 60, world)?.distance).toBeCloseTo(30 - W, 1); expect(cast({ ...at(42.7, 30), y: road(42.7) - 2.4 }, { x: -side.x, y: 0, z: -side.z }, 60, world)).toBeNull(); // solid in the middle, open at the ends
    expect(solids.every((s) => s.y1 > s.y0)).toBe(true); expect(RAIL).toBe(1.12);
  });
  it('has its brackets in even steps, and none at a tower', () => {
    const all = joints(a, d.length); expect(all.length).toBeGreaterThan(35); for (const t of all) for (const [t0, t1] of towers(a)) expect(t <= t0 + 1e-6 || t >= t1 - 1e-6).toBe(true);
    const steps = all.slice(1).map((t, i) => t - all[i]).filter((s) => s < 4); expect(Math.max(...steps) - Math.min(...steps)).toBeLessThan(0.2);
  });
  it('is drawn in about as many triangles as before, all of them in their place, and the other bridges as they were', () => {
    const draw = (b: typeof old) => { const k = new Kit(); bridge(k, b, deckOf(b), ground); return k; }, { arch: _, ...plain } = old, now = draw(old), before = draw(plain);
    expect(before.triangles).toBe(5930); expect(now.triangles).toBeLessThan(9000); expect(draw(BRIDGES[0]).triangles).toBe(9896);
    const pos = now.geometry().getAttribute('position'); let far = 0, over = -Infinity, sunk = Infinity;
    for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i), t = (x - d.x) * d.ux + (z - d.z) * d.uz, s = (z - d.z) * d.ux - (x - d.x) * d.uz; expect(Number.isFinite(x + y + z)).toBe(true); far = Math.max(far, Math.abs(s) - d.half, -t, t - d.length); over = Math.max(over, y - road(t)); sunk = Math.min(sunk, y - ground(x, z)); if (Math.abs(s) < d.half - 0.24 && t > 0.1 && t < d.length - 0.1) expect(y - road(t), `in the way at ${t}, ${s}`).toBeLessThan(0.02); }
    expect(far).toBeLessThan(0.45); expect(over).toBeLessThan(5); expect(over).toBeGreaterThan(3.5); expect(sunk).toBeGreaterThan(-12);
  });
});
