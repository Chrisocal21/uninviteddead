/** What two computers say to each other. Everything that comes in is checked and kept within bounds: it could come from anybody. Pure rules. */
import { WHERE, type Where } from '../animals/herds';
import { BEASTS_MOST, beastOf, packBeast, type Beast } from '../animals/share';
import { readMix } from '../camp/mix';
import { PREP_IDS } from '../camp/prep';
import { WORK_MOST, type Work } from '../camp/prepShare';
import { aboardOf, aboardRow, type Aboard } from '../car/aboard';
import type { Who } from '../friend/duo';
import { HELD_IDS } from '../gun/rules';
import { KINDS } from '../animals/kinds';
import { gameOf, type Game } from '../car/bed';
import { aidOf, type Aid, type Hurt } from '../life/aid';
import type { Seat } from '../life/sit';
import { ITEM_IDS, LIVES, type Life, type Stack } from '../loot/loot';
import { lasts } from '../loot/wear';
import { GREASE } from '../camp/numbers';
import { DEED_IDS } from '../player/deeds';
import type { PlayerState } from '../player/state';
import { USE_IDS } from '../player/use';
import { pack, unpack, type Packet } from '../player/wire';
import { BODIES_MOST, OWNERS, packStand, standOf, type Part, type Sight, type Stand } from '../zombie/share';
import { OLDEST } from '../life/boards';
import { DOOR, FULL } from '../world/ways';
import { FURTHEST } from '../world/places';
import type { Row, WayNow } from '../world/shared';

/** Goes up when an older game could not make sense of this one. */
export const VERSION = 7;
/** Longer than this is not from us (letters). */
export const LONGEST = 700;
/** What the small packet has no place for yet: a move of the whole body and how far into it (s), and a fishing rod in both hands. */
export type More = { whole?: PlayerState['whole']; rod?: true; /** The truck they are in, and where in it. */ ride?: Aboard; /** Their menu is up: the dead leave them alone. */ rest?: true; /** Their health, if it is not all there, and a bad wound. */ hp?: number; bad?: true } & Also;
/** What else they are about: where they sit, the animal in their arms, and what they do at a prep table. */
export type Also = { sit?: Seat; game?: Game; prep?: Work; /** They lie in a bed and wait for you to do the same. */ bed?: true };
export type Hi = { t: 'hi'; v: number; id: string; /** When they opened the game (ms). */ born: number; who: Who; /** The hour of their game, once they are in it. */ hours: number | null; /** Say something back at once. */ ask: boolean };
export type Msg = Hi | { t: 'me'; id: string; /** On their own clock (s). */ at: number; p: Packet; more: More } | { t: 'bye'; id: string } | { t: 'aid'; id: string; /** What one did for the other. */ aid: Aid } | ({ t: 'dead'; id: string; /** The animals that have to be spoken of. */ wild?: Beast[] } & Part) | Struck | { t: 'bite'; id: string; /** When it lands, on their clock (s). */ at: number; i: number; g: number } | Hit | Lain | { t: 'way'; id: string; /** Doors, windows and boards, as they are now. */ w: WayNow[] } | { t: 'loot'; id: string; /** Places that were looked through, and what is left in each. */ l: Left[] } | { t: 'took'; id: string; /** What was taken from the land or taken apart, by name, and until which hour. A tree that lies there: which way, and the wood on it. */ k: Took[] } | { t: 'set'; id: string; /** What stands about, by name (`world/placed.ts`). */ k: Set_[] } | { t: 'move'; id: string; /** What the guest did in boxes. */ k: Move[] } | { t: 'back'; id: string; /** What the guest took that was gone already, and what did not fit. */ short: Stack[]; over: Stack[] };
export type Took = readonly [string, number[]];
/** A box by its name, what somebody took out of it and what they put in, each as `things` writes it. */
export type Move = readonly [string, readonly unknown[], readonly unknown[]];
export type Set_ = readonly [string, Row];
export type Left = { key: string; has: Stack[] };
/** One of the dead was hit. From the second player it is what they did; from the first, what is so. `n`: how hard. `by`: from where. `b`: where a blow landed, which way, and how hard it pushes. `s`: a shove. `h`: in the head. `v`: run down, thrown this way (m/s), and spun. */
export type Hit = { t: 'hit'; id: string; i: number; g: number; n: number; by: [number, number]; b: number[] | null; s: boolean; h: boolean; v: number[] | null };
/** One that lies there, who it was, and what it still has on it. */
export type Lain = { t: 'lain'; id: string; i: number; g: number; x: number; y: number; z: number; yaw: number; life: Life; has: Stack[] };
export type DeadMsg = Hit | Lain;
/** Somebody hit one of the animals: how hard (`n`), and from where. Or took what lay there. */
export type Struck = { t: 'beast'; id: string; i: number; n: number; by: [number, number]; took: boolean; /** Where it was hit (`WHERE`). */ where: Where };

