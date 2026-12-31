/** Draws the houses that are gone (`ruin.ts` says which, and what of them is solid): one that burned down, one that came down on itself, and one that was never finished. All of it goes into the town's own meshes. */
import { look } from '../build/skins';
import { BASE, homeOf, roof, yawOf } from './fronts';
import type { Crew, V } from './facade';
import type { Kit, Look } from './kit';
import { grown, type Plot } from './plots';
import { RING, UP, FRAME, propsOf, ringOf, type End, type Prop } from './ruin';
import { dice } from './shards';

const CHAR = look('wood', 0.075, 0.066, 0.06), COAL = look('planks', 0.1, 0.09, 0.083), ASH = [look('plain', 0.052, 0.049, 0.047, 0.97), look('plain', 0.066, 0.063, 0.06, 0.97), look('plain', 0.08, 0.077, 0.073, 0.97), look('plain', 0.043, 0.04, 0.038, 0.97)], SOOT = look('concrete', 0.42, 0.4, 0.38), RUST = look('tin', 0.62, 0.42, 0.3), IRON = look('plain', 0.11, 0.07, 0.05, 0.85), SOOTY = look('brick', 0.6, 0.52, 0.48), ENAMEL = look('plain', 0.5, 0.48, 0.44, 0.4);
const LUMBER = look('wood', 0.66, 0.62, 0.55), GRAY = look('wood', 0.52, 0.51, 0.48), PLY = look('plywood', 0.72, 0.68, 0.6), ROT = [look('wood', 0.3, 0.27, 0.22), look('wood', 0.38, 0.35, 0.28), look('wood', 0.24, 0.25, 0.17), look('wood', 0.33, 0.29, 0.25)], HARD = look('concrete', 0.95), BARE = look('planks', 0.5, 0.43, 0.35);
type Rnd = () => number;
type Ground = (x: number, z: number) => number;

/** Something round that stands on `y`, `flat` sides, wider or narrower at the top. */
function drum(k: Kit, x: number, y: number, z: number, r0: number, r1: number, h: number, l: Look, top: Look = l, n = 10) {
  const ring = (r: number, w: number): V[] => Array.from({ length: n }, (_, i) => { const a = -(i / n) * Math.PI * 2; return [x + Math.cos(a) * r, w, z + Math.sin(a) * r]; }), a = ring(r0, y), b = ring(r1, y + h), out = (p: V): V => [p[0] - x, 0, p[2] - z].map((v) => v / Math.max(1e-6, Math.hypot(p[0] - x, p[2] - z))) as V;
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; k.face([a[i], a[j], b[j], b[i]], l, a[i], [out(a[i]), out(a[j]), out(b[j]), out(b[i])]); } k.face(b, top);
}
/** A timber broken off at its upper end: a stake with a slanting tip. */
const stake = (k: Kit, x: number, y: number, z: number, h: number, w: number, lean: [number, number], l: Look) => k.beam([x, y - 0.3, z], [x + lean[0] * h, y + h, z + lean[1] * h], w, w, l).beam([x + lean[0] * h, y + h - 0.05, z + lean[1] * h], [x + lean[0] * h * 1.12 + 0.02, y + h * 1.12 + 0.12, z + lean[1] * h * 1.12], w * 0.45, w * 0.6, l);
/** The ground inside, as it lies there, in patches of a few colors. `inset`: how far from the outline. */
function floorOf(k: Kit, q: Plot, ground: Ground, looks: Look[], rnd: Rnd, bumps: number, inset = 0.12) {
  const p = grown(q.p, -inset) ?? q.p, N = Math.max(5, Math.round(Math.max(q.sides[0].L, q.sides[1].L) / 1.1)), at = (u: number, v: number): V => { const x = (p[0].x + (p[1].x - p[0].x) * u) * (1 - v) + (p[3].x + (p[2].x - p[3].x) * u) * v, z = (p[0].z + (p[1].z - p[0].z) * u) * (1 - v) + (p[3].z + (p[2].z - p[3].z) * u) * v; return [x, 0, z]; };
  const g = Array.from({ length: N + 1 }, (_, i) => Array.from({ length: N + 1 }, (_, j): V => { const rim = i === 0 || j === 0 || i === N || j === N, a = at((i + (rim ? 0 : (rnd() - 0.5) * 0.7)) / N, (j + (rim ? 0 : (rnd() - 0.5) * 0.7)) / N); a[1] = ground(a[0], a[2]) - q.floor + 0.035 + (rim ? 0 : rnd() ** 2 * bumps); return a; }));
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const f = [g[i][j], g[i + 1][j], g[i + 1][j + 1], g[i][j + 1]], y = (f[1][2] - f[0][2]) * (f[3][0] - f[0][0]) - (f[1][0] - f[0][0]) * (f[3][2] - f[0][2]), l = looks[Math.floor(rnd() ** 1.4 * looks.length)]; for (const t of [[f[0], f[1], f[2]], [f[0], f[2], f[3]]]) k.face(y > 0 ? t : [...t].reverse(), l); }
}
/** The ring of the foundation, block by block: `ragged` breaks its top. */
function ring(c: Crew, q: Plot, how: 'burned' | 'unbuilt', l: Look, top: number, ragged: number, rnd: Rnd) {
  const B = q.low - q.floor - 0.2; for (const { side, from, to } of ringOf(q, how)) { const s = q.sides[side], n = ragged ? Math.max(1, Math.round((to - from) / 1.1)) : 1; c.shell.at(s.a.x, q.floor, s.a.z, yawOf(s)); for (let i = 0; i < n; i++) { const a = from + ((to - from) * i) / n, b = from + ((to - from) * (i + 1)) / n, t = top - (rnd() < 0.45 ? rnd() * ragged : 0); c.shell.box((a + b) / 2, B, -RING / 2, b - a, t - B, RING, l); } }
}
const stand = (c: Crew, q: Plot, p: Prop, ground: Ground) => { const y = ground(p.x, p.z); for (const k of [c.shell, c.trim]) k.at(p.x, y, p.z, p.yaw); return y - q.floor; };

