import { describe, expect, it, vi } from 'vitest';
import { TIERS } from '../src/land/render/quality';
import { WORLD_QUALITY, worldOf } from '../src/land/world/quality';
import { RELAY, codeOf, roomOf, toRoom, wishOf } from '../src/net/address';
import { Bot } from '../src/net/bot';
import { pair, relay } from '../src/net/link';
import { LONGEST, packetOf, read, told, write, type Msg } from '../src/net/msg';
import { BEAT, QUIET, ROOMY, Room, giveWay, type Heard } from '../src/net/room';
import type { PlayerState } from '../src/player/state';
import { pack, unpack } from '../src/player/wire';
import type { Ground } from '../src/player/walker';
import { FURTHEST } from '../src/world/places';

const me = (more: Partial<PlayerState> = {}): PlayerState => ({ x: 1, y: 2, z: 3, yaw: 0.5, pitch: -0.2, speed: 4.4, grounded: true, running: false, crouched: 0, prone: 0, lean: 0, climbing: null, gun: 'pistol', ammo: 2, aiming: true, reload: null, bash: null, shots: 0, down: false, use: null, ...more });
/** Rooms on one wire, and what each of them heard. */
const wire = (...rooms: Room[]) => {
  const heard = new Map<Room, Heard[]>(rooms.map((r) => [r, []])), all = new Set(rooms); let t = 0;
  const send = (from: Room, out: readonly Msg[]) => { for (const m of out) for (const r of [...all]) if (r !== from) { const back: Msg[] = []; heard.get(r)!.push(...r.hear(write(m), t, null, back)); send(r, back); } };
  return { heard, all, join(r: Room) { all.add(r); heard.set(r, []); }, leave(r: Room, says = true) { all.delete(r); if (says) send(r, [r.bye()]); }, get t() { return t; },
    run(seconds: number, of: (r: Room) => [PlayerState | null, number | null] = () => [null, null]) { for (const end = t + seconds; t < end - 1e-9; t += 1 / 60) for (const r of [...all]) { const { out, news } = r.tick(t, ...of(r)); heard.get(r)!.push(...news); send(r, out); } } };
};
const two = () => { const a = new Room('aaaa', 100), b = new Room('bbbb', 200), w = wire(a, b); return { a, b, w }; };

