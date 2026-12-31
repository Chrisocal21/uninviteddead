/** Dropping things and taking them up again (docs/PLAYTEST.md, number 2). */
import { describe, expect, it } from 'vitest';
import { heaped, seen } from '../src/camp/bagView';
import { createDropping, type DroppingTold } from '../src/camp/dropping';
import { spill, type Bag } from '../src/life/level';
import { HEAP, KEPT_FREE, LOOSE, SPARES, ahead, carries, counted, groundLong, inWords, lookedAt, loose, out, pull, put, settle, swaps, take } from '../src/loot/drop';
import { ITEMS, ITEM_IDS, Pack, item, most, placesIn, type ItemId, type Stack } from '../src/loot/loot';
import { restore } from '../src/save/save';

const flat = (yaw = 0, x = 0, z = 0) => ahead({ x, z, yaw }).map((p) => ({ ...p, y: 0 }));
const all = (bags: Bag[]) => { const n: Record<string, number> = {}; for (const b of bags) for (const s of b.stacks) n[s.id] = (n[s.id] ?? 0) + s.n; return n; };
const full = (first: Stack[] = []) => { const p = new Pack(); for (const s of first) p.add(s); const fill: ItemId[] = ['bandage', 'kit', 'pills', 'rounds', 'shells', 'riflerounds']; for (let i = 0; !p.full; i++) p.stacks.push({ id: fill[i % fill.length], n: most(fill[i % fill.length]) }); return p; };

