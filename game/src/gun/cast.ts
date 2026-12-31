/** Where a bullet ends up: the first wall, tree or ground in its way. Pure rules, no drawing. */
import type { Pt } from '../land/valley/types';

export type Vec = { x: number; y: number; z: number };
export type Solid = { points: Pt[]; y0: number; y1: number; wood?: boolean; /** A shot leaves no mark on it: it drives off, and it has windows this box has not. */ clean?: boolean; /** Chain link: you bump into it, but a shot and a look go through. */ wire?: boolean };
export type Hit = { distance: number; at: Vec; /** Which way the surface faces. */ normal: Vec; what: 'wall' | 'wood' | 'ground'; clean?: boolean };
export type World = {
  solids: Solid[];
  heightAt(x: number, z: number, feet: number): number;
  trunksNear(x: number, z: number, r: number): { x: number; z: number; r: number; top?: number }[];
};
/** How far apart the ground is looked at (m). */
const STEP = 0.4;

/** A circle round each solid, worked out once. */
const rounds = new WeakMap<Solid, { x: number; z: number; r: number }>();
function round(s: Solid) {
  let c = rounds.get(s);
  if (!c) { const n = s.points.length, x = s.points.reduce((a, p) => a + p.x, 0) / n, z = s.points.reduce((a, p) => a + p.z, 0) / n; c = { x, z, r: Math.max(...s.points.map((p) => Math.hypot(p.x - x, p.z - z))) + 0.01 }; rounds.set(s, c); }
  return c;
}

/** The solids filed by squares this wide (m), so a line only looks at those it passes. Few enough are not worth filing. */
const SQUARE = 12, FEW = 48, cell = (v: number) => Math.floor(v / SQUARE), named = (i: number, j: number) => (i + 5e5) * 1e6 + j + 5e5;
type Files = { n: number; cells: Map<number, number[]>; seen: Uint32Array; turn: number };
/** One for each list. A list is never changed once it is in use: a new one takes its place. */
const files = new WeakMap<Solid[], Files>();
function filed(all: Solid[]): Files {
  let f = files.get(all); if (f && f.n === all.length) return f;
  f = { n: all.length, cells: new Map(), seen: new Uint32Array(all.length), turn: 0 };
  for (let k = 0; k < all.length; k++) { const { x, z, r } = round(all[k]), R = r + 0.05; for (let j = cell(z - R); j <= cell(z + R); j++) for (let i = cell(x - R); i <= cell(x + R); i++) { const id = named(i, j), c = f.cells.get(id); if (c) c.push(k); else f.cells.set(id, [k]); } }
  files.set(all, f); return f;
}

