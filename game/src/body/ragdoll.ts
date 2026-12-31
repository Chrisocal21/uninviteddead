/**
 * A body with nobody in it: sixteen weights joined as a skeleton, falling. Pure rules, no drawing; for zombies and players alike.
 * Dead weight, but human (Chris, Dec 30, 2026: not a doll that is dropped). The legs give way under it over half a second and more, one before the other, and what is left of the muscles lets the rest down after them, the head and the hands last.
 * Every joint stops where a person's would: the back does not fold backwards, the chest does not turn round on the hips, and the head does not hang over the shoulder blades.
 */
import type { Vec } from '../gun/cast';

export const PARTS = ['hipL', 'hipR', 'waist', 'shoL', 'shoR', 'neck', 'head', 'elbL', 'elbR', 'hanL', 'hanR', 'kneL', 'kneR', 'ankL', 'ankR', 'toeL', 'toeR'] as const;
export type Part = (typeof PARTS)[number];
const I = Object.fromEntries(PARTS.map((p, i) => [p, i])) as Record<Part, number>;
/** How thick each part is (m), and how easily it is moved. */
const THICK: Record<string, number> = { hip: 0.1, waist: 0.1, sho: 0.09, neck: 0.08, head: 0.1, elb: 0.05, han: 0.04, kne: 0.065, ank: 0.1, toe: 0.03 };
const LIGHT: Record<string, number> = { hip: 0.5, waist: 0.4, sho: 0.6, neck: 0.7, head: 1, elb: 1.8, han: 2.6, kne: 1.1, ank: 1.7, toe: 3 };
const kind = (p: string) => p.replace(/[LR]$/, '');
const TICK = 1 / 120, GRAVITY = 10.5, ROUNDS = 10, /** The fastest it turns about the upright on its way down (radians a second). */ SPIN = 1.1;

export type Floor = {
  /** The ground, or whatever is stood on, under something this high. */
  heightAt(x: number, z: number, y: number): number;
  /** Out of a wall, if this is in one. */
  push?(x: number, z: number, r: number, y: number): { x: number; z: number } | null;
};
/** Two parts that stay between `min` and `max` apart. `hold`: how far apart they were in life, let go of over `fade` seconds. `soft`: only a slight wish, a share of the way each time. */
type Tie = { a: number; b: number; min: number; max: number; hold?: number; fade?: number; soft?: number };
export type Fall = { /** Seconds the muscles take to let go: short for a shot in the head, 0 for a crash. */ fade: number; rnd?: () => number };
/** Ways to go down. `legs`: how long the first and the second leg take to fold (s, for muscles that let go in 0.4 s); `to`: how short each is by then, against straight; `lean`: how the hips are carried off under the body, ahead (or back) and to the side of the leg that goes first (m/s). */
export type Way = { name: 'knees' | 'side' | 'sit' | 'heap'; legs: readonly [number, number]; to: readonly [number, number]; lean: readonly [number, number] };
export const WAYS: readonly Way[] = [
  { name: 'knees', legs: [0.5, 0.58], to: [0.5, 0.52], lean: [0.35, 0] }, // down on both knees, and from there over
  { name: 'side', legs: [0.36, 0.78], to: [0.46, 0.66], lean: [0, 0.75] }, // one leg goes, and it turns down over that side
  { name: 'sit', legs: [0.52, 0.66], to: [0.44, 0.5], lean: [-0.95, 0.15] }, // down on its seat, then on its back
  { name: 'heap', legs: [0.42, 0.5], to: [0.44, 0.46], lean: [0, 0.2] }, // straight down where it stood
];
/** How far a body bends, in radians. */
const deg = Math.PI / 180;
export const BENDS = { /** The back, forward, backward and sideways, and the chest turned on the hips. */ fold: 62 * deg, arch: 16 * deg, side: 26 * deg, turn: 34 * deg, /** A thigh on the hips: forward, back and to the side. */ lift: 112 * deg, trail: 20 * deg, out: 36 * deg, /** The head on the neck. */ nod: 48 * deg, up: 28 * deg, tilt: 30 * deg };

export class Ragdoll {
  readonly p: Float64Array; private old: Float64Array; private ground = new Float64Array(PARTS.length); private ties: Tie[] = [];
  private light = PARTS.map((p) => LIGHT[kind(p)]); readonly thick = PARTS.map((p) => THICK[kind(p)]);
  /** What it has left to fall with: speed and height together. It only ever gets less, so nothing dead jumps up again. */ private force = Infinity;
  /** Shot in the head: straight down. */ private sudden: boolean;
  private left = 0; private quiet = 0; time = 0; still = false;
  /** How it goes down: settled when it is let go of, or by the blow that did it. */ way: Way; private first: 'L' | 'R'; private rnd: () => number; private slow = 1; private legs: { a: number; b: number; from: number; to: number; time: number; long: number; /** The shortest it has been: it does not push it up again. */ least: number }[] = [];
  /** Left, up and fore of the hips, and of the ribs; and left, down and fore of the hips, for the legs. */ private hips = new Float64Array(9); private ribs = new Float64Array(9); private below = new Float64Array(9);

