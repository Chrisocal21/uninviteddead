/**
 * Dead weight on four legs. A shot deer or boar with nothing left in it: the back bends a little, the neck hangs, the legs fold where they fold, and several of them slide against each other until all lie still.
 * Pure rules, no drawing. A body is a few round weights joined as a skeleton; `limpView.ts` bends the model after them. The people of the game fall by `body/ragdoll.ts`, in the same way.
 */
export type Carcass = 'deer' | 'boar';
type V = readonly [number, number, number];
/** The weights of one body. Four stations along the trunk, each with its top and its belly; the neck in two, the head, the nose, the crown and the antlers; and each leg from the trunk down to the hoof. */
export const JOINTS = ['top0', 'low0', 'top1', 'low1', 'top2', 'low2', 'top3', 'low3', 'neck', 'nape', 'head', 'nose', 'crown', 'hornL', 'hornR', 'tineL', 'tineR', 'shoL', 'elbL', 'kneL', 'toeL', 'shoR', 'elbR', 'kneR', 'toeR', 'hipL', 'stiL', 'hocL', 'hofL', 'hipR', 'stiR', 'hocR', 'hofR'] as const;
export type Joint = (typeof JOINTS)[number];
export const N = JOINTS.length;
const I = Object.fromEntries(JOINTS.map((j, i) => [j, i])) as Record<Joint, number>;
/** Where each one is on a grown animal standing square, measured off the models (m): left, up, ahead. And how thick it is there. Flesh gives, so the trunk is a little thinner than it looks. */
export type Shape = { at: Record<Joint, V>; thick: Record<Joint, number> };
const both = (l: Record<string, V>): Record<string, V> => Object.fromEntries(Object.entries(l).flatMap(([k, [x, y, z]]) => [[`${k}L`, [x, y, z]], [`${k}R`, [-x, y, z]]]));
const trunk = (z: number[], top: number[], low: number[]): Record<string, V> => Object.fromEntries(z.flatMap((v, i) => [[`top${i}`, [0, top[i], v]], [`low${i}`, [0, low[i], v]]]));
const wide = (r: { trunk: number; neck: number; nape: number; head: number; nose: number; thigh: number; joint: number; shank: number }) => Object.fromEntries(JOINTS.map((j) => [j, /^(top|low)/.test(j) ? r.trunk : j === 'neck' ? r.neck : j === 'nape' ? r.nape : j === 'head' ? r.head : j === 'nose' ? r.nose : j === 'crown' ? 0.03 : /^horn|^tine/.test(j) ? 0.035 : /^(sho|hip)/.test(j) ? r.thigh : /^(elb|sti)/.test(j) ? r.joint : r.shank])) as Record<Joint, number>;
export const SHAPES: Record<Carcass, Shape> = {
  deer: {
    at: { ...trunk([0.3, 0.03, -0.24, -0.5], [0.06, 0.04, 0.04, 0.05], [-0.1, -0.13, -0.12, -0.05]), neck: [0, 0.179, 0.432], nape: [0, 0.324, 0.487], head: [0, 0.6, 0.54], nose: [0, 0.73, 0.79], crown: [0, 0.76, 0.43], hornL: [0.27, 0.77, 0.56], hornR: [-0.27, 0.77, 0.56], tineL: [0.2, 0.86, 0.46], tineR: [-0.2, 0.86, 0.46], ...both({ sho: [0.124, -0.049, 0.321], elb: [0.124, -0.201, 0.231], kne: [0.12, -0.526, 0.227], toe: [0.12, -0.83, 0.235], hip: [0.11, 0.054, -0.543], sti: [0.138, -0.208, -0.43], hoc: [0.125, -0.457, -0.67], hof: [0.145, -0.8, -0.62] }) } as Record<string, V> as Record<Joint, V>,
    thick: wide({ trunk: 0.165, neck: 0.11, nape: 0.085, head: 0.08, nose: 0.06, thigh: 0.085, joint: 0.07, shank: 0.034 }),
  },
  boar: {
    at: { ...trunk([0.16, -0.04, -0.24, -0.44], [0.49, 0.45, 0.44, 0.43], [0.38, 0.35, 0.35, 0.37]), neck: [0, 0.47, 0.201], nape: [0, 0.475, 0.29], head: [0, 0.475, 0.4], nose: [0, 0.4, 0.65], crown: [0, 0.58, 0.36], hornL: [0.07, 0.55, 0.38], hornR: [-0.07, 0.55, 0.38], tineL: [0.05, 0.57, 0.36], tineR: [-0.05, 0.57, 0.36], ...both({ sho: [0.074, 0.385, 0.148], elb: [0.074, 0.275, 0.053], kne: [0.069, 0.143, 0.079], toe: [0.063, 0.03, 0.095], hip: [0.074, 0.427, -0.453], sti: [0.074, 0.238, -0.432], hoc: [0.074, 0.158, -0.532], hof: [0.084, 0.035, -0.505] }) } as Record<string, V> as Record<Joint, V>,
    thick: wide({ trunk: 0.125, neck: 0.13, nape: 0.12, head: 0.1, nose: 0.06, thigh: 0.07, joint: 0.055, shank: 0.03 }),
  },
};
/** How easily each is moved: the trunk is the weight, a hoof is nothing. */
const LIGHT = JOINTS.map((j) => (/^(top|low)/.test(j) ? 0.12 : /^(neck|sho|hip)/.test(j) ? 0.25 : /^(nape|head)/.test(j) ? 0.45 : /^(elb|sti|nose|crown)/.test(j) ? 0.7 : 1.3));
/** The parts between two weights, which others lie against. The trunk is not in the way of its own shoulders. */
const LIMB: readonly [Joint, Joint][] = [['elbL', 'kneL'], ['kneL', 'toeL'], ['elbR', 'kneR'], ['kneR', 'toeR'], ['stiL', 'hocL'], ['hocL', 'hofL'], ['stiR', 'hocR'], ['hocR', 'hofR'], ['head', 'nose']];
const TRUNK: readonly [Joint, Joint][] = [['top0', 'top1'], ['top1', 'top2'], ['top2', 'top3'], ['low0', 'low1'], ['low1', 'low2'], ['low2', 'low3']];
const BARS: readonly [Joint, Joint][] = [...TRUNK, ['top0', 'neck'], ['neck', 'nape'], ['nape', 'head'], ['shoL', 'elbL'], ['shoR', 'elbR'], ['hipL', 'stiL'], ['hipR', 'stiR'], ...LIMB], OWN = BARS.length - LIMB.length, HORN = JOINTS.map((j) => /^horn|^tine/.test(j)), FROM = BARS.map(([a]) => I[a]), TO = BARS.map(([, b]) => I[b]);
const TICK = 1 / 90, GRAVITY = 9.8, ROUNDS = 10, /** Which bars could touch is looked up every few ticks, with this much to spare (m). */ NEAR = 0.07, AGAIN = 3;

