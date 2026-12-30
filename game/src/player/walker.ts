/**
 * Walking. The speeds, jump, crouch and "slide along the shore" rule come from Least Concern's player/controller.ts, on top of
 * Island Survival by Alexander Angelov (MIT, licenses/island-survival-LICENSE.txt), rewritten to stand on the land's own height
 * instead of a physics world. Buildings are simple solid shapes for now; Rapier joins when you can go inside or build.
 */
export type Ground = {
  /** `feet`: how high yours are now, where there is one floor over another. */
  heightAt(x: number, z: number, feet?: number): number;
  waterDepthAt(x: number, z: number): number;
  trunksNear(x: number, z: number, r: number): { x: number; z: number; r: number; /** How high its top is, if you could stand on it. */ top?: number }[];
  inside(x: number, z: number, margin?: number): boolean;
  /** If a body of radius `r` here is in a wall, the nearest place outside it. */
  wallPush?(x: number, z: number, r: number, feet?: number): { x: number; z: number } | null;
  /** How high the ceiling is over feet this high, or Infinity. */
  roofAt?(x: number, z: number, feet: number): number;
  /** The highest top of anything you can climb here that is no higher than `most`, or -Infinity. */
  topAt?(x: number, z: number, most: number): number;
};
/** What the player wants: forward and strafe from -1 to 1. */
export type Wish = { forward: number; strafe: number; run: boolean; crouch: boolean; jump: boolean; crawl?: boolean; /** -1 left to 1 right. */ lean?: number; /** Slower than usual, 0 to 1: a gun at your eye. */ slow?: number };

export const WALK = 4.4, RUN = 7.2, JUMP = 6.8, GRAVITY = -18, EYE = 1.67;
const CROUCH_SPEED = 0.5, CROUCH_DROP = 0.45, CROUCH_RATE = 6, CRAWL_SPEED = 0.24, CRAWL_DROP = 0.82, CRAWL_RATE = 2.6;
/** How much room each way of standing needs over the feet (m). */
const ROOM = { stand: 1.8, crouch: 1.35 };
/** The lowest and highest thing you climb, how far ahead you reach for it, and how thick it can be and still be gone over in one go (m). */
export const LOW = 0.45, HIGH = 2.25;
const ARM = 1, THIN = 0.95;
export const BODY = 0.35;
/** From the feet to the top of the head (m). */
const HEAD = 1.8;
/** Water deeper than this stops you: bridges, not swimming, get you across. */
export const DEEP = 1.1;
/** Steepest climb (rise over run): about 48 degrees. */
export const STEEP = 1.1;
/** How far from the edge of the square mile you are turned back (m). */
export const EDGE = 12;
/** Ground falling away by less than this in one step keeps your feet on it. */
const SNAP = 0.3;
/** Longest single step of the simulation (s). */
const TICK = 1 / 60;
/** Rocks and logs no higher than this over the ground are stepped over, and those no higher than your knee are stepped on to, also up a slope, where the top is `REACH` over your feet at most (m). */
const STEP = 0.35, KNEE = 0.52, REACH = 0.85;
/** Slope is measured over this distance (m), so one rough spot is not a wall. */
const PROBE = 0.6;

export class Walker {
  x = 0; y = 0; z = 0; // the feet
  yaw = 0; pitch = 0;
  grounded = true;
  /** Ground covered in the last update, in metres per second. */
  speed = 0;
  running = false;
  crouched = 0; // 0 standing, 1 fully down
  prone = 0; // and 1 lying down
  lean = 0; // -1 left to 1 right
  private climb: { t: number; long: number; x0: number; y0: number; z0: number; x1: number; z1: number; top: number } | null = null;
  private vy = 0;
  private rise = 0; // a step up the eyes have not caught up with yet (m)
  private jumpHeld = false;

  constructor(private ground: Ground) {}

  place(x: number, z: number, yaw: number, pitch = 0) {
    this.x = x; this.z = z; this.y = this.ground.heightAt(x, z);
    this.yaw = yaw; this.pitch = pitch; this.vy = 0; this.rise = 0; this.grounded = true; this.climb = null; this.lean = 0;
  }

  /** 0 to 1 through a climb, or null. */
  get climbing(): number | null { return this.climb && this.climb.t / this.climb.long; }

  look(dx: number, dy: number) {
    this.yaw -= dx;
    this.pitch = Math.max(-1.5, Math.min(1.5, this.pitch - dy));
  }

  get eyeY() {
    return this.y + EYE - this.rise - CROUCH_DROP * this.crouched - CRAWL_DROP * this.prone;
  }

