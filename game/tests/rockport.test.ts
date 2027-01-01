import { existsSync, readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { feeding, Herds, ROCKPORT_HERDS, type Place } from '../src/animals/herds';
import { sampleHeight, type HeightGrid } from '../src/land/valley/generate/shape';
import { sdPolygon } from '../src/land/valley/geom';
import { unpack } from '../src/land/valley/real';
import type { Road } from '../src/land/valley/types';
import { AREAS, BUILT } from '../src/menu/region';
import { campSolids, campsOf, CLEARED } from '../src/world/camps';
import { closures } from '../src/world/closures';
import { AREA as FIRST } from '../src/world/concrete';
import { insideOf } from '../src/world/inside';
import { gateBy, GATES, LEAVES, TOWNS, type PlaceId } from '../src/world/places';
import { street } from '../src/world/plots';
import { AREA } from '../src/world/rockport';
import { deckOf, onDeck, walls } from '../src/world/solid';

const read = (f: string) => { const b = gunzipSync(readFileSync(`public/assets/map/rockport/${f}.dat`)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer; };
const g: HeightGrid = { grid: 2049, size: 1600, cell: 1600 / 2048, h: unpack(read('land'), 2049, 0.02, -100) }, land = (x: number, z: number) => sampleHeight(g, x, z), M = 1025, wet = new Uint8Array(read('water'), 0, M * M);
const isWet = (x: number, z: number) => wet[Math.round(((z + 800) / 1600) * (M - 1)) * M + Math.round(((x + 800) / 1600) * (M - 1))] > 0, roads = AREA.layout.roads as Road[], CAMPS = campsOf('rockport');
const far = (p: { x: number; z: number }) => Math.max(Math.abs(p.x), Math.abs(p.z));

describe('the land around Rockport', () => {
  it('starts every visit on dry ground, outside the walls', () => { for (const { name, pos } of AREA.layout.viewpoints) { expect(isWet(pos.x, pos.z), name).toBe(false); for (const q of AREA.plots) expect(sdPolygon(pos, q.p), name).toBeGreaterThan(0.35); } });
  it('has a town, a big river and one bridge over it, high enough to stay dry', () => {
    expect(AREA.plots.length).toBeGreaterThan(70); expect(AREA.bridges).toHaveLength(1); expect(wet.reduce((n, v) => n + (v ? 1 : 0), 0)).toBeGreaterThan(50000);
    const [b] = AREA.bridges, deck = deckOf(b); let over = 0; for (let k = 0; k <= 1; k += 0.02) { const x = b.a.x + (b.b.x - b.a.x) * k, z = b.a.z + (b.b.z - b.a.z) * k; if (isWet(x, z)) over++; expect(onDeck(deck, x, z)).toBeGreaterThan(land(x, z) - 0.3); } expect(over).toBeGreaterThan(25);
  });
  it('has streets that stay on land and out of the houses', () => { for (const r of roads) for (const p of r.points) if (far(p) < 798) { expect(isWet(p.x, p.z), r.name).toBe(false); for (const q of AREA.plots) if (Math.hypot(q.p[0].x - p.x, q.p[0].z - p.z) < 60) expect(sdPolygon(p, q.p)).toBeGreaterThan(r.half); } });
  it('has a few houses you can go into, on a floor over the ground', () => { for (const o of AREA.open) { expect(o.plot).toBeGreaterThanOrEqual(0); const s = insideOf(AREA.plots[o.plot], o.plan, land); expect(s.doors.length).toBe(2); expect(s.W).toBeGreaterThan(6); expect(s.D).toBeGreaterThan(6); } });
  it('has camps on flat dry ground, off the roads and away from houses', () => {
    for (const c of CAMPS) { const h: number[] = []; for (let a = 0; a < 6.28; a += 0.4) for (let r = 0; r <= CLEARED; r++) { const x = c.x + Math.cos(a) * r, z = c.z + Math.sin(a) * r; h.push(land(x, z)); expect(isWet(x, z)).toBe(false); }
      expect(Math.max(...h) - Math.min(...h), `${c.x},${c.z}`).toBeLessThan(0.9); expect(street(c, roads).d).toBeGreaterThan(CLEARED); for (const q of AREA.plots) expect(sdPolygon(c, q.p)).toBeGreaterThan(15); expect(campSolids(c, land).length).toBeGreaterThan(3); }
  });
  it('has animals to hunt, on dry ground, with the bear well away from people', () => {
    const push = walls(AREA.plots.map((q) => q.p)), place = { heightAt: land, waterDepthAt: (x: number, z: number) => (isWet(x, z) ? 1 : 0), trunksNear: () => [], inside: (x: number, z: number, m = 0) => far({ x, z }) < 800 - m, biomeAt: () => ({ forest: 0.5 }), wallPush: push } as unknown as Place;
    for (const h of [8, 13]) for (const a of new Herds(place, h, 1, ROCKPORT_HERDS).animals) { const at = ROCKPORT_HERDS[a.herd], s = feeding(h) ? at.feed : at.cover; expect(isWet(a.x, a.z), at.name).toBe(false); expect(Math.hypot(a.x - s.x, a.z - s.z), at.name).toBeLessThan(s.r * 3); }
    for (const h of ROCKPORT_HERDS) if (h.kind === 'bear' || h.kind === 'boar') for (const s of [h.feed, h.cover]) { for (const c of CAMPS) expect(Math.hypot(c.x - s.x, c.z - s.z), h.name).toBeGreaterThan(60); for (const q of AREA.plots) expect(Math.hypot(q.p[0].x - s.x, q.p[0].z - s.z), h.name).toBeGreaterThan(150); }
  });
  it('has every file the game asks for', () => { for (const f of ['land', 'level', 'water', 'woods', 'far']) expect(existsSync(`public${AREA.layout.real!.base}${f}.dat`)).toBe(true); });
});

describe('the road between the places', () => {
  const all = { concrete: FIRST, rockport: AREA } satisfies Record<PlaceId, unknown>;
  it('leaves each place by a road, and comes in on one, in a lane with nothing in it', () => {
    for (const [id, a] of Object.entries(all) as [PlaceId, typeof AREA][]) for (const gate of GATES[id]) {
      expect(GATES[gate.to].some((q) => q.to === id)).toBe(true); expect(street(gate, a.layout.roads as Road[]).d).toBeLessThan(0); expect(far(gate)).toBeGreaterThan(780);
      const { arrive } = gate; expect(street(arrive, a.layout.roads as Road[]).d).toBeLessThan(-1.2); expect(gateBy(id, arrive.x, arrive.z, LEAVES + 20)).toBeNull();
      const on = { x: arrive.x + Math.sin(arrive.yaw) * 40, z: arrive.z + Math.cos(arrive.yaw) * 40 }; expect(street(on, a.layout.roads as Road[]).d).toBeLessThan(-0.5); expect(far(on)).toBeLessThan(far(arrive));
      for (const i of a.clutter.items) expect(Math.hypot(i.x - arrive.x, i.z - arrive.z), i.kind).toBeGreaterThan(7);
    }
  });
  it('is open, and every other road out is still closed', () => {
    for (const [id, a] of Object.entries(all) as [PlaceId, typeof AREA][]) {
      const shut = closures(a.layout.roads!, a.layout.size, [], () => 5, GATES[id]), was = closures(a.layout.roads!, a.layout.size, [], () => 5);
      for (const gate of GATES[id]) { expect(Math.min(...shut.map((c) => Math.hypot(c.x - gate.x, c.z - gate.z)))).toBeGreaterThan(30); expect(Math.min(...was.map((c) => Math.hypot(c.x - gate.x, c.z - gate.z)))).toBeLessThan(40); }
      const signs = (l: typeof shut) => l.filter((c) => c.sign).length; expect(signs(was) - signs(shut)).toBe(2); expect(signs(shut)).toBeGreaterThan(1);
    }
  });
  it('is as long as the places are apart, and both are where the big map says', () => { const r = TOWNS.rockport, a = AREAS.find((q) => q.name === r.name)!; expect(Math.hypot(a.x - r.x, a.z - r.z)).toBeLessThan(a.r - BUILT / 2); expect(Math.abs(Math.hypot(r.x, r.z) / 1000 - GATES.concrete[0].km)).toBeLessThan(1.5); });
});
