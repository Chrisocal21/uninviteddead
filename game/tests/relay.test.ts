import { afterEach, describe, expect, it, vi } from 'vitest';
import worker, { RoomForTwo } from '../../relay/src/index';
import { BURST, Bucket, LONGEST, PATIENCE, RATE, SILENT, allowed, pageIn, roomIn } from '../../relay/src/rules';
import { roomOf } from '../src/net/address';
import { LONGEST as OURS } from '../src/net/msg';

const from = 'https://uninviteddead.vercel.app', env = (get = () => ({ fetch: async () => new Response('in') }), success = true) => ({ ROOMS: { idFromName: (n: string) => n, get }, ORIGINS: `${from}, http://localhost:3000`, KNOCKS: { limit: async () => ({ success }) } });
const knock = (path: string, head: Record<string, string> = { Upgrade: 'websocket', Origin: from }) => new Request(`https://relay.example${path}`, { headers: head });
describe('the door', () => {
  it('takes the same codes as the game', () => { for (const c of ['K7QX', 'ABCDEFGH', 'AB2', 'O0O0', 'K7QXK7QX2']) expect(!!roomIn(`/room/${c}`), c).toBe(roomOf(`?room=${c}`)?.by === 'relay'); expect(roomIn('/room/K7QX/x')).toBeNull(); expect(roomIn('/')).toBeNull(); expect(LONGEST).toBe(OURS); });
  it('lets in only the game, and only over a WebSocket', async () => {
    expect((await worker.fetch(knock('/room/K7QX'), env())).status).toBe(200); expect((await worker.fetch(knock('/room/K7QX', { Upgrade: 'websocket', Origin: 'https://elsewhere.example' }), env())).status).toBe(403); expect((await worker.fetch(knock('/room/K7QX', { Upgrade: 'websocket' }), env())).status).toBe(403);
    expect((await worker.fetch(knock('/room/K7QX', { Origin: from }), env())).status).toBe(426); expect((await worker.fetch(knock('/room/nope!'), env())).status).toBe(404); expect((await worker.fetch(knock('/room/K7QX'), env(undefined, false))).status).toBe(429); expect((await worker.fetch(knock('/', {}), env())).status).toBe(200);
    expect(allowed('http://localhost:3000', `${from}, http://localhost:3000`)).toBe(true); expect(allowed(null, '')).toBe(false); expect(allowed('', ',')).toBe(false);
  });
  it('lets a player say all they have to, and not a flood', () => { const b = new Bucket(0); let through = 0; for (let t = 0; t < 10000; t += 1000 / 12) through += Number(b.take(t)); expect(through).toBeGreaterThanOrEqual(120); const f = new Bucket(0); let much = 0; for (let t = 0; t < 1000; t++) much += Number(f.take(t)); expect(much).toBeLessThanOrEqual(BURST + RATE + 1); });
});
describe('a room', () => {
  type Fake = { readyState: number; got: string[]; closed: number | null; send(t: string): void; close(c: number): void; accept(): void };
  const sock = (): Fake => { const s: Fake = { readyState: 1, got: [], closed: null, send: (t) => { s.got.push(t); }, close: (c) => { s.closed = c; s.readyState = 3; }, accept: () => {} }; return s; };
  const room = () => { const all: Fake[] = [], pairs: Fake[] = [], tags = new Map<Fake, string[]>(); vi.stubGlobal('WebSocketRequestResponsePair', class {}); vi.stubGlobal('WebSocketPair', class { 0 = sock(); 1 = sock(); constructor() { pairs.push(this[1]); } }); vi.stubGlobal('Response', class { constructor(_: unknown, public init: { status: number }) {} }); const r = new RoomForTwo({ acceptWebSocket: (s, t = []) => { all.push(s as unknown as Fake); tags.set(s as unknown as Fake, t); }, getWebSockets: (t) => all.filter((s) => s.readyState === 1 && (!t || tags.get(s)!.includes(t))) as never, setWebSocketAutoResponse: () => {}, getWebSocketAutoResponseTimestamp: () => null }, {}); const join = (me = '') => { r.fetch({ url: `https://relay.example/room/K7QX${me && `?me=${me}`}` } as Request); return pairs.at(-1)!; }; return { r, join, say: (s: Fake, t: string | ArrayBuffer) => r.webSocketMessage(s as never, t) }; };
  afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });
  it('passes on what one says to the other, and not back', () => { const { join, say } = room(), a = join(), b = join(); say(a, 'hello'); expect(b.got).toEqual(['hello']); expect(a.got).toEqual([]); say(b, 'you too'); expect(a.got).toEqual(['you too']); });
  it('has two seats, and one is free again when somebody goes', () => { const { r, join, say } = room(), a = join(), b = join(), c = join(); expect(c.closed).toBe(4001); expect([a.closed, b.closed]).toEqual([null, null]); b.close(1000); r.webSocketClose(b as never, 1006); const d = join(); expect(d.closed).toBeNull(); say(d, 'here'); expect(a.got).toEqual(['here']); expect(c.got).toEqual([]); });
  it('gives a page its own seat back after a break, and a silent one to whoever comes', () => {
    vi.useFakeTimers(); const { join, say } = room(), a = join('page-a'), b = join('page-b'), again = join('page-a'); expect(a.closed).toBe(4002); expect([again.closed, b.closed]).toEqual([null, null]); say(again, 'back'); expect(b.got).toEqual(['back']); expect(a.got).toEqual([]); expect(join('page-c').closed).toBe(4001);
    vi.advanceTimersByTime(SILENT + 100); say(b, 'still here'); const c = join('page-c'); expect(again.closed).toBe(4002); expect([b.closed, c.closed]).toEqual([null, null]); say(c, 'hi'); expect(join('page-d').closed).toBe(4001); expect(pageIn('?me=<b>')).toBeNull(); expect(pageIn('')).toBeNull(); vi.useRealTimers();
  });
  it('shows out whoever sends too much, too long, or not text', () => { vi.spyOn(Date, 'now').mockReturnValue(1e6); /* all of it in one moment, however busy this computer is */ const { join, say } = room(), a = join(), b = join(); say(a, 'x'.repeat(LONGEST + 1)); expect(a.closed).toBe(1009); say(b, new ArrayBuffer(4)); expect(b.closed).toBe(1009); const e = room(), f = e.join(), g = e.join(); for (let i = 0; i < BURST + PATIENCE + 200 && f.closed === null; i++) e.say(f, 'x'); expect(f.closed).toBe(1008); expect(g.got.length).toBeLessThan(BURST + 40); });
});
