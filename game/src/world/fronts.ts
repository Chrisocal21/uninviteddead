/** Draws the town's buildings from their plots: houses with their porches and gutters, shops with their signs and awnings, sheds and halls. The parts come from `facade.ts`; the names and pictures are made up. */
import { mulberry32 } from '../land/util/rng';
import type { Pt } from '../land/valley/types';
import { COVERS, HOUSE_SKINS, TOWN_COVERS, look, wallLook } from '../build/skins';
import { awning, blade, boardsOver, canopy, casing, cooler, crown, doorIn, downpipe, louver, meter, pent, quad, rollDoor, shaded, sign, wallFace, wallLamp, windowIn, type Crew, type Crown, type DoorKind, type Pair, type Sash, type V, type WindowLook } from './facade';
import { LEDGE, clears, courses, lineOf, lowIn, reaches, topAt, underOf, ventsIn, type Course, type Line, type Under } from './footing';
import type { Hole, Inside } from './inside';
import type { Kit, Look } from './kit';
import type { Behind } from './panes';
import { hang, type Pic } from './pictures';
import { along, grown, type Plot, type Side } from './plots';
import { TRADES, type Style, type Trade, type TradeName } from './trades';

export type { Crew, Pair, V };
export { look };
export const HOUSES = HOUSE_SKINS.map(([mat, paint]) => wallLook(mat, paint));
export const ROOFS = COVERS.slice(0, TOWN_COVERS).map((c) => c.look);
export const GLASS = look('plain', 0.05, 0.065, 0.07, 0.08), TRIM = look('house_trim', 0.95), DARK = look('wood', 0.35, 0.32, 0.3), BASE = look('concrete', 0.72), BOARD = look('wood', 1, 0.88, 0.72), FELT = look('bitumen', 0.85);
export const AWNINGS = [look('plain', 0.33, 0.12, 0.1), look('plain', 0.12, 0.24, 0.18), look('plain', 0.16, 0.2, 0.3), look('plain', 0.45, 0.4, 0.3)];
const TIN = look('steel', 0.62, 0.62, 0.6, 0.5), METAL = look('plain', 0.3, 0.3, 0.29, 0.5), BRICK = look('brick', 0.9, 0.88, 0.85);
const TRIMS = [TRIM, TRIM, look('paint', 0.95, 0.88, 0.72), look('paint', 0.36, 0.42, 0.36), look('paint', 0.42, 0.3, 0.22), look('paint', 0.55, 0.56, 0.54)];
/** What houses are built of when they are not made of the kit: its walls, and a few it has not got. */
const WALLS: Look[] = [...HOUSES, look('shakes', 1.05), look('shakes', 1.7, 1.75, 1.7), look('cedar', 0.95), look('stucco', 0.85, 0.79, 0.66), look('block', 0.66, 0.7, 0.66), look('siding', 0.75, 0.55, 0.42), look('siding', 0.42, 0.5, 0.42)];
const PAINTS = [look('door', 0.95), look('paint', 0.1, 0.17, 0.12), look('paint', 0.09, 0.14, 0.24), look('paint', 0.42, 0.11, 0.07), look('paint', 0.75, 0.7, 0.58), look('panel', 1.1), look('paint', 0.5, 0.33, 0.1)];

export const yawOf = (s: Side) => Math.atan2(-s.uz, s.ux);
/** A flat shape that faces up, whichever way round it was given. */
function up(k: Kit, pts: V[], l: Look) {
  const [a, b] = pts, c = pts[pts.length - 1], y = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]);
  k.face(y > 0 ? pts : [...pts].reverse(), l);
}
/** Cuts an outline of any shape into triangles. */
export function ears(p: Pt[]): number[][] {
  const left = p.map((_, i) => i).reverse(), out: number[][] = [], turn = (u: Pt, v: Pt, w: Pt) => (v.x - u.x) * (w.z - u.z) - (v.z - u.z) * (w.x - u.x);
  for (let guard = 0; left.length > 3 && guard < 600; guard++) {
    const m = left.length, k = guard % m, ids = [left[(k + m - 1) % m], left[k], left[(k + 1) % m]], [u, v, w] = ids.map((i) => p[i]);
    if (turn(u, v, w) <= 1e-6 || left.some((o) => !ids.includes(o) && turn(u, v, p[o]) >= 0 && turn(v, w, p[o]) >= 0 && turn(w, u, p[o]) >= 0)) continue;
    out.push(ids); left.splice(k, 1);
  }
  return left.length === 3 ? [...out, left] : out;
}

/** Most steps in one run before there is a landing. */
export const RUN = 6;
/** The steps of a stair for this drop: how far out from the door each tread begins and ends, and its top. The first is the landing at the door. */
export function treads(drop: number, from = 0): { z0: number; z1: number; top: number }[] {
  const n = Math.max(1, Math.ceil(drop / 0.19 - 1e-6)), out = [{ z0: from, z1: from + 1.1, top: -0.02 }];
  for (let i = 1; i < n; i++) { const z0 = out[i - 1].z1; out.push({ z0, z1: z0 + (i % RUN === 0 ? 1.1 : 0.3), top: -(drop * i) / n - 0.02 }); }
  return out;
}
/** Steps from a door down to the ground: closed at the sides, standing on the ground. With more than three of them there is a rail on each side, on posts that stand on the steps. */
export function steps({ shell, trim }: Pair, x: number, w: number, drop: number, from: number, rail = true, l: Look = BASE) {
  const list = treads(drop, from), foot_ = -drop - 0.5; list.forEach(({ z0, z1, top }, i) => shell.box(x, foot_, (z0 + z1) / 2 - (i ? 0.02 : 0), w, top - foot_, z1 - z0 + (i ? 0.04 : 0), l));
  if (!rail || list.length < 4) return;
  const posts: [number, number][] = [[from + 0.12, list[0].top]]; list.forEach(({ z0, z1, top }, i) => { if (z1 - z0 > 1) { if (i) posts.push([z0 + 0.12, top]); posts.push([z1 - 0.12, top]); } }); const last = list[list.length - 1]; if (last.z1 - last.z0 < 1) posts.push([(last.z0 + last.z1) / 2, last.top]);
  for (const u of [x - w / 2 + 0.06, x + w / 2 - 0.06]) { for (const [z, y] of posts) trim.beam([u, y, z], [u, y + 0.92, z], 0.045, 0.045, METAL); for (const up_ of [0.92, 0.48]) for (let i = 1; i < posts.length; i++) trim.beam([u, posts[i - 1][1] + up_, posts[i - 1][0]], [u, posts[i][1] + up_, posts[i][0]], 0.045, 0.045, METAL); }
}

