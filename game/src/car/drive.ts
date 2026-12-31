/**
 * How the El Cajon drives, with nothing about how it looks. From Chris's Project Baja (`rigid.js`, `suspension.js`, `drivetrain.js`, `handling.js`): the engine's pull by its revs and gears,
 * a spring at every wheel, tires that hold only so much before they slide, wheels that spin or lock (`spin.ts`), and the help catching a slide. Not from there: it leans but never rolls over. What stops it (walls, trunks,
 * deep water, steep ground) is from Open Most Days (`farm/car.ts`).
 */
import { BODY, DEEP, EDGE, type Ground } from '../player/walker';
import { SIZE, onCar, sits, type Pose, type Sits } from './car';
import { airborne, looseness, newWheel, onGround } from './spin';

/** Everything it weighs is in kilograms, and forces are in newtons. */
export const TRUCK = {
  mass: 1650, /** The middle of the weight: how far ahead of the middle, and how high (m). */ ahead: 0.35, high: 0.6,
  /** How hard it pulls away in first (m/s each second), its top speed, and its fastest backward (m/s). */ pull: 5.2, top: 27, reverse: 6,
  brake: 9, /** The most the front wheels turn (radians), and how far a spring gives and hangs (m). */ lock: 0.58, give: 0.14, droop: 0.14, spring: 45000, damp: 5400, roll: 15000,
};
const E = { idle: 650, red: 4800, gears: [2.6, 1.55, 1], shift: 0.22, curve: [[600, 0.6], [1500, 0.9], [2600, 1], [3600, 0.93], [4800, 0.7], [5400, 0.2]] };
/** What is under a wheel: how well it holds, how much it drags, and how loose it is. Grip and drag are Baja's. */
export type Under = { grip: number; drag: number; loose: number };
export const UNDER = { road: { grip: 0.95, drag: 0.013, loose: 0 }, gravel: { grip: 0.6, drag: 0.03, loose: 0.6 }, grass: { grip: 0.62, drag: 0.055, loose: 0.7 }, wet: { grip: 0.42, drag: 0.12, loose: 1 } } as const satisfies Record<string, Under>;
/** Slower than this you can climb out (m/s). It drives through water this deep and no deeper, and up or along ground this steep. */
export const STOPPED = 0.6, FORD = 0.45, STEEP = 0.6;
/** This long on the gas and going nowhere, it is stuck (s). */
export const STUCK = 2.5;
const G = 9.81, LONG = SIZE.frontAxle - SIZE.rearAxle, TICK = 1 / 120, clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
/** Front left, front right, back left, back right: how far to the left and ahead. */
const WHEELS = [[SIZE.wheelX, SIZE.frontAxle], [-SIZE.wheelX, SIZE.frontAxle], [SIZE.wheelX, SIZE.rearAxle], [-SIZE.wheelX, SIZE.rearAxle]] as const;
/** What bumps into things: five circles down its length. */
const ROUND = 0.95, ALONG = [-1.82, -0.91, 0, 0.91, 1.82];

/** How much of its best the engine pulls at these revs. */
export function torque(rpm: number): number {
  const c = E.curve; if (rpm <= c[0][0]) return c[0][1];
  for (let i = 1; i < c.length; i++) if (rpm <= c[i][0]) { const [r0, t0] = c[i - 1], [r1, t1] = c[i]; return t0 + ((t1 - t0) * (rpm - r0)) / (r1 - r0); }
  return 0;
}
/** Revs at this speed in this gear. Top gear is at the red line a little over top speed. */
export const revs = (speed: number, gear: number) => (Math.abs(speed) / (TRUCK.top * 1.03)) * E.red * E.gears[gear - 1];
/** The most the wheels turn at this speed: less the faster you go. */
export const lockAt = (speed: number) => TRUCK.lock / (1 + (Math.abs(speed) / 9) ** 1.6);

