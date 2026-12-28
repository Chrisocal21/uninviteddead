/** Draws the town's buildings from their plots: walls, windows, doors, porches, shop fronts and roofs, in the worn textures. */
import { mulberry32 } from '../land/util/rng';
import type { Pt } from '../land/valley/types';
import { Kit, type Layer, type Look } from './kit';
import { along, grown, type Plot, type Side } from './plots';
import { CEILING, PARAPET, THICK, type Shop } from './shop';

type V = [number, number, number];
/** `shell` casts shadows and shows from afar; `trim` is the fine work you only see up close. */
export type Pair = { shell: Kit; trim: Kit };
const look = (layer: Layer, r = 1, g = r, b = r, rough = 0.92): Look => ({ layer, tint: [r, g, b], rough });
const HOUSES = [look('siding', 0.95, 0.93, 0.88), look('siding', 0.62, 0.7, 0.6), look('siding', 0.55, 0.63, 0.7), look('siding', 0.82, 0.71, 0.54), look('siding', 0.62, 0.62, 0.6), look('siding', 0.6, 0.36, 0.3), look('planks', 0.8, 0.72, 0.62), look('wood', 0.8, 0.74, 0.66), look('green', 0.95, 1, 0.92)];
const SHOPS = [look('brick', 1, 0.95, 0.9), look('brick', 0.8, 0.74, 0.7), look('siding', 0.85, 0.8, 0.7), look('siding', 0.6, 0.68, 0.7), look('planks', 0.75, 0.68, 0.6), look('concrete', 0.95, 0.9, 0.82), look('brick', 1, 0.85, 0.7)];
const PUBLIC = [look('brick', 0.95, 0.88, 0.82), look('concrete', 1, 0.97, 0.92), look('siding', 0.9, 0.88, 0.84)], WORKS = [look('tin', 0.95), look('concrete', 0.9)];
const ROOFS = [look('asphalt', 0.75), look('asphalt', 0.9, 0.8, 0.7), look('shingle', 0.9), look('house_roof', 0.85), look('asphalt', 0.65, 0.75, 0.68), look('tin', 0.85)];
const GLASS = look('plain', 0.05, 0.065, 0.07, 0.08), TRIM = look('house_trim', 0.95), DARK = look('wood', 0.35, 0.32, 0.3), BASE = look('concrete', 0.72), BOARD = look('wood', 1, 0.88, 0.72), FELT = look('asphalt', 0.6);
const AWNINGS = [look('plain', 0.33, 0.12, 0.1), look('plain', 0.12, 0.24, 0.18), look('plain', 0.16, 0.2, 0.3), look('plain', 0.45, 0.4, 0.3)];

const yawOf = (s: Side) => Math.atan2(-s.uz, s.ux);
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

/** Glass in a frame, with a sill; sometimes boarded up. */
function windowAt({ shell, trim }: Pair, x: number, y0: number, y1: number, w: number, rnd: () => number, bars = 1) {
  const a = x - w / 2, b = x + w / 2, f = 0.09, z = 0.05;
  shell.face([[a, y0, 0.02], [b, y0, 0.02], [b, y1, 0.02], [a, y1, 0.02]], GLASS);
  trim.slab(a - f, a, y0 - f, y1 + f, 0, z, TRIM).slab(b, b + f, y0 - f, y1 + f, 0, z, TRIM).slab(a, b, y1, y1 + f, 0, z, TRIM).slab(a - f - 0.04, b + f + 0.04, y0 - f, y0, 0, 0.1, TRIM);
  for (let i = 1; i <= bars; i++) { const at = a + (w * i) / (bars + 1); trim.slab(at - 0.02, at + 0.02, y0, y1, 0.02, 0.04, TRIM); }
  if (bars === 1) trim.slab(a, b, (y0 + y1) / 2 - 0.025, (y0 + y1) / 2 + 0.025, 0.02, 0.045, TRIM);
  if (rnd() < 0.14) for (let y = y0 + 0.08; y < y1 - 0.12; y += 0.27) { const t = (rnd() - 0.5) * 0.14; trim.beam([a - 0.12, y + 0.08 - t, 0.09], [b + 0.12, y + 0.08 + t, 0.09], 0.03, 0.19, BOARD); }
}

