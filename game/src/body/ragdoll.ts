/**
 * A body with nobody in it: sixteen weights joined as a skeleton, falling. Pure rules, no drawing; for zombies and players alike.
 * Dead weight, but human: the knees give first, the back and neck a moment later, and every joint stops where a person's would.
 */
import type { Vec } from '../gun/cast';

export const PARTS = ['hipL', 'hipR', 'waist', 'shoL', 'shoR', 'neck', 'head', 'elbL', 'elbR', 'hanL', 'hanR', 'kneL', 'kneR', 'ankL', 'ankR', 'toeL', 'toeR'] as const;
export type Part = (typeof PARTS)[number];
const I = Object.fromEntries(PARTS.map((p, i) => [p, i])) as Record<Part, number>;
/** How thick each part is (m), and how easily it is moved. */
const THICK: Record<string, number> = { hip: 0.1, waist: 0.1, sho: 0.09, neck: 0.08, head: 0.1, elb: 0.05, han: 0.04, kne: 0.065, ank: 0.1, toe: 0.03 };
const LIGHT: Record<string, number> = { hip: 0.5, waist: 0.4, sho: 0.6, neck: 0.7, head: 1, elb: 1.8, han: 2.6, kne: 1.1, ank: 1.7, toe: 3 };
const kind = (p: string) => p.replace(/[LR]$/, '');
const TICK = 1 / 120, GRAVITY = 10.5, ROUNDS = 10;

export type Floor = {
  /** The ground, or whatever is stood on, under something this high. */
  heightAt(x: number, z: number, y: number): number;
  /** Out of a wall, if this is in one. */
  push?(x: number, z: number, r: number, y: number): { x: number; z: number } | null;
};
/** Two parts that stay between `min` and `max` apart. `hold`: how far apart they were in life, let go of over `fade` seconds. `soft`: only a slight wish, a share of the way each time. */
type Tie = { a: number; b: number; min: number; max: number; hold?: number; fade?: number; soft?: number };
export type Fall = { /** Seconds the muscles take to let go: short for a shot in the head, 0 for a crash. */ fade: number; rnd?: () => number };

export class Ragdoll {
  readonly p: Float64Array; private old: Float64Array; private ground = new Float64Array(PARTS.length); private ties: Tie[] = [];
  private light = PARTS.map((p) => LIGHT[kind(p)]); readonly thick = PARTS.map((p) => THICK[kind(p)]);
  private left = 0; private quiet = 0; time = 0; still = false;

