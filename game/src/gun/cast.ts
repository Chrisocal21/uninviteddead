/** Where a bullet ends up: the first wall, tree or ground in its way. Pure rules, no drawing. */
import type { Pt } from '../land/valley/types';

export type Vec = { x: number; y: number; z: number };
export type Solid = { points: Pt[]; y0: number; y1: number; wood?: boolean };
export type Hit = { distance: number; at: Vec; /** Which way the surface faces. */ normal: Vec; what: 'wall' | 'wood' | 'ground' };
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

/** `d` is one metre long. */
export function cast(o: Vec, d: Vec, range: number, w: World): Hit | null {
  let best = range, normal: Vec | null = null, what: Hit['what'] = 'wall';
  const flat = Math.hypot(d.x, d.z), take = (t: number, n: Vec, kind: Hit['what']) => { if (t >= 0 && t < best) { best = t; normal = n; what = kind; } };
  if (flat > 1e-6) {
    for (const s of w.solids) {
      const b = round(s), t = Math.max(0, Math.min(best * flat, ((b.x - o.x) * d.x + (b.z - o.z) * d.z) / flat));
      if (Math.hypot(o.x + (d.x / flat) * t - b.x, o.z + (d.z / flat) * t - b.z) > b.r) continue; // nowhere near it
      for (let i = 0; i < s.points.length; i++) {
      const a = s.points[i], b = s.points[(i + 1) % s.points.length], ex = b.x - a.x, ez = b.z - a.z, over = d.x * ez - d.z * ex;
      if (Math.abs(over) < 1e-9) continue;
      const ax = a.x - o.x, az = a.z - o.z, t = (ax * ez - az * ex) / over, u = (ax * d.z - az * d.x) / over;
      if (t < 0 || t >= best || u < 0 || u > 1) continue;
      const y = o.y + d.y * t;
      if (y < s.y0 || y > s.y1) continue;
      const L = Math.hypot(ex, ez), k = Math.sign(over) || 1; // facing back at the gun
      take(t, { x: (-ez / L) * k, y: 0, z: (ex / L) * k }, s.wood ? 'wood' : 'wall');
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
  return normal && { distance: best, at: { x: o.x + d.x * best, y: o.y + d.y * best, z: o.z + d.z * best }, normal, what };
}

/** `d` turned a little off its line, evenly spread over a cone `spread` wide each way. */
export function scatter(d: Vec, spread: number, rnd: () => number): Vec {
  const r = Math.tan(spread) * Math.sqrt(rnd()), a = rnd() * Math.PI * 2, flat = Math.hypot(d.x, d.z);
  const side = flat > 1e-6 ? { x: -d.z / flat, y: 0, z: d.x / flat } : { x: 1, y: 0, z: 0 };
  const up = { x: side.y * d.z - side.z * d.y, y: side.z * d.x - side.x * d.z, z: side.x * d.y - side.y * d.x }, u = r * Math.cos(a), v = r * Math.sin(a);
  const x = d.x + side.x * u + up.x * v, y = d.y + side.y * u + up.y * v, z = d.z + side.z * u + up.z * v, L = Math.hypot(x, y, z);
  return { x: x / L, y: y / L, z: z / L };
}