function doorAt({ shell, trim }: Pair, x: number, y1: number, w: number, paint: Look, glazed: boolean) {
  const a = x - w / 2, b = x + w / 2;
  shell.face([[a, 0, 0.025], [b, 0, 0.025], [b, y1, 0.025], [a, y1, 0.025]], glazed ? GLASS : paint);
  trim.slab(a - 0.12, a, 0, y1 + 0.12, 0, 0.07, TRIM).slab(b, b + 0.12, 0, y1 + 0.12, 0, 0.07, TRIM).slab(a, b, y1, y1 + 0.12, 0, 0.07, TRIM);
  if (glazed) trim.slab(a, b, 0, 0.3, 0.02, 0.05, paint).slab(a, a + 0.09, 0.3, y1, 0.02, 0.05, paint).slab(b - 0.09, b, 0.3, y1, 0.02, 0.05, paint).slab(a, b, 1, 1.08, 0.02, 0.06, paint);
  else trim.slab(a + 0.14, b - 0.14, 1.25, y1 - 0.18, 0.02, 0.04, GLASS).slab(a + 0.14, b - 0.14, 0.2, 1.05, 0.02, 0.045, paint);
  trim.slab(b - 0.16, b - 0.1, 0.98, 1.06, 0.03, 0.09, DARK);
}

/** Steps from a door down to the ground. */
function steps(k: Kit, x: number, w: number, drop: number, from: number) {
  const n = Math.min(12, Math.max(1, Math.ceil(drop / 0.2)));
  for (let i = 0; i < n; i++) { const top = -(drop * i) / n - 0.02; k.box(x, -drop - 0.5, from + 0.55 + i * 0.3 - (i ? 0.15 : 0), w, top + drop + 0.5, i ? 0.6 : 1.1, BASE); }
}

function roof({ shell, trim }: Pair, q: Plot, wall: Look, cover: Look) {
  const y = (h: number) => h - q.floor, T = y(q.top);
  shell.at(0, q.floor, 0); trim.at(0, q.floor, 0);
  if (q.roof === 'gable') {
    // along the longer way
    const p = q.sides[0].L >= q.sides[1].L ? q.p : [q.p[1], q.p[2], q.p[3], q.p[0]], out = grown(p, 0.45) ?? p, mid = (u: Pt, v: Pt): Pt => ({ x: (u.x + v.x) / 2, z: (u.z + v.z) / 2 });
    const wide = Math.hypot(p[2].x - p[1].x, p[2].z - p[1].z), rise = Math.min(3.4, wide * 0.36), eave = T - 0.16, high = T + rise, r0 = mid(out[3], out[0]), r1 = mid(out[1], out[2]), g0 = mid(p[3], p[0]), g1 = mid(p[1], p[2]);
    const at = (v: Pt, h: number): V => [v.x, h, v.z], t = 0.14;
    for (const [a, b, c, d] of [[out[0], out[1], r1, r0], [out[2], out[3], r0, r1]]) {
      const face = [at(a, eave), at(b, eave), at(c, high), at(d, high)];
      up(shell, face.map(([x, h, z]) => [x, h + t, z] as V), cover);
      const under = [...face], yy = (under[1][2] - under[0][2]) * (under[3][0] - under[0][0]) - (under[1][0] - under[0][0]) * (under[3][2] - under[0][2]);
      shell.face(yy > 0 ? under.reverse() : under, { ...TRIM, tint: [0.5, 0.48, 0.45] });
    }
    // boards along the eaves and up the gables
    for (const [a, b, ha, hb] of [[out[0], out[1], eave, eave], [out[2], out[3], eave, eave], [out[1], r1, eave, high], [r1, out[2], high, eave], [out[3], r0, eave, high], [r0, out[0], high, eave]] as [Pt, Pt, number, number][]) shell.beam([a.x, ha + 0.05, a.z], [b.x, hb + 0.05, b.z], 0.05, 0.22, TRIM);
    for (const [a, b, g] of [[p[3], p[0], g0], [p[1], p[2], g1]]) shell.face([at(a, T), at(b, T), at(g, high - 0.02)], wall);
    return high;
  }
  if (q.roof === 'hip') {
    let inset = 0, inner: Pt[] | null = null;
    for (let d = 0.5; d < 6; d += 0.25) { const g = grown(q.p, -d); if (!g) break; inset = d; inner = g; }
    const out = grown(q.p, 0.45);
    if (inner && out && inset > 0.9) {
      const rise = Math.min(2.8, inset * 0.55), eave = T - 0.12, high = T + rise, n = q.p.length;
      for (let i = 0; i < n; i++) {
        const a = out[i], b = out[(i + 1) % n], c = inner[(i + 1) % n], d = inner[i];
        up(shell, [[a.x, eave, a.z], [b.x, eave, b.z], [c.x, high, c.z], [d.x, high, d.z]], cover);
        shell.beam([a.x, eave - 0.02, a.z], [b.x, eave - 0.02, b.z], 0.05, 0.2, TRIM);
        const e = q.p[i], f = q.p[(i + 1) % n]; // the boards under the eaves
        const s: V[] = [[a.x, eave - 0.03, a.z], [b.x, eave - 0.03, b.z], [f.x, eave - 0.03, f.z], [e.x, eave - 0.03, e.z]];
        up(shell, s, TRIM); shell.face([...s].reverse(), { ...TRIM, tint: [0.5, 0.48, 0.45] });
      }
      for (const t of ears(inner)) up(shell, t.map((i) => [inner![i].x, high, inner![i].z] as V), cover);
      return high;
    }
  }
  // a flat roof behind a low wall
  for (const t of ears(q.p)) up(shell, t.map((i) => [q.p[i].x, T - 0.45, q.p[i].z] as V), FELT);
  q.sides.forEach((s) => {
    const a = along(s, 0, -0.18), b = along(s, s.L, -0.18);
    shell.face([[b.x, T - 0.5, b.z], [a.x, T - 0.5, a.z], [a.x, T, a.z], [b.x, T, b.z]].reverse() as V[], wall);
    shell.beam([along(s, 0, -0.06).x, T + 0.03, along(s, 0, -0.06).z], [along(s, s.L, -0.06).x, T + 0.03, along(s, s.L, -0.06).z], 0.34, 0.09, BASE);
  });
  return T;
}

