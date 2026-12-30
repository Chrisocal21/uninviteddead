import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { LARDER, ROOMS, keepsCold, roomFor, shelve, swings } from '../src/world/larder';
import { modelFor } from '../src/world/furniture';
import { OPEN, PLOTS } from '../src/world/concrete';
import { insideOf } from '../src/world/inside';

describe('the fridge', () => {
  it('has a place for each kind of food, and none for anything else', () => {
    expect([roomFor('fish'), roomFor('raw'), roomFor('carrot'), roomFor('soda'), roomFor('stew')]).toEqual(['freezer', 'freezer', 'drawer', 'shelves', 'shelves']);
    expect(['beans', 'water', 'corn', 'cooked'].every((id) => keepsCold(id as 'beans'))).toBe(true); expect(['hammer', 'rounds', 'nails'].some((id) => keepsCold(id as 'nails'))).toBe(false);
  });
  it('stands things side by side on its shelves, never outside them or in each other', () => {
    for (const r of ROOMS) {
      const s = { x: 0.11, y: 0.1, z: 0.1 }, { wide, deep, z, floors } = LARDER[r], at = shelve(Array.from({ length: 60 }, () => s), r), put = at.filter((p) => p !== null);
      expect(put.length).toBeGreaterThan(5); expect(put.length).toBeLessThan(60);
      for (const p of put) { expect(Math.abs(p.x) + s.x / 2).toBeLessThanOrEqual(wide / 2 + 1e-9); expect(Math.abs(p.z - z) + s.z / 2).toBeLessThanOrEqual(deep / 2 + 1e-9); expect(floors).toContain(p.y); }
      put.forEach((p, i) => put.slice(i + 1).forEach((q) => expect(p.y !== q.y || Math.abs(p.x - q.x) >= s.x || Math.abs(p.z - q.z) >= s.z).toBe(true)));
    }
    expect(shelve([{ x: 0.9, y: 0.1, z: 0.1 }, { x: 0.1, y: 0.1, z: 0.1 }], 'shelves').map((p) => p !== null)).toEqual([false, true]);
  });
  it('opens square beside a wall and wide in the open', () => {
    const b = { what: 'fridge', x0: 2, x1: 2.7, d0: 3, d1: 3.7, y0: 0, y1: 1.7, to: 'x+' } as Parameters<typeof swings>[0], open = { W: 9, D: 9, blocks: [b] };
    expect(swings(b, open)).toBe(true); expect(swings(b, { ...open, D: 3.75 })).toBe(false);
    expect(swings(b, { ...open, blocks: [b, { ...b, what: 'wall', x0: 0, x1: 9, d0: 3.75, d1: 3.9 }] })).toBe(false); expect(swings(b, { ...open, blocks: [b, { ...b, what: 'wall', x0: 0, x1: 9, d0: 2.8, d1: 2.95 }] })).toBe(true); // the other side does not matter
  });
  it('is in the houses, and keeps its anchors in the file', () => {
    const all = OPEN.map((o) => insideOf(PLOTS[o.plot], o.plan, () => 0)); expect(all.flatMap((s) => s.blocks).filter((b) => b.what === 'fridge').every((b) => modelFor(b)?.slot === 'fridge')).toBe(true);
    const d = readFileSync(new URL('../public/assets/furniture/fridge.glb', import.meta.url)), names = (JSON.parse(d.subarray(20, 20 + d.readUInt32LE(12)).toString()) as { nodes: { name: string }[] }).nodes.map((n) => n.name);
    expect(names).toEqual(expect.arrayContaining(['anchor_interact', 'anchor_player_approach', 'anchor_loot_fridge_top', 'anchor_loot_crisper', 'anchor_fridge_door_handle'])); expect(names.filter((n) => n.startsWith('anchor_'))).toHaveLength(14); // what each is for
  });
});
