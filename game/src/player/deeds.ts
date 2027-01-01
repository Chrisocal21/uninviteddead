/** What the free hand does while you do something: taking, searching, picking, filling, pouring, opening. One table for your own view, the body others see and your companion. Pure rules, no drawing. */
import type { ItemId } from '../loot/loot';

export type Grip = 'loose' | 'fist' | 'flat' | 'pinch';
/** Where the hand is at this point (0 to 1): right, up and back from the eye (m), then its pitch, yaw and roll from palm down with the fingers ahead (radians), how the fingers are, and how far what it holds is tipped over ahead. */
type Key = [number, number, number, number, number, number, number, Grip, number?];
export type Doing = {
  /** From the reach until the hand is back (s). */ long: number;
  /** How far through it the thing is done, 0 to 1. What has 0 is done at the press, and the hand only shows it. */ does: number;
  /** It is on the ground: you go down to it. */ low?: boolean;
  /** How far the thing in your right hand gets out of the way. */ aside: number;
  /** When what you take or use is in the hand. */ shows?: [number, number];
  /** The hand goes to where the thing really is, and is on it between these two, 0 to 1. The eye goes along: see `bentAt`. */ meets?: [number, number];
  /** It goes on for as long as the job takes, over and over between 0.3 and 0.7, and one time takes this long (s). `round`: always on the same way, like a crank. If not, it goes back and forth. */ beat?: number; round?: true;
  keys: Key[];
};
/** Down out of sight; and down to the pack at your side. */
const AWAY: Key = [0, -0.24, -0.46, -0.24, 0.2, -0.2, 0.7, 'loose', 0], PACK: Key = [1, -0.3, -0.44, -0.16, 0.1, 0.35, 0.9, 'fist', 0];