  /** `at`: where each part is now. `v`: how the whole body was moving (m/s). */
  constructor(at: Record<Part, Vec>, v: Vec, private floor: Floor, how: Fall) {
    this.p = new Float64Array(PARTS.flatMap((k) => [at[k].x, at[k].y, at[k].z])); this.old = new Float64Array(this.p);
    const rnd = this.rnd = how.rnd ?? Math.random;
    for (let i = 0; i < PARTS.length; i++) this.shove(i, v.x, v.y, v.z);
    const d = (a: Part, b: Part) => this.apart(I[a], I[b]), tie = (a: Part, b: Part, min: number, max: number, fade = 0) => this.ties.push({ a: I[a], b: I[b], min, max, ...(fade > 0 ? { hold: d(a, b), fade } : {}) }), bone = (a: Part, b: Part) => tie(a, b, d(a, b), d(a, b));
    // the hips are one piece, the ribs another, and the waist joins them
    for (const [a, b] of [['hipL', 'hipR'], ['hipL', 'waist'], ['hipR', 'waist'], ['shoL', 'shoR'], ['shoL', 'neck'], ['shoR', 'neck'], ['shoL', 'waist'], ['shoR', 'waist'], ['neck', 'waist'], ['neck', 'head']] as [Part, Part][]) bone(a, b);
    const back = how.fade > 0 ? Math.max(0.34, how.fade * 1.6) : 0, trunk = d('hipL', 'waist') + d('shoL', 'waist');
    this.first = rnd() < 0.5 ? 'L' : 'R'; // one knee goes before the other, so nobody drops like a plank
    this.slow = how.fade <= 0 ? 0 : 0.7 + 0.9 * Math.min(0.65, how.fade); this.sudden = how.fade < 0.2; this.way = this.pick(null, v); // a shot in the head: quicker, but still down through the knees
    for (const s of ['L', 'R'] as const) {
      const o = s === 'L' ? 'R' : 'L', leg = d(`hip${s}`, `kne${s}`) + d(`kne${s}`, `ank${s}`), arm = d(`sho${s}`, `elb${s}`) + d(`elb${s}`, `han${s}`), shin = d(`kne${s}`, `ank${s}`), foot = d(`ank${s}`, `toe${s}`);
      bone(`hip${s}`, `kne${s}`); bone(`kne${s}`, `ank${s}`); bone(`ank${s}`, `toe${s}`); bone(`sho${s}`, `elb${s}`); bone(`elb${s}`, `han${s}`);
      tie(`hip${s}`, `sho${s}`, trunk * 0.7, trunk * 0.98, back); tie(`hip${s}`, `sho${o}`, trunk * 0.74, trunk * 1.12, back);
      tie(`hip${s}`, `ank${s}`, leg * 0.42, leg);
      tie(`sho${s}`, `han${s}`, arm * 0.4, arm, how.fade * 0.9);
      tie(`toe${s}`, `kne${s}`, Math.hypot(shin, foot) * 0.86, (shin + foot) * 0.97);
      tie(`kne${s}`, `waist`, leg * 0.3, 9); tie(`kne${s}`, `sho${s}`, leg * 0.34, 9); tie(`kne${s}`, `sho${o}`, leg * 0.36, 9); // how far a hip folds
      tie(`head`, `sho${s}`, d('neck', 'head') * 0.95, d('neck', 'head') + d('shoL', 'neck') * 0.88, back * 1.2);
      // flesh and clothes resist a tight fold: left alone, a body opens out instead of curling into a ball
      this.ties.push({ a: I[`hip${s}`], b: I[`ank${s}`], min: leg * 0.86, max: 9, soft: 0.006 }, { a: I[`kne${s}`], b: I[`sho${s}`], min: leg * 0.92, max: 9, soft: 0.01 }, { a: I[`hip${s}`], b: I[`sho${s}`], min: trunk * 0.93, max: 9, soft: 0.01 }, { a: I[`sho${s}`], b: I[`han${s}`], min: arm * 0.8, max: 9, soft: 0.004 });
      // arms do not pass through the body
      tie(`han${s}`, 'waist', 0.19, 9); tie(`han${s}`, `hip${s}`, 0.13, 9); tie(`han${s}`, `hip${o}`, 0.15, 9); tie(`han${s}`, 'head', 0.17, 9); tie(`elb${s}`, 'waist', 0.18, 9); tie(`elb${s}`, `hip${s}`, 0.13, 9); tie(`elb${s}`, `sho${o}`, 0.26, 9); tie(`elb${s}`, 'head', 0.17, 9);
    }
    tie('head', 'waist', d('neck', 'waist') + d('neck', 'head') * 0.35, d('neck', 'waist') + d('neck', 'head'), back * 1.2);
    tie('kneL', 'kneR', 0.14, leg2(d) * 0.8); tie('ankL', 'ankR', 0.12, leg2(d) * 1.2); tie('hanL', 'hanR', 0.09, 9);
  }

