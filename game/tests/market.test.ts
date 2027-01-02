import { describe, expect, it } from 'vitest';
import { sdPolygon } from '../src/land/valley/geom';
import { isCar } from '../src/world/clutter';
import { AREA } from '../src/world/concrete';
import { STATION } from '../src/world/homes';
import { BOARD, POPUPS, PUMPS, PYLON, RACKS, STALLS, marketOf, marketSolids } from '../src/world/market';
import { along, street } from '../src/world/plots';
import { rect } from '../src/world/west';

const roads = AREA.layout.roads!, station = AREA.plots[AREA.first!.plots + STATION.n], all = marketOf([]), cars = AREA.clutter.items.filter((i) => isCar(i.kind));
describe('the swap meet and the gas station', () => {
  it('has its stalls in the field, off the road and off the bank, and never two in one place', () => {
    expect(STALLS.length).toBeGreaterThan(20); expect(new Set(STALLS.map((s) => s.roof)).size).toBe(3); expect(new Set(POPUPS.map((p) => p.state)).size).toBe(3);
    for (const s of STALLS) { const r = rect(s, 3.6, 3.4); for (const c of r) { expect(street(c, roads).d, `${s.nth}`).toBeGreaterThan(0.2); expect(c.z).toBeLessThan(511); expect(c.x).toBeGreaterThan(-1224); expect(c.x).toBeLessThan(-1062); } for (const o of STALLS) if (o !== s) expect(Math.hypot(o.x - s.x, o.z - s.z)).toBeGreaterThan(4.4); }
  });
  it('can be driven into, and along the dirt road past it', () => {
    const s = marketSolids(all, () => 10), stop = [...s.solids, ...s.mesh].filter((v) => v.y0 < 12).map((v) => v.points); for (let z = 484; z < 499; z += 1) for (const p of stop) expect(sdPolygon({ x: -1157, z }, p), `way in ${z}`).toBeGreaterThan(1.3);
    for (const r of roads) for (const p of [BOARD, PYLON, ...RACKS]) for (const c of rect(p, 3.4, 0.3)) expect(street(c, [r]).d).toBeGreaterThan(0);
  });
  it('has its cars on free ground', () => { for (const c of cars.filter((v) => v.x > -1200 && v.x < -960 && v.z > 480 && v.z < 520)) { for (const p of [...all.west.tables.map((t) => rect(t, t.long, t.wide)), ...all.west.things.map((t) => rect(t, t.long, t.wide)), station.p, ...PUMPS.at.map((u) => rect({ ...PUMPS, x: PUMPS.x + u }, 0.8, 1.1))]) for (const q of [...c.points, c]) expect(sdPolygon(q, p), `${c.kind} ${c.x}`).toBeGreaterThan(0.1); } });
  it('has the station where the survey has it, under its old number, with the pumps before its door', () => { const d = along(station.sides[station.front], station.door, 1); expect(d.z).toBeLessThan(502); expect(Math.hypot(d.x - PUMPS.x, d.z - PUMPS.z)).toBeLessThan(7); for (const c of rect(PUMPS, PUMPS.long, PUMPS.wide)) expect(sdPolygon(c, station.p)).toBeGreaterThan(0.3); });
  it('makes room for what somebody built there before', () => { const p = POPUPS[0]; expect(marketOf([p]).popups.length).toBe(all.popups.length - 1); });
});