export type Pedals = { /** -1 to 1. */ go: number; /** -1 right to 1 left. */ turn: number; /** The hand brake. */ brake: boolean };
export type Hit = { speed: number };
export class Drive {
  /** Forward and to the left (m/s), and how fast it turns (radians a second, left is plus). */
  speed = 0; slide = 0; turn = 0;
  steer = 0; gear = 1; rpm = E.idle;
  /** How far each tread has gone round (m); how far each spring is pushed in (m); 0 to 1, how much the back tires slip. */
  readonly rolled = [0, 0, 0, 0]; readonly wheels = [newWheel(), newWheel(), newWheel(), newWheel()]; /** What each wheel is on. */ readonly unders: Under[] = [UNDER.road, UNDER.road, UNDER.road, UNDER.road]; readonly springs = [0, 0, 0, 0]; slip = 0;
  /** Up toward the nose and up toward the left (radians), and the height under its middle. */
  y: number; pitch: number; lean: number;
  /** The ground most of it is on. */
  under: Under = UNDER.road; /** The hardest knock since this was last read (m/s). */ knocked = 0;
  /** Seconds on the gas and going nowhere, and the last places it drove freely, newest last. */
  strain = 0; private good: Pose[] = [];
  private vy = 0; private vp = 0; private vl = 0; private wait = 0;
  /** `at` is kept up to date as it drives, so the save always has it. `ground` must not have this truck in it. `load`: what it carries (kg). */
  constructor(readonly at: Pose, private ground: Ground, private surface: (x: number, z: number) => Under, private load: () => number = () => 0) { const s = sits(at, (x, z) => ground.heightAt(x, z)); this.y = s.y; this.pitch = Math.atan(s.ahead); this.lean = Math.atan(s.across); }

  get sits(): Sits { return { y: this.y, ahead: Math.tan(this.pitch), across: Math.tan(this.lean) }; }
  get still() { return Math.abs(this.speed) < STOPPED && Math.abs(this.slide) < STOPPED; }
  /** How far down you are standing on the pedals changes nothing with the engine off: then it only rolls. */
  update(dt: number, want: Pedals, engine: boolean) { const whole = Math.min(dt, 0.25), n = Math.max(1, Math.ceil(whole / TICK - 1e-6)); for (let i = 0; i < n; i++) this.step(whole / n, want, engine); this.watch(whole, want, engine); }
  private watch(dt: number, want: Pedals, engine: boolean) {
    const fast = Math.abs(this.speed), last = this.good.at(-1), { at } = this;
    this.strain = engine && want.go && !want.brake && fast < 0.6 ? this.strain + dt : fast > 1.5 ? 0 : this.strain;
    if (fast > 1.5 && Math.hypot(this.pitch, this.lean) < 0.3 && (!last || Math.hypot(at.x - last.x, at.z - last.z) > 4)) { this.good.push({ ...at }); if (this.good.length > 12) this.good.shift(); }
  }
  /** Is this a dry, fairly level place with nothing in it? */
  private fits(p: Pose): boolean { const s = sits(p, (x, z) => this.height(x, z)); return this.clear(p)?.hit === null && Math.hypot(s.ahead, s.across) < 0.35 && [SIZE.back, 0, SIZE.front].every((a) => { const q = onCar(p, 0, a); return this.ground.waterDepthAt(q.x, q.z) < FORD && this.ground.inside(q.x, q.z, EDGE); }); }
  /** Rocks it back to where it last drove freely, or else to the nearest place it fits. False if there is none. */
  free(): boolean {
    const put = (p: Pose) => { Object.assign(this.at, p); const s = sits(p, (x, z) => this.height(x, z)); this.y = s.y; this.pitch = Math.atan(s.ahead); this.lean = Math.atan(s.across); this.springs.fill(0); this.speed = this.slide = this.turn = this.vy = this.vp = this.vl = this.strain = 0; return true; };
    for (let p = this.good.pop(); p; p = this.good.pop()) {
      if (Math.hypot(p.x - this.at.x, p.z - this.at.z) > 2.5 && this.fits(p)) return put(p);
    }
    for (let far = 3; far <= 24; far += 3) for (let i = 0; i < 12; i++) for (let k = 0; k < 4; k++) { const a = (i * Math.PI) / 6, p = { x: this.at.x + Math.sin(a) * far, z: this.at.z + Math.cos(a) * far, yaw: this.at.yaw + (k * Math.PI) / 4 }; if (this.fits(p)) return put(p); }
    return false;
  }
  /** It ran into something soft: it loses this much of its speed. */
  slow(k: number) { this.speed *= 1 - k; this.slide *= 1 - k; }

