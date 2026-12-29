/** What the body of one of the dead does at a door or window: how it beats on it, and how it drags itself through. Pure rules; `horde.ts` moves the bones. */
import type { Pt } from '../land/valley/types';
import { THICK } from '../world/inside';
import { along } from '../world/plots';
import { BEAT, boardsOf, gapes, type Breach, type Way } from '../world/ways';

/** When in each blow it lands (s). */
export const LANDS = 0.5;
export type Blow = 'both' | 'left' | 'right' | 'body' | 'grab';
/** How the next blow goes. `gap`: there is a hole to put an arm through. */
export function nextBlow(rnd: () => number, gap: boolean, was: Blow): Blow {
  if (gap && rnd() < 0.5) return 'grab';
  const r = rnd(); return r < 0.24 ? 'both' : r < 0.42 ? 'body' : was === 'left' ? 'right' : 'left';
}
/** An arm fits between the boards of this one. */
export const hasGap = (w: Breach) => !w.door && !w.glass && w.boards > 0 && w.boards < 3;
/** How high the middle of the gap is over the floor (m). The low and high thirds go first. */
export const gapAt = (w: Breach) => { const done = boardsOf(w as Way), h = (w.hole.y1 - w.hole.y0) / 3; return done.length < 2 ? w.hole.y0 + 1.5 * h : (done[0][1] + done[1][0]) / 2; };

/** How far from the wall it stands to beat on it, and to climb (m). */
export const CLOSE = 0.38, OVER = 0.55;
/** From the wall to what it hits (m): the door hangs at the inner edge, the glass near the outer, the boards on the inside. */
export const depth = (w: Breach, out: boolean) => { if (w.piece && !w.door && !w.glass) return 0; const at = w.door && !w.door.open ? THICK - 0.06 : w.glass ? 0.09 : THICK; return out ? at : w.boards ? -0.05 : THICK - at; };
/** Where it stands: `n` of two, side by side. */
export const place = (w: Breach, out: boolean, aside: number, off: number): Pt => along(w.side, (w.hole.from + w.hole.to) / 2 + aside, out ? off : -THICK - off);

const ease = (k: number) => k * k * (3 - 2 * k), clamp = (v: number) => Math.max(0, Math.min(1, v));
/** How far it is drawn back, 0 to 1, `t` seconds into a blow: up slowly, down hard, and a moment against the wood. */
export const drawn = (t: number) => (t < 0.3 ? 0.35 + 0.65 * ease(t / 0.3) : t < LANDS ? 1 - ((t - 0.3) / (LANDS - 0.3)) ** 2 : t < 0.64 ? 0 : 0.35 * ease(clamp((t - 0.64) / (BEAT - 0.64))));

/** To its left, up from its feet, and ahead (m). */
export type Spot = { l: number; u: number; a: number };
export type Beat = { left: Spot; right: Spot; /** Bent forward (radians). */ lean: number; /** Turned, a shoulder first (radians). */ twist: number; /** The whole body, forward (m). */ surge: number };
/** `far`: from its middle to what it hits. `high`: how high it hits. */
export function beating(blow: Blow, t: number, far: number, high: number): Beat {
  const back = drawn(t), on = 1 - back, hit = (l: number): Spot => ({ l, u: high + 0.42 * back, a: far - 0.4 * back }), rest = (l: number): Spot => ({ l, u: high - 0.22, a: far - 0.02 });
  if (blow === 'both') return { left: hit(0.15), right: hit(-0.15), lean: 0.12 + 0.24 * on, twist: 0, surge: 0.05 * on };
  if (blow === 'body') return { left: { l: 0.2, u: high - 0.1, a: far - 0.12 * back }, right: { l: -0.14, u: high - 0.25, a: 0.24 }, lean: 0.1 + 0.2 * on, twist: 0.75, surge: 0.14 * on - 0.12 * back };
  if (blow === 'grab') { const sweep = Math.sin((t / BEAT) * Math.PI * 2) * 0.16; return { left: rest(0.2), right: { l: -0.06 + sweep, u: high, a: far + 0.05 + 0.4 * on }, lean: 0.2 + 0.22 * on, twist: 0.5 * on, surge: 0.08 * on }; }
  const left = blow === 'left'; return { left: left ? hit(0.14) : rest(0.17), right: left ? rest(-0.17) : hit(-0.14), lean: 0.14 + 0.2 * on, twist: (left ? -0.22 : 0.22) * on, surge: 0.03 * on };
}

