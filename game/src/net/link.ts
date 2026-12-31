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
/** How often the line is tried, how long without an answer means that it is dead, and how often to knock where two are playing already (ms). */
const TRIES = 3000, DEAD = 7000, KNOCKS = 8000;
/** Over the internet. It comes back by itself after a break. `me`: this page, so that it gets its own seat back. `make`: for tests. */
export function relay(code: string, me: string, address = RELAY, make: (url: string) => WebSocket = (url) => new WebSocket(url)): Link {
  if (!address) return { send: () => {}, hear: () => {}, up: () => false, why: () => 'Playing over the internet is not set up yet', leave: () => {} };
  let s: WebSocket | null = null, why = 'Connecting', done = false, wait = 1000, asked = 0, heard = 0; const ears: ((raw: unknown) => void)[] = [];
  const go = () => {
    if (done) return; const c = make(`${address.replace(/\/+$/, '')}/room/${code}?me=${me}`); s = c; asked = heard = 0;
    c.onopen = () => { why = ''; wait = 1000; }; c.onmessage = (e) => { heard = Date.now(); if (e.data !== 'pong') for (const f of ears) f(e.data); };
    c.onclose = (e) => { if (s !== c) return; s = null; const full = e.code === 4001; why = full ? 'Two are playing there already' : 'No connection. Trying again'; setTimeout(go, full ? KNOCKS : wait); if (!full) wait = Math.min(6000, wait * 2); };
  };
  // when the Wi-Fi goes nobody says so: a line that does not answer is dropped for a new one
  setInterval(() => { if (done || !s || s.readyState === 0) return; if (s.readyState === 1 && asked <= heard) { asked = Date.now(); s.send('ping'); } else if (Date.now() - Math.max(asked, heard) > DEAD) { const c = s; s = null; why = 'No connection. Trying again'; c.close(); go(); } }, TRIES);
  go(); return { send: (text) => { if (s?.readyState === 1) s.send(text); }, hear: (f) => { ears.push(f); }, up: () => s?.readyState === 1, why: () => why, leave: () => { done = true; s?.close(1000); } };
}
export const linkFor = (p: Place, me: string): Link => (p.by === 'relay' ? relay(p.code, me) : windows(p.code));