export function raise(k: Pair, q: Plot, groundAt: (x: number, z: number) => number) {
  const { shell, trim } = k, rnd = mulberry32(q.seed ^ 0x2b5), pick = <T>(a: T[]) => a[Math.floor(rnd() * a.length)], house = q.kind === 'house', shop = q.kind === 'shop', works = q.kind === 'works';
  const fade = 0.82 + 0.18 * rnd(), chosen = pick(house || q.kind === 'other' ? HOUSES : shop ? SHOPS : works ? WORKS : PUBLIC), wall = { ...chosen, tint: chosen.tint!.map((v) => v * fade) as V }, cover = pick(ROOFS), paint = pick([look('door', 0.9), look('green', 0.8), look('wood', 0.7), look('trim', 0.55, 0.65, 0.75)]);
  const T = q.top - q.floor, B = q.low - q.floor;
  q.sides.forEach((s, i) => {
    const yaw = yawOf(s), front = i === q.front, L = s.L;
    shell.at(s.a.x, q.floor, s.a.z, yaw); trim.at(s.a.x, q.floor, s.a.z, yaw);
    shell.face([[0, -0.12, 0], [L, -0.12, 0], [L, T, 0], [0, T, 0]], wall, [0, 0, 0]);
    shell.face([[0, B, 0.03], [L, B, 0.03], [L, -0.12, 0.03], [0, -0.12, 0.03]], BASE).face([[0, -0.12, 0.03], [L, -0.12, 0.03], [L, -0.12, 0], [0, -0.12, 0]], BASE);
    if (wall.layer !== 'brick' && wall.layer !== 'concrete' && L > 0.8) trim.slab(0, 0.11, -0.12, T, 0, 0.035, TRIM).slab(L - 0.11, L, -0.12, T, 0, 0.035, TRIM);
    const shopfront = front && shop && L > 4.5, high = house ? 2.1 : 2.45, gap = house ? 3.1 : 3.4, n = Math.floor(L / gap);
    for (let f = 0; f < q.floors; f++) {
      if (shopfront && f === 0) continue;
      const y = f * q.storey;
      for (let c = 0; c < n; c++) {
        const x = ((c + 0.5) * L) / n;
        if ((front && f === 0 && Math.abs(x - q.door) < 1.35) || rnd() < 0.14) continue;
        const w = house ? (rnd() < 0.2 ? 1.6 : 0.95) : works ? 1.8 : 1.15;
        windowAt(k, x, y + (house ? 0.9 : works ? 1.8 : 0.95), y + (works ? 2.7 : high), w, rnd, w > 1.3 ? 2 : 1);
      }
    }
    if (!front) return;
    const x = q.door, step = along(s, x, 0.6), drop = q.floor - groundAt(step.x, step.z);
    if (shopfront) {
      const sign = pick(AWNINGS);
      doorAt(k, x, 2.25, 1.05, paint, true);
      for (const [a, b] of [[0.45, x - 0.85], [x + 0.85, L - 0.45]]) { const m = Math.max(1, Math.round((b - a) / 2.3)); if (b - a > 0.8) for (let j = 0; j < m; j++) windowAt(k, a + ((j + 0.5) * (b - a)) / m, 0.55, 2.4, (b - a) / m - 0.24, rnd, 0); }
      shell.slab(0.2, L - 0.2, 2.72, 3.3, 0, 0.1, sign); trim.slab(0.12, L - 0.12, 3.3, 3.42, 0, 0.18, TRIM).slab(0.12, L - 0.12, 2.62, 2.72, 0, 0.14, TRIM);
      if (rnd() < 0.55) { // an awning
        const c = pick(AWNINGS), a: V[] = [[0.3, 2.62, 1.15], [L - 0.3, 2.62, 1.15], [L - 0.3, 3.2, 0.12], [0.3, 3.2, 0.12]];
        shell.face(a, c).face([...a].reverse(), { ...c, tint: c.tint!.map((v) => v * 0.6) as V }).slab(0.3, L - 0.3, 2.42, 2.63, 1.12, 1.15, c).face([[L - 0.3, 2.42, 1.12], [0.3, 2.42, 1.12], [0.3, 2.63, 1.12], [L - 0.3, 2.63, 1.12]], c);
      }
      if (q.floors > 1) trim.slab(0, L, q.storey - 0.1, q.storey + 0.08, 0, 0.12, TRIM);
      if (q.roof === 'flat') trim.slab(-0.05, L + 0.05, T - 0.35, T - 0.08, 0, 0.2, TRIM).slab(-0.05, L + 0.05, T - 0.5, T - 0.35, 0, 0.1, TRIM);
    } else doorAt(k, x, 2.1, house ? 0.95 : 1.5, paint, !house);
    if (drop > 0.1) steps(shell, x, house ? 1.5 : 2, drop, 0);
    if (house && L > 4 && rnd() < 0.7) { // a small roof over the door, on two posts
      const w = Math.min(L - 0.4, rnd() < 0.4 ? L * 0.8 : 2.4), c = Math.min(L - 0.2 - w / 2, Math.max(0.2 + w / 2, x)), o = 1.55, a: V[] = [[c - w / 2 - 0.15, 2.36, o + 0.15], [c + w / 2 + 0.15, 2.36, o + 0.15], [c + w / 2 + 0.15, 2.68, 0], [c - w / 2 - 0.15, 2.68, 0]];
      shell.face(a, cover).face([...a].reverse().map(([u, v, z]) => [u, v - 0.06, z] as V), TRIM).slab(c - w / 2 - 0.15, c + w / 2 + 0.15, 2.24, 2.37, o + 0.08, o + 0.15, TRIM);
      for (const u of [c - w / 2 + 0.05, c + w / 2 - 0.05]) shell.box(u, -Math.max(0, drop) - 0.4, o, 0.12, 2.68 + Math.max(0, drop), 0.12, TRIM);
    }
  });
  const high = roof(k, q, wall, cover);
  if (house && q.roof !== 'flat' && rnd() < 0.55) { // a chimney by the ridge
    const cx = q.p.reduce((v, p) => v + p.x, 0) / q.p.length, cz = q.p.reduce((v, p) => v + p.z, 0) / q.p.length, s = q.sides[q.front];
    shell.at(cx + s.ux * 1.2, q.floor, cz + s.uz * 1.2, yawOf(s)).box(0, T, 0, 0.62, high - T + 0.75, 0.62, look('brick', 0.85, 0.75, 0.7)).box(0, high + 0.75, 0, 0.74, 0.1, 0.74, BASE);
  }
}

