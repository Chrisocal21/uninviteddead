/** Which room this page is in, by the end of its address. Without `?room=` nothing of playing together runs. Pure rules. */
import type { Who } from '../friend/duo';
/** Where the relay stands (`relay/`), as in "wss://…". Empty: only two windows on one computer and the pretend player work. */
export const RELAY = 'wss://uninvited-dead-relay.recipeer-cbv.workers.dev';
export type Room = { /** `windows`: two windows of one browser. `bot`: a pretend player. `relay`: over the internet. */ by: 'windows' | 'bot' | 'relay'; code: string };
/** A room code over the internet, made up by whoever opens the room. It never stands in this repo. */
const CODE = /^[A-Z0-9]{4,8}$/;
/** What somebody typed, as a code: small letters and spaces are fine. Null if it cannot be one. */
export const codeOf = (typed: string): string | null => { const c = typed.replace(/[\s-]+/g, '').toUpperCase(); return CODE.test(c) && c !== 'TEST' ? c : null; };
export function roomOf(search: string): Room | null {
  const v = new URLSearchParams(search).get('room')?.trim(); if (!v) return null; const low = v.toLowerCase();
  if (low === 'bot') return { by: 'bot', code: 'bot' }; if (low === 'test') return { by: 'windows', code: 'test' };
  return CODE.test(v.toUpperCase()) ? { by: 'relay', code: v.toUpperCase() } : null;
}
/** Who you would like to be there (`&as=him`), or null: whoever is free. */
export const wishOf = (search: string): Who | null => { const v = new URLSearchParams(search).get('as'); return v === 'him' || v === 'her' ? v : null; };
export const WISH: Who | null = typeof location === 'undefined' ? null : wishOf(location.search);
export const ROOM: Room | null = typeof location === 'undefined' ? null : roomOf(location.search);
/** The same page in another room, or in none. The other words of the address stay. */
export const toRoom = (search: string, code: string | null, as: Who | null = null): string => { const q = new URLSearchParams(search); q.delete('as'); if (code) q.set('room', code); else q.delete('room'); if (code && as) q.set('as', as); const s = q.toString(); return s ? `?${s}` : ''; };