  private height(x: number, z: number) { return this.ground.heightAt(x, z, this.y + 0.7); }

  private step(dt: number, want: Pedals, engine: boolean) {
    if (!dt) return;
    const { at } = this, T = TRUCK, load = this.load(), M = T.mass + load, sin = Math.sin(at.yaw), cos = Math.cos(at.yaw), a = SIZE.frontAxle - T.ahead, b = T.ahead - SIZE.rearAxle, back = load / M;
    // the springs: what each wheel carries. The load is over the back wheels
    let lift = 0, tip = 0, roll = 0, down = 0; const N = [0, 0, 0, 0], grounds = WHEELS.map(([l, f], i) => {
      const x = at.x + l * cos + f * sin, z = at.z - l * sin + f * cos, h = this.height(x, z), body = this.y + f * Math.sin(this.pitch) + l * Math.sin(this.lean), was = this.springs[i], raw = h - body, now = clamp(raw, -T.droop, T.give);
      const rest = i < 2 ? (T.mass * G * b) / LONG / 2 : (T.mass * G * a) / LONG / 2 + (load * G) / 2, moving = clamp((now - was) / dt, -6, 6);
      if (raw > -T.droop) { N[i] = Math.max(0, rest + T.spring * now + T.damp * (moving > 0 ? 0.6 : 1.4) * moving + (raw > T.give ? 160000 * (raw - T.give) : 0)); down++; }
      this.springs[i] = now; return { x, z };
    });
    for (const [l, r] of [[0, 1], [2, 3]]) if (N[l] && N[r]) { const d = T.roll * (this.springs[l] - this.springs[r]); N[l] = Math.max(0, N[l] + d); N[r] = Math.max(0, N[r] - d); }
    for (const [i, [l, f]] of WHEELS.entries()) { lift += N[i]; tip += N[i] * (f - T.ahead * (1 - back) - SIZE.rearAxle * back); roll += N[i] * l; }

    // the engine and its gears
    const ask = clamp(want.go, -1, 1), braking = ask !== 0 && ask * this.speed < 0 && Math.abs(this.speed) > 0.5;
    this.wait = Math.max(0, this.wait - dt);
    if (this.speed < 0.5) this.gear = 1; else if (!this.wait && this.gear < 3 && revs(this.speed, this.gear) > E.red * 0.86) { this.gear++; this.wait = E.shift; } else if (this.gear > 1 && revs(this.speed, this.gear) < E.red * 0.36) this.gear--;
    const free = braking ? 0 : Math.abs(ask), to = engine ? Math.max(E.idle + 1500 * free * (this.gear === 1 ? 1 : 0), revs(Math.max(Math.abs(this.speed), Math.abs(this.wheels[2].u), Math.abs(this.wheels[3].u)), this.gear)) : 0; // a spinning wheel lets it rev
    this.rpm += (to - this.rpm) * (1 - Math.exp(-dt * 9));
    let drive = 0;
    if (engine && !braking && !this.wait) { if (ask > 0 && this.speed < T.top) drive = T.mass * T.pull * ask * (torque(to) / torque(2600)) * (E.gears[this.gear - 1] / E.gears[0]) * 1.15; if (ask < 0 && this.speed > -T.reverse) drive = T.mass * T.pull * 0.6 * ask; }

    // the front wheels turn at a driver's pace, and help you out of a slide
    const most = lockAt(this.speed), way = clamp(want.turn, -1, 1) * most, drift = Math.abs(this.speed) > 4 ? Math.atan2(this.slide, Math.max(3, Math.abs(this.speed))) * Math.sign(this.speed) : 0, help = clamp((Math.abs(drift) < 0.035 ? 0 : drift - Math.sign(drift) * 0.035) * 0.8, -0.28, 0.28) * (1 - clamp(Math.abs(want.turn) * 1.25, 0, 1));
    const off = clamp(way + help, -T.lock, T.lock) - this.steer, rate = (want.turn ? 1.5 : 2.2) / (1 + Math.abs(this.speed) * 0.025); this.steer += Math.sign(off) * Math.min(Math.abs(off), Math.abs(off) * 9 * dt, rate * dt);

    // the tires: each holds so much, shared between going and turning
    const { speed: v, slide: s, turn: r } = this; let Fx = 0, Fy = 0, spin = 0, slip = 0, drag = 0, loose = 0, grip = 0;
    for (const [i, [l, f]] of WHEELS.entries()) {
      const u = this.surface(grounds[i].x, grounds[i].z); drag += u.drag / 4; loose += u.loose / 4; grip += u.grip / 4; this.unders[i] = u;
      const front = i < 2, w = this.wheels[i], hand = want.brake && !front; this.rolled[i] += w.u * dt;
      if (!N[i]) { airborne(w, { drive: front ? 0 : drive / 2, brake: (braking ? T.brake * M * 0.25 : 0) + (hand ? M * 8 : 0), r: SIZE.wheel, front, most: T.top, dt }); continue; }
      const turned = front ? this.steer : 0, c = Math.cos(turned), n = Math.sin(turned), arm = f - T.ahead, vx = v - r * l, vy = s + r * arm, along = vx * c + vy * n, side = vy * c - vx * n, cap = u.grip * 1.12 * N[i] * (front ? 1 : 1.1);
      // sideways: the more it slides across, the harder it holds, up to all it has. Never more than would stop the slide
      let y = -cap * Math.tanh(side / Math.max(Math.abs(along), 1.2) / ((front ? 0.14 : 0.12) * (0.85 + 0.5 * u.loose))); const stop = (Math.abs(side) * M) / 4 / dt * 0.45; y = clamp(y, -stop, stop);
      const hold = clamp(along / 0.4, -1, 1), locked = hand && w.state !== 'lock';
      let x = (front ? 0 : drive / 2) - hold * ((braking ? (T.brake * M * Math.abs(ask) * (front ? 0.62 : 0.38)) / 2 : 0) + (locked ? cap : 0) + (0.014 + u.drag) * N[i] + (!ask && !front ? 0.035 * N[i] : 0));
      const room = Math.sqrt(Math.max(0, cap * cap - y * y)); if (!front) slip = Math.max(slip, clamp((Math.abs(x) - room) / cap, 0, 1), clamp((Math.abs(Math.atan2(side, Math.max(2, Math.abs(along)))) - 0.12) * 3, 0, 1) * Math.min(1, Math.abs(v) / 5)); x = clamp(x, -room, room);
      ({ x, y } = onGround(w, { along, side, cap, room, grip: { x, y }, drive: front ? 0 : drive / 2, brake: hand ? cap * 1.6 : 0, r: SIZE.wheel, front, dt })); slip = Math.max(slip, looseness(w)); // the hand brake locks the back, and lets the tail go
      const fx = x * c - y * n, fy = x * n + y * c; Fx += fx; Fy += fy; spin += fy * arm - fx * l;
    }
    this.slip += (slip - this.slip) * (1 - Math.exp(-dt * 10)); this.under = { drag, loose, grip };
    const wade = Math.max(0, this.ground.waterDepthAt(at.x, at.z)), hill = down ? 1 : 0;
    const ax = Fx / M - G * Math.sin(this.pitch) * hill - 0.0011 * v * Math.abs(v) - wade * 2.2 * v, ay = Fy / M - G * Math.sin(this.lean) * hill, turnMass = (M * (LONG * LONG + 3.2)) / 12 * 1.9;
    this.speed += (ax + s * r) * dt; this.slide += (ay - v * r) * dt; this.turn += (spin / turnMass) * dt; this.turn *= Math.exp(-dt * (down > 1 ? 0.6 : 0.05));
    // standing still it stays put
    if (!drive && down > 2 && Math.abs(this.speed) < 0.25 && Math.abs(this.slide) < 0.25 && Math.hypot(this.pitch, this.lean) < 0.5 && (want.brake || !engine || !ask)) { this.speed = this.slide = 0; this.turn *= 0.8; }

    // the body on its springs: it squats, dives and leans, and falls when there is nothing under it
    this.vy += (lift / M - G) * dt; this.y += this.vy * dt;
    const stiff = M * 2.1, wide = M * 0.55; this.vp += ((tip + Fx * T.high * 0.75) / stiff - this.vp * 2.2) * dt; this.vl += ((roll + Fy * T.high * 0.75) / wide - this.vl * 2.6) * dt;
    this.pitch = clamp(this.pitch + this.vp * dt, -0.95, 0.95); this.lean = clamp(this.lean + this.vl * dt, -0.95, 0.95);
    const least = this.height(at.x, at.z) - 0.2; if (this.y < least) { if (this.vy < -3) this.knock(-this.vy * 0.5); this.y = least; this.vy = Math.max(0, this.vy); }

    if (!this.speed && !this.slide && Math.abs(this.turn) < 1e-4) return;
    // it turns about the middle of its weight
    const yaw = at.yaw + this.turn * dt, mx = at.x + T.ahead * sin + (v * sin + s * cos) * dt, mz = at.z + T.ahead * cos + (v * cos - s * sin) * dt;
    const next = { x: mx - T.ahead * Math.sin(yaw), z: mz - T.ahead * Math.cos(yaw), yaw }, clear = this.clear(next);
    // something may have been put against it: then it may always drive out
    if ((!clear && this.clear(at)) || (clear && this.barred(clear.pose))) { this.knock(Math.hypot(this.speed, this.slide)); this.speed = this.slide = this.turn = 0; return; }
    if (clear?.hit) { // it loses what went into the wall, and gives a little back
      const { x: px, z: pz } = clear.hit, L = Math.hypot(px, pz) || 1, nx = px / L, nz = pz / L, wx = this.speed * sin + this.slide * cos, wz = this.speed * cos - this.slide * sin, into = wx * nx + wz * nz;
      if (into < 0) { this.knock(-into); const k = into * 1.12, ox = (wx - k * nx) * 0.995, oz = (wz - k * nz) * 0.995; this.speed = ox * sin + oz * cos; this.slide = ox * cos - oz * sin; this.turn += clamp(clear.arm * (nx * cos - nz * sin) * -into * 0.12, -0.5, 0.5); this.turn = clamp(this.turn, -1.5, 1.5); }
    }
    Object.assign(at, clear?.pose ?? next);
  }
  private knock(speed: number) { this.knocked = Math.max(this.knocked, speed); }