  /** `at`: where each part is now. `v`: how the whole body was moving (m/s). */
  constructor(at: Record<Part, Vec>, v: Vec, private floor: Floor, how: Fall) {
    this.p = new Float64Array(PARTS.flatMap((k) => [at[k].x, at[k].y, at[k].z])); this.old = new Float64Array(this.p);
    const rnd = how.rnd ?? Math.random;
    for (let i = 0; i < PARTS.length; i++) this.shove(i, v.x, v.y, v.z);
    const d = (a: Part, b: Part) => this.apart(I[a], I[b]), tie = (a: Part, b: Part, min: number, max: number, fade = 0) => this.ties.push({ a: I[a], b: I[b], min, max, ...(fade > 0 ? { hold: d(a, b), fade } : {}) }), bone = (a: Part, b: Part) => tie(a, b, d(a, b), d(a, b));
    // the hips are one piece, the ribs another, and the waist joins them
    for (const [a, b] of [['hipL', 'hipR'], ['hipL', 'waist'], ['hipR', 'waist'], ['shoL', 'shoR'], ['shoL', 'neck'], ['shoR', 'neck'], ['shoL', 'waist'], ['shoR', 'waist'], ['neck', 'waist'], ['neck', 'head']] as [Part, Part][]) bone(a, b);
    const back = how.fade * 1.6, trunk = d('hipL', 'waist') + d('shoL', 'waist');
    const first = rnd() < 0.5 ? 'L' : 'R'; // one knee goes before the other, so nobody drops like a plank
    for (const s of ['L', 'R'] as const) {
      const o = s === 'L' ? 'R' : 'L', leg = d(`hip${s}`, `kne${s}`) + d(`kne${s}`, `ank${s}`), arm = d(`sho${s}`, `elb${s}`) + d(`elb${s}`, `han${s}`), shin = d(`kne${s}`, `ank${s}`), foot = d(`ank${s}`, `toe${s}`);
      bone(`hip${s}`, `kne${s}`); bone(`kne${s}`, `ank${s}`); bone(`ank${s}`, `toe${s}`); bone(`sho${s}`, `elb${s}`); bone(`elb${s}`, `han${s}`);
      tie(`hip${s}`, `sho${s}`, trunk * 0.7, trunk * 0.98, back); tie(`hip${s}`, `sho${o}`, trunk * 0.74, trunk * 1.12, back);
      tie(`hip${s}`, `ank${s}`, leg * 0.42, leg, how.fade * (s === first ? 0.35 : 0.8));
      tie(`sho${s}`, `han${s}`, arm * 0.4, arm, how.fade * 0.9);
      tie(`toe${s}`, `kne${s}`, Math.hypot(shin, foot) * 0.86, (shin + foot) * 0.97);
      tie(`kne${s}`, `waist`, leg * 0.3, 9); tie(`kne${s}`, `sho${s}`, leg * 0.34, 9); tie(`kne${s}`, `sho${o}`, leg * 0.36, 9); // how far a hip folds
      tie(`head`, `sho${s}`, d('neck', 'head') * 0.95, d('neck', 'head') + d('shoL', 'neck') * 0.88, back * 1.2);
      // flesh and clothes resist a tight fold: left alone, a body opens out instead of curling into a ball
      this.ties.push({ a: I[`hip${s}`], b: I[`ank${s}`], min: leg * 0.86, max: 9, soft: 0.006 }, { a: I[`kne${s}`], b: I[`sho${s}`], min: leg * 0.92, max: 9, soft: 0.01 }, { a: I[`hip${s}`], b: I[`sho${s}`], min: trunk * 0.93, max: 9, soft: 0.01 }, { a: I[`sho${s}`], b: I[`han${s}`], min: arm * 0.8, max: 9, soft: 0.004 });
      // arms do not pass through the body
      tie(`han${s}`, 'waist', 0.19, 9); tie(`han${s}`, `hip${s}`, 0.13, 9); tie(`han${s}`, `hip${o}`, 0.15, 9); tie(`han${s}`, 'head', 0.17, 9); tie(`elb${s}`, 'waist', 0.2, 9); tie(`elb${s}`, `hip${s}`, 0.13, 9); tie(`elb${s}`, `sho${o}`, 0.26, 9); tie(`elb${s}`, 'head', 0.17, 9);
    }
    tie('head', 'waist', d('neck', 'waist') + d('neck', 'head') * 0.35, d('neck', 'waist') + d('neck', 'head'), back * 1.2);
    tie('kneL', 'kneR', 0.14, leg2(d) * 1.15); tie('ankL', 'ankR', 0.12, leg2(d) * 1.7); tie('hanL', 'hanR', 0.09, 9);
  }

  private apart(a: number, b: number) { const p = this.p; return Math.hypot(p[a * 3] - p[b * 3], p[a * 3 + 1] - p[b * 3 + 1], p[a * 3 + 2] - p[b * 3 + 2]); }
  private shove(i: number, x: number, y: number, z: number) { this.old[i * 3] -= x * TICK; this.old[i * 3 + 1] -= y * TICK; this.old[i * 3 + 2] -= z * TICK; }
  at(k: Part): Vec { const i = I[k] * 3; return { x: this.p[i], y: this.p[i + 1], z: this.p[i + 2] }; }

  /** A blow at a spot, `v` in m/s for the part it lands on, less for those further off. */
  hit(at: Vec, v: Vec, reach = 0.32) {
    for (let i = 0; i < PARTS.length; i++) { const q = i * 3, k = Math.exp(-((Math.hypot(this.p[q] - at.x, this.p[q + 1] - at.y, this.p[q + 2] - at.z) / reach) ** 2)) + 0.12; this.shove(i, v.x * k, v.y * k, v.z * k); }
    this.still = false; this.quiet = 0;
  }
  /** Hit by something as big as a car: the whole body goes, tumbling, with no muscles left in it. */
  throw(v: Vec, spin = 3) {
    for (const t of this.ties) t.fade = 0;
    const w = this.at('waist'), L = Math.hypot(v.x, v.z) || 1; // struck low: the feet go first and the head follows
    for (let i = 0; i < PARTS.length; i++) { const y = this.p[i * 3 + 1] - w.y, along = ((this.p[i * 3] - w.x) * v.x + (this.p[i * 3 + 2] - w.z) * v.z) / L; this.shove(i, v.x * (1 - (y * spin) / L), v.y + along * spin, v.z * (1 - (y * spin) / L)); }
    this.still = false; this.quiet = 0;
  }