/** Two weights that stay between `min` and `max` apart. `soft`: only a wish. */
type Tie = { a: number; b: number; min: number; max: number; soft: number };
/** Where nothing goes in: moves a ball out, or leaves it. Returns whether it touches. */
export type Solid = (p: Float64Array, i: number, r: number) => boolean;
export type Put = { kind: Carcass; size: number; horns: boolean; /** The middle of its trunk. */ x: number; y: number; z: number; /** Which way its nose points, from above; and how it is rolled: 0 on its feet, a quarter turn on its side. */ yaw: number; roll: number; /** How far its back gives where it hangs over something: 0, as it lies on the ground, to 1. */ gives?: number };

export class Heap {
  p = new Float64Array(0); private old = new Float64Array(0); private r: number[] = []; private ties: Tie[] = []; private horns: boolean[] = [];
  private quiet = 0; private since = 0; private near: Int32Array | null = null; private looked = 0; still = true;
  constructor(private solid: Solid) {}
  get count() { return this.p.length / 3 / N; }
  /** The last one is lifted off, and the others sink into the gap. */
  pop(): void { const n = Math.max(0, this.count - 1) * N; this.p = this.p.slice(0, n * 3); this.old = this.old.slice(0, n * 3); this.r.length = n; this.ties = this.ties.filter((t) => t.a < n); this.horns.pop(); this.wake(); }
  /** Something around them has changed. */
  wake(): void { this.near = null; this.quiet = this.since = 0; this.still = this.count === 0; }
  clear(): void { this.p = this.old = new Float64Array(0); this.r = []; this.ties = []; this.horns = []; this.still = true; }
  /** Lays one more on it, already limp and on its way down. `ahead` and `aside`: how it moves as it goes (m/s). */
  add(w: Put, down = 1.2, ahead = 0, aside = 0): void {
    const s = SHAPES[w.kind], from = this.count * N, p = new Float64Array(this.p.length + N * 3), old = new Float64Array(p.length), mid = (s.at.top1[1] + s.at.low1[1]) / 2, cy = Math.cos(w.yaw), sy = Math.sin(w.yaw), cr = Math.cos(w.roll), sr = Math.sin(w.roll);
    p.set(this.p); old.set(this.old);
    JOINTS.forEach((j, i) => {
      const x = s.at[j][0] * w.size, y = (s.at[j][1] - mid) * w.size, z = (s.at[j][2] + 0.1) * w.size, u = x * cr - y * sr, v = x * sr + y * cr, q = (from + i) * 3;
      p[q] = w.x + u * cy + z * sy; p[q + 1] = w.y + v; p[q + 2] = w.z - u * sy + z * cy; const high = 1 + v / w.size; // the top goes over first
      old[q] = p[q] - (ahead * sy + aside * high * cy) * TICK; old[q + 1] = p[q + 1] + down * TICK; old[q + 2] = p[q + 2] - (ahead * cy - aside * high * sy) * TICK;
      this.r.push(s.thick[j] * w.size);
    });
    this.p = p; this.old = old; this.horns.push(w.horns); this.join(from, w.gives ?? 0); this.wake();
  }
  private far(a: number, b: number) { const p = this.p; return Math.hypot(p[a * 3] - p[b * 3], p[a * 3 + 1] - p[b * 3 + 1], p[a * 3 + 2] - p[b * 3 + 2]); }
  private join(from: number, gives: number) {
    const id = (j: Joint) => from + I[j], d = (a: Joint, b: Joint) => this.far(id(a), id(b)), tie = (a: Joint, b: Joint, lo: number, hi: number, soft = 1) => { const l = d(a, b); this.ties.push({ a: id(a), b: id(b), min: l * lo, max: l * hi, soft }); }, bone = (a: Joint, b: Joint) => tie(a, b, 1, 1), reach = (a: Joint, m: Joint, b: Joint, lo: number, hi: number, soft = 1) => { const l = d(a, m) + d(m, b); this.ties.push({ a: id(a), b: id(b), min: l * lo, max: l * hi, soft }); };
    // the ribs are nearly one piece, the loin gives
    for (const i of [0, 1, 2, 3]) bone(`top${i}` as Joint, `low${i}` as Joint);
    for (const i of [0, 1, 2]) { const [a, b, c, e] = [`top${i}`, `low${i}`, `top${i + 1}`, `low${i + 1}`] as Joint[], g = i === 0 ? 0.01 : 0.05; tie(a, c, 1 - g, 1 + g); tie(b, e, 1 - g * 1.6 - gives * 0.14, 1 + g * 1.6); tie(a, e, 1 - g - gives * 0.07, 1 + g); tie(b, c, 1 - g - gives * 0.07, 1 + g); }
    for (const s of ['top', 'low'] as const) { tie(`${s}0`, `${s}2`, 0.965 - gives * 0.16, 1.02); tie(`${s}1`, `${s}3`, 0.93 - gives * 0.13, 1.03); tie(`${s}0`, `${s}3`, 0.93 - gives * 0.3, 1.03); }
    // the neck hangs, and the head on it
    for (const [t, lo, hi] of [['top0', 0.72, 1.3], ['low0', 0.8, 1.12], ['top1', 0.86, 1.1], ['low1', 0.86, 1.08]] as [Joint, number, number][]) tie(t, 'neck', lo, hi);
    bone('neck', 'nape'); bone('nape', 'head'); reach('neck', 'nape', 'head', 0.8, 1); tie('nape', 'top0', 0.62, 1.35); tie('nape', 'low0', 0.62, 1.18); tie('head', 'top0', 0.5, 1.3); tie('head', 'low0', 0.5, 1.2);
    bone('head', 'nose'); bone('head', 'crown'); bone('nose', 'crown'); tie('nose', 'nape', 0.72, 1.08); tie('crown', 'nape', 0.78, 1.12);
    for (const h of ['hornL', 'hornR', 'tineL', 'tineR'] as const) for (const o of ['head', 'nose', 'crown'] as const) bone(h, o); bone('hornL', 'hornR'); bone('tineL', 'tineR'); bone('hornL', 'tineR'); bone('hornR', 'tineL');
    for (const [a, near] of [['sho', ['top0', 'low0', 'top1', 'low1']], ['hip', ['top3', 'low3', 'top2', 'low2']]] as const) { bone(`${a}L`, `${a}R`); for (const s of ['L', 'R'] as const) for (const t of near) tie(`${a}${s}`, t, 0.97, 1.03); }
    for (const s of ['L', 'R'] as const) {
      const [sho, elb, kne, toe, hip, sti, hoc, hof] = ['sho', 'elb', 'kne', 'toe', 'hip', 'sti', 'hoc', 'hof'].map((k) => `${k}${s}` as Joint);
      bone(sho, elb); bone(elb, kne); bone(kne, toe); bone(hip, sti); bone(sti, hoc); bone(hoc, hof);
      reach(sho, elb, kne, 0.55, 0.97); reach(elb, kne, toe, 0.4, 0.99); reach(hip, sti, hoc, 0.5, 0.95); reach(sti, hoc, hof, 0.45, 0.95);
      // a leg with nothing in it lies half bent, not straight out
      reach(elb, kne, toe, 0.5, 0.86, 0.02); reach(sho, elb, toe, 0.4, 0.8, 0.02); reach(hip, sti, hof, 0.4, 0.74, 0.02);
      // how far a leg swings, ahead and back and out
      tie(elb, 'low1', 0.7, 1.35); tie(elb, 'top0', 0.8, 1.12); tie(sti, 'low2', 0.62, 1.3); tie(sti, 'top3', 0.75, 1.15);
      const o = s === 'L' ? 'R' : 'L'; if (s === 'L') { tie('elbL', 'elbR', 0.6, 1.5); tie('stiL', 'stiR', 0.6, 1.6); tie('kneL', 'kneR', 0.3, 2.2); tie('hocL', 'hocR', 0.3, 2.2); } else tie(kne, `toe${o}`, 0.2, 9);
    }
  }
  /** Runs until all lie still. */
  settle(most = 5): this { while (!this.still && this.since < most) this.step(); this.still = true; return this; }
  private left = 0;
  update(dt: number): void { if (this.still) return; this.left = Math.min(0.1, this.left + dt); while (this.left >= TICK && !this.still) { this.left -= TICK; this.step(); } }

