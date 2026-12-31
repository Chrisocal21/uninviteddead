/** The same dead for two players. One computer thinks for them; what the other one needs to show the same bodies is said in a few numbers, and turned back into smooth movement there. Pure rules. */
import type { Blow } from './breakin';
import type { Mind } from './mind';

export type State = Exclude<Mind['state'], 'dead'>;
/** One that is up. `i`: which body. `g`: which of all those who ever had that body; it also says how it walks (`styleFrom`). `runs`: one of the fast ones. */
export type Stand = {
  i: number; g: number; x: number; y: number; z: number; yaw: number; speed: number; health: number; state: State; /** Seconds in that state. */ time: number; feeds: boolean; runs: boolean;
  /** Beating on a door or a window: how far into the blow (s), and where it lands (m). */ beat: { t: number; how: Blow; far: number; high: number } | null;
  /** Climbing through a window (`horde.ts`). */ climb: { ax: number; az: number; bx: number; bz: number; y0: number; y1: number; sill: number; t: number; back: boolean } | null;
};
/** Everything about them at one moment: who is up, who lies there (which body, and which of its owners), and whether it is a big night. */
export type Sight = { up: Map<number, Stand>; lie: Map<number, number>; raid: boolean };
/** How far behind they are shown (s), so there is nearly always a next word to move towards. Without a word for this long (s), whoever only watched thinks for them. */
export const LATE = 0.2, SILENT = 2.5;
/** No more bodies than this, and so many owners before their numbers come round again. */
export const BODIES_MOST = 64, OWNERS = 4096;
/** They walk on for this long when the next word is late (s). */
const COAST = 0.2;

const STATES: readonly State[] = ['wander', 'hunt', 'strike', 'reel'], BLOWS: readonly Blow[] = ['both', 'left', 'right', 'body', 'grab'];
const cm = (v: number) => Math.round(v * 100), short = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
/** The lowest and highest of each number, in its order. After these come four for a blow, and eight for a climb. */
const CORE: readonly [number, number][] = [[0, BODIES_MOST - 1], [0, OWNERS - 1], [-80000, 80000], [-30000, 300000], [-80000, 80000], [-315, 315], [0, 120], [0, 100], [0, 255], [0, 9999]];
const BEATS: readonly [number, number][] = [[0, 300], [0, BLOWS.length - 1], [0, 200], [0, 300]];
const CLIMBS: readonly [number, number][] = [[-80000, 80000], [-80000, 80000], [-80000, 80000], [-80000, 80000], [-30000, 300000], [-30000, 300000], [-30000, 300000], [0, 1000]];
export const packStand = (s: Stand): number[] => [
  s.i, s.g, cm(s.x), cm(s.y), cm(s.z), cm(short(s.yaw)), Math.round(s.speed * 10), Math.max(0, Math.round(s.health)),
  STATES.indexOf(s.state) | (Number(s.feeds) << 2) | (Number(s.runs) << 3) | (Number(!!s.beat) << 4) | (Number(!!s.climb) << 5) | (Number(!!s.climb?.back) << 6), Math.min(9999, cm(s.time)),
  ...(s.beat ? [cm(s.beat.t), BLOWS.indexOf(s.beat.how), cm(s.beat.far), cm(s.beat.high)] : []),
  ...(s.climb ? [s.climb.ax, s.climb.az, s.climb.bx, s.climb.bz, s.climb.y0, s.climb.y1, s.climb.sill, s.climb.t].map(cm) : []),
];
/** What came in, or null if it is not one of them. */
export function standOf(v: unknown): Stand | null {
  if (!Array.isArray(v) || v.length < CORE.length || !v.every((n): n is number => typeof n === 'number' && Number.isFinite(n))) return null;
  const bits = Math.floor(v[8]) & 255, beat = (bits & 16) > 0, climb = (bits & 32) > 0, all = [...CORE, ...(beat ? BEATS : []), ...(climb ? CLIMBS : [])]; if (v.length !== all.length || v[0] < 0 || v[0] >= BODIES_MOST) return null;
  const n = v.map((k, i) => Math.min(all[i][1], Math.max(all[i][0], Math.round(k)))), b = CORE.length, c = b + (beat ? BEATS.length : 0), m = (i: number) => n[i] / 100;
  return {
    i: n[0], g: n[1], x: m(2), y: m(3), z: m(4), yaw: m(5), speed: n[6] / 10, health: n[7], state: STATES[bits & 3], time: m(9), feeds: (bits & 4) > 0, runs: (bits & 8) > 0,
    beat: beat ? { t: m(b), how: BLOWS[n[b + 1]], far: m(b + 2), high: m(b + 3) } : null,
    climb: climb ? { ax: m(c), az: m(c + 1), bx: m(c + 2), bz: m(c + 3), y0: m(c + 4), y1: m(c + 5), sill: m(c + 6), t: m(c + 7), back: (bits & 64) > 0 } : null,
  };
}

