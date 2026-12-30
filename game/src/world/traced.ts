/**
 * What Chris has changed about the building outlines, on the tracing page (`localhost:3000/trace.html`). The survey's outlines in `places.json` are never touched:
 * `traced.json` holds only the differences, by number, and they are laid over them here. Pure rules, no page.
 */
import { pointInPolygon, sdPolygon } from '../land/valley/geom';
import type { Pt, Road } from '../land/valley/types';

export const KINDS = { house: 'House', shop: 'Shop', public: 'Public building', works: 'Works, barn, garage', other: 'Shed or other' } as const;
export type Kind = keyof typeof KINDS;
export const ROOFS = ['gable', 'hip', 'flat'] as const;
export type Roof = (typeof ROOFS)[number];
/** Doors are kept as a spot in the middle of their wall, so moving corners about does not muddle which wall is which. */
export type Traced = {
  id: number; /** Not there any more. */ gone?: true; points?: [number, number][]; /** The lowest and highest ground under it. */ low?: number; high?: number;
  kind?: Kind; floors?: number; roof?: Roof; front?: [number, number];
  /** Not used by the game yet: for when it is opened up. */
  doors?: [number, number][]; inside?: true; landmark?: string; /** Chris has looked at it. */ ok?: true;
};
export type TracedFile = { v: 1; buildings: Traced[] };
/** The first number for a building the survey does not have. */
export const NEW = 1000;
/** Metres: how near a wall may be to a paved and a gravel road's edge, how far out the square goes, and the least a building covers. */
export const CLEAR = { paved: 1.2, gravel: 0.7 }, EDGE = 796, LEAST = 4;

export type Base = { kind: string; low: number; high: number; points: Pt[] };
export type Building = Base & { id: number; floors?: number; roof?: Roof; front?: Pt; /** Measured: the top of its walls and of its ridge (world metres). */ top?: number; ridge?: number };
const pt = ([x, z]: [number, number]): Pt => ({ x, z });

/** Every building that stands: the survey's, as changed, then the new ones. */
export function trace(base: readonly Base[], { buildings }: TracedFile): Building[] {
  const by = new Map(buildings.map((t) => [t.id, t])), out: Building[] = [];
  const lay = (b: Base, id: number, t?: Traced) => {
    if (t?.gone) return;
    out.push({ id, kind: t?.kind ?? b.kind, low: t?.low ?? b.low, high: t?.high ?? b.high, points: t?.points?.map(pt) ?? b.points, floors: t?.floors, roof: t?.roof, front: t?.front && pt(t.front) });
  };
  base.forEach((b, id) => lay(b, id, by.get(id)));
  for (const t of buildings) if (t.id >= NEW && t.points) lay({ kind: 'other', low: 0, high: 0, points: [] }, t.id, t);
  return out;
}

export const areaOf = (p: Pt[]) => Math.abs(p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a.x * b.z - b.x * a.z; }, 0) / 2);
const turn = (a: Pt, b: Pt, c: Pt) => (b.x - a.x) * (c.z - a.z) - (b.z - a.z) * (c.x - a.x);
const cross = (a: Pt, b: Pt, c: Pt, d: Pt) => turn(a, b, c) * turn(a, b, d) < 0 && turn(c, d, a) * turn(c, d, b) < 0;
const crossing = (p: Pt[], q: Pt[]) => p.some((a, i) => q.some((c, k) => cross(a, p[(i + 1) % p.length], c, q[(k + 1) % q.length])));