  /** Which way it goes down. `d`: the blow, seen from its own hips: [to its left, ahead]. */
  private pick(d: [number, number] | null, v: Vec): Way {
    this.frame(this.hips, false); const h = this.hips, ahead = d ? d[1] : v.x * h[6] + v.z * h[8], n = this.rnd(), of = (name: Way['name']) => WAYS.find((w) => w.name === name)!;
    if (this.sudden) return of(n < 0.55 ? 'heap' : n < (ahead < -0.7 ? 0.66 : 0.8) ? 'knees' : 'side');
    if (ahead < -2.6) return of(n < 0.55 ? 'sit' : n < 0.85 ? 'side' : 'heap'); // hit that hard it does not come forward
    if (ahead < -0.7) return of(n < 0.4 ? 'sit' : n < 0.7 ? 'side' : n < 0.86 ? 'heap' : 'knees'); if (ahead > 0.9) return of(n < 0.6 ? 'knees' : 'side');
    return of(n < 0.36 ? 'knees' : n < 0.7 ? 'side' : n < 0.88 ? 'heap' : 'sit');
  }
  /** The legs begin to fold. */
  private begin() {
    const { way, slow } = this, h = this.hips; this.frame(h, false);
    for (const s of ['L', 'R'] as const) {
      const k = s === this.first ? 0 : 1, a = I[`hip${s}`], m = I[`kne${s}`], b = I[`ank${s}`], long = this.apart(a, m) + this.apart(m, b);
      this.legs.push({ a, b, from: this.apart(a, b), to: long * way.to[k], time: way.legs[k] * slow * (0.92 + 0.16 * this.rnd()), long, least: 9 });
    }
    const side = (this.first === 'L' ? 1 : -1) * way.lean[1], [ahead] = way.lean, over = way.name === 'knees'; // on its knees it slumps forward, also when it was hit from the front
    for (const [q, k] of [['hipL', 1], ['hipR', 1], ['waist', 0.8], ['shoL', 0.35], ['shoR', 0.35], ['neck', 0.3], ['head', 0.2]] as [Part, number][]) { const i = I[q], j = i * 3, back = over ? Math.max(0, -((this.p[j] - this.old[j]) * h[6] + (this.p[j + 2] - this.old[j + 2]) * h[8]) / TICK) + 1.1 * (1 - k) : 0; this.shove(i, h[6] * (ahead * k + back) + h[0] * side * k, 0, h[8] * (ahead * k + back) + h[2] * side * k); }
  }

  private apart(a: number, b: number) { const p = this.p; return Math.hypot(p[a * 3] - p[b * 3], p[a * 3 + 1] - p[b * 3 + 1], p[a * 3 + 2] - p[b * 3 + 2]); }
  private shove(i: number, x: number, y: number, z: number) { this.old[i * 3] -= x * TICK; this.old[i * 3 + 1] -= y * TICK; this.old[i * 3 + 2] -= z * TICK; }
  at(k: Part): Vec { const i = I[k] * 3; return { x: this.p[i], y: this.p[i + 1], z: this.p[i + 2] }; }

  /** A blow at a spot, `v` in m/s for the part it lands on, less for those further off. */
  hit(at: Vec, v: Vec, reach = 0.32) {
    if (!this.legs.length && this.slow > 0) { // the blow that did it: it says which way down, a leg that is hit goes first, and off the middle it turns the body
      this.frame(this.hips, false); const h = this.hips, w = this.at('waist'), left = (at.x - w.x) * h[0] + (at.z - w.z) * h[2]; this.way = this.pick([v.x * h[0] + v.z * h[2], v.x * h[6] + v.z * h[8]], v);
      if (at.y < w.y - 0.2) { this.first = left > 0 ? 'L' : 'R'; this.way = WAYS[1]; } else if (Math.abs(left) > 0.05 && this.rnd() < 0.7) this.first = left > 0 ? 'L' : 'R';
      const L = Math.hypot(v.x, v.z) || 1, turn = Math.max(-2.6, Math.min(2.6, ((at.z - w.z) * v.x - (at.x - w.x) * v.z) * 5 + (this.rnd() - 0.5) * L * 0.8)); // about the upright, more for the shoulders than for the hips
      for (const [q, k] of [['shoL', 1], ['shoR', 1], ['elbL', 0.8], ['elbR', 0.8], ['hipL', 0.6], ['hipR', 0.6]] as [Part, number][]) { const i = I[q] * 3; this.shove(I[q], (this.p[i + 2] - w.z) * turn * k, 0, -(this.p[i] - w.x) * turn * k); }
    }
    for (let i = 0; i < PARTS.length; i++) { const q = i * 3, k = Math.exp(-((Math.hypot(this.p[q] - at.x, this.p[q + 1] - at.y, this.p[q + 2] - at.z) / reach) ** 2)) + 0.12; this.shove(i, v.x * k, v.y * k, v.z * k); }
    this.still = false; this.quiet = 0; this.force = Infinity;
  }
  /** Hit by something as big as a car: the whole body goes, tumbling, with no muscles left in it. */
  throw(v: Vec, spin = 3) {
    for (const t of this.ties) t.fade = 0; this.slow = 0; this.legs = [];
    const w = this.at('waist'), L = Math.hypot(v.x, v.z) || 1; // struck low: the feet go first and the head follows
    for (let i = 0; i < PARTS.length; i++) { const y = this.p[i * 3 + 1] - w.y, along = ((this.p[i * 3] - w.x) * v.x + (this.p[i * 3 + 2] - w.z) * v.z) / L; this.shove(i, v.x * (1 - (y * spin) / L), v.y + along * spin, v.z * (1 - (y * spin) / L)); }
    this.still = false; this.quiet = 0; this.force = Infinity;
  }

