/**
 * Where the birds sit and the crickets are: a few spots round whoever listens, fixed in the world, so that you can turn towards one and walk past
 * it. One flat recording in both ears sounded like a dome over you (Chris, Dec 31). Pure rules, no sound.
 */
import type { Vec3 } from '../util/vec';
import type { Layer } from './mix';

/** What is there: the height of the ground (or the water), how much forest (0..1), and whether it is water. */
export type Ground = (x: number, z: number) => { y: number; forest: number; water: boolean };
export type Habit = {
  /** So many at once. */ many: number;
  /** No nearer and no further than this when it settles (m), and gone once you are this far off. */ near: number; far: number; leaves: number;
  /** This high up (m), and as loud as it gets at this distance (m). */ up: readonly [number, number]; full: number;
  /** Seconds it sings, and is quiet, in turn. Null: it never stops by itself. */ sings: readonly [number, number] | null; rests: readonly [number, number];
};
export const HABITS: Record<Layer, Habit> = {
  birds: { many: 5, near: 10, far: 45, leaves: 75, up: [5, 11], full: 18, sings: [6, 15], rests: [3, 9] },
  night: { many: 5, near: 5, far: 24, leaves: 38, up: [0.1, 0.4], full: 6, sings: null, rests: [1.5, 3] },
};
/** How long one takes to start and to stop (s): whoever moves does it after that, unheard. */
export const FADE = 0.35, HUSH = FADE * 4;
/** How much of it is all round you instead of at its spot: little, or it is a dome again. */
export const OPEN = 0.12;
/** A recording without the seconds from `a` to `b`, the two ends laid over each other for `fade` seconds so that nothing clicks. */
export function without(d: Float32Array, rate: number, a: number, b: number, fade = 0.25): Float32Array<ArrayBuffer> {
  const i = Math.round(a * rate), j = Math.round(b * rate), f = Math.round(fade * rate), cut = new Float32Array(d.length - (j - i) - f);
  cut.set(d.subarray(0, i)); cut.set(d.subarray(j + f), i);
  for (let k = 0; k < f; k++) { const t = ((k + 0.5) / f) * (Math.PI / 2); cut[i - f + k] = d[i - f + k] * Math.cos(t) + d[j + k] * Math.sin(t); }
  return cut;
}
/** How loud it is from this far off, 0..1. */
export const nearness = (d: number, full: number) => full / Math.max(full, d);

export type Spot = { at: Vec3; on: boolean; /** When it changes its mind (s). */ until: number };

/** A new spot round the listener: in the trees rather than in the open, never on water, and away from where the others are. Null when there is nothing but water. */
export function settle(h: Habit, me: Vec3, others: readonly Vec3[], ground: Ground, rnd: () => number): Vec3 | null {
  let best: Vec3 | null = null, top = -Infinity;
  for (let i = 0; i < 8; i++) {
    const a = rnd() * Math.PI * 2, r = h.near + (h.far - h.near) * Math.sqrt(rnd()), x = me.x + r * Math.cos(a), z = me.z + r * Math.sin(a), g = ground(x, z); if (g.water) continue;
    const gap = others.reduce((m, o) => { const d = Math.abs(a - Math.atan2(o.z - me.z, o.x - me.x)) % (Math.PI * 2); return Math.min(m, d, Math.PI * 2 - d); }, Math.PI), worth = gap / Math.PI + 0.6 * g.forest;
    if (worth > top) { top = worth; best = { x, y: g.y + h.up[0] + (h.up[1] - h.up[0]) * rnd(), z }; }
  }
  return best;
}

/** All of one kind round the listener. `step` once a frame: who sings and who is quiet, and who has moved on to another spot. */
export function createAround(h: Habit, ground: Ground, rnd: () => number) {
  const between = ([a, b]: readonly [number, number]) => a + (b - a) * rnd(), spots: Spot[] = [];
  const place = (me: Vec3, s: Spot | null) => settle(h, me, spots.filter((o) => o !== s).map((o) => o.at), ground, rnd);
  return {
    spots: spots as readonly Spot[],
    step(me: Vec3, now: number) {
      while (spots.length < h.many) { const at = place(me, null); if (!at) return; spots.push({ at, on: true, until: now + (h.sings ? between(h.sings) * rnd() : Infinity) }); }
      for (const s of spots) {
        if (s.on && (now >= s.until || Math.hypot(s.at.x - me.x, s.at.z - me.z) > h.leaves)) { s.on = false; s.until = now + Math.max(HUSH, between(h.rests)); }
        else if (!s.on && now >= s.until) { const at = place(me, s); if (!at) { s.until = now + HUSH; continue; } s.at = at; s.on = true; s.until = h.sings ? now + between(h.sings) : Infinity; }
      }
    },
  };
}