/** One moment as it travels: in as many parts as it takes. */
export type Part = { /** On the clock of whoever sends it (s). */ at: number; /** Which part, and of how many. */ p: [number, number]; raid: boolean; up: Stand[]; lie: [number, number][] };
export class Crowd {
  private got: { at: number; s: Sight }[] = []; private half: Part[] = [];
  push(m: Part) {
    if (this.half.length && (this.half[0].at !== m.at || this.half[0].p[1] !== m.p[1])) this.half = [];
    if (m.p[0] !== this.half.length) { this.half = []; return; } this.half.push(m); if (this.half.length < m.p[1]) return;
    const all = this.half; this.half = []; if (m.at <= (this.got.at(-1)?.at ?? -Infinity)) return;
    this.got.push({ at: m.at, s: { up: new Map(all.flatMap((k) => k.up).map((s) => [s.i, s])), lie: new Map(all.flatMap((k) => k.lie)), raid: m.raid } }); if (this.got.length > 20) this.got.shift();
  }
  /** All of them as they were `LATE` ago. `now`: on the clock of whoever sent it. */
  at(now: number): Sight | null {
    const t = now - LATE; let k = this.got.findLastIndex((g) => g.at <= t + 1e-6); if (!this.got.length) return null; if (k < 0) k = 0;
    const a = this.got[k], b = this.got[k + 1], gone = Math.max(0, t - a.at); if (gone < 1e-6) return a.s;
    const up = new Map<number, Stand>(); for (const [i, s] of a.s.up) up.set(i, between(s, b?.s.up.get(i), gone, b ? b.at - a.at : 0)); return { ...a.s, up };
  }
}
/** `gone`: how long after `a` (s). `long`: from `a` to `b`. */
function between(a: Stand, b: Stand | undefined, gone: number, long: number): Stand {
  const time = a.time + gone;
  if (!b || b.g !== a.g || Math.hypot(b.x - a.x, b.z - a.z) > 3) { const on = b ? 0 : a.speed * Math.min(COAST, gone); return { ...a, x: a.x - Math.sin(a.yaw) * on, z: a.z - Math.cos(a.yaw) * on, time, ...(gone > COAST && !b ? { speed: 0 } : {}) }; }
  const k = Math.min(1, gone / long), mix = (x: number, y: number) => x + (y - x) * k;
  return {
    ...a, x: mix(a.x, b.x), y: mix(a.y, b.y), z: mix(a.z, b.z), yaw: a.yaw + short(b.yaw - a.yaw) * k, speed: mix(a.speed, b.speed), time,
    beat: a.beat && { ...a.beat, t: b.beat && b.beat.t >= a.beat.t ? mix(a.beat.t, b.beat.t) : a.beat.t + gone }, climb: a.climb && { ...a.climb, t: b.climb ? mix(a.climb.t, b.climb.t) : a.climb.t },
  };
}
