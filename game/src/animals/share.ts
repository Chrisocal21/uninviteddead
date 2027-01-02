/** The same animals for two players. The first computer thinks for them. What they do goes along with its word of the dead (`zombie/share.ts`), and the second one moves them smoothly from that. Pure rules. */
import type { Pt } from '../land/valley/types';
import { LATE } from '../zombie/share';
import { AWAKE, angry, type Animal } from './herds';

/** One of them. `i`: which. `got`: this swing hit the second player. */
export type Beast = { i: number; x: number; z: number; yaw: number; speed: number; state: Animal['state']; graze: boolean; bed: boolean; alert: boolean; taken: boolean; got: boolean; /** Hurt, and leaves a trail. */ bleeds: boolean };
/** No more animals than this. */
export const BEASTS_MOST = 400;
const STATES: readonly Animal['state'][] = ['stand', 'walk', 'flee', 'dead', 'warn', 'charge', 'swat', 'lame'], cm = (v: number) => Math.round(v * 100), short = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const BOUNDS: readonly [number, number][] = [[0, BEASTS_MOST - 1], [-80000, 80000], [-80000, 80000], [-315, 315], [0, 120], [0, 511]];
export const beastFrom = (d: Animal, i: number): Beast => ({ i, x: d.x, z: d.z, yaw: d.yaw, speed: d.speed, state: d.state, graze: d.graze, bed: d.bed, alert: d.alert > 0, taken: d.taken, got: d.got === 'mate', bleeds: d.bleeds });
export const packBeast = (b: Beast): number[] => [b.i, cm(b.x), cm(b.z), cm(short(b.yaw)), Math.round(b.speed * 10), STATES.indexOf(b.state) | (Number(b.graze) << 3) | (Number(b.bed) << 4) | (Number(b.alert) << 5) | (Number(b.taken) << 6) | (Number(b.got) << 7) | (Number(b.bleeds) << 8)];
/** What came in, or null if it is not one of them. */
export function beastOf(v: unknown): Beast | null {
  if (!Array.isArray(v) || v.length !== BOUNDS.length || !v.every((n): n is number => typeof n === 'number' && Number.isFinite(n)) || v[0] < 0 || v[0] >= BEASTS_MOST) return null;
  const n = v.map((k, i) => Math.min(BOUNDS[i][1], Math.max(BOUNDS[i][0], Math.round(k)))), bits = n[5], state = STATES[bits & 7], is = (k: number) => (bits & (1 << k)) > 0; if (!state) return null;
  return { i: n[0], x: n[1] / 100, z: n[2] / 100, yaw: n[3] / 100, speed: n[4] / 10, state, graze: is(3), bed: is(4), alert: is(5), taken: is(6), got: is(7), bleeds: is(8) };
}

const seen = (d: Animal, at: Pt) => Math.hypot(d.x - at.x, d.z - at.z) < AWAKE + 20;
/** One of them runs or is angry where the other player can see it: then it has to be told more often. */
export const lively = (all: readonly Animal[], at: Pt) => all.some((d) => (d.state === 'flee' || angry(d.state)) && seen(d, at));
/** Which of them to speak of. */
export class Word {
  private told = new Map<number, { all: string; what: string }>(); private round = 0;
  /** Those near the other player that changed since they were last spoken of, those that were shot or taken anywhere, and one more in turn. */
  due(all: readonly Animal[], at: Pt): Beast[] {
    this.round = (this.round + 1) % Math.max(1, all.length);
    return all.flatMap((d, i): Beast[] => {
      const b = beastFrom(d, i), said = JSON.stringify(packBeast(b)), what = `${d.state === 'dead'}${d.state === 'lame'}${d.taken}`, was = this.told.get(i); if (was && i !== this.round && was.what === what && (was.all === said || !seen(d, at))) return [];
      this.told.set(i, { all: said, what }); return [b];
    });
  }
  /** Somebody has just come: they know of none. */
  anew() { this.told.clear(); }
}

/** One that was not spoken of for a while stood still: it began to move no longer than this before the next word (s). They go on for this long when a word is late. */
const STARTS = 0.4, COAST = 0.25;
/** What was said of them, turned back into movement. */
export class Trails {
  private got = new Map<number, { at: number; b: Beast }[]>();
  /** `at`: on the clock of whoever says it (s). */
  push(at: number, all: readonly Beast[]) { for (const b of all) { const line = this.got.get(b.i) ?? []; if (at <= (line.at(-1)?.at ?? -Infinity)) continue; line.push({ at, b }); if (line.length > 12) line.shift(); this.got.set(b.i, line); } }
  /** All of them as they were `LATE` ago. `now`: on the clock of whoever said it. */
  at(now: number): Map<number, Beast> {
    const t = now - LATE, out = new Map<number, Beast>();
    for (const [i, line] of this.got) {
      const k = Math.max(0, line.findLastIndex((g) => g.at <= t + 1e-6)), { at, b } = line[k], next = line[k + 1], gone = Math.max(0, t - at);
      if (!next) { const on = Math.min(COAST, gone) * b.speed; out.set(i, on ? { ...b, x: b.x + Math.sin(b.yaw) * on, z: b.z + Math.cos(b.yaw) * on, speed: gone > COAST ? 0 : b.speed } : b); continue; }
      const long = Math.min(STARTS, next.at - at), f = Math.max(0, 1 - (next.at - t) / long), to = next.b; if (Math.hypot(to.x - b.x, to.z - b.z) > 5) { out.set(i, b); continue; } // another one took its place
      const mix = (x: number, y: number) => x + (y - x) * f; out.set(i, { ...b, x: mix(b.x, to.x), z: mix(b.z, to.z), yaw: b.yaw + short(to.yaw - b.yaw) * f, speed: mix(b.speed, to.speed) });
    }
    return out;
  }
}
