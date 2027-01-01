import { describe, expect, it } from 'vitest';
import { AREA as CONCRETE } from '../src/world/concrete';
import { AREA as ROCKPORT } from '../src/world/rockport';
import { insideOf } from '../src/world/inside';
import { SHOP_WORDS } from '../src/friend/memory';
import { AT, News, WAITS, come, foundOf, newsOf, older, poiId, poisOf, roomFor } from '../src/phone/found';
import { moved } from '../src/phone/map';
import { restore } from '../src/save/save';

const shops = [{ x: 0, z: 0, name: 'diner' }, { x: 9, z: 0, name: 'hardware store' }, { x: 200, z: 0, name: 'tavern' }], pois = poisOf('concrete', { shops, camps: [{ x: -100, z: 40 }], open: [{ x: 0, z: 400, name: 'The River' }], roads: [{ x: 700, z: 500, name: 'Rockport' }] });
describe('the places on your phone', () => {
  it('has a name and a lasting id for each', () => { expect(pois.map((p) => p.name)).toEqual(['Diner', 'Hardware store', 'Tavern', 'Campsite', 'The River', 'Road to Rockport']); expect(new Set(pois.map((p) => p.id)).size).toBe(pois.length); expect(pois[0].id).toBe('concrete:0.0,0.0'); expect(poiId('rockport', { x: 1, z: 2 })).not.toBe(poiId('concrete', { x: 1, z: 2 })); });
  it('shows nothing before you were there, and each only once', () => {
    const had = new Set<string>(); expect(come(pois, had, { x: 100, z: 0 })).toEqual([]);
    const got = come(pois, had, { x: AT.door - 1, z: 0 }); expect(got.map((p) => p.name)).toEqual(['Diner', 'Hardware store']); for (const p of got) had.add(p.id);
    expect(come(pois, had, { x: 5, z: 0 })).toEqual([]); expect(come(pois, had, { x: 200, z: 5 }).map((p) => p.name)).toEqual(['Tavern']);
  });
  it('is one player’s own: what one has found the other has not', () => { const you = new Set([pois[0].id]), them = new Set<string>(); expect(come(pois, you, { x: -5, z: 0 })).toEqual([]); expect(come(pois, them, { x: -5, z: 0 }).map((p) => p.name)).toEqual(['Diner']); });
  it('older saves have the places you searched something in', () => { expect(older(pois, ['counter:3.0,12.0', 'fridge:2.0,-9.0', 'chest:-101.5,41.0', 'nonsense', 'x:9000.0,1.0'])).toEqual([pois[0].id, pois[3].id]); expect(older(pois, [])).toEqual([]); });
  it('reads nonsense without falling over', () => { expect(foundOf(undefined)).toEqual([]); expect(foundOf(['a', 'a', 4, null, '', 'x'.repeat(99)])).toEqual(['a']); expect(foundOf(Array.from({ length: 900 }, (_, i) => `p${i}`))).toHaveLength(500); });
  it('is kept in the save, and saves from before still load', () => { const s = { v: 1, hours: 300, home: { x: 1, z: 2, yaw: 0 } }; expect(restore({ ...s, found: ['concrete:0.0,0.0', 7] })!.found).toEqual(['concrete:0.0,0.0']); const old = restore(s)!; expect(old).not.toBeNull(); expect(old.found).toBeUndefined(); });
});
describe('in the real towns', () => {
  it('every shop has a spot of its own before its door, and no two are the same', () => {
    for (const [town, a] of [['concrete', CONCRETE], ['rockport', ROCKPORT]] as const) {
      const rooms = a.open.map((o) => insideOf(a.plots[o.plot], o.plan, () => 0)).filter((s) => s.plan !== 'house'), all = poisOf(town, { shops: rooms.map((s) => { const { hole } = s.doors[0]; return { ...s.at((hole.from + hole.to) / 2, -1.6), name: SHOP_WORDS[s.plan] }; }), camps: [], open: a.layout.viewpoints.map((v) => ({ x: v.pos.x, z: v.pos.z, name: v.name })), roads: [] });
      expect(all.length, town).toBeGreaterThan(5); expect(new Set(all.map((p) => p.id)).size).toBe(all.length);
      rooms.forEach((s, i) => { const q = s.into(all[i].x, all[i].z); expect(q.d, all[i].name).toBeLessThan(0); expect(come(all, new Set(), s.at(s.W / 2, 1)).map((p) => p.id), all[i].name).toContain(all[i].id); });
    }
  });
});
describe('telling you about them', () => {
  it('waits until there has been none for a while, and says them in one go', () => {
    const n = new News(); expect(n.update(60, true)).toBeNull(); n.add(['Diner']); expect(n.update(WAITS - 1, true)).toBeNull(); n.add(['Bakery']); expect(n.update(WAITS - 1, true)).toBeNull();
    expect(n.update(1, false)).toBeNull(); expect(n.update(0.1, true)).toBe('On your phone’s map now: Diner and Bakery'); expect(n.update(60, true)).toBeNull();
  });
  it('keeps a long list short', () => { expect(newsOf(['Diner'])).toBe('On your phone’s map now: Diner'); expect(newsOf(['A', 'B', 'C'])).toBe('On your phone’s map now: A, B and C'); expect(newsOf(['A', 'B', 'C', 'D', 'E'])).toBe('On your phone’s map now: A, B and 3 more'); });
});
describe('the map itself', () => {
  it('leaves out a name that would lie over another one, and the first one wins', () => { expect(roomFor([{ x: 0, y: 0, w: 50, h: 10 }, { x: 40, y: 5, w: 50, h: 10 }, { x: 0, y: 20, w: 50, h: 10 }, { x: 60, y: 0, w: 5, h: 10 }])).toEqual([true, false, true, true]); });
  it('can be moved, but not off the land', () => { expect(moved({ u: 0, v: 0 }, 10, -20, 800)).toEqual({ u: 10, v: -20 }); expect(moved({ u: 790, v: -790 }, 100, -100, 800)).toEqual({ u: 800, v: -800 }); });
});