const MOVES = ['rise', 'warm', 'get_up'] as const;
const num = (v: unknown, lo: number, hi: number): number | null => (typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : null);
const idOf = (v: unknown) => (typeof v === 'string' && /^[\w-]{4,40}$/.test(v) ? v : null);
/** The lowest and highest of each number in a packet, in its order (`player/wire.ts`), and whether there may be nothing. */
const BOUNDS: readonly [lo: number, hi: number, none?: true][] = [
  [-FURTHEST, FURTHEST], [-300, 3000], [-FURTHEST, FURTHEST], [-1000, 1000], [-1.6, 1.6], [0, 40], [0, 1], [0, 1], [-1, 1], [0, 1, true], [0, 1, true], [0, 1, true],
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
  const { whole, rod, ride, rest, hp, bad, sit, game, prep, bed } = (v && typeof v === 'object' ? v : {}) as Record<string, unknown>, w = (whole && typeof whole === 'object' ? whole : {}) as Record<string, unknown>, car = ride === undefined ? null : aboardOf(ride), move = MOVES.find((m) => m === w.move), at = num(w.at, 0, 600), health = num(hp, 0, 100), on = row(sit, 4, -3000, 3000), beast = Array.isArray(game) ? gameOf({ kind: KINDS[game[0]], size: game[1], buck: game[2] === 1 }) : null, work = workOf(prep);
  return { ...(move && at !== null ? { whole: { move, at } } : {}), ...(rod === true ? { rod: true as const } : {}), ...(car ? { ride: car } : {}), ...(rest === true ? { rest: true as const } : {}), ...(health !== null ? { hp: health } : {}), ...(bad === true ? { bad: true as const } : {}), ...(on ? { sit: { x: on[0], y: on[1], z: on[2], yaw: on[3] } } : {}), ...(beast ? { game: beast } : {}), ...(work ? { prep: work } : {}), ...(bed === true ? { bed: true as const } : {}) };
};
const workOf = (v: unknown): Work | null => { if (!Array.isArray(v) || v.length !== 2) return null; const [i, n] = v, id = PREP_IDS[i]; return id && Number.isInteger(n) && n > 0 && n <= WORK_MOST ? { id, n } : null; };
const row = (v: unknown, n: number, lo: number, hi: number): number[] | null => { if (!Array.isArray(v) || v.length !== n) return null; const out = v.map((k) => num(k, lo, hi)); return out.every((k) => k !== null) ? (out as number[]) : null; };
const whichOf = (m: Record<string, unknown>) => { const { i, g } = m; return typeof i === 'number' && Number.isInteger(i) && i >= 0 && i < BODIES_MOST && typeof g === 'number' && Number.isInteger(g) && g >= 0 && g < OWNERS ? { i, g } : null; };
function aboutDead(m: Record<string, unknown>, id: string): Msg | null {
  if (m.t === 'dead') {
    const at = num(m.at, 0, 1e9), p = row(m.p, 2, 0, 16), up = Array.isArray(m.up) ? m.up.map(standOf) : null, lie = Array.isArray(m.lie) && m.lie.length % 2 === 0 ? row(m.lie, m.lie.length, 0, OWNERS - 1) : null; if (at === null || !p || p[1] < 1 || p[0] >= p[1] || !up || !lie) return null;
    return { t: 'dead', id, at, p: [Math.floor(p[0]), Math.floor(p[1])], raid: m.raid === 1, up: up.filter((s): s is Stand => s !== null), lie: Array.from({ length: lie.length / 2 }, (_, k): [number, number] => [Math.floor(lie[k * 2]), Math.floor(lie[k * 2 + 1])]), ...(Array.isArray(m.wild) ? { wild: m.wild.map(beastOf).filter((b): b is Beast => b !== null) } : {}) };
  }
  const w = whichOf(m); if (!w) return null;
  if (m.t === 'bite') { const at = num(m.at, 0, 1e9); return at === null ? null : { t: 'bite', id, at, ...w }; }
  if (m.t === 'hit') { const n = num(m.n, 0, 1e6), by = row(m.by, 2, -FURTHEST, FURTHEST); return n === null || !by ? null : { t: 'hit', id, ...w, n, by: [by[0], by[1]], b: row(m.b, 7, -3000, 3000), s: m.s === true, h: m.h === true, v: row(m.v, 4, -60, 60) }; }
  const at = row([m.x, m.y, m.z, m.yaw], 4, -3000, 3000), life = typeof m.life === 'string' && m.life in LIVES ? (m.life as Life) : null; if (!at || !life || !Array.isArray(m.has)) return null;
  return { t: 'lain', id, ...w, x: at[0], y: at[1], z: at[2], yaw: at[3], life, has: thingsOf(m.has) };
}
export const thingsOf = (all: unknown[]): Stack[] => all.slice(0, 60).flatMap((s): Stack[] => { if (!Array.isArray(s)) return []; const k = num(s[0], 0, 1e4), n = num(s[1], 1, 999), by = s[2] === -1 ? null : num(s[2], 0, 1e6), worn = num(s[3], 1, 1e4), slick = num(s[5], 1, GREASE.blows), what = k === null ? undefined : ITEM_IDS[Math.floor(k)]; return what && n !== null ? [{ id: what, n: Math.floor(n), ...(by !== null ? { by } : {}), ...((worn !== null || slick !== null) && (worn ?? 0) < (lasts(what) ?? 0) ? { kept: { ...(worn !== null ? { worn: Math.floor(worn) } : {}), ...(slick !== null ? { grease: Math.floor(slick) } : {}) } } : {}), ...readMix(s[4]) }] : []; });
export const things = (all: readonly Stack[]) => all.map((s) => [ITEM_IDS.indexOf(s.id), s.n, ...(s.kept?.grease ? [s.by === undefined ? -1 : c2(s.by), s.kept.worn ?? 0, '', s.kept.grease] : s.mix ? [s.by === undefined ? -1 : c2(s.by), s.kept?.worn ?? 0, s.mix] : s.kept?.worn ? [s.by === undefined ? -1 : c2(s.by), s.kept.worn] : s.by !== undefined ? [c2(s.by)] : [])]);
/** A door or a window, by where it is, and a place to look through. */
const AT = /^-?\d{1,4}\.\d,-?\d{1,4}\.\d$/, PLACE = /^[\w:.,# -]{1,60}$/;
const tookOf = (v: unknown): Took[] => { if (!Array.isArray(v) || typeof v[0] !== 'string' || !PLACE.test(v[0]) || v.length < 2 || v.length > 5) return []; const all = v.slice(1).map((n) => num(n, -1e3, 1e9)); return all.includes(null) ? [] : [[v[0], all as number[]]]; };
const wayOf = (v: unknown): WayNow[] => {
  if (!Array.isArray(v) || typeof v[0] !== 'string' || !AT.test(v[0])) return []; const boards = num(v[1], 0, FULL), hurt = num(v[2], 0, DOOR), bits = num(v[3], 0, 255), old = num(v[4], 0, OLDEST); if (boards === null || hurt === null || bits === null) return []; const b = Math.floor(bits);
  return [{ key: v[0], boards: Math.floor(boards), hurt, glass: (b & 1) > 0, open: b & 2 ? (b & 4) > 0 : null, broken: (b & 8) > 0, ...(old ? { old } : {}) }];
};
/** What came in, or null if it is nothing we know. */
export function read(raw: unknown): Msg | null {
  if (typeof raw !== 'string' || raw.length > LONGEST) return null; let m: Record<string, unknown>; try { const v: unknown = JSON.parse(raw); if (!v || typeof v !== 'object') return null; m = v as Record<string, unknown>; } catch { return null; }
  const id = idOf(m.id); if (!id) return null;
  if (m.t === 'bye') return { t: 'bye', id };
  if (m.t === 'aid') { const aid = aidOf(m.aid); return aid && { t: 'aid', id, aid }; }
  if (m.t === 'me') { const at = num(m.at, 0, 1e9), p = packetOf(m.p); return at === null || !p ? null : { t: 'me', id, at, p, more: moreOf(m.more) }; }
  if (m.t === 'beast') { const n = num(m.n, 0, 1e6), by = row(m.by, 2, -FURTHEST, FURTHEST), { i } = m; return n === null || !by || typeof i !== 'number' || !Number.isInteger(i) || i < 0 || i >= BEASTS_MOST ? null : { t: 'beast', id, i, n, by: [by[0], by[1]], took: m.took === true, where: WHERE.find((w) => w === m.where) ?? 'body' }; }
  if (m.t === 'dead' || m.t === 'bite' || m.t === 'hit' || m.t === 'lain') return aboutDead(m, id);
  if (m.t === 'way') return Array.isArray(m.w) ? { t: 'way', id, w: m.w.flatMap(wayOf) } : null;
  if (m.t === 'loot') return Array.isArray(m.l) ? { t: 'loot', id, l: m.l.flatMap((v: unknown): Left[] => (Array.isArray(v) && typeof v[0] === 'string' && PLACE.test(v[0]) && Array.isArray(v[1]) ? [{ key: v[0], has: thingsOf(v[1]) }] : [])) } : null;
  if (m.t === 'took') return Array.isArray(m.k) ? { t: 'took', id, k: m.k.flatMap(tookOf) } : null;
  if (m.t === 'set') return Array.isArray(m.k) ? { t: 'set', id, k: m.k.flatMap((v: unknown): Set_[] => (Array.isArray(v) && v.length === 2 && typeof v[0] === 'string' && PLACE.test(v[0]) && (v[1] === null || Array.isArray(v[1])) ? [[v[0], v[1]]] : [])) } : null;
  if (m.t === 'move') return Array.isArray(m.k) ? { t: 'move', id, k: m.k.flatMap((v: unknown): Move[] => (Array.isArray(v) && v.length === 3 && typeof v[0] === 'string' && PLACE.test(v[0]) && Array.isArray(v[1]) && Array.isArray(v[2]) ? [[v[0], v[1], v[2]]] : [])) } : null;
  if (m.t === 'back') return Array.isArray(m.short) && Array.isArray(m.over) ? { t: 'back', id, short: thingsOf(m.short), over: thingsOf(m.over) } : null;
  if (m.t !== 'hi') return null; const v = num(m.v, 0, 1e6), born = num(m.born, 0, 1e14); if (v === null || born === null) return null;
  return { t: 'hi', id, v, born, who: m.who === 'him' ? 'him' : 'her', hours: num(m.hours, 0, 1e6), ask: m.ask === true };
}
const c2 = (v: number) => Math.round(v * 100) / 100, c3 = (v: number) => Math.round(v * 1000) / 1000;
export const write = (m: Msg): string => JSON.stringify(m.t === 'me' ? { ...m, more: { ...m.more, ...(m.more.ride ? { ride: aboardRow(m.more.ride) } : {}), ...(m.more.sit ? { sit: [m.more.sit.x, m.more.sit.y, m.more.sit.z, m.more.sit.yaw].map(c2) } : {}), ...(m.more.game ? { game: [KINDS.indexOf(m.more.game.kind), c2(m.more.game.size), Number(m.more.game.buck)] } : {}), ...(m.more.prep ? { prep: [PREP_IDS.indexOf(m.more.prep.id), m.more.prep.n] } : {}) } } : m.t === 'dead' ? { ...m, raid: Number(m.raid), up: m.up.map(packStand), lie: m.lie.flat(), ...(m.wild ? { wild: m.wild.map(packBeast) } : {}) } : m.t === 'beast' ? { ...m, by: m.by.map(c2) } : m.t === 'hit' ? { ...m, by: m.by.map(c2), b: m.b && m.b.map(c3), v: m.v && m.v.map(c2) } : m.t === 'lain' ? { ...m, x: c2(m.x), y: c2(m.y), z: c2(m.z), yaw: c2(m.yaw), has: things(m.has) } : m.t === 'loot' ? { ...m, l: m.l.map(leftOf) } : m.t === 'back' ? { ...m, short: things(m.short), over: things(m.over) } : m.t === 'took' ? { ...m, k: m.k.map(tookRow) } : m.t === 'way' ? { ...m, w: m.w.map(rowOf) } : m);
const rowOf = (w: WayNow) => [w.key, w.boards, w.hurt, Number(w.glass) | (Number(w.open !== null) << 1) | (Number(!!w.open) << 2) | (Number(w.broken) << 3), ...(w.old ? [w.old] : [])];
const tookRow = ([key, all]: Took) => [key, ...all.map(c2)];
const leftOf = (p: Left) => [p.key, things(p.has)];
/** In as many messages as it takes for each to fit. */
const split = <T>(all: readonly T[], row: (v: T) => unknown, most = LONGEST - 80): T[][] => { const out: T[][] = []; let long = Infinity; for (const v of all) { const n = JSON.stringify(row(v)).length + 1; if (long + n > most) { out.push([]); long = 0; } out.at(-1)!.push(v); long += n; } return out; };
/** Doors and windows, and places that were looked through. */
export const wayMsgs = (id: string, all: readonly WayNow[]): Msg[] => split(all, rowOf).map((w) => ({ t: 'way', id, w }));
export const tookMsgs = (id: string, all: readonly Took[]): Msg[] => split(all, tookRow).map((k) => ({ t: 'took', id, k }));
export const setMsgs = (id: string, all: readonly Set_[]): Msg[] => split(all, (v) => v).map((k) => ({ t: 'set', id, k }));
export const moveMsgs = (id: string, all: readonly Move[]): Msg[] => split(all, (v) => v).map((k) => ({ t: 'move', id, k }));
export const lootMsgs = (id: string, all: readonly Left[]): Msg[] => split(all, leftOf).map((l) => ({ t: 'loot', id, l }));
/** All of the dead at one moment, and the animals there is something to say of, in as many messages as it takes for each to fit. */
export function crowdMsgs(id: string, at: number, s: Sight, wild: readonly Beast[] = []): Msg[] {
  const now = c3(at), bare = (): Extract<Msg, { t: 'dead' }> => ({ t: 'dead', id, at: now, p: [10, 10], raid: s.raid, up: [], lie: [] }), out = [{ ...bare(), lie: [...s.lie] }]; let long = write(out[0]).length;
  for (const k of s.up.values()) { const n = JSON.stringify(packStand(k)).length + 1; if (long + n > LONGEST) { out.push(bare()); long = write(out.at(-1)!).length; } out.at(-1)!.up.push(k); long += n; }
  for (const b of wild) { const n = JSON.stringify(packBeast(b)).length + 1, first = out.at(-1)!.wild ? 0 : 10; if (long + n + first > LONGEST) { out.push(bare()); long = write(out.at(-1)!).length + 10; } else long += first; (out.at(-1)!.wild ??= []).push(b); long += n; }
  return out.map((m, i) => ({ ...m, p: [i, out.length] }));
}
/** Everything about a player that others see. */
export const told = (id: string, at: number, s: PlayerState, ride: Aboard | null, rest = false, hurt: Hurt | null = null, also: Also = {}): Msg => ({ t: 'me', id, at: Math.round(at * 1000) / 1000, p: pack(s), more: { ...(s.whole ? { whole: { move: s.whole.move, at: Math.round(s.whole.at * 100) / 100 } } : {}), ...(s.rod ? { rod: true as const } : {}), ...(ride ? { ride } : {}), ...(rest ? { rest: true as const } : {}), ...(hurt && hurt.health < 100 ? { hp: Math.max(0, Math.ceil(hurt.health)) } : {}), ...(hurt?.bad ? { bad: true as const } : {}), ...also } });
export const shown = (s: PlayerState, more: More): PlayerState => ({ ...s, ...(more.whole ? { whole: more.whole } : {}), ...(more.rod ? { rod: true, bash: null, reload: null, use: null } : {}) });
export { unpack };