/** How high the ridge of a pitched roof is over the floor. */
export function ridgeOf(q: Plot): number {
  const T = q.top - q.floor; if (q.roof === 'gable') { const p = q.sides[0].L >= q.sides[1].L ? q.sides[1].L : q.sides[0].L; return T + (q.roofPeak === undefined ? Math.min(3.4, p * 0.36) : Math.max(0.3, q.roofPeak - q.top - 0.14)); }
  return T;
}
/** `plain`: a side with something standing up in front of the roof: nothing hangs over there, and no gable is drawn. `gable`: what the gables are made of, if not the walls' stuff. */
export function roof({ shell, trim }: Pair, q: Plot, wall: Look, cover: Look, o: { plain?: number; trim?: Look; gutter?: Look | null; gable?: Look; vent?: boolean } = {}) {
  const y = (h: number) => h - q.floor, T = y(q.top), edge = o.trim ?? TRIM, under_ = shaded(edge, 0.5), gutter = o.gutter === undefined ? METAL : o.gutter;
  shell.at(0, q.floor, 0); trim.at(0, q.floor, 0);
  if (q.roof === 'gable') {
    // along the longer way
    const spin = q.sides[0].L >= q.sides[1].L ? 0 : 1, p = q.p.map((_, i) => q.p[(i + spin) % 4]), over = p.map((_, i) => ((i + spin) % 4 === o.plain ? -0.02 : 0.45)), out = grown(p, over) ?? p, mid = (u: Pt, v: Pt): Pt => ({ x: (u.x + v.x) / 2, z: (u.z + v.z) / 2 }), eaveSide = (i: number) => (i + spin) % 4;
    const wide = Math.hypot(p[2].x - p[1].x, p[2].z - p[1].z);
    const rise = q.roofPeak === undefined ? Math.min(3.4, wide * 0.36) : Math.max(0.3, q.roofPeak - q.top - 0.14);
    const eave = T - 0.16, high = T + rise, r0 = mid(out[3], out[0]), r1 = mid(out[1], out[2]), g0 = mid(p[3], p[0]), g1 = mid(p[1], p[2]);
    const at = (v: Pt, h: number): V => [v.x, h, v.z], t = 0.14;
    for (const [a, b, c, d] of [[out[0], out[1], r1, r0], [out[2], out[3], r0, r1]]) {
      const face = [at(a, eave), at(b, eave), at(c, high), at(d, high)];
      up(shell, face.map(([x, h, z]) => [x, h + t, z] as V), cover);
      const under = [...face], yy = (under[1][2] - under[0][2]) * (under[3][0] - under[0][0]) - (under[1][0] - under[0][0]) * (under[3][2] - under[0][2]);
      shell.face(yy > 0 ? under.reverse() : under, under_);
    }
    shell.beam([r0.x, high + t, r0.z], [r1.x, high + t, r1.z], 0.26, 0.05, shaded(cover, 0.85)); // the cap along the ridge
    // boards along the eaves and up the gables
    for (const [a, b, ha, hb, side] of [[out[0], out[1], eave, eave, 0], [out[2], out[3], eave, eave, 2], [out[1], r1, eave, high, 1], [r1, out[2], high, eave, 1], [out[3], r0, eave, high, 3], [r0, out[0], high, eave, 3]] as [Pt, Pt, number, number, number][]) {
      if (eaveSide(side) === o.plain) continue; shell.beam([a.x, ha + 0.05, a.z], [b.x, hb + 0.05, b.z], 0.05, 0.22, edge);
      if (gutter && ha === hb) { const s = q.sides[eaveSide(side)], ox = -s.uz * 0.07, oz = s.ux * 0.07; trim.beam([a.x + ox, ha + 0.1, a.z + oz], [b.x + ox, hb + 0.1, b.z + oz], 0.12, 0.11, gutter); }
    }
    for (const [i, a, b, g] of [[3, p[3], p[0], g0], [1, p[1], p[2], g1]] as [number, Pt, Pt, Pt][]) {
      if (eaveSide(i) === o.plain) continue; shell.face([at(a, T), at(b, T), at(g, high - 0.02)], o.gable ?? wall);
      const s = q.sides[eaveSide(i)]; for (const k of [shell, trim]) k.at(s.a.x, q.floor, s.a.z, yawOf(s)); if (o.gable) trim.slab(0, s.L, T - 0.08, T + 0.08, 0, 0.04, edge); if (o.vent !== false && rise > 1.1) louver({ shell, trim }, s.L / 2, high - 0.95, Math.min(0.5, rise * 0.3), Math.min(0.55, rise * 0.32), edge); for (const k of [shell, trim]) k.at(0, q.floor, 0);
    }
    return high;
  }
  if (q.roof === 'hip') {
    let inset = 0, inner: Pt[] | null = null;
    for (let d = 0.5; d < 6; d += 0.25) { const g = grown(q.p, -d); if (!g) break; inset = d; inner = g; }
    const out = grown(q.p, 0.45);
    if (inner && out && inset > 0.9) {
      const rise = q.roofPeak === undefined ? Math.min(2.8, inset * 0.55) : Math.max(0.3, q.roofPeak - q.top);
      const eave = T - 0.12, high = T + rise, n = q.p.length;
      for (let i = 0; i < n; i++) {
        const a = out[i], b = out[(i + 1) % n], c = inner[(i + 1) % n], d = inner[i], w = q.sides[i];
        up(shell, [[a.x, eave, a.z], [b.x, eave, b.z], [c.x, high, c.z], [d.x, high, d.z]], cover);
        shell.beam([a.x, eave - 0.02, a.z], [b.x, eave - 0.02, b.z], 0.05, 0.2, edge); if (gutter) trim.beam([a.x - w.uz * 0.07, eave + 0.02, a.z + w.ux * 0.07], [b.x - w.uz * 0.07, eave + 0.02, b.z + w.ux * 0.07], 0.12, 0.11, gutter);
        shell.beam([a.x, eave + 0.03, a.z], [d.x, high + 0.03, d.z], 0.2, 0.05, shaded(cover, 0.85)); // caps down the hips
        const e = q.p[i], f = q.p[(i + 1) % n]; // the boards under the eaves
        const s: V[] = [[a.x, eave - 0.03, a.z], [b.x, eave - 0.03, b.z], [f.x, eave - 0.03, f.z], [e.x, eave - 0.03, e.z]];
        up(shell, s, edge); shell.face([...s].reverse(), under_);
      }
      for (const t of ears(inner)) up(shell, t.map((i) => [inner![i].x, high, inner![i].z] as V), cover);
      return high;
    }
  }
  // a flat roof behind a low wall
  for (const t of ears(q.p)) up(shell, t.map((i) => [q.p[i].x, T - 0.45, q.p[i].z] as V), FELT);
  q.sides.forEach((s, i) => {
    if (i === o.plain) return;
    const a = along(s, 0, -0.18), b = along(s, s.L, -0.18);
    shell.face([[b.x, T - 0.5, b.z], [a.x, T - 0.5, a.z], [a.x, T, a.z], [b.x, T, b.z]] as V[], shaded(wall, 0.85));
    shell.beam([along(s, 0, -0.06).x, T + 0.03, along(s, 0, -0.06).z], [along(s, s.L, -0.06).x, T + 0.03, along(s, s.L, -0.06).z], 0.34, 0.09, BASE);
  });
  return T;
}
/** What sticks out of a roof: pipes, vents, a chimney, an old aerial. `at`: spots on it with how high it is there. */
function onRoof(c: Pair, q: Plot, high: number, rnd: () => number, chimney: boolean) {
  const { shell, trim } = c, s = q.sides[q.front], cx = q.p.reduce((v, p) => v + p.x, 0) / q.p.length, cz = q.p.reduce((v, p) => v + p.z, 0) / q.p.length, T = q.top - q.floor, flat = q.roof === 'flat', top = flat ? T - 0.45 : high; for (const k of [shell, trim]) k.at(cx, q.floor, cz, yawOf(s));
  const long = Math.max(1, s.L / 2 - 2.2), pipe = (x: number, z: number, h: number, y: number) => trim.beam([x, y - 0.8, z], [x, y + h, z], 0.09, 0.09, METAL).box(x, y + h, z, 0.15, 0.04, 0.15, METAL);
  if (flat) { shell.box(-long * 0.4, top, -1.2, 1.3, 0.95, 1.1, TIN).box(-long * 0.4, top + 0.95, -1.2, 1.36, 0.05, 1.16, METAL); pipe(long * 0.5, -0.6, 0.6, top); pipe(long * 0.2, 1.1, 0.45, top); return; }
  const slope = 0.62; for (let i = 0; i < 2; i++) { const z = -(0.9 + rnd() * 1.1), x = (rnd() - 0.5) * long; pipe(x, z, 0.3 + rnd() * 0.2, top + z * slope * 0.95 + 0.14); }
  if (chimney) { const x = (rnd() < 0.5 ? -1 : 1) * Math.min(long, 1.6 + rnd() * 1.4), h = high + 0.7 + rnd() * 0.4; shell.box(x, T, -0.35, 0.6, h - T, 0.6, BRICK); trim.box(x, h - 0.16, -0.35, 0.7, 0.08, 0.7, BRICK).box(x, h, -0.35, 0.78, 0.09, 0.78, BASE).box(x, h + 0.09, -0.35, 0.24, 0.26, 0.24, look('brick', 1.2, 1, 0.85)); }
  else if (rnd() < 0.4) { const x = (rnd() - 0.5) * long; trim.beam([x, high - 0.1, 0], [x + 0.05, high + 1.6, 0.03], 0.035, 0.035, METAL); for (let k = 0; k < 5; k++) trim.beam([x - 0.45 + k * 0.06, high + 1.5, -0.6 + k * 0.28], [x + 0.55 - k * 0.06, high + 1.5, -0.6 + k * 0.28], 0.014, 0.014, METAL); trim.beam([x + 0.05, high + 1.5, -0.65], [x + 0.05, high + 1.5, 0.6], 0.02, 0.02, METAL); }
}

/** The ground round a building: along each of its walls, and what storeys there are under its floor. `way`: the side that leads into the lowest of them. */
type Lie = { lines: Line[]; under: Under; way: number };
function lieOf(q: Plot, sides: Side[], front: number, groundAt: (x: number, z: number) => number, clear: (side: number) => boolean): Lie {
  const lines = sides.map((s) => lineOf(s, q.floor, groundAt)), under = underOf(lines); let way = -1, least = 0;
  if (under.n) lines.forEach((l, i) => { const deep = (l.least(0, l.L) + l.most(0, l.L)) / 2 + (i === front ? 1 : 0); if (l.L > 2.6 && clear(i) && deep < least) { least = deep; way = i; } });
  return { lines, under, way };
}
/** What the foot of a wall is made of: the foundation, `out` in front of the wall; the wall under the floor, where the land falls away; and what the windows in that look like. */
type Foot = { base: Look; out: number; wall: Look; edge: Look; door: Look; win: WindowLook; kind: Behind['kind'] };
/** Everything under a wall's floor: a foundation that goes down in steps with the land, and above it the wall, with windows and a door in it where there is a storey underneath, and holes for air. Returns the foundation. */
function foot(c: Crew, { lines, under, way }: Lie, i: number, s: Side, floor: number, f: Foot, open: boolean, seed: number): Course[] {
  const { shell, trim } = c, l = lines[i], list = courses(l), top = shell.top, rnd = mulberry32(seed ^ (0x5e7 + i * 131)), lows = open ? lowIn(l, under, i === way, f.kind !== 'shop' && rnd() < 0.4, rnd) : []; shell.top = trim.top = null;
  list.forEach(({ x0, x1, top: y, low }, k) => {
    const o = y > LEDGE + 0.01 ? Math.max(0.03, f.out) : f.out; quad(shell, x0, x1, low - 0.35, y, o, f.base, [0, 0, 0]); if (o <= 0) return;
    shell.face([[x0, y, o], [x1, y, o], [x1, y, 0], [x0, y, 0]], f.base); const a = list[k - 1], b = list[k + 1];
    if (a && a.top < y) shell.face([[x0, a.top, 0], [x0, a.top, o], [x0, y, o], [x0, y, 0]], f.base); if (b && b.top < y) shell.face([[x1, b.top, o], [x1, b.top, 0], [x1, y, 0], [x1, y, o]], f.base);
  });
  shell.top = trim.top = 0; const holes = lows.map((o) => o.h).sort((a, b) => a.y0 - b.y0);
  for (const { x0, x1, top: y } of list) if (y < LEDGE - 0.01) { // the wall goes on down to it, storey by storey, round what is in it
    const cuts = [y, ...Array.from({ length: under.n }, (_, k) => -(k + 1) * under.high).filter((v) => v > y + 0.02 && v < LEDGE - 0.02), LEDGE].sort((a, b) => a - b);
    for (let k = 1; k < cuts.length; k++) { const mine = holes.filter((h) => h.from < x1 && h.to > x0 && h.y0 < cuts[k] - 0.01 && h.y1 > cuts[k - 1] + 0.01).sort((a, b) => a.from - b.from); let at = x0; const put = (a: number, b: number, u: number, v: number) => { if (b - a > 1e-3 && v - u > 1e-3) quad(shell, a, b, u, v, 0, f.wall, [0, 0, 0]); }; for (const h of mine) { const a = Math.max(x0, h.from), b = Math.min(x1, h.to); put(at, a, cuts[k - 1], cuts[k]); put(a, b, cuts[k - 1], h.y0); put(a, b, h.y1, cuts[k]); at = Math.max(at, b); } put(at, x1, cuts[k - 1], cuts[k]); }
  }
  for (const { h, what } of lows) {
    const mid = (h.from + h.to) / 2, behind = room(Math.max(0.15, mid - 1.8), Math.min(s.L - 0.15, mid + 1.8), h.y0 - (what === 'window' ? 0.95 : what === 'small' ? 1.5 : 0), 2.3, 3.5, 'work', Math.floor(rnd() * 1023));
    if (what === 'window') windowIn(c, h, f.win, behind, rnd() < 0.12 ? 1 : 0, rnd); else if (what === 'small') windowIn(c, h, { ...f.win, sash: { across: 2, up: 1, slides: null } }, behind);
    else { for (const k of [shell, trim]) k.at(s.a.x, floor + h.y0, s.a.z, yawOf(s)); const g = (x: number) => l.at(x) - h.y0, drop = -Math.min(g(h.from), g(mid), g(h.to)), own = { ...h, y0: 0, y1: h.y1 - h.y0 }; shell.ground = trim.ground = g; c.panes.at(s.a.x, floor + h.y0, s.a.z, yawOf(s));
      casing(trim, own, 0.1, 0.035, f.edge); if (what === 'wide') rollDoor(c, own, shaded(TRIM, 0.85), f.edge, 0.12); else { doorIn(c, own, 'half', f.door, f.edge, { ...behind, y0: 0 }, 0.12, 0.035); wallLamp(c, own.to + 0.3 < s.L - 0.2 ? own.to + 0.3 : own.from - 0.3, 1.8); }
      if (drop > 0.08) { if (what === 'wide') shell.face([[own.from - 0.2, -drop - 0.1, 1.6], [own.to + 0.2, -drop - 0.1, 1.6], [own.to + 0.2, -0.02, 0], [own.from - 0.2, -0.02, 0]], BASE); else steps(c, mid, 1.3, drop, 0); }
      for (const k of [shell, trim]) { k.at(s.a.x, floor, s.a.z, yawOf(s)); k.ground = l.at; } c.panes.at(s.a.x, floor, s.a.z, yawOf(s)); }
  }
  if (open) for (const { x, y } of ventsIn(l, holes)) { const z = y - 0.02 > topAt(list, x) ? 0 : Math.max(0, f.out); quad(trim, x - 0.21, x + 0.21, y, y + 0.17, z + 0.006, DARK_); for (let k = 0; k < 3; k++) trim.face([[x - 0.2, y + 0.012 + k * 0.053, z + 0.028], [x + 0.2, y + 0.012 + k * 0.053, z + 0.028], [x + 0.2, y + 0.052 + k * 0.053, z + 0.01], [x - 0.2, y + 0.052 + k * 0.053, z + 0.01]], METAL); }
  shell.top = trim.top = top; return list;
}
const DARK_ = look('plain', 0.03, 0.03, 0.03);
/** What the wall under a floor is made of, by a building's luck: the same as above, or what holds up better in wet ground. */
const lowerOf = (q: Plot, wall: Look): Look => { const t = mulberry32(q.seed ^ 0x3c1)(); return t < 0.55 ? wall : t < 0.8 ? look('block', 0.62, 0.61, 0.57) : look('stone', 0.8); };
const near_ = (v: number, h: Hole, l: Line) => Math.max(v, l.most(h.from, h.to) + 0.35);
const room = (x0: number, x1: number, y0: number, high: number, deep: number, kind: Behind['kind'], luck: number): Behind => ({ x0, x1, y0, y1: y0 + high, deep, kind, luck });
export type Site = { groundAt(x: number, z: number): number; /** Nothing stands against this wall. */ clear(side: number): boolean; trade: TradeName | null };