  update(dt: number) {
    if (this.still) return;
    if (!this.legs.length && this.slow > 0) this.begin();
    this.left = Math.min(0.1, this.left + dt);
    const n = PARTS.length, p = this.p;
    for (let i = 0; i < n; i++) this.ground[i] = this.floor.heightAt(p[i * 3], p[i * 3 + 2], p[i * 3 + 1]) + this.thick[i];
    while (this.left >= TICK) { this.left -= TICK; this.time += TICK; this.tick(); }
    if (this.floor.push) for (let i = 0; i < n; i++) { const o = this.floor.push(p[i * 3], p[i * 3 + 2], this.thick[i], p[i * 3 + 1]); if (o) { p[i * 3] = this.old[i * 3] = o.x; p[i * 3 + 2] = this.old[i * 3 + 2] = o.z; } }
    let most = 0;
    for (let i = 0; i < n * 3; i++) most = Math.max(most, Math.abs(p[i] - this.old[i]) / TICK);
    this.quiet = most < 0.12 + 0.12 * Math.max(0, this.time - 2) + 0.4 * Math.max(0, this.time - 3.2) ? /* the longer it takes, the less it minds: no hand twitches on */ this.quiet + dt : 0;
    if (this.slow > 0 && this.time > this.look && this.nudged < 8) { this.look = this.time + 0.45; this.flop(0.14); } // it does not hang in the air while the rest of it still settles
    if ((this.quiet > 0.35 && !(this.nudged < 8 && this.flop())) || this.time > 7) this.still = true;
  }
  private nudged = 0; private look = 1.2;
  /** A shin or an arm that happens to stand on end does not stay like that: it is let fall, outward. True if there was one. */
  private flop(more = 0): boolean {
    let any = false; const { p, ribs: q } = this, w = I.waist * 3; this.frame(q, true);
    { const j = I.neck * 3; if (p[j + 1] - this.ground[I.neck] > 0.24 + more) { // still sitting up, or propped on something of its own: over it goes, the way it leans and more and more to one side
      any = true; const x = p[j] - p[w] + q[0] * 0.09 * this.nudged, z = p[j + 2] - p[w + 2] + q[2] * 0.09 * this.nudged, L = Math.hypot(x, z) || 1, v = 1.8 + 0.5 * this.nudged; for (const k of ['neck', 'head', 'shoL', 'shoR'] as const) this.shove(I[k], (x / L) * v, -0.2, (z / L) * v);
    } }
    if (Math.max(p[I.hipL * 3 + 1] - this.ground[I.hipL], p[I.hipR * 3 + 1] - this.ground[I.hipR]) > 0.24 + more) { any = true; const h = this.hips; this.frame(h, false); const s = p[I.hipL * 3 + 1] > p[I.hipR * 3 + 1] ? -1 : 1, v = 1.3 + 0.3 * this.nudged; for (const k of ['hipL', 'hipR', 'waist'] as const) this.shove(I[k], h[0] * s * v, -0.2, h[2] * s * v); } // or knelt over with its seat in the air
    for (const [i, m, arm] of LOOSE) {
      const j = i * 3; if (p[j + 1] - this.ground[i] < (arm ? 0.25 : i === I.kneL || i === I.kneR ? 0.22 : 0.13) + more || (arm && p[j + 1] < p[m * 3 + 1] + 0.06)) continue; /* a hand may lie on the chest, a knee may be a little bent, and whoever lies on one side has the other arm on top */
      any = true;
      const r = (this.rnd() - 0.5) * 0.3, X = arm ? q[0] * arm + r : (p[j] - p[m * 3]) * 2 + (p[j] - p[w]) * 0.5 + r, Z = arm ? q[2] * arm - r : (p[j + 2] - p[m * 3 + 2]) * 2 + (p[j + 2] - p[w + 2]) * 0.5 - r, L = Math.hypot(X, Z) || 1, v = 1.8 + 0.2 * this.nudged; this.shove(i, (X / L) * v, -0.3, (Z / L) * v); if (arm) this.shove(m, (X / L) * v, 0, (Z / L) * v);
    }
    if (any) { this.force = Infinity; this.quiet = 0; this.nudged++; } return any;
  }

