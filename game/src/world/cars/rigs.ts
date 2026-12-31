/**
 * The two that people came running for: an old fire engine and a box ambulance. Drawn from numbers like the parked cars (`body.ts`), and just as much our own: they follow no real make and carry no real name.
 * Both are mostly boxes with a few round parts, so each costs less than a car. Metres in their own frame: x forward, y up from the ground, z to the right. Pure shapes, no page.
 */
import { PIECES, Panes, Shape, type Car, type Piece, type Stuff, type V } from './body';

export type RigName = 'engine' | 'ambulance';
/** How big they are (m), where their axles are, and how high the solid parts reach: from, to, how high. */
export const RIGS = {
  /** A small town's pumper of the fifties. It stands on flat tires. */
  engine: { long: 7.2, wide: 2.36, high: 2.5, axles: [-1.75, 2.35], parts: [[-3.6, 0.5, 1.7], [0.5, 1.95, 2.2], [1.95, 3.6, 1.42]] },
  /** The box is wider and higher than the van in front of it. */
  ambulance: { long: 6.5, wide: 2.2, high: 2.72, axles: [-1.7, 2.1], parts: [[-3.15, 0.95, 2.72], [0.95, 1.95, 2.0], [1.95, 3.25, 1.15]] },
} as const satisfies Record<RigName, { long: number; wide: number; high: number; axles: readonly [number, number]; parts: readonly (readonly [number, number, number])[] }>;
/** How far the engine's front stands out of its door (m). */
export const NOSE = 1;

const { PI, sin, cos, hypot, max, min, sign } = Math, lerp = (a: number, b: number, t: number) => a + (b - a) * t, grid = (n: number, a = 0, b = 1) => Array.from({ length: n + 1 }, (_, i) => lerp(a, b, i / n));
const cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], unit = (a: V): V => { const l = hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
type Way = { rust?: number; /** Also its mirror image on the other side. */ both?: boolean; /** Only on the right (1), or only the mirror image (-1). */ side?: 1 | -1 };
const sidesOf = ({ both, side }: Way): (1 | -1)[] => (side ? [side] : both ? [1, -1] : [1]);
/** A few tools to put faces down with. */
class Smith {
  readonly far = fresh(); readonly near = fresh(); readonly glass = new Panes(); readonly hull = { pos: [] as number[], idx: [] as number[] }; private into: Shape = this.far.body;
  constructor(readonly lo: boolean) {}
  /** Fine work: only up close, and not there at all afar. */
  fine(draw: () => void) { if (this.lo) return; const was = this.into; this.into = this.near.body; draw(); this.into = was; }
  /** What can come off later (`CarsView.gone`). */
  loose(piece: Piece, draw: () => void) { const was = this.into; this.into = this.far[piece]; draw(); this.into = was; }
  private point(p: V, n: V, what: Stuff, rust: number, twin: number) { const s = this.into; s.pos.push(...p); s.nor.push(...n); s.what.push(what); s.rust.push(rust); s.twin.push(twin); }
  /** A flat face, corners anticlockwise from outside. */
  face(pts: V[], what: Stuff, o: Way = {}) {
    const { rust = 0.2 } = o; for (const s of sidesOf(o)) { const p = s > 0 ? pts : pts.map(([x, y, z]): V => [x, y, -z]).reverse(), n = unit(cross(sub(p[1], p[0]), sub(p[p.length - 1], p[0]))), b = this.into.pos.length / 3; for (const q of p) this.point(q, n, what, rust, s < 0 ? 1 : 0); for (let i = 2; i < p.length; i++) this.into.idx.push(b, b + i - 1, b + i); }
    return this;
  }
  /** The two sides of something thin. */
  sheet(pts: V[], what: Stuff, back: Stuff = what, o: Way = {}) { return this.face(pts, what, o).face([...pts].reverse(), back, o); }
  /** `not`: faces to leave out: b(ack), f(ront), d(own), u(p), l(eft), r(ight). */
  box(x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, what: Stuff, o: Way & { not?: string } = {}) {
    const f = (k: string, p: V[]) => { if (!o.not?.includes(k)) this.face(p, what, o); };
    f('r', [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]]); f('l', [[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]]); f('f', [[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]]); f('b', [[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]]); f('u', [[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]]); f('d', [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]]); return this;
  }
  /** A smooth skin over a grid of points, seen from the side its corners go round anticlockwise (u, then v). */
  skin(us: number[], vs: number[], f: (u: number, v: number) => V, what: Stuff, way: Way = {}) {
    const { rust = 0.2 } = way, m = vs.length, e = 1e-3, u1 = us[us.length - 1], v1 = vs[m - 1], du = (u1 - us[0]) * e, dv = (v1 - vs[0]) * e, lo = (v: number, a: number, b: number) => min(max(v, min(a, b)), max(a, b));
    for (const s of sidesOf(way)) {
      const b = this.into.pos.length / 3; for (const u of us) for (const v of vs) { const p = f(u, v), a = sub(f(lo(u + du, us[0], u1), v), f(lo(u - du, us[0], u1), v)), c = sub(f(u, lo(v + dv, vs[0], v1)), f(u, lo(v - dv, vs[0], v1))), n = unit(cross(a, c)); this.point([p[0], p[1], p[2] * s], [n[0], n[1], n[2] * s], what, rust, s < 0 ? 1 : 0); }
      for (let i = 0; i < us.length - 1; i++) for (let j = 0; j < m - 1; j++) { const a = b + i * m + j, c = a + m; this.into.idx.push(...(s > 0 ? [a, c, c + 1, a, c + 1, a + 1] : [a, c + 1, c, a, a + 1, c + 1])); }
    }
    return this;
  }
  /** Something round about an axis through `at`. `rows`: how far along the axis and how thick, going the way the axis points. `flat`: what is under the ground bulges out instead. */
  round(axis: 'x' | 'y' | 'z', at: V, rows: [number, number][], what: Stuff, n = 16, o: Way & { flat?: boolean } = {}) {
    n = this.lo ? min(n, 8) : n; const ring = grid(n, 0, 2 * PI);
    for (let i = 1; i < rows.length; i++) this.skin(ring, [i - 1, i], (a, k) => {
      const [d, r] = rows[k] ?? rows[i].map((v, j) => lerp(rows[i - 1][j], v, k - i + 1)) as [number, number], u = cos(a) * r, v = sin(a) * r; let p: V = axis === 'x' ? [at[0] + d, at[1] + u, at[2] + v] : axis === 'y' ? [at[0] + v, at[1] + d, at[2] + u] : [at[0] + u, at[1] + v, at[2] + d];
      if (o.flat && p[1] < 0.05) p = [p[0], max(0, p[1]), p[2] + sign(d) * min(0.05, (0.05 - p[1]) * 0.6)]; return p;
    }, what, o);
    return this;
  }
  /** A pipe or a hose along these points. */
  pipe(pts: V[], r: number, what: Stuff, n = 6, o: Way = {}) {
    const m = this.lo ? 3 : n; for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], d = unit(sub(b, a)), side = unit(cross(d, Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])), up = cross(side, d); this.skin(grid(m, 0, -2 * PI), [0, 1], (t, k) => [0, 1, 2].map((j) => lerp(a[j], b[j], k) + (side[j] * cos(t) + up[j] * sin(t)) * r) as V, what, o); } return this;
  }
  /** A pane of glass; afar a dark face. Corners as in `face`. */
  pane(p: [V, V, V, V], both = false) {
    if (this.lo) return this.face(p, 'glassy', { both });
    for (const s of both ? [1, -1] : [1]) { const q = p.map(([x, y, z]): V => [x, y, z * s]), n = unit(cross(sub(q[1], q[0]), sub(q[3], q[0]))), b = this.glass.pos.length / 3; q.forEach((v, i) => { this.glass.pos.push(...v); this.glass.nor.push(n[0] * s, n[1] * s, n[2] * s); this.glass.uv.push(i === 1 || i === 2 ? 1 : 0, i > 1 ? 1 : 0); }); this.glass.idx.push(b, b + 1, b + 2, b, b + 2, b + 3); }
    return this;
  }
  /** A box of its shadow. */
  shade(x0: number, x1: number, y0: number, y1: number, w: number) { const { pos, idx } = this.hull, b = pos.length / 3; for (const y of [y0, y1]) for (const [x, z] of [[x0, -w], [x1, -w], [x1, w], [x0, w]]) pos.push(x, y, z); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; idx.push(b + i, b + 4 + i, b + j, b + j, b + 4 + i, b + 4 + j); } idx.push(b + 4, b + 6, b + 5, b + 4, b + 7, b + 6); return this; }
  /** A wheel at `x`, its outer side at `z`. The tire has long gone flat. */
  wheel(x: number, z: number, R: number, w: number, hub: Stuff, deep = 0.05, /** Only this one of the two. */ side?: 1 | -1) {
    const y = R - 0.07, T: Way = { rust: 0, both: true, side };
    this.round('z', [x, y, z - w / 2], this.lo ? [[-w / 2, R * 0.6], [-w / 2, R], [w / 2, R], [w / 2, R * 0.6]] : [[-w / 2, R * 0.58], [-w / 2, R * 0.9], [-w * 0.36, R], [w * 0.36, R], [w / 2, R * 0.9], [w / 2, R * 0.6]], 'tire', 20, { ...T, flat: true });
    this.round('z', [x, y, z], this.lo ? [[-deep, R * 0.6], [-deep, 0.001]] : [[0.004, R * 0.6], [0.004, R * 0.53], [-deep, R * 0.46], [-deep, R * 0.2], [0.02, R * 0.17], [0.02, 0.001]], hub, 16, { ...T, rust: 0.7 }); return this;
  }
  /** Straight strokes on an upright face: `at` gives the place for (along, up). */
  strokes(text: string, x: number, y: number, w: number, h: number, gap: number, t: number, what: Stuff, at: (u: number, v: number) => V) {
    let u0 = x - (text.length * (w + gap) - gap) / 2; for (const c of text) { for (const [a, b, c_, d] of STROKES[c] ?? []) { const p = [u0 + a * w, y + b * h], q = [u0 + c_ * w, y + d * h], l = hypot(q[0] - p[0], q[1] - p[1]), ex = ((q[0] - p[0]) / l) * (t / 2), ey = ((q[1] - p[1]) / l) * (t / 2); const f = [[p[0] - ex + ey, p[1] - ey - ex], [q[0] + ex + ey, q[1] + ey - ex], [q[0] + ex - ey, q[1] + ey + ex], [p[0] - ex - ey, p[1] - ey + ex]].map(([u, v]) => at(u, v)); this.face(f, what, { rust: 0 }); } u0 += w + gap; } return this;
  }
}
const fresh = () => Object.fromEntries(PIECES.map((p) => [p, new Shape()])) as Record<Piece, Shape>;
/** Letters as strokes: from, to, in parts of their width and height. */
const STROKES: Record<string, [number, number, number, number][]> = {
  A: [[0, 0, 0.5, 1], [0.5, 1, 1, 0], [0.22, 0.36, 0.78, 0.36]], M: [[0, 0, 0, 1], [0, 1, 0.5, 0.3], [0.5, 0.3, 1, 1], [1, 1, 1, 0]], B: [[0, 0, 0, 1], [0, 1, 0.75, 1], [0, 0.52, 0.8, 0.52], [0, 0, 0.8, 0], [0.8, 0.95, 0.8, 0.57], [0.95, 0.47, 0.95, 0.05]], U: [[0, 1, 0, 0.1], [0.08, 0, 0.92, 0], [1, 0.1, 1, 1]], L: [[0, 1, 0, 0], [0, 0, 0.9, 0]],
  N: [[0, 0, 0, 1], [0, 1, 1, 0], [1, 0, 1, 1]], C: [[1, 1, 0.1, 1], [0, 0.92, 0, 0.08], [0.1, 0, 1, 0]], E: [[0, 0, 0, 1], [0, 1, 0.95, 1], [0, 0.5, 0.8, 0.5], [0, 0, 0.95, 0]], 1: [[0.5, 0, 0.5, 1], [0.5, 1, 0.22, 0.78], [0.2, 0, 0.8, 0]],
};

