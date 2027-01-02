/** How a hit looks: where the thing in your hand goes, and how it turns. Your own view and the body others see both use it. Pure rules, no drawing. */
import { KICK, OFF, SHOVE, isHafted, swingOf, turnOf, type HeldId, type Off, type Swing } from './rules';

type Six = [number, number, number, number, number, number];
export type Way = 'whip' | 'club' | 'butt' | 'chop' | 'hack' | 'thrust' | 'cut' | 'cut_back' | 'stab' | Off;
/** Drawn back, where it lands, and how far it carries on: right, up, back (m), then pitch, yaw and roll (radians). */
const WAYS: Record<Way, { draw: Six; hit: Six; past: Six }> = {
  whip: { draw: [0.09, 0.13, 0.08, 0.85, -0.25, -0.35], hit: [-0.1, 0.05, -0.22, -0.1, 0.55, 0.45], past: [-0.22, -0.09, -0.12, -0.5, 0.85, 0.75] },
  // a sawed-off has no stock to hit with: both hands stay on it, and the barrels come down across them
  club: { draw: [0.05, 0.1, 0.07, 0.7, -0.35, -0.2], hit: [-0.09, 0.03, -0.16, -0.12, 0.45, 0.3], past: [-0.18, -0.08, -0.1, -0.42, 0.75, 0.5] },
  butt: { draw: [0.04, -0.02, 0.08, 0.12, -0.15, 0.1], hit: [-0.12, 0.05, -0.13, 0.3, 1.2, -0.4], past: [-0.19, 0.04, -0.07, 0.25, 1.5, -0.5] },
  chop: { draw: [0.05, 0.12, 0.02, 0.4, 0, -0.3], hit: [-0.1, 0.02, -0.18, -0.5, 0.1, 0.25], past: [-0.2, -0.15, -0.1, -0.75, 0.25, 0.55] },
  hack: { draw: [0.14, 0.07, 0.02, 0.1, -0.25, -0.75], hit: [-0.1, 0.03, -0.17, -0.25, 0.6, 0.35], past: [-0.3, -0.04, -0.08, -0.25, 1.1, 0.8] },
  // a knife is held with its blade up and ahead: a quick thrust, across to the left, the back of it home again, and then down from over your shoulder
  thrust: { draw: [0.03, -0.02, 0.09, 0.06, -0.1, -0.05], hit: [-0.1, 0.085, -0.23, -0.55, 0.1, -0.12], past: [-0.09, 0.075, -0.19, -0.5, 0.1, -0.1] },
  cut: { draw: [0.12, 0.05, 0.05, -0.1, -0.45, -0.7], hit: [-0.08, 0.07, -0.17, -0.5, 0.25, 0.3], past: [-0.28, 0, -0.06, -0.45, 0.65, 0.85] },
  cut_back: { draw: [-0.25, 0.05, 0.03, -0.35, 0.55, 0.9], hit: [-0.06, 0.07, -0.16, -0.5, 0, 0.1], past: [0.14, 0.03, -0.04, -0.3, -0.5, -0.65] },
  stab: { draw: [0.08, 0.2, 0.07, 0.55, -0.25, -0.35], hit: [-0.08, 0.05, -0.2, -0.75, 0.1, 0.25], past: [-0.2, -0.16, -0.1, -1, 0.25, 0.5] },
  shove: { draw: [0.04, -0.03, 0.05, 0.1, -0.1, -0.1], hit: [0.07, -0.05, 0.09, 0.15, -0.25, -0.25], past: [0.06, -0.05, 0.07, 0.12, -0.2, -0.2] },
  kick: { draw: [0.03, -0.04, 0.06, 0.1, 0, -0.1], hit: [0.12, -0.08, 0.1, 0.3, -0.3, -0.5], past: [0.09, -0.07, 0.08, 0.2, -0.2, -0.35] },
};
/** Where a blade is held to stop a blow: up, and across. A knife is turned across you. */
export const GUARDED: Six = [-0.12, 0.09, -0.04, 0.1, 0.75, 0.85], GUARDED_KNIFE: Six = [-0.09, 0.12, -0.03, 0.4, 0.05, 0.6];
/** The `n`th hit with it: a knife goes straight in, across, back again, and then down from above with your weight behind it (`KNIFE_TURNS`); a hatchet comes down, then round from the side. */
export const wayOf = (id: HeldId, n: number, off?: Off | null): Way => (off ? off : id === 'pistol' ? 'whip' : id === 'shotgun' ? 'club' : id === 'pump' || id === 'rifle' ? 'butt' : isHafted(id) ? (n % 2 ? 'chop' : 'hack') : (['thrust', 'cut', 'cut_back', 'stab'] as const)[(n + 3) % 4]);
/** How long that one takes. Without `n`, what the table says. */
export const timesOf = (id: HeldId, off?: Off | null, n = 0): Swing => (off ? OFF[off] : turnOf(swingOf(id), id, n));
/** From `a` to `b`, leaving and arriving at these speeds. */
const run = (k: number, span: number, a: number, b: number, va: number, vb: number) => { const s = k * k, c = s * k; return a * (2 * c - 3 * s + 1) + b * (3 * s - 2 * c) + span * (va * (c - 2 * s + k) + vb * (c - s)); };
/** `k`: 0 to 1 through the hit, or null. It goes through where it lands without stopping there. */
export function swingAt(id: HeldId, k: number | null, n: number, off?: Off | null): Six {
  if (k === null) return [0, 0, 0, 0, 0, 0];
  const { seconds, lands } = timesOf(id, off, n), t = k * seconds, { draw, hit, past } = WAYS[wayOf(id, n, off)], a = lands * 0.55, c = lands + (seconds - lands) * 0.28, u = (lo: number, hi: number) => Math.min(1, Math.max(0, (t - lo) / (hi - lo)));
  return draw.map((d, i) => {
    const h = hit[i], p = past[i], in_ = (h - d) / (lands - a), out = (p - h) / (c - lands), v = in_ * out > 0 ? (2 * in_ * out) / (in_ + out) : 0;
    return t < a ? run(u(0, a), a, 0, d, 0, 0) : t < lands ? run(u(a, lands), lands - a, d, h, 0, v) : t < c ? run(u(lands, c), c - lands, h, p, v, 0) : run(u(c, seconds), seconds - c, p, 0, 0, 0);
  }) as Six;
}
/** The free hand in a shove: 0 at rest, under 0 drawn back, 1 out as it lands. */
export function shoveAt(k: number | null): number {
  if (k === null) return 0;
  const { seconds, lands } = SHOVE, t = k * seconds, ease = (v: number) => { const x = Math.min(1, Math.max(0, v)); return x * x * (3 - 2 * x); };
  return t < lands * 0.45 ? -0.35 * ease(t / (lands * 0.45)) : t < lands ? -0.35 + 1.35 * ease((t - lands * 0.45) / (lands * 0.55)) : 1 - ease((t - lands - 0.08) / (seconds - lands - 0.08));
}
/** Your leg in a kick: how far the knee is up, and how far the foot is out (0 to 1). Furthest out as it lands. */
export function kickAt(k: number | null): { up: number; out: number } {
  if (k === null) return { up: 0, out: 0 };
  const { seconds, lands } = KICK, t = k * seconds, ease = (from: number, to: number) => { const x = Math.min(1, Math.max(0, (t - from) / (to - from))); return x * x * (3 - 2 * x); };
  return { up: ease(0, lands * 0.6) * (1 - ease(lands + 0.22, seconds)), out: ease(lands * 0.5, lands) * (1 - ease(lands + 0.07, lands + 0.32)) };
}
/** How long a blow sticks in what it meets before it goes on (s). */
export const catchOf = (way: Way, end: boolean) => ({ whip: 0.05, club: 0.07, butt: 0.07, chop: 0.08, hack: 0.075, thrust: 0.045, cut: 0.035, cut_back: 0.035, stab: 0.06, shove: 0.04, kick: 0.07 })[way] + (end ? 0.025 : 0);
/** Counts hits as they begin, from `bash` alone. */
export class Swings { n = 0; private was: number | null = null; see(k: number | null) { if (k !== null && (this.was === null || k < this.was)) this.n++; this.was = k; return this.n; } }