  update(dt: number) {
    if (this.still) return;
    this.left = Math.min(0.1, this.left + dt);
    const n = PARTS.length, p = this.p;
    for (let i = 0; i < n; i++) this.ground[i] = this.floor.heightAt(p[i * 3], p[i * 3 + 2], p[i * 3 + 1]) + this.thick[i];
    while (this.left >= TICK) { this.left -= TICK; this.time += TICK; this.tick(); }
    if (this.floor.push) for (let i = 0; i < n; i++) { const o = this.floor.push(p[i * 3], p[i * 3 + 2], this.thick[i], p[i * 3 + 1]); if (o) { p[i * 3] = this.old[i * 3] = o.x; p[i * 3 + 2] = this.old[i * 3 + 2] = o.z; } }
    let most = 0;
    for (let i = 0; i < n * 3; i++) most = Math.max(most, Math.abs(p[i] - this.old[i]) / TICK);
    this.quiet = most < 0.12 ? this.quiet + dt : 0;
    if (this.quiet > 0.35 || this.time > 7) this.still = true;
  }

  private tick() {
    const { p, old, light } = this, n = PARTS.length;
    const slack = Math.min(1, this.time / 0.6), drag = 0.997 - 0.004 * slack;
    for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { const q = i * 3 + k, v = (p[q] - old[q]) * drag; old[q] = p[q]; p[q] += v - (k === 1 ? GRAVITY * TICK * TICK : 0); }
    for (let r = 0; r < ROUNDS; r++) {
      for (const t of this.ties) {
        const a = t.a * 3, b = t.b * 3, x = p[b] - p[a], y = p[b + 1] - p[a + 1], z = p[b + 2] - p[a + 2], d = Math.hypot(x, y, z) || 1e-6;
        let want = Math.min(t.max, Math.max(t.min, d)), soft = t.soft ?? 1;
        if (t.hold !== undefined && t.fade && this.time < t.fade) { const m = 1 - this.time / t.fade; if (want < t.hold) { want += (Math.min(t.max, t.hold) - want) * m; soft = Math.abs(want - d) < 1e-9 ? 1 : 0.35 + 0.65 * m; } }
        if (want === d) continue;
        const k = (((d - want) / d) * soft) / (light[t.a] + light[t.b]);
        p[a] += x * k * light[t.a]; p[a + 1] += y * k * light[t.a]; p[a + 2] += z * k * light[t.a];
        p[b] -= x * k * light[t.b]; p[b + 1] -= y * k * light[t.b]; p[b + 2] -= z * k * light[t.b];
      }
      this.hinges();
      for (let i = 0; i < n; i++) if (p[i * 3 + 1] < this.ground[i]) p[i * 3 + 1] = this.ground[i];
    }
    // what lies on the ground grips it, and does not bounce
    for (let i = 0; i < n; i++) if (p[i * 3 + 1] <= this.ground[i] + 0.004) {
      const x = p[i * 3] - old[i * 3], z = p[i * 3 + 2] - old[i * 3 + 2], v = Math.hypot(x, z), keep = v < 0.0009 ? 0 : Math.max(0, 1 - 0.0011 / v) * 0.94;
      old[i * 3] = p[i * 3] - x * keep; old[i * 3 + 2] = p[i * 3 + 2] - z * keep;
      if (p[i * 3 + 1] > old[i * 3 + 1]) old[i * 3 + 1] = p[i * 3 + 1];
    }
    // joints drag: a limb does not swing free of the one it hangs from
    for (const [a, b] of LIMBS) for (let k = 0; k < 3; k++) { const i = a * 3 + k, j = b * 3 + k, off = ((p[j] - old[j]) - (p[i] - old[i])) * 0.03; old[j] += off * 0.7; old[i] -= off * 0.3; }
  }