export const DEEDS = {
  /** A button, a switch, something to talk to or look at. */
  press: { long: 0.45, does: 0, aside: 0.15, keys: [[0.42, 0, -0.1, -0.58, 0.55, -0.1, 0.2, 'pinch'], [0.56, 0, -0.1, -0.55, 0.55, -0.1, 0.2, 'pinch']] },
  /** A door, away from you. */
  push: { long: 0.6, does: 0, aside: 0.25, keys: [[0.24, -0.08, -0.13, -0.42, 0.95, -0.1, 0.2, 'flat'], [0.58, -0.02, -0.1, -0.64, 1.05, -0.1, 0.15, 'flat']] },
  /** A door or a lid, to you. */
  pull: { long: 0.65, does: 0, aside: 0.3, keys: [[0.26, -0.02, -0.13, -0.58, -0.05, -0.15, 1.2, 'loose'], [0.36, -0.02, -0.13, -0.59, -0.05, -0.15, 1.2, 'fist'], [0.72, -0.13, -0.18, -0.36, 0, -0.1, 1.25, 'fist']] },
  /** A tap, a knob, a valve. */
  turn: { long: 0.7, does: 0, aside: 0.25, keys: [[0.26, -0.03, -0.14, -0.55, -0.05, -0.1, -0.35, 'pinch'], [0.7, -0.03, -0.14, -0.55, -0.05, -0.1, 0.95, 'pinch']] },
  /** Something that opens upwards. */
  lift: { long: 0.7, does: 0, aside: 0.3, keys: [[0.28, -0.04, -0.24, -0.52, 0.05, -0.1, 2.5, 'loose'], [0.68, -0.05, -0.07, -0.46, 0.4, -0.1, 2.5, 'loose']] },
  /** Off the ground or a shelf, and into the pack. You bend to it, the open hand goes to it, the fingers close, and only then is it gone from where it was. */
  take: { long: 1.15, does: 0.42, aside: 0.45, shows: [0.42, 0.97], meets: [0.36, 0.46], keys: [[0.2, -0.09, -0.19, -0.46, 0.06, -0.2, 1, 'loose'], [0.37, -0.04, -0.15, -0.57, 0.08, -0.15, 1.05, 'loose'], [0.46, -0.04, -0.155, -0.57, 0.05, -0.15, 1.1, 'fist'], [0.66, -0.1, -0.15, -0.38, 0.1, -0.1, 1.15, 'fist']] },
  /** Out of the pack, and there it stands. */
  put: { long: 0.72, does: 0, aside: 0.3, shows: [0.04, 0.6], keys: [[0.3, -0.09, -0.15, -0.4, 0.1, -0.1, 1.15, 'fist'], [0.54, -0.04, -0.17, -0.56, 0.05, -0.15, 1.15, 'fist'], [0.66, -0.06, -0.16, -0.51, 0.08, -0.2, 1.1, 'loose']] },
  /** Through the pockets of one that lies there, or a bag, a bin, a chest. */
  rummage: { long: 1.45, does: 0.66, low: true, aside: 1, shows: [0.68, 0.97], keys: [[0.13, -0.05, -0.15, -0.48, 0.2, -0.1, 0.3, 'loose'], [0.25, 0.02, -0.17, -0.56, 0.06, 0.2, 0.15, 'fist'], [0.38, -0.12, -0.16, -0.5, 0.14, -0.35, 0.5, 'loose'], [0.5, 0.01, -0.18, -0.57, 0.03, 0.15, 0.2, 'fist'], [0.62, -0.05, -0.17, -0.53, 0.08, -0.15, 0.8, 'loose'], [0.8, -0.08, -0.14, -0.4, 0.1, -0.1, 1.15, 'fist']] },
  /** Something that stands there: it is pulled open, felt through, and out comes what was in it. */
  drawer: { long: 1.5, does: 0.68, aside: 0.8, shows: [0.7, 0.97], keys: [[0.11, -0.02, -0.15, -0.57, -0.05, -0.15, 1.2, 'loose'], [0.16, -0.02, -0.15, -0.58, -0.05, -0.15, 1.2, 'fist'], [0.29, -0.09, -0.18, -0.42, 0, -0.1, 1.2, 'fist'], [0.41, -0.01, -0.14, -0.56, 0.1, 0.15, 0.3, 'fist'], [0.52, -0.1, -0.15, -0.53, 0.12, -0.3, 0.5, 'loose'], [0.64, -0.01, -0.15, -0.57, 0.06, 0, 0.8, 'fist'], [0.82, -0.08, -0.14, -0.4, 0.1, -0.1, 1.15, 'fist']] },
  /** Small things off a bush, one after the other. */
  pluck: { long: 1.45, does: 0.76, aside: 0.7, shows: [0.78, 0.97], keys: [[0.13, -0.09, -0.08, -0.52, 0.15, -0.2, 0.5, 'loose'], [0.19, -0.09, -0.08, -0.53, 0.15, -0.2, 0.5, 'pinch'], [0.29, -0.07, -0.17, -0.4, 0.05, -0.1, 0.6, 'pinch'], [0.4, 0.03, -0.12, -0.54, 0.12, 0.1, 0.4, 'loose'], [0.46, 0.03, -0.12, -0.55, 0.12, 0.1, 0.4, 'pinch'], [0.56, -0.03, -0.19, -0.4, 0.05, -0.1, 0.6, 'pinch'], [0.66, -0.03, -0.05, -0.54, 0.2, -0.1, 0.45, 'loose'], [0.72, -0.03, -0.05, -0.55, 0.2, -0.1, 0.45, 'pinch'], [0.84, -0.09, -0.16, -0.38, 0.1, -0.05, 0.6, 'pinch']] },
  /** Something that is stuck: two pulls, and at the third it comes. */
  yank: { long: 1.3, does: 0.72, aside: 0.8, shows: [0.72, 0.97], keys: [[0.16, -0.02, -0.11, -0.56, 0, -0.1, 1.1, 'loose'], [0.23, -0.02, -0.11, -0.57, 0, -0.1, 1.1, 'fist'], [0.34, -0.06, -0.15, -0.47, 0, -0.1, 1.15, 'fist'], [0.44, -0.02, -0.11, -0.56, 0, -0.1, 1.1, 'fist'], [0.55, -0.08, -0.16, -0.45, 0, -0.1, 1.15, 'fist'], [0.64, -0.02, -0.12, -0.56, 0, -0.1, 1.1, 'fist'], [0.8, -0.18, -0.13, -0.32, 0.1, 0, 1.1, 'fist']] },
  /** A bottle under water until it is full. */
  dip: { long: 1.9, does: 0.62, low: true, aside: 0.8, shows: [0.04, 0.97], keys: [[0.16, -0.08, -0.15, -0.42, -0.1, -0.05, 0.6, 'fist', 0], [0.32, -0.03, -0.3, -0.5, -0.4, -0.1, 0.6, 'fist', 1], [0.6, -0.02, -0.31, -0.5, -0.4, -0.1, 0.6, 'fist', 0.8], [0.8, -0.07, -0.13, -0.4, 0, -0.05, 0.6, 'fist', 0]] },
  /** Held under a tap, or in a tank that stands there, until it is full. */
  fill: { long: 2, does: 0.72, aside: 0.8, shows: [0.03, 0.97], keys: [[0.16, -0.1, -0.17, -0.42, -0.1, -0.05, 0.6, 'fist', 0], [0.32, -0.03, -0.12, -0.6, -0.15, -0.05, 0.6, 'fist', -0.1], [0.72, -0.03, -0.13, -0.6, -0.15, -0.05, 0.6, 'fist', -0.15], [0.86, -0.1, -0.17, -0.42, -0.1, -0.05, 0.6, 'fist', 0]] },
  /** Out of the hollow of your hand. */
  sip: { long: 1.7, does: 0.66, low: true, aside: 0.8, keys: [[0.2, -0.02, -0.33, -0.46, 0, 0, 2.9, 'loose'], [0.34, -0.01, -0.33, -0.44, 0.1, 0, 2.9, 'loose'], [0.58, -0.01, -0.17, -0.25, 0.4, 0.1, 2.8, 'loose'], [0.74, -0.01, -0.16, -0.24, 0.5, 0.1, 2.8, 'loose']] },
  /** Out of a can or a bottle, tipped over. */
  pour: { long: 2.4, does: 0.76, aside: 0.7, shows: [0.03, 0.97], keys: [[0.13, -0.1, -0.16, -0.44, -0.1, -0.05, 0.6, 'fist', 0], [0.28, -0.05, -0.16, -0.52, -0.2, -0.05, 0.6, 'fist', 0.7], [0.74, -0.04, -0.16, -0.53, -0.2, -0.05, 0.6, 'fist', 1], [0.87, -0.1, -0.17, -0.42, -0.1, -0.05, 0.6, 'fist', 0]] },
  /** The cord of an engine. */
  cord: { long: 0.85, does: 0.42, aside: 0.6, keys: [[0.24, 0.03, -0.22, -0.54, -0.2, 0, 0.3, 'loose'], [0.33, 0.03, -0.22, -0.55, -0.2, 0, 0.3, 'fist'], [0.52, -0.17, -0.08, -0.26, 0.2, 0.2, 0.6, 'fist'], [0.74, -0.04, -0.2, -0.48, -0.1, 0, 0.4, 'fist']] },
  /** Seeds into the soil, or kindling. */
  sow: { long: 1.25, does: 0.74, low: true, aside: 0.7, keys: [[0.16, -0.05, -0.17, -0.48, 0.1, -0.1, 0.2, 'pinch'], [0.32, 0.02, -0.19, -0.54, 0, 0.1, 0.1, 'pinch'], [0.46, -0.08, -0.18, -0.51, 0, -0.2, 0.3, 'pinch'], [0.6, 0, -0.2, -0.54, 0, 0.1, 0.1, 'pinch'], [0.76, -0.05, -0.17, -0.48, 0.1, -0.1, 0.2, 'loose']] },
  /** Somebody down there takes it, and up they come. */
  help: { long: 1.1, does: 0.55, low: true, aside: 0.7, keys: [[0.26, -0.04, -0.2, -0.58, 0, -0.1, 1.6, 'loose'], [0.36, -0.04, -0.2, -0.58, 0, -0.1, 1.6, 'fist'], [0.76, -0.12, -0.08, -0.34, 0.3, -0.1, 1.5, 'fist']] },
  /** Your phone, in front of your face for as long as you look at it: halfway through is up, and there it stays. */
  phone: { long: 1, does: 0, aside: 1, shows: [0.02, 0.98], keys: [[0.4, -0.1, -0.12, -0.36, 0.5, -0.2, 1.4, 'loose'], [0.6, -0.1, -0.12, -0.36, 0.5, -0.2, 1.4, 'loose']] },
  /** A felled trunk, with the hatchet. The right hand does this one: see `blowsAt`. */
  chop: { long: 2.7, does: 0.9, low: false, aside: 0, keys: [] },
  /** A tool at work on a bolt: between 0.3 and 0.7 it pulls and goes back, for as long as it takes (`toil`). */
  wrench: { long: 1.6, does: 0, aside: 0.9, shows: [0.02, 0.98], keys: [[0.3, -0.05, -0.13, -0.54, -0.2, -0.1, 0.5, 'fist', 0.55], [0.5, -0.05, -0.17, -0.52, -0.25, -0.1, 0.5, 'fist', 1], [0.7, -0.06, -0.22, -0.48, -0.3, -0.1, 0.5, 'fist', 1.5]] },
  /** A knife through cloth, drawn back and pushed on in the same way. */
  saw: { long: 1.6, does: 0, aside: 0.9, shows: [0.02, 0.98], keys: [[0.3, 0, -0.18, -0.6, -0.3, -0.1, 0.4, 'fist', 1.35], [0.5, -0.02, -0.18, -0.53, -0.3, -0.1, 0.4, 'fist', 1.5], [0.7, -0.04, -0.19, -0.45, -0.3, -0.1, 0.4, 'fist', 1.65]] },
  /** A knife on a board, down and on, down and on. */
  slice: { long: 1.6, does: 0.7, aside: 0.9, shows: [0.02, 0.98], beat: 0.46, keys: [[0.3, 0, -0.15, -0.54, -0.35, -0.1, 0.35, 'fist', 1.3], [0.5, -0.01, -0.19, -0.52, -0.5, -0.1, 0.35, 'fist', 1.5], [0.7, -0.02, -0.21, -0.49, -0.55, -0.1, 0.35, 'fist', 1.6]] },
  /** The crank of a grinder, round and round. */
  crank: { long: 1.6, does: 0.7, aside: 0.9, beat: 0.85, round: true, keys: [[0.3, 0.03, -0.27, -0.5, -0.15, -0.1, 0.5, 'fist'], [0.4, 0.03, -0.2, -0.57, -0.15, -0.1, 0.5, 'fist'], [0.5, 0.03, -0.13, -0.5, -0.15, -0.1, 0.5, 'fist'], [0.6, 0.03, -0.2, -0.43, -0.15, -0.1, 0.5, 'fist'], [0.7, 0.03, -0.27, -0.5, -0.15, -0.1, 0.5, 'fist']] },
  /** A pestle, down into the mortar and round. */
  pound: { long: 1.6, does: 0.7, aside: 0.9, beat: 0.62, keys: [[0.3, -0.03, -0.13, -0.5, 0.25, -0.1, 0.2, 'fist'], [0.5, -0.02, -0.18, -0.52, 0.2, -0.1, 0.15, 'fist'], [0.7, -0.03, -0.25, -0.53, 0.15, -0.1, 0.2, 'fist']] },
  /** Both hands in a bowl. */
  knead: { long: 1.6, does: 0.7, aside: 0.9, beat: 0.95, keys: [[0.3, -0.08, -0.22, -0.48, -0.55, 0.1, 0.35, 'loose'], [0.4, -0.02, -0.26, -0.54, -0.7, -0.15, 0.1, 'loose'], [0.5, 0.03, -0.25, -0.53, -0.65, -0.35, -0.1, 'fist'], [0.6, -0.01, -0.21, -0.47, -0.5, -0.1, 0.2, 'fist'], [0.7, -0.06, -0.24, -0.5, -0.6, 0.1, 0.35, 'loose']] },
} as const satisfies Record<string, Doing>;
export type Deed = keyof typeof DEEDS;
export const DEED_IDS = Object.keys(DEEDS) as Deed[];
export const doing = (how: Deed): Doing => DEEDS[how];