  private tick() {
    const { p, old, light } = this, n = PARTS.length;
    const slack = Math.min(1, this.time / 0.6), drag = 0.997 - 0.004 * slack, flesh = this.slow > 0 ? Math.max(0.12, Math.min(1, (this.time - 0.9) * 2)) : 1, tone = this.slow > 0 ? Math.max(0, 1 - this.time / (0.9 * this.slow)) : 0;
    for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { const q = i * 3 + k, v = (p[q] - old[q]) * drag; old[q] = p[q]; p[q] += v - (k === 1 ? GRAVITY * TICK * TICK : 0); }
    for (let r = 0; r < ROUNDS; r++) {
      for (const t of this.ties) {
        const a = t.a * 3, b = t.b * 3, x = p[b] - p[a], y = p[b + 1] - p[a + 1], z = p[b + 2] - p[a + 2], d = Math.hypot(x, y, z) || 1e-6;
        let want = Math.min(t.max, Math.max(t.min, d)), soft = t.soft === undefined ? 1 : t.soft * (this.nudged ? 0.1 : flesh); /* it may not hold itself up on that */
        if (t.hold !== undefined && t.fade && this.time < t.fade) { const m = 1 - this.time / t.fade; if (want < t.hold) { want += (Math.min(t.max, t.hold) - want) * m; soft = Math.abs(want - d) < 1e-9 ? 1 : 0.35 + 0.65 * m; } }
        if (want === d) continue;
        const k = (((d - want) / d) * soft) / (light[t.a] + light[t.b]);
        p[a] += x * k * light[t.a]; p[a + 1] += y * k * light[t.a]; p[a + 2] += z * k * light[t.a];
        p[b] -= x * k * light[t.b]; p[b + 1] -= y * k * light[t.b]; p[b + 2] -= z * k * light[t.b];
      }
      // the legs, folding: they hold it up less and less, and do not stay straight under it either
      if (this.legs.length && (p[I.waist * 3 + 1] < this.ground[I.waist] + 0.16 || p[I.neck * 3 + 1] - p[I.waist * 3 + 1] < 0.21)) for (const l of this.legs) l.time = Math.min(l.time, this.time / 1.25); // it is down, or its back has gone over: they are slack from here on
      for (const l of this.legs) if (this.time < l.time * 1.25) {
        const k = Math.min(1, this.time / l.time), e = k * k * (3 - 2 * k), long = Math.min(l.least, l.from + (Math.min(l.from, l.to) - l.from) * e), out = 1 - Math.max(0, this.time / l.time - 1) * 4, a = l.a * 3, b = l.b * 3, x = p[b] - p[a], y = p[b + 1] - p[a + 1], z = p[b + 2] - p[a + 2], d = Math.hypot(x, y, z) || 1e-6, want = Math.min(long + 0.05 * l.long, Math.max(long, d)); if (want === d) continue;
        const g = (((d - want) / d) * 0.5 * out) / (light[l.a] + light[l.b]); p[a] += x * g * light[l.a]; p[a + 1] += y * g * light[l.a]; p[a + 2] += z * g * light[l.a]; p[b] -= x * g * light[l.b]; p[b + 1] -= y * g * light[l.b]; p[b + 2] -= z * g * light[l.b];
      }
      if (r % 2) this.limits();
      for (let i = 0; i < n; i++) if (p[i * 3 + 1] < this.ground[i]) p[i * 3 + 1] = this.ground[i];
    }
    for (const l of this.legs) l.least = Math.min(l.least, this.apart(l.a, l.b));
    // what lies on the ground grips it, and does not bounce
    for (let i = 0; i < n; i++) if (p[i * 3 + 1] <= this.ground[i] + 0.004) {
      const x = p[i * 3] - old[i * 3], z = p[i * 3 + 2] - old[i * 3 + 2], v = Math.hypot(x, z), keep = v < 0.0009 ? 0 : Math.max(0, 1 - 0.0011 / v) * 0.92;
      old[i * 3] = p[i * 3] - x * keep; old[i * 3 + 2] = p[i * 3 + 2] - z * keep;
      if (p[i * 3 + 1] > old[i * 3 + 1]) old[i * 3 + 1] = p[i * 3 + 1];
    }
    // going down is all it does: whatever would swing the trunk up again is lost in flesh and joints
    if (this.slow > 0 && !this.nudged) for (const i of HEAVY) { const j = i * 3 + 1, up = p[j] - old[j] - 0.1 * TICK; if (up > 0) old[j] += up; }
    { let moving = 0, height = 0; for (let i = 0; i < n; i++) { const j = i * 3, x = p[j] - old[j], y = p[j + 1] - old[j + 1], z = p[j + 2] - old[j + 2]; moving += (x * x + y * y + z * z) / light[i]; height += p[j + 1] / light[i]; } moving /= 2 * TICK * TICK; height *= GRAVITY;
      const now = moving + height; if (now > this.force + 0.05 && moving > 0) { const k = Math.sqrt(Math.max(0, this.force - height) / moving); for (let i = 0; i < n * 3; i++) old[i] = p[i] - (p[i] - old[i]) * k; } this.force = Math.min(this.force, now); }
    // feet and clothes grip: it goes down turning a little, and does not spin on the spot
    if (this.slow > 0) {
      let M = 0, cx = 0, cz = 0, vx = 0, vz = 0; for (let i = 0; i < n; i++) { const j = i * 3, m = 1 / light[i]; M += m; cx += p[j] * m; cz += p[j + 2] * m; vx += (p[j] - old[j]) * m; vz += (p[j + 2] - old[j + 2]) * m; } cx /= M; cz /= M; vx /= M; vz /= M;
      let L = 0, J = 0; for (let i = 0; i < n; i++) { const j = i * 3, m = 1 / light[i], x = p[j] - cx, z = p[j + 2] - cz; L += (z * (p[j] - old[j] - vx) - x * (p[j + 2] - old[j + 2] - vz)) * m; J += (x * x + z * z) * m; }
      const w = L / (J + 0.12), over = w - Math.max(-SPIN * TICK, Math.min(SPIN * TICK, w)); if (over) for (let i = 0; i < n; i++) { const j = i * 3; old[j] += (p[j + 2] - cz) * over; old[j + 2] -= (p[j] - cx) * over; }
    }
    // joints drag: a limb does not swing free of the one it hangs from
    for (const [a, b, held, top] of LIMBS) {
      const i = a * 3, j = b * 3, x = (p[j] - old[j]) - (p[i] - old[i]), y = (p[j + 1] - old[j + 1]) - (p[i + 1] - old[i + 1]), z = (p[j + 2] - old[j + 2]) - (p[i + 2] - old[i + 2]), fast = Math.hypot(x, y, z) / TICK, k = this.slow > 0 && fast > top ? Math.max(held, 1 - top / fast) : held + 0.06 * tone;
      old[j] += x * k * 0.7; old[j + 1] += y * k * 0.7; old[j + 2] += z * k * 0.7; old[i] -= x * k * 0.3; old[i + 1] -= y * k * 0.3; old[i + 2] -= z * k * 0.3;
    }
  }

