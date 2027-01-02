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
import { insideOf, roomPlaces, spotBy } from '../src/world/inside';
import { OPEN_AT } from '../src/world/open';
import { toSegment } from '../src/land/valley/generate/places';
import { bare, openingsOf } from '../src/world/daylight';
import { panesOf } from '../src/world/firehall';
import { MODELS } from '../src/world/cars/models';
import { PIECES, carOf } from '../src/world/cars/body';
import { NOSE, RIGS, rigOf } from '../src/world/cars/rigs';
import { LEFT, STRETCHER, leftAt, type LeftThere } from '../src/world/breakdown';
import { leftovers } from '../src/world/breakdownView';
import { Kit } from '../src/world/kit';
import { carPlaces, carSpots, isCar, laneWidth, solidOf } from '../src/world/clutter';
import { stripOf, stripStreet } from '../src/build/strip';
import { BROKEN, ENGINE, LOCKER, NAME, PANE, PLATE, PRIED, RAMP, TAKEN, TANKFUL, VALVE, axeAt, caseNow, engineOf, glassAt, onEngine, powerAt, rampOf, rampOn, fromTank, cheeksOf, plateOf, stepsOf, waterLeft, yardOf } from '../src/world/station';
import { ARM } from '../src/world/askew';
import { baysOf } from '../src/world/bays';
import { TRADES } from '../src/world/trades';
import { restore } from '../src/save/save';
import { BoxGeometry, Group, Mesh, MeshStandardNodeMaterial } from 'three/webgpu';
import { LAMP_HIGH, inOne, workLight } from '../src/life/powerView';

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
  it('is a new thing at the end of the lists, with its own model and a place in the hand', () => { expect(MELEE_IDS.slice(-3)).toEqual(['fireaxe', 'stoneaxe', 'pickaxe']); expect(ITEM_IDS.filter((i) => !isWhole(i)).slice(-70)).toEqual(['fireaxe', 'propaneTank', 'shotgun', 'rope', 'rag', 'rough', 'stoneaxe', 'pickaxe', 'sleepbag', 'tarp', 'skillet', 'cookpot', 'grate', 'dried', 'driedFish', 'hide', 'rawhide', 'herbs', 'drywood', 'wetRags', 'sap', 'pitch', 'bones', 'yarrow', 'nettleSeed', 'yarrowSeed', 'broth', 'vegBroth', 'salad', 'yarrowWrap', 'leg', 'ribs', 'rabbit', 'pelt', 'antlers', 'dryPelt', 'roastLeg', 'roastRibs', 'roastRabbit', 'fat', 'tallow', 'salt', 'saltBlock', 'pepper', 'dryVeg', 'dryBerries', 'dryCorn', 'cornmeal', 'firTips', 'campSalt', 'stewMix', 'sausage', 'friedSausage', 'pemmican', 'salted', 'saltJerky', 'drySausage', 'hardtack', 'parched', 'trailMix', 'boneBroth', 'rabbitStew', 'jerkySoup', 'campBeans', 'mush', 'cornCakes', 'friedTrout', 'panBread', 'sausagePotatoes', 'firTea']); expect(ITEMS.fireaxe).toMatchObject({ name: 'Fire axe', kind: 'melee' }); expect(ANCHORS.fireaxe).toBeTruthy(); expect(existsSync(new URL('../public/assets/weapons/fire_axe.glb', import.meta.url))).toBe(true); });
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
  it('has room for a name between the two lines, for when there is one', () => { expect(NAME).toBe(''); expect(plateOf('A Name')).toEqual(['In memory', 'A Name', '1978']); });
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
    const was = all.filter((g) => g.plot < AREA.first!.plots); expect(was).toEqual(grillsOf(PLOTS.slice(0, AREA.first!.plots), () => true)); expect(was.length).toBeGreaterThan(20); expect(was.length).toBeLessThan(60); expect(all.length).toBeLessThan(130); for (const g of all) { expect(PLOTS[g.plot].kind).toBe('house'); for (const q of PLOTS) if (Math.hypot(q.p[0].x - g.x, q.p[0].z - g.z) < 60) expect(sdPolygon(g, q.p)).toBeGreaterThan(0.4); }
    expect(all.some((g) => g.x < -250) && all.some((g) => g.z > 300)).toBe(true); expect(new Set(all.map(grillKey)).size).toBe(all.length);
  });
  it('are the same every time, and some have no tank any more', () => { expect(grillsOf(PLOTS, () => true)).toEqual(all); const n = all.filter((g) => g.tank).length; expect(n / all.length).toBeGreaterThan(0.45); expect(n / all.length).toBeLessThan(0.9); });
  it('there is one with a tank not far from where you start and one near the station', () => { const s = hall.at(hall.W / 2, 0), far = (p: { x: number; z: number }) => Math.min(...all.filter((g) => g.tank).map((g) => Math.hypot(g.x - p.x, g.z - p.z))); expect(far(start)).toBeLessThan(150); expect(far(s)).toBeLessThan(110); });
  it('a tank you took is gone for good', () => { const g = all.find((k) => k.tank)!; expect(hooked(g, new Map())).toBe(true); expect(hooked(g, new Map([[grillKey(g), 1e9]]))).toBe(false); });
  it('one goes away when its place is taken', () => { const one = all[0]; expect(grillsOf(PLOTS, (x, z) => Math.hypot(x - one.x, z - one.z) > 0.5).some((g) => Math.hypot(g.x - one.x, g.z - one.z) < 0.5)).toBe(false); });
});
describe('the fire station from the street', () => {
  const s = hall, ground = (x: number, z: number) => { const p = s.into(x, z); return s.floor - 0.8 + Math.max(0, p.x) * 0.01; }, ramp = rampOf(insides, ground)!, on = (x: number, out: number) => { const p = s.at(x, -out); return ramp.at(p.x, p.z) - s.floor; };
  it('has a ramp from the floor of the hall to the street, as wide as its three doors, that you can walk and drive up', () => {
    expect(RAMP.from).toBeLessThan(s.roll!.from); expect(RAMP.to).toBeGreaterThan(s.roll3!.to);
    for (const x of [10, 16.1, 22]) { expect(on(x, 0.01)).toBeGreaterThan(-0.06); let was = on(x, 0.01); for (let out = 0.25; out < RAMP.out; out += 0.25) { const y = on(x, out); expect(Math.abs(y - was)).toBeLessThan(0.05); was = y; } const p = s.at(x, -RAMP.out + 0.01); expect(ramp.at(p.x, p.z) - ground(p.x, p.z)).toBeLessThan(0.05); }
  });
  it('slopes off at its sides, so nobody meets a step there, and is nowhere under the ground', () => {
    for (const out of [0.5, 3, 6]) for (let x = RAMP.from - RAMP.side + 0.01; x < RAMP.to + RAMP.side; x += 0.2) { const p = s.at(x, -out); expect(ramp.at(p.x, p.z)).toBeGreaterThanOrEqual(ground(p.x, p.z) - 1e-9); }
    for (const x of [RAMP.from - RAMP.side + 0.01, RAMP.to + RAMP.side - 0.01]) { const p = s.at(x, -1); expect(ramp.at(p.x, p.z) - ground(p.x, p.z)).toBeLessThan(0.02); }
    expect(on(5, 2)).toBe(-Infinity); expect(on(14, -1)).toBe(-Infinity); expect(on(14, RAMP.out + 0.5)).toBe(-Infinity); expect(rampOf(insides.filter((i) => i !== s), ground)).toBeNull();
  });
  it('has no pole, car or bin in front of the engines, and the bell and the flag pole stand beside the way to the door', () => {
    const front = s.front, area = rampOn(front); for (const it of AREA.clutter.items) if (it.kind !== 'paper') for (const p of [it, ...it.points]) expect(sdPolygon(p, area), it.kind).toBeGreaterThan(0);
    const all = yardOf(insides, ground), yard = all.slice(0, 2), door = s.doors[0].hole; expect(all.length - 2).toBe(cheeksOf(stepsOf(s, ground)!).length);
    for (const { points } of yard) for (const p of points) { const q = s.into(p.x, p.z); expect(q.d).toBeLessThan(-1); expect(q.x < door.from - 1.1 || q.x > door.to + 1).toBe(true); expect(sdPolygon(p, area)).toBeGreaterThan(0.3); for (const r of CONCRETE.roads!) for (let i = 1; i < r.points.length; i++) expect(toSegment(p.x, p.z, r.points[i - 1], r.points[i]).d).toBeGreaterThan(r.half + 1); }
  });
  it('has steps down from its back door where the ground lies lower, and none where it does not', () => {
    const st = stepsOf(s, ground)!, hole = s.doors[1].hole, at = (x: number, out: number) => { const p = s.at(x, s.D + out); return ramp.at(p.x, p.z) - s.floor; }, mid = (hole.from + hole.to) / 2; expect(st.x0).toBeLessThan(hole.from); expect(st.x1).toBeGreaterThan(hole.to);
    let was = at(mid, 0.01); expect(was).toBeGreaterThan(-0.06); for (let out = 0.1; out < st.out; out += 0.1) { const y = at(mid, out); expect(y).toBeLessThanOrEqual(was + 1e-9); expect(was - y).toBeLessThan(0.08); was = y; } const e = s.at(mid, s.D + st.out); expect(s.floor + was - ground(e.x, e.z)).toBeLessThan(0.25);
    expect(at(mid, st.out + 0.2)).toBe(-Infinity); expect(at(st.x0 - 0.1, 0.5)).toBe(-Infinity); for (const c of cheeksOf(st)) expect(c.x1 <= st.x0 + 1e-9 || c.x0 >= st.x1 - 1e-9).toBe(true); expect(stepsOf(s, () => s.floor - 0.1)).toBeNull();
  });
  it('is one long hall with a ridge along the street, three big doors in it, and the office left of them, as the real one is', () => {
    const q = PLOTS[OPEN.find((o) => o.plan === 'fire')!.plot], all = baysOf(s); expect(q.roof).toBe('gable'); expect(q.roofPeak! - q.top).toBeGreaterThan(1.5); expect(s.top).toBeGreaterThan(s.ceiling + 0.8); expect(all).toHaveLength(3);
    for (const [i, h] of all.entries()) { expect(h.to - h.from).toBeCloseTo(3.6); expect(h.from).toBeGreaterThan(8.6 + 0.5); expect(h.to).toBeLessThan(s.W - 0.5); if (i) expect(h.from - all[i - 1].to).toBeGreaterThan(0.5); }
  });
  it('has windows like a house and not like a shop: a sill to lean on, and each ends at the wall of its room', () => {
    const w = s.outer[0].windows; expect(w).toHaveLength(2); for (const h of w) { expect(h.y0).toBeGreaterThan(0.8); expect(h.y1 - h.y0).toBeLessThan(1.5); expect(h.to - h.from).toBeLessThan(2); expect(h.from).toBeGreaterThan(0.5); expect(h.to).toBeLessThan(8.3); expect(h.to < s.doors[0].hole.from - 0.3 || h.from > s.doors[0].hole.to + 0.3).toBe(true); }
  });
  it('has no wire running through it: the two strands between each pair of poles keep off its roof', () => {
    const q = PLOTS[OPEN.find((o) => o.plan === 'fire')!.plot]; expect(AREA.clutter.wires.some(([a, b]) => [a, b].some((p) => Math.hypot(p.x - q.p[0].x, p.z - q.p[0].z) < 20))).toBe(true); for (const [a, b] of AREA.clutter.wires) for (const k of ARM) { const end = (p: typeof a) => ({ x: p.x + k * Math.sin(p.yaw), z: p.z + k * Math.cos(p.yaw) }), u = end(a), v = end(b); if (Math.hypot(u.x - q.p[0].x, u.z - q.p[0].z) < 120) for (let t = 0; t <= 1; t += 0.01) expect(sdPolygon({ x: u.x + (v.x - u.x) * t, z: u.z + (v.z - u.z) * t }, q.p)).toBeGreaterThan(1); }
  });
  it('has panes in all three doors that you can see through, and light comes in by them', () => {
    for (const h of baysOf(s)) { const all = panesOf(h); expect(all).toHaveLength(12); for (const p of all) { expect(p.from).toBeGreaterThan(h.from); expect(p.to).toBeLessThan(h.to); expect(p.y0).toBeGreaterThan(1); expect(p.y1).toBeLessThan(h.y1); } }
    expect(openingsOf(s)).toHaveLength(openingsOf({ ...s, roll: undefined, roll2: undefined, roll3: undefined }).length + 3); expect(openingsOf(structuredClone(bare(s)))).toEqual(openingsOf(s)); // the worker is told of all three
    expect(s.doors).toHaveLength(2); // nobody gets in there
  });
});
describe('the fire engine that never left', () => {
  const s = hall, e = engineOf(insides)!, { long, wide } = RIGS.engine, rigs = s.blocks.filter((b) => b.what === 'rig'), solid = rigs.filter((b) => !b.spot);
  it('is as long as a real old pumper and still fits: nose in the first door, and the length of a man and more behind it', () => {
    expect(long).toBeGreaterThan(6.5); expect(wide).toBeGreaterThan(2.2); expect(Math.min(...solid.map((b) => b.d0))).toBeCloseTo(-NOSE); expect(Math.max(...solid.map((b) => b.d1))).toBeCloseTo(long - NOSE); expect(s.D - 0.22 - (long - NOSE)).toBeGreaterThan(5);
    expect(ENGINE.x - wide / 2).toBeGreaterThan(s.roll!.from + 0.3); expect(ENGINE.x + wide / 2).toBeLessThan(s.roll!.to - 0.3); expect(RIGS.engine.high).toBeLessThan(s.ceiling - 0.4);
    const nose = s.into(e.x + Math.cos(e.yaw) * (long / 2), e.z - Math.sin(e.yaw) * (long / 2)); expect(nose.d).toBeCloseTo(-NOSE); expect(nose.x).toBeCloseTo(ENGINE.x); expect(e.level).toBe(s.floor); // it looks out of the door
  });
  it('is solid, and you can walk all the way round it but for the door, and to everything in the hall', () => {
    const others = s.blocks.filter((b) => b.what !== 'rig' && b.y0 < 1 && b.x1 > 8.6), gap = (b: { x0: number; x1: number; d0: number; d1: number }) => Math.max(ENGINE.x - wide / 2 - b.x1, b.x0 - ENGINE.x - wide / 2, b.d0 - (long - NOSE));
    for (const b of others) if (b.d1 > 0.3) expect(gap(b), b.what).toBeGreaterThan(1.2); const p = s.into(powerAt(insides)!.x, powerAt(insides)!.z), a = s.into(axeAt(insides)!.x, axeAt(insides)!.z); expect(p.x - ENGINE.x - wide / 2).toBeGreaterThan(2); expect(a.x - ENGINE.x - wide / 2).toBeGreaterThan(2);
    for (const { hole, d } of s.doors) if (d > 1) expect(d - (long - NOSE), `door at ${hole.from}`).toBeGreaterThan(3);
  });
  it('stands in a door that is open just far enough for its hood, and still nobody gets in there', () => {
    expect(s.ajar).toBeGreaterThan(RIGS.engine.parts[2][2] + 0.3); expect(s.ajar).toBeLessThan(RIGS.engine.parts[1][2]); expect(s.doors).toHaveLength(2);
    expect(s.blocks.some((b) => b.what === 'wall' && b.d0 === 0 && b.x0 <= s.roll!.from && b.x1 >= s.roll!.to && b.y0 === 0)).toBe(true);
  });
  it('comes last in the hall, so nothing in an old save moves, and is no furniture to take apart', () => {
    const first = s.blocks.findIndex((b) => b.what === 'rig'); expect(s.blocks.slice(first).every((b) => b.what === 'rig')).toBe(true); for (const b of rigs) expect(stripOf(b, 'fire')).toBeNull(); expect(AREA.clutter.items.some((i) => i.kind === 'engine')).toBe(false);
  });
  it('costs less to draw than a parked car', () => {
    const count = (c: ReturnType<typeof rigOf>) => PIECES.reduce((n, p) => n + c.far[p].triangles + c.near[p].triangles, 0) + c.glass.idx.length / 3, car = count(carOf(MODELS.hauler));
    for (const n of ['engine', 'ambulance'] as const) { const near = rigOf(n), far = rigOf(n, true); expect(count(near)).toBeLessThan(car * 0.75); expect(count(far)).toBeLessThan(count(near) * 0.4); for (const c of [near, far]) for (const p of PIECES) for (const v of [...c.far[p].pos, ...c.far[p].nor, ...c.near[p].pos, ...c.near[p].nor]) expect(Number.isFinite(v)).toBe(true); }
  });
});
describe('what is left on the engine', () => {
  const s = hall, from = (p: { x: number; z: number }, x: number, d: number) => { const at = s.at(x, d); return { ...at, y: s.floor, yaw: Math.atan2(at.x - p.x, at.z - p.z) }; };
  it('has one locker nobody got open, with the same in it for everybody, and room to stand before it', () => {
    const l = onEngine(insides, LOCKER)!, got = spotBy([s], from(l, LOCKER.x + 0.7, LOCKER.d)); expect(got?.block.spot).toBe('locker'); expect(s.blocks.filter((b) => b.spot === 'locker')).toHaveLength(1); expect(roomPlaces([s]).find((p) => p.place.spot === 'locker')!.stands.length).toBeGreaterThan(0);
    const all = new Pockets(() => 0.999).in('locker', 0, 0, goodsIn('fire', got!.block)); expect(all.length).toBeGreaterThan(1); expect(new Pockets(() => 0.001).in('locker')).toEqual(all); for (const { id } of all) { expect(['medic', 'gun', 'ammo', 'food', 'water']).not.toContain(ITEMS[id].kind); expect(id).not.toBe('fireaxe'); }
    all[0].n = 99; expect(new Pockets().in('locker')[0].n).not.toBe(99);
  });
  it('gives old water from its tank, a few bottles a day, and not for ever', () => {
    const gone = new Map<string, number>(), fill = (now: number) => { const t = fromTank(gone, now); if (t) for (const [k, until] of t) gone.set(k, until); return !!t; }; let all = 0;
    expect(waterLeft(gone, 5)).toEqual({ all: TANKFUL.all, now: TANKFUL.day }); for (let i = 0; i < 9; i++) if (fill(5)) all++; expect(all).toBe(TANKFUL.day); expect(waterLeft(gone, 5).now).toBe(0); expect(waterLeft(gone, 5 + TANKFUL.back)).toEqual({ all: TANKFUL.all - TANKFUL.day, now: TANKFUL.day });
    let days = 1; for (let day = 1; day < 60; day++) { for (const [k, until] of gone) if (until <= 5 + day * 24) gone.delete(k); /* as the game does */ let n = 0; while (fill(5 + day * 24)) n++; expect(n).toBeLessThanOrEqual(TANKFUL.day); if (n) days++; all += n; } expect(all).toBe(TANKFUL.all); expect(days).toBeGreaterThan(5); expect(waterLeft(gone, 1e6).all).toBe(0);
    const grills = new Set(grillsOf(PLOTS, () => true).map(grillKey)); for (const k of gone.keys()) expect(grills.has(k)).toBe(false); // names of its own
    const picked = { ...Object.fromEntries(gone), [PRIED]: 1e9 }; expect(restore({ hours: 30, home: { x: 1, z: 2 }, picked })!.picked).toMatchObject(picked);
  });
  it('has the valve and the locker far enough apart to know which one you mean', () => { const a = onEngine(insides, LOCKER)!, b = onEngine(insides, VALVE)!; expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(2.9); });
});
describe('the ambulance that did not make it home', () => {
  const a = AREA.clutter.items.find((i) => i.kind === 'ambulance')!, others = AREA.clutter.items.filter((i) => i !== a), on = (u: number, v: number) => ({ x: a.x + u * Math.cos(a.yaw) + v * Math.sin(a.yaw), z: a.z - u * Math.sin(a.yaw) + v * Math.cos(a.yaw) }), looking = (u: number, v: number, to: [number, number] = [0, 0]) => { const p = on(u, v), t = on(...to); return { ...p, yaw: Math.atan2(p.x - t.x, p.z - t.z) }; };
  it('is the last thing in the streets, so everything else keeps its place', () => { expect(AREA.clutter.items.slice(0, AREA.first!.items).filter((i) => !i.line).at(-1)).toBe(a); /* only the line of cars came later, round it: queue.test.ts */ expect(others.some((i) => i.kind === 'ambulance')).toBe(false); });
  it('stands beside the road and leaves both lanes free, as every parked car does', () => {
    for (const r of CONCRETE.roads!) for (const p of [...a.points, a, on(-4.4, 0)]) for (let i = 1; i < r.points.length; i++) expect(toSegment(p.x, p.z, r.points[i - 1], r.points[i]).d).toBeGreaterThan(laneWidth(r) + 1.4);
    expect(Math.min(...CONCRETE.roads!.flatMap((r) => a.points.map((p) => Math.min(...r.points.slice(1).map((b, i) => toSegment(p.x, p.z, r.points[i], b).d - r.half)))))).toBeLessThan(2.6); // and you see it from there
  });
  it('is in nobody\'s way: no wall, door, sidewalk or thing near it', () => {
    for (const q of PLOTS) for (const p of a.points) expect(sdPolygon(p, q.p)).toBeGreaterThan(2); for (const o of others) if (o.kind !== 'paper') for (const p of [o, ...o.points]) expect(sdPolygon(p, a.points), o.kind).toBeGreaterThan(0.95);
    for (const w of CONCRETE.walks!) for (const p of a.points) for (let i = 1; i < w.points.length; i++) expect(toSegment(p.x, p.z, w.points[i - 1], w.points[i]).d).toBeGreaterThan(w.half);
  });
  it('is searched from behind, where its doors stand open, and nowhere else', () => {
    const find = carSpots(AREA.clutter.items); for (const [u, v] of [[-4.4, 0], [-3.8, 0.8], [-3.8, -0.8]]) { expect(find(looking(u, v))?.spot).toBe('ambulance'); expect(find(looking(u, v, [u * 2, v * 2]))).toBeNull(); } for (const [u, v] of [[0, 1.7], [4, 0], [-6, 0]]) expect(find(looking(u, v))).toBeNull();
    const [place] = carPlaces([a]); expect(place.place.spot).toBe('ambulance'); for (const s of place.stands) for (const b of solidOf(a, () => 0)) expect(sdPolygon(s, b.points)).toBeGreaterThan(0.25);
  });
  it('broke down: they rolled the stretcher over the sidewalk to the edge of the road, and nothing of it lies in a lane', () => {
    const road = (p: { x: number; z: number }) => Math.min(...CONCRETE.roads!.flatMap((r) => r.points.slice(1).map((b, i) => toSegment(p.x, p.z, r.points[i], b).d - r.half)));
    const bed = solidOf(a, () => 0).at(-1)!; expect(bed.y1).toBeCloseTo(STRETCHER[2]); for (const p of bed.points) { expect(road(p)).toBeGreaterThan(-0.05); expect(sdPolygon(p, a.points)).toBeGreaterThan(1.2); } expect(road(leftAt(a, 'stretcher'))).toBeLessThan(1.4); expect(road(leftAt(a, 'stretcher'))).toBeLessThan(road(on(-3.2, 0)) - 1);
    for (const what of Object.keys(LEFT) as LeftThere[]) expect(road(leftAt(a, what)), what).toBeGreaterThan(0.1); const [t, f] = [leftAt(a, 'triangle'), leftAt(a, 'fallen')]; for (const p of [t, f]) expect(road(p)).toBeLessThan(0.75); expect(Math.hypot(t.x - a.x, t.z - a.z)).toBeGreaterThan(10);
    const pair = { shell: new Kit(), trim: new Kit() }; leftovers(pair, a, () => 0); expect(pair.shell.triangles + pair.trim.triangles).toBeLessThan(1400); expect(pair.shell.triangles).toBeGreaterThan(100);
  });
  it('has one thing worth coming for, and else only what nobody wanted', () => { const all = new Pockets().in('ambulance'); expect(all.filter((k) => ['medic', 'ammo', 'melee', 'gun', 'tool'].includes(ITEMS[k.id].kind))).toEqual([{ id: 'kit', n: 1 }]); });
  it('is no car to take apart or to draw gas from', () => { expect(isCar(a.kind)).toBe(false); expect(stripStreet(a.kind)).toBeNull(); });
});