export type Reach = { at: [number, number, number]; turn: [number, number, number]; grip: Grip; /** How far what it holds is tipped over ahead (radians). */ over: number; /** Is it in the hand? */ shows: boolean };
/** Never past the next key, and never stopping dead at one it goes on through. */
const curve = (t: number, before: number, a: number, b: number, after: number, spans: [number, number, number]) => {
  const [w0, w, w1] = spans, m = (b - a) / w, m0 = w0 ? (a - before) / w0 : 0, m1 = w1 ? (after - b) / w1 : 0, mean = (p: number, q: number) => (p * q > 0 ? (2 * p * q) / (p + q) : 0), va = mean(m0, m), vb = mean(m, m1), s = t * t, c = s * t;
  return a * (2 * c - 3 * s + 1) + b * (3 * s - 2 * c) + w * (va * (c - 2 * s + t) + vb * (c - s));
};
const soft = (v: number) => { const x = Math.min(1, Math.max(0, v)); return x * x * (3 - 2 * x); };
/** How much the hand is at the thing and not where it would be without one: on its way there, on it, and back to you. */
const onIt = (meets: readonly [number, number], k: number) => soft((k - 0.06) / (meets[0] - 0.06)) * (1 - soft((k - meets[1]) / 0.28));
/** How far down to the thing you are, 0 to 1: there when the hand is, and up again while it goes in the pack. */
export const bentAt = (how: Deed, k: number): number => { const { meets } = doing(how); return meets ? soft(k / meets[0]) * (1 - soft((k - meets[1]) / (0.97 - meets[1]))) : 0; };
/** The length of an arm, and how far the eye goes at most to get the hand there (m). */
export const ARM = 0.64, BENDS = 0.85;
/** How far the eye goes towards something this far away. What is at your hands is taken without bending. */
export const bendTo = (far: number): number => Math.min(BENDS, Math.max(0, far - ARM - 0.1));
/** Down on a knee for it, as others see it? */
export const kneels = (how: Deed, pitch: number): boolean => !!doing(how).low || (!!doing(how).meets && pitch < -0.55);
/** The hand, this far through (0 to 1). It comes from out of sight and ends out of sight. `to`: where the thing is, right, up and back from the eye (m). */
export function reachAt(how: Deed, k: number, to?: readonly [number, number, number] | null): Reach {
  const d = doing(how), into = d.shows && d.shows[1] > 0.9, keys: Key[] = [AWAY, ...d.keys, into ? PACK : [1, ...AWAY.slice(1)] as Key], t = Math.min(1, Math.max(0, k)), i = Math.max(1, keys.findIndex((q) => q[0] >= t)), a = keys[i - 1], b = keys[i], p = keys[i - 2] ?? a, n = keys[i + 1] ?? b, u = (t - a[0]) / (b[0] - a[0]);
  const v = (j: number) => curve(u, (p[j] ?? 0) as number, (a[j] ?? 0) as number, (b[j] ?? 0) as number, (n[j] ?? 0) as number, [a[0] - p[0], b[0] - a[0], n[0] - b[0]]);
  const at: Reach['at'] = [v(1), v(2), v(3)]; if (to && d.meets) { const much = onIt(d.meets, t), hold = d.keys.find((q) => q[0] >= d.meets![0])!; for (const j of [0, 1, 2]) at[j] += (to[j] - (hold[j + 1] as number)) * much; }
  return { at, turn: [v(4), v(5), v(6)], grip: (u > 0.5 ? b : a)[7], over: v(8), shows: !!d.shows && t >= d.shows[0] && t <= d.shows[1] };
}
/** How much of the body is in it: 0 as it begins and ends. */
export const muchAt = (k: number) => { const e = (v: number) => { const x = Math.min(1, Math.max(0, v)); return x * x * (3 - 2 * x); }; return e(k * 6) * e((1 - k) * 5); };
/** Back and forth between those two, slowly one way and quicker back. `t`: how many times so far. */
export function toil(t: number): number { const x = ((t % 1) + 1) % 1, e = (v: number) => v * v * (3 - 2 * v); return 0.3 + 0.4 * (x < 0.62 ? e(x / 0.62) : 1 - e((x - 0.62) / 0.38)); }
/** How far through the deed the hand is at `t` of a job that takes `all` (s), for one that goes over and over. It ends where the thing is done. */
export function overAndOver(how: Deed, t: number, all: number): number {
  const { long, beat = 1, round } = doing(how), into = Math.min(0.3 * long, all * 0.4); if (t < into) return (0.3 * t) / into;
  const last = round ? 1 : 0.62, times = Math.max(0, Math.round((all - into) / beat - last)) + last, at = ((t - into) / Math.max(1e-6, all - into)) * times; if (t >= all) return 0.7; return round ? 0.3 + 0.4 * (at % 1) : toil(at);
}
/** Three blows on a trunk: which one this is, how far through it, and null between them. */
export function blowsAt(k: number, times = 3): { n: number; k: number } { const t = Math.min(0.9999, Math.max(0, k)) * times; return { n: Math.floor(t), k: t % 1 }; }