function burned(c: Crew, q: Plot, ground: Ground, rnd: Rnd) {
  const { shell, trim } = c; ring(c, q, 'burned', SOOT, UP, 0.28, rnd); for (const k of [shell, trim]) k.at(0, q.floor, 0);
  floorOf(shell, q, ground, ASH, rnd, 0.2);
  // what still stands of the walls: posts on the ring, black, and a piece of one with its plate
  for (const { side, from, to } of ringOf(q, 'burned')) { const s = q.sides[side]; for (const k of [shell, trim]) k.at(s.a.x, q.floor, s.a.z, yawOf(s)); for (let t = from + 0.12; t < to; t += 0.42) { const near = Math.min(t - from, to - t) < 0.3 && (from < 0.1 || to > s.L - 0.1); if (rnd() > (near ? 0.85 : 0.3)) continue; stake(near ? shell : trim, t, UP - 0.05, -RING / 2, near ? 0.9 + rnd() * 1.7 : 0.25 + rnd() ** 2 * 1.5, near ? 0.13 : 0.075, [(rnd() - 0.5) * 0.12, (rnd() - 0.5) * 0.14], CHAR); } }
  const p = grown(q.p, -0.9) ?? q.p, spot = (u: number, v: number): V => { const x = (p[0].x + (p[1].x - p[0].x) * u) * (1 - v) + (p[3].x + (p[2].x - p[3].x) * u) * v, z = (p[0].z + (p[1].z - p[0].z) * u) * (1 - v) + (p[3].z + (p[2].z - p[3].z) * u) * v; return [x, ground(x, z) - q.floor, z]; }; for (const k of [shell, trim]) k.at(0, q.floor, 0);
  // beams that fell across each other, some with one end up on the ring
  const n = Math.round(9 + q.sides[0].L * q.sides[1].L * 0.09); for (let i = 0; i < n; i++) { const a = spot(rnd(), rnd()), turn = rnd() * 6.28, L = 1.6 + rnd() * 3.2, b: V = [a[0] + Math.cos(turn) * L, 0, a[2] + Math.sin(turn) * L], w = 0.09 + rnd() * 0.12; b[1] = ground(b[0], b[2]) - q.floor + (rnd() < 0.35 ? 0.35 + rnd() * 0.6 : 0.09); a[1] += 0.07 + rnd() * 0.12; const ends = [a, b].every((e) => within(q, e[0], e[2])); if (ends) shell.beam(a, b, w, w * (1 + rnd()), CHAR); }
  for (let i = 0; i < n * 2; i++) { const a = spot(rnd(), rnd()), turn = rnd() * 6.28, L = 0.4 + rnd() * 1.1, b: V = [a[0] + Math.cos(turn) * L, a[1] + 0.05 + rnd() * 0.18, a[2] + Math.sin(turn) * L]; a[1] += 0.05; if (within(q, b[0], b[2])) trim.beam(a, b, 0.05 + rnd() * 0.1, 0.03, rnd() < 0.6 ? COAL : CHAR); }
  for (let i = 0; i < 5; i++) { const a = spot(rnd(), rnd()), w = 0.45 + rnd() * 0.3, d = 0.7 + rnd() * 0.6, turn = rnd() * 6.28, co = Math.cos(turn), si = Math.sin(turn), y = a[1] + 0.12 + rnd() * 0.1, f = ([[-d, -w, 0], [d, -w, rnd() * 0.3], [d, w, rnd() * 0.35], [-d, w, rnd() * 0.15]] as const).map(([u, v, h]): V => [a[0] + u * co + v * si, y + h, a[2] - u * si + v * co]); shell.face(f.reverse(), RUST).face([...f].reverse(), RUST); if (i > 2) break; }
  for (const o of propsOf(q, 'burned')) {
    stand(c, q, o, ground); const { long: w, wide: d } = o;
    if (o.what === 'chimney') { // alone, with the hearth nobody sits at
      const H = q.top - q.floor + (q.roof === 'flat' ? 1 : 2.6), stack = 0.31; shell.box(-w / 2 + 0.16, -0.3, 0, 0.32, 1.35, d, SOOTY).box(w / 2 - 0.16, -0.3, 0, 0.32, 1.35, d, SOOTY).box(0, 1.02, 0, w, 0.5, d, SOOTY).box(0, -0.3, -d / 2 + 0.08, w, 1.4, 0.16, SOOTY).box(0, -0.2, d * 0.35, w + 0.3, 0.28, d * 0.9, SOOT);
      for (const [t, r] of [[1.5, 0.5], [1.72, 0.42]] as const) shell.box(0, t, 0, r * 2, 0.24, d * (r + 0.42), SOOTY); shell.box(0, 1.9, 0, stack * 2, H - 1.9, stack * 2, SOOTY); shell.box(-0.09, H - 0.04, 0.05, 0.42, 0.24, 0.46, SOOTY).box(-0.16, H + 0.18, 0.1, 0.24, 0.12, 0.3, SOOTY); trim.box(0, 1.5, d / 2 + 0.05, w + 0.1, 0.07, 0.22, CHAR);
      for (let i = 0; i < 14; i++) { const a = rnd() * 6.28, r = 0.8 + rnd() * 0.7; trim.beam([Math.cos(a) * r, 0.05, Math.sin(a) * r], [Math.cos(a) * r + (rnd() - 0.5) * 0.2, 0.06 + rnd() * 0.05, Math.sin(a) * r + 0.17], 0.095, 0.06, SOOTY, [0, 1, 0], true); }
    } else if (o.what === 'stove') { shell.box(0, 0, 0, w, o.high - 0.06, d, IRON); shell.box(0, o.high - 0.06, 0, w + 0.03, 0.04, d + 0.03, RUST).box(0, o.high - 0.02, -d / 2 + 0.03, w, 0.2, 0.05, RUST); trim.slab(-w / 2 + 0.07, w / 2 - 0.07, 0.16, 0.6, d / 2, d / 2 + 0.025, RUST); for (const [u, v] of [[-0.17, -0.14], [0.17, -0.14], [-0.17, 0.15], [0.17, 0.15]]) drum(trim, u, o.high - 0.02, v, 0.09, 0.09, 0.012, IRON, CHAR, 8); }
    else if (o.what === 'boiler') { const since = shell.points; drum(shell, 0, 0.06, 0, w / 2, w / 2, o.high, RUST, IRON); shell.beam([0.1, o.high, 0], [0.12, o.high + 0.45, 0.05], 0.03, 0.03, IRON); shell.tip(since, [0, 0, 0], [0.6, 0, 0.8], 0.09); }
    else { const h = o.high; shell.box(0, 0.08, 0, w - 0.1, 0.06, d - 0.1, ENAMEL); for (const v of [-1, 1]) shell.beam([-w / 2, h * 0.55, v * (d / 2 - 0.03)], [w / 2, h * 0.55, v * (d / 2 - 0.03)], 0.05, h * 0.85, ENAMEL, [0, 1, 0], true).beam([v * (w / 2 - 0.03), h * 0.55, -d / 2], [v * (w / 2 - 0.03), h * 0.55, d / 2], 0.05, h * 0.85, ENAMEL, [0, 1, 0], true); trim.box(0, 0.14, 0, w - 0.1, 0.12, d - 0.1, ASH[1]); }
  }
}
const within = (q: Plot, x: number, z: number) => q.sides.every((s) => (x - s.a.x) * -s.uz + (z - s.a.z) * s.ux < -0.15);