/** `d` is one metre long. */
export function cast(o: Vec, d: Vec, range: number, w: World): Hit | null {
  let best = range, normal: Vec | null = null, what: Hit['what'] = 'wall', clean = false as boolean;
  const flat = Math.hypot(d.x, d.z), take = (t: number, n: Vec, kind: Hit['what']) => { if (t >= 0 && t < best) { best = t; normal = n; what = kind; clean = false; } };
  if (flat > 1e-6) {
    let first = -1; // of two at the same spot, the one listed first counts
    const meet = (n: number) => {
      const s = w.solids[n], b = round(s), t = Math.max(0, Math.min(best * flat, ((b.x - o.x) * d.x + (b.z - o.z) * d.z) / flat));
      if (Math.hypot(o.x + (d.x / flat) * t - b.x, o.z + (d.z / flat) * t - b.z) > b.r) return; // nowhere near it
      for (let i = 0; i < s.points.length; i++) {
      const a = s.points[i], b = s.points[(i + 1) % s.points.length], ex = b.x - a.x, ez = b.z - a.z, over = d.x * ez - d.z * ex;
      if (Math.abs(over) < 1e-9) continue;
      const ax = a.x - o.x, az = a.z - o.z, t = (ax * ez - az * ex) / over, u = (ax * d.z - az * d.x) / over;
      if (t < 0 || t > best || (t === best && n >= first) || u < 0 || u > 1) continue;
      const y = o.y + d.y * t;
      if (y < s.y0 || y > s.y1) continue;
      const L = Math.hypot(ex, ez), k = Math.sign(over) || 1; // facing back at the gun
      best = t; first = n; normal = { x: (-ez / L) * k, y: 0, z: (ex / L) * k }; what = s.wood ? 'wood' : 'wall'; clean = !!s.clean;
      }
    };
    if (w.solids.length <= FEW) for (let n = 0; n < w.solids.length; n++) meet(n);
    else { // square by square along the line, until what it met is nearer than the next square
      const f = filed(w.solids), turn = ++f.turn, ux = d.x / flat, uz = d.z / flat, si = ux > 0 ? 1 : -1, sj = uz > 0 ? 1 : -1, di = SQUARE / Math.abs(ux), dj = SQUARE / Math.abs(uz);
      let i = cell(o.x), j = cell(o.z), ti = ux ? ((i + (ux > 0 ? 1 : 0)) * SQUARE - o.x) / ux : Infinity, tj = uz ? ((j + (uz > 0 ? 1 : 0)) * SQUARE - o.z) / uz : Infinity;
      for (let t = 0; t <= best * flat; ) {
        for (const n of f.cells.get(named(i, j)) ?? []) if (f.seen[n] !== turn) { f.seen[n] = turn; meet(n); }
        if (ti < tj) { t = ti; ti += di; i += si; } else { t = tj; tj += dj; j += sj; }
      }
    }
    const seen = new Set<string>();
    for (let t = 0; t < best + 4; t += 8) for (const k of w.trunksNear(o.x + d.x * t, o.z + d.z * t, 5)) {
      const id = `${k.x},${k.z}`;
      if (seen.has(id)) continue;
      seen.add(id);
      const x = o.x - k.x, z = o.z - k.z, a = flat * flat, b = x * d.x + z * d.z, c = x * x + z * z - k.r * k.r, q = b * b - a * c;
      if (q < 0 || c < 0) continue;
      const at = (-b - Math.sqrt(q)) / a, y = o.y + d.y * at;
      if (at < 0 || (k.top !== undefined && y > k.top)) continue;
      take(at, { x: (x + d.x * at) / k.r, y: 0, z: (z + d.z * at) / k.r }, 'wood');
    }
  }
  const under = (t: number) => { const y = o.y + d.y * t; return y < w.heightAt(o.x + d.x * t, o.z + d.z * t, y); };
  for (let t = STEP; t - STEP < best; t += STEP) if (under(t)) {
    let lo = t - STEP, hi = t;
    for (let i = 0; i < 8; i++) { const m = (lo + hi) / 2; if (under(m)) hi = m; else lo = m; }
    const x = o.x + d.x * hi, z = o.z + d.z * hi, y = o.y + d.y * hi + 0.3, e = 0.3, h = (a: number, b: number) => w.heightAt(x + a, z + b, y);
    const nx = h(-e, 0) - h(e, 0), nz = h(0, -e) - h(0, e), L = Math.hypot(nx, 2 * e, nz);
    take(hi, { x: nx / L, y: (2 * e) / L, z: nz / L }, 'ground');
    break;
  }
  return normal && { distance: best, at: { x: o.x + d.x * best, y: o.y + d.y * best, z: o.z + d.z * best }, normal, what, ...(clean && { clean }) };
}

/** `d` turned a little off its line, evenly spread over a cone `spread` wide each way. */
export function scatter(d: Vec, spread: number, rnd: () => number): Vec {
  const r = Math.tan(spread) * Math.sqrt(rnd()), a = rnd() * Math.PI * 2, flat = Math.hypot(d.x, d.z);
  const side = flat > 1e-6 ? { x: -d.z / flat, y: 0, z: d.x / flat } : { x: 1, y: 0, z: 0 };
  const up = { x: side.y * d.z - side.z * d.y, y: side.z * d.x - side.x * d.z, z: side.x * d.y - side.y * d.x }, u = r * Math.cos(a), v = r * Math.sin(a);
  const x = d.x + side.x * u + up.x * v, y = d.y + side.y * u + up.y * v, z = d.z + side.z * u + up.z * v, L = Math.hypot(x, y, z);
  return { x: x / L, y: y / L, z: z / L };
}
