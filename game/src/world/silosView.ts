/** Draws the cement silos (`silos.ts` says where everything is). All of it goes into the town's own meshes: the big shape into the ones seen from afar, railings, hatches and pipes into the ones drawn near you. */
import { luck, town } from './age';
import { quad, shaded, sides, wallFace, wallLamp, type Crew, type V } from './facade';
import { look } from './fronts';
import type { Hole } from './inside';
import { CELLS, DOCK, DOOR, DRAINS, FOOT, GALLERY, LADDER, LIP, POUR, POURED, RUBBLE, SILOS, STUBS, TOWER, WALL, WORDS, reach, wallAt, wallColor } from './silos';

const RAW: V = [...POURED], DARK = look('plain', 0.03, 0.03, 0.032, 0.8), GLASS = look('plain', 0.05, 0.065, 0.07, 0.08), FRAME = look('plain', 0.3, 0.31, 0.3, 0.7), GRAY = look('planks', 0.62, 0.6, 0.57), RAIL = look('steel', 0.3, 0.3, 0.29, 0.6), RUST = look('steel', 0.5, 0.33, 0.22, 0.85), PALE = look('plain', 0.72, 0.71, 0.66, 0.8), STEEL = look('steel', 0.36, 0.3, 0.25, 0.8), NEW = look('steel', 0.34, 0.42, 0.4, 0.6);
/** The picture of the concrete is spread out: from the road one sees a wall and not its pattern. */
const SPREAD = 4.6, { high } = CELLS, ROOF = high + GALLERY.high, UP = 34.4;
/** The outline of the cells, moved out by `out`: one spot for the start of each side. */
function ring(far: number | ((i: number) => number)): V[] { return WALL.map((p, i) => { const out = typeof far === 'number' ? far : far(i), q = WALL[(i + WALL.length - 1) % WALL.length].nb, x = p.na.x + q.x, z = p.na.z + q.z, l = Math.hypot(x, z), k = out / ((p.na.x * x + p.na.z * z) / l); return [p.a.x + (x / l) * k, 0, p.a.z + (z / l) * k]; }); }
const at = ([x, , z]: V, y: number): V => [x, y, z];

