import { describe, expect, it } from 'vitest';
import { restore } from '../src/save/save';
import { BAGS, Kit, POCKETS, START, wornOf } from '../src/loot/bags';
import { ITEM_IDS, hung, placesIn, pocketed, type Stack } from '../src/loot/loot';

const many = ITEM_IDS.filter((i) => !pocketed(i) && !hung(i)).slice(0, 40);
const fill = (k: Kit, n: number) => { let i = 0; while (placesIn(k.stacks) < n && i < many.length) k.add({ id: many[i++], n: 1 }); return k; }, count = (all: readonly Stack[]) => all.reduce((n, s) => n + s.n, 0);
describe('what you carry things in', () => {
  it('starts with a day pack of 12, three pockets and those of your clothes', () => { const k = new Kit(); expect(k.parts().map((p) => [p.space, p.places])).toEqual([['pockets', POCKETS + 2], ['back', 12]]); expect(k.places).toBe(17); expect(k.busy).toBe(false); });
  it('fills the pack first and the pockets last, and no space holds more than it can', () => { const k = fill(new Kit(), 17); expect(k.left('back')).toBe(0); expect(k.left('pockets')).toBe(0); expect(k.full).toBe(true); expect(k.add({ id: many[30], n: 1 })).toBe(1); });
  it('shows a bag only once you have one', () => { const k = new Kit(); expect(k.parts().some((p) => p.space === 'duffel')).toBe(false); k.on({ bag: 'duffel', stacks: [] }); expect(k.parts().at(-1)).toMatchObject({ name: 'Duffel bag', places: 18 }); expect(k.busy).toBe(true); });
  it('a bigger one takes over everything, and the old one comes off empty', () => { const k = fill(new Kit(), 17), had = count(k.stacks), old = k.on({ bag: 'hikingpack', stacks: [] })!; expect(old).toEqual({ bag: 'daypack', stacks: [] }); expect(count(k.stacks)).toBe(had); expect(k.of('back').length).toBe(12); expect(k.places).toBe(29); });
  it('what does not fit in a smaller one stays in the old one, and nothing is lost', () => { const k = fill(new Kit({ bags: { back: 'schoolpack' }, clothes: {} }), 18), had = count(k.stacks), old = k.on({ bag: 'daypack', stacks: [] })!; expect(old.bag).toBe('schoolpack'); expect(old.stacks.length).toBe(6); expect(count(k.stacks) + count(old.stacks)).toBe(had); expect(k.left('back')).toBe(0); });
  it('comes off full and goes on again as it was', () => { const k = fill(new Kit(), 10), had = JSON.stringify(k.stacks.map((s) => s.id)), b = k.off('back')!; expect(b.stacks.length).toBe(10); expect(k.stacks.length).toBe(0); expect(k.places).toBe(5); expect(k.on(b)).toBeNull(); expect(JSON.stringify(k.stacks.map((s) => s.id))).toBe(had); });
  it('moves a thing from one to the other, puts the same together, and changes places with another', () => {
    const k = new Kit(); k.add({ id: 'nails', n: 10 }); k.add({ id: 'bread', n: 1 }); const [nails, bread] = k.stacks; expect(k.move(nails, 'pockets')).toBe(true); expect(k.of('pockets').map((s) => s.id)).toEqual(['nails']); expect(k.move(bread, 'pockets', nails)).toBe(true); expect([nails.in, bread.in]).toEqual(['back', 'pockets']);
    const more: Stack = { id: 'nails', n: 55, in: 'pockets' }; k.stacks.push(more); expect(k.move(more, 'back', nails)).toBe(true); expect([nails.n, more.n]).toEqual([60, 5]); expect(k.move(bread, 'satchel')).toBe(false);
  });
  it('a full pocket takes no more', () => { const k = fill(new Kit(), 17), s = k.of('back')[0]; expect(k.move(s, 'pockets')).toBe(false); expect(s.in).toBe('back'); });
  it('clothes give pockets, and what you had on goes where the new one lay', () => { const k = new Kit(); k.add({ id: 'jacket', n: 1 }); expect(k.wear(k.stacks[0])).toBe(true); expect(k.worn.clothes.shirt).toBe('jacket'); expect(k.stacks.map((s) => [s.id, s.in])).toEqual([['shirt', 'back']]); expect(k.size('pockets')).toBe(6); expect(k.strip('shirt')).toBe(true); expect(k.size('pockets')).toBe(4); expect(k.count('jacket')).toBe(1); k.add({ id: 'bread', n: 1 }); expect(k.wear(k.stacks.find((s) => s.id === 'bread')!)).toBe(false); });
  it('places you have earned stay yours without a pack', () => { const k = new Kit(START, 4); expect(k.size('back')).toBe(16); k.off('back'); expect(k.size('pockets')).toBe(9); });
});
describe('a game from before there were bags', () => {
  it('gets a pack that holds all it had', () => { expect(wornOf(undefined, 9).bags.back).toBe('daypack'); expect(wornOf(undefined, 16).bags.back).toBe('schoolpack'); expect(wornOf(undefined, 24).bags.back).toBe('hikingpack'); const k = new Kit(wornOf(undefined, 20)); k.load(many.slice(0, 20).map((id) => ({ id, n: 1 }))); expect(k.stacks.length).toBe(20); expect(k.stacks.every((s) => s.in)).toBe(true); expect(k.left('back')).toBeGreaterThanOrEqual(0); });
  it('leaves out what makes no sense', () => { expect(wornOf({ bags: { back: 'duffel', satchel: 'satchel', duffel: 7 }, clothes: { head: 'boots', shirt: 'jacket' } })).toEqual({ bags: { satchel: 'satchel' }, clothes: { shirt: 'jacket' } }); expect(BAGS.militarypack.places).toBe(30); });
});
describe('the save', () => {
  const save = (more: object) => restore({ v: 1, hours: 9, home: { x: 1, z: 2, yaw: 0 }, saw: true, ...more })!;
  it('keeps which bag each thing is in, and what you have on', () => { const worn = { bags: { back: 'hikingpack', satchel: 'satchel' }, clothes: { shirt: 'jacket' } }, s = save({ worn, pack: [{ id: 'nails', n: 3, in: 'satchel' }, { id: 'beans', n: 1, in: 'nowhere' }] }); expect(s.worn).toEqual(worn); expect(s.pack.map((k) => k.in)).toEqual(['satchel', undefined]); const k = new Kit(s.worn); k.load(s.pack); expect(k.of('satchel').map((q) => q.id)).toEqual(['nails']); expect(k.of('back').map((q) => q.id)).toEqual(['beans']); });
  it('an old one opens with everything it had', () => { const s = save({ pack: many.slice(0, 20).map((id) => ({ id, n: 1 })) }), k = new Kit(s.worn); k.load(s.pack); expect(k.stacks.length).toBe(20); expect(k.worn.bags.back).toBe('hikingpack'); expect(k.left('pockets')).toBeGreaterThanOrEqual(0); });
});
