/**
 * Draws one parked car from its numbers (`models.ts`). Every body here is our own: it follows no real make, only what cars of that sort and time have in common. Pure shapes, no page.
 * How it works: the lower body is one band round the car, seen from above a rounded box, with lines at a few heights and the wheel arches cut out of its foot. The hood and the trunk are lids
 * inside the band's upper edge. Posts, glass and a roof stand on it. Lamps, seams, bumpers and trim are pieces of the same band, a little further out, so they always lie on the skin.
 */
import type { CarPart } from '../../build/strip';
import type { Spec } from './models';

export type V = [number, number, number];
/** What a bit of it is made of. `paint` takes the color of the car, and `second` its other color. */
export type Stuff = 'paint' | 'second' | 'chrome' | 'steel' | 'black' | 'rubber' | 'cloth' | 'dash' | 'lamp' | 'red' | 'amber' | 'under' | 'plate' | 'tire' | 'rim' | 'wood' | 'glassy' | 'pale' | 'canvas' | 'wool' | 'orange' | 'brass';
/** Red, green and blue (linear), how rough, how metal, and how likely it rusts. */
export const STUFF: Record<Stuff, readonly [number, number, number, number, number, number]> = {
  paint: [1, 1, 1, 0.4, 0, 1], second: [1, 1, 1, 0.45, 0, 1], chrome: [0.25, 0.25, 0.25, 0.46, 0.7, 0.85], steel: [0.2, 0.2, 0.2, 0.5, 0.6, 0.8], black: [0.022, 0.022, 0.024, 0.6, 0, 0], rubber: [0.028, 0.028, 0.03, 0.75, 0, 0],
  cloth: [0.2, 0.165, 0.125, 0.95, 0, 0], dash: [0.12, 0.108, 0.095, 0.75, 0, 0], lamp: [0.3, 0.31, 0.29, 0.2, 0.1, 0], red: [0.13, 0.012, 0.01, 0.3, 0, 0], amber: [0.27, 0.085, 0.012, 0.32, 0, 0], under: [0.016, 0.015, 0.014, 0.95, 0, 0.35],
  plate: [0.2, 0.2, 0.185, 0.65, 0, 0.6], tire: [0.02, 0.02, 0.021, 0.92, 0, 0], rim: [0.21, 0.21, 0.205, 0.55, 0.45, 0.8], wood: [0.16, 0.075, 0.032, 0.6, 0, 0.15], glassy: [0.02, 0.024, 0.024, 0.18, 0, 0],
  // what the fire engine and the ambulance have besides (`rigs.ts`)
  pale: [0.4, 0.37, 0.3, 0.6, 0, 0.4], canvas: [0.27, 0.225, 0.15, 0.95, 0, 0], wool: [0.09, 0.1, 0.13, 0.98, 0, 0], orange: [0.36, 0.095, 0.02, 0.55, 0, 0.5], brass: [0.24, 0.16, 0.05, 0.42, 0.6, 0.2],
};
/** `body` is always there. The others can be taken off, one after the other. */
export type Piece = 'body' | CarPart;
export const PIECES: readonly Piece[] = ['body', 'wheels', 'engine', 'doors'];
/** One piece of a car: corners in the car's own metres (x forward, y up, z to its right), and triangles. `far` is what shows from afar, `near` the fine work. */
export class Shape {
  pos: number[] = []; nor: number[] = []; /** `STUFF`, by name, for each corner, and how likely this very spot rusts (0 to 1). */ what: Stuff[] = []; rust: number[] = []; /** 1: drawn as the mirror image of the other side. */ twin: number[] = []; idx: number[] = [];
  get triangles() { return this.idx.length / 3; }
}
/** Panes: four corners or a grid, with 0 to 1 across and up. `side`: which window in a door it is, for each corner, counted from 1; 0 for a windshield, which cracks but never falls out. */
export class Panes { pos: number[] = []; nor: number[] = []; uv: number[] = []; idx: number[] = []; side: number[] = []; sides = 0; }
export type Car = { spec: Spec; far: Record<Piece, Shape>; near: Record<Piece, Shape>; /** All of it goes with the doors. */ glass: Panes; /** What stays when they are off. */ still?: Panes; /** A few flat faces in the same shape, to throw its shadow. */ hull: { pos: number[]; idx: number[] }; /** Where the driver sits: the middle of the seat, in the car's own metres. */ seat: V };

const { PI, sin, cos, abs, min, max, hypot, sign } = Math, lerp = (a: number, b: number, t: number) => a + (b - a) * t, clamp = (v: number, a = 0, b = 1) => min(b, max(a, v)), smooth = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const unit = (v: V): V => { const l = hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }, cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const steps = (n: number, a = 0, b = 1) => Array.from({ length: n + 1 }, (_, i) => lerp(a, b, i / n));
/** A line through points [x, y], smooth where it bends. */
const through = (pts: readonly (readonly [number, number])[], soft = 0.12) => (x: number): number => {
  const at = (v: number) => { if (v <= pts[0][0]) return pts[0][1]; for (let i = 1; i < pts.length; i++) if (v <= pts[i][0]) return lerp(pts[i - 1][1], pts[i][1], (v - pts[i - 1][0]) / (pts[i][0] - pts[i - 1][0] || 1)); return pts[pts.length - 1][1]; };
  return (at(x - soft) + 2 * at(x) + at(x + soft)) / 4;
};

