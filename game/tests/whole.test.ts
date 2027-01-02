/** Whatever you put down yourself can be picked up whole and put down again, or taken apart, and nobody gets rich by it. */
import { describe, expect, it } from 'vitest';
import { FURN_IDS, FURNISH, furn, thingOf } from '../src/build/furnish';
import { inWords, toolFor, withTool } from '../src/build/strip';
import { NEEDS as ROLL } from '../src/camp/bedroll';
import { BOX_NEEDS, boxesOf } from '../src/camp/boxes';
import { WOOD } from '../src/camp/numbers';
import { CANS_NEED, FIRE_NEEDS, RING, type Fire } from '../src/camp/camping';
import { STANDS, TABLES } from '../src/camp/craft';
import { apart, boxAt, burns, canPutDown, fitsIn, furnOf, itemOf, keptOf, liftedOf, nameOf, partsOf, shapeOf, stays, stringBy, thingAt, type Mine } from '../src/camp/whole';
import { ITEMS, ITEM_IDS, Pack, Pockets, hand, item, pounds, type ItemId, type Stack } from '../src/loot/loot';
import { WHOLE, isWhole } from '../src/loot/whole';
import { sort } from '../src/loot/sort';
import { things, thingsOf } from '../src/net/msg';
import { load, keep, type Save } from '../src/save/save';
import { isOld, oldBarrels } from '../src/world/barrels';
import { OPEN, PLOTS } from '../src/world/concrete';
import { insideOf } from '../src/world/inside';
import { ANCHORS } from '../src/player/anchors';

const at = { x: 3, y: 1, z: -4, yaw: 0.5 }, box = (label = '', stacks: Stack[] = []): Mine => ({ is: 'box', p: boxesOf([{ ...at, label, stacks }])[0] }), fire = (until = 0): Mine => ({ is: 'fire', p: { x: 0, y: 0, z: 0, until } }), roll = (cans = false): Mine => ({ is: 'roll', p: { ...at, ...(cans ? { cans } : {}) } }), string: Mine = { is: 'cans', p: { ...at, cans: true } };
const every: Mine[] = [...FURN_IDS.map((id): Mine => ({ is: 'thing', p: thingOf(id, at) })), box(), fire(), roll(), string];
const need = (m: Mine): Partial<Record<ItemId, number>> => (m.is === 'thing' ? furn(m.p.id).cost : m.is === 'box' ? BOX_NEEDS : m.is === 'fire' ? FIRE_NEEDS : m.is === 'roll' ? ROLL : CANS_NEED);

describe('one thing in the pack for whatever you put down', () => {
  it('knows every piece of furniture there is, by its own name', () => {
    expect(Object.keys(WHOLE).filter((k) => !['whole_box', 'whole_fire', 'whole_cans'].includes(k)).sort()).toEqual(Object.keys(FURNISH).map((k) => `whole_${k}`).sort());
    for (const id of FURN_IDS) expect(WHOLE[`whole_${id}`].name, id).toBe(id === 'propane' ? 'Empty propane tank' : furn(id).name); // there is a full one as well, for the generator
  });
  it('weighs what went into it', () => { for (const m of every) if (m.is !== 'roll' && itemOf(m) !== 'whole_empty_barrel' /* nobody makes one */) expect(pounds([{ id: itemOf(m), n: 1 }]), nameOf(m)).toBeCloseTo(pounds((Object.entries(need(m)) as [ItemId, number][]).map(([id, n]) => ({ id, n }))), 0); });
  it('stands last in the list, is too big for one hand, and nobody finds one by chance', () => {
    const n = Object.keys(WHOLE).length; expect(ITEM_IDS.slice(-n).every(isWhole)).toBe(true); expect(ITEM_IDS.slice(0, -n).some(isWhole)).toBe(false);
    for (const id of ITEM_IDS.slice(-n)) { expect(ANCHORS[id]).toBeNull(); expect(item(id).kind).toBe('gear'); expect(canPutDown(id)).toBe(true); }
    let s = 5; const p = new Pockets(() => (s = (s * 16807) % 2147483647) / 2147483647); for (let i = 0; i < 2000; i++) for (const k of p.in((['tools', 'desk', 'trunk', 'chest'] as const)[i % 4])) expect(isWhole(k.id)).toBe(false);
  });
  it('goes there and back', () => { for (const m of every) { const id = itemOf(m); expect(ITEMS[id]).toBeDefined(); expect(furnOf(id)).toBe(m.is === 'thing' ? m.p.id : null); } });
  it('takes one place each, and says so when there is none', () => {
    const p = new Pack(2); expect(fitsIn(p, liftedOf(box()))).toBe(true); p.add({ id: 'whole_box', n: 1 }); p.add({ id: 'whole_box', n: 1 }); expect(p.stacks).toHaveLength(2); expect(fitsIn(p, liftedOf(box()))).toBe(false); expect(p.count('whole_box')).toBe(2);
  });
  it('takes the cans round a bedroll along, as a thing of their own', () => { expect(liftedOf(roll()).map((s) => s.id)).toEqual(['bedroll']); expect(liftedOf(roll(true)).map((s) => s.id)).toEqual(['bedroll', 'whole_cans']); expect(fitsIn(new Pack(1), liftedOf(roll(true)))).toBe(false); });
});

