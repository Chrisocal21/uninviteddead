/**
 * The relay for playing Uninvited Dead together. One room for each code, two seats. It passes on what one says to the other and nothing else:
 * it does not look inside, and it keeps nothing. The game itself runs in the players' browsers.
 */
import { Bucket, LONGEST, PATIENCE, SEATS, allowed, roomIn } from './rules';

// just what is used of Cloudflare's own types, so the game needs no package for this folder
type Socket = WebSocket & { accept?(): void };
type State = { acceptWebSocket(s: Socket): void; getWebSockets(): Socket[] };
type Env = { ROOMS: { idFromName(name: string): unknown; get(id: unknown): { fetch(r: Request): Promise<Response> } }; /** Where the game may be played from, with commas between. */ ORIGINS: string; /** How often one address may knock. */ KNOCKS?: { limit(o: { key: string }): Promise<{ success: boolean }> } };
declare const WebSocketPair: new () => { 0: Socket; 1: Socket };

export default {
  async fetch(r: Request, env: Env): Promise<Response> {
    const url = new URL(r.url); if (url.pathname === '/') return new Response('Uninvited Dead: the relay is up.\n');
    const code = roomIn(url.pathname); if (!code) return new Response('No such room', { status: 404 });
    if (r.headers.get('Upgrade')?.toLowerCase() !== 'websocket') return new Response('A WebSocket, please', { status: 426 });
    if (!allowed(r.headers.get('Origin'), env.ORIGINS)) return new Response('Not from there', { status: 403 });
    if (env.KNOCKS && !(await env.KNOCKS.limit({ key: r.headers.get('CF-Connecting-IP') ?? '' })).success) return new Response('Too often', { status: 429 });
    return env.ROOMS.get(env.ROOMS.idFromName(code)).fetch(r);
  },
};

export class RoomForTwo {
  private buckets = new WeakMap<Socket, Bucket>();
  constructor(private state: State, _env: unknown) {}
  fetch(_: Request): Response {
    const { 0: theirs, 1: ours } = new WebSocketPair();
    if (this.state.getWebSockets().filter((s) => s.readyState === 1).length >= SEATS) { ours.accept?.(); ours.close(4001, 'Two are here already'); return this.upgraded(theirs); }
    this.state.acceptWebSocket(ours); return this.upgraded(theirs); // it sleeps between messages, so an open room costs next to nothing
  }
  private upgraded(webSocket: Socket) { return new Response(null, { status: 101, webSocket } as ResponseInit); }
  webSocketMessage(from: Socket, text: string | ArrayBuffer): void {
    let b = this.buckets.get(from); if (!b) this.buckets.set(from, (b = new Bucket(Date.now())));
    if (typeof text !== 'string' || text.length > LONGEST) { from.close(1009, 'Too long'); return; }
    if (!b.take(Date.now())) { if (b.dropped > PATIENCE) from.close(1008, 'Too much'); return; }
    for (const s of this.state.getWebSockets()) if (s !== from) try { s.send(text); } catch { /* on its way out */ }
  }
  webSocketClose(s: Socket, code: number): void { try { s.close(code === 1005 || code === 1006 ? 1000 : code); } catch { /* gone already */ } }
}