describe('dropping', () => {
  it('lies in front of your feet as the thing itself', () => {
    const bags: Bag[] = [], b = put(bags, { id: 'boots', n: 1 }, flat()); expect(bags).toEqual([b]); expect(loose(b)).toBe(true); expect(b.z).toBeCloseTo(-0.8); expect(b.x).toBeCloseTo(0);
  });
  it('lies beside what is there already, and more of the same goes with the first ones', () => {
    const bags: Bag[] = []; put(bags, { id: 'boots', n: 1 }, flat()); put(bags, { id: 'plank', n: 5 }, flat()); put(bags, { id: 'revolver', n: 1 }, flat()); expect(bags).toHaveLength(3); expect(bags.every(loose)).toBe(true);
    for (const a of bags) for (const b of bags) if (a !== b) expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(0.3);
    put(bags, { id: 'plank', n: 3 }, flat()); expect(bags).toHaveLength(3); expect(all(bags)).toEqual({ boots: 1, plank: 8, revolver: 1 });
  });
  it('many things at one spot turn into one bag, and then all goes in there', () => {
    const bags: Bag[] = [], ids: ItemId[] = ['boots', 'plank', 'revolver', 'beans', 'cap', 'cloth']; ids.forEach((id, i) => { put(bags, { id, n: 2 }, flat()); expect(bags.length).toBe(i + 1 < HEAP ? i + 1 : 1); });
    expect(loose(bags[0])).toBe(false); expect(bags[0].spare).toBe(true); expect(all(bags)).toEqual(Object.fromEntries(ids.map((id) => [id, 2])));
  });
  it('never goes into the bag you died with', () => {
    const mine: Bag = { x: 0, y: 0, z: -0.8, stacks: [{ id: 'kit', n: 1 }] }, bags = [mine]; put(bags, { id: 'boots', n: 1 }, flat()); expect(mine.stacks).toEqual([{ id: 'kit', n: 1 }]); expect(bags).toHaveLength(2);
  });
  it('keeps the hour it goes bad, and what is written on a box', () => {
    const p = new Pack(); p.add({ id: 'raw', n: 4, by: 60 }); expect(out(p, p.stacks[0], 3)).toEqual({ id: 'raw', n: 3, by: 60 }); expect(p.count('raw')).toBe(1); expect(out(p, p.stacks[0], 0)).toBeNull(); expect(out(p, p.stacks[0], 9)).toEqual({ id: 'raw', n: 1, by: 60 }); expect(p.stacks).toHaveLength(0);
    const bags: Bag[] = []; put(bags, { id: 'raw', n: 2, by: 40 }, flat()); put(bags, { id: 'raw', n: 2, by: 60 }, flat()); expect(bags[0].stacks[0]).toEqual({ id: 'raw', n: 4, by: 50 });
    const spilled: Bag[] = []; spill(spilled, [{ id: 'cooked', n: 1, by: 9 }, { id: 'whole_box', n: 1, kept: { label: 'Tools' } }, { id: 'whole_box', n: 1 }], { x: 0, y: 0, z: 0 }); expect(spilled[0].stacks).toEqual([{ id: 'cooked', n: 1, by: 9 }, { id: 'whole_box', n: 1, kept: { label: 'Tools' } }, { id: 'whole_box', n: 1 }]);
  });
  it('is still there after saving and loading, as the same single things', () => {
    const bags: Bag[] = []; put(bags, { id: 'boots', n: 1 }, flat()); put(bags, { id: 'plank', n: 5 }, flat()); put(bags, { id: 'raw', n: 2, by: 30 }, flat()); const back = restore(JSON.parse(JSON.stringify({ v: 1, hours: 30, home: { x: 0, z: 0, yaw: 0 }, bags })))!.bags; expect(back).toEqual(bags); expect(back.every(loose)).toBe(true);
  });
  it('never lets more lie about than the game can draw, and nothing gets lost', () => {
    const bags: Bag[] = [{ x: 500, y: 0, z: 500, stacks: [{ id: 'kit', n: 1 }] }]; let n = 0; const ids: ItemId[] = ['boots', 'plank', 'cap', 'beans'];
    for (let i = 0; i < 150; i++) { const me = { x: (i % 12) * 9, z: Math.floor(i / 12) * 11, yaw: i }; put(bags, { id: ids[i % 4], n: 2 }, flat(i, me.x, me.z)); n += 2; settle(bags, me); expect(bags.filter(loose).length).toBeLessThanOrEqual(LOOSE); expect(bags.filter((b) => b.spare).length).toBeLessThanOrEqual(SPARES); }
    expect(Object.values(all(bags)).reduce((a, b) => a + b, 0)).toBe(n + 1); expect(bags.some((b) => !b.spare && b.stacks[0].id === 'kit')).toBe(true);
  });
  it('one for a tap, more the longer you hold', () => {
    expect(counted(0, 60)).toBe(1); expect(counted(0.3, 60)).toBe(1); expect(counted(0.8, 60)).toBeGreaterThan(5); expect(counted(2, 60)).toBe(60); expect(counted(2, 5)).toBe(5); expect(counted(9, 1)).toBe(1); let was = 0; for (let t = 0; t < 3; t += 0.05) { const k = counted(t, 12); expect(k).toBeGreaterThanOrEqual(was); was = k; }
  });
  it('says it the way you would', () => {
    const w = (id: ItemId, n: number) => inWords({ id, n }); expect(w('boots', 1)).toBe('the boots'); expect(w('plank', 1)).toBe('the plank'); expect(w('plank', 5)).toBe('5 planks'); expect(w('beans', 3)).toBe('3 cans of beans'); expect(w('candy', 2)).toBe('2 candy bars'); expect(w('scrap', 4)).toBe('4 scrap metal'); expect(w('revolver', 1)).toBe('the broken revolver');
    for (const id of ITEM_IDS) for (const n of [1, 3]) expect(w(id, n)).not.toMatch(/undefined|  |^\d+ the/);
  });
});