  /** Pushed out of any wall or trunk it is in, which way it was pushed and by what part of it, or null if there is no room. */
  private clear(from: Pose): { pose: Pose; hit: { x: number; z: number } | null; arm: number } | null {
    const p = { ...from }, g = this.ground, feet = this.y + 0.3; let arm = 0;
    for (let round = 0; round < 5; round++) {
      let hit = false;
      for (const k of ALONG) {
        const c = onCar(p, 0, k), out = g.wallPush?.(c.x, c.z, ROUND, feet);
        if (out && Math.hypot(out.x - c.x, out.z - c.z) > 1e-6) { p.x += out.x - c.x; p.z += out.z - c.z; hit = true; arm = k; }
        for (const t of g.trunksNear(c.x, c.z, ROUND)) {
          if ((t.top ?? Infinity) < feet) continue; // over it
          const q = onCar(p, 0, k), dx = q.x - t.x, dz = q.z - t.z, d = Math.hypot(dx, dz), need = t.r + ROUND;
          if (d >= need - 1e-6) continue;
          p.x += (d > 1e-6 ? dx / d : 1) * (need - d); p.z += (d > 1e-6 ? dz / d : 0) * (need - d); hit = true; arm = k;
        }
      }
      if (!hit) return { pose: p, hit: round ? { x: p.x - from.x, z: p.z - from.z } : null, arm };
    }
    return null;
  }
  /** Deep water, the edge of the map and ground too steep. It can always go back the way it came. */
  private barred(p: Pose): boolean {
    const g = this.ground, now = this.at, wet = (q: { x: number; z: number }) => g.waterDepthAt(q.x, q.z);
    for (const a of [SIZE.back, 0, SIZE.front]) {
      const to = onCar(p, 0, a), was = onCar(now, 0, a), deep = wet(to);
      if (deep > FORD && deep > wet(was)) return true;
      if (!g.inside(to.x, to.z, EDGE) && Math.max(Math.abs(to.x), Math.abs(to.z)) > Math.max(Math.abs(was.x), Math.abs(was.z))) return true;
    }
    const h = (x: number, z: number) => this.height(x, z), t = sits(p, h), was = sits(now, h);
    return (Math.abs(t.ahead) > STEEP && Math.abs(t.ahead) > Math.abs(was.ahead)) || (Math.abs(t.across) > STEEP && Math.abs(t.across) > Math.abs(was.across));
  }
}