/** What a house is made of, by its luck. */
function homeOf(q: Plot, rnd: () => number, other = q.kind === 'other') {
  const pick = <T>(a: readonly T[]) => a[Math.floor(rnd() * a.length)];
  const fade = 0.84 + 0.16 * rnd(), wall = shaded(other ? pick([look('planks', 0.75, 0.68, 0.6), look('tin', 0.95), WALLS[0], look('cedar', 0.8), look('boards', 0.3, 0.12, 0.09)]) : pick(WALLS), fade), cover = pick(ROOFS), edge = shaded(pick(TRIMS), 0.9 + 0.1 * rnd()), paint = pick(PAINTS), hard = wall.layer === 'block' || wall.layer === 'stucco';
  const low = !other && !hard && rnd() < 0.18 ? pick([BRICK, look('stone', 0.9), look('shakes', 1)]) : null, across = rnd() < 0.4 ? 2 : 1, base = pick([BASE, look('block', 0.42, 0.42, 0.4), BASE]), shutters = !other && rnd() < 0.24 ? pick(PAINTS) : null, sash: Sash = { across, up: across > 1 && rnd() < 0.5 ? 2 : 1, slides: 'up' };
  const win: WindowLook = { deep: hard ? 0.13 : 0.075, lining: edge, sill: edge, frame: rnd() < 0.75 ? TRIM : edge, sash, round: hard ? 'stone' : 'boards', trim: hard ? BASE : edge }, gable = !other && !hard && rnd() < 0.35 ? pick([look('shakes', 1.1), look('shakes', 1.6, 1.62, 1.55), look('cedar', 0.9)]) : undefined;
  return { wall, cover, edge, paint, hard, low, base, shutters, sash, win, gable };
}
function house(c: Crew, q: Plot, { groundAt, clear }: Site) {
  const { shell, trim } = c, rnd = mulberry32(q.seed ^ 0x2b5), other = q.kind === 'other', T = q.top - q.floor, { wall, cover, edge, paint, hard, low, base, shutters, sash, win, gable } = homeOf(q, rnd), dead = rnd() < 0.12, lie = lieOf(q, q.sides, q.front, groundAt, clear);
  q.sides.forEach((s, i) => {
    const front = i === q.front, L = s.L, l = lie.lines[i], open = clear(i), back = !front && i === (q.front + 2) % q.sides.length; for (const k of [shell, trim, c.panes]) k.at(s.a.x, q.floor, s.a.z, yawOf(s));
    shell.top = trim.top = T; shell.ground = trim.ground = l.at; const list = foot(c, lie, i, s, q.floor, { base, out: hard ? 0.02 : -0.015, wall: lowerOf(q, low ?? wall), edge, door: paint, win, kind: other ? 'work' : 'home' }, open, q.seed);
    const doorW = other ? 0 : 0.95, wide = front && !other && q.floors === 1 && L > 11.5 && rnd() < 0.55 ? (q.door < L / 2 ? { from: L - 3.4, to: L - 0.9 } : { from: 0.9, to: 3.4 }) : null, garage = wide && reaches(l, { ...wide, y0: 0, y1: 2.15 }, 0.5) ? wide : null, barn = other && front ? Math.min(2.6, L * 0.55) : 0;
    for (let f = 0; f < q.floors; f++) {
      const y = f * q.storey, wins: { h: Hole; look: WindowLook; big: boolean }[] = [], doors: Hole[] = [];
      if (front && f === 0) doors.push(barn ? { from: q.door - barn / 2, to: q.door + barn / 2, y0: 0, y1: Math.min(2.3, T - 0.35) } : { from: q.door - doorW / 2, to: q.door + doorW / 2, y0: 0, y1: 2.08 }); if (garage && f === 0) doors.push({ ...garage, y0: -0.02, y1: 2.15 });
      const busy = (a: number, b: number) => doors.some((d) => a < d.to + 0.4 && b > d.from - 0.4) || wins.some((v) => a < v.h.to + 0.45 && b > v.h.from - 0.45) || a < 0.35 || b > L - 0.35;
      const add = (x: number, w: number, y0: number, y1: number, extra: Partial<Sash> = {}) => { if (!busy(x - w / 2, x + w / 2) && clears(l, { from: x - w / 2, to: x + w / 2, y0: y + y0, y1: y + y1 })) wins.push({ h: { from: x - w / 2, to: x + w / 2, y0: y + y0, y1: y + y1 }, look: { ...win, sash: { ...sash, ...extra } }, big: w > 1.3 }); };
      if (open && L > 2.2) {
        if (front && f === 0 && !other) { const side = q.door < L / 2 ? 1 : -1, room_ = side > 0 ? (garage?.from ?? L) - q.door : q.door - (garage && garage.from < 2 ? garage.to : 0); if (room_ > 3.3) add(q.door + (side * (room_ + 0.5)) / 2, Math.min(2.1, room_ - 1.8), 0.72, 2.1, { across: 1, up: 1, slides: rnd() < 0.5 ? 'side' : null }); }
        const n = other ? (rnd() < 0.7 ? 1 : 0) : Math.floor((L - 0.5) / 2.75);
        for (let k = 0; k < n; k++) { const x = ((k + 0.5) * L) / n, t = rnd(); if (t < 0.13) continue; if (other) add(x, 0.8, 1.15, 1.9, { across: 2, up: 1, slides: null }); else if (t < 0.24) add(x, 0.6, 1.4, 2.1, { across: 1, up: 1 }); else if (t < 0.4) add(x, 1.5, 1, 2.1, { across: 1, up: 1, slides: 'side' }); else add(x, 0.92, 0.72, 2.1); }
      }
      const all = [...doors, ...wins.map((v) => v.h)], y0 = f ? y : -0.12, y1 = f === q.floors - 1 ? T : y + q.storey;
      if (low && f === 0) { wallFace(shell, L, y0, 0.86, all, low, 0.03); wallFace(shell, L, 0.86, y1, all, wall); let at = 0; for (const d of [...doors].sort((a, b) => a.from - b.from)) { trim.slab(at, d.from - 0.1, 0.84, 0.9, 0, 0.07, edge); at = d.to + 0.1; } trim.slab(at, L, 0.84, 0.9, 0, 0.07, edge); } else wallFace(shell, L, y0, y1, all, wall);
      for (const { h, look: l, big } of wins) {
        const x = (h.from + h.to) / 2, t = rnd(), wide = 1.5 + rnd(); windowIn(c, h, l, room(Math.max(0.15, x - wide), Math.min(L - 0.15, x + wide), y, 2.45, 3.2 + rnd() * 1.6, other ? 'work' : 'home', Math.floor(rnd() * 1023)), dead ? (t < 0.8 ? 1 + Math.floor(rnd() * 1.6) : 0) : t < 0.07 ? 1 : 0, rnd);
        if (shutters && !big && h.y1 - h.y0 > 1) for (const [a, b] of [[h.from - 0.46, h.from - 0.12], [h.to + 0.12, h.to + 0.46]]) { if (a < 0.12 || b > L - 0.12 || rnd() < 0.07) continue; trim.slab(a, b, h.y0 - 0.06, h.y1 + 0.06, 0, 0.03, shutters); for (let k = 0; k < 9; k++) { const v = h.y0 + 0.02 + (k * (h.y1 - h.y0 - 0.06)) / 9; trim.face([[a + 0.05, v, 0.044], [b - 0.05, v, 0.044], [b - 0.05, v + (h.y1 - h.y0 - 0.06) / 9 - 0.012, 0.031], [a + 0.05, v + (h.y1 - h.y0 - 0.06) / 9 - 0.012, 0.031]], shaded(shutters, 0.82)); } }
        else if (!front && !big && !dead && t > 0.93) { trim.at(s.a.x, q.floor, s.a.z, yawOf(s)); cooler(c, x, h.y0 + 0.02, 0.6); }
      }
      if (front && f === 0) {
        if (barn) { const d = doors[0], wide = (d.to - d.from) / 2; quad(shell, d.from, d.to, 0, d.y1, 0.02, shaded(look('planks', 0.7, 0.62, 0.54), 1)); casing(trim, d, 0.1, 0.05, edge); for (const a of [d.from, d.from + wide]) { trim.beam([a + 0.1, 0.12, 0.04], [a + wide - 0.1, d.y1 - 0.12, 0.04], 0.03, 0.12, edge).slab(a + 0.03, a + wide - 0.03, 0.05, 0.19, 0.02, 0.055, edge).slab(a + 0.03, a + wide - 0.03, d.y1 - 0.2, d.y1 - 0.06, 0.02, 0.055, edge); } }
        else {
          const kind: DoorKind = rnd() < 0.45 ? 'half' : 'panels', d = doors[0], frame = hard ? edge : win.frame; if (!hard) casing(trim, d, 0.11, 0.035, edge); doorIn(c, d, kind, paint, frame, room(Math.max(0.2, q.door - 1.4), Math.min(L - 0.2, q.door + 1.4), 0, 2.45, 4.5, 'home', Math.floor(rnd() * 1023)), 0.1, hard ? 0 : 0.035);
          if (dead && rnd() < 0.5) boardsOver(trim, { ...d, y0: 0.5, y1: 1.9 }, rnd); if (rnd() < 0.75) wallLamp(c, q.door + (q.door < L / 2 ? -0.78 : 0.78), 1.75); if (rnd() < 0.5) trim.slab(q.door + 0.72, q.door + 0.94, 1.1, 1.38, 0, 0.1, METAL);
          if (garage) { casing(trim, doors[1], 0.11, 0.035, edge); rollDoor(c, doors[1], shaded(rnd() < 0.6 ? TRIM : edge, 0.92), edge, 0.12, rnd() < 0.5); }
        }
      }
      if (f && !hard) trim.slab(0, L, y - 0.09, y + 0.09, 0, 0.04, edge);
    }
    if (!hard && L > 0.8) for (const a of [0, L - 0.12]) shell.slab(a, a + 0.12, topAt(list, a + 0.06), T, 0, 0.035, edge); if (!hard) trim.slab(0, L, T - 0.2, T, 0, 0.03, edge).slab(0, L, -0.14, -0.02, -0.02, 0.03, edge);
    if (!front && !back && open && i === (q.front + 1) % q.sides.length && L > 3) hangMeter(c, l, Math.min(L - 0.5, 0.7 + rnd()), T); if (q.roof !== 'flat' && L > 3 && open && (i + (q.sides[0].L >= q.sides[1].L ? 0 : 1)) % 2 === 0) { const x = rnd() < 0.5 ? 0.24 : L - 0.24; downpipe(c, x, l.at(x), T, METAL); }
    if (!front) return;
    const x = q.door, step = along(s, x, 0.6), drop = q.floor - groundAt(step.x, step.z); if (drop > 0.08) steps(c, x, other ? barn : 1.5, drop, 0, !other);
    if (!other && L > 4) porch(c, x, L, (u, out) => { const p = along(s, u, out); return groundAt(p.x, p.z) - q.floor; }, cover, edge, rnd, T, garage);
  });
  shell.top = trim.top = shell.ground = trim.ground = null; const high = roof(c, q, wall, cover, { trim: edge, gable });
  onRoof(c, q, high, rnd, !other && rnd() < 0.6);
}
/** The electric meter, where somebody can read it. */
function hangMeter(c: Pair, l: Line, x: number, T: number) { const y = near_(1.15, { from: x - 0.2, to: x + 0.2, y0: 0, y1: 0 }, l) + (l.most(x - 0.2, x + 0.2) > 0.8 ? 0.8 : 0); if (y + 0.8 < T) meter(c, x, y, T); }
/** A small roof over the front door: on brackets, on two posts, or all along the front. */
function porch({ shell, trim }: Pair, x: number, L: number, ground: (x: number, out: number) => number, cover: Look, edge: Look, rnd: () => number, T: number, garage: { from: number; to: number } | null) {
  const t = rnd(); if (t > 0.92) return; const least = garage && garage.from < 2 ? garage.to + 0.3 : 0.15, most = garage && garage.from > 2 ? garage.from - 0.3 : L - 0.15, wide = t < 0.3 ? 1.9 : t < 0.68 ? Math.min(3.2, most - least) : most - least, o = t < 0.3 ? 0.95 : 1.55, a = Math.max(least, Math.min(most - wide, x - wide / 2)), b = a + wide, y = 2.36, top = Math.min(T - 0.12, y + o * 0.36 + 0.1), under = shaded(edge, 0.6);
  shell.face([[a - 0.12, y, o + 0.14], [b + 0.12, y, o + 0.14], [b + 0.12, top, 0], [a - 0.12, top, 0]], cover).face([[a - 0.12, y - 0.08, 0], [b + 0.12, y - 0.08, 0], [b + 0.12, y - 0.08, o + 0.14], [a - 0.12, y - 0.08, o + 0.14]], under);
  shell.face([[a - 0.12, y - 0.08, 0], [a - 0.12, y - 0.08, o + 0.14], [a - 0.12, y, o + 0.14], [a - 0.12, top, 0]], edge).face([[b + 0.12, y - 0.08, o + 0.14], [b + 0.12, y - 0.08, 0], [b + 0.12, top, 0], [b + 0.12, y, o + 0.14]], edge); trim.slab(a - 0.14, b + 0.14, y - 0.14, y + 0.02, o + 0.12, o + 0.16, edge).beam([a - 0.14, y + 0.02, o + 0.21], [b + 0.14, y + 0.02, o + 0.21], 0.1, 0.09, METAL);
  if (o < 1) { for (const u of [a + 0.12, b - 0.12]) trim.beam([u, y - 0.72, 0.05], [u, y - 0.1, o - 0.1], 0.08, 0.08, edge).beam([u, y - 0.8, 0.045], [u, y - 0.08, 0.045], 0.08, 0.08, edge).beam([u, y - 0.12, 0], [u, y - 0.12, o], 0.08, 0.08, edge); return; }
  shell.box((a + b) / 2, y - 0.3, o + 0.02, wide, 0.18, 0.12, edge); const n = Math.max(1, Math.round(wide / 2.8));
  for (let i = 0; i <= n; i++) { const u = a + 0.08 + ((wide - 0.16) * i) / n; if (Math.abs(u - x) < 0.7) continue; const low = ground(u, o); shell.box(u, low + 0.1, o + 0.02, 0.12, y - 0.4 - low, 0.12, edge); shell.box(u, low - 0.35, o + 0.02, 0.26, 0.5, 0.26, BASE); trim.box(u, y - 0.4, o + 0.02, 0.18, 0.1, 0.18, edge); }
}