describe('taking it up again', () => {
  const eye = { x: 0, y: 1.6, z: 0 }, at = (x: number, y: number, z: number) => { const dx = x - eye.x, dy = y - eye.y, dz = z - eye.z, d = Math.hypot(dx, dy, dz); return { x: dx / d, y: dy / d, z: dz / d }; };
  it('only when you look at it, the one in the middle', () => {
    const bags: Bag[] = []; put(bags, { id: 'boots', n: 1 }, flat()); put(bags, { id: 'plank', n: 5 }, flat()); expect(lookedAt(bags, eye, at(0, 1.6, -5))).toBeNull(); for (const b of bags) expect(lookedAt(bags, eye, at(b.x, b.y, b.z))!.b).toBe(b); expect(lookedAt([{ ...bags[0], z: -6 }], eye, at(0, 0, -6))).toBeNull();
  });
  it('takes what fits, and the rest stays there', () => {
    const p = full(); p.stacks.pop(); const b: Bag = { x: 0, y: 0, z: 0, stacks: [{ id: 'boots', n: 1 }, { id: 'cap', n: 1 }], spare: true }, bags = [b]; expect(take(bags, b, p)).toEqual([{ id: 'boots', n: 1 }]); expect(bags).toEqual([b]); expect(b.stacks).toEqual([{ id: 'cap', n: 1 }]); p.stacks.pop(); take(bags, b, p); expect(bags).toHaveLength(0);
  });
  it('with a full pack it offers what you would miss least, never what you hold, medicine or rounds', () => {
    const p = full([{ id: 'boots', n: 1 }, { id: 'hatchet', n: 1 }, { id: 'revolver', n: 1 }, { id: 'plank', n: 3 }]); expect(swaps(p, 'beans', 'hatchet').map((s) => s.id)).toEqual(['boots', 'revolver', 'plank']); expect(swaps(p, 'beans', 'pistol', 9).map((s) => s.id)).not.toContain('hatchet'); // the only blade
    expect(swaps(p, 'boots', 'pistol').map((s) => s.id)).not.toContain('boots'); expect(swaps(new Pack(), 'beans', 'pistol')).toEqual([]); expect(swaps(p, 'dotSight', 'pistol')).toEqual([]); expect(swaps(p, 'plank', 'pistol')).toEqual([]); expect(new Set(swaps(full([{ id: 'boots', n: 1 }, { id: 'boots', n: 1 }, { id: 'cap', n: 1 }]), 'beans', 'pistol').map((s) => s.id)).size).toBe(2); expect(swaps(full(), 'beans', 'pistol')).toEqual([]);
  });
});

describe('the companion', () => {
  it('always keeps room for what they need themselves', () => {
    const p = new Pack(8); for (const id of ['boots', 'cap', 'shirt', 'jeans', 'jacket', 'gloves'] as ItemId[]) if (carries(p, id) > 0) p.add({ id, n: 1 }); expect(p.places - placesIn(p.stacks)).toBe(KEPT_FREE); expect(carries(p, 'plank')).toBe(0); expect(carries(p, 'bandage')).toBeGreaterThan(0); expect(carries(p, 'beans')).toBeGreaterThan(0); expect(carries(p, 'hatchet')).toBeGreaterThan(0);
    const q = new Pack(3); q.add({ id: 'plank', n: 5 }); expect(carries(q, 'plank')).toBe(most('plank') - 5);
  });
  it('puts it down with the hour it goes bad', () => { const p = new Pack(); p.add({ id: 'raw', n: 6, by: 30 }); p.stacks.push({ id: 'raw', n: 2, by: 50 }); expect(pull(p, 'raw', 3)).toEqual([{ id: 'raw', n: 3, by: (50 * 2 + 30) / 3 }]); expect(p.count('raw')).toBe(5); });
});

