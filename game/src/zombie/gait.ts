/** The shamble: one good leg, one that drags. Feet stay where they are planted, because the steps are driven by ground covered. Pure rules, no drawing. */
export type Style = {
  /** Which leg is bad: 1 left, -1 right. */ bad: 1 | -1; /** How far it is bent over (radians). */ hunch: number; /** How its head hangs (radians). */ loll: number;
  /** 0 to 1: how badly the leg drags. */ drag: number; /** Longer or shorter steps than most. */ step: number; /** How high each arm comes up when it is after you, 0 to 1. */ arms: [number, number]; /** Its own pace against the others'. */ speed: number;
};
export const styleOf = (rnd: () => number): Style => {
  const bad = rnd() < 0.5 ? 1 : -1, high = 0.65 + 0.35 * rnd(), low = 0.05 + 0.5 * rnd();
  return { bad, hunch: 0.42 + 0.3 * rnd(), loll: (0.18 + 0.3 * rnd()) * (rnd() < 0.5 ? 1 : -1), drag: 0.45 + 0.55 * rnd(), step: 0.9 + 0.2 * rnd(), arms: rnd() < 0.5 ? [high, low] : [low, high], speed: 0.82 + 0.3 * rnd() };
};
/** The same number always gives the same walk, on whichever computer. */
export function styleFrom(g: number): Style { let a = Math.imul(g + 1, 0x9e3779b1); return styleOf(() => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }); }
/** How far it goes in one round of both feet (m), at this speed (m/s). */
export const roundOf = (s: Style, speed: number) => (0.62 + 0.42 * Math.min(1.9, speed)) * s.step;
/** The part of a round each foot is down for, and when the bad one comes down. */
const GOOD = 0.68, BAD = 0.5, LATE = 0.54;

export type Foot = { /** Ahead of the hips (m). */ ahead: number; /** Over the ground (m). */ up: number; /** Heel over toe (radians). */ tip: number; /** Weight is on it. */ down: boolean };
const foot = (t: number, down: number, round: number, lift: number, tip: number): Foot => {
  t -= Math.floor(t);
  if (t < down) return { ahead: round * (down / 2 - t), up: 0, tip: tip * 0.6 * Math.max(0, (t / down - 0.75) / 0.25), down: true };
  const k = (t - down) / (1 - down), on = k * k * (3 - 2 * k);
  return { ahead: round * down * (on - 0.5), up: lift * Math.sin(Math.PI * k), tip: tip * (1 - on), down: false };
};
export type Pose = { good: Foot; bad: Foot; /** The hips: down, and over to the good side (m). */ drop: number; over: number; /** The back: pitched forward and thrown to the good side (radians). */ pitch: number; roll: number };
/** `t`: rounds walked so far. */
export function gait(t: number, round: number, s: Style): Pose {
  const wave = (at: number) => Math.cos((t - at) * Math.PI * 2);
  return {
    good: foot(t, GOOD, round, 0.05, 0.5), bad: foot(t - LATE, BAD, round, 0.05 * (1 - s.drag) + 0.012, 0.35 + 0.35 * s.drag),
    // up on the good leg to swing the bad one through, then down hard onto it
    drop: 0.055 + 0.035 * s.drag * wave(0.82), over: 0.045 * wave(0.3), pitch: 0.11 * s.drag * wave(0.6), roll: 0.13 * s.drag * wave(0.3) + 0.03,
  };
}
/** How fast it is going now against its usual pace: a lurch off the good leg, a stall on the bad one. */
export const lurch = (t: number, s: Style) => 1 + 0.38 * s.drag * Math.cos((t - 0.5) * Math.PI * 2);

/** Nearer than this one casts a shadow (m). */
export const SHADOW = 60;
/** How often a body is put in its pose: every frame, or every so many. `d`: how far off it is (m). One you cannot see still casts a shadow you may. */
export const posing = (d: number, seen: boolean): number => (seen ? (d < 25 ? 1 : d < 50 ? 2 : 3) : d < SHADOW ? 3 : 6);
