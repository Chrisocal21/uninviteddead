import { describe, expect, it } from 'vitest';
import { existsSync } from 'node:fs';
import { chops } from '../src/camp/felling';
import { MELEE, MELEE_IDS, isAxe, turnOf } from '../src/gun/rules';
import { wayOf } from '../src/gun/swing';
import { BOTTLE, CAN, TANK, burn, canPour, gauge, generatorOf, pour, pull, takes, type Generator } from '../src/life/power';
import { ITEMS, ITEM_IDS, Pockets } from '../src/loot/loot';
import { isWhole } from '../src/loot/whole';
import { SOLD, goodsIn } from '../src/loot/shops';
import { ANCHORS } from '../src/player/anchors';
import { sdPolygon } from '../src/land/valley/geom';
import { AREA, CONCRETE, OPEN, PLOTS } from '../src/world/concrete';
import { grillKey, grillsOf, hooked } from '../src/world/grills';
import { insideOf, roomPlaces } from '../src/world/inside';
import { OPEN_AT } from '../src/world/open';
import { BROKEN, PANE, PLATE, TAKEN, axeAt, caseNow, glassAt, powerAt } from '../src/world/station';
import { TRADES } from '../src/world/trades';
import { restore } from '../src/save/save';

const insides = OPEN.map((o) => insideOf(PLOTS[o.plot], o.plan, () => 0)), hall = insides.find((s) => s.plan === 'fire')!;
describe('the volunteer fire station', () => {
  it('is the last on the list, so nothing in an old save moves, and it is as high as a fire engine needs', () => {
    expect(OPEN_AT.at(-1)).toMatchObject({ plan: 'fire' }); expect(OPEN_AT.filter((o) => o.plan === 'fire')).toHaveLength(1); expect(hall.top).toBeGreaterThan(4); expect(hall.ceiling).toBeGreaterThan(3.2); expect(hall.roll!.to - hall.roll!.from).toBeGreaterThan(3);
  });
  it('says so over the door', () => { const i = OPEN.find((o) => o.plan === 'fire')!.plot; expect(AREA.trades.get(i)).toBe('fire'); expect(TRADES.fire.sign).toBe('fire_hall'); });
  it('has the generator on its floor, clear of everything and in reach, and the shop with the saws has none', () => {
    const g = powerAt(insides)!, p = hall.into(g.x, g.z); expect(g.y).toBe(hall.floor); expect(p.x > 0.6 && p.x < hall.W - 0.6 && p.d > 0.6 && p.d < hall.D - 0.6).toBe(true);
    for (const b of hall.blocks) if (b.y0 < 1) expect(p.x > b.x0 - 0.35 && p.x < b.x1 + 0.35 && p.d > b.d0 - 0.35 && p.d < b.d1 + 0.35, b.what).toBe(false);
    expect(powerAt(insides.filter((s) => s.plan !== 'fire'))).toBeNull();
  });
  it('has the axe on a wall, where a hand gets to it', () => {
    const a = axeAt(insides)!, p = hall.into(a.x, a.z); expect(a.y - hall.floor).toBeGreaterThan(1.1); expect(a.y - hall.floor).toBeLessThan(1.8);
    const near = hall.blocks.filter((b) => (b.what === 'wall' || b.what === 'inner') && p.x > b.x0 - 0.12 && p.x < b.x1 + 0.12 && p.d > b.d0 - 0.12 && p.d < b.d1 + 0.12 && b.y0 < 1.2 && b.y1 > 1.6); expect(near.length).toBeGreaterThan(0);
    for (const b of hall.blocks) if (b.what !== 'wall' && b.what !== 'inner') expect(p.x > b.x0 - 0.3 && p.x < b.x1 + 0.3 && p.d > b.d0 - 0.5 && p.d < b.d1 + 0.5 && b.y1 > 1, b.what).toBe(false);
  });
  it('has what a fire crew would leave behind to look through', () => {
    expect(SOLD.fire).toBeTruthy(); const got = new Set<string>(); let n = 0; for (let g = 0; g < 40; g++) { const p = new Pockets(() => (n = (n * 16807 + 7919) % 2147483647) / 2147483647); for (const { place } of roomPlaces([hall])) for (const s of p.in(place.spot!, 0, 0, goodsIn('fire', place))) got.add(s.id); }
    for (const id of ['bandage', 'boots', 'jacket']) expect([...got]).toContain(id); expect(got.has('fireaxe')).toBe(false);
  });
});
describe('the fire axe', () => {
  it('is a new thing at the end of the lists, with its own model and a place in the hand', () => { expect(MELEE_IDS.at(-1)).toBe('fireaxe'); expect(ITEM_IDS.filter((i) => !isWhole(i)).slice(-3, -1)).toEqual(['fireaxe', 'propaneTank']); expect(ITEMS.fireaxe).toMatchObject({ name: 'Fire axe', kind: 'melee' }); expect(ANCHORS.fireaxe).toBeTruthy(); expect(existsSync(new URL('../public/assets/weapons/fire_axe.glb', import.meta.url))).toBe(true); });
  it('hits harder and further than the hatchet, but slower, and never drops one of the dead in one blow', () => { const a = MELEE.fireaxe, h = MELEE.hatchet; expect(a.damage).toBeGreaterThan(h.damage); expect(a.damage * 1.15).toBeLessThan(100); expect(a.reach).toBeGreaterThan(h.reach); expect(a.push).toBeGreaterThan(h.push); expect(a.seconds).toBeGreaterThan(h.seconds); expect(a.shove).toBe(true); });
  it('swings like an axe, not like a knife', () => { expect([1, 2, 3].map((n) => wayOf('fireaxe', n))).toEqual(['chop', 'hack', 'chop']); expect(turnOf(MELEE.fireaxe, 'fireaxe', 4)).toBe(MELEE.fireaxe); expect(isAxe('fireaxe') && isAxe('hatchet')).toBe(true); expect(isAxe('stone') || isAxe('pistol')).toBe(false); });
  it('takes a tree down in fewer blows', () => { for (const r of [0.15, 0.33, 0.6]) { expect(chops(r, 'fireaxe')).toBeLessThan(chops(r, 'hatchet')); expect(chops(r, 'hatchet')).toBe(chops(r)); expect(chops(r, 'fireaxe')).toBeGreaterThan(1); } });
  it('is found nowhere else', () => { let n = 1; const p = new Pockets(() => (n = (n * 16807) % 2147483647) / 2147483647); for (let i = 0; i < 3000; i++) for (const s of p.in((['tools', 'desk', 'trunk', 'chest'] as const)[i % 4], 0, 0)) { expect(s.id).not.toBe('fireaxe'); expect(s.id).not.toBe('propaneTank'); } });
});
describe('the glass case the axe hangs in', () => {
  const a = axeAt(insides)!, out = { x: Math.sin(a.yaw), z: Math.cos(a.yaw) }, side = { x: Math.cos(a.yaw), z: -Math.sin(a.yaw) };
  const from = (far: number, along = 0, up = 0) => ({ x: a.x + out.x * far + side.x * along, y: a.y + up, z: a.z + out.z * far + side.z * along }), at_ = { x: -out.x, y: 0, z: -out.z };
  it('is shut until you break the glass, then open, and empty once you took the axe', () => {
    expect(caseNow(new Map())).toBe('shut'); expect(caseNow(new Map([[BROKEN, 1e9]]))).toBe('open'); expect(caseNow(new Map([[BROKEN, 1e9], [TAKEN, 1e9]]))).toBe('empty'); expect(caseNow(new Map([[TAKEN, 1e9]]))).toBe('empty');
  });
  it('is met by a blow and by a shot, from the hall and only where there is glass', () => {
    expect(glassAt(a, from(1.5), at_)).toBeCloseTo(1.5 - PANE.out, 3); expect(glassAt(a, from(1.5, PANE.half - 0.03, PANE.high - 0.03), at_)).toBeLessThan(2); expect(glassAt(a, from(1.5, PANE.half + 0.05), at_)).toBe(Infinity); expect(glassAt(a, from(1.5, 0, PANE.high + 0.05), at_)).toBe(Infinity);
    expect(glassAt(a, from(1.5), { x: out.x, y: 0, z: out.z })).toBe(Infinity); expect(glassAt(a, from(-1), { x: out.x, y: 0, z: out.z })).toBe(Infinity); expect(glassAt(null, from(1), at_)).toBe(Infinity);
    const eye = from(1, 0, 1.68 + hall.floor - a.y), d = { x: a.x - eye.x, y: a.y - eye.y, z: a.z - eye.z }, l = Math.hypot(d.x, d.y, d.z); expect(glassAt(a, eye, { x: d.x / l, y: d.y / l, z: d.z / l })).toBeLessThan(MELEE.hunting.reach); // standing in front of it
  });
  it('hangs between the two windows, clear of them and of what stands below', () => {
    const p = hall.into(a.x, a.z); for (const h of [15, 20]) expect(Math.abs(p.x - h)).toBeGreaterThan(PANE.half + 0.5);
    const g = hall.into(powerAt(insides)!.x, powerAt(insides)!.z); expect(Math.abs(g.x - p.x)).toBeGreaterThan(PANE.half + 0.4);
  });
  it('says in memory of someone, with a year long before it all began, and no name', () => { expect(PLATE[0]).toBe('In memory'); expect(Number(PLATE[1])).toBeLessThan(2010); expect(PLATE).toHaveLength(2); });
});
const fresh = (): Generator => ({ x: 1, y: 2, z: 3, yaw: 0, left: 0, on: false, held: false, propane: true }), old = (): Generator => ({ x: 1, y: 2, z: 3, yaw: 0, left: 0, on: false, held: false });
describe('the generator on propane', () => {
  it('takes a tank and no gas, and one tank is about one night', () => {
    const g = fresh(); expect(takes(g, 'propaneTank')).toBe(true); expect(takes(g, 'gas')).toBe(false); expect(pour(g, 'gas')).toBe(false); expect(g.left).toBe(0);
    expect(pull(g, 1, () => 0)).toBe('dry'); expect(pour(g, 'propaneTank')).toBe(true); expect(g.left).toBe(BOTTLE); expect(BOTTLE).toBeGreaterThanOrEqual(9); expect(BOTTLE).toBeLessThanOrEqual(TANK); expect(canPour(g, 'propaneTank')).toBe(false); expect(pull(g, 3)).toBe('runs'); expect(burn(g, BOTTLE)).toBe(true);
  });
  it('from an old save keeps its gas, runs on, and takes both', () => {
    const save = { hours: 30, home: { x: 1, z: 2 } }, kept = restore({ ...save, power: { ...old(), left: 5, on: true, place: 'concrete' } })!.power!; expect(kept).toMatchObject({ left: 5, on: true }); expect(kept.propane).toBeUndefined(); expect(burn(kept, 1)).toBe(false); expect(kept.left).toBe(4);
    expect(takes(kept, 'gas') && takes(kept, 'propaneTank')).toBe(true); expect(pour(kept, 'gas')).toBe(true); expect(kept.left).toBe(4 + CAN); const dry = old(); expect(pour(dry, 'propaneTank')).toBe(true); expect(dry.left).toBe(BOTTLE);
  });
  it('stays a propane one in a save', () => { expect(generatorOf({ ...fresh(), left: 3 })).toEqual({ ...fresh(), left: 3 }); expect(generatorOf({ ...old(), left: 3 })).toEqual({ ...old(), left: 3 }); });
  it('says what is in it without calling it gas', () => { expect(gauge({ ...fresh(), left: 7.2 })).toBe('Enough for about 7 more hours'); expect(gauge(fresh())).toBe('It is empty'); });
});
describe('grills in the backyards', () => {
  const all = grillsOf(PLOTS, () => true), start = CONCRETE.viewpoints.at(-1)!.pos;
  it('stand behind homes all over town, never in one', () => {
    expect(all.length).toBeGreaterThan(20); expect(all.length).toBeLessThan(60); for (const g of all) { expect(PLOTS[g.plot].kind).toBe('house'); for (const q of PLOTS) if (Math.hypot(q.p[0].x - g.x, q.p[0].z - g.z) < 60) expect(sdPolygon(g, q.p)).toBeGreaterThan(0.4); }
    expect(all.some((g) => g.x < -250) && all.some((g) => g.z > 300)).toBe(true); expect(new Set(all.map(grillKey)).size).toBe(all.length);
  });
  it('are the same every time, and some have no tank any more', () => { expect(grillsOf(PLOTS, () => true)).toEqual(all); const n = all.filter((g) => g.tank).length; expect(n / all.length).toBeGreaterThan(0.45); expect(n / all.length).toBeLessThan(0.9); });
  it('there is one with a tank not far from where you start and one near the station', () => { const s = hall.at(hall.W / 2, 0), far = (p: { x: number; z: number }) => Math.min(...all.filter((g) => g.tank).map((g) => Math.hypot(g.x - p.x, g.z - p.z))); expect(far(start)).toBeLessThan(150); expect(far(s)).toBeLessThan(110); });
  it('a tank you took is gone for good', () => { const g = all.find((k) => k.tank)!; expect(hooked(g, new Map())).toBe(true); expect(hooked(g, new Map([[grillKey(g), 1e9]]))).toBe(false); });
  it('one goes away when its place is taken', () => { const one = all[0]; expect(grillsOf(PLOTS, (x, z) => Math.hypot(x - one.x, z - one.z) > 0.5).some((g) => Math.hypot(g.x - one.x, g.z - one.z) < 0.5)).toBe(false); });
});