describe('the address', () => {
  it('has no room unless it says so, and knows the three kinds', () => { expect(roomOf('')).toBeNull(); expect(roomOf('?test')).toBeNull(); expect(roomOf('?room=')).toBeNull(); expect(roomOf('?room=test&gl')).toEqual({ by: 'windows', code: 'test' }); expect(roomOf('?room=bot')).toEqual({ by: 'bot', code: 'bot' }); expect(roomOf('?room=k7qx')).toEqual({ by: 'relay', code: 'K7QX' }); for (const bad of ['a', 'O-O0', '../x', 'K7QX%20K7QX1', '<b>']) expect(roomOf(`?room=${bad}`)).toBeNull(); });
  it('takes a code the way people type it', () => { expect(codeOf(' k7 qx ')).toBe('K7QX'); expect(codeOf('ab-cd1')).toBe('ABCD1'); for (const bad of ['', 'abc', 'ninelongg', 'test', 'Bot', '<b>x']) expect(codeOf(bad), bad).toBeNull(); expect(roomOf(`?room=${codeOf('k7qx')}`)).toEqual({ by: 'relay', code: 'K7QX' }); });
  it('knows who you would like to be', () => { expect(wishOf(toRoom('?gl', 'K7QX', 'him'))).toBe('him'); expect(wishOf('?room=K7QX')).toBeNull(); expect(wishOf('?room=K7QX&as=me')).toBeNull(); expect(toRoom('?room=K7QX&as=him', null)).toBe(''); expect(toRoom('?room=K7QX&as=him', 'bot')).toBe('?room=bot'); });
  it('keeps the rest of the address', () => { expect(toRoom('?gl&tier=low', 'bot')).toBe('?gl=&tier=low&room=bot'); expect(toRoom('?room=bot', null)).toBe(''); });
});
describe('what comes in', () => {
  it('tells where somebody sits, and which animal they carry', () => { const say = (also: object) => (read(write(told('aaaa', 1, me(), null, false, null, also))) as Extract<Msg, { t: 'me' }>).more; expect(say({ sit: { x: 1.25, y: 2.5, z: -3.75, yaw: 1.5 }, game: { kind: 'deer', size: 1.06, buck: true } })).toEqual({ sit: { x: 1.25, y: 2.5, z: -3.75, yaw: 1.5 }, game: { kind: 'deer', size: 1.06, buck: true } }); expect(say({})).toEqual({}); for (const more of [{ sit: [1, 2] }, { sit: 'x' }, { game: [9, 1, 0] }, { game: [3, 1, 0] }, { game: {} }]) expect((read(JSON.stringify({ ...JSON.parse(write(told('aaaa', 1, me(), null))), more })) as Extract<Msg, { t: 'me' }>).more).toEqual({}); });
  it('is read back as it was sent', () => { const s = me({ whole: { move: 'warm', at: 2.5 } }), m = read(write(told('aaaa', 12.3456, s, null))) as Extract<Msg, { t: 'me' }>; expect(m).toMatchObject({ t: 'me', id: 'aaaa', at: 12.346, more: { whole: { move: 'warm', at: 2.5 } } }); expect(unpack(m.p)).toEqual({ ...me() }); expect(write(told('a'.repeat(36), 99999.123, s, { car: 2, seat: 'beside' })).length).toBeLessThan(LONGEST); });
  it('is nothing if it is nonsense', () => { for (const bad of [undefined, 7, '', 'x', '[]', 'null', '{"t":"me"}', '{"t":"hi","id":"aaaa"}', '{"t":"bye","id":"<script>"}', JSON.stringify({ t: 'me', id: 'aaaa', at: 1, p: 'no' }), 'x'.repeat(5000)]) expect(read(bad), String(bad).slice(0, 30)).toBeNull(); });
  it('is kept within bounds', () => {
    const p = pack(me()); expect(packetOf(p)).toEqual(p); expect(packetOf(p.slice(0, 5))).toBeNull(); expect(packetOf([...p, 0, 0, 0, 0, 0, 0])).toBeNull(); expect(packetOf(p.map((v, i) => (i === 0 ? null : v)))).toBeNull(); expect(packetOf(p.map((v, i) => (i === 0 ? 'x' : v)))).toBeNull();
    const far = packetOf(p.map((v, i) => (i < 3 || i === 5 ? 1e9 : v)))!; expect(far.slice(0, 3)).toEqual([FURTHEST, 3000, FURTHEST]); expect(far[5]).toBe(40); const odd = unpack(packetOf(p.map((v, i) => (i === 12 ? 1e9 : i === 15 || i === 16 ? 1e9 : v)))!); expect(odd.gun).toBeTruthy(); expect(odd.use?.what).toBeTruthy(); expect(odd.use?.item).toBeTruthy();
  });
});
describe('a room for two', () => {
  it('gives the first one Nora and the second one Wes', () => { const { a, b, w } = two(); w.run(0.2); expect([a.who, b.who]).toEqual(['her', 'him']); expect(a.first && !b.first).toBe(true); expect(w.heard.get(a)).toEqual(['came']); expect(w.heard.get(b)).toEqual(['came', 'swap']); expect(a.peer!.who).toBe('him'); });
  it('lets you be either one, and whoever came first keeps theirs', () => {
    for (const [first, second, gets] of [['him', 'her', 'her'], ['her', 'him', 'him'], ['him', 'him', 'her'], ['her', 'her', 'him']] as const) { const a = new Room('aaaa', 100, first), b = new Room('bbbb', 200, second), w = wire(a, b); w.run(1.2); expect([a.who, b.who], `${first} ${second}`).toEqual([first, gets]); }
  });
  it('sorts it out when both open at the very same moment', () => { const a = new Room('zzzz', 100), b = new Room('bbbb', 100), w = wire(a, b); w.run(1); expect(new Set([a.who, b.who]).size).toBe(2); expect(b.who).toBe('her'); });
  it('lets no third one in, and lets them in once a place is free', () => { const { a, b, w } = two(), c = new Room('cccc', 300); w.run(0.5); w.join(c); w.run(1.5); expect(c.full).toBe(true); expect(w.heard.get(c)).toContain('full'); expect(a.peer!.id).toBe('bbbb'); expect(b.peer!.id).toBe('aaaa'); w.leave(a); w.run(1.5); expect(c.full).toBe(false); expect(c.peer!.id).toBe('bbbb'); expect([b.who, c.who]).toEqual(['him', 'her']); });
  it('notices when somebody goes, with a word or without one', () => { for (const says of [true, false]) { const { a, b, w } = two(); w.run(0.5); w.leave(b, says); w.run(says ? 0.1 : QUIET + BEAT + 0.5); expect(a.peer).toBeNull(); expect(w.heard.get(a)!.at(-1)).toBe('left'); } });
  it('ends when whoever opened it leaves, but not when only their line is gone', () => { for (const says of [true, false]) { const { a, b, w } = two(); w.run(0.5); w.leave(a, says); w.run(says ? 0.1 : QUIET + BEAT + 0.5); expect(b.peer).toBeNull(); expect(w.heard.get(b)!.at(-1)).toBe(says ? 'closed' : 'left'); } });
  it('shows the other one moving smoothly, whatever their clock says, and standing once nothing comes', () => {
    const { a, b, w } = two(), xs: number[] = []; w.run(0.3); let x = 0; for (let i = 0; i < 90; i++) { w.run(1 / 60, (r) => [me({ x: r === b ? (x += 4.4 / 60) : 0 }), 8]); if (i > 30) xs.push(a.at(w.t)!.s.x); }
    for (let i = 1; i < xs.length; i++) { expect(xs[i] - xs[i - 1]).toBeGreaterThan(0.03); expect(xs[i] - xs[i - 1]).toBeLessThan(0.12); } w.all.delete(b); w.run(2); expect(a.at(w.t)!.s).toMatchObject({ speed: 0, running: false });
  });
  it('hears a shot once, and not the ones from before you met', () => { const { a, b, w } = two(); let shots = 40; const say = (r: Room): [PlayerState, number] => [me({ shots: r === b ? shots : 0 }), 8]; w.run(0.5, say); expect(w.heard.get(a)!.filter((h) => typeof h === 'object')).toEqual([]); shots = 41; w.run(0.5, say); expect(w.heard.get(a)!.filter((h) => typeof h === 'object')).toEqual([{ shot: 'pistol' }]); });
  it('says little while you stand still', () => { const { a, b, w } = two(); let n = 0; const say = b.tick.bind(b); b.tick = (...q) => { const r = say(...q); n += r.out.filter((m) => m.t === 'me').length; return r; }; w.run(0.2); n = 0; w.run(4, () => [me(), 8]); expect(n).toBeLessThan(12); expect(a.peer).not.toBeNull(); });
  it('goes by the clock of whoever was first, and then never back', () => { const { a, b, w } = two(); w.run(1.2, (r) => [me(), r === a ? 30 : 8]); expect(b.clock(8)).toBe(30); expect(a.clock(30)).toBeNull(); const c = new Room('cccc', 50), d = new Room('dddd', 90), v = wire(c, d); v.run(1.2, (r) => [me(), r === c ? 9 : 20]); expect(d.clock(20)).toBe(9); v.run(1.2, (r) => [me(), r === c ? 9.4 : 9]); expect(d.clock(9)).toBeCloseTo(9.4); expect(c.clock(9.4)).toBeNull(); });
  it('lets nobody stand in the other one', () => {
    expect(giveWay({ x: 0, z: 0 }, { x: 1, z: 0 }, 0, 0.02)).toBeNull();
    for (const from of [{ x: 0, z: 0 }, { x: 0.3, z: 0.2 }]) { let a: { x: number; z: number } = { ...from }, b = { x: 0, z: 0 }, most = 0; for (let i = 0; i < 60; i++) { const p = giveWay(a, b, 1.57, 1 / 60) ?? a, q = giveWay(b, a, -1.57, 1 / 60) ?? b; most = Math.max(most, Math.hypot(p.x - a.x, p.z - a.z)); a = p; b = q; } expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(ROOMY - 0.01); expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeLessThan(ROOMY + 0.12); expect(most).toBeLessThan(0.06); }
  });
  it('tells what somebody does at a prep table, and how much of it', () => {
    const say = (more: object) => (read(JSON.stringify({ ...JSON.parse(write(told('aaaa', 1, me(), null))), more })) as Extract<Msg, { t: 'me' }>).more, sent = JSON.parse(write(told('aaaa', 1, me(), null, false, null, { prep: { id: 'grind', n: 3 } }))).more;
    expect(say(sent)).toEqual({ prep: { id: 'grind', n: 3 } }); for (const prep of [[99, 1], [0], ['cut', 1], [0, 0], [0, 1.5], [0, 5000], 'x', null]) expect(say({ prep }), JSON.stringify(prep)).toEqual({});
  });
  it('does not play with an older version of the game', () => { const a = new Room('aaaa', 1); expect(a.hear(JSON.stringify({ t: 'hi', v: 99, id: 'bbbb', born: 2, who: 'him', hours: null, ask: true }), 0)).toEqual(['older']); expect(a.peer).toBeNull(); });
});
describe('the pretend player', () => {
  const flat: Ground = { heightAt: () => 5, waterDepthAt: () => 0, trunksNear: () => [], inside: () => true };
  it('is met, seen walking about, and heard, all through the messages', () => {
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, [near, far] = pair(), you = new Room('you-1', 100), heard: Heard[] = []; let t = 0; near.hear((raw) => { const out: Msg[] = []; heard.push(...you.hear(raw, t, 8, out)); for (const m of out) near.send(write(m)); });
    const bot = new Bot(far, () => flat, { path: (_, b) => [b], places: [{ x: 60, z: 10 }, { x: -50, z: 40 }, { x: 5, z: -70 }], you: () => ({ x: 0, z: 0 }), dark: () => false }, { x: 2, z: 0, yaw: 0 }, 200, rnd), does = new Set<string>(); let most = 0, close = Infinity, item = '';
    for (; t < 240; t += 1 / 30) { bot.update(1 / 30, t); const { out } = you.tick(t, me(), 8); for (const m of out) near.send(write(m)); const s = you.at(t)?.s; if (s) { most = Math.max(most, Math.hypot(s.x, s.z)); item ||= s.use?.item ?? ''; if (bot.does === 'come') close = Math.min(close, Math.hypot(s.x, s.z)); } does.add(bot.does); }
    expect(heard).toContain('came'); expect(bot.room.who).toBe('him'); expect(you.who).toBe('her'); expect(most).toBeGreaterThan(20); expect(close).toBeLessThan(4); expect(item).toBe('jerky'); expect(does.size).toBe(7); expect(heard.some((h) => typeof h === 'object')).toBe(true); expect(heard).not.toContain('left');
  });
});
describe('over the internet', () => {
  it('has one plain address, and says so if there is none', () => { expect(RELAY).toMatch(/^wss:\/\/uninvited-dead-relay\.[a-z0-9-]+\.workers\.dev$/); const l = relay('K7QX', 'you-1', ''); expect(l.up()).toBe(false); expect(l.why()).toBe('Playing over the internet is not set up yet'); l.send('x'); l.leave(); });
  it('connects, comes back after a break or on a dead line, and keeps knocking while two are there', () => {
    vi.useFakeTimers(); const made: { url: string; readyState: number; onopen?(): void; onmessage?(e: { data: unknown }): void; onclose?(e: { code: number }): void; sent: string[]; send(t: string): void; close(): void }[] = [], got: unknown[] = [];
    const l = relay('K7QX', 'you-1', 'wss://r.example/', (url) => { const s = { url, readyState: 0, sent: [] as string[], send(t: string) { s.sent.push(t); }, close() {} }; made.push(s); return s as unknown as WebSocket; }); l.hear((m) => got.push(m)); expect(made[0].url).toBe('wss://r.example/room/K7QX?me=you-1'); l.send('early'); expect(made[0].sent).toEqual([]);
    made[0].readyState = 1; made[0].onopen!(); l.send('hello'); made[0].onmessage!({ data: 'yes' }); expect(made[0].sent).toEqual(['hello']); expect(got).toEqual(['yes']); made[0].onclose!({ code: 1006 }); expect(l.up()).toBe(false); vi.advanceTimersByTime(1100); expect(made).toHaveLength(2); made[1].onclose!({ code: 4001 }); expect(l.why()).toBe('Two are playing there already'); vi.advanceTimersByTime(8100); expect(made).toHaveLength(3);
    const c = made[2]; c.readyState = 1; c.onopen!(); expect(l.why()).toBe(''); vi.advanceTimersByTime(3100); expect(c.sent).toEqual(['ping']); c.onmessage!({ data: 'pong' }); expect(got).toEqual(['yes']); for (let i = 0; i < 10; i++) { vi.advanceTimersByTime(3000); c.onmessage!({ data: 'pong' }); } expect(made).toHaveLength(3);
    vi.advanceTimersByTime(15000); expect(made.length).toBeGreaterThan(3); expect(l.why()).toBe('No connection. Trying again'); const n = made.length; c.onclose!({ code: 1006 }); vi.advanceTimersByTime(100); expect(made).toHaveLength(n); l.leave(); vi.advanceTimersByTime(60000); expect(made).toHaveLength(n); vi.useRealTimers();
  });
});

describe('the woods in a room', () => {
  it('are the same whatever graphics each of you plays with, and your own when you play alone', () => {
    const woods = (same: boolean) => TIERS.map((t) => { const { treeDensity, shrubDensity } = worldOf(t, same); return `${treeDensity} ${shrubDensity}`; });
    expect(new Set(woods(true)).size).toBe(1); expect(new Set(woods(false)).size).toBe(3);
    for (const t of TIERS) { expect(worldOf(t)).toBe(WORLD_QUALITY[t]); expect(worldOf(t, true).viewDistance).toBe(WORLD_QUALITY[t].viewDistance); }
  });
});