function engine(k: Smith) {
  const lo = k.lo, W = 1.15, some = <T,>(a: T, b: T) => (lo ? b : a), fx = 2.35, bx = -1.75, R = 0.46, wy = R - 0.07;
  // the frame, the bumper and the floor of everything
  k.box(-3.4, 3.42, 0.42, 0.6, 0.32, 0.44, 'under', { both: true }).box(3.42, 3.58, 0.46, 0.68, -1.12, 1.12, 'chrome', { rust: 0.75 }).box(-3.3, 1.95, 0.56, 0.62, -1.08, 1.08, 'under', { not: 'u' });
  // front fenders: over the wheel and down to the running board
  const arch = (a: number): [number, number] => [fx - cos(a) * 0.58, max(0.5, wy + 0.02 + sin(a) * 0.58)], over = (a: number): [number, number] => [a < 0.5 * PI ? lerp(1.4, fx, Math.pow(sin(a), 1.6)) : lerp(3.36, fx, Math.pow(sin(a), 1.2)), lerp(0.56, 1.14, Math.pow(sin(a), 0.62))], turn = grid(some(14, 5), 0, PI);
  k.skin(turn, some([1, 0.9, 0.72, 0], [1, 0]), (a, v) => { const [x, y] = over(a), r = v > 0.7 ? (v - 0.7) / 0.3 : 0; return [x, y - 0.07 * r * r, lerp(0.5, W, v)]; }, 'paint', { both: true, rust: 0.5 });
  k.skin(turn, [0, 1], (a, v) => { const [x, y] = v ? over(a) : arch(a); return [x, y - v * 0.07, W]; }, 'paint', { both: true, rust: 0.85 });
  k.face([[3.36, 0.56, 0.5], [3.36, 0.56, W], [3.36, 0.68, W], [3.36, 0.68, 0.5]].map(([x, y, z]): V => [x, y, z]).reverse(), 'paint', { both: true });
  // the hood, round at the shoulders, and its front
  const hw = (x: number) => lerp(0.8, 0.6, (x - 1.95) / 1.33), ht = (x: number) => lerp(1.5, 1.42, (x - 1.95) / 1.33), sect = (x: number, a: number): V => (a < 1 ? [x, lerp(0.86, ht(x) - 0.2, a), hw(x)] : [x, ht(x) - 0.2 + 0.2 * sin((a - 1) * PI / 2), hw(x) - 0.2 + 0.2 * cos((a - 1) * PI / 2)]);
  k.skin([1.95, 3.28], some([0, 1, 1.2, 1.4, 1.6, 1.8, 2], [0, 1, 2]), (x, a) => sect(x, a), 'paint', { both: true, rust: 0.25 }).face([[1.95, ht(1.95), hw(1.95) - 0.2], [3.28, ht(3.28), hw(3.28) - 0.2], [3.28, ht(3.28), 0.2 - hw(3.28)], [1.95, ht(1.95), 0.2 - hw(1.95)]], 'paint', { rust: 0.3 });
  k.face([[3.28, 0.68, 0.6], [3.28, 0.68, -0.6], [3.28, ht(3.28) - 0.2, -0.6], [3.28, ht(3.28) - 0.02, -0.42], [3.28, ht(3.28) - 0.02, 0.42], [3.28, ht(3.28) - 0.2, 0.6]], 'chrome', { rust: 0.6 }).face([[3.285, 0.76, 0.5], [3.285, 0.76, -0.5], [3.285, 1.24, -0.5], [3.285, 1.24, 0.5]], 'black');
  k.fine(() => { for (let i = 0; i < 8; i++) k.box(3.285, 3.31, 0.79 + i * 0.058, 0.813 + i * 0.058, -0.5, 0.5, 'chrome', { not: 'blr', rust: 0.6 }); for (const z of [-0.012, 0.012]) k.face([[3.32, 0.76, z + 0.012], [3.32, 0.76, z - 0.012], [3.32, 1.26, z - 0.012], [3.32, 1.26, z + 0.012]], 'chrome'); k.box(1.98, 3.27, 1.44, 1.52, -0.012, 0.012, 'chrome', { not: 'bd' }); for (let i = 0; i < 9; i++) k.box(2.1 + i * 0.1, 2.15 + i * 0.1, 1, 1.22, 0.6 + (0.2 * (1.18 - i * 0.1)) / 1.33, 0.63 + (0.2 * (1.18 - i * 0.1)) / 1.33, 'black', { both: true, not: 'l' }); });
  // lamps on the fenders, small red ones over them, and the siren on the left one
  k.round('x', [3.2, 0.93, 0.86], some([[-0.2, 0.06], [-0.05, 0.15], [0.1, 0.165], [0.13, 0.15]], [[-0.1, 0.12], [0.13, 0.15]]), 'chrome', 14, { both: true, rust: 0.5 }).round('x', [3.31, 0.93, 0.86], [[0, 0.15], [0.03, 0.09], [0.04, 0.001]], 'lamp', 12, { both: true, rust: 0 });
  k.round('x', [2.75, 1.25, 0.9], [[-0.07, 0.03], [-0.02, 0.075], [0.05, 0.08]], 'chrome', 10, { both: true }).round('x', [2.8, 1.25, 0.9], [[0, 0.075], [0.03, 0.001]], 'red', 10, { both: true, rust: 0 }).round('x', [2.45, 1.32, -0.84], some([[-0.2, 0.02], [-0.12, 0.1], [0.04, 0.125], [0.12, 0.13], [0.13, 0.09], [0.08, 0.001]], [[-0.2, 0.02], [0.12, 0.13], [0.08, 0.001]]), 'chrome', 14, { rust: 0.6 });
  // the cab
  const roofY = 2.2, belt = 1.5, C = 1.08, x0 = 0.5, x1 = 1.95, wind = (y: number) => lerp(x1 - 0.03, 1.66, (y - belt) / 0.6);
  k.box(x0, x1, 0.6, belt, C - 0.02, C, 'paint', { both: true, not: 'd', rust: 0.55 }).face([[x1, 0.86, C], [x1, 0.86, -C], [x1, belt, -C], [x1, belt, C]], 'paint').face([[x0, 0.6, -C], [x0, 0.6, C], [x0, 1.62, C], [x0, 1.62, -C]], 'paint').face([[x1, belt, C], [x1, belt, -C], [wind(belt) - 0.12, belt, -C], [wind(belt) - 0.12, belt, C]].map((p) => p as V).reverse().map(([x, y, z]): V => [x, y + 0.002, z]), 'dash');
  k.skin([x0 - 0.02, wind(2.1) + 0.06], some([0, 0.25, 0.5, 0.75, 1], [0, 1]), (x, v) => [x, 2.08 + 0.1 * sin(v * PI / 2), (C + 0.02) - 0.14 * (1 - cos(v * PI / 2))], 'paint', { both: true, rust: 0.3 }).face([[x0 - 0.02, 2.18, C - 0.12], [wind(2.1) + 0.06, 2.18, C - 0.12], [wind(2.1) + 0.06, 2.18, 0.12 - C], [x0 - 0.02, 2.18, 0.12 - C]], 'paint', { rust: 0.35 }).face([[wind(2.1) + 0.06, 2.06, C], [wind(2.1) + 0.06, 2.06, -C], [wind(2.1) + 0.06, 2.18, 0.12 - C], [wind(2.1) + 0.06, 2.18, C - 0.12]], 'paint').face([[x0 - 0.02, 2.06, -C], [x0 - 0.02, 2.06, C], [x0 - 0.02, 2.18, C - 0.12], [x0 - 0.02, 2.18, 0.12 - C]], 'paint').face([[x0, 2.075, -C], [1.7, 2.075, -C], [1.7, 2.075, C], [x0, 2.075, C]], 'cloth');
  const post = (a: V, b: V, t: number) => k.sheet([[a[0], a[1], a[2]], [a[0] + t, a[1], a[2]], [b[0] + t, b[1], b[2]], [b[0], b[1], b[2]]], 'paint', 'dash', { both: true }); post([wind(belt) - 0.1, belt, C], [wind(2.09) - 0.1, 2.09, C], 0.1); post([x0, belt, C], [x0, 2.09, C], 0.14); k.sheet([[wind(belt), belt, C], [wind(belt), belt, C - 0.09], [wind(2.09), 2.09, C - 0.09], [wind(2.09), 2.09, C]], 'paint', 'dash', { both: true }).sheet([[wind(belt), belt, 0.03], [wind(belt), belt, -0.03], [wind(2.09), 2.09, -0.03], [wind(2.09), 2.09, 0.03]], 'paint', 'dash');
  k.face([[x0, 1.62, -C], [x0, 1.62, -0.5], [x0, 2.09, -0.5], [x0, 2.09, -C]], 'paint').face([[x0, 1.62, 0.5], [x0, 1.62, C], [x0, 2.09, C], [x0, 2.09, 0.5]], 'paint').pane([[x0, 1.62, -0.5], [x0, 1.62, 0.5], [x0, 2.09, 0.5], [x0, 2.09, -0.5]]);
  k.pane([[wind(belt), belt, C - 0.09], [wind(belt), belt, 0.03], [wind(2.09), 2.09, 0.03], [wind(2.09), 2.09, C - 0.09]]).pane([[wind(belt), belt, -0.03], [wind(belt), belt, 0.09 - C], [wind(2.09), 2.09, 0.09 - C], [wind(2.09), 2.09, -0.03]]).pane([[x0 + 0.14, belt, C - 0.012], [wind(belt) - 0.1, belt, C - 0.012], [wind(2.09) - 0.1, 2.09, C - 0.012], [x0 + 0.14, 2.09, C - 0.012]], true);
  if (!lo) { // inside it: a bench, a wheel, nothing else
    k.box(x0 + 0.05, x0 + 0.62, 0.86, 1.12, -0.95, 0.95, 'cloth', { not: 'd' }).box(x0 + 0.03, x0 + 0.17, 1.12, 1.6, -0.95, 0.95, 'cloth', { not: 'd' }).box(1.72, 1.94, 1.18, 1.46, -1.04, 1.04, 'dash', { not: 'f' }).face([[x0, 0.64, 1.06], [x1, 0.64, 1.06], [x1, 0.64, -1.06], [x0, 0.64, -1.06]], 'under').face([[x0 + 0.01, 0.64, 1.06], [x0 + 0.01, 0.64, -1.06], [x0 + 0.01, 1.62, -1.06], [x0 + 0.01, 1.62, 1.06]], 'dash').face([[x1, 0.64, C - 0.021], [x0, 0.64, C - 0.021], [x0, belt, C - 0.021], [x1, belt, C - 0.021]], 'dash', { both: true });
    k.fine(() => { const hub: V = [1.42, 1.42, -0.5], ring = Array.from({ length: 13 }, (_, i): V => { const a = (i / 12) * 2 * PI, u = cos(a) * 0.21, v = sin(a) * 0.21; return [hub[0] - u * 0.42, hub[1] + u * 0.9, hub[2] + v]; }); k.pipe(ring, 0.014, 'black', 5).pipe([ring[0], ring[6]], 0.01, 'black', 4).pipe([hub, [1.75, 1.28, -0.5]], 0.025, 'black', 5); });
  }
  k.fine(() => {
    for (const x of [x0 + 0.1, x1 - 0.12]) k.face([[x, 0.66, C + 0.003], [x + 0.012, 0.66, C + 0.003], [x + 0.012, belt - 0.02, C + 0.003], [x, belt - 0.02, C + 0.003]], 'black', { both: true }); k.box(x0 + 0.18, x0 + 0.34, 1.33, 1.365, C, C + 0.04, 'chrome', { both: true, not: 'l' }).box(1.0, 1.5, 0.46, 0.5, C - 0.05, W + 0.02, 'steel', { both: true });
    // somebody hit the left half of the windshield: it broke like ice round one spot
    const on = (u: number, v: number): V => { const y = lerp(belt, 2.09, v); return [wind(y) + 0.004, y, lerp(-0.03, 0.09 - C, u)]; }, c: [number, number] = [0.42, 0.55]; for (let i = 0; i < 11; i++) { const a = (i / 11) * 2 * PI + (i % 3) * 0.17, r = 0.3 + ((i * 37) % 10) / 22, e: [number, number] = [min(1, max(0, c[0] + cos(a) * r)), min(1, max(0, c[1] + sin(a) * r * 1.4))], w = 0.006; k.sheet([on(c[0] - sin(a) * w, c[1] + cos(a) * w), on(e[0], e[1]), on(c[0] + sin(a) * w, c[1] - cos(a) * w)], 'lamp', 'lamp', { rust: 0 }); }
    k.strokes('1', 1.22, 0.95, 0.28, 0.34, 0, 0.05, 'pale', (u, v) => [u, v, C + 0.004]).strokes('1', -1.22, 0.95, 0.28, 0.34, 0, 0.05, 'pale', (u, v) => [-u, v, -C - 0.004]);
    // a mirror on each side
    k.pipe([[1.8, 1.55, C], [1.86, 1.78, C + 0.16]], 0.012, 'chrome', 4, { both: true }).box(1.84, 1.87, 1.7, 1.92, C + 0.1, C + 0.24, 'chrome', { both: true });
  });
  // the light on the roof
  k.round('y', [1.35, 2.18, 0], [[0, 0.14], [0.05, 0.13]], 'chrome', 12).round('y', [1.35, 2.23, 0], some([[0, 0.12], [0.12, 0.115], [0.19, 0.07], [0.21, 0.001]], [[0, 0.12], [0.2, 0.001]]), 'red', 12, { rust: 0 });
  // the pump: a steel panel with its gauges and its big mouths
  const p0 = -0.2; k.box(p0, x0, 0.6, 1.66, -1.1, 1.1, 'paint', { not: 'fbd' }).face([[p0 + 0.03, 0.64, 1.104], [x0 - 0.03, 0.64, 1.104], [x0 - 0.03, 1.6, 1.104], [p0 + 0.03, 1.6, 1.104]], 'steel', { both: true, rust: 0.5 });
  k.round('z', [0.0, 0.84, 1.1], some([[0, 0.12], [0.1, 0.12], [0.1, 0.135], [0.17, 0.135], [0.17, 0.001]], [[0, 0.12], [0.17, 0.12], [0.17, 0.001]]), 'chrome', 12, { both: true, rust: 0.8 }).round('z', [0.32, 0.78, 1.1], [[0, 0.06], [0.14, 0.055], [0.14, 0.001]], 'chrome', 10, { both: true, rust: 0.8 });
  k.fine(() => { for (const [x, y, r] of [[-0.02, 1.38, 0.09], [0.24, 1.42, 0.065], [0.4, 1.42, 0.045]]) k.round('z', [x, y, 1.104], [[0, r], [0.025, r], [0.025, r * 0.86]], 'chrome', 12, { both: true }).round('z', [x, y, 1.12], [[0, r * 0.86], [0.001, 0.001]], 'pale', 10, { both: true, rust: 0 }); for (let i = 0; i < 4; i++) k.round('z', [-0.08 + i * 0.13, 1.14, 1.104], [[0, 0.018], [0.07, 0.018], [0.07, 0.032], [0.1, 0.032], [0.1, 0.001]], i % 2 ? 'red' : 'black', 8, { both: true }); });
  // the body behind it: lockers low down, a rail, and the bed the hoses lay in
  const b0 = -3.3, b1 = p0, low = 0.58, top = 1.66, A = [-1.06, -0.3], B = [-3.12, -2.44], ly = [0.64, 1.14], side = (x: number, y: number, X: number, Y: number, s: number, l: Stuff = 'paint', rust = 0.5) => k.face(s > 0 ? [[x, y, W], [X, y, W], [X, Y, W], [x, Y, W]] : [[X, y, -W], [x, y, -W], [x, Y, -W], [X, Y, -W]], l, { rust });
  for (const s of [1, -1]) {
    side(b0, ly[1], b1, top, s, 'paint', 0.3); for (const [a, b] of [[b0, B[0]], [B[1], -2.33], [-1.17, A[0]], [A[1], b1]]) side(a, low, b, ly[1], s, 'paint', 0.8); for (const [a, b] of [A, B]) side(a, low, b, ly[0], s, 'paint', 0.9);
    const arcs = grid(some(12, 5), 0, PI), at = (a: number, v: number): V => { const x = bx - cos(a) * 0.58, y = max(low, wy + 0.02 + sin(a) * 0.58); return [x, v ? ly[1] : y, W * s]; }; k.skin(s > 0 ? arcs : [...arcs].reverse(), [0, 1], at, 'paint', { rust: 0.9 }); k.skin(s > 0 ? arcs : [...arcs].reverse(), [0, 1], (a, v) => { const [x, y] = at(a, 0); return [x, y, s * lerp(0.6, W, v)]; }, 'under');
    for (const [n, [a, b]] of [A, B].entries()) {
      const z = (d: number) => s * (W - d), bent = s < 0 && n === 1;
      // the last one on the left was hit by something and never opened again: you need something to pry with, and then its door comes off
      if (bent) k.loose('engine', () => {
        const q: V[] = [[b - 0.02, ly[0] + 0.02, -W - 0.045], [a + 0.02, ly[0] + 0.02, -W - 0.045], [a + 0.02, ly[1] - 0.02, -W - 0.045], [b - 0.02, ly[1] - 0.04, -W - 0.13]], m: V = [(a + b) / 2 + 0.1, 0.94, -W - 0.006];
        if (lo) side(a, ly[0], b, ly[1], s); else { for (let i = 0; i < 4; i++) k.face([q[i], q[(i + 1) % 4], m], 'paint', { rust: 0.95 }); k.face([[b, ly[0], -W], [a, ly[0], -W], [a, ly[1], -W], [b, ly[1], -W]], 'under').box((a + b) / 2 - 0.16, (a + b) / 2 - 0.06, 0.86, 0.9, -W - 0.06, -W - 0.02, 'chrome', { rust: 0.9 }); }
      });
      const deep = 0.5, back = (p: V[]) => k.face(s > 0 ? p : p.map(([x, y, q]): V => [x, y, -q]).reverse(), 'dash', { rust: 0.5 }), i = W - deep; back([[a, ly[0], i], [b, ly[0], i], [b, ly[1], i], [a, ly[1], i]]); back([[a, ly[0], W], [b, ly[0], W], [b, ly[0], i], [a, ly[0], i]]); back([[a, ly[1], i], [b, ly[1], i], [b, ly[1], W], [a, ly[1], W]]); back([[a, ly[0], W], [a, ly[0], i], [a, ly[1], i], [a, ly[1], W]]); back([[b, ly[0], i], [b, ly[0], W], [b, ly[1], W], [b, ly[1], i]]);
      if (bent) { k.fine(() => k.box(a + 0.1, a + 0.36, ly[0], ly[0] + 0.07, -W + 0.12, -W + 0.4, 'canvas')); continue; }
      // its door hangs open
      const h = n ? a : b, o = h + (n ? -1 : 1) * 0.16, w = b - a - 0.04, door: V[] = [[h, ly[0] + 0.02, z(0)], [o, ly[0] + 0.02, z(-w)], [o, ly[1] - 0.02, z(-w)], [h, ly[1] - 0.02, z(0)]]; k.sheet(door, 'paint', 'steel', { rust: 0.6 });
    }
  }
  k.box(b0, b1, top, top + 0.05, W - 0.06, W, 'chrome', { both: true, rust: 0.6 }).face([[b0, low, -W], [b0, low, W], [b0, top - 0.42, W], [b0, top - 0.42, -W]], 'paint', { rust: 0.6 }).face([[b1, 1.6, W], [b1, 1.6, -W], [b1, top, -W], [b1, top, W]], 'paint').face([[b0, top - 0.42, W], [b1, top - 0.42, W], [b1, top - 0.42, -W], [b0, top - 0.42, -W]], 'steel', { rust: 0.6 }).face([[b1, top - 0.42, W - 0.05], [b0, top - 0.42, W - 0.05], [b0, top, W - 0.05], [b1, top, W - 0.05]], 'paint', { both: true }).face([[b1, top - 0.42, -W], [b1, top - 0.42, W], [b1, top, W], [b1, top, -W]], 'paint');
  // a pale line all along
  if (!lo) k.fine(() => { for (const [a, b, z] of [[b0, b1, W], [x0, x1, C]]) k.face([[a, 1.22, z + 0.004], [b, 1.22, z + 0.004], [b, 1.275, z + 0.004], [a, 1.275, z + 0.004]], 'pale', { both: true }); });
  // what is left of the hoses: a few folds in the bed, and one that runs off the back onto the floor
  const bed = top - 0.42; if (!lo) {
    for (let i = 0; i < 4; i++) { const z = -0.62 + i * 0.13; k.skin([b0 + 0.12 + (i % 2) * 0.1, b1 - 0.5 - (i % 3) * 0.3], grid(4, 0, PI), (x, a) => [x, bed + sin(a) * 0.075, z - cos(a) * 0.06], 'canvas'); }
    const hose: V[] = [[-1.6, bed + 0.1, 0.25], [-2.5, bed + 0.12, 0.3], [-3.2, bed + 0.1, 0.34], [-3.4, bed - 0.06, 0.36], [-3.46, 0.72, 0.38], [-3.66, 0.55, 0.42], [-3.74, 0.1, 0.46], [-3.95, 0.05, 0.5], [-4.6, 0.045, 0.86], [-5.1, 0.045, 0.7], [-5.35, 0.045, 0.2], [-5.0, 0.045, -0.3], [-4.55, 0.045, -0.2]]; k.pipe(hose, 0.042, 'canvas', 6); k.fine(() => k.pipe([hose[12], [-4.38, 0.06, -0.14]], 0.05, 'brass', 8));
    k.fine(() => { for (const x of [-0.6, -0.42]) k.round('x', [x, bed + 0.3, 0.45], [[0, 0.26], [0.012, 0.26], [0.012, 0.03]], 'red', 14).round('x', [x, bed + 0.3, 0.45], [[-0.012, 0.03], [-0.012, 0.26], [0, 0.26]], 'red', 14); k.round('x', [-0.6, bed + 0.3, 0.45], [[0, 0.12], [0.18, 0.12]], 'black', 10); });
  }
  // the ladder on its side along the left rail, a shorter one beside it, and stiff black hoses on the right
  const rung = (z: number, a: number, b: number, y: number) => { for (const v of [y, y + 0.4]) k.box(a, b, v, v + 0.07, z - 0.02, z + 0.02, 'wood', { rust: 0 }); if (!lo) k.fine(() => { for (let x = a + 0.2; x < b; x += 0.32) k.box(x, x + 0.03, y + 0.07, y + 0.4, z - 0.014, z + 0.014, 'wood', { not: 'ud', rust: 0 }); }); }; rung(-W + 0.03, -3.55, 0.42, top + 0.1); if (!lo) rung(-W + 0.12, -3.2, 0.1, top + 0.1); for (const x of [-3, -0.4]) k.box(x, x + 0.05, top, top + 0.62, -W - 0.01, -W + 0.17, 'steel', { rust: 0.7, not: 'd' });
  for (const y of some([top + 0.14, top + 0.31], [top + 0.2])) k.round('x', [-3.3, y, W - 0.08], [[0, 0.001], [0, 0.085], [0.12, 0.085], [0.12, 0.072], [3, 0.072], [3, 0.085], [3.12, 0.085], [3.12, 0.001]], 'rubber', 10);
  // the step at the back, its lamps and the bars to hold on to
  k.box(-3.6, b0, 0.46, 0.53, -W, W, 'steel', { rust: 0.8 }).round('x', [b0, 1.02, 0.95], [[-0.05, 0.001], [-0.05, 0.075], [0, 0.085]], 'red', 10, { both: true, rust: 0 }); k.fine(() => k.pipe([[b0 - 0.07, 0.75, 0.72], [b0 - 0.07, 1.55, 0.72]], 0.018, 'chrome', 6, { both: true }).box(b0 - 0.012, b0, 0.72, 0.86, -0.2, 0.2, 'plate', { not: 'f' }));
  k.wheel(fx, W - 0.04, R, 0.24, 'pale', 0.04).wheel(bx, W - 0.05, R, 0.46, 'pale', 0.13);
  k.shade(b0, x0, 0.5, top, W).shade(x0, x1 - 0.2, 0.5, roofY, C).shade(x1 - 0.2, 3.5, 0.45, 1.3, 1);
}