/** The silos, standing at `SILOS.y` over the sea, with what lies round them on the ground. */
export const raiseSilos = (groundAt: (x: number, z: number) => number) => (pairAt: (x: number, z: number) => Crew) => {
  const c = pairAt(SILOS.x, SILOS.z), { shell, trim } = c, age = town.age, old = age > 0, set = (x: number, y: number, z: number, yaw: number) => { for (const k of [shell, trim]) { k.at(SILOS.x + x, SILOS.y + y, SILOS.z + z, yaw); k.top = null; } };
  /** Walls that face the town never dry: they go dark. */
  const wall = (north: boolean, k = 1): ReturnType<typeof look> => ({ ...look('stucco', ...(RAW.map((v) => v * k * (north ? 1 - 0.58 * age : 1 - 0.12 * age)) as V)), span: SPREAD }), LEDGE = { ...look('stucco', ...(RAW.map((v) => v * (0.72 - 0.42 * age)) as V)), span: SPREAD }, TOP = look('bitumen', 0.75, 0.74, 0.72);
  set(0, 0, 0, 0); shell.top = high;
  // the cells, cut along the painted words and the dark runs
  for (const p of wallAt(age)) {
    const { a, b, s, na, nb } = WALL[p.side], on = (u: number, y: number): V => [a.x + (b.x - a.x) * u, y, a.z + (b.z - a.z) * u], way = (u: number): V => { const x = na.x + (nb.x - na.x) * u, z = na.z + (nb.z - na.z) * u, l = Math.hypot(x, z); return [x / l, 0, z / l]; }, [l0, r0, r1, l1] = p.at;
    // where the picture starts, chosen so that it runs on round the bend
    shell.face([on(l0, p.y0), on(r0, p.y0), on(r1, p.y1), on(l1, p.y1)], { layer: 'stucco', rough: p.paint ? 0.8 : 0.94, span: SPREAD }, [a.x, (s / SPREAD - 0.37 * a.x - 0.61 * a.z) / 0.13, a.z], [way(l0), way(r0), way(r1), way(l1)], [b.x - a.x, 0, b.z - a.z], p.tints);
  }
  shell.box(0, 0.2, 0, 33, high - 0.6, 9.4, DARK);
  // the line that is left where one day's pour stopped and the next began: a narrow ledge; not where the words are
  for (let y = POUR; y < high - 1; y += POUR) for (const p of WALL) {
    if (p.to > 0 && p.a.x > -20 && p.b.x < 20 && WORDS.some((w) => Math.abs(y - w.y) < w.high / 2 + 0.1)) continue; const e = (k: 0 | 1, out: number, v: number): V => { const q = k ? p.b : p.a, m = k ? p.nb : p.na; return [q.x + m.x * out, v, q.z + m.z * out]; }, lot = luck(Math.floor(p.s / 2.6), Math.round(y * 10), 'ledge'), out = 0.008 + 0.022 * lot, tint = wallColor(p, (p.s + p.e) / 2, y, age).map((v) => v * 1.2) as V; if (old && lot < 0.34) continue;
    shell.face([e(0, 0, y - 0.05), e(1, 0, y - 0.05), e(1, out, y), e(0, out, y)], { layer: 'stucco', tint, span: SPREAD });
  }
  // here and there the boards it was poured between have left their seams, fine enough to show only from near
  for (let row = 0; row < 11; row++) for (const p of WALL) {
    if (luck(Math.floor(p.s / 3.1), row, 'boards') > (row < 4 ? 0.3 : 0.14) || (p.to > 0 && Math.abs(p.a.x) < 20 && WORDS.some((w) => Math.abs((row + 0.5) * POUR - w.y) < (w.high + POUR) / 2))) continue; const n = Math.max(1, Math.round((p.e - p.s) / 0.24));
    for (let k = 0; k < n; k++) { const u = (k + 0.5) / n, v = u + 0.014 / (p.e - p.s), on = (t: number, y: number): V => { const m = [p.na.x + (p.nb.x - p.na.x) * t, p.na.z + (p.nb.z - p.na.z) * t]; return [p.a.x + (p.b.x - p.a.x) * t + m[0] * 0.006, y, p.a.z + (p.b.z - p.a.z) * t + m[1] * 0.006]; }, y0 = row * POUR + 0.04, y1 = (row + 1) * POUR - 0.08, tint = wallColor(p, p.s + (p.e - p.s) * u, (y0 + y1) / 2, age).map((c) => c * 0.72) as V; trim.face([on(u, y0), on(v, y0), on(v, y1), on(u, y1)], { layer: 'stucco', tint, span: SPREAD }); }
  }
  // the lip with its top, the foot, and what is under it
  const edge = ring(LIP.out), n = WALL.length, worn = (i: number) => (old ? 0.24 * age * luck(i, 5, 'foot') ** 1.5 : 0), foot = ring((i) => FOOT.out - worn(i)), base = ring(FOOT.out + 0.06);
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, p = WALL[i], [e, f] = [edge[i], edge[j]], side = LEDGE, inner = (k: number): V => [k ? p.b.x : p.a.x, 0, k ? p.b.z : p.a.z];
    shell.top = high; shell.face([at(e, high - LIP.thick), at(f, high - LIP.thick), at(f, high + 0.06), at(e, high + 0.06)], side).face([at(inner(0), high - LIP.thick), at(inner(1), high - LIP.thick), at(f, high - LIP.thick), at(e, high - LIP.thick)], shaded(side, 0.7), undefined, [0, -1, 0]);
    shell.top = null; shell.face([at(e, high + 0.06), at(f, high + 0.06), at(inner(1), high + 0.06), at(inner(0), high + 0.06)], TOP, undefined, [0, 1, 0]);
    const [g, h, u, v] = [foot[i], foot[j], base[i], base[j]], FACE = wall(p.to < 0, 0.86), EDGE = wall(false, 0.62 + 0.2 * (1 - age)), [lg, lh] = [worn(i) * 0.5, worn(j) * 0.5];
    shell.top = 0; shell.face([at(u, -FOOT.thick), at(v, -FOOT.thick), at(h, -lh), at(g, -lg)], EDGE).face([at(g, -lg), at(h, -lh), at(inner(1), 0), at(inner(0), 0)], EDGE, undefined, [0, 1, 0]).face([at(u, -SILOS.dig), at(v, -SILOS.dig), at(v, -FOOT.thick), at(u, -FOOT.thick)], FACE);
  }
  { const xs = [...new Set(WALL.map((p) => Math.round(p.a.x * 1e4) / 1e4))].sort((a, b) => a - b); shell.top = null; for (let i = 1; i < xs.length; i++) { const [a, b] = [xs[i - 1], xs[i]], [p, q] = [reach(a + 1e-3), reach(b - 1e-3)]; shell.face([[a, high + 0.06, p], [b, high + 0.06, q], [b, high + 0.06, -q], [a, high + 0.06, -p]], TOP, undefined, [0, 1, 0]); } }
  // what the openings hold: glass while it was in use, later black holes and gray boards
  const window = (h: Hole, l: ReturnType<typeof look>, ask: number, about: string) => {
    sides(shell, h, 0, -0.28, shaded(l, 0.85)); const lot = luck(SILOS.x + ask, SILOS.z, about), shut = old && lot < 0.62; quad(shell, h.from, h.to, h.y0, h.y1, shut ? -0.1 : -0.28, shut ? shaded(GRAY, 1.05 - 0.4 * age * lot) : old ? DARK : GLASS);
    if (!shut) { const m = (h.from + h.to) / 2, y = (h.y0 + h.y1) / 2; trim.slab(m - 0.025, m + 0.025, h.y0, h.y1, -0.24, -0.2, FRAME).slab(h.from, h.to, y - 0.025, y + 0.025, -0.24, -0.2, FRAME); }
  };
  // the gallery: windows all along it, a door at the tower's end, and a roof that climbs to the tower
  const { x0, x1, z: G } = GALLERY, L = x1 - x0, flat = L - GALLERY.climb;
  for (const to of [1, -1]) {
    set(to > 0 ? x0 : x1, high, to * G, to > 0 ? 0 : Math.PI); shell.top = GALLERY.high; const l = wall(to < 0), holes: Hole[] = [];
    for (let k = 0; k < 11; k++) { const u = to > 0 ? 1.6 + k * 4.08 : L - 1.6 - k * 4.08, door = k === 9; if (u < 1 || u > L - 1) continue; holes.push(door ? { from: u - 0.5, to: u + 0.5, y0: 0.08, y1: 2.25 } : { from: u - 0.68, to: u + 0.68, y0: 2.35, y1: 3.75 }); }
    wallFace(shell, L, 0, GALLERY.high, holes, l); for (const [k, h] of holes.entries()) window(h, l, k * 3 + to, 'gallery');
    const climb = to > 0 ? [[flat, GALLERY.high, 0], [L, GALLERY.high, 0], [L, GALLERY.high + GALLERY.by, 0]] : [[0, GALLERY.high, 0], [GALLERY.climb, GALLERY.high, 0], [0, GALLERY.high + GALLERY.by, 0]]; shell.top = GALLERY.high + GALLERY.by; shell.face(climb as V[], l);
  }
  set(x0, high, -G, -Math.PI / 2); shell.top = GALLERY.high; { const l = wall(false), holes: Hole[] = [{ from: 0.75, to: 1.75, y0: 1.5, y1: 3.5 }, { from: 2.9, to: 4.5, y0: 1.2, y1: 3.6 }]; wallFace(shell, G * 2, 0, GALLERY.high, holes, l); for (const [k, h] of holes.entries()) window(h, l, k + 60, 'west'); }
  set(0, 0, 0, 0); const a = x0 - 0.5, b = x0 + flat, w = G + 0.45, r = ROOF, t = 0.3, roof = shaded(LEDGE, 0.9), rise = (y: number) => y + GALLERY.by;
  shell.top = r + t; shell.box((a + b) / 2, r, 0, b - a, t, w * 2, roof); shell.top = null; shell.face([[a, r + t + 0.01, w], [b, r + t + 0.01, w], [b, r + t + 0.01, -w], [a, r + t + 0.01, -w]], TOP);
  shell.top = r + t + GALLERY.by; shell.face([[b, r + t, w], [x1, rise(r + t), w], [x1, rise(r + t), -w], [b, r + t, -w]], TOP).face([[b, r, w], [x1, rise(r), w], [x1, rise(r + t), w], [b, r + t, w]], roof).face([[x1, rise(r), -w], [b, r, -w], [b, r + t, -w], [x1, rise(r + t), -w]], roof).face([[b, r, -w], [x1, rise(r), -w], [x1, rise(r), w], [b, r, w]], shaded(roof, 0.6));
  // the beam at the west end that things were pulled up by, with the wheel still on it
  shell.top = null; shell.beam([x0 + 3.2, r + t + 0.75, -0.9], [x0 - 3.4, r + t + 0.75, -0.9], 0.22, 0.26, RUST).beam([x0 + 2.8, r + t, -0.9], [x0 + 2.8, r + t + 0.7, -0.9], 0.18, 0.18, RUST).beam([x0 + 0.2, r + t, -0.9], [x0 + 0.2, r + t + 0.7, -0.9], 0.18, 0.18, RUST); trim.box(x0 - 3.1, r + t + 0.3, -0.9, 0.42, 0.4, 0.12, RUST).post(x0 - 3.1, r + t - 1.9, -0.9, 0.02, 2.2, RAIL);
  // the tower
  { const { x0: p, x1: q, z0: s, z1: e, high: H, neck } = TOWER, wide = q - p, deep = e - s, low = -SILOS.dig;
    shell.box((neck + p) / 2, low, (-4.6 + 0) / 2, p - neck, high - low, 4.6, wall(true, 0.9));
    const small = (m: number, y: number, v = 0.45, h = 1): Hole => ({ from: m - v, to: m + v, y0: y, y1: y + h });
    // each opening has a stretch of the wall for itself: they stand one over the other
    const face = (x: number, z: number, yaw: number, long: number, holes: Hole[], north: boolean, about: number) => {
      set(x, 0, z, yaw); shell.top = H; const l = wall(north), rows: Hole[][] = []; let from = low;
      for (const h of [...holes].sort((m, o) => m.y0 - o.y0)) { const r = rows[rows.length - 1]; if (r && h.y0 < Math.max(...r.map((o) => o.y1))) r.push(h); else rows.push([h]); }
      for (const r of rows) { const to = Math.max(...r.map((h) => h.y1)) + 0.4; wallFace(shell, long, from, to, r, l); from = to; } wallFace(shell, long, from, H, [], l);
      for (const [k, h] of holes.entries()) window(h, l, about + k, 'tower');
    };
    face(p, e, 0, wide, [small(3.6, 22.6), small(3.9, 36.6)], false, 100); face(q, s, Math.PI, wide, [small(3.9, 19.4), { from: 1.7, to: 2.75, y0: UP - 0.6, y1: UP + 1.7 }, { from: 2.95, to: 4.6, y0: UP - 0.6, y1: UP + 1.7 }], true, 120);
    face(q, e, Math.PI / 2, deep, [{ from: 2.9, to: 4, y0: 2.4, y1: 4.5 }, small(5, 9.5), small(2, 16.5), small(5, 23.5), small(2, 30.5)], false, 140); face(p, s, -Math.PI / 2, deep, [], false, 160);
    set((p + q) / 2, 0, (s + e) / 2, 0); shell.top = H + 0.35; shell.box(0, H, 0, wide + 1.2, 0.35, deep + 1.2, roof); shell.top = null; shell.box(0, H + 0.35, 0, wide + 0.8, 0.04, deep + 0.8, TOP).beam([-1.6, H + 0.35, 1], [-1.6, H + 1.9, 1.1], 0.07, 0.07, RUST); set(p, 0, s, -Math.PI / 2); for (let k = 0; k < 6; k++) trim.slab(3.2, 4.8, ROOF + 1.9 + k * 0.32, ROOF + 2.05 + k * 0.32, 0, 0.05, FRAME); }
  // the railing round the top: two rails and a post every so often, some of it gone
  set(0, high + 0.06, 0, 0); trim.top = null; const rail = ring(LIP.out - 0.12); let run = 0;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, p = rail[i], q = rail[j]; if (Math.max(p[0], q[0]) > TOWER.neck - 0.4 && Math.min(p[2], q[2]) < 1) continue; const lot = luck(SILOS.x + Math.floor(run / 6), SILOS.z, 'rail'), gone = old && lot < 0.1 * age, bent = old && lot > 0.88 ? (lot - 0.88) * 3 : 0; run += Math.hypot(q[0] - p[0], q[2] - p[2]); if (gone) continue;
    const up = (v: V, y: number): V => [v[0] * (1 + (bent * y) / 40), y * (1 - bent * 0.4), v[2] * (1 + (bent * y) / 14)]; for (const y of [0.52, LIP.rail]) trim.beam(up(p, y), up(q, y), 0.045, 0.045, old ? RUST : RAIL); if (i % 2 === 0) trim.beam(up(p, 0), up(p, LIP.rail), 0.05, 0.05, old ? RUST : RAIL);
  }
  // what is on the walls low down: a hatch at the foot of each cell with its number, and stubs of pipe
  for (let i = 0; i < CELLS.count; i++) {
    const x = ((i - (CELLS.count - 1) / 2) * CELLS.apart); set(x, 0, CELLS.r, 0); trim.box(0, 2, -0.04, 1.02, 1.02, 0.12, wall(false, 0.8)).box(0, 2.08, 0.01, 0.84, 0.84, 0.08, old ? RUST : RAIL); for (const [u, v] of [[-0.34, 2.16], [0.34, 2.16], [-0.34, 2.84], [0.34, 2.84]]) trim.box(u, v - 0.03, 0.06, 0.06, 0.06, 0.04, RAIL);
    trim.box(-0.95, 2.55, -0.03, 0.5, 0.4, 0.05, PALE); for (let k = 0; k <= i; k++) trim.slab(-1.13 + k * 0.08, -1.1 + k * 0.08, 2.63, 2.87, 0, 0.006, DARK);
    for (const [u, v, len] of STUBS) trim.beam([u, v, -0.35], [u, v - 0.03, len], 0.07, 0.07, RUST);
  }
  // the pipes that bring the rain down, with the clips that hold them
  set(0, 0, 0, 0); for (const d of DRAINS) { const z = d.to * (reach(d.x) + 0.12), lean = d.y0 > 1 && old ? 0.5 : 0; shell.beam([d.x + lean, d.y0, z + d.to * lean * 0.5], [d.x, d.y1, z], 0.15, 0.15, old ? RUST : RAIL); for (let y = d.y0 + 2; y < d.y1; y += 3.4) if (!lean || y > d.y1 - 5) trim.box(d.x, y, z - d.to * 0.04, 0.26, 0.06, 0.2, RAIL); }
  // the ramp on the town's side: a deck with a worn steel edge, the slope, and a steel door in a frame of concrete with a lamp over it
  { const { x0: a, x1: b, z0: z, top: t, door: d, frame: f, ramp: r } = DOCK, low = -1, slab = wall(false, 0.8 - 0.14 * age), edge = shaded(slab, 0.72), deck = { ...look('concrete', 0.74, 0.73, 0.69), span: 2.4 }, back = -5; shell.top = t;
    shell.face([[b, low, z], [a, low, z], [a, t, z], [b, t, z]], edge).face([[a, low, z], [a, low, back], [a, t, back], [a, t, z]], edge).face([[b, low, r.z1], [b, low, z], [b, t, z], [b, t, r.z1]], edge).face([[b, low, back], [b, low, r.z1], [b, t, r.z1], [b, t, back]], edge);
    shell.face([[r.x1, low, z], [b, low, z], [b, t, z], [r.x1, r.low, z]], edge).face([[b, low, r.z1], [r.x1, low, r.z1], [r.x1, r.low, r.z1], [b, t, r.z1]], edge).face([[r.x1, low, r.z1], [r.x1, low, z], [r.x1, r.low, z], [r.x1, r.low, r.z1]], edge); shell.top = null;
    shell.face([[a, t, back], [b, t, back], [b, t, z], [a, t, z]], deck, undefined, [0, 1, 0]).face([[b, t, r.z1], [r.x1, r.low, r.z1], [r.x1, r.low, z], [b, t, z]], deck);
    trim.beam([a, t - 0.06, z - 0.02], [b, t - 0.06, z - 0.02], 0.05, 0.14, RUST); for (const x of [a + 1.1, a + 3.6, b - 1.1]) trim.box(x, t - 0.62, z - 0.09, 0.3, 0.46, 0.16, DARK);
    for (const k of [-1, 1]) shell.box(d.x + k * (d.half + f.wide / 2), t, (f.z - 5.9) / 2, f.wide, d.high + 0.35, -5.9 - f.z, slab); shell.box(d.x, t + d.high, (f.z - 5.9) / 2, d.half * 2, 0.35, -5.9 - f.z, slab);
    shell.box(d.x, t, -6.36, d.half * 2, d.high, 0.08, old ? STEEL : NEW); set(d.x, t, -6.4, Math.PI); for (const k of [-1, 1]) { trim.slab(k * 0.52 - 0.5, k * 0.52 + 0.5, 0.95, 1.01, 0, 0.03, RAIL).slab(k * 0.52 - 0.5, k * 0.52 + 0.5, 1.95, 2.01, 0, 0.03, RAIL).slab(k * 0.12 - 0.02, k * 0.12 + 0.02, 1.05, 1.35, 0.03, 0.08, RAIL); } trim.slab(-0.008, 0.008, 0.02, d.high, 0, 0.012, DARK).slab(-0.26, 0.26, 1.14, 1.2, 0.05, 0.1, RUST); set(d.x, t, f.z, Math.PI); wallLamp(c, 0, d.high + 0.22); }
  // the tower's door with its step and lamp, and the ladder in its cage, which goes up to the roof of the cells
  { set(DOOR.x, DOOR.y, TOWER.z1, 0); const { half: h, high: H } = DOOR, edge = wall(false, 0.8 - 0.1 * age); shell.box(0, -3, DOOR.step / 2, 1.5, 3, DOOR.step, edge); for (const k of [-1, 1]) trim.slab(k * (h + 0.06) - 0.06, k * (h + 0.06) + 0.06, 0, H + 0.1, 0, 0.1, RAIL); trim.slab(-h, h, H, H + 0.1, 0, 0.1, RAIL).slab(-h, h, 0.02, H, 0, 0.045, old ? STEEL : NEW).slab(h - 0.14, h - 0.1, 0.95, 1.15, 0.045, 0.1, RAIL).slab(-h + 0.12, h - 0.12, 0.12, 0.5, 0.045, 0.052, RAIL); wallLamp(c, 0, H + 0.32);
    const { half: w, y0, y1, cage } = LADDER, out = 0.2, metal = old ? RUST : RAIL; set(LADDER.x, 0, TOWER.z1, 0); for (const k of [-1, 1]) trim.beam([k * w, y0 - (k > 0 && old ? 0.7 : 0), out], [k * w, y1, out], 0.05, 0.03, metal); for (let y = y0 + 0.1; y < y1; y += 0.3) trim.beam([-w, y, out], [w, y, out], 0.025, 0.025, metal); for (let y = y0 + 0.5; y < y1; y += 2.9) for (const k of [-1, 1]) trim.beam([k * w, y, 0], [k * w, y, out], 0.04, 0.03, metal);
    const hoop = Array.from({ length: 7 }, (_, k) => { const t = (k / 6) * Math.PI; return [-Math.cos(t) * 0.37, Math.sin(t) * 0.68 + out] as const; }); for (let y = cage; y < y1; y += 1.5) for (let k = 1; k < hoop.length; k++) trim.beam([hoop[k - 1][0], y, hoop[k - 1][1]], [hoop[k][0], y, hoop[k][1]], 0.012, 0.05, metal); for (const k of [1, 2, 3, 4, 5]) trim.beam([hoop[k][0], cage, hoop[k][1]], [hoop[k][0], y1, hoop[k][1]], 0.035, 0.012, metal); }
  // what has broken off the foot
  if (old) for (const [i, r] of RUBBLE.entries()) { const x = SILOS.x + r.x, z = SILOS.z + r.z; trim.at(x, groundAt(x, z), z, r.yaw, r.tip, r.tip * 0.6); trim.box(0, -0.06, 0, r.w, r.h + 0.06, r.d, wall(false, 0.72 + 0.3 * luck(i, 3, 'rubble tint'))); if (r.w > 0.45) trim.beam([r.w * 0.3, r.h * 0.6, 0], [r.w * 0.3 + 0.4, r.h + 0.12, 0.1], 0.016, 0.016, RUST); }
  set(0, 0, 0, 0); shell.top = trim.top = null;
};
