/** What two computers say to each other. Everything that comes in is checked and kept within bounds: it could come from anybody. Pure rules. */
import type { Who } from '../friend/duo';
import { HELD_IDS } from '../gun/rules';
import { ITEM_IDS } from '../loot/loot';
import { DEED_IDS } from '../player/deeds';
import type { PlayerState } from '../player/state';
import { USE_IDS } from '../player/use';
import { pack, unpack, type Packet } from '../player/wire';

/** Goes up when an older game could not make sense of this one. */
export const VERSION = 1;
/** Longer than this is not from us (letters). */
export const LONGEST = 700;
/** What the small packet has no place for yet: a move of the whole body and how far into it (s), and a fishing rod in both hands. */
export type More = { whole?: PlayerState['whole']; rod?: true; /** At the wheel. Trucks are not shared yet, so nobody else sees it. */ ride?: true };
export type Hi = { t: 'hi'; v: number; id: string; /** When they opened the game (ms). */ born: number; who: Who; /** The hour of their game, once they are in it. */ hours: number | null; /** Say something back at once. */ ask: boolean };
export type Msg = Hi | { t: 'me'; id: string; /** On their own clock (s). */ at: number; p: Packet; more: More } | { t: 'bye'; id: string };

const MOVES = ['rise', 'warm', 'get_up'] as const;
const num = (v: unknown, lo: number, hi: number): number | null => (typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : null);
const idOf = (v: unknown) => (typeof v === 'string' && /^[\w-]{4,40}$/.test(v) ? v : null);
/** The lowest and highest of each number in a packet, in its order (`player/wire.ts`), and whether there may be nothing. */
const BOUNDS: readonly [lo: number, hi: number, none?: true][] = [
  [-800, 800], [-300, 3000], [-800, 800], [-1000, 1000], [-1.6, 1.6], [0, 40], [0, 1], [0, 1], [-1, 1], [0, 1, true], [0, 1, true], [0, 1, true],
  [0, HELD_IDS.length * 32 - 1], [0, 999], [0, 1e7], [0, USE_IDS.length - 0.001, true], [0, ITEM_IDS.length - 1, true], [0, 1023, true], [0, DEED_IDS.length - 0.001, true], [0, ITEM_IDS.length - 1, true],
];
const WHOLE = new Set([12, 13, 14, 16, 17, 19]), LEAST = 17;
/** A player's packet with nothing odd in it, or null if it is not one. */
export function packetOf(v: unknown): Packet | null {
  if (!Array.isArray(v) || v.length < LEAST || v.length > BOUNDS.length) return null; const out: Packet = [];
  for (const [i, n] of v.entries()) { const [lo, hi, none] = BOUNDS[i]; if (n === null) { if (!none) return null; out.push(null); continue; } const k = num(n, lo, hi); if (k === null) return null; out.push(WHOLE.has(i) ? Math.floor(k) : k); }
  return out;
}
const moreOf = (v: unknown): More => {
  const { whole, rod, ride } = (v && typeof v === 'object' ? v : {}) as Record<string, unknown>, w = (whole && typeof whole === 'object' ? whole : {}) as Record<string, unknown>, move = MOVES.find((m) => m === w.move), at = num(w.at, 0, 600);
  return { ...(move && at !== null ? { whole: { move, at } } : {}), ...(rod === true ? { rod: true as const } : {}), ...(ride === true ? { ride: true as const } : {}) };
};
/** What came in, or null if it is nothing we know. */
export function read(raw: unknown): Msg | null {
  if (typeof raw !== 'string' || raw.length > LONGEST) return null; let m: Record<string, unknown>; try { const v: unknown = JSON.parse(raw); if (!v || typeof v !== 'object') return null; m = v as Record<string, unknown>; } catch { return null; }
  const id = idOf(m.id); if (!id) return null;
  if (m.t === 'bye') return { t: 'bye', id };
  if (m.t === 'me') { const at = num(m.at, 0, 1e9), p = packetOf(m.p); return at === null || !p ? null : { t: 'me', id, at, p, more: moreOf(m.more) }; }
  if (m.t !== 'hi') return null; const v = num(m.v, 0, 1e6), born = num(m.born, 0, 1e14); if (v === null || born === null) return null;
  return { t: 'hi', id, v, born, who: m.who === 'him' ? 'him' : 'her', hours: num(m.hours, 0, 1e6), ask: m.ask === true };
}
export const write = (m: Msg): string => JSON.stringify(m);
/** Everything about a player that others see. */
export const told = (id: string, at: number, s: PlayerState, ride: boolean): Msg => ({ t: 'me', id, at: Math.round(at * 1000) / 1000, p: pack(s), more: { ...(s.whole ? { whole: { move: s.whole.move, at: Math.round(s.whole.at * 100) / 100 } } : {}), ...(s.rod ? { rod: true as const } : {}), ...(ride ? { ride: true as const } : {}) } });
export const shown = (s: PlayerState, more: More): PlayerState => ({ ...s, ...(more.whole ? { whole: more.whole } : {}), ...(more.rod ? { rod: true, bash: null, reload: null, use: null } : {}) });
export { unpack };