type Dress = { wall: Look; pier: Look | null; kick: Look; frame: Look; door: Look; crown: Crown; rise: number; cope: Look; cover: 'awning' | 'canopy' | 'pent' | 'marquee' | null; cloth: [Look, Look]; transom: boolean; round: WindowLook['round']; lining: Look; stone: Look; up: Sash };
const WHITE = look('paint', 1.05, 1, 0.92), FOREST = look('paint', 0.1, 0.17, 0.12), MAROON = look('paint', 0.26, 0.07, 0.06), BLACK = look('paint', 0.07, 0.07, 0.075), STONE = look('stone', 1.05), CEDAR = look('cedar', 1), SHAKE = look('shingle', 1.15, 1.05, 0.95);
const cloth = (r: number, g: number, b: number) => look('cloth', r, g, b, 0.95), PALE = cloth(0.62, 0.57, 0.46);
const DRESS: Record<Style, (rnd: () => number) => Dress> = {
  concrete: () => ({ wall: look('concrete', 1.12, 1.1, 1.05), pier: look('concrete', 1.2, 1.18, 1.12), kick: look('concrete', 0.85), frame: BLACK, door: MAROON, crown: 'teeth', rise: 1.25, cope: look('concrete', 0.95), cover: 'canopy', cloth: [PALE, PALE], transom: true, round: 'none', lining: look('concrete', 0.9), stone: look('concrete', 1.2), up: { across: 3, up: 2, slides: 'up' } }),
  plaster: () => ({ wall: look('stucco', 0.98, 0.95, 0.86), pier: null, kick: look('tile', 0.12, 0.3, 0.22, 0.3), frame: FOREST, door: FOREST, crown: 'round', rise: 1.7, cope: look('paint', 0.13, 0.3, 0.2), cover: 'awning', cloth: [cloth(0.1, 0.24, 0.16), PALE], transom: true, round: 'none', lining: look('stucco', 0.85, 0.82, 0.74), stone: FOREST, up: { across: 2, up: 1, slides: 'up' } }),
  falsefront: (r) => { const w = [look('boards', 0.55, 0.62, 0.6), look('siding', 0.95, 0.93, 0.86), look('boards', 0.62, 0.44, 0.2), look('siding', 0.5, 0.58, 0.64)][Math.floor(r() * 4)]; return { wall: w, pier: null, kick: look('panel', 1), frame: WHITE, door: MAROON, crown: 'brackets', rise: 1.45, cope: WHITE, cover: r() < 0.5 ? 'awning' : null, cloth: [cloth(0.36, 0.1, 0.08), PALE], transom: true, round: 'boards', lining: WHITE, stone: WHITE, up: { across: 1, up: 1, slides: 'up' } }; },
  theatre: () => ({ wall: look('stucco', 0.8, 0.72, 0.56), pier: MAROON, kick: look('tile', 0.24, 0.05, 0.05, 0.25), frame: MAROON, door: MAROON, crown: 'steps', rise: 2.1, cope: MAROON, cover: 'marquee', cloth: [PALE, PALE], transom: false, round: 'none', lining: MAROON, stone: MAROON, up: { across: 4, up: 4, slides: null } }),
  cream: () => ({ wall: look('siding', 1.05, 0.98, 0.8), pier: null, kick: BRICK, frame: WHITE, door: look('paint', 0.1, 0.25, 0.24), crown: 'brackets', rise: 1.2, cope: look('paint', 0.98, 0.9, 0.72), cover: 'pent', cloth: [PALE, PALE], transom: false, round: 'boards', lining: WHITE, stone: WHITE, up: { across: 2, up: 1, slides: 'up' } }),
  tavern: () => ({ wall: look('boards', 0.13, 0.21, 0.15), pier: null, kick: CEDAR, frame: look('paint', 0.5, 0.36, 0.16), door: look('panel', 1.2), crown: 'gable', rise: 1.5, cope: look('paint', 0.6, 0.45, 0.2), cover: 'pent', cloth: [PALE, PALE], transom: false, round: 'boards', lining: look('paint', 0.5, 0.36, 0.16), stone: CEDAR, up: { across: 2, up: 2, slides: 'up' } }),
  cedar: () => ({ wall: CEDAR, pier: null, kick: shaded(CEDAR, 0.75), frame: look('paint', 0.72, 0.66, 0.52), door: FOREST, crown: 'steps', rise: 1.35, cope: shaded(CEDAR, 0.6), cover: 'pent', cloth: [PALE, PALE], transom: false, round: 'boards', lining: shaded(CEDAR, 0.8), stone: shaded(CEDAR, 0.7), up: { across: 2, up: 1, slides: 'up' } }),
  brick: (r) => ({ wall: look('brick', 1.15, 1.08, 1), pier: look('brick', 1, 0.92, 0.85), kick: look('panel', 0.9), frame: r() < 0.5 ? FOREST : BLACK, door: FOREST, crown: 'flat', rise: 1.05, cope: STONE, cover: 'awning', cloth: r() < 0.5 ? [cloth(0.1, 0.22, 0.15), cloth(0.1, 0.22, 0.15)] : [cloth(0.38, 0.1, 0.08), PALE], transom: true, round: 'stone', lining: look('brick', 0.9), stone: STONE, up: { across: 1, up: 1, slides: 'up' } }),
  bank: () => ({ wall: STONE, pier: look('stone', 1.2), kick: look('stone', 0.8), frame: look('paint', 0.12, 0.14, 0.13), door: look('paint', 0.12, 0.14, 0.13), crown: 'brackets', rise: 1.3, cope: look('stone', 1.25), cover: null, cloth: [PALE, PALE], transom: true, round: 'stone', lining: look('stone', 0.95), stone: look('stone', 1.3), up: { across: 2, up: 2, slides: 'up' } }),
  painted: (r) => { const w = [look('paintbrick', 0.85, 0.8, 0.68), look('paintbrick', 0.4, 0.5, 0.48), look('paintbrick', 0.72, 0.62, 0.36), look('paintbrick', 0.62, 0.36, 0.3)][Math.floor(r() * 4)]; return { wall: w, pier: shaded(w, 0.92), kick: shaded(w, 0.6), frame: WHITE, door: r() < 0.5 ? MAROON : FOREST, crown: r() < 0.5 ? 'steps' : 'flat', rise: 1.1, cope: WHITE, cover: 'awning', cloth: [cloth(0.13, 0.2, 0.32), PALE], transom: true, round: 'stone', lining: shaded(w, 0.85), stone: WHITE, up: { across: 1, up: 1, slides: 'up' } }; },
  modern: (r) => { const t = r() < 0.5 ? look('tile', 0.5, 0.62, 0.58, 0.3) : look('tile', 0.66, 0.58, 0.4, 0.3); return { wall: look('stucco', 0.78, 0.74, 0.64), pier: t, kick: t, frame: look('steel', 0.8, 0.8, 0.78, 0.35), door: look('steel', 0.7, 0.7, 0.68, 0.35), crown: 'flat', rise: 0.95, cope: METAL, cover: 'canopy', cloth: [PALE, PALE], transom: false, round: 'none', lining: METAL, stone: METAL, up: { across: 1, up: 1, slides: 'side' } }; },
  long: () => ({ wall: look('stucco', 0.82, 0.7, 0.5), pier: null, kick: look('stucco', 0.55, 0.46, 0.34), frame: look('paint', 0.36, 0.28, 0.2), door: look('paint', 0.36, 0.28, 0.2), crown: 'flat', rise: 0.8, cope: look('seam', 0.3, 0.17, 0.11), cover: null, cloth: [PALE, PALE], transom: false, round: 'none', lining: look('stucco', 0.7, 0.6, 0.44), stone: look('paint', 0.36, 0.28, 0.2), up: { across: 1, up: 1, slides: 'side' } }),
  steel: () => ({ wall: look('steel', 0.62, 0.6, 0.5), pier: null, kick: look('block', 0.6, 0.58, 0.52), frame: look('paint', 0.5, 0.5, 0.48), door: look('paint', 0.3, 0.12, 0.08), crown: 'flat', rise: 0.7, cope: look('seam', 0.34, 0.12, 0.08), cover: null, cloth: [PALE, PALE], transom: false, round: 'none', lining: METAL, stone: METAL, up: { across: 1, up: 1, slides: 'side' } }),
};
export const dressOf = (trade: TradeName | null, seed: number): { dress: Dress; style: Style } => { const r = mulberry32(seed ^ 0x3f1), list: readonly Style[] = trade ? TRADES[trade].styles : ['painted', 'modern', 'brick', 'falsefront', 'long'], style = list[Math.floor(r() * list.length)]; return { dress: DRESS[style](r), style }; };

