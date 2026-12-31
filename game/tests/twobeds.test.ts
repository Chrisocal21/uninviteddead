import { describe, expect, it } from 'vitest';
import { bedSays, both, waits } from '../src/life/twobeds';
import { task } from '../src/hud/rules';
import { Pack } from '../src/loot/loot';
import { read, told, write, type Msg } from '../src/net/msg';

const at = { name: 'Nora', key: 'G', safe: 'Safe' };
describe('a night for two', () => {
  it('passes when both of you are in bed, and not before', () => { expect(both({ me: true, them: true })).toBe(true); expect(both({ me: true, them: false })).toBe(false); expect(both({ me: false, them: true })).toBe(false); });
  it('says plainly what is still missing', () => {
    expect(bedSays({ me: false, them: false, ...at })).toBe('G to lie down. The night passes once Nora is in a bed too. Safe'); expect(bedSays({ me: false, them: true, ...at })).toBe('G to sleep until morning. Nora is in bed already'); expect(bedSays({ me: true, them: false, ...at })).toBe('Waiting for Nora to lie down too. Walk to get up');
  });
  it('calls you when the other one waits, but not before water, wounds or the horde', () => {
    const key = { eat: '4', medicine: '5', make: 'X' }, s = { health: 100, food: 90, water: 90, hour: 21, loaded: 9, camp: false, waits: 'Nora' }; expect(task(new Pack(), s, key)).toEqual(waits('Nora')); expect(task(new Pack(), { ...s, hour: 12 }, key)).toBeNull();
    expect(task(new Pack(), { ...s, water: 5 }, key)!.title).toBe('Find water'); expect(task(new Pack(), { ...s, fort: { up: 0, eve: 0, on: true } }, key)!.title).toBe('The horde is here');
  });
  it('goes to the other one with what is sent anyway, and nothing but a yes counts', () => {
    const me = { x: 1, y: 2, z: 3, eyeY: 3.6, yaw: 0, pitch: 0, speed: 0, crouched: 0, prone: 0, lean: 0, climb: null, vault: null, grounded: true, running: false, gun: 'pistol', ammo: 1, aiming: false, reload: null, bash: null, shots: 0, down: false, use: null } as unknown as Parameters<typeof told>[2];
    const line = JSON.parse(write(told('aaaa', 1, me, null, false, null, { bed: true }))) as { more: object }, back = (more: object) => (read(JSON.stringify({ ...line, more })) as Extract<Msg, { t: 'me' }> | null)?.more;
    expect(line.more).toEqual({ bed: true }); expect(back(line.more)).toEqual({ bed: true }); for (const bed of [1, 'yes', false, null]) expect(back({ bed })).toEqual({});
  });
});
