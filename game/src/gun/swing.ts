/** How a hit looks: where the thing in your hand goes, and how it turns. Your own view and the body others see both use it. Pure rules, no drawing. */
import { swingOf, type HeldId } from './rules';

type Six = [number, number, number, number, number, number];
export type Way = 'bash' | 'chop' | 'slash' | 'stab';
/** Drawn back, then thrown forward: right, up, back (m), then pitch, yaw and roll (radians). */
const WAYS: Record<Way, { draw: Six; hit: Six }> = {
  bash: { draw: [0.05, 0.01, 0.09, 0, -0.25, 0], hit: [-0.13, 0.06, -0.2, 0.2, 0.95, -0.55] },
  chop: { draw: [0.03, 0.13, 0.1, 0.75, -0.1, -0.25], hit: [-0.13, -0.03, -0.2, -1.05, 0.25, 0.35] },
  slash: { draw: [0.09, 0.05, 0.04, 0.15, -0.55, -0.35], hit: [-0.27, 0, -0.15, -0.15, 0.85, 0.6] },
  stab: { draw: [0.03, -0.02, 0.1, 0.1, 0.05, 0], hit: [-0.09, 0.05, -0.27, -0.3, 0.12, 0.15] },
};
/** The `n`th hit with it: a knife cuts across, then goes straight in. */
export const wayOf = (id: HeldId, n: number): Way => (id === 'hatchet' ? 'chop' : id === 'hunting' || id === 'stone' ? (n % 2 ? 'slash' : 'stab') : 'bash');
const ramp = (v: number, from: number, to: number) => { const t = Math.min(1, Math.max(0, (v - from) / (to - from))); return t * t * (3 - 2 * t); };
/** `k`: 0 to 1 through the hit, or null. Furthest forward at the moment it lands. */
export function swingAt(id: HeldId, k: number | null, n: number): Six {
  if (k === null) return [0, 0, 0, 0, 0, 0];
  const { seconds, lands } = swingOf(id), t = k * seconds, { draw, hit } = WAYS[wayOf(id, n)];
  const back = ramp(t, 0, lands * 0.6) * (1 - ramp(t, lands * 0.6, lands)), on = ramp(t, lands * 0.55, lands) * (1 - ramp(t, lands + 0.06, seconds));
  return draw.map((d, i) => d * back + hit[i] * on) as Six;
}
/** Counts hits as they begin, from `bash` alone. */
export class Swings { n = 0; private was: number | null = null; see(k: number | null) { if (k !== null && (this.was === null || k < this.was)) this.n++; this.was = k; return this.n; } }