/** `lo`: as it looks from afar. About a tenth of the triangles, windows you cannot see through, and nothing inside. */
export function carOf(spec: Spec, lo = false): Car {
  const fresh = () => Object.fromEntries(PIECES.map((p) => [p, new Shape()])) as Record<Piece, Shape>, far = fresh(), near = fresh(), glass = new Panes(), still = new Panes();
  const { long, wide, high, sill, wheel, axles, cowl, head, rear, back } = spec, L = long / 2, W = wide / 2, bed = spec.bed, archR = wheel + spec.arch, mid: V = [0, 0.7, 0];
  const top = through(spec.line), R = 0.046 + spec.soft * 0.045;
  let into: Shape = far.body; const on = (s: Shape, draw: () => void) => { const was = into; into = s; draw(); into = was; };

  // ---------- the band ----------
  const noseX = (y: number) => L - spec.nose * smooth(0.45, 0.95, y) - 0.03 * smooth(0.42, 0.2, y), tailX = (y: number) => -L + spec.tail * smooth(0.45, 1, y) + 0.03 * smooth(0.42, 0.2, y);
  const width = (y: number) => { const h = (y - sill) / (spec.belt - sill); return W * (1 - (0.014 + 0.025 * spec.soft) * (h - 0.55) ** 2 * 4 - 0.05 * smooth(0.25, -0.1, h) - 0.022 * smooth(0.6, 1.05, h)); };
  const fold = (n: number) => { const f = steps(240, 0, PI / 2), p = f.map((a): [number, number] => [Math.pow(cos(a), 2 / n), Math.pow(sin(a), 2 / n)]), far_ = [0]; for (let i = 1; i < p.length; i++) far_.push(far_[i - 1] + hypot((p[i][0] - p[i - 1][0]) * spec.corner, (p[i][1] - p[i - 1][1]) * W)); return (t: number) => { const d = t * far_[240]; let i = 1; while (i < 240 && far_[i] < d) i++; const k = clamp((d - far_[i - 1]) / (far_[i] - far_[i - 1] || 1)); return [lerp(p[i - 1][0], p[i][0], k), lerp(p[i - 1][1], p[i][1], k)] as const; }; };
  const foldN = fold(spec.round[1]), foldT = fold(spec.round[0]), c = spec.corner;
  /** Seen from above at this height. q: 0 the middle of the tail, 1 to 2 the side, 3 the middle of the nose. `out`: further out than the skin (m). */
  const plan = (q: number, y: number, out: number): [number, number] => {
    const nx = noseX(y) + out, tx = tailX(y) - out, w = width(y) + out;
    if (q <= 1) { const [a, b] = foldT(q); return [tx + c - c * a, w * b]; } if (q >= 2) { const [a, b] = foldN(3 - q); return [nx - c + c * a, w * b]; }
    const t = q - 1, x = lerp(tx + c, nx - c, t); return [x, w * (1 - 0.004 * (2 * t - 1) ** 4)];
  };
  const low = (x: number) => { let y = lerp(sill, spec.chin, smooth(L - 0.55, L - 0.2, abs(x))); for (const a of axles) if (abs(x - a) < archR) y = max(y, wheel * 0.9 + Math.sqrt(archR ** 2 - (x - a) ** 2) * spec.flat); return y; };
  const qAt = (x: number) => { let a = 0, b = 3; for (let i = 0; i < 26; i++) { const m = (a + b) / 2; if (plan(m, 0.65, 0)[0] < x) a = m; else b = m; } return (a + b) / 2; };
  /** On the skin at q and this height. */
  const skinAt = (q: number, y: number, out = 0): V => { const [x, z] = plan(q, y, out); return [x, y, z]; };
  const few = (n: number) => (lo ? max(1, Math.round(n / 4)) : n), thin = (l: number[], keep: number[]) => (lo ? keep.map((i) => l[i]) : l);
  const band = (q: number, v: number): V => { const [x0] = plan(q, 0.65, 0), y0 = low(x0), y1 = top(x0), inset = v > 0.9 ? R * (1 - Math.sqrt(max(0, 1 - ((v - 0.9) / 0.1) ** 2))) : 0, y = v > 0.9 ? lerp(y1 - R, y1, (v - 0.9) / 0.1) : lerp(y0, y1 - R, v / 0.9), [x, z] = plan(q, y, -inset); return [x, y, z]; };
  /** How likely it rusts there: along the foot, round the arches, and where water stands. */
  const eaten = (x: number, y: number) => { let k = smooth(0.22, 0, y - low(x)) * 0.9; for (const a of axles) k = max(k, smooth(archR + 0.16, archR, hypot(x - a, y - wheel * 0.9)) * 0.95); return max(k, smooth(0.06, 0, top(x) - y) * 0.42, 0.05 + 0.2 * smooth(0.3, 0.1, y - low(x))); };

  // ---------- how things are put down ----------
  type Way = { stuff: Stuff; /** Only one side; else its mirror image as well. */ one?: boolean; inward?: boolean; rust?: number | ((p: V) => number); /** What it lies round, if that is not the middle of the car. */ core?: (u: number, v: number) => V };
  /** A smooth skin over a grid of points. */
  const skin = (us: number[], vs: number[], f: (u: number, v: number) => V, o: Way) => {
    const e = 1e-3, n = us.length, m = vs.length, pts: V[] = [], nor: V[] = [], [u0, u1, v0, v1] = [min(...us), max(...us), min(...vs), max(...vs)];
    for (const u of us) for (const v of vs) {
      const p = f(u, v), du = (u1 - u0) * e * 4, dv = (v1 - v0) * e * 4, a = sub(f(min(u1, u + du), v), f(max(u0, u - du), v)), b = sub(f(u, min(v1, v + dv)), f(u, max(v0, v - dv)));
      const heart = o.core ? o.core(u, v) : mid; let k = unit(cross(a, b)); if (hypot(...a) < 1e-9 || hypot(...b) < 1e-9) k = unit(sub(p, heart)); if (dot(k, sub(p, heart)) < 0 !== !!o.inward) k = [-k[0], -k[1], -k[2]]; pts.push(p); nor.push(k);
    }
    for (const s of o.one ? [1] : [1, -1]) {
      const base = into.pos.length / 3; pts.forEach((p, i) => { into.pos.push(p[0], p[1], p[2] * s); into.nor.push(nor[i][0], nor[i][1], nor[i][2] * s); into.what.push(o.stuff); into.twin.push(s < 0 ? 1 : 0); into.rust.push(typeof o.rust === 'function' ? o.rust(p) : o.rust ?? 0.2); });
      for (let i = 0; i < n - 1; i++) for (let j = 0; j < m - 1; j++) {
        const a = i * m + j, b = a + m, quad = [a, b, b + 1, a + 1], g = cross(sub(pts[b], pts[a]), sub(pts[a + 1], pts[a])), g2 = cross(sub(pts[b + 1], pts[b]), sub(pts[a + 1], pts[b])), w: V = [g[0] + g2[0], g[1] + g2[1], g[2] + g2[2]], turn = dot(w, [nor[a][0] + nor[b + 1][0], nor[a][1] + nor[b + 1][1], nor[a][2] + nor[b + 1][2]]) < 0 !== (s < 0);
        const [A, B, C, D] = turn ? [...quad].reverse() : quad; if (hypot(...w) > 1e-10) into.idx.push(base + A, base + B, base + C, base + A, base + C, base + D);
      }
    }
  };
  const quad = (a: V, b: V, c_: V, d: V, stuff: Stuff, o: Partial<Way> = {}) => skin([0, 1], [0, 1], (u, v) => { const p: V = [0, 0, 0]; for (let i = 0; i < 3; i++) p[i] = lerp(lerp(a[i], b[i], u), lerp(d[i], c_[i], u), v); return p; }, { stuff, ...o });
  /** A box, its middle at `at`. */
  const box = (at: V, size: V, stuff: Stuff, o: { one?: boolean; rust?: number; /** Leans back (radians). */ lean?: number; /** Narrower at the top. */ slim?: number } = {}) => {
    const [a, b, d] = size.map((s) => s / 2), cl = cos(o.lean ?? 0), sl = sin(o.lean ?? 0), k = 1 - (o.slim ?? 0), P = (x: number, y: number, z: number): V => { const t = y > 0 ? k : 1, X = x * t, Z = z * t; return [at[0] + X * cl - y * sl, at[1] + X * sl + y * cl, at[2] + Z]; };
    for (const s of o.one ? [1] : [1, -1]) for (const [q, n] of [[[P(-a, -b, d), P(a, -b, d), P(a, b, d), P(-a, b, d)], [0, 0, 1]], [[P(a, -b, -d), P(-a, -b, -d), P(-a, b, -d), P(a, b, -d)], [0, 0, -1]], [[P(a, -b, d), P(a, -b, -d), P(a, b, -d), P(a, b, d)], [cl, sl, 0]], [[P(-a, -b, -d), P(-a, -b, d), P(-a, b, d), P(-a, b, -d)], [-cl, -sl, 0]], [[P(-a, b, d), P(a, b, d), P(a, b, -d), P(-a, b, -d)], [-sl, cl, 0]], [[P(-a, -b, -d), P(a, -b, -d), P(a, -b, d), P(-a, -b, d)], [sl, -cl, 0]]] as [V[], V][]) {
      const base = into.pos.length / 3; for (const p of q) { into.pos.push(p[0], p[1], p[2] * s); into.nor.push(n[0], n[1], n[2] * s); into.what.push(stuff); into.twin.push(s < 0 ? 1 : 0); into.rust.push(o.rust ?? 0.2); } into.idx.push(...(s > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]).map((i) => i + base));
    }
  };
  /** A box with all its edges round. */
  const pod = (at: V, [a, b, d]: V, stuff: Stuff, o: { one?: boolean; rust?: number } = {}) => { const e = 0.36, f = (v: number) => sign(v) * Math.pow(abs(v), e); skin(steps(12, 0, PI * 2), steps(4, -PI / 2, PI / 2), (u, v) => [at[0] + (a / 2) * f(cos(v)) * f(cos(u)), at[1] + (b / 2) * f(sin(v)), at[2] + (d / 2) * f(cos(v)) * f(sin(u))], { stuff, ...o, core: () => at }); };
  /** A piece of the skin, further out: q0 to q1 round the car and y0 to y1 up it. `deep`: with an upper, a lower and two end faces, as a bumper has. */
  const strip = (q0: number, q1: number, y0: number | ((x: number) => number), y1: number | ((x: number) => number), out_: number, stuff: Stuff, o: { deep?: boolean; n?: number; one?: boolean; rust?: number; bulge?: number } = {}) => {
    const out = out_ + (lo ? 0.035 : 0), bot = typeof y0 === 'function' ? y0 : () => y0, hi = typeof y1 === 'function' ? y1 : () => y1, n = few(o.n ?? max(1, Math.ceil(abs(q1 - q0) * 9))), P = (q: number, v: number, k = 1): V => { const [x] = plan(q, 0.65, 0), y = lerp(bot(x), hi(x), v); return skinAt(q, y, out * k + (o.bulge ?? 0) * sin(v * PI)); }, w = { stuff, one: o.one, rust: o.rust ?? 0.2 }, qs = steps(n, q0, q1);
    skin(qs, lo ? [0, 1] : o.bulge ? steps(4) : steps(max(1, Math.ceil(abs(hi(0) - bot(0)) / 0.07))), P, w); // as many rows as the side is curved, or it sinks into it if (!o.deep) return;
    for (const v of [0, 1]) { const m: V = [0, v ? -9 : 9, 0]; const was = [...mid]; mid[0] = 0; mid[1] = m[1]; mid[2] = 0; skin(qs, [0, 1], (q, k) => P(q, v, 1 - k), w); mid[0] = was[0]; mid[1] = was[1]; mid[2] = was[2]; }
  };
  /** A round thing whose axis runs across the car. `rows`: [along the axis (outward), radius]. */
  const turned = (at: V, rows: readonly (readonly [number, number])[], stuff: Stuff, n0: number, o: { one?: boolean; rust?: number; axis?: 'z' | 'x'; ground?: number } = {}) => {
    const n = lo ? 8 : n0;
    for (const s of o.one ? [1] : [1, -1]) {
      const base = into.pos.length / 3; rows.forEach(([d, r], i) => {
        const p = rows[max(0, i - 1)], q = rows[min(rows.length - 1, i + 1)], dd = q[0] - p[0], dr = q[1] - p[1], l = hypot(dd, dr) || 1, nr = dd / l, nd = -dr / l;
        for (let k = 0; k <= n; k++) { const a = (k / n) * PI * 2, u = cos(a), v = sin(a); let P: V = o.axis === 'x' ? [at[0] + d, at[1] + v * r, at[2] + u * r] : [at[0] + u * r, at[1] + v * r, at[2] + d]; if (o.ground !== undefined && P[1] < o.ground + 0.05) { const sag = o.ground + 0.05 - P[1]; P = [P[0], max(o.ground, P[1]), P[2] + sign(d) * min(0.035, sag * 0.5)]; } const N: V = o.axis === 'x' ? [nd, v * nr, u * nr] : [u * nr, v * nr, nd]; into.pos.push(P[0], P[1], P[2] * s); into.nor.push(N[0], N[1], N[2] * s); into.what.push(stuff); into.twin.push(s < 0 ? 1 : 0); into.rust.push(o.rust ?? 0.3); }
      });
      const w = n + 1; for (let i = 0; i < rows.length - 1; i++) for (let k = 0; k < n; k++) { const a = base + i * w + k, b = a + w, flip = (o.axis === 'x') !== (s < 0), t = flip ? [a, b, a + 1, a + 1, b, b + 1] : [a, a + 1, b, a + 1, b + 1, b]; into.idx.push(...t); }
    }
  };
  const pane = (us: number[], vs: number[], f: (u: number, v: number) => V, one = false, glass_ = glass) => {
    const glass = glass_; if (lo) { on(glass === still ? far.body : far.doors, () => skin([us[0], us[us.length - 1]], [vs[0], vs[vs.length - 1]], f, { stuff: 'glassy', one })); return; }
    for (const s of one ? [1] : [1, -1]) { const base = glass.pos.length / 3, m = vs.length, side = one ? 0 : ++glass.sides; for (const u of us) for (const v of vs) { const e = 0.01, p = f(u, v), k = unit(cross(sub(f(u + e, v), f(u - e, v)), sub(f(u, v + e), f(u, v - e)))), g = dot(k, sub(p, mid)) < 0 ? -1 : 1; glass.pos.push(p[0], p[1], p[2] * s); glass.nor.push(k[0] * g, k[1] * g, k[2] * g * s); glass.uv.push((u - us[0]) / (us[us.length - 1] - us[0]), v); glass.side.push(side); }
      for (let i = 0; i < us.length - 1; i++) for (let j = 0; j < m - 1; j++) { const a = base + i * m + j, b = a + m; glass.idx.push(a, b, b + 1, a, b + 1, a + 1); } }
  };

  // ---------- the lower body ----------
  const qCowl = qAt(cowl - 0.02), qBack = qAt(back), [d0, d1] = spec.doors, qD0 = qAt(d0), qD1 = qAt(d1), rows = lo ? [0, 0.5, 0.9, 1] : [0, 0.2, 0.45, 0.7, 0.9, 0.925, 0.96, 1], rusty = (p: V) => eaten(p[0], p[1]);
  const cuts = (q0: number, q1: number) => { const all = [q0, q1, ...(lo ? [0, 0.6, 0.87, 1, 2, 2.13, 2.4, 3] : [0, 0.3, 0.55, 0.7, 0.8, 0.88, 0.94, 1, 2, 2.06, 2.12, 2.2, 2.3, 2.45, 2.7, 3])]; for (const a of axles) for (let i = 0, n = lo ? 4 : 10; i <= n; i++) all.push(qAt(a - cos((i / n) * PI) * archR * 0.9995)); return [...new Set(all.filter((q) => q >= q0 && q <= q1).map((q) => Math.round(q * 1e4) / 1e4))].sort((a, b) => a - b).filter((q, i, l) => i === 0 || q - l[i - 1] > 0.004 || q === q1); };
  const lower = spec.second ? (p: V) => p[1] < spec.second! : null;
  const sides = (q0: number, q1: number) => skin(cuts(q0, q1), rows, band, { stuff: 'paint', rust: rusty });
  on(far.body, () => { sides(0, qD0); sides(qD1, 3); }); on(far.doors, () => sides(qD0, qD1));
  void lower;
  // the arches from inside, and the floor
  on(far.body, () => {
    for (const a of axles) { const f = (t: number, k: number): V => { const x = a - cos(t * PI) * archR * 0.999, q = qAt(x), y = low(x), [px, pz] = plan(q, y, 0); return [px, y - k * 0.01, pz - k * 0.24]; }; const was = mid[1]; mid[1] = 5; skin(steps(lo ? 4 : 10), [0, 1], f, { stuff: 'under' }); mid[1] = was; }
    for (const [a, b] of [[-L + 0.12, axles[0] - archR], [axles[0] + archR, axles[1] - archR], [axles[1] + archR, L - 0.12]]) { const was = mid[1]; mid[1] = 9; skin([a, b], [0, 1], (x, t) => [x, sill + 0.015, t * W * 0.9], { stuff: 'under' }); mid[1] = was; }
    for (const a of axles) { const was = mid[1]; mid[1] = 9; skin([a - archR, a + archR], [0, 1], (x, t) => [x, sill + 0.2, t * (W - 0.24)], { stuff: 'under' }); mid[1] = was; }
  });

  // ---------- the lids: hood, trunk, or a bed ----------
  /** How far it arches there. It runs out towards the nose and the tail, or its edge would stand up in the middle. */
  const arched = (x: number, n: number, crown: number) => crown * (1 - n ** 2.4) * smooth(0.02, 0.5, L - abs(x));
  const lid = (qs: number[], crown: number, o: Way) => skin(qs, lo ? [0, 0.7, 1] : [0, 0.35, 0.65, 0.85, 0.95, 1], (q, t) => { const [x, y, z] = band(q, 1); return [x, y + arched(x, t, crown), z * t]; }, o);
  const between = (a: number, b: number) => [...new Set([a, ...(lo ? [2, 2.13, 2.4, 0.6, 0.87, 1] : [2, 2.08, 2.18, 2.3, 2.5, 2.75, 0.25, 0.5, 0.7, 0.84, 0.93, 1]).filter((q) => q > a + 0.02 && q < b - 0.02), ...(lo ? [] : steps(3, a, b)), b])].sort((x, y) => x - y), standing = (p: V) => 0.22 + 0.25 * smooth(0.25, 0, L - abs(p[0]));
  on(far.engine, () => lid(between(qCowl, 3), spec.crown, { stuff: 'paint', rust: standing }));
  on(far.body, () => { // under the hood
    const x0 = cowl - 0.05, x1 = L - 0.2, w = W - 0.24, y0 = sill + 0.12, f = (inward: boolean, draw: () => void) => { const was = [...mid]; if (inward) { mid[0] = (x0 + x1) / 2; mid[1] = 0.55; mid[2] = 0; } draw(); mid[0] = was[0]; mid[1] = was[1]; mid[2] = was[2]; };
    f(true, () => { quad([x0, y0, 0], [x1, y0, 0], [x1, y0, w], [x0, y0, w], 'under', { inward: true }); quad([x0, y0, w], [x1, y0, w], [x1, top(x1) - 0.06, w], [x0, top(x0) - 0.05, w], 'under', { inward: true }); for (const x of [x0, x1]) quad([x, y0, 0], [x, y0, w], [x, top(x) - 0.06, w], [x, top(x) - 0.06, 0], 'under', { inward: true }); });
  });
  const H = high, zt = spec.roof / 2, base = (x: number, k = 0): V => { const [px, y, pz] = band(qAt(x), 1); return [px, y - 0.004, pz - 0.02 - k]; };
  if (!bed) { if (back > -L + c * 0.6) on(far.body, () => lid(between(0, qBack), spec.crown * 0.7, { stuff: 'paint', rust: standing })); }
  else on(far.body, () => { // the open bed of a truck, with round rails
    const x0 = -L + 0.1, x1 = back - 0.02, w = W - 0.12, y0 = bed, was = [...mid]; mid[0] = (x0 + x1) / 2; mid[1] = y0 + 0.2; mid[2] = 0;
    quad([x0, y0, 0], [x1, y0, 0], [x1, y0, w], [x0, y0, w], 'paint', { inward: true, rust: 0.95 }); quad([x0, y0, w], [x1, y0, w], [x1, top(x1), w], [x0, top(x0), w], 'paint', { inward: true, rust: 0.6 }); for (const x of [x0, x1]) quad([x, y0, 0], [x, y0, w], [x, top(x), w], [x, top(x), 0], 'paint', { inward: true, rust: 0.6 });
    for (const a of [axles[0]]) { box([a, y0 + 0.12, W - 0.2], [0.9, 0.24, 0.2], 'paint', { rust: 0.7, slim: 0.1 }); } mid[0] = was[0]; mid[1] = was[1]; mid[2] = was[2];
    skin(between(0, qBack), [0, 1], (q, t) => { const [x, y, z] = band(q, 1); return [max(x, -L + 0.02) + (q < 1 ? 0 : 0), y, lerp(z, min(z, w), t)]; }, { stuff: 'paint', rust: 0.5 }); quad([-L + 0.03, top(-L), 0], [x0, top(-L), 0], [x0, top(-L), w], [-L + 0.03, top(-L), w], 'paint', { rust: 0.5 });
    if (!lo) for (let i = 0; i < 9; i++) box([(x0 + x1) / 2, y0 + 0.006, 0.07 + i * (w - 0.1) / 9], [x1 - x0 - 0.04, 0.012, 0.035], 'paint', { rust: 0.9 });
  });

  // ---------- posts, roof and glass ----------
  const rail = H - 0.075 - spec.soft * 0.02, Y0 = (x: number) => top(x) - 0.004;
  /** On the side above the belt: u from the back corner to the front one, v up. */
  const sideAt = (xb: number, xt: number, v: number, out = 0): V => { const b = base(xb), bow = spec.soft * 0.03 * sin(v * PI); return [lerp(b[0], xt, v), lerp(b[1], rail, v), lerp(b[2], zt, v) + bow + out]; };
  const post = (xb: number, xt: number, w0: number, stuff: Stuff, v0 = 0, v1 = 1, out = 0.004) => { for (const [k, dz] of [[0, 0], [1, -0.045]] as const) skin([0, 1], v0 === 0 && v1 === 1 && !lo ? steps(3) : [v0, v1], (u, v) => { const p = sideAt(xb + (u - 0.5) * w0, xt + (u - 0.5) * w0 * 0.9, v, out); return [p[0], p[1], p[2] + dz]; }, { stuff: k ? 'dash' : stuff, inward: !!k, rust: 0.3 }); for (const u of [0, 1]) skin([0, 1], [v0, v1], (k, v) => { const p = sideAt(xb + (u - 0.5) * w0, xt + (u - 0.5) * w0 * 0.9, v, out); return [p[0], p[1], p[2] - k * 0.045]; }, { stuff: 'black' }); };
  const { posts } = spec, first = posts[0], last = posts[posts.length - 1];
  on(far.body, () => {
    // the roof, round over its edges
    const edge = (t: number) => Math.pow(max(0, 1 - t ** (3.5 - spec.soft)), 1 / (2.7 - spec.soft * 0.7)), over = (x: number) => H - (spec.soft * 0.05 + 0.012) * abs((2 * (x - rear)) / (head - rear) - 1) ** 3.2;
    skin(thin([rear - 0.014, rear + 0.06, lerp(rear, head, 0.25), lerp(rear, head, 0.5), lerp(rear, head, 0.75), head - 0.06, head + 0.014], [0, 3, 6]), thin([0, 0.35, 0.62, 0.8, 0.9, 0.96, 0.99, 1], [0, 3, 7]), (x, t) => [x, lerp(rail - 0.012, over(x), edge(t)), zt * t + 0.012 * t ** 6], { stuff: 'paint', rust: (p) => 0.2 + 0.3 * smooth(0.1, 0, H - p[1] > 0.04 ? 0 : 0.1) });
    skin([rear, head], [0, 1], (x, t) => [x, rail - 0.03, zt * t], { stuff: 'cloth', inward: true });
    for (const [i, [xb, xt, w0, stuff]] of posts.entries()) post(xb, xt, w0, stuff ?? 'paint', 0, 1, i === 0 || i === posts.length - 1 ? 0.006 : 0.003);
    // the ledge under the windows
    skin(steps(few(6), back, cowl), [0, 1], (x, k) => { const b = base(x), [, y, z] = band(qAt(x), 1); return k ? [x, y, b[2] - 0.05] : [x, y, z]; }, { stuff: 'paint', rust: 0.4 });
  });
  const gx = spec.bow, screen = (xb: number, xt: number, s: number, yb: number) => (u: number, v: number): V => { const t = u * 2 - 1, b = base(xb), z = lerp(b[2] - 0.02, zt - 0.03, v); return [lerp(b[0], xt, v) + s * gx * (1 - t * t) * (1 - 0.4 * v), lerp(yb + (1 - t * t) * spec.crown * 0.8, rail + 0.022 * (1 - t * t), v), z * t]; };
  const front = screen(cowl - 0.02, head, 1, Y0(cowl)), behind = screen(back + 0.02, rear, -1, Y0(back));
  pane(steps(6), steps(2), front, true); pane(steps(6), steps(2), behind, true);
  on(far.body, () => { const e = (t: number) => Math.pow(max(0, 1 - abs(t) ** (3.5 - spec.soft)), 1 / (2.7 - spec.soft * 0.7)), lip = H - (spec.soft * 0.05 + 0.012); for (const [f, x] of [[front, head + 0.014], [behind, rear - 0.014]] as const) skin(steps(lo ? 2 : 8), [0, 1], (u, v) => { const t = u * 2 - 1, g = f(u, 0.985), o: V = [x, lerp(rail - 0.012, lip, e(t)), zt * t + 0.012 * sign(t) * abs(t) ** 6]; return v ? o : g; }, { stuff: 'paint', one: true, rust: 0.35 }); });
  for (let i = 0; i < posts.length - 1; i++) { const [a, at, aw] = posts[i], [b, bt, bw] = posts[i + 1]; if (spec.blind?.includes(i)) { on(far.body, () => skin([0, 1], steps(3), (u, v) => sideAt(lerp(a, b, u), lerp(at, bt, u), v, 0.001), { stuff: 'paint', rust: 0.3 })); continue; } pane([0, 1], steps(2), (u, v) => sideAt(lerp(a + aw / 2, b - bw / 2, u), lerp(at + aw * 0.45, bt - bw * 0.45, u), v, -0.012)); }

  // ---------- fine work ----------
  const fine = (p: Piece, draw: () => void) => { if (!lo) on(near[p], draw); };
  const seamAt = (x: number, y0: number, y1: number) => { const q = qAt(x), w = 0.0045 / ((plan(1.6, 0.65, 0)[0] - plan(1.4, 0.65, 0)[0]) / 0.2); skin([q - w, q + w], steps(9), (s, v) => { const [px] = plan(q, 0.65, 0), y = lerp(max(y0, low(px) + 0.004), min(y1, top(px) - 0.012), v); return skinAt(s, y, 0.0035); }, { stuff: 'black' }); };
  fine('doors', () => {
    for (const x of spec.seams) seamAt(x, sill + 0.03, 9); strip(qAt(spec.seams[0]), qAt(spec.seams[spec.seams.length - 1]), sill + 0.055, sill + 0.063, 0.0035, 'black');
    for (const x of spec.handles) { const q = qAt(x), y = top(x) - spec.handleY; strip(q - 0.022, q + 0.022, y - 0.022, y + 0.018, 0.002, 'black', { n: 1 }); strip(q - 0.02, q + 0.02, y - 0.008, y + 0.012, 0.018, spec.trim === 'black' ? 'black' : 'chrome', { deep: true, n: 1 }); }
    { const x = posts[posts.length - 1][0] - 0.13, b = base(x); const m: V = [x, b[1] + 0.095, b[2] + 0.115]; pod(m, [0.085, 0.105, 0.17], spec.trim === 'chrome' ? 'chrome' : 'black'); quad([m[0] - 0.044, m[1] - 0.035, m[2] - 0.062], [m[0] - 0.044, m[1] - 0.035, m[2] + 0.062], [m[0] - 0.044, m[1] + 0.036, m[2] + 0.058], [m[0] - 0.044, m[1] + 0.036, m[2] - 0.058], 'lamp'); box([x + 0.015, b[1] + 0.035, b[2] + 0.03], [0.045, 0.045, 0.08], 'black', { slim: 0.2 }); }
  });
  fine('body', () => {
    const gasket = (f: (u: number, v: number) => V, s: number) => { const ring = (st: Stuff, w: number, z: number, in_: number) => { const o = (p: V): V => [p[0] + s * z, p[1] + z * 0.7, p[2]], k = 0.45; for (const [c_, d] of [[in_ - 0.015, in_ + w], [1 - in_ - w, 1.005 - in_]] as const) skin(steps(6, in_ * k, 1 - in_ * k), [c_, d], (u, v) => o(f(u, v)), { stuff: st, one: true }); for (const [a, b] of [[in_ * k, (in_ + w) * k], [1 - (in_ + w) * k, 1 - in_ * k]]) skin([a, b], steps(2, in_, 1 - in_), (u, v) => o(f(u, v)), { stuff: st, one: true }); }; ring('black', 0.05, 0.004, 0); if (spec.trim === 'chrome') ring('chrome', 0.018, 0.0065, 0.016); };
    gasket(front, 1); gasket(behind, -1);
    // trim round the side windows and a gutter over them
    const st: Stuff = spec.trim === 'chrome' ? 'chrome' : 'black'; skin(steps(5, last[0], first[0]), [0, 1], (x, k) => { const b = base(x); return [x, b[1] + 0.006 + k * 0.022, b[2] + 0.009]; }, { stuff: st }); skin(steps(4), [0, 1], (u, k) => { const x = lerp(first[1], last[1], u); return [x, rail - 0.03 + k * 0.03, zt + 0.014]; }, { stuff: st });
    // the lines round the lids
    skin(between(qCowl, 3).filter((q) => q > qCowl + 0.015 && q < 2.97), [0, 1], (q, k) => { const [x, y, z] = band(q, 1), n = 0.965 + k * 0.008; return [x, y + arched(x, n, spec.crown) + 0.004, z * n]; }, { stuff: 'black' });
    if (!bed && back > -L + c * 0.6) skin(between(0, qBack).filter((q) => q > 0.03 && q < qBack - 0.015), [0, 1], (q, k) => { const [x, y, z] = band(q, 1), n = 0.93 + k * 0.009; return [x, y + arched(x, n, spec.crown * 0.7) + 0.004, z * n]; }, { stuff: 'black' });
    // wipers
    for (const t of [0.24, 0.62]) { const a = front(t, 0.03), b = front(t + 0.3, 0.075); quad([a[0] + 0.012, a[1] + 0.012, a[2]], [b[0] + 0.012, b[1] + 0.012, b[2]], [b[0] + 0.01, b[1] + 0.03, b[2]], [a[0] + 0.01, a[1] + 0.03, a[2]], 'black', { one: true }); }
  });
  on(far.body, () => {
    // bumpers
    const { y, tall, out, stuff, wrap } = spec.bumper; for (const [q0, q1] of [[3 - wrap, 3], [0, wrap]]) { strip(q0, q1, y - tall / 2, y + tall / 2, out, stuff, { deep: true, n: 8, rust: 0.6, bulge: stuff === 'chrome' ? 0.015 : 0.006 }); }
    // lamps and the grille
    const G = spec.face; strip(3 - G.lamps[0], 3 - G.lamps[1], G.lamps[2], G.lamps[3], 0.007, 'lamp', { n: 4 }); if (G.grille) strip(3 - G.grille[0], 3, G.grille[1], G.grille[2], 0.004, 'black', { n: 4 });
    const T = spec.rump; strip(T.lamps[0], T.lamps[1], T.lamps[2], T.lamps[3], 0.007, 'red', { n: 3 });
  });
  fine('body', () => {
    const G = spec.face, T = spec.rump, { bumper: B } = spec, trim: Stuff = G.trim ?? (spec.trim === 'black' ? 'black' : 'chrome');
    const frame = (q0: number, q1: number, y0: number, y1: number, st: Stuff, w = 0.012) => { const dq = w * 0.9; strip(q0 - dq, q1 + dq, y1, y1 + w, 0.013, st, { deep: true, n: 4 }); strip(q0 - dq, q1 + dq, y0 - w, y0, 0.013, st, { deep: true, n: 4 }); for (const q of [q0 - dq / 2, q1 + dq / 2]) strip(q - dq / 2, q + dq / 2, y0, y1, 0.013, st, { deep: true, n: 1 }); };
    frame(3 - G.lamps[0], 3 - G.lamps[1], G.lamps[2], G.lamps[3], trim); if (G.split) { const m = 3 - (G.lamps[0] + G.lamps[1]) / 2; strip(m - 0.008, m + 0.008, G.lamps[2], G.lamps[3], 0.012, trim, { n: 1 }); }
    if (G.grille) { const [q, y0, y1] = G.grille, n = G.bars; for (let i = 0; i < n; i++) { const y = lerp(y0, y1, (i + 0.5) / n); strip(3 - q, 3, y - 0.005, y + 0.005, 0.014, trim, { deep: true, n: 4 }); } for (let i = 1; i < G.ribs; i++) { const u = 3 - (q * i) / G.ribs; strip(u - 0.004, u + 0.004, y0, y1, 0.01, trim, { n: 1 }); } if (n) frame(3 - q, 3, y0, y1, trim, 0.016); }
    if (G.blink) strip(3 - G.blink[0], 3 - G.blink[1], G.blink[2], G.blink[3], G.blink[4] ?? 0.009, 'amber', { n: 3 });
    if (T.amber) strip(T.amber[0], T.amber[1], T.lamps[2], T.lamps[3], 0.009, 'amber', { n: 2 }); if (T.white) strip(T.white[0], T.white[1], T.lamps[2], T.lamps[3], 0.009, 'lamp', { n: 2 }); frame(T.lamps[0], T.lamps[1], T.lamps[2], T.lamps[3], 'black', 0.008);
    for (const [q, y] of [[0, T.plate], [3, B.y]]) strip(q ? 3 - 0.115 : 0, q ? 3 : 0.115, y - (q ? min(0.075, B.tall * 0.44) : 0.075), y + (q ? min(0.075, B.tall * 0.44) : 0.075), q ? B.out + (B.rubber ? 0.03 : 0.02) : 0.012, 'plate', { deep: true, n: 1 });
    if (B.rubber) for (const [q0, q1] of [[3 - B.wrap + 0.01, 3], [0, B.wrap - 0.01]]) strip(q0, q1, B.y - 0.022, B.y + 0.028, B.out + 0.022, 'rubber', { deep: true, n: 10 });
    if (spec.rub) { const [y, w, st] = spec.rub; for (const [a, b] of [[wrapQ(0), qAt(axles[0] - archR - 0.02)], [qAt(axles[0] + archR + 0.02), qAt(axles[1] - archR - 0.02)], [qAt(axles[1] + archR + 0.02), 3 - B.wrap * 0.98]]) if (b > a) strip(a, b, y - w / 2, y + w / 2, 0.011, st, { deep: true }); }
    function wrapQ(_: number) { return B.wrap * 0.98; }
    // a lip round the wheel arches
    for (const a of axles) skin(steps(12), [0, 1], (t, k) => { const x = a - cos(t * PI) * archR * 0.999, X = a - cos(t * PI) * (archR + k * 0.026) * 0.999, y = low(x), q = qAt(X), yy = lerp(y, y + sin(t * PI) * 0.026, k), p = skinAt(q, max(yy, sill), 0.009 * (1 - k) + 0.001); return p; }, { stuff: spec.trim === 'chrome' ? 'chrome' : 'paint', rust: 1 });
    // the exhaust
    turned([-L + 0.02, sill + 0.03, -W * 0.52], [[-0.1, 0.022], [0.3, 0.022]], 'steel', 7, { one: true, axis: 'x', rust: 1 });
  });

  // ---------- inside ----------
  const floor = sill + 0.1, seatX = spec.seat, cush = floor + spec.sitting, zS = W * 0.44;
  if (!lo) on(far.body, () => { const was = mid[1]; mid[1] = 5; skin([back + 0.1, cowl], [0, 1], (x, t) => [x, floor, t * (W - 0.08)], { stuff: 'cloth', inward: true }); mid[1] = was; });
  if (!lo) on(far.doors, () => {
    const seats = (x: number, bench: boolean) => { for (const [z, w] of bench ? [[W * 0.42, W * 0.82]] : [[zS, 0.5]]) { box([x + 0.02, cush - 0.1, z], [0.52, 0.2, w], 'cloth', { lean: 0.09, slim: 0.05 }); box([x - 0.29, cush + 0.24, z], [0.15, 0.62, w * 0.98], 'cloth', { lean: 0.24, slim: 0.08 }); if (!bench) box([x - 0.4, cush + 0.62, z], [0.09, 0.17, 0.27], 'cloth', { lean: 0.2, slim: 0.1 }); } };
    seats(seatX, !!spec.bench); /** As far back as its top still fits under the rear window. */ const fits = (x: number) => max(x, lerp(back, rear, clamp((cush + 0.56 - Y0(back)) / (rail - Y0(back)))) + 0.52); if (spec.rows > 1) seats(fits(seatX - 0.86), true); if (spec.rows > 2) seats(fits(seatX - 1.65), true);
  });
  fine('doors', () => { // door cards
    skin(steps(4, d0, d1), [0, 1], (x, v) => { const [px, pz] = plan(qAt(x), 0.7, 0); return [px, lerp(sill + 0.1, top(x) - 0.02, v), pz - 0.07]; }, { stuff: 'dash', inward: true }); for (const x of spec.handles) { const b = base(x); box([x + 0.1, b[1] - 0.2, b[2] - 0.09], [0.34, 0.05, 0.06], 'cloth'); }
  });
  fine('body', () => {
    const dx = cowl - 0.2, dy = Y0(cowl); box([dx, dy - 0.13, 0], [0.34, 0.24, 2 * W - 0.2], 'dash', { one: true, slim: 0.06 }); box([dx - 0.12, dy + 0.005, -zS], [0.2, 0.08, 0.42], 'dash', { one: true, slim: 0.14 }); box([dx - 0.175, dy - 0.09, -zS], [0.012, 0.09, 0.32], 'black', { one: true }); box([dx - 0.176, dy - 0.13, 0.02], [0.012, 0.1, 0.24], 'black', { one: true });
    // the wheel, on its column
    const wx = dx - 0.33, wy = dy - 0.06, r = 0.19, tilt = 0.42, n = 18, ring = (a: number, b: number): V => { const rr = r + 0.014 * cos(b), h = 0.014 * sin(b), u = sin(a) * rr; return [wx + u * sin(tilt) * -1 + h * cos(tilt) * -1, wy + u * cos(tilt) - h * sin(tilt), -zS + cos(a) * rr]; }; skin(steps(n, 0, PI * 2), steps(5, 0, PI * 2), ring, { stuff: 'dash', one: true, core: (a) => [wx - sin(a) * r * sin(tilt), wy + sin(a) * r * cos(tilt), -zS + cos(a) * r] });
    box([wx, wy, -zS], [0.035, 0.07, 0.11], 'dash', { one: true, lean: 0.42 }); box([wx + 0.005, wy, -zS], [0.018, 0.035, 0.35], 'dash', { one: true, lean: 0.42 }); box([wx + 0.14, wy - 0.06, -zS], [0.3, 0.05, 0.05], 'dash', { one: true, lean: -0.42 });
    box([seatX + 0.3, floor + 0.1, 0], [0.7, 0.2, 0.2], 'dash', { one: true, slim: 0.2 }); box([head - 0.12, rail - 0.1, 0], [0.02, 0.06, 0.2], 'black', { one: true });
  });

  // ---------- wheels: flat, all four, after this long ----------
  const tw = spec.tire / 2, cy = wheel - 0.045, r = wheel, ri = r * spec.rim, zw = W - 0.05 - tw;
  for (const a of axles) {
    on(far.wheels, () => {
      if (lo) { turned([a, cy, zw], [[-tw, 0], [-tw, r * 0.97], [tw, r * 0.97], [tw, ri]], 'tire', 10, { ground: 0 }); turned([a, cy, zw], [[tw, ri], [tw * 0.8, 0]], 'rim', 10, { rust: 0.6 }); return; }
      // the tire bulges, with a step where the sidewall meets the tread; then the edge of the rim, the well behind it, and the face of the wheel
      const h = r - ri; turned([a, cy, zw], [[-tw, ri + h * 0.4], [-tw * 0.84, r - 0.006], [tw * 0.72, r], [tw * 0.88, r - 0.016], [tw * 1.02, ri + h * 0.5], [tw * 0.98, ri + h * 0.16], [tw * 0.86, ri + 0.002]], 'tire', 26, { ground: 0 });
      turned([a, cy, zw], [[tw * 0.84, ri + 0.004], [tw * 0.94, ri - 0.002], [tw * 0.87, ri - 0.014], [tw * 0.6, ri * 0.93]], 'rim', 20, { rust: 0.75 }); turned([a, cy, zw], spec.hub.map(([d, k]) => [tw * d, ri * k] as const), 'rim', 20, { rust: 0.55 });
    });
    fine('wheels', () => {
      const face = (k: number) => { const l = spec.hub; for (let i = 1; i < l.length; i++) if (k >= l[i][1]) return lerp(l[i][0], l[i - 1][0], (k - l[i][1]) / (l[i - 1][1] - l[i][1] || 1)); return l[l.length - 1][0]; }, on_ = (t: number, k: number, out: number): V => [a + cos(t) * ri * k, cy + sin(t) * ri * k, zw + tw * face(k) + out], core = (): V => [a, cy, zw - 1];
      const { n, from, to, wide: w, nuts, cap } = spec.vents; // openings in it: you look into the dark behind
      for (let i = 0; i < n; i++) { const t = ((i + 0.5) / n) * PI * 2; skin(steps(3, -1, 1), [from, to], (u, k) => on_(t + u * (w / n) * PI * (k === from ? 0.86 : 1), k, 0.0025), { stuff: 'under', core }); }
      for (let i = 0; i < nuts; i++) { const t = (i / nuts) * PI * 2 + 0.3, p = on_(t, 0.3, 0.006); turned(p, [[0, 0.011], [0.011, 0.004]], 'steel', 5, { rust: 1 }); }
      if (cap) turned([a, cy, zw + tw * face(0.02)], [[-0.004, ri * cap], [0.009, ri * cap * 0.88], [0.016, 0]], spec.trim === 'chrome' ? 'chrome' : 'steel', 12, { rust: 0.6 });
    });
    if (!lo) on(far.body, () => box([a, wheel - 0.02, W - 0.3], [0.2, 0.2, 0.16], 'under', { rust: 0.9 }));
  }
  spec.more?.({ lo, on: (p, near_, draw) => { if (!near_ || !lo) on((near_ ? near : far)[p], draw); }, pane: (us, vs, f, one) => pane(us, vs, f, one, still), box, strip, skin, quad, turned, qAt, base, top, rail, zt, L, W, H });
  const hull = { pos: [] as number[], idx: [] as number[] }, half = [0, 0.5, 0.85, 1, 1.5, 2, 2.2, 2.55, 3].map((q) => band(q, 1)), ring = [...half, ...half.slice(1, -1).reverse().map(([x, y, z]): V => [x, y, -z])], wall = (a: V[], b: V[]) => { const o = hull.pos.length / 3, n = a.length; for (const v of [...a, ...b]) hull.pos.push(...v); for (let i = 0; i < n; i++) { const j = (i + 1) % n; hull.idx.push(o + i, o + n + i, o + j, o + j, o + n + i, o + n + j); } for (let i = 1; i < n - 1; i++) hull.idx.push(o + n, o + n + i + 1, o + n + i); };
  wall(ring.map(([x, , z]): V => [x, sill, z]), ring); { const z = W - 0.06, y = spec.belt - 0.03, r = H - 0.02; wall([[back, y, z], [cowl, y, z], [cowl, y, -z], [back, y, -z]], [[rear, r, zt], [head, r, zt], [head, r, -zt], [rear, r, -zt]]); }
  return { spec, far, near, glass, still, hull, seat: [seatX - 0.1, cush, -zS] };
}
/** What a model may add of its own. */
export type Tools = { /** Drawn as it looks from afar. */ lo: boolean; /** Glass that has nothing to do with the doors. */ pane(us: number[], vs: number[], f: (u: number, v: number) => V, one?: boolean): void; on(p: Piece, near: boolean, draw: () => void): void; box(at: V, size: V, stuff: Stuff, o?: { one?: boolean; rust?: number; lean?: number; slim?: number }): void; strip(q0: number, q1: number, y0: number, y1: number, out: number, stuff: Stuff, o?: { deep?: boolean; n?: number; one?: boolean; rust?: number }): void; skin(us: number[], vs: number[], f: (u: number, v: number) => V, o: { stuff: Stuff; one?: boolean; inward?: boolean; rust?: number; core?: (u: number, v: number) => V }): void; quad(a: V, b: V, c: V, d: V, stuff: Stuff, o?: { one?: boolean }): void; turned(at: V, rows: readonly (readonly [number, number])[], stuff: Stuff, n: number, o?: { one?: boolean; rust?: number; axis?: 'z' | 'x' }): void; qAt(x: number): number; base(x: number): V; top(x: number): number; rail: number; zt: number; L: number; W: number; H: number };