export type Front = { L: number; /** Top of the wall over the floor. */ T: number; floors: number; storey: number; door: Hole; /** The windows on the street. */ shown: Hole[]; /** A door that rolls up. */ roll?: Hole; /** Something pitched behind it, this high. */ ridge?: number };
/** A shop's whole front. `closed`: nobody gets in, so there is glass with a made-up shop behind it. */
export function shopFront(c: Crew, f: Front, d: Dress, trade: TradeName | null, closed: boolean, seed: number) {
  const { shell, trim } = c, { L, T, door, shown, roll } = f, rnd = mulberry32(seed ^ 0x77d), tall = f.floors > 1 ? f.storey : T, deals: Trade | null = trade ? TRADES[trade] : null, luck = Math.floor(rnd() * 1023), rise = f.ridge ? Math.max(d.rise, f.ridge - T + 0.35) : T / f.floors > 4.6 ? d.rise * 0.7 : d.rise, inside = closed ? room(0.3, L - 0.3, 0, Math.min(3.3, tall - 0.15), 7 + rnd() * 4, 'shop', luck) : null, x = (door.from + door.to) / 2;
  shell.top = trim.top = T + rise;
  // the wall, storey by storey
  wallFace(shell, L, -0.12, tall, [door, ...shown, ...(roll ? [roll] : [])], d.wall);
  for (let k = 1; k < f.floors; k++) {
    const y = k * f.storey, n = Math.max(1, Math.round((L - 0.6) / 2.4)), w = Math.min(1.05, L / n - 0.7), holes: Hole[] = Array.from({ length: n }, (_, i) => { const u = ((i + 0.5) * L) / n; return { from: u - w / 2, to: u + w / 2, y0: y + 0.75, y1: Math.min(y + 2.5, T - 0.35) }; });
    wallFace(shell, L, y, k === f.floors - 1 ? T : y + f.storey, holes, d.wall); trim.slab(0, L, y - 0.12, y + 0.05, 0, 0.09, d.stone);
    for (const h of holes) windowIn(c, h, { deep: 0.16, lining: d.lining, sill: d.stone, frame: d.frame, sash: d.up, round: d.round, trim: d.stone }, room(Math.max(0.2, h.from - 1), Math.min(L - 0.2, h.to + 1), y, 3, 4, 'home', Math.floor(rnd() * 1023)), rnd() < 0.08 ? 1 : 0, rnd);
  }
  crown(c, d.crown, L, T, rise, d.wall, d.cope);
  // piers at the ends, and between the windows of a wide one
  const p = 0.34; if (d.pier) { const at = [p / 2, L - p / 2]; if (L > 12) for (const [a, b] of shown.slice(1).map((h, i) => [shown[i].to, h.from])) if (b - a > p && b - a < 0.9) at.push((a + b) / 2); for (const u of at) { shell.slab(u - p / 2, u + p / 2, -0.12, T + rise * 0.6, 0, 0.11, d.pier); const u0 = Math.max(0, u - p / 2 - 0.05), u1 = Math.min(L, u + p / 2 + 0.05); trim.slab(u0, u1, -0.12, 0.32, 0, 0.16, d.pier).slab(u0, u1, T + rise * 0.6 - 0.16, T + rise * 0.6, 0, 0.17, d.stone); } }
  // the windows on the street: a base under each, a frame, and a row of small panes on top
  const deep = closed ? 0.12 : 0.1, over = Math.max(...shown.map((h) => h.y1), door.y1);
  for (const h_ of shown) {
    const h = closed ? h_ : { ...h_, from: h_.from + 0.012, to: h_.to - 0.012, y1: h_.y1 - 0.012 }, n = Math.max(1, Math.round((h.to - h.from) / 2.3)), w = h.to - h.from;
    if (h.y0 > 0.3) { trim.slab(h.from - 0.1, h.to + 0.1, -0.1, h.y0 - 0.07, 0, 0.035, d.kick); trim.slab(h.from - 0.14, h.to + 0.14, h.y0 - 0.07, h.y0, 0, 0.1, d.stone); }
    trim.slab(h.from - 0.09, h.from, h.y0, h.y1, 0, 0.05, d.frame).slab(h.to, h.to + 0.09, h.y0, h.y1, 0, 0.05, d.frame).slab(h.from - 0.09, h.to + 0.09, h.y1, h.y1 + 0.1, 0, 0.06, d.frame);
    windowIn(c, h, { deep, lining: d.lining, sill: d.stone, frame: d.frame, sash: { across: n, up: 1, slides: null }, round: 'none', trim: d.frame }, inside, closed && rnd() < 0.1 ? 2 : 0, rnd);
    if (closed && w > 1.4) for (const [id, u] of ([['backsoon', 0.2], ['supper', 0.72], ['derby', 0.5], ['dance', 0.35], ['help', 0.8], ['yardsale', 0.62], ['lostcat', 0.28], ['piano', 0.55]] as [Pic, number][]).filter(() => rnd() < 0.13).slice(0, 2)) hang(trim, id, h.from + 0.25 + u * (w - 0.5), h.y0 + 0.5 + rnd() * 0.6, -deep + 0.02, 0.3, 0.3, (rnd() - 0.5) * 0.16);
    if (d.transom && tall - over > 0.95 && d.cover !== 'pent') { const y0 = h.y1 + 0.16, y1 = Math.min(y0 + 0.5, tall - 0.5), m = Math.max(3, Math.round(w / 0.42)); if (y1 - y0 > 0.25) { trim.slab(h.from - 0.09, h.to + 0.09, y1, y1 + 0.08, 0, 0.06, d.frame).slab(h.from - 0.09, h.from, y0 - 0.06, y1, 0, 0.05, d.frame).slab(h.to, h.to + 0.09, y0 - 0.06, y1, 0, 0.05, d.frame); c.panes.add(h.from, h.to, y0 - 0.06, y1, 0.008, room(0.3, L - 0.3, 0, 3.6, 5, 'shop', luck), true); for (let k = 1; k < m; k++) { const u = h.from + (w * k) / m; trim.slab(u - 0.013, u + 0.013, y0 - 0.06, y1, 0.008, 0.035, d.frame); } } }
  }
  // the door
  if (closed) { const pair = door.to - door.from > 1.35; doorIn(c, door, 'glass', d.door, d.frame, inside, 0.42, 0.05, pair, BASE); trim.slab(door.from - 0.1, door.from, 0, door.y1, 0, 0.05, d.frame).slab(door.to, door.to + 0.1, 0, door.y1, 0, 0.05, d.frame).slab(door.from - 0.1, door.to + 0.1, door.y1, door.y1 + 0.12, 0, 0.06, d.frame); if (rnd() < 0.7) hang(trim, rnd() < 0.8 ? 'closed' : 'open', door.from + (pair ? 0.36 : (door.to - door.from) / 2), 1.5, -0.38, 0.32, 0.26, (rnd() - 0.5) * 0.2); }
  if (roll) rollDoor(c, roll, look('shutter', 0.75, 0.7, 0.62), d.frame, 0.16);
  // over the door: the sign, and something against the rain
  const lowest = Math.max(over + 0.25, 2.62), cover = tall - lowest < 0.3 && d.cover !== 'marquee' ? null : d.cover, a = L > 16 && shown.length ? Math.max(0.1, Math.min(...shown.map((h) => h.from), door.from) - 0.5) : 0.12, b = L > 16 && shown.length ? Math.min(L - 0.1, Math.max(...shown.map((h) => h.to), door.to) + 0.5) : L - 0.12;
  let y = Math.max(lowest + 0.1, tall - 0.85);
  if (cover === 'awning') { const fall = 0.62, at = Math.min(tall - 0.12, (d.transom ? over + 0.82 : over + 0.62)), o: [number, number][] = b - a > 11 ? [[a, (a + b) / 2 - 0.3], [(a + b) / 2 + 0.3, b]] : [[a, b]]; for (const [u, v] of o) if (rnd() < 0.86) awning(c, u, v, at, 1.25, fall, d.cloth[0], d.cloth[1], rnd); y = at + 0.42; }
  else if (cover === 'canopy') { canopy(c, a, b, lowest + (d.transom && tall - over > 1.3 ? 0.55 : 0.06), 1.5, shaded(d.stone, 0.85)); y = lowest + (d.transom && tall - over > 1.3 ? 0.55 : 0.06) + 0.62; }
  else if (cover === 'pent') { const at = lowest + 0.02; pent(c, a, b, at, 1.05, 0.72, SHAKE, shaded(CEDAR, 0.7)); y = at + 1.12; }
  else if (cover === 'marquee') {
    const w = Math.min(L - 0.8, 6.4), y0 = Math.max(3.05, lowest + 0.3), h = 0.95, o = 1.95, m0 = x - w / 2, m1 = x + w / 2; shell.box(x, y0, o / 2, w, h, o, d.cope); hang(shell, deals?.sign ?? 'theatre', x, y0 + h / 2, o + 0.012, w - 0.16, h - 0.14); trim.slab(m0 - 0.04, m1 + 0.04, y0 - 0.05, y0 + 0.05, o, o + 0.05, METAL).slab(m0 - 0.04, m1 + 0.04, y0 + h - 0.05, y0 + h + 0.05, o, o + 0.05, METAL);
    for (let i = 0; i < 9; i++) for (let j = 0; j < 3; j++) trim.box(m0 + ((i + 0.5) * w) / 9, y0 - 0.05, 0.35 + j * 0.62, 0.09, 0.05, 0.09, look('plain', 0.5, 0.45, 0.32, 0.4)); for (const u of [m0 + 0.3, m1 - 0.3]) trim.beam([u, y0 + h, o - 0.3], [u, y0 + h + 1.5, 0.03], 0.035, 0.035, METAL); y = y0 + h + 0.9;
    for (const u of [Math.max(0.75, door.from - 1.1), Math.min(L - 0.75, door.to + 1.1)]) if (Math.abs(u - x) > 1.2 && !shown.some((s_) => u > s_.from - 0.5 && u < s_.to + 0.5)) { trim.slab(u - 0.4, u + 0.4, 0.9, 2.1, 0, 0.07, d.pier ?? METAL); hang(trim, rnd() < 0.5 ? 'dance' : 'picture_dusk', u, 1.5, 0.075, 0.66, 1.02); }
  }
  if (deals && cover !== 'marquee') { const top = T + (d.crown === 'round' || d.crown === 'steps' || d.crown === 'gable' ? rise * 0.66 : d.crown === 'brackets' ? rise - 0.68 : rise - 0.3), most = f.floors > 1 ? f.storey + 0.6 : top, space = most - y + 0.36, h = Math.max(0.42, Math.min(0.92, (b - a) * 0.105, space)), w = Math.min(h * 8, b - a - 0.3); sign(c, deals.sign, L > 16 ? (a + b) / 2 : L / 2, Math.min(most - h / 2 - 0.04, Math.max(y, y - 0.36 + h / 2)), w, w / 8); }
  if (deals?.blade && L > 5) { const u = x + (rnd() < 0.5 ? -1 : 1) * Math.min(L / 2 - 0.5, 2.6); blade(c, deals.blade, u, cover && cover !== 'pent' ? y + 0.25 : 2.62, 0.74, (rnd() - 0.5) * 0.12); }
  if (!deals && closed) { const w = shown.find((h) => h.to - h.from > 1); if (w) hang(trim, 'forrent', (w.from + w.to) / 2, 1.5, -deep + 0.022, 0.62, 0.52, 0.04); }
  shell.top = trim.top = null; return rise;
}
/** Where the windows and the door of a closed shop go. */
function layout(L: number, x: number, tall: number, long: boolean): Pick<Front, 'door' | 'shown' | 'roll'> {
  const y1 = Math.min(3, 2.5 + Math.max(0, tall - 4) * 0.35, tall - 0.5), door: Hole = { from: x - (L > 9 ? 0.85 : 0.52), to: x + (L > 9 ? 0.85 : 0.52), y0: 0, y1: Math.min(2.25, y1) }, shown: Hole[] = [], roll: Hole | undefined = long && L > 12 ? { from: L - 4, to: L - 1, y0: -0.02, y1: Math.min(2.7, tall - 0.4) } : undefined;
  for (const [a, b] of [[0.5, door.from - 0.32], [door.to + 0.32, (roll ? roll.from - 0.4 : L) - 0.5]]) { const far = long ? Math.min(b - a, 4.6) : b - a; if (far < 0.8) continue; const u = long && a < 1 ? b - far : a, m = Math.max(1, Math.ceil(far / 5)); for (let i = 0; i < m; i++) shown.push({ from: u + (far * i) / m + (i ? 0.25 : 0), to: u + (far * (i + 1)) / m - (i < m - 1 ? 0.25 : 0), y0: 0.56, y1 }); }
  return { door, shown, roll };
}