  /** Which way a body part faces: `up` along the spine, and `fore` out of the front. */
  facing(ribs: boolean): { up: Vec; fore: Vec } {
    const [l, r] = ribs ? [this.at('shoL'), this.at('shoR')] : [this.at('hipL'), this.at('hipR')], w = this.at('waist'), n = this.at('neck');
    const top = ribs ? n : w, base = ribs ? w : { x: (l.x + r.x) / 2, y: (l.y + r.y) / 2, z: (l.z + r.z) / 2 };
    const up = unit({ x: top.x - base.x, y: top.y - base.y, z: top.z - base.z }), fore = unit(cross({ x: l.x - r.x, y: l.y - r.y, z: l.z - r.z }, up));
    return { up, fore };
  }

  /** Left, up and fore of the hips or the ribs, one metre long and square to each other, into `out`. */
  private frame(out: Float64Array, ribs: boolean) {
    const p = this.p, l = (ribs ? I.shoL : I.hipL) * 3, r = (ribs ? I.shoR : I.hipR) * 3, w = I.waist * 3, n = I.neck * 3;
    let ux = ribs ? p[n] - p[w] : p[w] - (p[l] + p[r]) / 2, uy = ribs ? p[n + 1] - p[w + 1] : p[w + 1] - (p[l + 1] + p[r + 1]) / 2, uz = ribs ? p[n + 2] - p[w + 2] : p[w + 2] - (p[l + 2] + p[r + 2]) / 2; let L = Math.hypot(ux, uy, uz) || 1; ux /= L; uy /= L; uz /= L;
    const sx = p[l] - p[r], sy = p[l + 1] - p[r + 1], sz = p[l + 2] - p[r + 2]; let fx = sy * uz - sz * uy, fy = sz * ux - sx * uz, fz = sx * uy - sy * ux; L = Math.hypot(fx, fy, fz) || 1; fx /= L; fy /= L; fz /= L;
    out[0] = uy * fz - uz * fy; out[1] = uz * fx - ux * fz; out[2] = ux * fy - uy * fx; out[3] = ux; out[4] = uy; out[5] = uz; out[6] = fx; out[7] = fy; out[8] = fz;
  }
  /** Moves that belong together are gathered with `put`, and `give` carries them out without moving or turning the body as a whole: a joint cannot do that. */
  private who = new Int32Array(8); private by = new Float64Array(24); private many = 0;
  private put(i: number, x: number, y: number, z: number) { const j = this.many++; this.who[j] = i; this.by[j * 3] = x; this.by[j * 3 + 1] = y; this.by[j * 3 + 2] = z; }
  private give() {
    const { p, light, who, by, many: n } = this; this.many = 0; let M = 0, cx = 0, cy = 0, cz = 0, mx = 0, my = 0, mz = 0;
    for (let j = 0; j < n; j++) { const i = who[j] * 3, m = 1 / light[who[j]]; M += m; cx += p[i] * m; cy += p[i + 1] * m; cz += p[i + 2] * m; mx += by[j * 3] * m; my += by[j * 3 + 1] * m; mz += by[j * 3 + 2] * m; }
    cx /= M; cy /= M; cz /= M; mx /= M; my /= M; mz /= M; let tx = 0, ty = 0, tz = 0, a = 2e-4, b = 2e-4, c = 2e-4, d = 0, e = 0, f = 0;
    for (let j = 0; j < n; j++) { const i = who[j] * 3, m = 1 / light[who[j]], x = p[i] - cx, y = p[i + 1] - cy, z = p[i + 2] - cz, u = by[j * 3] - mx, v = by[j * 3 + 1] - my, w = by[j * 3 + 2] - mz; tx += (y * w - z * v) * m; ty += (z * u - x * w) * m; tz += (x * v - y * u) * m; a += (y * y + z * z) * m; b += (x * x + z * z) * m; c += (x * x + y * y) * m; d -= x * y * m; e -= x * z * m; f -= y * z * m; }
    const A = b * c - f * f, B = e * f - d * c, C = d * f - b * e, det = a * A + d * B + e * C || 1, ox = (A * tx + B * ty + C * tz) / det, oy = (B * tx + (a * c - e * e) * ty + (d * e - a * f) * tz) / det, oz = (C * tx + (d * e - a * f) * ty + (a * b - d * d) * tz) / det;
    for (let j = 0; j < n; j++) { const i = who[j] * 3, x = p[i] - cx, y = p[i + 1] - cy, z = p[i + 2] - cz; p[i] += by[j * 3] - mx - (oy * z - oz * y); p[i + 1] += by[j * 3 + 1] - my - (oz * x - ox * z); p[i + 2] += by[j * 3 + 2] - mz - (ox * y - oy * x); }
  }
  /** Keeps what goes from `from` to `to` within what a joint allows, as seen from `f`: `fold` forward, `arch` back, `side` to both sides. Moves `far` with it and `near` against it. */
  private within(f: Float64Array, from: number, to: number, fold: number, arch: number, side: number, far: readonly (readonly [number, number])[], near: readonly (readonly [number, number])[], soft: number) {
    const p = this.p, a = from * 3, b = to * 3, x = p[b] - p[a], y = p[b + 1] - p[a + 1], z = p[b + 2] - p[a + 2], L = Math.hypot(x, y, z) || 1, l = (x * f[0] + y * f[1] + z * f[2]) / L, u = (x * f[3] + y * f[4] + z * f[5]) / L, o = (x * f[6] + y * f[7] + z * f[8]) / L;
    const bend = Math.atan2(o, u), tilt = Math.asin(Math.max(-1, Math.min(1, l))), mid = (fold - arch) / 2, off = Math.atan2(Math.sin(bend - mid), Math.cos(bend - mid)), half = (fold + arch) / 2, B = mid + Math.max(-half, Math.min(half, off)), T = Math.max(-side, Math.min(side, tilt)); if (Math.abs(off) <= half && T === tilt) return;
    const c = Math.cos(T), tl = Math.sin(T), tu = Math.cos(B) * c, to_ = Math.sin(B) * c, k = L * soft, dx = (f[0] * tl + f[3] * tu + f[6] * to_ - x / L) * k, dy = (f[1] * tl + f[4] * tu + f[7] * to_ - y / L) * k, dz = (f[2] * tl + f[5] * tu + f[8] * to_ - z / L) * k;
    for (const [i, w] of far) this.put(i, dx * w, dy * w, dz * w); for (const [i, w] of near) this.put(i, dx * w, dy * w, dz * w); this.give();
  }

