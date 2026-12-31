/**
 * How a gun is held from the hip. In all of it the barrel points at the dot in the middle of the view: you steer your hands with your eyes, and a click never waits for the gun.
 * Relaxed: nothing about, in one hand, a bit low and loose. Ready: something is in sight, so it comes up and in, and the other hand comes to it. At your eye is in `viewmodel.ts`. At a run it is down at your side. Pure rules, no drawing.
 */
import type { Vec } from './cast';
import type { GunId } from './rules';

type At = readonly [number, number, number];
/** Where each gun is held: right, up and back from your eye (m). Never in front of the dot. */
export const RELAXED_AT: Record<GunId, At> = { pistol: [0.128, -0.166, -0.42], shotgun: [0.15, -0.195, -0.37], pump: [0.155, -0.213, -0.39], rifle: [0.15, -0.206, -0.4] };
export const READY_AT: Record<GunId, At> = { pistol: [0.076, -0.122, -0.43], shotgun: [0.112, -0.136, -0.37], pump: [0.116, -0.148, -0.39], rifle: [0.112, -0.142, -0.4] };
/** `firm`: 0 relaxed, 1 ready. */
export const heldAt = (gun: GunId, firm: number): [number, number, number] => RELAXED_AT[gun].map((v, i) => v + (READY_AT[gun][i] - v) * firm) as [number, number, number];
/** How much of a hand you see at a run, 0 to 1, for each time it comes forward: most of the time nothing, and now and then a glimpse. `stepped`: the phase of your steps, one round for two of them (radians). */
export function glimpse(stepped: number): { right: number; left: number } { const n = (v: number) => ((Math.floor(v / (2 * Math.PI)) % 5) + 5) % 5; return { right: n(stepped - Math.PI / 2) === 1 ? 1 : 0, left: n(stepped + Math.PI / 2) === 4 ? 1 : 0 }; }
/** How high the barrel runs over each gun's own middle (m, true size). */
export const BARREL: Record<GunId, number> = { pistol: 0.0445, shotgun: 0.046, pump: 0.046, rifle: 0.044 };
/** This far off the line of the barrel meets the dot (m). */
export const MEETS = 10;
/** How a gun at this place has to be turned so that its barrel, `high` over its middle, points at the dot (radians: up, and in to the left). */
export function pointed(x: number, y: number, z: number, high: number, meets = MEETS): { pitch: number; yaw: number } {
  let pitch = 0, yaw = 0;
  for (let i = 0; i < 4; i++) { const dy = -(y + high * Math.cos(pitch)), dz = -meets - (z + high * Math.sin(pitch)); yaw = Math.asin(x / Math.hypot(x, dy, dz)); pitch = Math.atan2(dy, -dz); }
  return { pitch, yaw };
}

/** How far off something in sight makes you ready (m). Chris, Dec 30, 2026: "Let's start with 30." */
export const NOTICED = 30;
/** Something as small as a rabbit you only make out this near, and by night, without a light on it, anything (m). */
export const SMALL = 12, DARK = 15;
/** Once you have seen it, it may go this much further (m), and for this long after you last saw it or fired you stay ready for it (s). */
export const FURTHER = 4, STAYS = 3;
/** How often you look round (s), and how many of those that are near are looked at each time. */
const LOOKS = 0.12, MOST = 8;
/** `mid`: another spot of it, for when the first is hidden. */
export type Sight = Vec & { mid?: Vec; small?: boolean };
export type Eyes = { eye: Vec; /** One metre long. */ ahead: Vec; /** Half as wide as what you see, side to side (radians). */ half: number; night: boolean; /** A light falls on it. */ lit(at: Vec): boolean; /** Nothing solid in between. */ open(from: Vec, to: Vec): boolean };
const off = (a: Vec, b: Vec) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
/** Is it on the screen, near enough, and really to be seen? `already`: you had seen it before. */
export function inView(s: Sight, e: Eyes, already = false): boolean {
  const d = off(s, e.eye), far = Math.min(s.small ? SMALL : NOTICED, e.night && !e.lit(s) ? DARK : NOTICED) + (already ? FURTHER : 0); if (d > far || d < 1e-6) return false;
  if (((s.x - e.eye.x) * e.ahead.x + (s.y - e.eye.y) * e.ahead.y + (s.z - e.eye.z) * e.ahead.z) / d < Math.cos(e.half)) return false;
  return e.open(e.eye, s) || (!!s.mid && e.open(e.eye, s.mid));
}
export class Wary {
  /** Is something there? */
  on = false; private left = 0; private wait = 0;
  /** `fires`: a shot, just now. `all`: whatever there is to be wary of. */
  update(dt: number, fires: boolean, all: () => readonly Sight[], eyes: () => Eyes): boolean {
    this.left = Math.max(0, this.left - dt); if (fires) this.left = STAYS;
    if ((this.wait -= dt) <= 0) { this.wait = LOOKS; const e = eyes(), near = all().filter((s) => off(s, e.eye) < NOTICED + FURTHER).sort((a, b) => off(a, e.eye) - off(b, e.eye)).slice(0, MOST); if (near.some((s) => inView(s, e, this.on))) this.left = STAYS; }
    return (this.on = this.left > 0);
  }
}
/** What is drawn in the middle of the view: the dot alone, or with the four lines that say how far a shot can stray. The lines belong to a gun that points there (`points`: how far it does, 0 to 1). Over a fire or a door the dot is enough, unless something is about. */
export const withLines = (gun: boolean, points: number, wary: boolean, /** There is something here you can do. */ use: boolean): boolean => gun && points > 0.6 && (wary || !use);
