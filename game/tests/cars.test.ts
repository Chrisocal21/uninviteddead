import { smashed } from '../src/world/cars/carsView';
import { describe, expect, it } from 'vitest';
import { PIECES, carOf } from '../src/world/cars/body';
import { COLOR_NAMES, FITTING, MODELS, MODEL_NAMES, looksOf } from '../src/world/cars/models';
import { behindWheel, carSpots, frontDoor, isCar, solidOf } from '../src/world/clutter';
import { AREA, CLUTTER, CONCRETE } from '../src/world/concrete';
import { AREA as ROCKPORT } from '../src/world/rockport';

const cars = CLUTTER.items.filter((i) => isCar(i.kind)), far = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z), start = CONCRETE.viewpoints.at(-1)!.pos;
describe('parked cars', () => {
  it('are never bigger than the spot was measured for', () => { const most = { sedan: [4.5, 1.8], wagon: [4.7, 1.82], pickup: [5.2, 1.9] } as const; for (const [kind, all] of Object.entries(FITTING)) for (const m of all) { expect(MODELS[m].long, m).toBeLessThanOrEqual(most[kind as keyof typeof most][0]); expect(MODELS[m].wide, m).toBeLessThanOrEqual(most[kind as keyof typeof most][1]); } expect(Object.values(FITTING).flat().sort()).toEqual([...MODEL_NAMES].sort()); });
  it('has the gold wagon nearest to where you start', () => { const first = cars.filter((c) => c.kind === 'wagon').sort((a, b) => far(a, start) - far(b, start))[0]; expect(first.look).toEqual({ model: 'brick', color: 'gold' }); expect(far(first, start)).toBeLessThan(120); });
  it('never has two of the same in the same color, in either town', () => { for (const all of [cars, ROCKPORT.clutter.items.filter((i) => isCar(i.kind))]) { const seen = new Map<string, number>(); for (const c of all) { const k = `${c.look!.model} ${c.look!.color}`; seen.set(k, (seen.get(k) ?? 0) + 1); } const each = MODEL_NAMES.map((m) => all.filter((c) => c.look!.model === m).length); if (Math.max(...each) <= COLOR_NAMES.length) expect([...seen.values()].every((n) => n === 1)).toBe(true); else expect(Math.max(...seen.values())).toBeLessThanOrEqual(2); } });
  it('is a mix: every model and nearly every color, and no twins side by side', () => {
    expect(new Set(cars.map((c) => c.look!.model)).size).toBe(MODEL_NAMES.length); expect(new Set(cars.map((c) => c.look!.color)).size).toBeGreaterThan(COLOR_NAMES.length - 3);
    let twins = 0; for (const c of cars) { const next = cars.filter((o) => o !== c).sort((a, b) => far(a, c) - far(b, c))[0]; if (far(next, c) < 30 && next.look!.model === c.look!.model) twins++; } expect(twins).toBeLessThan(cars.length * 0.08);
  });
  it('is the same every time, for everybody', () => { const own = CLUTTER.items.slice(0, AREA.first!.items).filter((c) => isCar(c.kind) && !c.line), again = looksOf(own, start); for (const c of own) expect(again.get(c)).toEqual(c.look); });
  it('is drawn whole, inside its own size, and plain from afar', () => {
    for (const m of MODEL_NAMES) for (const lo of [false, true]) {
      const c = carOf(MODELS[m], lo), s = MODELS[m]; let n = 0;
      for (const p of PIECES) for (const q of [c.far[p], c.near[p]]) { n += q.triangles; expect(q.idx.every((i) => i * 3 < q.pos.length), m).toBe(true); expect(q.pos.every(Number.isFinite), m).toBe(true); expect(q.nor.every(Number.isFinite), m).toBe(true); for (let i = 0; i < q.pos.length; i += 3) { expect(Math.abs(q.pos[i]), `${m} long`).toBeLessThan(s.long / 2 + 0.36); expect(q.pos[i + 1], `${m} low`).toBeGreaterThanOrEqual(-0.001); expect(q.pos[i + 1], `${m} high`).toBeLessThan(s.high + 0.28); expect(Math.abs(q.pos[i + 2]), `${m} wide`).toBeLessThan(s.wide / 2 + 0.24); } }
      if (lo) expect(n, m).toBeLessThan(900); else { expect(n, m).toBeLessThan(8600); for (const p of PIECES) expect(c.far[p].triangles, `${m} ${p}`).toBeGreaterThan(20); }
    }
  });
  it('can be sat in, by the front door, with your head under the roof', () => {
    const at = carSpots(CLUTTER.items); let sat = 0;
    for (const c of cars) { const y = () => 3, s = behindWheel(c, y, 0.78); expect(s.y + 0.78).toBeLessThan(3 + c.high - 0.1); expect(far(s, c)).toBeLessThan(1.6); const [from, to] = frontDoor(c), u = (from + to) / 2, v = c.wide / 2 + 0.4, co = Math.cos(c.yaw), si = Math.sin(c.yaw), you = { x: c.x + u * co + v * si, z: c.z - u * si + v * co }; if (at({ ...you, yaw: Math.atan2(-(c.x + u * co - you.x), -(c.z - u * si - you.z)) })?.spot === 'glovebox') sat++; expect(-Math.sin(s.yaw)).toBeCloseTo(co); expect(-Math.cos(s.yaw)).toBeCloseTo(-si); }
    expect(sat).toBeGreaterThan(cars.length * 0.95);
  });
  it('is as solid as it looks', () => { for (const c of cars.slice(0, 20)) { const [body, cab] = solidOf(c, () => 0); expect(body.y1).toBeGreaterThan(0.8); expect(cab.y1).toBeCloseTo(c.high); expect(cab.y1).toBeGreaterThan(body.y1); } });
});

describe('windows and seats', () => {
  it('has a side window smashed in on some cars outside, never on one indoors, and the same one every time', () => {
    const at = Array.from({ length: 4000 }, (_, seed) => smashed({ seed: seed * 7919 }, 6)), some = at.filter((n) => n); expect(some.length / at.length).toBeGreaterThan(0.18); expect(some.length / at.length).toBeLessThan(0.32);
    expect(new Set(some)).toEqual(new Set([1, 2, 3, 4, 5, 6])); expect(at.every((_, seed) => smashed({ seed: seed * 7919, level: 0 }, 6) === 0)).toBe(true); expect(smashed({ seed: 4 }, 0)).toBe(0);
  });
  it('keeps the seats inside the cab', () => {
    for (const m of MODEL_NAMES) { const c = carOf(MODELS[m]), { back, rear } = c.spec, d = c.far.doors; for (let i = 0; i < d.what.length; i++) if (d.what[i] === 'cloth' && d.pos[i * 3 + 1] > c.spec.belt + 0.05) expect(d.pos[i * 3], m).toBeGreaterThan(Math.min(back, rear) - 0.01); }
  });
  it('has glass in the shell of the small pickup that does not go with the doors', () => { expect(carOf(MODELS.camper).still!.idx.length).toBeGreaterThan(0); expect(carOf(MODELS.hauler).still!.idx.length).toBe(0); });
});