function crushed(c: Crew, q: Plot, ground: Ground, rnd: Rnd) {
  const { shell, trim } = c, { wall, cover, edge, gable } = homeOf(q, rnd), low = 0.7 + rnd() * 0.35, wide = Math.min(q.sides[0].L, q.sides[1].L), cx = q.p.reduce((s, p) => s + p.x / 4, 0), cz = q.p.reduce((s, p) => s + p.z / 4, 0), B = q.low - q.floor - 0.2;
  q.sides.forEach((s) => {
    for (const k of [shell, trim]) k.at(s.a.x, q.floor, s.a.z, yawOf(s)); shell.face([[0, B, 0], [s.L, B, 0], [s.L, 0.02, 0], [0, 0.02, 0]], BASE).face([[0, 0.02, 0], [s.L, 0.02, 0], [s.L, 0.02, -1.4], [0, 0.02, -1.4]], BARE);
    // the walls gave way in pieces, and lean out from under it
    for (let t = 0.05; t < s.L - 0.5;) {
      const w = Math.min(s.L - t - 0.05, 0.9 + rnd() * 1.9), h = low + 0.1 + rnd() * 0.75, tip = 0.1 + rnd() ** 1.6 * 0.75, since = shell.points, cut = Array.from({ length: 4 }, (_, i): V => [t + w - (w * i) / 3, h * (0.68 + rnd() * 0.42), 0]), face: V[] = [[t, 0, 0], [t + w, 0, 0], ...cut];
      shell.face(face, wall, [0, 0, 0]).face(face.map(([x, y]): V => [x, y, -0.12]).reverse(), BARE); for (let i = 1; i < 4; i++) { const [a, b] = [cut[i - 1], cut[i]]; shell.face([a, b, [b[0], b[1], -0.12], [a[0], a[1], -0.12]], BARE, a, [0, 1, 0]); } for (const [u, v] of [[t, cut[3][1]], [t + w, cut[0][1]]] as const) shell.face(u === t ? [[u, 0, -0.12], [u, 0, 0], [u, v, 0], [u, v, -0.12]] : [[u, 0, 0], [u, 0, -0.12], [u, v, -0.12], [u, v, 0]], BARE);
      shell.tip(since, [t, 0, 0], [1, 0, 0], tip).tip(since, [t + w / 2, 0, 0], [0, 0, 1], (rnd() - 0.5) * 0.12); t += w + 0.04 + rnd() * 0.2;
    }
    // studs, laths and a piece of the ceiling, pushed out over the lawn
    for (let i = 0; i < Math.round(s.L * 0.9); i++) { const t = 0.4 + rnd() * (s.L - 0.8), out = 0.5 + rnd() * 1.3, e = t + (rnd() - 0.5) * 1.6, g = (u: number, o: number) => { const p = shell.spot(u, 0, o); return ground(p.x, p.z) - q.floor; }; trim.beam([t, 0.3 + rnd() * low * 0.8, -0.15], [e, g(e, out) + 0.05, out], 0.05 + rnd() * 0.05, 0.09, rnd() < 0.5 ? BARE : ROT[3]); }
    for (let i = 0; i < 3; i++) { const t = 0.8 + rnd() * (s.L - 1.6), o = 1 + rnd() * 1.1, turn = rnd() * 3, L = 0.8 + rnd() * 1.1, p = shell.spot(t, 0, o), y = ground(p.x, p.z) - q.floor + 0.05; trim.beam([t - Math.cos(turn) * L * 0.5, y, o - Math.sin(turn) * L * 0.5], [t + Math.cos(turn) * L * 0.5, y + 0.03, o + Math.sin(turn) * L * 0.5], 0.16, 0.03, i ? wall : edge); }
  });
  // and the roof lies on all of it, whole enough to know it by
  const top = q.floor + low, own: Plot = { ...q, top, floors: 1, ...(q.roofPeak === undefined ? {} : { roofPeak: top + Math.min(3.2, q.roofPeak - q.top) }) }, since = [shell.points, trim.points], a = rnd() * 6.28;
  roof(c, own, wall, cover, { trim: edge, gable, gutter: null, vent: false, tired: { sag: Math.min(1.1, wide * 0.13), bare: 5, hole: true } }); [shell, trim].forEach((k, i) => k.tip(since[i], [cx, low, cz], [Math.cos(a), 0, Math.sin(a)], 0.06 + rnd() * 0.06));
  // the chimney fell too: its bricks lie on one side
  const s = q.sides[(q.front + 1) % 4], m = s.L * (0.3 + rnd() * 0.4); for (const k of [shell, trim]) k.at(s.a.x, q.floor, s.a.z, yawOf(s)); for (let i = 0; i < 34; i++) { const t = m + (rnd() + rnd() - 1) * 1.1, o = 0.55 + rnd() * rnd() * 1.5, p = shell.spot(t, 0, o), y = ground(p.x, p.z) - q.floor + 0.05 + Math.max(0, 0.3 - Math.abs(t - m) * 0.3 - Math.abs(o - 0.8) * 0.4) * rnd(), r = rnd() * 3; trim.beam([t, y, o], [t + Math.cos(r) * 0.2, y + rnd() * 0.05, o + Math.sin(r) * 0.2], 0.1, 0.065, SOOTY, [0, 1, 0], true); }
}

