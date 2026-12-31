/** How the messages travel. All of them are the same to the game: send, hear, leave. Nothing in here knows what is in a message. */
import { RELAY, type Room as Place } from './address';

export type Link = { send(text: string): void; /** What to do with what comes in. */ hear(f: (raw: unknown) => void): void; /** Is it up? */ up(): boolean; /** Why it is not, in words, or ''. */ why(): string; leave(): void };
/** Two ends in one page: what goes in at one comes out at the other. For the pretend player, and for tests. */
export function pair(): [Link, Link] {
  const ears: ((raw: unknown) => void)[][] = [[], []]; let on = true;
  const end = (me: 0 | 1): Link => ({ send: (text) => { if (on) for (const f of ears[1 - me]) f(text); }, hear: (f) => { ears[me].push(f); }, up: () => on, why: () => '', leave: () => { on = false; } }); return [end(0), end(1)];
}
/** Two windows of the same browser on one computer. */
export function windows(code: string): Link {
  const c = typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel(`uninvited-dead:${code}`);
  return { send: (text) => c?.postMessage(text), hear: (f) => c?.addEventListener('message', (e: MessageEvent) => f(e.data)), up: () => c !== null, why: () => (c ? '' : 'This browser cannot connect two windows'), leave: () => c?.close() };
}
/** Over the internet. It comes back by itself after a break. `make`: for tests. */
export function relay(code: string, address = RELAY, make: (url: string) => WebSocket = (url) => new WebSocket(url)): Link {
  if (!address) return { send: () => {}, hear: () => {}, up: () => false, why: () => 'Playing over the internet is not set up yet', leave: () => {} };
  let s: WebSocket | null = null, why = 'Connecting', done = false, wait = 1000; const ears: ((raw: unknown) => void)[] = [];
  const go = () => {
    if (done) return; s = make(`${address.replace(/\/+$/, '')}/room/${code}`);
    s.onopen = () => { why = ''; wait = 1000; }; s.onmessage = (e) => { for (const f of ears) f(e.data); };
    s.onclose = (e) => { s = null; if (e.code === 4001) { why = 'Two are playing there already'; done = true; return; } why = 'No connection. Trying again'; if (!done) setTimeout(go, wait); wait = Math.min(15000, wait * 2); };
  };
  go(); return { send: (text) => { if (s?.readyState === 1) s.send(text); }, hear: (f) => { ears.push(f); }, up: () => s?.readyState === 1, why: () => why, leave: () => { done = true; s?.close(1000); } };
}
export const linkFor = (p: Place): Link => (p.by === 'relay' ? relay(p.code) : windows(p.code));