  /** Which way a body part faces: `up` along the spine, and `fore` out of the front. */
  facing(ribs: boolean): { up: Vec; fore: Vec } {
    const [l, r] = ribs ? [this.at('shoL'), this.at('shoR')] : [this.at('hipL'), this.at('hipR')], w = this.at('waist'), n = this.at('neck');
    const top = ribs ? n : w, base = ribs ? w : { x: (l.x + r.x) / 2, y: (l.y + r.y) / 2, z: (l.z + r.z) / 2 };
    const up = unit({ x: top.x - base.x, y: top.y - base.y, z: top.z - base.z }), fore = unit(cross({ x: l.x - r.x, y: l.y - r.y, z: l.z - r.z }, up));
    return { up, fore };
  }

  /** Knees bend back and elbows forward, never the other way; a thigh does not swing far behind the hip. */
  private hinges() {
    const p = this.p;
    for (const ribs of [false, true]) {
      const { up, fore } = this.facing(ribs), soft = ribs ? 0.3 : 0.8, sign = ribs ? -1 : 1;
      for (const s of ['L', 'R']) {
        const a = I[`${ribs ? 'sho' : 'hip'}${s}` as Part] * 3, m = I[`${ribs ? 'elb' : 'kne'}${s}` as Part] * 3, e = I[`${ribs ? 'han' : 'ank'}${s}` as Part] * 3;
        const ax = unit({ x: p[e] - p[a], y: p[e + 1] - p[a + 1], z: p[e + 2] - p[a + 2] }), down = -(ax.x * up.x + ax.y * up.y + ax.z * up.z);
        if (down > -0.8) { // the front of the limb, carried round with it as it swings
          const k = (ax.x * fore.x + ax.y * fore.y + ax.z * fore.z) / (1 + down), f = { x: (fore.x - (ax.x - up.x) * k) * sign, y: (fore.y - (ax.y - up.y) * k) * sign, z: (fore.z - (ax.z - up.z) * k) * sign };
          const out = (p[m] - (p[a] + p[e]) / 2) * f.x + (p[m + 1] - (p[a + 1] + p[e + 1]) / 2) * f.y + (p[m + 2] - (p[a + 2] + p[e + 2]) / 2) * f.z;
          if (out < 0.008) { const g = (0.008 - out) * soft * 0.5; p[m] += f.x * g; p[m + 1] += f.y * g; p[m + 2] += f.z * g; for (const q of [a, e]) { p[q] -= f.x * g * 0.5; p[q + 1] -= f.y * g * 0.5; p[q + 2] -= f.z * g * 0.5; } }
        }
        if (ribs) continue;
        const behind = (p[m] - p[a]) * fore.x + (p[m + 1] - p[a + 1]) * fore.y + (p[m + 2] - p[a + 2]) * fore.z, most = -0.16;
        if (behind < most) { const g = (most - behind) * 0.4; p[m] += fore.x * g; p[m + 1] += fore.y * g; p[m + 2] += fore.z * g; p[a] -= fore.x * g * 0.5; p[a + 1] -= fore.y * g * 0.5; p[a + 2] -= fore.z * g * 0.5; }
      }
    }
  }
}
const leg2 = (d: (a: Part, b: Part) => number) => d('hipL', 'kneL') + d('kneL', 'ankL') * 0.8;
const LIMBS = ([['hipL', 'kneL'], ['kneL', 'ankL'], ['hipR', 'kneR'], ['kneR', 'ankR'], ['shoL', 'elbL'], ['elbL', 'hanL'], ['shoR', 'elbR'], ['elbR', 'hanR'], ['neck', 'head'], ['ankL', 'toeL'], ['ankR', 'toeR'], ['waist', 'neck']] as [Part, Part][]).map(([a, b]) => [I[a], I[b]]);
const unit = (v: Vec): Vec => { const L = Math.hypot(v.x, v.y, v.z) || 1; return { x: v.x / L, y: v.y / L, z: v.z / L }; };
const cross = (a: Vec, b: Vec): Vec => ({ x: a.y * b.z - a.z * b.y, y: a.z * b.x - a.x * b.z, z: a.x * b.y - a.y * b.x });