/** The shop you can go into. */
export function raiseShop({ shell, trim }: Pair, s: Shop, groundAt: (x: number, z: number) => number) {
  const brick = look('brick', 0.95, 0.85, 0.78), plaster = look('plain', 0.34, 0.29, 0.2), boards = look('planks', 0.42, 0.36, 0.3), shelf = look('wood', 0.62, 0.56, 0.5), yaw = yawOf(s.front), { W, D } = s, T = THICK, a = s.front.a;
  shell.at(a.x, s.floor, a.z, yaw); trim.at(a.x, s.floor, a.z, yaw);
  const box = (k: Kit, x0: number, x1: number, d0: number, d1: number, y0: number, y1: number, l: Look) => k.box((x0 + x1) / 2, y0, -(d0 + d1) / 2, x1 - x0, y1 - y0, d1 - d0, l);
  let low = Infinity;
  for (const [x, d] of [[0, 0], [W, 0], [W, D], [0, D], [W / 2, 0], [W / 2, D]]) { const p = s.at(x, d); low = Math.min(low, groundAt(p.x, p.z)); }
  box(shell, -0.02, W + 0.02, -0.02, D + 0.02, low - s.floor - 0.6, -0.03, BASE);
  shell.face([[0, 0, 0], [W, 0, 0], [W, 0, -D], [0, 0, -D]], boards);
  shell.face([[0, CEILING, -D], [W, CEILING, -D], [W, CEILING, 0], [0, CEILING, 0]], look('plain', 0.2, 0.175, 0.13)).face([[0, CEILING + 0.3, 0], [W, CEILING + 0.3, 0], [W, CEILING + 0.3, -D], [0, CEILING + 0.3, -D]], FELT);
  for (const b of s.blocks) {
    if (b.what === 'boards') continue; // drawn with the windows below
    if (b.what === 'wall') { // brick outside, plaster in
      const f = b.d1 <= T + 1e-6, r = b.d0 >= D - T - 1e-6, l = !f && !r && b.x1 <= T + 1e-6, i = 0.07;
      box(shell, b.x0, b.x1, b.d0, b.d1, b.y0, b.y1, brick);
      const y1 = Math.min(b.y1, CEILING);
      if (y1 > b.y0) {
        if (f || r) box(shell, b.x0, b.x1, f ? T - i : D - T - 0.012, f ? T + 0.012 : D - T + i, b.y0, y1, plaster);
        else if (l) box(shell, T - i, T + 0.012, b.d0, b.d1, b.y0, y1, plaster); else box(shell, W - T - 0.012, W - T + i, b.d0, b.d1, b.y0, y1, plaster);
      }
    } else if (b.what === 'inner') box(shell, b.x0, b.x1, b.d0, b.d1, b.y0, b.y1, plaster);
    else if (b.what === 'counter') { box(shell, b.x0, b.x1, b.d0, b.d1, 0, 1, look('wood', 0.75, 0.6, 0.48)); box(shell, b.x0 - 0.05, b.x1, b.d0 - 0.06, b.d1 + 0.06, 1, 1.05, look('wood', 0.45, 0.4, 0.36)); }
    else if (b.what === 'crate') box(shell, b.x0, b.x1, b.d0, b.d1, b.y0, b.y1, BOARD);
    else if (b.what === 'bench') { box(shell, b.x0, b.x1, b.d0, b.d1, 0.87, 0.95, shelf); for (const x of [b.x0 + 0.05, b.x1 - 0.05]) for (const d of [b.d0 + 0.05, b.d1 - 0.05]) box(trim, x - 0.04, x + 0.04, d - 0.04, d + 0.04, 0, 0.87, shelf); }
    else { // shelves: ends, boards, and what the looters left
      const rnd = mulberry32(Math.round(b.x0 * 1000 + b.d0 * 77));
      for (const d of [b.d0, (b.d0 + b.d1) / 2 - 0.02, b.d1 - 0.04]) box(shell, b.x0, b.x1, d, d + 0.04, 0, b.y1, shelf);
      for (let y = 0.12; y < b.y1 - 0.1; y += 0.5) {
        box(shell, b.x0, b.x1, b.d0, b.d1, y, y + 0.03, shelf);
        for (let d = b.d0 + 0.15; d < b.d1 - 0.3; d += 0.24 + rnd() * 0.3) if (rnd() < 0.38) {
          const w = 0.08 + rnd() * 0.14, h = 0.12 + rnd() * 0.18, x = b.x0 + 0.06 + rnd() * (b.x1 - b.x0 - 0.3), t = [look('plain', 0.4, 0.14, 0.1), look('plain', 0.14, 0.24, 0.32), look('plain', 0.5, 0.44, 0.3), look('plain', 0.2, 0.3, 0.16), look('tin', 0.7)][Math.floor(rnd() * 5)];
          box(trim, x, x + w, d, d + w, y + 0.03, y + 0.03 + h, t);
        }
      }
    }
  }
  for (const x of [W / 2]) box(shell, x - 0.12, x + 0.12, T, D - T, CEILING - 0.26, CEILING, look('wood', 0.5, 0.45, 0.4));
  // window frames, with the glass long gone
  const front = s.windows.filter((w) => w.wall === 'front');
  for (const { hole: h } of front) {
    trim.slab(h.from - 0.1, h.from, h.y0 - 0.1, h.y1 + 0.1, 0, 0.06, TRIM).slab(h.to, h.to + 0.1, h.y0 - 0.1, h.y1 + 0.1, 0, 0.06, TRIM).slab(h.from, h.to, h.y1, h.y1 + 0.1, 0, 0.06, TRIM).slab(h.from - 0.14, h.to + 0.14, h.y0 - 0.1, h.y0, 0, 0.12, TRIM);
    box(trim, (h.from + h.to) / 2 - 0.03, (h.from + h.to) / 2 + 0.03, 0.06, 0.12, h.y0, h.y1, TRIM);
  }
  const one = front[0].hole; // one of them somebody boarded up
  for (let y = one.y0 + 0.1, i = 0; y < one.y1 - 0.2; y += 0.42, i++) shell.beam([one.from - 0.15, y + 0.05 * (i % 2), 0.1], [one.to + 0.15, y + 0.09 * ((i + 1) % 3), 0.1], 0.035, 0.24, BOARD);
  for (const { d, out, hole: h } of s.doors) { // frames, and steps down
    const z = -d, z1 = z - 0.07 * out; // `out` is into the depth
    for (const [x0, x1, y0, y1] of [[h.from - 0.12, h.from, 0, h.y1 + 0.12], [h.to, h.to + 0.12, 0, h.y1 + 0.12], [h.from, h.to, h.y1, h.y1 + 0.12]]) trim.box((x0 + x1) / 2, y0, (z + z1) / 2, x1 - x0, y1 - y0, 0.07, TRIM);
    const p = s.at((h.from + h.to) / 2, d + out * 1.2), drop = s.floor - groundAt(p.x, p.z), n = Math.max(1, Math.ceil(drop / 0.2));
    for (let i = 0; i < n; i++) { const w = (1.3 * (n - i)) / n; box(shell, h.from - 0.25, h.to + 0.25, out < 0 ? -w : d, out < 0 ? 0 : d + w, -drop - 0.4, (-drop * (n - 1 - i)) / n - (i === n - 1 ? 0.01 : 0), BASE); }
  }
  // the door itself, left hanging open
  const h = s.doors[0].hole, green = look('green', 0.8);
  box(shell, h.from - 0.02, h.from + 0.04, T, T + 1.22, 0.02, h.y1 - 0.02, green);
  shell.slab(0.2, W - 0.2, 2.78, 3.45, 0, 0.1, AWNINGS[1]);
  trim.slab(0.1, W - 0.1, 3.45, 3.58, 0, 0.18, TRIM).slab(0.1, W - 0.1, 2.68, 2.78, 0, 0.14, TRIM).slab(-0.05, W + 0.05, PARAPET - 0.35, PARAPET - 0.08, 0, 0.2, TRIM);
}
