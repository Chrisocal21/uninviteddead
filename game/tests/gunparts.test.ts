import { describe, expect, it } from 'vitest';
import { craft } from '../src/camp/craft';
import { GUNS, GUN_IDS, HELD_IDS, MELEE, MELEE_IDS, SWAP, Arms, strayOf, type HeldId } from '../src/gun/rules';
import { MADE, MOD_IDS, PARTS, Rack, SLOTS, SLOT_NAMES, benchFor, bladeWith, changes, fits, fittedOf, goesOn, gunWith, isMod, lamp, looksOnly, looseOf, missing, onName, options, standing, swaying, type ModId, type On } from '../src/gun/parts';
import { ofWorth, ITEMS, LIVES, Pack, Pockets, MODS_IN, SPOTS, item, pocketed, type ItemId, type Life, type Spot } from '../src/loot/loot';
import { Feel } from '../src/player/feel';
import { USES } from '../src/player/use';
import { Companion, FIRST } from '../src/friend/companion';
import { restore } from '../src/save/save';
import { HEADSHOT, HEALTH, HEARD } from '../src/zombie/mind';

const luck = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
/** Every way to put this weapon together, looks aside. */
const mixes = (id: HeldId): On[] => SLOTS[id].filter((s) => s !== 'finish').reduce<On[]>((all, slot) => all.flatMap((on) => [on, ...options(id, slot).map((p) => ({ ...on, [slot]: p }))]), [{}]);
const pack = (...all: [ItemId, number][]) => { const p = new Pack(); for (const [id, n] of all) p.add({ id, n }); return p; };
const full = () => ({ pistol: GUNS.pistol.magazine, shotgun: GUNS.shotgun.magazine, pump: 0, rifle: 0 });