  /** May the feet go from here to (x, z)? You can always walk out of trouble: to shallower water, or back inside the edge. */
  private open(x: number, z: number): boolean {
    const g = this.ground;
    if (!g.inside(x, z, EDGE) && Math.max(Math.abs(x), Math.abs(z)) > Math.max(Math.abs(this.x), Math.abs(this.z))) return false;
    const deep = g.waterDepthAt(x, z);
    if (deep > DEEP && deep >= g.waterDepthAt(this.x, this.z)) return false;
    const d = Math.hypot(x - this.x, z - this.z);
    if (d < 1e-9) return true;
    const ux = (x - this.x) / d, uz = (z - this.z) / d;
    const rise = g.heightAt(this.x + ux * PROBE, this.z + uz * PROBE, this.y) - g.heightAt(this.x, this.z, this.y);
    // steep ground stops a climb, and cannot be jumped up either
    return rise <= STEEP * PROBE;
  }

  update(dt: number, wish: Wish) {
    const x0 = this.x, z0 = this.z, whole = Math.min(dt, 0.25), steps = Math.max(1, Math.ceil(whole / TICK - 1e-6));
    for (let i = 0; i < steps; i++) this.step(whole / steps, wish);
    this.speed = whole > 0 ? Math.hypot(this.x - x0, this.z - z0) / whole : 0;
  }

  /**
   * What there is to climb straight ahead: how high, and where you end up. Over it if it is thin and the far side is free, else on top.
   */
  ledge(): { top: number; x: number; z: number; over: boolean } | null {
    const g = this.ground, ux = -Math.sin(this.yaw), uz = -Math.cos(this.yaw), at = (d: number) => ({ x: this.x + ux * d, z: this.z + uz * d });
    const topAt = (d: number) => { const p = at(d); let y = g.topAt?.(p.x, p.z, Infinity) ?? -Infinity; for (const t of g.trunksNear(p.x, p.z, 0)) if (t.top !== undefined) y = Math.max(y, t.top); return y; };
    let from = 0;
    for (let d = BODY; d <= ARM; d += 0.08) if (topAt(d) - this.y > LOW) { from = d; break; }
    if (!from) return null;
    let top = topAt(from + 0.05), to = from;
    top = Math.max(top, topAt(from));
    while (to - from <= THIN && topAt(to) > top - LOW) { top = Math.max(top, topAt(to)); to += 0.08; }
    if (top - this.y > HIGH) return null;
    const free = (d: number, feet: number) => { const p = at(d); return g.inside(p.x, p.z, EDGE) && g.waterDepthAt(p.x, p.z) <= DEEP && !g.wallPush?.(p.x, p.z, BODY, feet) && (g.roofAt?.(p.x, p.z, feet) ?? Infinity) - feet >= ROOM.crouch && !g.trunksNear(p.x, p.z, BODY).some((t) => (t.top ?? Infinity) > feet + 0.05); };
    if (to - from <= THIN && free(to + BODY, this.y) && g.heightAt(at(to + BODY).x, at(to + BODY).z, this.y) < top) return { top, ...at(to + BODY), over: true };
    const on = from + BODY;
    return topAt(on) > top - 0.05 && free(on, top) ? { top, ...at(on), over: false } : null;
  }

