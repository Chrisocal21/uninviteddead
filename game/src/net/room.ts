/**
 * Two people in one room: who is here, who plays which hero, whose clock it is, and the other one's packets turned back into smooth movement.
 * The same rules whichever way the messages travel (`link.ts`). Pure: the time is handed in (s).
 */
import { Trails, type Beast } from '../animals/share';
import { Track, type Aboard, type Going } from '../car/aboard';
import { other, type Who } from '../friend/duo';
import type { Aid, Hurt } from '../life/aid';
import type { Pt } from '../land/valley/types';
import type { PlayerState } from '../player/state';
import { BEHIND, EVERY, Playback } from '../player/wire';
import { Crowd, LATE, SILENT, type Sight } from '../zombie/share';
import type { WayNow } from '../world/shared';
import type { Stack } from '../loot/loot';
import { VERSION, read, shown, told, type Also, type DeadMsg, type Hi, type Left, type More, type Move, type Set_, type Struck, type Took, type Msg } from './msg';

/** How often you say that you are here, and how long somebody can be silent before they count as gone (s). */
export const BEAT = 1, QUIET = 12;
/** Standing still, a packet goes out only this often (s). After this long without one, they stand still where they were. */
export const IDLE = 0.5, STALE = 0.8;
/** Clocks further apart than this are put right (game hours). */
export const APART = 0.03;
/** `closed`: whoever opened the room left it, and said so. Somebody who only fell silent has `left`: their line may come back. */
export type Heard = 'came' | 'left' | 'closed' | 'full' | 'swap' | 'older' | { shot: PlayerState['gun'] } | { /** They did something for you. */ aid: Aid } | { /** Something happened to one of the dead. */ dead: DeadMsg } | { /** To one of the animals. */ beast: Struck } | { /** To a door, a window or its boards. */ ways: WayNow[] } | { /** They looked through these, and left so much. */ left: Left[] } | { /** They took these from the land, or took them apart. */ took: Took[] } | { /** What they built or put down, or took away. */ set: Set_[] } | { /** What they did in boxes, in your game. */ moves: Move[] } | { /** What you took that was gone already, and what did not fit. */ short: Stack[]; over: Stack[] };
/** Tells how the town is by now, so it still counts when your page has only just loaded. */
export const lasting = (h: Heard) => typeof h === 'object' && ('ways' in h || 'left' in h || 'took' in h || 'set' in h || 'moves' in h || 'short' in h || ('dead' in h && h.dead.t === 'lain'));
/** Closer than this to each other (m), both give way. */
export const ROOMY = 0.8;
/** Where you go this frame so that you do not stand in the other one, or null if there is room. `out`: which way, if you stand in the very same spot. */
export function giveWay(you: Pt, them: Pt, out: number, dt: number): Pt | null {
  const x = you.x - them.x, z = you.z - them.z, gap = Math.hypot(x, z); if (gap >= ROOMY) return null;
  const step = Math.min(ROOMY - gap, dt * 3), a = gap > 0.05 ? Math.atan2(x, z) : out; return { x: you.x + Math.sin(a) * step, z: you.z + Math.cos(a) * step };
}
type Known = { id: string; born: number; who: Who; last: number; hours: number | null };
type Peer = Known & { back: Playback; /** How far their clock is behind ours, at the quickest a message came. */ off: number | null; got: number; more: More; /** The truck they drive. */ track: Track | null; shots: number | null; /** The dead, as they tell of them, and when they last did. */ crowd: Crowd; /** The animals. */ trails: Trails; told: number; bites: { at: number; i: number; g: number }[] };

export class Room {
  /** Who you play. The first one in is Nora, the second takes whoever is left. */
  who: Who; peer: Peer | null = null; /** Two others are here already. */ full = false;
  private known = new Map<string, Known>(); private said = -Infinity; private sent = -Infinity; private was = ''; private met = false;
  /** `lag`: how much later than usual the other one is shown, for a slow way there (s). `every`: how often you are sent. */
  constructor(readonly id: string, readonly born: number, who: Who = 'her', readonly lag = 0, readonly every = EVERY) { this.who = who; }