/** Through a window: `x` past the middle of the wall, `y` in the world (m). */
type At = { x: number; y: number };
export type Climbing = { hips: At; /** The back, from upright: 1.57 is flat on its belly. */ pitch: number; lead: At; drag: At; hands: At };
/** Heights are from the ground outside (o), the sill (s) or the floor inside (i). */
type Key = [k: number, from: string, x: number, y: number][];
const HIPS: Key = [[0, 'o', -0.66, 0.9], [0.14, 'o', -0.52, 0.86], [0.34, 's', -0.4, 0.06], [0.5, 's', -0.1, 0.2], [0.68, 's', 0.24, 0.17], [0.82, 'i', 0.46, 0.55], [0.92, 'i', 0.57, 0.58], [1, 'i', 0.66, 0.86]];
const LEAD: Key = [[0, 'o', -0.62, 0], [0.2, 'o', -0.6, 0], [0.34, 'o', -0.66, 0.22], [0.5, 's', -0.8, -0.12], [0.66, 's', -0.48, 0.28], [0.79, 's', 0.1, 0.24], [0.88, 'i', 0.34, 0.4], [0.93, 'i', 0.42, 0], [1, 'i', 0.56, 0]];
const DRAG: Key = [[0, 'o', -0.74, 0], [0.26, 'o', -0.72, 0], [0.38, 'o', -0.76, 0.2], [0.54, 's', -0.82, -0.14], [0.72, 's', -0.46, 0.26], [0.85, 's', 0.08, 0.24], [0.93, 'i', 0.34, 0.4], [0.98, 'i', 0.46, 0], [1, 'i', 0.64, 0]];
const HANDS: Key = [[0, 'o', -0.34, 0.95], [0.08, 's', -0.24, 0.06], [0.13, 's', -0.03, 0.03], [0.4, 's', 0.02, 0.03], [0.47, 's', 0.15, 0.05], [0.54, 's', 0.36, -0.12], [0.66, 'i', 0.66, 0.05], [0.84, 'i', 0.92, 0.05], [0.92, 'i', 0.92, 0.08], [1, 'i', 0.86, 0.55]];
const PITCH: [number, number][] = [[0, 0.35], [0.14, 0.6], [0.34, 1.05], [0.5, 1.5], [0.68, 1.95], [0.82, 1.75], [0.92, 1.25], [1, 0.5]];

/** A smooth line through points, which never swings past them. */
function through(k: number, xs: number[], ys: number[]): number {
  const n = xs.length; let i = 0; while (i < n - 2 && k > xs[i + 1]) i++;
  const rise = (j: number) => (ys[j + 1] - ys[j]) / (xs[j + 1] - xs[j]), slope = (j: number) => { if (j === 0 || j === n - 1) return 0; const a = rise(j - 1), b = rise(j); return a * b <= 0 ? 0 : (2 * a * b) / (a + b); };
  const h = xs[i + 1] - xs[i], t = clamp((k - xs[i]) / h), a = ys[i], b = ys[i + 1], t2 = t * t, t3 = t2 * t;
  return a * (2 * t3 - 3 * t2 + 1) + slope(i) * h * (t3 - 2 * t2 + t) + b * (3 * t2 - 2 * t3) + slope(i + 1) * h * (t3 - t2);
}
export function climbing(k: number, out: number, sill: number, floor: number): Climbing {
  const base: Record<string, number> = { o: out, s: sill, i: floor }, at = (key: Key): At => { const xs = key.map((q) => q[0]); return { x: through(k, xs, key.map((q) => q[2])), y: through(k, xs, key.map((q) => base[q[1]] + q[3])) }; };
  return { hips: at(HIPS), pitch: through(k, PITCH.map((q) => q[0]), PITCH.map((q) => q[1])), lead: at(LEAD), drag: at(DRAG), hands: at(HANDS) };
}
/** Pushed before it is this far through, it falls back out. */
export const TOPPLES = 0.5;
/** May it start: the window is open, and nobody else is in it. */
export const free = (w: Breach, busy: boolean) => gapes(w) && !w.door && !busy;