describe('the work light by the generator', () => {
  it('is one piece on three legs that reach the floor, and not a cable going into it', () => {
    const g = workLight(), p = g.attributes.position, low: [number, number][] = []; g.computeBoundingBox(); // one piece: as 20 single ones they were drawn 20 times, and again for each shadow
    expect(g.boundingBox!.min.y).toBeGreaterThan(-0.02); expect(g.boundingBox!.min.y).toBeLessThan(0.01); expect(g.boundingBox!.max.y).toBeCloseTo(LAMP_HIGH + 0.085, 2);
    for (let i = 0; i < p.count; i++) if (p.getY(i) < 0.03) low.push([p.getX(i) - 0.34, p.getZ(i) + 0.3]);
    const ways = new Set(low.map(([x, z]) => Math.round(((Math.atan2(z, x) - 0.5) / (Math.PI * 2)) * 3 + 3) % 3)); expect([...ways].sort()).toEqual([0, 1, 2]); for (const [x, z] of low) expect(Math.hypot(x, z)).toBeGreaterThan(0.3);
    expect(p.count).toBeLessThan(1500);
  });
  it('makes one piece of a model of plain colours, where it stands and as big as it was', () => {
    const o = new Group(), [a, b] = ['#ff0000', '#0000ff'].map((color) => new Mesh(new BoxGeometry(1, 1, 1), new MeshStandardNodeMaterial({ color }))); b.position.y = 2; const k = new Group(); k.scale.setScalar(0.5); k.add(a, b); o.add(k);
    const one = inOne(o).children[0] as Mesh, g = one.geometry; g.computeBoundingBox(); expect(g.boundingBox!.min.y).toBeCloseTo(-0.25); expect(g.boundingBox!.max.y).toBeCloseTo(1.25); expect(g.attributes.position.count).toBe(72);
    for (let i = 0; i < 72; i++) expect(g.attributes.color.getX(i)).toBeCloseTo(g.attributes.position.getY(i) < 0.5 ? 1 : 0);
  });
});
