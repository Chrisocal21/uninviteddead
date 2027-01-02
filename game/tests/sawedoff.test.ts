import { describe, expect, it } from 'vitest';
import { isWhole } from '../src/loot/whole';
import { Arms, YOURS, type GunId } from '../src/gun/rules';
import { hotbar } from '../src/hud/rules';
import { ITEMS, ITEM_IDS, PLACES, Pack, Pockets, type Spot } from '../src/loot/loot';
import { keep, load, restore } from '../src/save/save';
import { CONCRETE, OPEN, PLOTS } from '../src/world/concrete';
import { insideOf, roomPlaces } from '../src/world/inside';
import { BAR, DRAWER, HAD, barOf, drawerOf } from '../src/loot/sawedoff';

const mine = (guns: () => readonly GunId[], shells = 6) => new Arms({ pistol: 24, shotgun: shells, pump: shells, rifle: 9 }, () => ['hunting'], undefined, guns);
const old = { hours: 30, home: { x: 1, z: 2 } };
describe('the sawed-off is not in your hands at the start', () => {
  it('you begin with the pistol alone', () => { expect(YOURS).toEqual(['pistol']); const p = new Pack(); expect(p.guns()).toEqual(['pistol']); p.add({ id: 'shotgun', n: 1 }); expect(p.guns()).toEqual(['pistol', 'shotgun']); expect(ITEMS.shotgun).toMatchObject({ name: 'Sawed-off shotgun', kind: 'gun' }); expect(ITEM_IDS.filter((i) => !isWhole(i)).slice(0, 3)).not.toContain('shotgun'); });
  it('its key does nothing until you have a long gun, and then brings the one you have', () => {
    let guns: GunId[] = ['pistol']; const a = mine(() => guns); expect(a.shotgun).toBeNull(); expect(a.update(0.1, { pick: 'shotgun' })).toEqual([]); expect(a.id).toBe('pistol');
    guns = ['pistol', 'pump']; expect(a.shotgun).toBe('pump'); a.update(0.1, { pick: 'shotgun' }); expect(a.id).toBe('pump');
    guns = ['pistol', 'shotgun', 'pump']; a.update(0.1, { pick: 'pistol' }); expect(a.shotgun).toBe('pump'); // the one you held last
  });
  it('counts only the rounds you have a gun for', () => { const a = mine(() => ['pistol']); a.ammo.pistol = 5; expect(a.rounds).toBe(29); const b = mine(() => ['pistol', 'shotgun']); b.ammo.pistol = 5; b.ammo.shotgun = 0; expect(b.rounds).toBe(35); });
  it('its place on the bar is empty until then', () => { const s = { held: 'pistol' as const, food: 50, water: 50, health: 100, using: null }; expect(hotbar(new Pack(), { ...s, shotgun: null })[1]).toMatchObject({ what: null, on: false }); expect(hotbar(new Pack(), { ...s, shotgun: 'shotgun' })[1].what).toBe('shotgun'); });
  it('nobody finds a second one', () => { let n = 1; const p = new Pockets(() => (n = (n * 16807) % 2147483647) / 2147483647); for (let i = 0; i < 6000; i++) for (const s of p.in((['till', 'chest', 'trunk', 'tools'] as Spot[])[i % 4], 0, 0)) expect(s.id).not.toBe('shotgun'); });
});
describe('where it is', () => {
  const insides = OPEN.map((o) => insideOf(PLOTS[o.plot], o.plan, () => 0)), places = roomPlaces(insides), start = CONCRETE.viewpoints[0].pos, far = (p: { x: number; z: number }) => Math.hypot(p.x - start.x, p.z - start.z);
  const at = (b: unknown) => { const i = places.find((p) => p.place === b)!; return i.at; };
  it('lies under the bar in the tavern, with two shells', () => { const bar = barOf(insides)!; expect(insides.find((s) => s.plan === 'tavern')!.blocks).toContain(bar); expect(bar.fit).toBe('bar'); expect(bar.spot).toBe('till'); expect(BAR).toEqual([{ id: 'shotgun', n: 1 }, { id: 'shells', n: 2 }]); });
  it('shells come first: a few in a drawer of a house on the way there', () => { const d = drawerOf(places, start)!, bar = barOf(insides)!; expect(DRAWER).toEqual([{ id: 'shells', n: 3 }]); expect(['dresser', 'desk']).toContain(d.spot); expect(far(at(d))).toBeLessThan(far(at(bar))); });
});
describe('old saves', () => {
  it('whoever has it keeps it, and does not find another', () => { const s = restore({ ...old, pack: [{ id: 'rounds', n: 5 }] })!; expect(s.pack).toEqual([{ id: 'shotgun', n: 1 }, { id: 'rounds', n: 5 }]); expect(s.saw).toBe(true); expect(s.picked[HAD]).toBeGreaterThan(0); expect(restore(s)!.pack).toEqual(s.pack); });
  it('a game from now on does not get it for free', () => { const s = restore({ ...old, saw: true, pack: [{ id: 'rounds', n: 5 }] })!; expect(s.pack).toEqual([{ id: 'rounds', n: 5 }]); expect(s.picked[HAD]).toBeUndefined(); const m = new Map<string, string>(), store = { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) }; keep(store, s); expect(load(store)!.pack).toEqual(s.pack); });
  it('a full pack loses nothing for it', () => { const all = [{ id: 'shotgun' as const, n: 1 }, ...Array.from({ length: PLACES }, () => ({ id: 'boots' as const, n: 1 }))], p = new Pack(); p.load(all); expect(p.count('shotgun')).toBe(1); expect(p.count('boots')).toBe(PLACES); expect(p.full).toBe(true); });
});