describe('weapon parts', () => {
  it('are twenty or so, and each is a thing you can carry', () => { const real = MOD_IDS.filter((p) => !looksOnly(p)); expect(real.length).toBeGreaterThanOrEqual(20); expect(real.length).toBeLessThanOrEqual(24); expect(Object.keys(PARTS).sort()).toEqual([...MOD_IDS].sort()); for (const p of MOD_IDS) { expect(ITEMS[p].kind).toBe('mod'); expect(goesOn(p).length, p).toBeGreaterThan(0); } });
  it('each make something better and something worse, on every weapon they fit', () => {
    for (const id of HELD_IDS) for (const slot of SLOTS[id]) for (const p of options(id, slot)) { const { better, worse } = changes(id, slot, p); if (slot === 'finish') { expect([...better, ...worse], p).toEqual([]); continue; } expect(better.length, `${p} on ${id}: better`).toBeGreaterThan(0); expect(worse.length, `${p} on ${id}: worse`).toBeGreaterThan(0); }
  });
  it('are never simply better than another one in the same place', () => {
    const good: [keyof ReturnType<typeof gunWith>, 1 | -1][] = [['kick', -1], ['climb', -1], ['sway', -1], ['hip', -1], ['aim', -1], ['reload', -1], ['magazine', 1], ['spread', -1], ['range', 1], ['heard', -1], ['flash', -1], ['swap', -1]];
    for (const id of GUN_IDS) for (const slot of SLOTS[id]) for (const a of options(id, slot)) for (const b of options(id, slot)) if (a !== b && slot !== 'finish') { const x = gunWith(id, { [slot]: a }), y = gunWith(id, { [slot]: b }); expect(good.some(([k, s]) => (x[k] as number) * s < (y[k] as number) * s - 1e-9) || (PARTS[b].lamp && !PARTS[a].lamp), `${a} against ${b}`).toBe(true); }
  });
  it('go only where they belong', () => {
    expect(fits('pistol', 'sight', 'dotSight')).toBe(true); expect(fits('pistol', 'muzzle', 'dotSight')).toBe(false); expect(fits('hatchet', 'sight', 'dotSight')).toBe(false); expect(fits('shotgun', 'magazine', 'longMag')).toBe(false);
    expect(fits('hunting', 'handle', 'longHandle')).toBe(false); expect(fits('hatchet', 'handle', 'longHandle')).toBe(true); expect(fits('stone', 'finish', 'gunBlue')).toBe(false); expect(fits('pistol', 'finish', 'burlap')).toBe(false);
    for (const id of HELD_IDS) for (const slot of SLOTS[id]) expect(options(id, slot).length, `${id} ${slot}`).toBeGreaterThan(0); for (const id of GUN_IDS) expect(options(id, 'finish').length).toBeGreaterThanOrEqual(5);
  });
  it('are cloth and a finish on the sawed-off, and nothing else', () => {
    expect(SLOTS.shotgun).toEqual(['grip', 'finish']); expect(options('shotgun', 'grip')).toEqual(['clothWrap']); expect(options('shotgun', 'finish')).toEqual(expect.arrayContaining(['gunBlue', 'steelWool', 'greenPaint', 'whitePaint', 'burlap', 'rustWater']));
    for (const p of ['slottedBarrels', 'handStop', 'shellLoops', 'shellCard'] as const) expect(goesOn(p), p).toEqual(['pump']); expect(goesOn('buttPad')).toEqual(['pump', 'rifle']);
  });
  it('leave the plain weapons as they are', () => { for (const id of GUN_IDS) expect(gunWith(id)).toEqual({ ...GUNS[id], hip: GUNS[id].hip ?? 1, climb: 1, sway: 1, aim: 1, heard: HEARD.shot, flash: 1, swap: SWAP }); for (const id of MELEE_IDS) expect(bladeWith(id)).toEqual({ ...MELEE[id], swap: SWAP }); const r = new Rack(); expect(r.kept).toBeNull(); expect(r.swing('pistol').reach).toBe(1.9); });
  it('keep a gun a gun, whatever you put together', () => {
    for (const id of GUN_IDS) { const g = GUNS[id], all = mixes(id); expect(all.length).toBeGreaterThan(id === 'pistol' ? 100 : 1); for (const on of all) {
      const n = gunWith(id, on), is = (what: string, v: number, lo: number, hi: number) => { if (v < lo || v > hi) throw new Error(`${id} ${JSON.stringify(on)}: ${what} ${v}`); };
      is('kick', n.kick / g.kick, 0.4, 1.01); is('climb', n.climb, 0.5, 1.01); is('sway', n.sway, 0.45, 1.3); is('hip', n.hip / (g.hip ?? 1), 0.7, 1.15); is('aim', n.aim, 0.75, 1.65); is('reload', n.reload / g.reload, 0.6, 1.35); is('spread', n.spread / g.spread, 0.7, 1.01); is('range', n.range / g.range, 0.6, 1.45); is('heard', n.heard, 20, 100); is('flash', n.flash, 0.1, 1.65); is('swap', n.swap, 0.3, 1); is('magazine', n.magazine, g.magazine, 20);
      expect(n.damage).toBe(g.damage); expect(Number.isInteger(n.magazine)).toBe(true);
    } }
  });
  it('never make a blade drop them in one, or slower than they get up', () => { for (const id of MELEE_IDS) for (const on of mixes(id)) { const b = bladeWith(id, on); expect(b.damage).toBeLessThan(HEALTH); expect(b.lands).toBeLessThan(b.seconds); expect(b.seconds).toBeLessThan(1.1); expect(b.reach).toBeLessThan(2.5); expect(b.reach).toBeGreaterThan(1.55); expect(b.swap).toBeLessThan(0.7); } });
  it('are worth it: fewer cuts with a ground edge, and a head shot still drops them', () => { const cuts = (d: number) => Math.ceil(HEALTH / d); expect(cuts(bladeWith('hunting', { edge: 'whetstone' }).damage)).toBe(cuts(MELEE.hunting.damage) - 1); expect(cuts(bladeWith('stone', { edge: 'whetstone' }).damage)).toBe(cuts(MELEE.stone.damage) - 1); for (const on of mixes('pistol')) expect(gunWith('pistol', on).damage * HEADSHOT).toBeGreaterThanOrEqual(HEALTH); });
  it('say what changes in short, plain words', () => {
    expect(changes('pistol', 'magazine', 'longMag').better).toEqual(['Holds 20 rounds, not 12']); expect(changes('pistol', 'magazine', 'longMag').worse).toContain('Reloads in 2.3 s, not 1.9'); expect(changes('pistol', 'muzzle', 'muffler').better[0]).toBe('Heard 26 m away, not 75'); expect(changes('pistol', 'under', 'gunLight').better[0]).toMatch(/light/i); expect(changes('pistol', 'under', null, { under: 'gunLight' }).worse).toContain('No light on the gun');
    expect(changes('hunting', 'edge', 'whetstone').better).toEqual(['Hits for 50, not 36']); expect(changes('pistol', 'magazine', null, { magazine: 'longMag' }).worse).toEqual(['Holds 12 rounds, not 20']);
    for (const id of HELD_IDS) for (const slot of SLOTS[id]) for (const p of options(id, slot)) for (const t of Object.values(changes(id, slot, p)).flat()) { expect(t.length).toBeLessThan(48); expect(t).not.toMatch(/NaN|undefined|Infinity/); } for (const p of MOD_IDS) { expect(PARTS[p].about.length).toBeLessThan(110); expect(onName(p).length).toBeLessThan(22); } for (const s of Object.values(SLOT_NAMES)) expect(s.length).toBeLessThan(18);
  });
  it('that need a bench are the barrels, the stock, the edge and a new handle', () => { expect(MOD_IDS.filter((p) => PARTS[p].bench).sort()).toEqual(['backWeight', 'buttPad', 'longHandle', 'slottedBarrels', 'whetstone']); expect(benchFor('buttPad', null)).toBe(true); expect(benchFor(undefined, 'dotSight')).toBe(false); expect(USES.bench).toBeGreaterThan(USES.fit); });
});
describe('putting parts on', () => {
  it('takes it out of your pack, and gives back what was there', () => {
    const r = new Rack(), p = pack(['clothWrap', 1], ['rubberSleeve', 1]), a = full(); expect(r.fit('pistol', 'grip', 'clothWrap', p, a)).toBeNull(); expect([p.count('clothWrap'), p.count('rubberSleeve')]).toEqual([0, 1]); expect(r.gun('pistol').hip).toBeCloseTo(0.85);
    expect(r.fit('pistol', 'grip', 'rubberSleeve', p, a)).toBeNull(); expect([p.count('clothWrap'), p.count('rubberSleeve')]).toEqual([1, 0]); expect(r.gun('pistol').hip).toBe(1); expect(r.fit('pistol', 'grip', null, p, a)).toBeNull(); expect([p.count('clothWrap'), p.count('rubberSleeve')]).toEqual([1, 1]); expect(r.on.pistol).toEqual({});
  });
  it('is refused without the part, on the wrong weapon, or twice', () => { const r = new Rack(), p = pack(['dotSight', 1], ['hatchet', 1]), a = full(); expect(r.fit('pistol', 'muzzle', 'brake', p, a)).toMatch(/find one/); expect(r.fit('pistol', 'muzzle', 'dotSight', p, a)).toMatch(/not go/); expect(r.fit('pistol', 'sight', null, p, a)).toMatch(/nothing/); expect(r.fit('pistol', 'sight', 'dotSight', p, a)).toBeNull(); expect(r.fit('pistol', 'sight', 'dotSight', p, a)).toMatch(/already/); expect(r.fit('hunting', 'handle', 'cordWrap', p, a)).toMatch(/do not have/); });
  it('makes one first when you have what it takes, and says what is missing when you do not', () => {
    const r = new Rack(), p = pack(['bandage', 2]), a = full(); expect(r.stops('pistol', 'magazine', 'tapedMags', p, a)).toBeNull(); expect(p.count('bandage')).toBe(2); expect(r.fit('pistol', 'magazine', 'tapedMags', p, a)).toBeNull(); expect(p.stacks).toEqual([]); expect(r.gun('pistol').reload).toBeCloseTo(1.9 * 0.62);
    expect(r.fit('pistol', 'muzzle', 'muffler', pack(['nails', 5]), a)).toMatch(/5 of 12 nails/); expect(missing(new Pack(), 'dotSight')).toBe('You have to find one'); expect(r.fit('pistol', 'grip', null, new Pack(), a)).toMatch(/nothing/);
  });
  it('knows what is on, what you have, what you could make and what you have to look for', () => { const p = pack(['dotSight', 1], ['bandage', 2]), on: On = { grip: 'clothWrap' }; expect((['grip:clothWrap', 'sight:dotSight', 'magazine:tapedMags', 'magazine:longMag', 'muzzle:muffler'] as const).map((s) => { const [slot, part] = s.split(':') as ['grip', ModId]; return standing(on, slot, part, p); })).toEqual(['on', 'have', 'make', 'none', 'none']); });
  it('keeps a tin or a whetstone in your pack, for the next weapon', () => { const r = new Rack(), p = pack(['whetstone', 1], ['greenPaint', 1], ['hunting', 1], ['shotgun', 1]), a = full(); expect(r.fit('hunting', 'edge', 'whetstone', p, a)).toBeNull(); expect(p.count('whetstone')).toBe(1); expect(r.fit('pistol', 'finish', 'greenPaint', p, a)).toBeNull(); expect(r.fit('shotgun', 'finish', 'greenPaint', p, a)).toBeNull(); expect(r.fit('pistol', 'finish', null, p, a)).toBeNull(); expect(p.count('greenPaint')).toBe(1); });
  it('gives back the rounds that no longer fit in', () => { const r = new Rack({ pistol: { magazine: 'longMag' } }), p = pack(['rounds', 3]), a = { pistol: 20, shotgun: 2, pump: 0, rifle: 0 }; expect(r.fit('pistol', 'magazine', null, p, a)).toBeNull(); expect(a.pistol).toBe(12); expect(p.count('rounds')).toBe(11); expect(p.count('longMag')).toBe(1); });
  it('is refused when those rounds have nowhere to go, and nothing changes', () => { const r = new Rack({ pistol: { magazine: 'longMag' } }), p = new Pack(), a = { pistol: 20, shotgun: 2, pump: 0, rifle: 0 }; for (let i = 0; i < p.places; i++) p.add({ id: 'bat', n: 1 }); const was = JSON.stringify(p.stacks); expect(r.fit('pistol', 'magazine', null, p, a)).toMatch(/No room/); expect([a.pistol, JSON.stringify(p.stacks), r.on.pistol.magazine]).toEqual([20, was, 'longMag']); a.pistol = 12; expect(r.fit('pistol', 'magazine', null, p, a)).toBeNull(); });
  it('never loses or makes up anything, however long you go on', () => {
    const FROM = { pistol: 'rounds', shotgun: 'shells', pump: 'shells', rifle: 'riflerounds' } as const, rnd = luck(5), r = new Rack(), p = pack(['riflerounds', 9], ['rifle', 1], ['rounds', 40], ['shells', 9], ['hunting', 1], ['hatchet', 1], ['stone', 1], ['pump', 1], ...MOD_IDS.map((m): [ItemId, number] => [m, 2])), a = full(); p.places = 9;
    const all = () => { const n: Partial<Record<ItemId, number>> = {}; for (const s of p.stacks) n[s.id] = (n[s.id] ?? 0) + s.n; for (const id of HELD_IDS) for (const m of Object.values(r.on[id]) as ModId[]) if (!PARTS[m].stays) n[m] = (n[m] ?? 0) + 1; n.rounds = (n.rounds ?? 0) + a.pistol; n.shells = (n.shells ?? 0) + a.shotgun + a.pump; n.riflerounds = (n.riflerounds ?? 0) + a.rifle; return n; }, was = all(); let did = 0;
    for (let i = 0; i < 4000; i++) { const id = HELD_IDS[Math.floor(rnd() * HELD_IDS.length)], slot = SLOTS[id][Math.floor(rnd() * SLOTS[id].length)], can = [null, ...options(id, slot)]; if (r.fit(id, slot, can[Math.floor(rnd() * can.length)], p, a) === null) did++; for (const g of GUN_IDS) { const more = Math.min(r.gun(g).magazine - a[g], p.count(FROM[g])); if (rnd() < 0.2 && more > 0) { p.spend(FROM[g], more); a[g] += more; } } expect(all()).toEqual(was); }
    expect(did).toBeGreaterThan(1500);
  });
});
describe('the numbers in play', () => {
  it('reach the gun in your hands: more in it, a faster reload, a slower draw', () => {
    const r = new Rack(), p = pack(['longMag', 1], ['rounds', 50]), a = new Arms(p.spare(), () => p.blades(), r); r.fit('pistol', 'magazine', 'longMag', p, a.ammo); a.update(0.1, { reload: true }); expect(a.reloading).not.toBeNull(); a.update(2, {}); expect(a.ammo.pistol).toBe(12); a.update(0.3, {}); expect([a.ammo.pistol, p.count('rounds')]).toEqual([20, 42]);
    p.add({ id: 'hatchet', n: 1 }); p.add({ id: 'wristLoop', n: 1 }); r.fit('hatchet', 'handle', 'wristLoop', p, a.ammo); a.update(0.1, { pick: 'melee' }); expect(a.id).toBe('hatchet'); expect(a.update(0.5, { fire: true })).toEqual([]); expect(a.update(0.1, { fire: true })).toEqual(['swing']); expect(a.hit.seconds).toBeCloseTo(0.85 * 0.88);
  });
  it('a magazine that shrinks under a reload never takes rounds out of the gun by itself', () => { const p = pack(['rounds', 20]), r = new Rack({ pistol: { magazine: 'longMag' } }), a = new Arms(p.spare(), () => [], r); a.ammo.pistol = 5; a.update(0.1, { reload: true }); r.fit('pistol', 'magazine', null, p, a.ammo); a.ammo.pistol = 12; a.update(3, {}); expect([a.ammo.pistol, p.count('rounds')]).toEqual([12, 20]); });
  it('shots stray less from the hip with a grip, and just as little at your eye', () => { const s = { aim: 0, speed: 0, grounded: true, crouched: 0, prone: 0, heat: 0 }; expect(strayOf(gunWith('pistol', { grip: 'clothWrap' }), s)).toBeLessThan(strayOf(GUNS.pistol, s)); expect(strayOf(gunWith('pistol', { grip: 'clothWrap' }), { ...s, aim: 1 })).toBeCloseTo(strayOf(GUNS.pistol, { ...s, aim: 1 })); });
  it('your aim moves as much as its sway says, crouched or not', () => { const at = (sway: number, steady: number) => { const f = new Feel(); f.aim(0.7, 1, swaying(sway, steady), 0, 0, 0, null); return f.pitch; }; for (const steady of [0, 0.5, 0.9]) for (const sway of [0.5, 0.8, 1.19]) expect(at(sway, steady)).toBeCloseTo(at(1, steady) * sway, 10); expect(swaying(1, 0.4)).toBeCloseTo(0.4); });
  it('your companion swings what you made, if you gave it away', () => { const c = new Companion({ ...FIRST, met: true }), r = new Rack({ hatchet: { edge: 'backWeight' } }), foe = { x: 1, z: 0, hunts: true }, s = { me: { x: 0, z: 0 }, you: { x: 0, z: 1, yaw: 0, speed: 0, running: false, crouched: false, down: false }, foes: [foe], clear: () => true }; const long = () => { let t = 0, on = false; for (let i = 0; i < 400; i++) { c.think(0.01, s); if (c.swing !== null) { on = true; t += 0.01; } else if (on) break; } return t; }; const plain = long(); c.can = (id) => r.blade(id); for (let i = 0; i < 80; i++) c.think(0.01, { ...s, foes: [] }); expect(long()).toBeGreaterThan(plain * 1.08); });
  it('only a light under the barrel lights the way', () => { expect(lamp({ under: 'gunLight' })).toBe(true); expect(lamp({ under: 'railWeight', sight: 'dotSight' })).toBe(false); expect(lamp(undefined)).toBe(false); });
});
describe('kept and sent', () => {
  it('a save keeps what is on, and old saves and nonsense are plain weapons', () => {
    const on = { pistol: { sight: 'dotSight', muzzle: 'muffler' }, hatchet: { edge: 'backWeight' } } as const, r = new Rack(JSON.parse(JSON.stringify(on))); expect(r.kept).toEqual(on); expect(new Rack(r.kept).kept).toEqual(on);
    for (const v of [undefined, null, 7, 'x', [], { pistol: null }, { pistol: { sight: 'hatchet', muzzle: 'dotSight', stock: 'buttPad' }, rifle: { sight: 'dotSight' }, hunting: { handle: 'longHandle', edge: 4 } }]) expect(fittedOf(v)).toEqual({}); expect(isMod('toString')).toBe(false);
  });
  it('what an old save has on a weapon that no longer takes it goes back to the pack, once', () => {
    const old = { hours: 30, home: { x: 1, z: 2 }, pack: [{ id: 'buttPad', n: 1 }], fitted: { shotgun: { sight: 'dotSight', barrels: 'slottedBarrels', forend: 'clothWrap', stock: 'buttPad', shells: 'shellCard', finish: 'burlap' }, pistol: { grip: 'clothWrap' } } }, s = restore(JSON.parse(JSON.stringify(old)))!, p = new Pack();
    for (const k of s.pack) expect(p.add(k)).toBe(0); expect(s.fitted).toEqual({ shotgun: { finish: 'burlap' }, pistol: { grip: 'clothWrap' } }); expect((['dotSight', 'slottedBarrels', 'clothWrap', 'buttPad', 'shellCard', 'burlap'] as const).map((id) => p.count(id))).toEqual([1, 1, 1, 2, 1, 0]);
    const again = restore(JSON.parse(JSON.stringify({ ...s, pack: p.stacks })))!; expect(again.pack).toEqual(p.stacks); expect(again.fitted).toEqual(s.fitted);
    const full = new Pack(1); full.add({ id: 'bat', n: 1 }); for (const k of looseOf(old.fitted)) expect(full.add(k)).toBe(0); // they go in the side pockets, so there is always room
    for (const v of [undefined, null, 7, { pistol: { magazine: 'brake', finish: 'greenPaint' } }, { hunting: { edge: 'whetstone' } }]) expect(looseOf(v)).toEqual([]);
  });
  it('a save file keeps them, and as many rounds as fit in with them on', () => {
    const base = { hours: 30, home: { x: 1, z: 2 }, ammo: { pistol: 20, shotgun: 2 } }, kept = restore(JSON.parse(JSON.stringify({ ...base, fitted: { pistol: { magazine: 'longMag', sight: 'dotSight' } } })))!; expect(kept.fitted).toEqual({ pistol: { magazine: 'longMag', sight: 'dotSight' } }); expect(kept.ammo).toEqual({ pistol: 20, shotgun: 2, pump: 0, rifle: 0 });
    for (const old of [base, { ...base, fitted: 'x' }, { ...base, fitted: { pistol: { magazine: 'brake' } } }]) { const s = restore(old)!; expect('fitted' in s).toBe(false); expect(s.ammo.pistol).toBe(12); }
  });
});
describe('finding and making them', () => {
  it('take up no place in a pack, however many', () => { const p = new Pack(2); for (const m of MOD_IDS) expect(p.add({ id: m, n: 3 })).toBe(0); expect(p.full).toBe(false); p.add({ id: 'bat', n: 2 }); expect(p.full).toBe(true); expect(p.add({ id: 'dotSight', n: 9 })).toBe(0); expect(p.add({ id: 'cap', n: 1 })).toBe(1); expect([p.room('cap'), p.room('dotSight') > 50, pocketed('dotSight'), pocketed('bat')]).toEqual([0, true, true, false]); });
  it('go on the pump one shell at a time too: a faster hand for each', () => { const on = gunWith('pump', { shells: 'shellCard' }); expect(on.each).toBeCloseTo(GUNS.pump.each! * 0.7); expect(on.reload).toBeCloseTo(GUNS.pump.reload * 0.7); expect(gunWith('pistol').each).toBeUndefined(); });
  it('go on the pump only when you have it', () => { const p = pack(['buttPad', 1]), r = new Rack(); expect(r.fit('pump', 'stock', 'buttPad', p, full())).toMatch(/do not have/); p.add({ id: 'pump', n: 1 }); expect(r.fit('pump', 'stock', 'buttPad', p, full())).toBeNull(); expect(r.gun('pump').kick).toBeCloseTo(GUNS.pump.kick * 0.78); });
  it('every one can be found or made', () => { const found = new Set(Object.values(MODS_IN).flatMap((r) => Object.keys(r!.of))); for (const m of MOD_IDS) expect(found.has(m) || !!MADE[m], m).toBe(true); for (const f of found) expect(isMod(f), f).toBe(true); });
  it('are made from things in the game, and nothing is lost', () => { for (const [id, r] of Object.entries(MADE)) { const p = new Pack(); for (const [i, n] of Object.entries(r!.needs) as [ItemId, number][]) p.add({ id: i, n }); if (r!.any) p.add({ id: r!.any.of[0], n: 1 }); if (r!.tool) p.add({ id: r!.tool, n: 1 }); const { made, say } = craft(p, r!); expect(made, id).toBe(1); expect(say).toContain(ITEMS[id as ModId].name); expect(p.stacks.map((s) => s.id).sort()).toEqual([id, ...(r!.tool ? [r!.tool] : [])].sort()); } });
  it('turn up rarely, in places that make sense, and never instead of something else', () => {
    const per = (at: Spot | Life) => { const p = new Pockets(luck(9)); let n = 0; for (let i = 0; i < 20000; i++) { const got = at in SPOTS ? p.in(at as Spot) : p.of(at as Life); n += got.filter((s) => ITEMS[s.id].kind === 'mod').length; } return n / 20000; };
    const now = (at: Spot | Life) => { const r = MODS_IN[at]; if (!r) return 0; const all = Object.entries(r.of) as [ItemId, number][], sum = (of: typeof all) => of.reduce((n, [, w]) => n + w, 0); return (r.luck * sum(all)) / sum(all); };
    for (const at of [...Object.keys(SPOTS), ...Object.keys(LIVES)] as (Spot | Life)[]) expect(per(at), at).toBeCloseTo(now(at), 1); for (const none of ['fridge', 'medicine', 'nurse'] as const) expect(per(none)).toBe(0); expect(per('hunter')).toBeGreaterThan(3 * per('hiker'));
    expect(per('tools')).toBeGreaterThan(5 * per('trunk'));
    const usual = (spot: Spot) => { const p = new Pockets(luck(21)); let n = 0; for (let i = 0; i < 20000; i++) if (ofWorth(p.in(spot).filter((s) => ITEMS[s.id].kind !== 'mod'))) n++; return n / 20000; }; expect(usual('till')).toBeCloseTo(SPOTS.till.luck, 1);
  });
  it('everything about them has a name and a weight', () => { for (const m of MOD_IDS) { expect(item(m).name.length).toBeLessThan(19); expect(item(m).lb ?? 0.3).toBeGreaterThan(0); } });
});