  private step() {
    const { p, old, r, ties } = this, n = p.length / 3, drag = 0.985; this.since += TICK;
    for (let i = 0; i < n * 3; i++) { const v = Math.max(-0.05, Math.min(0.05, (p[i] - old[i]) * drag)); old[i] = p[i]; p[i] += v - (i % 3 === 1 ? GRAVITY * TICK * TICK : 0); }
    if (!this.near || ++this.looked >= AGAIN) { this.near = this.neighbours(); this.looked = 0; }
    const { near } = this, rubs = new Uint8Array(n);
    for (let k = 0; k < ROUNDS; k++) {
      for (const t of ties) {
        const a = t.a * 3, b = t.b * 3, x = p[b] - p[a], y = p[b + 1] - p[a + 1], z = p[b + 2] - p[a + 2], l = Math.hypot(x, y, z) || 1e-6, want = l < t.min ? t.min : l > t.max ? t.max : l; if (want === l) continue;
        const wa = LIGHT[t.a % N], wb = LIGHT[t.b % N], g = (((l - want) / l) * t.soft) / (wa + wb);
        p[a] += x * g * wa; p[a + 1] += y * g * wa; p[a + 2] += z * g * wa; p[b] -= x * g * wb; p[b + 1] -= y * g * wb; p[b + 2] -= z * g * wb;
      }
      this.bend();
      for (let c = 0; c < near.length; c += 4) this.apart(near[c], near[c + 1], near[c + 2], near[c + 3], rubs);
      for (let i = 0; i < n; i++) if ((!HORN[i % N] || this.horns[Math.floor(i / N)]) && this.solid(p, i * 3, r[i])) rubs[i] = 1;
    }
    // what lies against something grips it, and does not bounce off
    let most = 0;
    for (let i = 0; i < n; i++) { const q = i * 3; if (rubs[i]) for (let k = 0; k < 3; k++) { const v = p[q + k] - old[q + k]; old[q + k] = p[q + k] - v * (Math.abs(v) < 0.0006 ? 0 : 0.72); } most = Math.max(most, Math.hypot(p[q] - old[q], p[q + 1] - old[q + 1], p[q + 2] - old[q + 2]) / TICK); }
    this.quiet = most < 0.06 ? this.quiet + TICK : 0; if (this.quiet > 0.2 || this.since > 5) this.still = true;
  }
  /** Bars of two bodies, or a limb and its own trunk, that are close enough to touch in this tick. */
  private neighbours(): Int32Array {
    const { p, r } = this, bodies = this.count, out: number[] = [], m = BARS.length, box = new Float64Array(bodies * m * 6), whole = new Float64Array(bodies * 6);
    for (let b = 0; b < bodies; b++) for (let k = 0; k < 3; k++) {
      let least = 9e9, most = -9e9;
      for (let i = 0; i < m; i++) { const u = b * N + FROM[i], v = b * N + TO[i], a = Math.min(p[u * 3 + k] - r[u], p[v * 3 + k] - r[v]) - NEAR / 2, z = Math.max(p[u * 3 + k] + r[u], p[v * 3 + k] + r[v]) + NEAR / 2, q = (b * m + i) * 6 + k; box[q] = a; box[q + 3] = z; least = Math.min(least, a); most = Math.max(most, z); }
      whole[b * 6 + k] = least; whole[b * 6 + k + 3] = most;
    }
    const meet = (q: Float64Array, a: number, b: number) => q[a] < q[b + 3] && q[b] < q[a + 3] && q[a + 1] < q[b + 4] && q[b + 1] < q[a + 4] && q[a + 2] < q[b + 5] && q[b + 2] < q[a + 5], add = (a: number, i: number, b: number, j: number) => out.push(a * N + FROM[i], a * N + TO[i], b * N + FROM[j], b * N + TO[j]);
    for (let a = 0; a < bodies; a++) {
      for (let i = OWN; i < m; i++) for (let j = 0; j < TRUNK.length; j++) if (meet(box, (a * m + i) * 6, (a * m + j) * 6)) add(a, i, a, j);
      for (let b = a + 1; b < bodies; b++) if (meet(whole, a * 6, b * 6)) for (let i = 0; i < m; i++) for (let j = 0; j < m; j++) if (meet(box, (a * m + i) * 6, (b * m + j) * 6)) add(a, i, b, j);
    }
    return Int32Array.from(out);
  }
  /** Two bars that run into each other go apart, the lighter one more. */
  private apart(a: number, b: number, c: number, d: number, rubs: Uint8Array) {
    const { p, r } = this, A = a * 3, B = b * 3, C = c * 3, D = d * 3, ux = p[B] - p[A], uy = p[B + 1] - p[A + 1], uz = p[B + 2] - p[A + 2], vx = p[D] - p[C], vy = p[D + 1] - p[C + 1], vz = p[D + 2] - p[C + 2], wx = p[A] - p[C], wy = p[A + 1] - p[C + 1], wz = p[A + 2] - p[C + 2];
    const uu = ux * ux + uy * uy + uz * uz, uv = ux * vx + uy * vy + uz * vz, vv = vx * vx + vy * vy + vz * vz, uw = ux * wx + uy * wy + uz * wz, vw = vx * wx + vy * wy + vz * wz, det = uu * vv - uv * uv, one = (v: number) => Math.min(1, Math.max(0, v));
    let s = det > 1e-9 ? one((uv * vw - vv * uw) / det) : 0.5; const t = one((uv * s + vw) / (vv || 1e-9)); s = one((uv * t - uw) / (uu || 1e-9));
    let x = wx + ux * s - vx * t, y = wy + uy * s - vy * t, z = wz + uz * s - vz * t, l = Math.hypot(x, y, z); const gap = r[a] + (r[b] - r[a]) * s + r[c] + (r[d] - r[c]) * t; if (l >= gap) return;
    if (l < 1e-5) { x = 0; y = 1; z = 0; l = 1; }
    const wa = LIGHT[a % N] * (1 - s) ** 2, wb = LIGHT[b % N] * s * s, wc = LIGHT[c % N] * (1 - t) ** 2, wd = LIGHT[d % N] * t * t, g = ((gap - l) / l) * 0.6 / (wa + wb + wc + wd || 1);
    const push = (i: number, k: number) => { p[i * 3] += x * k; p[i * 3 + 1] += y * k; p[i * 3 + 2] += z * k; rubs[i] = 1; };
    push(a, g * LIGHT[a % N] * (1 - s)); push(b, g * LIGHT[b % N] * s); push(c, -g * LIGHT[c % N] * (1 - t)); push(d, -g * LIGHT[d % N] * t);
  }
  /** Legs fold only the way they do on a deer: the elbow and the hock point back, the knee and the stifle ahead. */
  private bend() {
    const p = this.p;
    for (let b = 0; b < this.count; b++) for (const [ribs, chains] of FOLDS) {
      const { up, fore } = this.frame(b, ribs ? 0 : 2);
      for (const [ja, jm, je, sign] of chains) {
        const a = (b * N + ja) * 3, m = (b * N + jm) * 3, e = (b * N + je) * 3, ax = unit([p[e] - p[a], p[e + 1] - p[a + 1], p[e + 2] - p[a + 2]]), down = -dot(ax, up); if (down < -0.7) continue;
        const k = dot(ax, fore) / (1 + down), f = [0, 1, 2].map((i) => (fore[i] - (ax[i] - up[i]) * k) * sign), out = [0, 1, 2].reduce((n, i) => n + (p[m + i] - (p[a + i] + p[e + i]) / 2) * f[i], 0); if (out >= 0.01) continue;
        const g = (0.01 - out) * 0.35; for (let i = 0; i < 3; i++) { p[m + i] += f[i] * g; p[a + i] -= f[i] * g * 0.3; p[e + i] -= f[i] * g * 0.5; }
      }
    }
  }
  /** Which way a stretch of the trunk faces, from station `i` to the next: up out of its back, and ahead. */
  frame(body: number, i: number): { up: number[]; fore: number[] } {
    const p = this.p, at = (j: Joint) => { const q = (body * N + I[j]) * 3; return [p[q], p[q + 1], p[q + 2]]; }, [a, b, c, d] = [`top${i}`, `low${i}`, `top${i + 1}`, `low${i + 1}`].map((j) => at(j as Joint)), fore = unit([0, 1, 2].map((k) => a[k] + b[k] - c[k] - d[k])), high = [0, 1, 2].map((k) => a[k] - b[k] + c[k] - d[k]), lean = dot(high, fore);
    return { fore, up: unit(high.map((v, k) => v - fore[k] * lean)) };
  }
  at(body: number, j: Joint): [number, number, number] { const q = (body * N + I[j]) * 3; return [this.p[q], this.p[q + 1], this.p[q + 2]]; }
  /** How thick a joint is (m). */
  thick(body: number, j: Joint): number { return this.r[body * N + I[j]]; }
}
/** How high the middle of the trunk is when it stands (m, a grown one). */
export const STANDS = (Object.keys(SHAPES) as Carcass[]).reduce((o, k) => { const { at } = SHAPES[k]; return { ...o, [k]: (at.top1[1] + at.low1[1]) / 2 - Math.min(at.hofL[1], at.toeL[1]) + 0.04 }; }, {} as Record<Carcass, number>);
/** Uneven ground round a spot, as a solid. Looked up once, on a small grid. Heights over the spot itself. */
export function ground(heightAt: (x: number, z: number) => number, half = 1.8, n = 10): Solid {
  const grid = Array.from({ length: (n + 1) ** 2 }, (_, k) => heightAt(((k % (n + 1)) / n) * 2 * half - half, (Math.floor(k / (n + 1)) / n) * 2 * half - half)), cell = (v: number) => Math.min(n - 1e-6, Math.max(0, ((v + half) / (2 * half)) * n));
  return (p, i, r) => { const u = cell(p[i]), v = cell(p[i + 2]), a = Math.floor(u), b = Math.floor(v), s = u - a, t = v - b, k = b * (n + 1) + a, y = (grid[k] * (1 - s) + grid[k + 1] * s) * (1 - t) + (grid[k + n + 1] * (1 - s) + grid[k + n + 2] * s) * t + r; if (p[i + 1] >= y) return false; p[i + 1] = y; return true; };
}
const FOLDS = [[true, (['L', 'R'] as const).flatMap((s) => [[I[`sho${s}`], I[`elb${s}`], I[`kne${s}`], -1], [I[`elb${s}`], I[`kne${s}`], I[`toe${s}`], 1]])], [false, (['L', 'R'] as const).flatMap((s) => [[I[`hip${s}`], I[`sti${s}`], I[`hoc${s}`], 1], [I[`sti${s}`], I[`hoc${s}`], I[`hof${s}`], -1]])]] as [boolean, [number, number, number, number][]][];
const dot = (a: readonly number[], b: readonly number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (v: number[]) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