function shop(c: Crew, q: Plot, { groundAt, clear, trade }: Site) {
  const { shell, trim } = c, rnd = mulberry32(q.seed ^ 0x2b5), T = q.top - q.floor, { dress: d, style } = dressOf(trade, q.seed), L0 = q.sides[q.front].L, ridge = ridgeOf(q), lie = lieOf(q, q.sides, q.front, groundAt, clear), hidden = q.roof === 'flat' || L0 < 14, cover = style === 'cedar' || style === 'tavern' ? SHAKE : ROOFS[Math.floor(rnd() * ROOFS.length)];
  q.sides.forEach((s, i) => {
    for (const k of [shell, trim, c.panes]) k.at(s.a.x, q.floor, s.a.z, yawOf(s)); const l = lie.lines[i]; shell.ground = trim.ground = l.at; shell.top = trim.top = T; foot(c, lie, i, s, q.floor, { base: BASE, out: 0.03, wall: lowerOf(q, sideOf(d.wall)), edge: METAL, door: shaded(METAL, 1.2), win: YARD_WIN(sideOf(d.wall)), kind: 'shop' }, clear(i), q.seed); shell.top = trim.top = null;
    if (i !== q.front) { plainWall(c, s.L, T, q.floors, q.storey, sideOf(d.wall), clear(i), i === (q.front + 2) % q.sides.length, rnd, 'shop', l); return; }
    const tall = q.floors > 1 ? q.storey : T, plan = layout(s.L, q.door, tall, style === 'long' || style === 'steel'); plan.shown = plan.shown.filter((h) => clears(l, h, 0.12)); if (plan.roll && !reaches(l, plan.roll, 0.5)) delete plan.roll; shopFront(c, { L: s.L, T, floors: q.floors, storey: q.storey, ...plan, ridge: q.roof === 'gable' && hidden ? ridge : undefined }, hidden ? d : { ...d, crown: 'flat', rise: 0.02 }, trade, true, q.seed);
    const out = along(s, q.door, 0.6), drop = q.floor - groundAt(out.x, out.z); if (drop > 0.08) steps(c, q.door, 2, drop, 0);
  });
  shell.ground = trim.ground = null; const high = roof(c, q, sideOf(d.wall), cover, { plain: hidden ? q.front : undefined, trim: d.stone.layer === 'stone' || d.stone.layer === 'concrete' ? TRIM : d.stone }); onRoof(c, q, high, rnd, rnd() < 0.3);
}
/** The sides and the back of a shop had less money spent on them. */
const sideOf = (l: Look): Look => (l.layer === 'stone' || l.layer === 'stucco' ? look('stucco', 0.62, 0.58, 0.5) : l.layer === 'boards' || l.layer === 'cedar' ? look('planks', 0.75, 0.68, 0.6) : shaded(l, 0.86));
/** A wall nobody was meant to look at. `back`: with the back door in it. */
export function plainWall(c: Crew, L: number, T: number, floors: number, storey: number, l: Look, open: boolean, back: boolean, rnd: () => number, kind: Behind['kind'], land: Line) {
  const { shell, trim } = c; shell.top = trim.top = T; const n = open && L > 3 ? Math.floor(L / 4.2) : 0, holes: Hole[] = [], x0 = Math.min(L - 1.4, L * 0.3), way = back && open && L > 2.6 ? wayOut(land, x0, floors, storey) : null, doors: Hole[] = way ? [way] : [], far = room(0.2, L - 0.2, 0, 3, 5, kind, Math.floor(rnd() * 1023));
  for (let f = 0; f < floors; f++) {
    const y = f * storey, mine: Hole[] = []; for (let k = 0; k < n; k++) { const x = ((k + 0.5) * L) / n, w = f ? 0.95 : 1.1; if (rnd() < (f ? 0.15 : 0.45) || doors.some((d) => d.y0 < y + 2 && d.y1 > y && x + w > d.from - 0.2 && x - w < d.to + 0.2)) continue; const h = f ? { from: x - w / 2, to: x + w / 2, y0: y + 0.85, y1: Math.min(y + 2.4, T - 0.3) } : { from: x - w / 2, to: x + w / 2, y0: 1.55, y1: Math.min(2.45, T - 0.3) }; if (h.y1 - h.y0 > 0.5 && clears(land, h)) mine.push(h); }
    wallFace(shell, L, f ? y : -0.12, f === floors - 1 ? T : y + storey, [...mine, ...doors.filter((d) => Math.abs(d.y0 - y) < 0.1)], l); holes.push(...mine);
  }
  for (const h of holes) windowIn(c, h, { deep: 0.14, lining: shaded(l, 0.85), sill: BASE, frame: METAL, sash: { across: 2, up: 2, slides: null }, round: 'stone', trim: BASE }, far, rnd() < 0.16 ? 1 : 0, rnd);
  for (const h of doors) {
    casing(trim, h, 0.1, 0.03, METAL); doorIn(c, h, 'planks', shaded(METAL, 1.2), METAL, null, 0.12, 0.03); wallLamp(c, (h.from + h.to) / 2, h.y0 + 2.35); if (L > h.to + 2.4) cooler(c, h.to + 1.6, h.y0 + 2.35, 0.8); if (h.from > 1.3) hangMeter(c, land, h.from - 0.7, T);
    const drop = h.y0 - land.least(h.from - 0.1, h.to + 0.1); if (drop > 0.08) stepsAt(c, (h.from + h.to) / 2, h.y0, 1.4, drop);
  }
  if (open && L > 5) downpipe(c, L - 0.3, land.at(L - 0.3), T - 0.1, METAL); shell.top = trim.top = null;
}
/** Where a back door goes: at the ground floor if the ground is near it there, else a storey up on the high side of a hill, else nowhere. */
function wayOut(l: Line, x0: number, floors: number, storey: number): Hole | null {
  for (let f = 0; f < Math.min(2, floors); f++) for (let k = 0; k * 0.5 < l.L; k++) for (const x of [x0 + k * 0.5, x0 - k * 0.5]) { const h = { from: x - 0.5, to: x + 0.5, y0: f * storey, y1: f * storey + 2.1 }; if (x > 0.9 && x < l.L - 0.9 && reaches(l, h)) return h; }
  return null;
}
/** Steps from a door that is not at the frame's own zero. */
function stepsAt(c: Pair, x: number, y: number, w: number, drop: number) { const lift = (k: number) => { for (const j of [c.shell, c.trim]) j.lift(k); }; lift(y); steps(c, x, w, drop, 0); lift(-y); }
const YARD_WIN = (l: Look): WindowLook => ({ deep: 0.14, lining: shaded(l, 0.85), sill: BASE, frame: METAL, sash: { across: 2, up: 2, slides: null }, round: 'stone', trim: BASE });