  private step(dt: number, wish: Wish) {
    const x0 = this.x, z0 = this.z;
    const g = this.ground, len = Math.hypot(wish.forward, wish.strafe);
    if (this.climb) { // up first, then across
      const c = this.climb, k = Math.min(1, (c.t += dt) / c.long), ease = (v: number) => v * v * (3 - 2 * v), up = ease(Math.min(1, k / 0.65)), on = ease(Math.max(0, (k - 0.35) / 0.65));
      this.x = c.x0 + (c.x1 - c.x0) * on; this.z = c.z0 + (c.z1 - c.z0) * on; this.y = c.y0 + (c.top + 0.02 - c.y0) * up;
      this.running = this.grounded = false; this.lean *= Math.exp(-dt * 12); this.prone = Math.max(0, this.prone - CRAWL_RATE * dt); this.vy = 0;
      if (k >= 1) this.climb = null;
      return;
    }
    if (wish.jump && (!this.jumpHeld || !this.grounded) && this.vy < 4.5) { // from the ground, or caught in a jump
      const l = this.ledge();
      if (l) { this.jumpHeld = true; this.climb = { t: 0, long: 0.32 + 0.3 * Math.max(0, l.top - this.y), x0: this.x, y0: this.y, z0: this.z, x1: l.x, z1: l.z, top: l.top }; return; }
    }
    const room = g.roofAt ? g.roofAt(this.x, this.z, this.y) - this.y : Infinity, flat = this.grounded && (wish.crawl || room < ROOM.crouch), low = wish.crouch || flat || room < ROOM.stand;
    this.running = wish.run && !low && len > 0;
    this.prone = flat ? Math.min(1, this.prone + CRAWL_RATE * dt) : Math.max(0, this.prone - CRAWL_RATE * dt);
    this.lean += ((this.grounded && !this.running ? (wish.lean ?? 0) * (1 - 0.6 * this.prone) : 0) - this.lean) * (1 - Math.exp(-dt * 11));
    this.crouched = low ? Math.min(1, this.crouched + CROUCH_RATE * dt) : Math.max(0, this.crouched - CROUCH_RATE * dt);
    if (len > 0) {
      const wade = 1 - 0.55 * Math.min(1, g.waterDepthAt(this.x, this.z) / DEEP);
      const move = ((this.running ? RUN : WALK) * (low ? CROUCH_SPEED + (CRAWL_SPEED - CROUCH_SPEED) * this.prone : 1) * (1 - 0.4 * (wish.slow ?? 0)) * wade * dt) / Math.max(1, len);
      const s = Math.sin(this.yaw), c = Math.cos(this.yaw);
      const dx = (wish.strafe * c - wish.forward * s) * move, dz = (-wish.strafe * s - wish.forward * c) * move;
      const ox = this.x, oz = this.z;
      // blocked: slide along whichever way is open
      if (this.open(this.x + dx, this.z + dz)) { this.x += dx; this.z += dz; }
      else if (Math.abs(dx) > 1e-9 && this.open(this.x + dx, this.z)) this.x += dx;
      else if (Math.abs(dz) > 1e-9 && this.open(this.x, this.z + dz)) this.z += dz;
      this.pushOut(ox, oz);
    }
    if (!wish.jump) this.jumpHeld = false;
    if (wish.jump && this.grounded && !this.jumpHeld) { this.vy = JUMP; this.grounded = false; this.jumpHeld = true; }
    const floor = Math.max(g.heightAt(this.x, this.z, this.y), this.perch(), g.topAt?.(this.x, this.z, this.y) ?? -Infinity);
    this.rise *= Math.exp(-dt * 11);
    if (this.grounded && this.y - floor < SNAP) { const up = floor - this.y; if (up > 0.04 + STEEP * Math.hypot(this.x - x0, this.z - z0)) this.rise = Math.min(REACH, this.rise + up); this.y = floor; this.vy = 0; return; } // steeper than any slope: a stair, a curb or a log
    this.grounded = false;
    this.vy += GRAVITY * dt;
    this.y += this.vy * dt;
    if (this.vy > 0 && g.roofAt) { const most = g.roofAt(this.x, this.z, this.y) - HEAD; if (this.y > most) { this.y = Math.max(floor, most); this.vy = 0; } }
    if (this.y <= floor) { this.y = floor; this.vy = 0; this.grounded = true; }
  }

  /** Can you step on to this log or boulder from where you stand? */
  private low(t: { x: number; z: number; top?: number }): boolean {
    const top = t.top ?? Infinity; return this.grounded && (top <= this.y + KNEE || (top <= this.y + REACH && top - this.ground.heightAt(t.x, t.z) <= KNEE));
  }

  /** The top of the log or boulder under your feet, or -Infinity. */
  private perch(): number {
    let y = -Infinity;
    for (const t of this.ground.trunksNear(this.x, this.z, 0)) if (t.top !== undefined && t.top > y && (t.top <= this.y + 0.05 || (this.low(t) && t.top - this.ground.heightAt(t.x, t.z) > STEP))) y = t.top;
    return y;
  }

  /**
   * Step out of any trunk, then of any wall. Trunks and boulders are round posts, unless you are over them or they are low
   * enough to step across. If there is nowhere to stand (a gap too narrow for you), you stay at (ox, oz).
   */
  private pushOut(ox: number, oz: number) {
    const g = this.ground, blocks = (t: { x: number; z: number; r: number; top?: number }) => {
      const top = t.top ?? Infinity;
      return top > this.y + 0.05 && !this.low(t) && top - g.heightAt(t.x, t.z) > STEP && Math.hypot(this.x - t.x, this.z - t.z) < t.r + BODY - 1e-3;
    };
    for (let turn = 0; turn < 3; turn++) {
      let hit = false;
      for (const t of g.trunksNear(this.x, this.z, BODY)) {
        if (!blocks(t)) continue;
        const dx = this.x - t.x, dz = this.z - t.z, d = Math.hypot(dx, dz), need = t.r + BODY;
        this.x = d > 1e-6 ? t.x + (dx / d) * need : t.x + need; this.z = d > 1e-6 ? t.z + (dz / d) * need : t.z; hit = true;
      }
      const out = g.wallPush?.(this.x, this.z, BODY, this.y);
      if (out) { this.x = out.x; this.z = out.z; hit = true; }
      if (!hit) break;
    }
    const wedged = g.trunksNear(this.x, this.z, BODY).some(blocks) || g.wallPush?.(this.x, this.z, BODY, this.y);
    const drowned = g.waterDepthAt(this.x, this.z) > DEEP && g.waterDepthAt(ox, oz) <= DEEP;
    if (drowned || !g.inside(this.x, this.z, EDGE) || wedged) {
      const x = this.x, z = this.z; // but never held in a place that was no better
      this.x = ox; this.z = oz;
      if (!drowned && (g.trunksNear(ox, oz, BODY).some(blocks) || g.wallPush?.(ox, oz, BODY, this.y))) { this.x = x; this.z = z; }
    }
  }
}
