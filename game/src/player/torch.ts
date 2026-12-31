/** Your flashlight. Pure rules, no drawing: which way it points, how bright it is, and when it is out. */
export type V = { x: number; y: number; z: number };
/** How bright, how far it reaches (m), half its width (radians), how soft the edge is, and how quickly it thins out. */
export const BEAM = { bright: 48, far: 70, wide: 0.5, soft: 0.9, thins: 1.2, color: '#fff1d6' };
/** In front of the gun, to the left and below your eye (m), so the gun in your hands is not lit from behind. */
const FORE = 0.75, SIDE = 0.16, LOW = 0.14;
/** How quickly it comes after your eyes (1/s), and what is nearer than this (m) it is turned down for. */
const QUICK = 16;
/** What it lights this far off (m) is as bright as it gets. */
export const GLARE = 9;

/** How far in front of your eye it is held: never through the wall. `gap`: how far off the thing you look at is. */
const foreAt = (gap: number) => Math.min(FORE, Math.max(0.05, gap - 0.4));
/** Turned down for what is close, so a wall in your face is as bright as a tree at the end of the garden, and not white. */
export const softer = (gap: number) => Math.min(1, (Math.max(0.3, gap - foreAt(gap)) / GLARE) ** BEAM.thins);
/** And down again for a wall in your face, or paint loses its color and you cannot read the words over it. */
export const calmer = (gap: number) => { const k = Math.min(1, Math.max(0, (gap - 1) / 5)); return 0.34 + 0.66 * k * k * (3 - 2 * k); };
/** Half its width (radians): wider up close, or it is a spot the size of a plate. */
export const wideFor = (gap: number) => BEAM.wide + 0.5 * Math.max(0, 1 - gap / 4) ** 2;

export class Torch {
  on = false;
  /** Which way it points, one metre long. */
  readonly way: V = { x: 0, y: 0, z: -1 };
  readonly at: V = { x: 0, y: 0, z: 0 };
  private level = 0; private fresh = true;
  flick() { this.on = !this.on; this.fresh = this.on; }
  /** How bright it is now. `free`: your hands and eyes are your own: not in a truck, asleep, down or in the menu. */
  update(dt: number, eye: V, ahead: V, gap: number, free: boolean): number {
    if (!this.on || !free) { this.level = 0; this.fresh = true; return 0; }
    const w = this.way, k = this.fresh || w.x * ahead.x + w.y * ahead.y + w.z * ahead.z < 0 ? 1 : 1 - Math.exp(-dt * QUICK), want = softer(gap) * calmer(gap);
    w.x += (ahead.x - w.x) * k; w.y += (ahead.y - w.y) * k; w.z += (ahead.z - w.z) * k;
    const n = Math.hypot(w.x, w.y, w.z); if (n < 0.2) Object.assign(w, ahead); else { w.x /= n; w.y /= n; w.z /= n; }
    this.level += (want - this.level) * (this.fresh ? 1 : 1 - Math.exp(-dt * 9)); this.fresh = false;
    const flat = Math.hypot(ahead.x, ahead.z) || 1, fore = foreAt(gap);
    this.at.x = eye.x + ahead.x * fore + (ahead.z / flat) * SIDE; this.at.y = eye.y + ahead.y * fore - LOW; this.at.z = eye.z + ahead.z * fore - (ahead.x / flat) * SIDE;
    return BEAM.bright * this.level;
  }
}