describe('taking it apart', () => {
  it('gives back what went in and never more, with any tool', () => {
    for (const m of every) for (const tool of ['hammer', 'crowbar', 'hatchet', 'fireaxe', undefined] as const) for (const { id, n } of withTool(apart(m), tool).gives) expect(n, `${nameOf(m)}: ${id} with ${tool}`).toBeLessThanOrEqual((need(m) as Record<string, number>)[id] ?? 0);
    for (const m of every) if (m.is !== 'fire' && !(m.is === 'thing' && furn(m.p.id).back)) expect(Object.fromEntries(partsOf(m).map((s) => [s.id, s.n])), nameOf(m)).toEqual(need(m));
  });
  it('costs the same as making it, for what you make at the crafting page', () => { for (const [id, t] of Object.entries({ ...TABLES, ...STANDS })) if (id === 'planter_box') expect(furn(id).cost).toEqual(t.needs); /* only part of the wood comes back */ else expect(Object.fromEntries(partsOf({ is: 'thing', p: thingOf(id as 'prep', at) }).map((s) => [s.id, s.n]))).toEqual(t.needs); });
  it('has no gain in making and taking apart, over and over', () => {
    const p = new Pack(30), start: Record<string, number> = { plank: 24, nails: 60, scrap: 15, parts: 6, stones: 4 }; for (const [id, n] of Object.entries(start)) p.add({ id: id as ItemId, n });
    for (let i = 0; i < 20; i++) for (const id of ['prep', 'craft_table', 'barrel'] as const) { const m: Mine = { is: 'thing', p: thingOf(id, at) }; for (const [k, n] of Object.entries(furn(id).cost)) expect(p.spend(k as ItemId, n!)).toBe(true); for (const s of withTool(apart(m), 'crowbar').gives) expect(p.add(s)).toBe(0); }
    for (const [id, n] of Object.entries(start)) expect(p.count(id as ItemId), id).toBe(n);
  });
  it('gives no fire for nothing: what burned is gone', () => { const got = partsOf(fire()); expect(got).toEqual([{ id: 'branch', n: 2 }]); expect(FIRE_NEEDS.branch - got[0].n).toBe(WOOD.slots); });
  it('takes a hammer for whatever was hammered together, and only hands for the rest', () => {
    const tool = (m: Mine) => apart(m).tool, count = (...has: ItemId[]) => (id: ItemId) => Number(has.includes(id));
    for (const m of every) expect(tool(m), nameOf(m)).toBe(['plank', 'nails', 'scrap', 'parts'].some((k) => k in need(m)) ? 'hammer' : 'hands');
    expect(toolFor(tool(box()), count())).toBeNull(); expect(toolFor(tool(box()), count('hammer'))).toBe('hammer'); expect(toolFor(tool(roll()), count())).toBeUndefined(); expect(apart({ is: 'thing', p: thingOf('barrel', at) }).rings).toBe(true); expect(apart(box()).rings).toBeUndefined();
  });
  it('is a moment of work, and says what comes out of it in plain words', () => { for (const m of every) { const { long, gives } = apart(m); expect(long, nameOf(m)).toBeGreaterThanOrEqual(1.2); expect(long).toBeLessThanOrEqual(5); expect(inWords(gives)).not.toMatch(/undefined|NaN/); } expect(inWords(apart(roll()).gives)).toBe('6 plant fiber and 4 rope'); expect(inWords(apart(string).gives)).toBe('2 empty cans and 2 plant fiber'); });
});

describe('what stops you', () => {
  it('is what is in it', () => { expect(stays(box('Food', [{ id: 'beans', n: 1 }]), 10)).toBe('Empty it first'); expect(stays(box('Food'), 10)).toBeNull(); const p = thingOf('dresser', at, '', [{ id: 'cap', n: 1 }]); expect(stays({ is: 'thing', p }, 10)).toBe('Empty it first'); });
  it('is a fire that burns, and not one that is out', () => { const p = thingOf('barrel', at, '', [], 12); for (const m of [fire(12), { is: 'thing', p } as Mine]) { expect(burns(m, 10)).toBe(true); expect(stays(m, 10)).toBe('The fire has to be out first'); expect(stays(m, 12)).toBeNull(); expect(stays(m, 12, { food: true })).toBe('Take the food off it first'); } });
  it('is what stands on it, and somebody at work there', () => { const m: Mine = { is: 'thing', p: thingOf('prep', at) }; expect(stays(m, 0, { things: true })).toBe('Take your things off it first'); expect(stays(m, 0, { busy: true })).toBe('Somebody is at work there'); expect(stays(m, 0)).toBeNull(); });
});