describe('in the game', () => {
  const kit = (pack: Pack, held = 'pistol', wall = false) => { const bags: Bag[] = []; let shown = 0; const o: DroppingTold = { bags, pack, me: () => ({ x: 0, y: 0, z: 0, yaw: 0 }), eye: () => ({ x: 0, y: 1.6, z: 0 }), ahead: () => { const d = Math.hypot(1.6, 0.8); return { x: 0, y: -1.6 / d, z: -0.8 / d }; }, lies: (x, z) => (wall ? null : { x, y: 0, z }), clear: () => true, held: () => held, theirs: () => null, key: () => 'G', changed: () => { shown++; }, sound: () => {} }; return { bags, d: createDropping(o), shown: () => shown }; };
  it('down and up again, nothing lost', () => {
    const p = new Pack(); p.add({ id: 'plank', n: 12 }); const { bags, d } = kit(p); expect(d.drop(p.stacks[0], 5)).toBe('Dropped: Planks x5'); expect(p.count('plank')).toBe(7); const h = d.here() as { hint: string; act: () => string }; expect(h.hint).toBe('G to pick up 5 planks'); expect(h.act()).toBe('Took: Planks x5'); expect(p.count('plank')).toBe(12); expect(bags).toHaveLength(0); expect(d.here()).toBeNull();
  });
  it('against a wall it lies at your feet', () => { const p = new Pack(); p.add({ id: 'boots', n: 1 }); const { bags, d } = kit(p, 'pistol', true); d.drop(p.stacks[0]); expect(bags[0]).toMatchObject({ x: 0, y: 0, z: 0 }); });
  it('out of your hand: only that one', () => { const p = new Pack(); p.add({ id: 'hatchet', n: 1 }); const { bags, d } = kit(p, 'hatchet'); expect(d.held('hatchet')).toBe('Dropped: Hatchet'); expect(bags).toHaveLength(1); expect(p.stacks).toHaveLength(0); expect(d.held('hatchet')).toBe(''); });
  it('a full pack: the boots for five planks, and back again', () => {
    const p = full([{ id: 'boots', n: 1 }]), { bags, d } = kit(p); put(bags, { id: 'plank', n: 5 }, flat()); const o = d.here() as { list: { say: string; act: () => string }[] }; expect(o.list[0].say).toBe('leave the boots for 5 planks'); expect(o.list[0].act()).toBe('Took: Planks x5. You left: Boots'); expect(p.count('plank')).toBe(5); expect(p.count('boots')).toBe(0); expect(bags).toHaveLength(1); expect(bags[0].stacks).toEqual([{ id: 'boots', n: 1 }]);
    const back = d.here(); expect(back && 'list' in back && back.list[0].say).toBe('leave 5 planks for the boots');
  });
  it('a full pack and nothing to spare: it says so', () => { const p = full(), { bags, d } = kit(p); put(bags, { id: 'cap', n: 1 }, flat()); expect(d.here()).toEqual({ hint: 'Your pack is full. No room for the ball cap' }); });
  it('of all that lies there it is the best you leave something for, not the first', () => {
    const p = full([{ id: 'boots', n: 1 }]), { d } = kit(p); let rest: Stack[] = []; const o = d.left('shelf', [{ id: 'bottle', n: 1 }, { id: 'cap', n: 1 }, { id: 'beans', n: 2 }], (r) => { rest = r; })!; expect(o.list[0].say).toBe('leave the boots for 2 cans of beans'); expect(o.list[0].act()).toBe('Took: Can of beans x2. You left: Boots'); expect(rest.map((s) => s.id).sort()).toEqual(['bottle', 'cap']);
    const q = full([{ id: 'boots', n: 1 }]), k = kit(q); spill(k.bags, [{ id: 'bottle', n: 1 }, { id: 'cap', n: 1 }, { id: 'shotgun', n: 1 }], { x: 0, y: 0, z: -0.8 }); const h = k.d.here() as { list: { say: string; act: () => string }[] }; expect(h.list[0].say).toBe('leave the boots for the sawed-off shotgun'); h.list[0].act(); expect(q.count('shotgun')).toBe(1); expect(q.count('bottle')).toBe(0);
  });
  it('the same for what is left in a place you went through', () => {
    const p = full([{ id: 'boots', n: 1 }]), { d } = kit(p); let rest: Stack[] | null = null; const o = d.left('fridge', [{ id: 'beans', n: 2 }, { id: 'cap', n: 1 }], (r) => { rest = r; })!; expect(o.list[0].say).toBe('leave the boots for 2 cans of beans'); expect(o.list[0].act()).toBe('Took: Can of beans x2. You left: Boots'); expect(rest).toEqual([{ id: 'cap', n: 1 }]);
    expect(d.left('x', [], () => {})).toBeNull(); expect(kit(new Pack()).d.left('x', [{ id: 'cap', n: 1 }], () => {})).toBeNull();
  });
});

describe('how it lies there', () => {
  it('true to size, and never more than a small pile', () => { for (const id of ITEM_IDS) { expect(groundLong(id)).toBeGreaterThan(0.02); expect(groundLong(id)).toBeLessThan(2); expect(seen({ id, n: 60 })).toBeLessThanOrEqual(6); expect(seen({ id, n: 1 })).toBe(1); } expect(groundLong('plank')).toBeGreaterThan(1); expect(ITEMS.plank && item('plank').name).toBe('Planks'); });
  it('five planks: two pairs side by side and the last one on top', () => { const s = { x: 1.25, y: 0.03, z: 0.25 }, n = seen({ id: 'plank', n: 5 }), at = [0, 1, 2].map((i) => heaped(i, n, s)); expect(n).toBe(3); expect(at.map((a) => a.y)).toEqual([0, 0, 0.03]); expect(at.map((a) => a.z > 0 ? 1 : a.z < 0 ? -1 : 0)).toEqual([-1, 1, 0]); });
  it('nothing lies on top of the planks', () => { const bags: Bag[] = []; put(bags, { id: 'plank', n: 5 }, flat()); put(bags, { id: 'boots', n: 1 }, flat()); expect(Math.hypot(bags[0].x - bags[1].x, bags[0].z - bags[1].z)).toBeGreaterThan(0.55); });
});