/** Halls, offices and whatever else belonged to everybody. */
function hall(c: Crew, q: Plot, { groundAt, clear, trade }: Site) {
  const { shell, trim } = c, rnd = mulberry32(q.seed ^ 0x2b5), T = q.top - q.floor, pick = <T,>(a: T[]) => a[Math.floor(rnd() * a.length)], wall = pick([look('brick', 1.05, 0.98, 0.92), look('siding', 1, 0.97, 0.9), look('concrete', 1.1, 1.08, 1), look('block', 0.75, 0.73, 0.64), look('siding', 0.62, 0.7, 0.6)]), wood = wall.layer === 'siding', edge = wood ? TRIM : STONE, cover = pick(ROOFS), lie = lieOf(q, q.sides, q.front, groundAt, clear);
  const win: WindowLook = { deep: wood ? 0.09 : 0.18, lining: wood ? TRIM : shaded(wall, 0.85), sill: edge, frame: rnd() < 0.6 ? TRIM : FOREST, sash: { across: 2, up: 3, slides: 'up' }, round: wood ? 'boards' : 'stone', trim: edge }, paint = pick([MAROON, FOREST, look('panel', 1.1)]);
  q.sides.forEach((s, i) => {
    const front = i === q.front, L = s.L; for (const k of [shell, trim, c.panes]) k.at(s.a.x, q.floor, s.a.z, yawOf(s)); shell.top = trim.top = T; const l = lie.lines[i]; shell.ground = trim.ground = l.at; const list = foot(c, lie, i, s, q.floor, { base: wood ? BASE : shaded(STONE, 0.8), out: 0.05, wall: lowerOf(q, wall), edge, door: paint, win, kind: 'work' }, clear(i), q.seed);
    const door: Hole | null = front ? { from: q.door - 0.95, to: q.door + 0.95, y0: 0, y1: 2.3 } : null, n = clear(i) && L > 3 ? Math.floor(L / 3.1) : 0, all: { h: Hole; y: number }[] = [];
    for (let f = 0; f < q.floors; f++) { const y = f * q.storey, mine = Array.from({ length: n }, (_, k) => ((k + 0.5) * L) / n).filter((x) => !(door && !f && x + 0.6 > door.from - 0.3 && x - 0.6 < door.to + 0.3) && rnd() > 0.08).map((x) => ({ from: x - 0.55, to: x + 0.55, y0: y + 0.85, y1: Math.min(y + 2.65, T - 0.3) })).filter((h) => clears(l, h)); wallFace(shell, L, f ? y : -0.12, f === q.floors - 1 ? T : y + q.storey, [...mine, ...(door && !f ? [door] : [])], wall); all.push(...mine.map((h) => ({ h, y }))); if (f) trim.slab(0, L, y - 0.1, y + 0.08, 0, 0.06, edge); }
    const luck = Math.floor(rnd() * 1023); for (const { h, y } of all) windowIn(c, h, win, room(0.3, L - 0.3, y, 3.2, 6, 'work', luck), rnd() < 0.08 ? 1 : 0, rnd);
    if (wood) for (const a of [0, L - 0.16]) shell.slab(a, a + 0.16, topAt(list, a + 0.08), T, 0, 0.04, TRIM); else for (let u = 0; u <= Math.round(L / 6.2); u++) { const x = Math.min(L - 0.24, Math.max(0.24, (L * u) / Math.max(1, Math.round(L / 6.2)))); if (door && Math.abs(x - q.door) < 1.5) continue; if (all.some(({ h }) => x + 0.24 > h.from - 0.1 && x - 0.24 < h.to + 0.1)) continue; shell.slab(x - 0.24, x + 0.24, -0.12, T, 0, 0.09, wall); }
    trim.slab(0, L, T - 0.24, T - 0.02, 0, 0.1, edge);
    if (!door) { if (i === (q.front + 1) % q.sides.length && clear(i)) hangMeter(c, l, 0.8, T); return; }
    doorIn(c, door, 'half', paint, win.frame, room(0.3, L - 0.3, 0, 3.2, 6, 'work', luck), 0.2, 0.06, true, BASE); for (const u of [door.from - 0.24, door.to]) shell.slab(u, u + 0.24, 0, 2.5, 0, 0.12, edge); shell.slab(door.from - 0.4, door.to + 0.4, 2.5, 2.78, 0, 0.26, edge); shell.face([[door.from - 0.45, 2.78, 0.3], [door.to + 0.45, 2.78, 0.3], [q.door, Math.min(T - 0.1, 3.35), 0.06]], edge); for (const u of [door.from - 0.5, door.to + 0.5]) wallLamp(c, u, 2);
    if (trade) { const w = Math.min(5.2, L - 1), y = Math.min(T - 0.55, 3.72); if (y > 3.3 || q.roof === 'flat') sign(c, TRADES[trade].sign, q.door, Math.max(y, 3.1), w, w / 8, 0.12); }
    const out = along(s, q.door, 0.6), drop = q.floor - groundAt(out.x, out.z); if (drop > 0.08) steps(c, q.door, 3, drop, 0);
  });
  shell.top = trim.top = shell.ground = trim.ground = null; const high = roof(c, q, wall, cover, { trim: wood ? TRIM : edge }); onRoof(c, q, high, rnd, rnd() < 0.4);
}
/** Workshops and stores: metal sides, a door a truck fits through. */
function works(c: Crew, q: Plot, { groundAt, clear }: Site) {
  const { shell, trim } = c, rnd = mulberry32(q.seed ^ 0x2b5), T = q.top - q.floor, wall = [look('steel', 0.6, 0.62, 0.6), look('tin', 1), look('seam', 0.3, 0.36, 0.33), look('block', 0.55, 0.53, 0.47)][Math.floor(rnd() * 4)], edge = look('seam', 0.32, 0.14, 0.1), cover = look('seam', 0.42, 0.44, 0.43), lie = lieOf(q, q.sides, q.front, groundAt, clear);
  q.sides.forEach((s, i) => {
    const L = s.L, l = lie.lines[i]; for (const k of [shell, trim, c.panes]) k.at(s.a.x, q.floor, s.a.z, yawOf(s)); shell.ground = trim.ground = l.at; shell.top = trim.top = T; foot(c, lie, i, s, q.floor, { base: BASE, out: 0.03, wall: look('block', 0.55, 0.53, 0.47), edge: METAL, door: shaded(METAL, 1.2), win: YARD_WIN(wall), kind: 'work' }, clear(i), q.seed); if (i !== q.front) { plainWall(c, L, T, 1, T, wall, clear(i), i === (q.front + 2) % q.sides.length, rnd, 'work', l); return; }
    shell.top = trim.top = T; const high = Math.min(3.1, T - 0.5), big: Hole = { from: q.door - Math.min(1.6, L * 0.3), to: q.door + Math.min(1.6, L * 0.3), y0: -0.02, y1: high }, side = q.door > 4 ? 1.4 : L - 1.4, small: Hole | null = Math.abs(side - q.door) > 2.7 ? { from: side - 0.5, to: side + 0.5, y0: 0, y1: 2.1 } : null, more: Hole[] = L > 13 ? [{ from: q.door + 2.6, to: q.door + 5.4, y0: -0.02, y1: high }].filter((h) => h.to < L - 0.6 && !(small && h.to > small.from - 0.3)) : [];
    wallFace(shell, L, -0.12, T, [big, ...more, ...(small ? [small] : [])], wall); for (const h of [big, ...more]) { casing(trim, h, 0.12, 0.04, edge); rollDoor(c, h, look('shutter', 0.72, 0.7, 0.64), edge, 0.16); } if (small) { casing(trim, small, 0.09, 0.04, edge); doorIn(c, small, 'half', METAL, METAL, room(0.2, L - 0.2, 0, 3, 7, 'work', Math.floor(rnd() * 1023)), 0.1, 0.04); wallLamp(c, side, 2.4); }
    trim.slab(0, L, T - 0.22, T, 0, 0.05, edge); for (const u of [0, L - 0.12]) shell.slab(u, u + 0.12, -0.12, T, 0, 0.05, edge); const out = along(s, q.door, 0.6), drop = q.floor - groundAt(out.x, out.z); if (drop > 0.05) shell.face([[big.from - 0.3, -drop - 0.05, 2.4], [big.to + 0.3, -drop - 0.05, 2.4], [big.to + 0.3, -0.03, 0], [big.from - 0.3, -0.03, 0]], BASE);
  });
  shell.top = trim.top = shell.ground = trim.ground = null; const high = roof(c, q, wall, cover, { trim: edge }); onRoof(c, q, high, rnd, false);
}
/** The outside of a building you can go into: the same fronts, round holes you can look and climb through. */
export function outsideOf(c: Crew, s: Inside, q: Plot, { groundAt, clear, trade }: Site) {
  const { shell, trim } = c, rnd = mulberry32(q.seed ^ 0x2b5), T = s.top, own: Plot = { ...q, floor: s.floor, top: s.floor + T }, n = q.sides.length, lie = lieOf(own, s.outer.map((w) => w.side), 0, groundAt, (i) => clear((q.front + i) % n)), at = (k: Side) => { for (const j of [shell, trim, c.panes]) j.at(k.a.x, s.floor, k.a.z, yawOf(k)); shell.top = trim.top = T; };
  const storeys = q.roof === 'flat' && !q.measured ? 1 : q.floors, upstairs = (L: number, l: WindowLook, wall: Look) => { for (let f = 1; f < storeys; f++) { const y = f * q.storey, m = Math.max(1, Math.floor(L / 3)), holes = Array.from({ length: m }, (_, k) => ((k + 0.5) * L) / m).map((x) => ({ from: x - 0.46, to: x + 0.46, y0: y + 0.72, y1: Math.min(y + 2.1, T - 0.25) })); wallFace(shell, L, y, f === storeys - 1 ? T : y + q.storey, holes, wall); for (const h of holes) windowIn(c, h, l, room(Math.max(0.15, h.from - 1.4), Math.min(L - 0.15, h.to + 1.4), y, 2.45, 3.6, 'home', Math.floor(rnd() * 1023))); } };
  const first = storeys < 2 ? T : q.storey, door = (k: Side, h: Hole, w: number, edge: Look, t = 0.035) => { casing(trim, h, 0.11, t, edge); const p = along(k, (h.from + h.to) / 2, 1.2), drop = s.floor - groundAt(p.x, p.z); if (drop > 0.04) steps(c, (h.from + h.to) / 2, w, drop, -0.55, drop > 0.6); };
  if (s.plan === 'house') {
    const { wall, cover, edge, hard, base, shutters, win, gable } = homeOf(q, rnd);
    s.outer.forEach((w, i) => {
      const L = w.side.L, l = lie.lines[i]; at(w.side); shell.ground = trim.ground = l.at; const list = foot(c, lie, i, w.side, s.floor, { base, out: hard ? 0.02 : -0.015, wall: lowerOf(q, wall), edge, door: edge, win, kind: 'home' }, clear((q.front + i) % n), q.seed); wallFace(shell, L, -0.12, first, [...w.windows, ...w.doors], wall); upstairs(L, win, wall); if (first < T && !hard) trim.slab(0, L, first - 0.09, first + 0.09, 0, 0.04, edge);
      for (const h of w.windows) { const big = h.to - h.from > 1.35; windowIn(c, { from: h.from + 0.012, to: h.to - 0.012, y0: h.y0 + 0.004, y1: h.y1 - 0.012 }, { ...win, deep: 0.1, sash: big ? { across: 1, up: 1, slides: 'side' } : win.sash }, null); if (shutters && !big) for (const [a, b] of [[h.from - 0.46, h.from - 0.12], [h.to + 0.12, h.to + 0.46]]) if (a > 0.12 && b < L - 0.12 && !w.doors.some((d) => b > d.from - 0.15 && a < d.to + 0.15)) { trim.slab(a, b, h.y0 - 0.06, h.y1 + 0.06, 0, 0.03, shutters); for (let k = 0; k < 9; k++) { const v = h.y0 + 0.02 + (k * (h.y1 - h.y0 - 0.06)) / 9; trim.face([[a + 0.05, v, 0.044], [b - 0.05, v, 0.044], [b - 0.05, v + (h.y1 - h.y0 - 0.06) / 9 - 0.012, 0.031], [a + 0.05, v + (h.y1 - h.y0 - 0.06) / 9 - 0.012, 0.031]], shaded(shutters, 0.82)); } } }
      for (const h of w.doors) { door(w.side, h, h.to - h.from + 0.5, hard ? BASE : edge); wallLamp(c, h.to + 0.3 < L - 0.2 ? h.to + 0.3 : h.from - 0.3, 1.8); }
      if (!hard) { for (const a of [0, L - 0.12]) shell.slab(a, a + 0.12, topAt(list, a + 0.06), T, 0, 0.035, edge); trim.slab(0, L, T - 0.2, T, 0, 0.03, edge); } if (i === 1 && clear((q.front + 1) % n)) hangMeter(c, l, Math.min(L - 0.5, 0.8), T); if (q.roof !== 'flat' && (i + q.front + (q.sides[0].L >= q.sides[1].L ? 0 : 1)) % 2 === 0) downpipe(c, L - 0.24, l.at(L - 0.24), T, METAL);
      if (i === 0 && w.doors[0]) { const h = w.doors[0], x = (h.from + h.to) / 2; porch(c, x, L, (u, out) => { const p = along(w.side, u, out); return groundAt(p.x, p.z) - s.floor; }, cover, edge, rnd, first, null); }
    });
    shell.top = trim.top = shell.ground = trim.ground = null; onRoof(c, own, roof(c, own, wall, cover, { trim: edge, gable }), rnd, rnd() < 0.7); return;
  }
  const { dress: d, style } = dressOf(trade, q.seed), side = sideOf(d.wall), metal = s.plan === 'workshop', hidden = q.roof === 'flat' || q.sides[q.front].L < 14, wide = hidden && !metal, edge = metal ? look('seam', 0.32, 0.14, 0.1) : d.stone, skin = metal ? look('tin', 1) : side, win: WindowLook = { deep: 0.1, lining: shaded(skin, 0.85), sill: BASE, frame: METAL, sash: { across: 2, up: 1, slides: null }, round: metal ? 'none' : 'stone', trim: BASE };
  s.outer.forEach((w, i) => {
    const L = w.side.L; at(w.side); shell.ground = trim.ground = lie.lines[i].at; foot(c, lie, i, w.side, s.floor, { base: BASE, out: 0.03, wall: lowerOf(q, skin), edge: METAL, door: shaded(METAL, 1.2), win: YARD_WIN(skin), kind: 'work' }, clear((q.front + i) % n), q.seed);
    if (i === 0 && !metal) {
      const h = w.doors[0]; shopFront(c, { L, T, floors: storeys, storey: q.storey, door: h, shown: w.windows, roll: s.roll, ridge: q.roof === 'gable' && hidden ? ridgeOf(own) : undefined }, hidden ? d : { ...d, crown: 'flat', rise: 0.02 }, trade, false, q.seed); shell.top = trim.top = T;
      trim.slab(h.from - 0.1, h.from, 0, h.y1, 0, 0.05, d.frame).slab(h.to, h.to + 0.1, 0, h.y1, 0, 0.05, d.frame).slab(h.from - 0.1, h.to + 0.1, h.y1, h.y1 + 0.12, 0, 0.06, d.frame); const p = along(w.side, (h.from + h.to) / 2, 1.2), drop = s.floor - groundAt(p.x, p.z); if (drop > 0.04) steps(c, (h.from + h.to) / 2, 2, drop, -0.55, false);
      if (s.plan === 'store') boardsOver(trim, w.windows[0], rnd); return;
    }
    wallFace(shell, L, -0.12, first, [...w.windows, ...w.doors], skin); upstairs(L, win, skin); for (const h of w.windows) windowIn(c, { from: h.from + 0.012, to: h.to - 0.012, y0: h.y0 + 0.004, y1: h.y1 - 0.012 }, win, null);
    for (const h of w.doors) { door(w.side, h, h.to - h.from + 0.5, METAL); if (h.to - h.from < 2) wallLamp(c, h.to + 0.35, 2.2); else trim.box((h.from + h.to) / 2, h.y1 - 0.02, 0.16, h.to - h.from + 0.1, 0.3, 0.3, look('shutter', 0.7, 0.68, 0.62)); }
    if (metal) { for (const a of [0, L - 0.12]) shell.slab(a, a + 0.12, -0.12, T, 0, 0.05, edge); trim.slab(0, L, T - 0.2, T, 0, 0.05, edge); if (i === 0 && trade) sign(c, TRADES[trade].sign, L / 2, Math.min(T - 0.5, 3.35), Math.min(5, L - 1), Math.min(5, L - 1) / 8, 0.06); }
    else if (i === 2 && L > 5) cooler(c, Math.max(1, L - 1.6), 2.6, 0.8);
  });
  shell.top = trim.top = shell.ground = trim.ground = null; onRoof(c, own, roof(c, own, skin, metal ? look('seam', 0.42, 0.44, 0.43) : style === 'cedar' || style === 'tavern' ? SHAKE : ROOFS[Math.floor(rnd() * ROOFS.length)], { plain: wide ? 0 + q.front : undefined, trim: metal ? edge : d.stone.layer === 'stone' || d.stone.layer === 'concrete' ? TRIM : d.stone }), rnd, false);
}
export function raise(c: Crew, q: Plot, site: Site) { (q.kind === 'shop' ? shop : q.kind === 'public' ? hall : q.kind === 'works' ? works : house)(c, q, site); }
