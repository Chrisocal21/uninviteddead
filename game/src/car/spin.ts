/**
 * Wheels that break loose. From Chris's Project Baja (`wheelSpin.js`, his physics milestone 4), with its numbers. Every wheel has its own speed over the ground: while the tire holds it is the
 * truck's. Asked for more than the tire can hold, by the engine or a brake, it spins or locks, gives only sliding friction, and grips again when it is back at the truck's speed. Pure rules.
 */
export const SPIN = { /** What it takes to turn a wheel, front and back (kg m²). */ front: 1.3, rear: 2.6, slide: 0.85, peak: 0.15, floor: 3, /** The share of the engine's push that counts toward breaking a tire loose. */ bite: 0.75, margin: 1.05, corner: 0.7, lockMin: 1.5, /** How far it can run ahead of the ground (m/s). */ most: 8, /** How much spinning costs in sideways grip. */ along: 0.35 };
export type Wheel = { /** How fast the tread moves (m/s). */ u: number; state: '' | 'spin' | 'lock'; /** The ground's speed under it, and whether it touches. */ over: number; down: boolean };
export const newWheel = (): Wheel => ({ u: 0, state: '', over: 0, down: true });
const toward0 = (u: number, d: number) => (Math.abs(u) <= d ? 0 : u - Math.sign(u) * d), gain = (r: number, front: boolean) => (r * r) / (front ? SPIN.front : SPIN.rear);

/** 0 to 1: how hard one is spinning or sliding locked. */
export const looseness = (w: Wheel) => (w.down && w.state ? Math.min(1, Math.abs(w.u - w.over) / 6) : 0);
/** Nothing under it: the engine spins it up, a brake stops it, else it slows by itself. */
export function airborne(w: Wheel, o: { drive: number; brake: number; r: number; front: boolean; most: number; dt: number }) {
  const k = gain(o.r, o.front); let u = Math.max(-o.most, Math.min(o.most, w.u + o.drive * k * o.dt));
  if (o.brake > 0) u = toward0(u, o.brake * k * o.dt); else if (!o.drive) u *= 1 - 0.15 * o.dt;
  w.u = u; w.state = ''; w.down = false;
}
/** `along`, `side`: the ground's speed under it. `cap`: all the tire can hold, `room`: what turning leaves of it. `grip`: the forces while it holds. Gives the forces it really has (N). */
export function onGround(w: Wheel, o: { along: number; side: number; cap: number; room: number; grip: { x: number; y: number }; drive: number; brake: number; r: number; front: boolean; dt: number }): { x: number; y: number } {
  const { along: v, side, cap, room, grip, drive, brake, dt } = o, push = drive * SPIN.bite;
  w.down = true; w.over = v;
  if (!w.state) {
    const spins = Math.abs(push) - brake > Math.max(room, SPIN.corner * cap) * SPIN.margin, locks = brake - Math.abs(push) > cap && Math.abs(v) > SPIN.lockMin;
    if (!spins && !locks) { w.u = v; return grip; }
    w.state = spins ? 'spin' : 'lock'; w.u = v;
  }
  const s = w.u - v, k = gain(o.r, o.front), much = Math.min(1, Math.abs(s) / (SPIN.peak * Math.max(Math.abs(v), SPIN.floor))), F = SPIN.slide * cap, mag = Math.hypot(Math.abs(w.u) > Math.abs(v) ? SPIN.along * s : s, side) || 1;
  const x = grip.x + ((F * s) / (Math.hypot(s, side) || 1) - grip.x) * much, y = grip.y + ((F * -side) / mag - grip.y) * much;
  let u = w.u + (push - x) * k * dt; if (brake > 0) u = toward0(u, brake * k * dt); // a brake never turns it backwards
  u = Math.max(Math.min(v, 0) - SPIN.most, Math.min(Math.max(v, 0) + SPIN.most, u));
  if ((Math.abs(push) <= room && brake <= cap && ((s !== 0 && Math.sign(u - v) !== Math.sign(s)) || Math.abs(u - v) < 0.4)) || (brake > 0 && Math.abs(v) < 0.5)) { w.u = v; w.state = ''; return grip; }
  w.u = u; w.state = Math.abs(u) < Math.abs(v) ? 'lock' : 'spin';
  return { x, y };
}