/** Where you stand when you climb out: by your own door, or the other one, or behind it or in front. Null if there is no room anywhere. */
export function stepOut(p: Pose, g: Ground, y: number, /** -1: the passenger's door first. */ first: 1 | -1 = 1): { x: number; z: number } | null {
  const side = SIZE.half + BODY + 0.12;
  for (const [left, ahead] of [[side, 0.1], [-side, 0.1], [side, -1.6], [-side, -1.6], [0, SIZE.back - BODY - 0.15], [0, SIZE.front + BODY + 0.15]]) {
    const { x, z } = onCar(p, left * first, ahead), floor = g.heightAt(x, z, y + 0.7);
    if (g.inside(x, z, EDGE) && g.waterDepthAt(x, z) <= DEEP && !g.wallPush?.(x, z, BODY, floor) && Math.abs(floor - y) < 1.3 && !g.trunksNear(x, z, BODY).some((t) => (t.top ?? Infinity) > floor + 0.35 && Math.hypot(t.x - x, t.z - z) < t.r + BODY)) return { x, z };
  }
  return null;
}
/** Is this spot, a body `r` wide, under its front, back or sides? */
export const inWay = (p: Pose, x: number, z: number, r: number) => { const dx = x - p.x, dz = z - p.z, s = Math.sin(p.yaw), c = Math.cos(p.yaw), left = dx * c - dz * s, ahead = dx * s + dz * c; return Math.abs(left) < SIZE.half + r && ahead < SIZE.front + r && ahead > SIZE.back - r; };

