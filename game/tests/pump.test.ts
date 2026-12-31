import { describe, expect, it } from 'vitest';
import { Arms, GUNS, PUMP, SHOTGUNS, pumped, twoHands, type GunId } from '../src/gun/rules';
import { GUN_NAMES, hotbar } from '../src/hud/rules';
import { GUNS_IN, ITEMS, Pack, Pockets } from '../src/loot/loot';
import { weaponName } from '../src/menu/weapons';
import { restore } from '../src/save/save';

const luck = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const BOTH: readonly GunId[] = ['pistol', 'shotgun'];
/** The pump in your hands, with this many in it and this many in your pack. */
const armed = (loaded: number, shells: number, guns: readonly GunId[] = [...BOTH, 'pump']) => { const a = new Arms({ pistol: 24, shotgun: shells, pump: shells, rifle: 0 }, () => ['hunting'], undefined, () => guns); a.id = 'pump'; a.ammo.pump = loaded; return a; };
const run = (a: Arms, seconds: number) => { const out: string[] = []; for (let t = 0; t < seconds; t += 1 / 60) out.push(...a.update(1 / 60, {})); return out; };
const each = GUNS.pump.each!;

describe('the pump shotgun', () => {
  it('is worked after each shot, and only then shoots again', () => {
    const a = armed(5, 0); expect(a.update(0.016, { fire: true })).toEqual(['shot']); expect(a.racking).toBeNull(); expect(a.update(0.016, { fire: true })).toEqual([]);
    expect(run(a, PUMP.after + 0.05)).toEqual(['rack']); expect(a.racking).toBeGreaterThan(0); expect(a.update(0.016, { fire: true })).toEqual([]);
    run(a, GUNS.pump.between); expect(a.racking).toBeNull(); expect(a.update(0.016, { fire: true })).toEqual(['shot']); expect(a.ammo.pump).toBe(3); expect(PUMP.after + PUMP.takes).toBeLessThan(GUNS.pump.between);
  });
  it('slides all the way back and home again', () => { expect(pumped(0)).toBe(0); expect(pumped(0.45)).toBe(1); expect(pumped(1)).toBe(0); });
  it('takes one shell at a time until it is full', () => {
    const a = armed(3, 9); expect(a.update(0.016, { reload: true })).toEqual(['reload']); const got = run(a, PUMP.first + 2 * each + 0.1); expect(got).toEqual(['loaded', 'loaded']); expect([a.ammo.pump, a.spare.pump, a.reloading]).toEqual([5, 7, null]);
  });
  it('stops when there are no more shells', () => { const a = armed(1, 2); a.update(0.016, { reload: true }); expect(run(a, 4)).toEqual(['loaded', 'loaded']); expect([a.ammo.pump, a.spare.pump, a.reloading]).toEqual([3, 0, null]); });
  it('lets you stop halfway and shoot: the shell in your hand stays yours', () => {
    const a = armed(1, 9); a.update(0.016, { reload: true }); expect(run(a, PUMP.first + each + 0.2)).toEqual(['loaded']); expect(a.update(0.016, { fire: true })).toEqual([]); expect(a.reloading).toBeNull();
    expect(run(a, PUMP.home + 0.1)[0]).toBe('shot'); expect([a.ammo.pump, a.spare.pump]).toEqual([1, 8]);
  });
  it('shoots after the first shell when it was empty, and is worked before that', () => {
    const a = armed(0, 9); expect(a.update(0.016, { fire: true })).toEqual(['dry', 'reload']); a.update(0.016, { fire: true }); const got = run(a, PUMP.first + each + PUMP.takes + 0.1); expect(got.slice(0, 3)).toEqual(['loaded', 'rack', 'shot']); expect(a.ammo.pump).toBe(0); expect(a.spare.pump).toBe(8);
  });
  it('is worked once when it was empty and you fill it up', () => { const a = armed(0, 9); a.update(0.016, { reload: true }); expect(run(a, 5)).toEqual(['loaded', 'loaded', 'loaded', 'loaded', 'loaded', 'rack']); expect([a.ammo.pump, a.spare.pump]).toEqual([5, 4]); });
  it('remembers a reload you ask for while your hand is on the pump', () => { const a = armed(5, 9); a.update(0.016, { fire: true }); a.update(0.016, { reload: true }); const got = run(a, 3); expect(got).toEqual(['rack', 'reload', 'loaded']); expect(a.ammo.pump).toBe(5); });
  it('never makes up or loses a shell, whatever you do', () => {
    const rnd = luck(7), a = armed(5, 40); let shot = 0, all = 45; for (let i = 0; i < 20000; i++) { const got = a.update(1 / 60, { fire: rnd() < 0.05, reload: rnd() < 0.05, bash: rnd() < 0.004, swap: rnd() < 0.002, pick: rnd() < 0.02 ? 'shotgun' : null }); if (got.includes('shot')) shot++; if (i % 3000 === 2999) { a.spare.pump += 10; all += 10; } expect(a.ammo.pump).toBeLessThanOrEqual(5); }
    expect(shot).toBeGreaterThan(10); expect(a.ammo.pump + a.spare.pump).toBeLessThanOrEqual(all);
  });
  it('comes up on the key of the shotguns, and the same key goes to the other one', () => {
    const a = armed(5, 9); a.id = 'pistol'; expect(a.shotgun).toBe('pump'); const press = () => { a.update(0.016, { pick: 'shotgun' }); run(a, 1); return a.id; }; expect([press(), press(), press()]).toEqual(['pump', 'shotgun', 'pump']); a.update(0.016, { pick: 'shotgun' }); a.update(0.016, { pick: 'pistol' }); expect(a.shotgun).toBe('shotgun'); expect(press()).toBe('shotgun'); // the one you held last
  });
  it('is not there when you do not have it', () => {
    const a = armed(5, 9, BOTH); a.keep(); expect(a.id).toBe('pistol'); expect(a.shotgun).toBe('shotgun'); a.update(0.016, { pick: 'shotgun' }); run(a, 1); expect(a.id).toBe('shotgun'); a.update(0.016, { pick: 'shotgun' }); expect(a.id).toBe('shotgun'); a.update(0.016, { pick: 'pump' }); expect(a.id).toBe('shotgun');
    const seen = new Set<string>(); for (let i = 0; i < 8; i++) { a.update(0.016, { swap: true }); run(a, 1); seen.add(a.id); } expect([...seen].sort()).toEqual(['hunting', 'pistol', 'shotgun']); expect(a.loaded()).toBe(a.ammo.pistol + a.ammo.shotgun);
  });
  it('is held with two hands, like the sawed-off', () => { expect(SHOTGUNS.every(twoHands)).toBe(true); expect(twoHands('pistol')).toBe(false); });
});
describe('having one', () => {
  it('is a thing in your pack: one place, and it takes the shells of the sawed-off', () => {
    const p = new Pack(); p.add({ id: 'shells', n: 7 }); p.add({ id: 'shotgun', n: 1 }); expect(p.guns()).toEqual(['pistol', 'shotgun']); expect(p.add({ id: 'pump', n: 1 })).toBe(0); expect(p.guns()).toEqual(['pistol', 'shotgun', 'pump']); expect(p.stacks.length).toBe(3); const s = p.spare(); expect([s.shotgun, s.pump]).toEqual([7, 7]); s.pump -= 2; expect(p.count('shells')).toBe(5);
  });
  it('is called the same everywhere', () => { expect(GUN_NAMES).toEqual({ pistol: 'Pistol', shotgun: 'Sawed-off', pump: 'Pump shotgun', rifle: 'Hunting rifle' }); for (const id of ['pistol', 'shotgun', 'pump', 'rifle'] as const) expect(weaponName(id)).toBe(GUN_NAMES[id]); expect(ITEMS.pump.name).toBe(GUN_NAMES.pump); expect(ITEMS.rifle.name).toBe(GUN_NAMES.rifle); });
  it('shares the second place on the screen with the sawed-off', () => { const p = new Pack(), at = (shotgun?: GunId, held: GunId = 'pistol') => hotbar(p, { held, shotgun, food: 90, water: 90, health: 90, using: null })[1]; expect(at().name).toBe('Sawed-off'); expect([at('pump').name, at('pump').on]).toEqual(['Pump shotgun', false]); expect(at('pump', 'pump').on).toBe(true); });
  it('lies in a truck now and then, with a few shells, and nowhere else', () => {
    for (const at of ['bed', 'trunk', 'cupboard', 'till', 'fridge'] as const) { const p = new Pockets(luck(11)); let n = 0; for (let i = 0; i < 20000; i++) { const got = p.in(at); if (got.some((s) => s.id === 'pump')) { n++; expect(got.some((s) => s.id === 'shells' && s.n >= 2)).toBe(true); } } expect(n / 20000, at).toBeCloseTo(GUNS_IN[at] ?? 0, 2); if (!GUNS_IN[at]) expect(n).toBe(0); }
    const p = new Pockets(luck(12)); for (let i = 0; i < 5000; i++) for (const s of p.of('hunter')) expect(s.id).not.toBe('pump');
  });
  it('is kept in a save, with what is in it, and an old save still loads', () => {
    const base = { hours: 30, home: { x: 1, z: 2 }, held: 'pump', ammo: { pistol: 7, shotgun: 1, pump: 4, rifle: 0 }, pack: [{ id: 'pump', n: 1 }, { id: 'shells', n: 3 }], fitted: { pump: { stock: 'buttPad', shells: 'shellCard' } }, pump: true, saw: true }, s = restore(JSON.parse(JSON.stringify(base)))!;
    expect(s.held).toBe('pump'); expect(s.ammo).toEqual({ pistol: 7, shotgun: 1, pump: 4, rifle: 0 }); expect(s.fitted).toEqual(base.fitted); expect(s.pump).toBe(true); expect(s.pack).toEqual(base.pack);
    const old = restore({ hours: 30, home: { x: 1, z: 2 }, held: 'shotgun', ammo: { pistol: 7, shotgun: 1 } })!; expect(old.held).toBe('shotgun'); expect(old.ammo).toEqual({ pistol: 7, shotgun: 1, pump: 0, rifle: 0 }); expect('pump' in old).toBe(false);
  });
});