/** What is wrong with an outline, in plain words, or null. The game could not stand it. */
export function wrong(p: Pt[], roads: readonly Road[], others: readonly Pt[][]): string | null {
  if (p.length < 3) return 'It needs three corners or more';
  if (p.some((q) => Math.abs(q.x) > EDGE || Math.abs(q.z) > EDGE)) return 'It sticks out past the edge of the map';
  if (p.some((a, i) => { const b = p[(i + 1) % p.length]; return Math.hypot(a.x - b.x, a.z - b.z) < 0.3; })) return 'Two corners are on the same spot';
  if (p.some((a, i) => p.some((c, k) => k > i + 1 && !(i === 0 && k === p.length - 1) && cross(a, p[i + 1], c, p[(k + 1) % p.length])))) return 'Its walls cross each other';
  if (areaOf(p) < LEAST) return 'It is too small to build';
  if (others.some((o) => near(p, o) && (crossing(p, o) || pointInPolygon(p[0], o) || pointInPolygon(o[0], p)))) return 'It runs into another building';
  for (const r of roads) for (let i = 1; i < r.points.length; i++) {
    const a = r.points[i - 1], b = r.points[i], L = Math.hypot(b.x - a.x, b.z - a.z), n = Math.max(1, Math.ceil(L));
    if (Math.abs((a.x + b.x) / 2 - p[0].x) > L / 2 + 90 || Math.abs((a.z + b.z) / 2 - p[0].z) > L / 2 + 90) continue;
    for (let k = 0; k <= n; k++) if (sdPolygon({ x: a.x + ((b.x - a.x) * k) / n, z: a.z + ((b.z - a.z) * k) / n }, p) < r.half + CLEAR[r.kind === 'paved' ? 'paved' : 'gravel']) return 'It is too close to a road';
  }
  return null;
}
const near = (p: Pt[], q: Pt[]) => { const b = (o: Pt[], k: 'x' | 'z') => [Math.min(...o.map((v) => v[k])), Math.max(...o.map((v) => v[k]))]; return (['x', 'z'] as const).every((k) => { const [a, c] = b(p, k), [d, e] = b(q, k); return a <= e && d <= c; }); };

/** Every corner a right angle, as far as that can be: the walls are turned to the way most of them run, and long walls count for more. */
export function squared(p: Pt[]): Pt[] {
  let s = 0, c = 0; const n = p.length;
  p.forEach((a, i) => { const b = p[(i + 1) % n], w = Math.atan2(b.z - a.z, b.x - a.x) * 4, L = Math.hypot(b.x - a.x, b.z - a.z); s += Math.sin(w) * L; c += Math.cos(w) * L; });
  const t = Math.atan2(s, c) / 4, ux = Math.cos(t), uz = Math.sin(t), q = p.map((a) => ({ u: a.x * ux + a.z * uz, v: -a.x * uz + a.z * ux }));
  const flat = q.map((a, i) => { const b = q[(i + 1) % n]; return Math.abs(b.u - a.u) >= Math.abs(b.v - a.v); });
  if (flat.some((f, i) => f === flat[(i + 1) % n])) return p; // two walls in a row run the same way: a bend it would have to flatten
  return q.map((a, i) => { // wall i goes from corner i, wall i-1 comes to it
    const k = (i + n - 1) % n, line = (w: number) => (flat[w] ? (q[w].v + q[(w + 1) % n].v) / 2 : (q[w].u + q[(w + 1) % n].u) / 2), v = flat[i] ? line(i) : line(k), u = flat[i] ? line(k) : line(i);
    void a; return { x: u * ux - v * uz, z: u * uz + v * ux };
  });
}

/** What came back from the page, kept only as far as it makes sense. Null if it is not such a file at all. */
export function readTraced(v: unknown): TracedFile | null {
  const f = v as TracedFile; if (!f || typeof f !== 'object' || f.v !== 1 || !Array.isArray(f.buildings) || f.buildings.length > 5000) return null;
  const num = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n), spot = (p: unknown): p is [number, number] => Array.isArray(p) && p.length === 2 && p.every(num), seen = new Set<number>(), out: Traced[] = [];
  for (const t of f.buildings) {
    if (!t || !Number.isInteger(t.id) || t.id < 0 || seen.has(t.id)) return null;
    seen.add(t.id); const o: Traced = { id: t.id };
    if (t.gone === true) o.gone = true;
    if (t.points !== undefined) { if (!Array.isArray(t.points) || t.points.length < 3 || t.points.length > 60 || !t.points.every(spot) || !num(t.low) || !num(t.high)) return null; Object.assign(o, { points: t.points, low: t.low, high: t.high }); }
    if (t.kind && t.kind in KINDS) o.kind = t.kind;
    if (num(t.floors) && t.floors >= 1 && t.floors <= 3) o.floors = Math.round(t.floors);
    if (t.roof && ROOFS.includes(t.roof)) o.roof = t.roof;
    if (spot(t.front)) o.front = t.front;
    if (Array.isArray(t.doors)) o.doors = t.doors.filter(spot);
    if (t.inside === true) o.inside = true;
    if (typeof t.landmark === 'string' && t.landmark.trim()) o.landmark = t.landmark.trim().slice(0, 60);
    if (t.ok === true) o.ok = true;
    out.push(o);
  }
  return { v: 1, buildings: out.sort((a, b) => a.id - b.id) };
}