/** What the hand does for what it says you can do. The first that fits counts. */
const WORDS: [RegExp, Deed, ItemId?][] = [
  [/^fill .*bottles? (at the tap|from the tank)/, 'fill', 'bottle'], [/^fill (a bottle|your bottle|\d+ bottles)/, 'dip', 'bottle'], [/^fill your can/, 'fill', 'gascan'], [/^drink\b/, 'sip'], [/^pour/, 'pour', 'gas'], [/^hook a tank/, 'put', 'propaneTank'], [/^unhook/, 'take', 'propaneTank'], [/^pull the cord/, 'cord'], [/^put a branch on/, 'put', 'branch'],
  [/^gather branches/, 'yank'], [/^pull plant fiber/, 'yank'], [/^pick berries/, 'pluck'], [/^cut it up/, 'chop'], [/^help/, 'help'], [/^water\b/, 'pour', 'water'], [/^plant\b/, 'sow'], [/^pick the/, 'yank'],
  [/^open the door/, 'push'], [/^shut the door/, 'pull'], [/^(turn|unlock|lock|fit|loosen|tighten)\b/, 'turn'], [/^flush|^switch|^talk|^ask|^sleep|^save|^get in|^cast|^change|^tell/, 'press'], [/^(lift the lid|look in the tank|open the hood|raise)/, 'lift'], [/^(put the lid|shut the hood|push|shut)/, 'push'],
  [/^(open|pull|swing|drop)/, 'pull'], [/^(put|lay|set|give|hang)/, 'put'], [/^(take|pick|lift|grab|roll)/, 'take'],
];
/** `say`: as it stands in the hint, with or without the key before it. */
export function deedFor(say: string): { how: Deed; item?: ItemId } {
  const s = say.replace(/^.*?\bto (?=[a-z])/, ''), one = WORDS.find(([w]) => w.test(s)) ?? WORDS.find(([w]) => w.test(say));
  return one ? { how: one[1], ...(one[2] ? { item: one[2] } : {}) } : { how: 'press' };
}

/** What there is more of than before, or else what there is less of: that is what is in the hand. */
export function changed(before: { id: ItemId; n: number }[], after: { id: ItemId; n: number }[]): ItemId | undefined {
  const sum = (all: { id: ItemId; n: number }[]) => { const m = new Map<ItemId, number>(); for (const { id, n } of all) m.set(id, (m.get(id) ?? 0) + n); return m; }, a = sum(before), b = sum(after);
  return [...b].find(([id, n]) => n > (a.get(id) ?? 0))?.[0] ?? [...a].find(([id, n]) => n > (b.get(id) ?? 0))?.[0];
}