/** Looks up what road is under a spot, by squares. */
export function roadsUnder(roads: { half: number; kind?: string; points: { x: number; z: number }[] }[]): (x: number, z: number) => Under | null {
  const C = 32, cells = new Map<string, { ax: number; az: number; bx: number; bz: number; half: number; u: Under }[]>(), cell = (v: number) => Math.floor(v / C);
  for (const r of roads) for (let i = 1; i < r.points.length; i++) {
    const a = r.points[i - 1], b = r.points[i], s = { ax: a.x, az: a.z, bx: b.x - a.x, bz: b.z - a.z, half: r.half, u: r.kind === 'gravel' ? UNDER.gravel : UNDER.road };
    for (let j = cell(Math.min(a.z, b.z) - r.half); j <= cell(Math.max(a.z, b.z) + r.half); j++) for (let k = cell(Math.min(a.x, b.x) - r.half); k <= cell(Math.max(a.x, b.x) + r.half); k++) { const id = `${k},${j}`; (cells.get(id) ?? cells.set(id, []).get(id)!).push(s); }
  }
  return (x, z) => {
    let best: Under | null = null;
    for (const s of cells.get(`${cell(x)},${cell(z)}`) ?? []) { const t = clamp(((x - s.ax) * s.bx + (z - s.az) * s.bz) / (s.bx * s.bx + s.bz * s.bz || 1), 0, 1); if (Math.hypot(x - s.ax - s.bx * t, z - s.az - s.bz * t) < s.half && (!best || s.u.grip > best.grip)) best = s.u; }
    return best;
  };
}

/** How a body leaves the bumper, crash dummy style. `vx`, `vz`: how the truck moves (m/s). The faster it goes, the higher and the more they tumble; struck off to one side, they go off that way. */
export function knock(car: { x: number; z: number; yaw: number }, vx: number, vz: number, x: number, z: number) {
  const fast = Math.hypot(vx, vz), rx = Math.cos(car.yaw), rz = -Math.sin(car.yaw), side = Math.max(-1, Math.min(1, (x - car.x) * rx + (z - car.z) * rz)) * fast * 0.3;
  return { v: { x: vx * 0.95 + rx * side, y: Math.min(6, 1.2 + fast * 0.32), z: vz * 0.95 + rz * side }, spin: Math.min(9, 1.5 + fast * 0.45) };
}