  /** Every joint stops where a person's does. */
  private limits() {
    const { p, hips: h, ribs: q } = this; this.frame(h, false);
    // the back on the hips: bent, then turned
    this.within(h, I.waist, I.neck, BENDS.fold, BENDS.arch, BENDS.side, TRUNK, SEAT, 0.5); this.frame(q, true);
    let ax = h[3] + q[3], ay = h[4] + q[4], az = h[5] + q[5]; const A = Math.hypot(ax, ay, az) || 1; ax /= A; ay /= A; az /= A;
    const cx = h[1] * q[2] - h[2] * q[1], cy = h[2] * q[0] - h[0] * q[2], cz = h[0] * q[1] - h[1] * q[0], turned = Math.atan2(cx * ax + cy * ay + cz * az, h[0] * q[0] + h[1] * q[1] + h[2] * q[2] - (h[0] * ax + h[1] * ay + h[2] * az) * (q[0] * ax + q[1] * ay + q[2] * az)), over = turned - Math.max(-BENDS.turn, Math.min(BENDS.turn, turned));
    if (over) for (const [l, r, k] of [[I.shoL, I.shoR, -0.3], [I.hipL, I.hipR, 0.3]] as const) { const e = Math.max(-0.5, Math.min(0.5, over * k)), mx = (p[l * 3] - p[r * 3]) / 2, my = (p[l * 3 + 1] - p[r * 3 + 1]) / 2, mz = (p[l * 3 + 2] - p[r * 3 + 2]) / 2, x = (ay * mz - az * my) * e, y = (az * mx - ax * mz) * e, z = (ax * my - ay * mx) * e; this.put(l, x, y, z); this.put(r, -x, -y, -z); }
    if (over) this.give();
    // the head on the ribs
    this.frame(q, true); this.within(q, I.neck, I.head, BENDS.nod, BENDS.up, BENDS.tilt, SKULL, CHEST, 0.6);
    // the thighs on the hips: the hips are a small piece between two big ones, and without this they end up the wrong way round
    this.frame(h, false); const b = this.below; b.set(h); b[3] = -h[3]; b[4] = -h[4]; b[5] = -h[5];
    this.within(b, I.hipL, I.kneL, BENDS.lift, BENDS.trail, BENDS.out, KNEE_L, HIPS, 0.5); this.within(b, I.hipR, I.kneR, BENDS.lift, BENDS.trail, BENDS.out, KNEE_R, HIPS, 0.5); this.frame(h, false);
    for (const ribs of [false, true]) {
      const f = ribs ? q : h, sign = ribs ? -1 : 1, soft = ribs ? 0.3 : 0.8;
      for (const s of [1, -1]) {
        const a = (ribs ? (s > 0 ? I.shoL : I.shoR) : s > 0 ? I.hipL : I.hipR) * 3, m = (ribs ? (s > 0 ? I.elbL : I.elbR) : s > 0 ? I.kneL : I.kneR) * 3, e = (ribs ? (s > 0 ? I.hanL : I.hanR) : s > 0 ? I.ankL : I.ankR) * 3;
        // the upper arm: not far behind, and across only in front of the chest, never over the back
        if (ribs) { const x = p[m] - p[a], y = p[m + 1] - p[a + 1], z = p[m + 2] - p[a + 2], L = Math.hypot(x, y, z) || 1, o = (x * f[6] + y * f[7] + z * f[8]) / L, l = ((x * f[0] + y * f[1] + z * f[2]) * s) / L, wo = Math.max(-0.62, o) - o, wl = Math.max(-0.05 - 0.5 * Math.max(0, Math.min(1, o * 3 + 0.5)), l) - l;
          if (wo || wl) { const k = L * 0.3, dx = (f[6] * wo + f[0] * wl * s) * k, dy = (f[7] * wo + f[1] * wl * s) * k, dz = (f[8] * wo + f[2] * wl * s) * k; this.put(m / 3, dx, dy, dz); this.put(a / 3, 0, 0, 0); this.put(I.waist, 0, 0, 0); this.put(I.neck, 0, 0, 0); this.give(); } }
        // knees bend back and elbows forward, never the other way, and a knee not out to the side: a shoulder turns freely enough for that
        let x = p[e] - p[a], y = p[e + 1] - p[a + 1], z = p[e + 2] - p[a + 2]; const L = Math.hypot(x, y, z) || 1; x /= L; y /= L; z /= L; const down = -(x * f[3] + y * f[4] + z * f[5]); if (down <= -0.8) continue;
        const k = (x * f[6] + y * f[7] + z * f[8]) / (1 + down), fx = (f[6] - (x - f[3]) * k) * sign, fy = (f[7] - (y - f[4]) * k) * sign, fz = (f[8] - (z - f[5]) * k) * sign; // the front of the limb, carried round with it as it swings
        const mx = p[m] - (p[a] + p[e]) / 2, my = p[m + 1] - (p[a + 1] + p[e + 1]) / 2, mz = p[m + 2] - (p[a + 2] + p[e + 2]) / 2, out = mx * fx + my * fy + mz * fz, gx = y * fz - z * fy, gy = z * fx - x * fz, gz = x * fy - y * fx, aside = mx * gx + my * gy + mz * gz, most = Math.max(0.012, Math.max(out, 0) * 0.8), wa = ribs ? 0 : Math.max(-most, Math.min(most, aside)) - aside, wo = out < 0.008 ? 0.008 - out : 0;
        if (wo || wa) { const g = soft * 0.5, dx = (fx * wo + gx * wa * 0.7) * g, dy = (fy * wo + gy * wa * 0.7) * g, dz = (fz * wo + gz * wa * 0.7) * g; this.put(m / 3, dx, dy, dz); this.put(a / 3, -dx * 0.5, -dy * 0.5, -dz * 0.5); this.put(e / 3, -dx * 0.5, -dy * 0.5, -dz * 0.5); this.give(); }
        if (ribs) continue;
        // the foot points the way the knee does, give or take
        const t = (s > 0 ? I.toeL : I.toeR) * 3, sx = p[e] - p[m], sy = p[e + 1] - p[m + 1], sz = p[e + 2] - p[m + 2], S = Math.hypot(sx, sy, sz) || 1; let tx = p[t] - p[e], ty = p[t + 1] - p[e + 1], tz = p[t + 2] - p[e + 2]; const T = Math.hypot(tx, ty, tz) || 1, on = (tx * sx + ty * sy + tz * sz) / S; tx -= (sx / S) * on; ty -= (sy / S) * on; tz -= (sz / S) * on;
        const flat = Math.hypot(tx, ty, tz) || 1e-6, ahead = (tx * fx + ty * fy + tz * fz) / flat; if (ahead < 0.5) { const g = T * 0.25 * (0.5 - ahead); if (this.time < 0.8) { p[t] += fx * g; p[t + 1] += fy * g; p[t + 2] += fz * g; } else { this.put(t / 3, fx * g, fy * g, fz * g); this.put(e / 3, 0, 0, 0); this.put(m / 3, 0, 0, 0); this.give(); } } // (once it is down the shin gives way for it: or the foot would lift the leg)
      }
    }
  }
}
/** The ends that can stand up in the air, and what each hangs from. */
const LOOSE = ([['kneL', 'hipL'], ['kneR', 'hipR'], ['ankL', 'kneL'], ['ankR', 'kneR'], ['elbL', 'shoL'], ['elbR', 'shoR'], ['hanL', 'elbL'], ['hanR', 'elbR']] as [Part, Part][]).map(([a, b]) => [I[a], I[b], /** For an arm, which side it is on. */ /^(elb|han)/.test(a) ? (a.endsWith('L') ? 1 : -1) : 0] as const);
/** What moves with the back, the hips and the head, and how much of the way. */
const TRUNK = [[I.neck, 1], [I.shoL, 0.95], [I.shoR, 0.95], [I.head, 1.1]] as const, SEAT = [[I.waist, 0], [I.hipL, 0.4], [I.hipR, 0.4]] as const, SKULL = [[I.head, 1]] as const, CHEST = [[I.neck, 0], [I.shoL, 0], [I.shoR, 0]] as const, KNEE_L = [[I.kneL, 1]] as const, KNEE_R = [[I.kneR, 1]] as const, HIPS = [[I.hipL, 0], [I.hipR, 0], [I.waist, 0]] as const;
/** The trunk and what sits on it. */
const HEAVY = (['waist', 'neck', 'head', 'hipL', 'hipR'] as Part[]).map((k) => I[k]);
const leg2 = (d: (a: Part, b: Part) => number) => d('hipL', 'kneL') + d('kneL', 'ankL') * 0.8;
const LIMBS = ([['hipL', 'kneL'], ['kneL', 'ankL'], ['hipR', 'kneR'], ['kneR', 'ankR'], ['shoL', 'elbL'], ['elbL', 'hanL'], ['shoR', 'elbR'], ['elbR', 'hanR'], ['neck', 'head'], ['ankL', 'toeL'], ['ankR', 'toeR'], ['waist', 'neck']] as [Part, Part][]).map(([a, b]) => [I[a], I[b], /** How much it drags: a leg is heavy. */ /^(hip|kne)/.test(a) ? 0.055 : 0.035, /** And the fastest it swings against it (m/s): nothing flings it. */ a.startsWith('hip') ? 1.7 : a.startsWith('kne') ? 2.4 : a.startsWith('sho') ? 2.2 : 3] as const);
const unit = (v: Vec): Vec => { const L = Math.hypot(v.x, v.y, v.z) || 1; return { x: v.x / L, y: v.y / L, z: v.z / L }; };
const cross = (a: Vec, b: Vec): Vec => ({ x: a.y * b.z - a.z * b.y, y: a.z * b.x - a.x * b.z, z: a.x * b.y - a.y * b.x });