function ambulance(k: Smith) {
  const lo = k.lo, some = <T,>(a: T, b: T) => (lo ? b : a), W = 1.1, C = 0.98, x0 = -3.15, x1 = 0.95, y0 = 0.6, y1 = 2.68, fx = 2.1, bx = -1.7, R = 0.38, wy = R - 0.07;
  k.box(-3.1, 3.05, 0.36, 0.5, 0.3, 0.42, 'under', { both: true });
  // the box: walls with a round edge along the top, open at the back
  const arcs = grid(some(12, 5), 0, PI), arch = (at: number, r: number) => (a: number): [number, number] => [at - cos(a) * r, max(0.44, wy + sin(a) * r)], hub = arch(bx, 0.5), e = 0.09;
  for (const [a, b] of [[x0, bx - 0.5], [bx + 0.5, x1]]) k.face([[a, 0.44, W], [b, 0.44, W], [b, 1, W], [a, 1, W]], 'paint', { both: true, rust: 0.8 }); k.skin(arcs, [0, 1], (a, v) => [hub(a)[0], v ? 1 : hub(a)[1], W], 'paint', { both: true, rust: 0.85 }).skin(arcs, [0, 1], (a, v) => [...hub(a), lerp(0.5, W, v)] as V, 'under', { both: true });
  k.face([[x0, 1, W], [x1, 1, W], [x1, y1 - e, W], [x0, y1 - e, W]], 'paint', { both: true, rust: 0.5 }).skin([x0, x1], some(grid(3, 0, PI / 2), [0, PI / 2]), (x, a) => [x, y1 - e + sin(a) * e, W - e + cos(a) * e], 'paint', { both: true }).face([[x0, y1, W - e], [x1, y1, W - e], [x1, y1, e - W], [x0, y1, e - W]], 'paint', { rust: 0.2 });
  const front: V[] = [[x1, y0, W], [x1, y0, -W], [x1, y1 - e, -W], [x1, y1, e - W], [x1, y1, W - e], [x1, y1 - e, W]]; k.face(front, 'paint', { rust: 0.3 });
  // the frame of the back doors, and the doors swung wide
  const dz = 0.72, d0 = 0.66, d1 = 2.36; k.face([[x0, 0.44, dz], [x0, 0.44, W], [x0, y1 - e, W], [x0, y1 - e, dz]], 'paint', { both: true, rust: 0.5 }).face([[x0, d1, -dz], [x0, d1, dz], [x0, y1 - e, dz], [x0, y1 - e, -dz]], 'paint').face([[x0, y1 - e, -W], [x0, y1 - e, W], [x0, y1, W - e], [x0, y1, e - W]], 'paint').face([[x0, 0.44, -dz], [x0, 0.44, dz], [x0, d0, dz], [x0, d0, -dz]], 'paint', { rust: 0.7 });
  for (const [s, swing] of [[1, 0.35], [-1, 0.75]] as const) { const h: V = [x0 - 0.02, d0, s * (dz + 0.03)], ex = -cos(swing) * 0.7, ez = s * sin(swing) * 0.7, p = (u: number, y: number, o = 0): V => [h[0] + ex * u + (s * sin(swing)) * 0 - o * sin(swing), y, h[2] + ez * u + s * o * cos(swing)], put = (q: V[], w: Stuff, r = 0.4) => k.face(s > 0 ? q : [...q].reverse(), w, { rust: r }); // the outside of a door looks sideways now
    const flip = (u0: number, u1: number, a: number, b: number, o: number): V[] => [p(u1, a, o), p(u0, a, o), p(u0, b, o), p(u1, b, o)], inner = (u0: number, u1: number, a: number, b: number, o: number): V[] => [p(u0, a, o), p(u1, a, o), p(u1, b, o), p(u0, b, o)];
    for (const [a, b] of [[d0, 1.6], [2.1, d1]]) { put(flip(0, 1, a, b, 0.03), 'paint'); put(inner(0, 1, a, b, 0), 'plate'); } for (const [u, v] of [[0, 0.16], [0.84, 1]]) { put(flip(u, v, 1.6, 2.1, 0.03), 'paint'); put(inner(u, v, 1.6, 2.1, 0), 'plate'); } put([p(1, d0, 0), p(1, d0, 0.03), p(1, d1, 0.03), p(1, d1, 0)], 'black');
    if (s > 0) k.pane([p(0.84, 1.6, 0.015), p(0.16, 1.6, 0.015), p(0.16, 2.1, 0.015), p(0.84, 2.1, 0.015)]); } // the other one is broken out
  // the room in it: bare shelves with their doors open, and a bench. The stretcher is outside (`breakdown.ts`)
  const iw = W - 0.04, f = 0.68, wall: Stuff = 'plate'; k.face([[x0, f, iw], [x1 - 0.05, f, iw], [x1 - 0.05, f, -iw], [x0, f, -iw]], 'dash', { rust: 0.3 }).face([[x1 - 0.05, f, -iw], [x1 - 0.05, f, iw], [x1 - 0.05, y1 - 0.05, iw], [x1 - 0.05, y1 - 0.05, -iw]], wall).face([[x1, f, iw], [x0, f, iw], [x0, y1 - 0.05, iw], [x1, y1 - 0.05, iw]], wall, { both: true }).face([[x0, y1 - 0.05, -iw], [x1, y1 - 0.05, -iw], [x1, y1 - 0.05, iw], [x0, y1 - 0.05, iw]], wall);
  k.box(-2.7, 0.4, f, 1.12, 0.52, iw, 'cloth', { not: 'dr' }); if (!lo) {
    k.box(-2.6, 0.7, f, 1.05, -iw, -0.62, wall, { not: 'dl' }).box(-2.6, 0.7, 1.55, 1.6, -iw, -0.66, wall).box(-2.6, 0.7, 2.05, 2.1, -iw, -0.66, wall); for (const x of [-2.6, -1.78, -0.96, -0.14, 0.68]) k.box(x, x + 0.03, 1.05, 2.6, -iw, -0.66, wall, { not: 'd' });
    k.fine(() => { for (const [x, y, a] of [[-2.58, 1.08, 1.9], [-1.76, 1.62, 1.3], [-0.94, 1.08, 2.3], [-0.12, 1.62, 0.9]]) k.sheet([[x, y, -0.65], [x + cos(a) * 0.78, y, -0.65 + sin(a) * 0.78], [x + cos(a) * 0.78, y + 0.42, -0.65 + sin(a) * 0.78], [x, y + 0.42, -0.65]], 'plate', 'pale'); k.box(-1.5, -1.3, 1.05, 1.15, -0.95, -0.8, 'pale').box(-2.35, -2.2, 1.05, 1.1, -0.9, -0.72, 'pale'); });
  }
  // the van in front of it
  const wind = (y: number) => lerp(2.42, 1.72, (y - 1.18) / 0.72), nose = 3.12, cab = arch(fx, 0.47);
  k.skin(arcs, [0, 1], (a, v) => [cab(a)[0], v ? 0.92 : cab(a)[1], C], 'paint', { both: true, rust: 0.95 }).skin(arcs, [0, 1], (a, v) => [...cab(a), lerp(0.45, C, v)] as V, 'under', { both: true }); for (const [a, b] of [[x1, fx - 0.47], [fx + 0.47, nose]]) k.face([[a, 0.44, C], [b, 0.44, C], [b, 0.92, C], [a, 0.92, C]], 'paint', { both: true, rust: 0.9 });
  k.face([[x1, 0.92, C], [nose, 0.92, C], [nose - 0.03, 0.98, C], [2.5, 1.14, C - 0.02], [x1, 1.2, C - 0.01]], 'paint', { both: true, rust: 0.4 }).face([[nose, 0.42, C], [nose, 0.42, -C], [nose, 0.92, -C], [nose - 0.03, 0.98, -C], [nose - 0.03, 0.98, C], [nose, 0.92, C]], 'paint', { rust: 0.6 });
  // somebody opened the hood and did not get it going again: it still stands on its rod
  const hx = 2.42 + 0.72 * cos(1.08), hy = 1.17 + 0.72 * sin(1.08); k.sheet([[2.42, 1.17, 0.03 - C], [2.42, 1.17, C - 0.03], [hx, hy, C - 0.05], [hx, hy, 0.05 - C]].map((p) => p as V).reverse(), 'paint', 'under', { rust: 0.5 }).face([[2.42, 0.74, C - 0.03], [nose - 0.03, 0.74, C - 0.03], [nose - 0.03, 0.74, 0.03 - C], [2.42, 0.74, 0.03 - C]], 'under').face([[2.42, 0.74, C - 0.03], [2.42, 0.74, 0.03 - C], [2.42, 1.17, 0.03 - C], [2.42, 1.17, C - 0.03]], 'under').face([[nose - 0.035, 0.74, 0.03 - C], [nose - 0.035, 0.74, C - 0.03], [nose - 0.035, 0.97, C - 0.03], [nose - 0.035, 0.97, 0.03 - C]], 'under').face([[nose - 0.03, 0.74, C - 0.02], [2.42, 0.74, C - 0.02], [2.42, 1.15, C - 0.02], [nose - 0.03, 0.97, C - 0.02]], 'under', { both: true });
  k.box(2.5, 2.98, 0.74, 0.96, -0.3, 0.3, 'steel', { rust: 0.85, not: 'd' }); k.fine(() => { k.round('y', [2.72, 0.96, 0], [[0, 0.17], [0.09, 0.17], [0.09, 0.001]], 'black', 12).pipe([[3.0, 0.92, 0.12], [2.94, 1.04, 0.42], [2.62, 1.0, 0.66]], 0.028, 'black', 6).pipe([[2.96, 0.97, -0.82], [hx - 0.1, hy - 0.2, -0.82]], 0.009, 'chrome', 4).box(2.5, 2.72, 0.74, 0.79, -0.84, -0.6, 'steel', { rust: 0.9, not: 'd' }); });
  const roof = 1.96, hz = C - 0.09; k.face([[x1, roof, hz - 0.04], [1.66, roof, hz - 0.04], [1.66, roof, 0.04 - hz], [x1, roof, 0.04 - hz]], 'paint').face([[x1, 1.88, hz], [1.74, 1.88, hz], [1.66, roof, hz - 0.04], [x1, roof, hz - 0.04]], 'paint', { both: true }).face([[1.74, 1.88, hz], [1.74, 1.88, -hz], [1.66, roof, 0.04 - hz], [1.66, roof, hz - 0.04]], 'paint');
  const at = (y: number, z: number): V => [wind(y), y, z], zAt = (y: number) => lerp(C - 0.02, hz, (y - 1.18) / 0.7); k.pane([at(1.18, zAt(1.18) - 0.07), at(1.18, 0.07 - zAt(1.18)), at(1.88, 0.07 - hz), at(1.88, hz - 0.07)]).sheet([at(1.18, zAt(1.18)), at(1.18, zAt(1.18) - 0.07), at(1.88, hz - 0.07), at(1.88, hz)], 'paint', 'dash', { both: true }).pane([[1.12, 1.2, zAt(1.2) - 0.01], [wind(1.2) - 0.14, 1.2, zAt(1.2) - 0.01], [wind(1.84) - 0.12, 1.84, hz - 0.01], [1.12, 1.84, hz - 0.01]], true);
  k.sheet([[x1, 1.2, zAt(1.2)], [1.12, 1.2, zAt(1.2)], [1.12, 1.88, hz], [x1, 1.88, hz]], 'paint', 'dash', { both: true }).sheet([[wind(1.2) - 0.14, 1.2, zAt(1.2)], [wind(1.2), 1.2, zAt(1.2)], [wind(1.88), 1.88, hz], [wind(1.88) - 0.12, 1.88, hz]], 'paint', 'dash', { both: true });
  if (!lo) k.box(1.05, 1.5, 0.75, 1.0, 0.2, 0.82, 'cloth', { both: true, not: 'd' }).box(1.02, 1.15, 1.0, 1.46, 0.27, 0.75, 'cloth', { both: true, not: 'd' }).box(1.04, 1.12, 1.48, 1.64, 0.4, 0.62, 'cloth', { both: true }).box(1.95, 2.4, 0.95, 1.18, -0.9, 0.9, 'dash', { not: 'f' }).face([[x1, 0.6, 0.94], [2.4, 0.6, 0.94], [2.4, 0.6, -0.94], [x1, 0.6, -0.94]], 'under').face([[2.4, 0.6, C - 0.03], [x1, 0.6, C - 0.03], [x1, 1.19, C - 0.03], [2.4, 1.19, C - 0.03]], 'dash', { both: true });
  // its face: a grille, square lamps and a bumper
  k.face([[nose + 0.006, 0.6, 0.56], [nose + 0.006, 0.6, -0.56], [nose + 0.006, 0.88, -0.56], [nose + 0.006, 0.88, 0.56]], 'black').face([[nose + 0.01, 0.64, 0.9], [nose + 0.01, 0.64, 0.6], [nose + 0.01, 0.86, 0.6], [nose + 0.01, 0.86, 0.9]], 'lamp', { both: true, rust: 0 }).box(nose, nose + 0.13, 0.36, 0.54, -C, C, 'chrome', { rust: 0.85 });
  k.fine(() => { for (let i = 0; i < 5; i++) k.box(nose + 0.006, nose + 0.02, 0.625 + i * 0.053, 0.642 + i * 0.053, -0.56, 0.56, 'chrome', { not: 'blr' }); k.box(nose + 0.008, nose + 0.02, 0.6, 0.63, 0.6, 0.9, 'amber', { both: true, not: 'b' }).pipe([[2.2, 1.24, C - 0.02], [2.24, 1.4, C + 0.16]], 0.012, 'black', 4, { both: true }).box(2.22, 2.26, 1.3, 1.6, C + 0.08, C + 0.24, 'black', { both: true }).box(1.2, 1.36, 1.08, 1.11, C - 0.02, C + 0.03, 'black', { both: true, not: 'l' }); for (const x of [x1 + 0.08, 2.02]) k.face([[x, 0.92, C + 0.003], [x + 0.012, 0.92, C + 0.003], [x + 0.012, 1.17, C], [x, 1.17, C]], 'black', { both: true }); });
  // the colors it was seen by: a band all round, red lamps in the corners and across the roof of the van
  const band = (a: number, b: number, z: number, y = 1.32, h = 0.24) => k.face([[a, y, z + 0.004], [b, y, z + 0.004], [b, y + h, z + 0.004], [a, y + h, z + 0.004]], 'orange', { both: true, rust: 0.2 }); band(x0, x1, W); k.face([[x1 + 0.004, 2.0, W - 0.1], [x1 + 0.004, 2.0, 0.1 - W], [x1 + 0.004, 2.12, 0.1 - W], [x1 + 0.004, 2.12, W - 0.1]], 'orange');
  k.box(1.1, 1.36, roof, roof + 0.14, -0.62, 0.62, 'red', { rust: 0, not: 'd' }).box(1.08, 1.38, roof, roof + 0.03, -0.66, 0.66, 'chrome', { not: 'd' }); for (const z of [-0.86, 0.86]) k.box(x1, x1 + 0.05, 2.3, 2.46, z - 0.13, z + 0.13, 'red', { rust: 0, not: 'b' }).box(x0 - 0.03, x0, 2.42, 2.55, z - 0.12, z + 0.12, 'red', { rust: 0, not: 'f' }).box(x0 - 0.03, x0, 0.98, 1.22, z - 0.06, z + 0.06, 'red', { rust: 0, not: 'f' });
  k.fine(() => {
    for (const x of [-2.9, 0.7]) k.box(x - 0.14, x + 0.14, 2.36, 2.5, W, W + 0.03, x < 0 ? 'red' : 'amber', { both: true, rust: 0, not: 'l' });
    k.strokes('AMBULANCE', -1.1, 1.72, 0.2, 0.3, 0.11, 0.05, 'orange', (u, v) => [u, v, W + 0.004]).strokes('AMBULANCE', 1.1, 1.72, 0.2, 0.3, 0.11, 0.05, 'orange', (u, v) => [-u, v, -W - 0.004]).strokes('AMBULANCE', 0, 2.2, 0.11, 0.16, 0.06, 0.03, 'pale', (u, v) => [x1 + 0.006, v, u === 0 ? 0 : -u]);
    // lockers in its sides: lines and handles
    for (const [a, b, u, v] of [[-3.0, -2.35, 0.62, 1.26], [-0.95, -0.25, 0.62, 1.26], [0.0, 0.8, 0.62, 2.2]]) { for (const x of [a, b]) k.face([[x, u, W + 0.003], [x + 0.012, u, W + 0.003], [x + 0.012, v, W + 0.003], [x, v, W + 0.003]], 'black', { both: true }); for (const y of [u, v]) k.face([[a, y, W + 0.003], [b, y, W + 0.003], [b, y + 0.012, W + 0.003], [a, y + 0.012, W + 0.003]], 'black', { both: true }); k.box(b - 0.16, b - 0.08, (u + v) / 2, (u + v) / 2 + 0.05, W, W + 0.02, 'chrome', { both: true, not: 'l' }); }
  });
  k.box(x0 - 0.22, x0 - 0.02, 0.4, 0.5, -1, 1, 'steel', { rust: 0.85 }).wheel(fx, C - 0.02, R, 0.22, 'steel', 0.06, -1).wheel(bx, W - 0.06, R, 0.42, 'steel', 0.12);
  // the front wheel on the side of the road is off. It lies beside it, and the jack still holds
  k.round('z', [fx, R - 0.04, C - 0.2], some([[-0.05, 0.001], [-0.05, 0.16], [0.05, 0.16], [0.05, 0.07], [0.09, 0.06], [0.09, 0.001]], [[-0.05, 0.16], [0.05, 0.16], [0.05, 0.001]]), 'steel', 14, { rust: 1 });
  k.round('y', [2.75, 0.13, C + 0.86], some([[-0.12, R * 0.62], [-0.12, R * 0.92], [-0.05, R], [0.05, R], [0.11, R * 0.92], [0.11, R * 0.62], [0.02, R * 0.6]], [[-0.12, R], [0.11, R], [0.11, R * 0.6]]), 'tire', 18, { rust: 0 }).round('y', [2.75, 0.13, C + 0.86], [[0.03, R * 0.62], [0.05, R * 0.3], [0.09, R * 0.28], [0.09, 0.001]], 'steel', 14, { rust: 0.8 });
  k.box(1.25, 1.5, -0.03, 0.03, C - 0.36, C - 0.14, 'steel', { rust: 1 }).round('y', [1.375, 0.03, C - 0.25], [[0, 0.05], [0.26, 0.045], [0.26, 0.03], [0.4, 0.03]], 'red', 8, { rust: 0.9 }).box(1.31, 1.44, 0.41, 0.44, C - 0.31, C - 0.19, 'steel', { rust: 1 });
  k.fine(() => k.pipe([[1.42, 0.09, C - 0.25], [1.62, 0.05, C + 0.3]], 0.012, 'steel', 5, { rust: 1 }).pipe([[2.1, 0.03, C + 0.62], [1.72, 0.03, C + 0.84]], 0.012, 'steel', 5, { rust: 1 }).pipe([[1.82, 0.03, C + 0.55], [2.0, 0.03, C + 0.9]], 0.012, 'steel', 5, { rust: 1 }));
  k.shade(x0, x1, 0.45, y1, W).shade(x1, 1.75, 0.45, roof, 0.9).shade(1.75, nose, 0.4, 1.05, C);
}
/** `lo`: as it looks from afar: a few boxes. */
export function rigOf(name: RigName, lo = false): Omit<Car, 'spec' | 'seat'> { const k = new Smith(lo); (name === 'engine' ? engine : ambulance)(k); return { far: k.far, near: k.near, glass: k.glass, hull: k.hull }; }
