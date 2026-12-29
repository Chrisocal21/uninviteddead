/**
 * The view from behind the truck. From Chris's Project Baja (`DriveWorld.jsx`): it swings round the truck and never through it, pulls back and widens with speed, shakes with a hard knock,
 * stays over the ground, and drifts back behind you when you leave the mouse alone. Not from there: it comes in close when a wall is in the way. Pure rules.
 */
type Vec = { x: number; y: number; z: number };
export const REST = 0.28, NEAR = 5, FAR = 16, WIDE = 60;
/** Where on the truck it looks, and how near it may come when something is in the way (m). */
const AIM = 1.35, LEAST = 2.6, IDLE = 2.5;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v)), turnOf = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
/** Degrees: wider the faster you go. */
export const wideAt = (speed: number) => WIDE + clamp(Math.abs(speed) - 8, 0, 34) * 0.4;

export class Outside {
  /** Round it from behind, and up from level (radians); how far back (m). */
  yaw = 0; pitch = REST; back = 8;
  readonly eye: Vec = { x: 0, y: 0, z: 0 };
  private round = 0; private out = 0; private up = 0; private set = false; private idle = 0; private shake = 0; private free = 1;
  /** Straight behind it again, there at once. */
  reset() { this.yaw = 0; this.pitch = REST; this.set = false; this.idle = 0; this.shake = 0; this.free = 1; }
  look(dx: number, dy: number) { this.yaw = turnOf(this.yaw - dx); this.pitch = clamp(this.pitch + dy, -0.1, 1.3); this.idle = 0; }
  zoom(way: number) { this.back = clamp(this.back * (1 + way * 0.12), NEAR, FAR); }
  knock(speed: number) { this.shake = Math.min(1, Math.max(this.shake, speed / 11)); }

  /** `open`: how much of the way from the truck to there is clear, 0 to 1. Where it is now, and what it looks at. */
  update(dt: number, at: Vec & { yaw: number; speed: number }, heightAt: (x: number, z: number) => number, open: (from: Vec, to: Vec) => number, rnd = Math.random): { eye: Vec; aim: Vec } {
    if ((this.idle += dt) > IDLE) { const k = Math.min(1, dt * 2.5); this.yaw -= this.yaw * k; this.pitch += (REST - this.pitch) * k; }
    const angle = at.yaw + Math.PI + this.yaw, d = this.back + Math.min(4, Math.abs(at.speed) * 0.1), flat = d * Math.cos(this.pitch), k = this.set ? 1 - Math.exp(-dt * 10) : 1;
    this.round = this.set ? this.round + turnOf(angle - this.round) * k : angle; this.out += (flat - this.out) * k;
    const high = Math.max(at.y + 1.4 + Math.sin(this.pitch) * d, heightAt(at.x + Math.sin(angle) * flat, at.z + Math.cos(angle) * flat) + 1); this.up = this.set ? this.up + (high - this.up) * k : high; this.set = true;
    const aim = { x: at.x, y: at.y + AIM, z: at.z }, want = { x: at.x + Math.sin(this.round) * this.out, y: this.up, z: at.z + Math.cos(this.round) * this.out };
    want.y = Math.max(want.y, heightAt(want.x, want.z) + 0.8);
    // in at once when something is in the way, and out again gently
    const from = { ...aim, y: at.y + 1.9 }, far = Math.hypot(want.x - from.x, want.y - from.y, want.z - from.z) || 1, clear = Math.max(LEAST / far, open(from, want)); this.free = clear < this.free ? clear : this.free + (clear - this.free) * (1 - Math.exp(-dt * 3));
    const e = this.eye, f = Math.min(1, this.free); e.x = from.x + (want.x - from.x) * f; e.y = from.y + (want.y - from.y) * f; e.z = from.z + (want.z - from.z) * f;
    if (this.shake > 0.01) { const s = this.shake * 0.28; e.x += (rnd() - 0.5) * s; e.y += (rnd() - 0.5) * s; e.z += (rnd() - 0.5) * s; this.shake *= Math.max(0, 1 - dt * 5); }
    return { eye: e, aim };
  }
}
