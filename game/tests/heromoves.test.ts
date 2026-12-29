import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { GLANCE, moveFor, type Around, type Move } from '../src/player/moves';
import type { PlayerState } from '../src/player/state';
import { pack, unpack } from '../src/player/wire';

const me = (more: Partial<PlayerState> = {}): PlayerState => ({ x: 0, y: 0, z: 0, yaw: 0, pitch: 0, speed: 0, grounded: true, running: false, crouched: 0, prone: 0, lean: 0, climbing: null, gun: 'hatchet', ammo: 0, aiming: false, reload: null, bash: null, shots: 0, down: false, use: null, ...more });
const at = (s: Partial<PlayerState> = {}, a: Partial<Around> = {}) => moveFor(me(s), { speed: 0, still: 3, vault: false, hurt: false, ...a });

describe('which recorded move a hero shows', () => {
  it('stands at ease once still, and looks round now and then', () => {
    expect(at()).toMatchObject({ move: 'idle', legs: true, left: true, right: true });
    expect(at({}, { still: 0.1 })).toBeNull();
    expect(at({}, { still: GLANCE.every - 1 })?.move).toBe('look'); expect(at({}, { still: GLANCE.every + 1 })?.move).toBe('idle');
  });
  it('leaves the arms to a gun, a reload or a swing', () => {
    expect(at({ gun: 'pistol' })).toMatchObject({ move: 'idle', left: false, right: false }); expect(at({ gun: 'pistol' }, { still: GLANCE.every - 1 })?.move).toBe('idle');
    for (const s of [{ bash: 0.3 }, { reload: 0.5, gun: 'pistol' }, { aiming: true, gun: 'shotgun' }] as Partial<PlayerState>[]) expect(at(s)).toBeNull();
    expect(at({ light: true })?.left).toBe(false);
  });
  it('leaves walking, crouching, crawling, falling and lying down to the ground', () => {
    expect(at({}, { speed: 2, still: 0 })).toBeNull();
    for (const s of [{ crouched: 1 }, { prone: 1 }, { grounded: false }, { climbing: 0.5 }, { down: true }]) expect(at(s)).toBeNull();
  });
  it('talks and listens only when nothing is near', () => {
    expect(at({ talk: 'says' })).toMatchObject({ move: 'talk', quiet: 'idle' }); expect(at({ talk: 'hears' })?.move).toBe('listen');
    expect(at({ talk: 'says', gun: 'shotgun' })).toMatchObject({ left: false, right: false });
    expect(at({ talk: 'says', foes: true })).toMatchObject({ move: 'stance', right: false }); expect(at({ foes: true, bash: 0.2 })?.move).toBe('stance');
  });
  it('vaults before anything else, and flinches on the move without losing its feet', () => {
    expect(at({ climbing: 0.5, foes: true }, { vault: true, speed: 4 })?.move).toBe('vault'); expect(at({ down: true }, { vault: true })).toBeNull();
    expect(at({ foes: true }, { hurt: true })).toMatchObject({ move: 'hit', legs: true, right: true }); expect(at({}, { hurt: true, speed: 3 })).toMatchObject({ move: 'hit', legs: false }); expect(at({ gun: 'pistol' }, { hurt: true })?.right).toBe(false);
  });
  it('bends to what stands there, kneels to what lies there, and has both hands full with an animal', () => {
    expect(at({ use: { what: 'search', k: 0.4, standing: true } })).toMatchObject({ move: 'pick', away: true }); expect(at({ use: { what: 'search', k: 0.4 } })).toBeNull(); expect(at({ use: { what: 'eat', k: 0.4 } })).toBeNull();
    expect(at({ load: true }, { speed: 2 })).toMatchObject({ move: 'carry', legs: false, left: true, right: true, away: true });
  });
  it('sends the new things last, and only when there are any', () => {
    expect(pack(me())).toHaveLength(17); const s = me({ load: true, hurt: true, foes: true, talk: 'hears', use: { what: 'search', k: 0.5, standing: true } });
    expect(unpack(JSON.parse(JSON.stringify(pack(s))))).toEqual(s); expect(unpack(pack(me({ talk: 'says' }))).talk).toBe('says');
    expect(unpack(pack(s).slice(0, 17))).toEqual(me({ use: { what: 'search', k: 0.5 } })); // from someone who does not know them
  });
  it('has every move in one small file', () => {
    const b = readFileSync('public/assets/players/moves.glb'), j = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString()) as { animations: { name: string }[] }, all: Record<Move, 1> = { idle: 1, look: 1, talk: 1, listen: 1, stance: 1, hit: 1, pick: 1, carry: 1, vault: 1 };
    expect(j.animations.map((a) => a.name).sort()).toEqual(Object.keys(all).sort()); expect(b.length).toBeLessThan(700_000);
  });
});
