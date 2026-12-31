/** Two players: down first, helped up by the other one, and patched up. */
import { describe, expect, it } from 'vitest';
import { ALONE, HELPED, LIES, LIFTS, REACH, aided, canDo, lies } from '../src/life/aid';
import { BAD } from '../src/life/wound';
import { Pack } from '../src/loot/loot';
import { Bot } from '../src/net/bot';
import { pair } from '../src/net/link';
import { LONGEST, read, told, write } from '../src/net/msg';
import { Room, type Heard } from '../src/net/room';
import { DEEDS } from '../src/player/deeds';
import { Use } from '../src/player/use';
import type { PlayerState } from '../src/player/state';

const me = (more: Partial<PlayerState> = {}): PlayerState => ({ x: 10, y: 5, z: -20, yaw: 0, pitch: 0, speed: 0, grounded: true, running: false, crouched: 0, prone: 0, lean: 0, climbing: null, gun: 'pistol', ammo: 12, aiming: false, reload: null, bash: null, shots: 0, down: false, use: null, ...more });
const pack = (...all: [string, number][]) => { const p = new Pack(); for (const [id, n] of all) p.add({ id: id as never, n }); return p; };
const mate = (more = {}) => ({ health: 100, bad: false, down: false, ...more });

describe('how long you lie there', () => {
  it('is long enough for the other one to come, if there is one on their feet', () => expect(lies(null, mate())).toBe(LIES));
  it('is no time to wait for if nobody can come', () => { expect(lies(null, null)).toBe(ALONE); expect(lies(null, mate({ down: true }))).toBe(ALONE); });
  it('gets short the moment they go down too, or are gone', () => { expect(lies(30, mate({ down: true }))).toBe(ALONE); expect(lies(30, null)).toBe(ALONE); expect(lies(1, null)).toBe(1); });
  it('goes on as it was while they are on their way', () => expect(lies(30, mate())).toBe(30));
});
describe('what you can do for them', () => {
  it('is to help them up when they are down, whatever you carry, from close by', () => { const p = pack(['kit', 1]); expect(canDo(mate({ health: 0, down: true }), REACH - 0.1, p)).toEqual({ up: true }); expect(canDo(mate({ health: 0, down: true }), REACH + 0.1, p)).toBeNull(); });
  it('is to patch them up with the best you have, medicine before cloth', () => {
    expect(canDo(mate({ health: 45, bad: true }), 1.5, pack(['bandage', 1], ['cloth', 9]))).toMatchObject({ dress: { id: 'bandage', n: 1 } }); expect(canDo(mate({ health: 45, bad: true }), 1.5, pack(['cloth', 9]))).toMatchObject({ dress: { id: 'cloth' } });
  });
  it('is to say so if you have nothing for a wound', () => expect(canDo(mate({ health: 45 }), 1.5, pack())).toEqual({ nothing: true }));
  it('is nothing for a scratch, and still something for a bad wound', () => { expect(canDo(mate({ health: 95 }), 1.5, pack(['bandage', 1]))).toBeNull(); expect(canDo(mate({ health: 95, bad: true }), 1.5, pack(['bandage', 1]))).toMatchObject({ dress: { id: 'bandage' } }); });
});
describe('what it does for them', () => {
  it('gets them on their feet, but the wound stays bad until it is seen to', () => { const to = aided(mate({ health: 0, down: true }), { up: true })!; expect(to).toEqual({ health: HELPED, bad: true, down: false }); expect(HELPED).toBeLessThan(BAD); });
  it('heals and shuts the wound, never over 100', () => { expect(aided(mate({ health: 40, bad: true }), { heals: 35, with: 'bandage' })).toEqual({ health: 75, bad: false, down: false }); expect(aided(mate({ health: 90 }), { heals: 35, with: 'bandage' })!.health).toBe(100); });
  it('comes to nothing if it is too late, or was done already', () => { expect(aided(mate(), { up: true })).toBeNull(); expect(aided(mate({ health: 0, down: true }), { heals: 35, with: 'bandage' })).toBeNull(); });
});
describe('told to the other one', () => {
  it('says how they are, and nothing while all is well', () => {
    const hurt = read(write(told('aaaa', 1, me(), null, false, { health: 37.4, bad: true }))) as { more: object }; expect(hurt.more).toEqual({ hp: 38, bad: true });
    expect((read(write(told('aaaa', 1, me(), null, false, { health: 100, bad: false }))) as { more: object }).more).toEqual({});
  });
  it('arrives as it was meant, and nonsense does not', () => {
    for (const aid of [{ up: true }, { heals: 35, with: 'bandage' }] as const) { const w = write({ t: 'aid', id: 'aaaa', aid }); expect(read(w)).toEqual({ t: 'aid', id: 'aaaa', aid }); expect(w.length).toBeLessThan(LONGEST); }
    for (const aid of [undefined, {}, { up: 1 }, { heals: 'x', with: 'bandage' }, { heals: 20, with: 'sword' }, { heals: -5, with: 'bandage' }]) expect(read(JSON.stringify({ t: 'aid', id: 'aaaa', aid }))).toBeNull();
  });
  it('is heard from the one who is with you, and from nobody else', () => {
    const a = new Room('aaaa', 100), b = new Room('bbbb', 200); const meet = (from: Room, to: Room, now: number) => { for (const m of from.tick(now, me(), 8).out) { const out: Parameters<Room['hear']>[3] = []; to.hear(write(m), now, 8, out); for (const r of out!) from.hear(write(r), now, 8); } };
    for (let t = 0; t < 1; t += 0.1) { meet(a, b, t); meet(b, a, t); } const say = (id: string) => write({ t: 'aid', id, aid: { up: true } });
    expect(a.hear(say('bbbb'), 1)).toEqual([{ aid: { up: true } }]); expect(a.hear(say('cccc'), 1)).toEqual([]);
  });
});
describe('helping somebody up', () => {
  it('takes as long as it takes, with the hand on them all the while, and can be broken off', () => {
    const u = new Use(); u.start('search', 'help', undefined, LIFTS); let done: string | null = null, t = 0; const at: number[] = []; while (!done && t < 9) { done = u.update(0.05); t += 0.05; if (!done) at.push(u.deed!.k); }
    expect(t).toBeCloseTo(LIFTS, 1); const holds = at.filter((k) => k >= 0.3 && k <= DEEDS.help.does + 0.01).length * 0.05; expect(holds).toBeGreaterThan(LIFTS - 1); expect(at.every((k, i) => !i || k >= at[i - 1])).toBe(true); expect(u.deed!.k).toBeCloseTo(DEEDS.help.does, 1);
    const v = new Use(); v.start('search', 'help', undefined, LIFTS); v.update(2); v.stop(); expect(v.now).toBeNull();
  });
});
describe('the pretend player', () => {
  /** You and it on a flat field. `how`: how you are, each frame. `heard`: with when. */
  const field = (how: (t: number) => { down?: boolean; health?: number; bad?: boolean }, seconds: number, each: (t: number, bot: Bot, say: (m: Parameters<typeof write>[0]) => void) => void = () => {}) => {
    let seed = 11, t = 0; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, [near, far] = pair(), you = new Room('you-1', 100), heard: { t: number; h: Heard }[] = [], seen: { t: number; s: PlayerState; hp: number; bad: boolean }[] = [];
    near.hear((raw) => { const out: Parameters<Room['hear']>[3] = []; for (const h of you.hear(raw, t, 8, out)) heard.push({ t, h }); for (const m of out!) near.send(write(m)); });
    const bot = new Bot(far, () => ({ heightAt: () => 5, waterDepthAt: () => 0, trunksNear: () => [], inside: () => true }), { path: (_, b) => [b], places: [{ x: 60, z: 10 }, { x: -50, z: 40 }], you: () => ({ x: 0, z: 0 }), dark: () => false }, { x: 20, z: 0, yaw: 0 }, 200, rnd);
    for (; t < seconds; t += 1 / 30) { each(t, bot, (m) => near.send(write(m))); bot.update(1 / 30, t); const h = { health: 100, bad: false, down: false, ...how(t) }; for (const m of you.tick(t, me({ x: 0, z: 0, down: h.down }), 8, null, false, h).out) near.send(write(m)); const p = you.at(t); if (p) seen.push({ t, s: p.s, hp: p.more.hp ?? 100, bad: !!p.more.bad }); }
    return { heard, seen, aids: heard.flatMap(({ t, h }) => (typeof h === 'object' && 'aid' in h ? [{ t, aid: h.aid }] : [])) };
  };
  it('comes when you are down, and helps you up in time', () => {
    let up = Infinity; const { aids, seen } = field((t) => ({ down: t > 5 && t < up, health: t > 5 && t < up ? 0 : 100 }), 40, (t) => { if (t > 30) up = t; }); expect(aids.length).toBeGreaterThan(0); expect(aids[0].aid).toEqual({ up: true }); expect(aids[0].t).toBeLessThan(5 + LIES - 5);
    const at = seen.filter((k) => k.t > aids[0].t - LIFTS + 0.5 && k.t < aids[0].t - 0.2); expect(at.every((k) => Math.hypot(k.s.x, k.s.z) < REACH && k.s.deed?.how === 'help')).toBe(true);
  });
  it('patches you up when you are badly hurt, and not all the time', () => { const { aids } = field(() => ({ health: 45, bad: true }), 30); expect(aids.length).toBe(1); expect(aids[0].aid).toMatchObject({ with: 'bandage' }); });
  it('goes down when the dead have bitten it often enough, and gets up when you help it', () => {
    let helped = false; const { seen } = field(() => ({}), 40, (t, _, say) => { if (t > 2 && t < 14 && Math.floor(t * 30) % 30 === 0) say({ t: 'bite', id: 'you-1', at: t, i: 0, g: 0 }); if (t > 25 && !helped) { helped = true; say({ t: 'aid', id: 'you-1', aid: { up: true } }); } });
    expect(seen.some((k) => k.hp < BAD && k.bad && !k.s.down)).toBe(true); const lay = seen.filter((k) => k.s.down); expect(lay.length).toBeGreaterThan(30); expect(lay.at(-1)!.t).toBeLessThan(26); expect(seen.some((k) => k.t > 25 && k.s.whole?.move === 'get_up')).toBe(true); expect(seen.at(-1)).toMatchObject({ bad: true });
  });
});