describe('it is the same thing when you put it down', () => {
  const lamp = (off: boolean): Mine => ({ is: 'thing', p: thingOf('oil_lamp', at, '', [], 0, off) });
  it('with what is written on it, and a lamp as you left it', () => {
    expect(keptOf(box('Ammo'))).toEqual({ label: 'Ammo' }); expect(keptOf(box())).toBeUndefined(); expect(keptOf(lamp(true))).toEqual({ off: true }); expect(keptOf(lamp(false))).toBeUndefined();
    expect(boxAt(at, { label: 'Ammo' })).toMatchObject({ ...at, label: 'Ammo' }); expect(boxAt(at).pack.places).toBe(24); expect(thingAt('oil_lamp', at, { off: true }).off).toBe(true); expect(thingAt('oil_lamp', at).off).toBeUndefined(); expect(thingAt('dresser', at, { label: 'Caps' }).label).toBe('Caps'); expect(thingAt('barrel', at).until).toBe(0);
  });
  it('also after a box, a tidy pack and a save', () => {
    const p = new Pack(), into = new Pack(24); p.add(liftedOf(box('Ammo'))[0]); p.add(liftedOf(box('Food'))[0]); hand(p, into, 0); expect(into.stacks[0].kept).toEqual({ label: 'Ammo' }); hand(into, p, 0); sort(p, 'name'); expect(p.stacks.map((s) => s.kept?.label).sort()).toEqual(['Ammo', 'Food']);
    const shelf = new Map<string, string>(), store = { getItem: (k: string) => shelf.get(k) ?? null, setItem: (k: string, v: string) => void shelf.set(k, v), removeItem: (k: string) => void shelf.delete(k) } as unknown as Storage;
    store.setItem('uninvited-dead:save', JSON.stringify({ v: 1, hours: 30, home: { x: 0, z: 0, yaw: 0 }, pack: [{ id: 'whole_box', n: 1, kept: { label: '  My   ammo\n', off: 'x', more: 1 } }, { id: 'whole_oil_lamp', n: 1, kept: { off: true } }, { id: 'beans', n: 1, kept: { label: 'no' } }, { id: 'whole_nothing', n: 1 }] }));
    const s = load(store)!; const had = (st: Save) => st.pack.filter((k) => k.id !== 'shotgun'); expect(had(s)).toEqual([{ id: 'whole_box', n: 1, kept: { label: 'My ammo' } }, { id: 'whole_oil_lamp', n: 1, kept: { off: true } }, { id: 'beans', n: 1 }]); expect(keep(store, s)).toBe(true); expect(had(load(store)!)).toEqual(had(s));
  });
  it('goes to the other player as what it is', () => expect(thingsOf(things([{ id: 'whole_craft_table', n: 1 }]))).toEqual([{ id: 'whole_craft_table', n: 1 }]));
});

describe('which one you mean', () => {
  it('has an outline as big as it is', () => { for (const m of every) { const { points, y0, y1 } = shapeOf(m, { x: at.x, z: at.z + RING }); expect(points).toHaveLength(4); expect(y1, nameOf(m)).toBeGreaterThan(y0); } });
  it('is the string when you look down at it, and the bedroll when you stand there', () => {
    const r = { x: 0, y: 0, z: 0, yaw: 0, cans: true }, me = (z: number, pitch = -0.6) => ({ x: 0.3, y: 0, z, yaw: 0, pitch }); expect(stringBy([r], me(RING + 0.6))).toBe(r); expect(stringBy([r], me(RING + 0.6, 0))).toBeNull(); expect(stringBy([r], me(0.4))).toBeNull(); expect(stringBy([r], me(RING + 3))).toBeNull(); expect(stringBy([{ ...r, cans: undefined }], me(RING + 0.6))).toBeNull();
  });
  it('knows the barrels that stood in town before you came', () => {
    const rooms = OPEN.map((o) => insideOf(PLOTS[o.plot], o.plan, () => 0)), old = isOld(rooms), all = oldBarrels(rooms, () => true); expect(all.length).toBeGreaterThan(4);
    for (const b of all) { expect(old({ id: 'barrel', ...b })).toBe(true); expect(old({ id: 'barrel', x: b.x + 0.3, z: b.z })).toBe(false); expect(old({ id: 'crate', ...b })).toBe(false); } const mine: Fire = { x: 0, y: 0, z: 0, until: 0 }; expect(old({ id: 'barrel', ...mine })).toBe(false);
  });
});