  private before(a: { id: string; born: number }, b: { id: string; born: number }) { return a.born !== b.born ? a.born < b.born : a.id < b.id; }
  /** You were here first. */
  get first() { return !this.peer || this.before(this, this.peer); }
  /** What came in. What to send back goes into `out`. */
  hear(raw: unknown, now: number, hours: number | null = null, out: Msg[] = []): Heard[] {
    const m = read(raw), news: Heard[] = []; if (!m || m.id === this.id) return news;
    if (m.t === 'bye') { this.known.delete(m.id); if (this.peer?.id === m.id) { news.push(this.first ? 'left' : 'closed'); this.peer = null; } this.count(news, now); return news; }
    if (m.t === 'aid') { if (this.peer?.id === m.id) news.push({ aid: m.aid }); return news; }
    if (m.t === 'beast') { if (this.peer?.id === m.id) news.push({ beast: m }); return news; }
    if (m.t === 'hit' || m.t === 'lain') { if (this.peer?.id === m.id) news.push({ dead: m }); return news; }
    if (m.t === 'way' || m.t === 'loot' || m.t === 'took' || m.t === 'set' || m.t === 'move' || m.t === 'back') { if (this.peer?.id === m.id) news.push(m.t === 'way' ? { ways: m.w } : m.t === 'loot' ? { left: m.l } : m.t === 'took' ? { took: m.k } : m.t === 'move' ? { moves: m.k } : m.t === 'back' ? { short: m.short, over: m.over } : { set: m.k }); return news; }
    if (m.t === 'dead' || m.t === 'bite') { const p = this.peer; if (!p || p.id !== m.id || this.first) return news; if (m.t === 'bite') p.bites.push(m); else { p.crowd.push(m); if (m.wild) p.trails.push(m.at, m.wild); p.told = now; } return news; }
    if (m.t === 'me') {
      const p = this.peer; if (!p || p.id !== m.id) return news; p.last = now; const late = now - m.at; p.off = p.off === null || late < p.off ? late : p.off + (late - p.off) * 0.004;
      if (m.at <= p.got) return news; p.got = m.at; p.back.push(m.p, m.at); const r = m.more.ride, was = p.more.ride; p.track = r?.seat !== 'wheel' ? null : was?.seat === 'wheel' && was.car === r.car && p.track ? p.track : new Track(); if (r?.seat === 'wheel') p.track!.push(r.go, m.at); p.more = m.more; const shots = m.p[14] ?? 0; if (p.shots !== null && shots > p.shots) { const s = p.back.at(Infinity); if (s) news.push({ shot: s.gun }); } p.shots = shots; return news;
    }
    if (m.v !== VERSION) { news.push('older'); return news; }
    this.known.set(m.id, { id: m.id, born: m.born, who: m.who, last: now, hours: m.hours }); if (m.ask) out.push(this.hi(hours)); this.count(news, now); return news;
  }
  /** Who of all these is with you: the two who came first. */
  private count(news: Heard[], now: number) {
    for (const [id, k] of this.known) if (now - k.last > QUIET) this.known.delete(id);
    const sooner = [...this.known.values()].sort((a, b) => (this.before(a, b) ? -1 : 1)), mine = sooner.filter((k) => this.before(k, this)).length; const full = mine >= 2; if (full && !this.full) news.push('full'); this.full = full;
    const next = full ? null : (this.peer && this.known.get(this.peer.id) && sooner.indexOf(this.known.get(this.peer.id)!) <= 1 ? this.known.get(this.peer.id)! : sooner[0] ?? null);
    if (this.peer && this.peer.id !== next?.id) { this.peer = null; news.push('left'); }
    if (next && !this.peer) { this.peer = { ...next, back: new Playback(), off: null, got: -Infinity, more: {}, track: null, shots: null, crowd: new Crowd(), trails: new Trails(), told: -Infinity, bites: [] }; news.push('came'); }
    if (next && this.peer) { Object.assign(this.peer, { who: next.who, hours: next.hours, last: Math.max(next.last, this.peer.last) }); if (next.who === this.who && !this.first) { this.who = other(next.who); this.said = -Infinity; news.push('swap'); } }
  }
  private hi(hours: number | null, ask = false): Hi { return { t: 'hi', v: VERSION, id: this.id, born: this.born, who: this.who, hours, ask }; }
  /** Every frame: what is due to be sent. `me`: null until you are in the game. `hours`: null until your clock runs. */
  tick(now: number, me: PlayerState | null, hours: number | null, ride: Aboard | null = null, rest = false, hurt: Hurt | null = null, also: Also = {}): { out: Msg[]; news: Heard[] } {
    const out: Msg[] = [], news: Heard[] = [];
    if (this.peer && now - this.peer.last > QUIET) this.known.delete(this.peer.id); this.count(news, now); if (this.full) return { out, news };
    if (now - this.said >= BEAT) { out.push(this.hi(hours, this.said === -Infinity)); this.said = now; }
    if (me && this.peer && now - this.sent >= this.every * 0.98) { const m = told(this.id, now, me, ride, rest, hurt, also) as Extract<Msg, { t: 'me' }>, same = JSON.stringify([m.p, m.more]); if (same !== this.was || now - this.sent >= IDLE) { out.push(m); this.sent = now; this.was = same; } }
    return { out, news };
  }
  /** The dead as the first one tells of them, or null: then this computer thinks for them itself. */
  dead(now: number): Sight | null { const p = this.peer; return !p || this.first || p.off === null || now - p.told > SILENT ? null : p.crowd.at(now - p.off - this.lag); }
  /** The animals in the same way. */
  wild(now: number): Map<number, Beast> | null { const p = this.peer; return !p || this.first || p.off === null || now - p.told > SILENT ? null : p.trails.at(now - p.off - this.lag); }
  /** Those of the dead whose bite is seen to land about now. */
  bites(now: number): { i: number; g: number }[] { const p = this.peer; if (!p?.bites.length || p.off === null) return []; const t = now - p.off - this.lag - LATE, due = p.bites.filter((b) => b.at <= t); p.bites = p.bites.filter((b) => b.at > t); return due.map(({ i, g }) => ({ i, g })); }
  bye(): Msg { return { t: 'bye', id: this.id }; }
  /** The other one, as they are to be shown now, or null. */
  at(now: number): { s: PlayerState; more: More } | null {
    const p = this.peer; if (!p || p.off === null) return null; const t = now - p.off - this.lag, s = p.back.at(t); if (!s) return null;
    const still = t - BEHIND - p.got > STALE ? { speed: 0, running: false } : {}; return { s: shown({ ...s, ...still }, p.more), more: p.more };
  }
  /** The truck the other one is in, and where in it, or null. `go`: how it moves now, if they drive it. `knock`: how hard it hit something just now (m/s). */
  truck(now: number): { car: number; seat: Aboard['seat']; go: Going | null; at: [number, number, number] | null; knock: number } | null {
    const p = this.peer, r = p?.more.ride; if (!p || !r || p.off === null) return null; const t = now - p.off - this.lag;
    return { car: r.car, seat: r.seat, go: p.track?.at(t) ?? null, at: r.seat === 'bed' ? r.at : null, knock: p.track?.knock(t) ?? 0 };
  }
  /** The hour your clock should have instead, or null. When you meet, it is the clock of whoever was here first. After that nobody goes back in time: it is whichever is further on. */
  clock(hours: number): number | null {
    const theirs = this.peer?.hours ?? null; if (theirs === null) return null; const fresh = !this.met; this.met = true;
    if (fresh && !this.first && Math.abs(theirs - hours) > APART) return theirs; return theirs > hours + APART ? theirs : null;
  }
}