function unbuilt(c: Crew, q: Plot, ground: Ground, rnd: Rnd) {
  const { shell, trim } = c, T = FRAME, plate = 0.04, W = 0.12; ring(c, q, 'unbuilt', BASE, 0.02, 0, rnd); for (const k of [shell, trim]) k.at(0, q.floor, 0); floorOf(shell, q, ground, [look('concrete', 0.4, 0.34, 0.27), look('concrete', 0.33, 0.28, 0.22), look('concrete', 0.46, 0.4, 0.32)], rnd, 0.06);
  for (const [n, s] of q.sides.entries()) {
    for (const k of [shell, trim]) k.at(s.a.x, q.floor, s.a.z, yawOf(s)); const mine = ringOf(q, 'unbuilt').filter((r) => r.side === n), z = -RING / 2, look_ = () => (rnd() < 0.6 ? GRAY : LUMBER), stud = (t: number, y0: number, y1: number) => shell.beam([t, y0, z], [t + (rnd() < 0.07 ? (rnd() - 0.5) * 0.5 : 0), y1, z], 0.05, W, look_(), [0, 0, 1]);
    // the plates, the upper one double, and a header over each way in
    for (const { from, to } of mine) shell.beam([from, 0.02 + plate / 2, z], [to, 0.02 + plate / 2, z], W, plate, LUMBER, [0, 1, 0], true); shell.beam([0, T - 0.02, z], [s.L, T - 0.02, z], W, plate * 2, GRAY, [0, 1, 0], true);
    mine.slice(1).forEach((r, i) => shell.beam([mine[i].to - 0.1, 2.1, z], [r.from + 0.1, 2.1, z], W, 0.18, LUMBER, [0, 1, 0], true));
    // holes for windows, where there is room
    const holes = mine.flatMap(({ from, to }) => (to - from > 3 ? [(from + to) / 2] : [])).map((m) => ({ a: m - 0.6, b: m + 0.6 })); for (const { a, b } of holes) { shell.beam([a, 2.08, z], [b, 2.08, z], W, 0.18, GRAY, [0, 1, 0], true).beam([a, 0.86, z], [b, 0.86, z], W, plate, GRAY, [0, 1, 0], true); }
    for (const { from, to } of mine) { const m = Math.max(1, Math.round((to - from) / 0.42)); for (let i = 0; i <= m; i++) { const t = Math.min(to - 0.03, Math.max(from + 0.03, from + ((to - from) * i) / m)), h = holes.find((o) => t > o.a + 0.04 && t < o.b - 0.04); if (h) { stud(t, 0.06, 0.85); stud(t, 2.17, T - 0.06); } else if (i && i < m && rnd() < 0.09) continue; else stud(t, 0.06, T - 0.06); } } for (const { a, b } of holes) { stud(a, 0.06, T - 0.06); stud(b, 0.06, T - 0.06); }
    // a brace, and the first sheets of plywood, one of them come loose
    if (n % 2 === 0) shell.beam([0.1, 0.1, 0.03], [Math.min(2.6, s.L * 0.4), T - 0.1, 0.03], 0.09, 0.03, LUMBER, [0, 0, 1]);
    if (n === (q.front + 1) % 4 || n === q.front) { const at = n === q.front && q.door < s.L / 2 ? s.L - 1.24 : 0.02, sheet = (t: number, tip: number) => { const since = shell.points; shell.slab(t, t + 1.2, 0.03, 2.42, 0.004, 0.022, PLY).face([[t + 1.2, 0.03, 0], [t, 0.03, 0], [t, 2.42, 0], [t + 1.2, 2.42, 0]], PLY); if (tip) shell.tip(since, [t, 0.03, 0], [0, 0, 1], tip).tip(since, [t, 0.03, 0], [1, 0, 0], 0.07); }; if (n === q.front) sheet(at, 0); else { sheet(0.02, 0); sheet(1.26, 0); if (s.L > 5.5) sheet(2.62, 0.09); } }
  }
  // rafters over a good half of it, a few of the rest hanging down into it
  const spin = q.sides[0].L >= q.sides[1].L ? 0 : 1, p = q.p.map((_, i) => q.p[(i + spin) % 4]), wide = Math.hypot(p[2].x - p[1].x, p[2].z - p[1].z), rise = Math.min(3.2, wide * 0.36), long = Math.hypot(p[1].x - p[0].x, p[1].z - p[0].z), n = Math.round(long / 0.61), at = (u: number, v: number, y: number): V => [(p[0].x + (p[1].x - p[0].x) * u) * (1 - v) + (p[3].x + (p[2].x - p[3].x) * u) * v, y, (p[0].z + (p[1].z - p[0].z) * u) * (1 - v) + (p[3].z + (p[2].z - p[3].z) * u) * v];
  for (const k of [shell, trim]) k.at(0, q.floor, 0); const done = Math.round(n * (0.55 + rnd() * 0.12)); shell.beam(at(0, 0.5, T + rise), at(done / n + 0.02, 0.5, T + rise), 0.04, 0.2, LUMBER, [0, 1, 0], true);
  for (let i = 0; i <= n; i++) { const u = Math.min(0.997, Math.max(0.003, i / n)); if (i > done) { if (rnd() < 0.42) shell.beam(at(u, 0.02, T + 0.05), at(Math.min(0.98, u + (rnd() - 0.4) * 0.12), 0.45 + rnd() * 0.12, 0.25), 0.045, 0.14, GRAY); else if (rnd() < 0.5) shell.beam(at(u, 0, T + 0.05), at(u, 1, T + 0.05), 0.045, 0.14, GRAY); continue; } for (const v of [0, 1]) if (rnd() > 0.06) shell.beam(at(u, v ? 1.05 : -0.05, T - 0.03), at(u, 0.5, T + rise), 0.045, 0.15, rnd() < 0.5 ? GRAY : LUMBER); if (i % 2 === 0) shell.beam(at(u, 0.01, T + 0.08), at(u, 0.99, T + 0.08), 0.045, 0.14, GRAY); }
  for (const o of propsOf(q, 'unbuilt')) {
    stand(c, q, o, ground); const { long: L, wide: w, high: H } = o;
    if (o.what === 'mixer') { // on two wheels, its drum tipped up, and what was in it is stone now
      const paint = look('paint', 0.42, 0.2, 0.07), since = shell.points; drum(shell, 0, 0, 0, 0.24, 0.36, 0.34, paint, paint, 12); drum(shell, 0, 0.34, 0, 0.36, 0.23, 0.36, paint, HARD, 12); drum(shell, 0, 0.62, 0, 0.17, 0.19, 0.1, HARD, HARD, 9); shell.tip(since, [0, 0.35, 0], [0, 0, 1], -0.85);
      for (const v of [-1, 1]) { shell.beam([0, 0.42, v * 0.4], [-0.42, 0.02, v * 0.4], 0.05, 0.05, IRON).beam([0, 0.42, v * 0.4], [0.4, 0.02, v * 0.4], 0.05, 0.05, IRON); const a = shell.points; drum(shell, -0.42, -0.04, v * 0.4, 0.2, 0.2, 0.08, look('plain', 0.03, 0.03, 0.03, 0.9), IRON, 12); shell.tip(a, [-0.42, 0, v * 0.4], [1, 0, 0], (v * Math.PI) / 2); } shell.beam([0, 0.42, -0.42], [0, 0.42, 0.42], 0.05, 0.05, IRON).box(-0.5, 0.3, 0, 0.3, 0.34, 0.3, paint);
      for (let i = 0; i < 4; i++) shell.box(0.95 + (i % 2) * 0.12, Math.floor(i / 2) * 0.15 - 0.02, -0.25 + (i % 2) * 0.5, 0.62, 0.15, 0.4, look('concrete', 0.86, 0.83, 0.77)); // bags that got wet, and set
    } else if (o.what === 'stack') { for (let h = 0; h < 5; h++) for (let i = 0; i < 6; i++) { if (h === 4 && rnd() < 0.5) continue; const v = -w / 2 + 0.08 + (i * (w - 0.16)) / 5, e = (rnd() - 0.5) * 0.24; shell.beam([-L / 2 + e, 0.13 + h * 0.092 - (h * Math.abs(i - 2.5)) * 0.006, v], [L / 2 + e, 0.12 + h * 0.088 + rnd() * 0.012, v + (rnd() - 0.5) * 0.06], 0.14, 0.045, ROT[Math.floor(rnd() * 4)], [0, 1, 0], true); } for (const u of [-1.1, 0, 1.1]) shell.box(u, -0.02, 0, 0.09, 0.1, w, ROT[0]); }
    else { // a timber on two trestles, and the lunch of that day
      for (const u of [-0.9, 0.9]) { shell.beam([u, H - 0.22, -0.02], [u, H - 0.22, 0.02], 0.7, 0.09, GRAY); shell.beam([u, H - 0.2, -0.3], [u, H - 0.2, 0.3], 0.09, 0.09, GRAY, [0, 1, 0], true); for (const v of [-1, 1]) for (const e of [-1, 1]) trim.beam([u + e * 0.02, H - 0.2, v * 0.24], [u + e * 0.24, -0.05, v * 0.32], 0.04, 0.09, GRAY); } shell.beam([-L / 2, H - 0.08, 0], [L / 2, H - 0.08, 0], 0.26, 0.14, LUMBER, [0, 1, 0], true);
      const box = (u: number, l: Look, turn: number) => { const since = shell.points; shell.box(u, H - 0.01, 0, 0.28, 0.15, 0.17, l); shell.box(u, H + 0.14, 0, 0.26, 0.035, 0.12, l); shell.beam([u - 0.06, H + 0.2, 0], [u + 0.06, H + 0.2, 0], 0.02, 0.02, IRON).slab(u - 0.03, u + 0.03, H + 0.1, H + 0.14, 0.085, 0.1, look('steel', 0.8)); shell.tip(since, [u, H, 0], [0, 1, 0], turn); }; box(-0.78, look('paint', 0.36, 0.08, 0.06), 0.25); box(-0.28, look('paint', 0.1, 0.17, 0.3), -0.12); box(0.72, look('steel', 0.62, 0.63, 0.6), 0.5); drum(shell, 0.2, H - 0.01, 0.02, 0.045, 0.045, 0.25, look('paint', 0.1, 0.2, 0.13), look('steel', 0.8), 8);
    }
  }
}
/** Draws what is left of a house, or what there ever was of it. */
export function ruin(c: Crew, q: Plot, how: End, ground: Ground) { const rnd = dice(q.p[0].x, q.p[0].z, how); (how === 'burned' ? burned : how === 'crushed' ? crushed : unbuilt)(c, q, ground, rnd); for (const k of [c.shell, c.trim]) k.at(0, 0, 0); }
