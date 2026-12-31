/**
 * The arrows people sprayed on the streets in 2019, all pointing to the school's field. They follow the streets, not the crow. Pure rules, no drawing (`marksView.ts` draws them).
 * Where they stand: wherever somebody who just goes straight on would miss the way, and in between so often that nobody has to wonder.
 */
import type { Pt, Road } from '../land/valley/types';
import { FIELD_GATE } from './field';
import { along, type Plot } from './plots';
import type { Bridge } from './square';

/** One spot on a street. `to`: the spots next to it, and how far. */
export type Node = Pt & { half: number; paved: boolean; /** On a bridge. */ deck: boolean; to: { i: number; far: number }[] };
export type Net = { spots: Node[]; /** Metres to the field from each, and the next spot on the way there (-1: it is here, or there is no way). */ far: Float64Array; next: Int32Array };
/** The streets are looked at every so many metres. Two streets meet when they come this near each other's edges. */
const STEP = 5, MEET = 2.2;
const gap = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.z - b.z);

/** The streets as one net, with the shortest way to `goal` from every spot. */
export function netOf(roads: readonly Road[], bridges: readonly Bridge[], goal: Pt = FIELD_GATE): Net {
  const spots: Node[] = [], ends: number[] = [], owner: number[] = [];
  const link = (a: number, b: number) => { if (a === b || spots[a].to.some((t) => t.i === b)) return; const far = gap(spots[a], spots[b]); spots[a].to.push({ i: b, far }); spots[b].to.push({ i: a, far }); };
  const lines = [...roads.map((r) => ({ points: r.points, half: r.half, paved: r.kind === 'paved', deck: false })), ...bridges.map((b) => ({ points: [b.a, b.b], half: b.half, paved: true, deck: true }))];
  lines.forEach((l, o) => {
    let last = -1; const put = (p: Pt) => { spots.push({ x: p.x, z: p.z, half: l.half, paved: l.paved, deck: l.deck, to: [] }); owner.push(o); if (last >= 0) link(last, spots.length - 1); last = spots.length - 1; };
    ends.push(spots.length); put(l.points[0]);
    for (let k = 1; k < l.points.length; k++) { const a = l.points[k - 1], b = l.points[k], n = Math.max(1, Math.ceil(gap(a, b) / STEP)); for (let i = 1; i <= n; i++) put({ x: a.x + ((b.x - a.x) * i) / n, z: a.z + ((b.z - a.z) * i) / n }); }
    ends.push(last);
  });
  // where one street ends on another one, and where two cross: one link for each such place
  const met: [string, Pt][] = [], pair = (i: number, j: number) => `${Math.min(owner[i], owner[j])} ${Math.max(owner[i], owner[j])}`, join = (i: number, j: number) => { const k = pair(i, j); if (met.some(([o, p]) => o === k && gap(p, spots[i]) < 14)) return; met.push([k, spots[i]]); link(i, j); };
  for (const e of ends) { const near = new Map<number, number>(); spots.forEach((s, i) => { const d = gap(s, spots[e]); if (owner[i] !== owner[e] && d < s.half + spots[e].half + MEET && d < (near.has(owner[i]) ? gap(spots[near.get(owner[i])!], spots[e]) : Infinity)) near.set(owner[i], i); }); for (const i of near.values()) join(e, i); }
  for (let i = 0; i < spots.length; i++) for (let j = i + 1; j < spots.length; j++) if (owner[i] !== owner[j] && Math.abs(spots[i].x - spots[j].x) < STEP * 0.75 && gap(spots[i], spots[j]) < STEP * 0.75) join(i, j);
  const far = new Float64Array(spots.length).fill(Infinity), next = new Int32Array(spots.length).fill(-1), done = new Uint8Array(spots.length), start = spots.reduce((best, s, i) => (gap(s, goal) < gap(spots[best], goal) ? i : best), 0); far[start] = 0;
  const open = new Set([start]);
  while (open.size) { let at = -1; for (const i of open) if (at < 0 || far[i] < far[at]) at = i; open.delete(at); done[at] = 1; for (const { i, far: d } of spots[at].to) if (!done[i] && far[at] + d < far[i]) { far[i] = far[at] + d; next[i] = at; open.add(i); } }
  return { spots, far, next };
}
export const nearestSpot = (net: Net, p: Pt) => net.spots.reduce((best, s, i) => (Number.isFinite(net.far[i]) && gap(s, p) < gap(net.spots[best], p) ? i : best), Math.max(0, net.far.findIndex(Number.isFinite)));
/** The way to the field from a spot on: every spot of it, itself first. */
export function wayFrom(net: Net, from: number): number[] { const out = [from]; for (let i = net.next[from]; i >= 0; i = net.next[i]) out.push(i); return out; }
/** Every way somebody could go on from `at`, `m` metres of each, without the spots in `was`. */
function ahead(net: Net, at: number, was: readonly number[], m: number): number[][] {
  const out: number[][] = [], go = (path: number[], run: number) => { const s = net.spots[path[path.length - 1]], on = run < m ? s.to.filter((t) => !path.includes(t.i) && !was.includes(t.i)) : []; if (!on.length) { if (path.length > 1) out.push(path); return; } for (const t of on) go([...path, t.i], run + t.far); };
  go([at], 0); return out;
}
/** Of those ways, the one that goes most the way (ux, uz). */
const most = (net: Net, ways: number[][], h: Pt) => { const a = net.spots[ways[0]?.[0] ?? 0], cos = (w: number[]) => { const b = net.spots[w[w.length - 1]]; return ((b.x - a.x) * h.x + (b.z - a.z) * h.z) / (gap(a, b) || 1); }; return ways.reduce<number[] | null>((best, w) => (!best || cos(w) > cos(best) + 1e-6 ? w : best), null); };
/** Somebody came along `path` and nothing tells them where to go: straight on, never back. The next `LOOK` metres of it, or null where the street ends. */
const LOOK = 13;
function straightOn(net: Net, path: readonly number[]): number[] | null {
  const at = path[path.length - 1]; let run = 0, j = path.length - 1; while (j > 0 && run < LOOK) { run += gap(net.spots[path[j]], net.spots[path[j - 1]]); j--; }
  const a = net.spots[path[j]], b = net.spots[at]; return most(net, ahead(net, at, path.slice(-12), LOOK), { x: b.x - a.x, z: b.z - a.z });
}

/** `at`: the spot on the net it stands at, `ux, uz` where it points: at what lies `reach` metres on. `sx, sz`: which way the street goes there. `half`: how wide the street is to each side there. */
export type Arrow = Pt & { at: number; ux: number; uz: number; sx: number; sz: number; reach: number; half: number; paved: boolean; /** Somebody who went straight on would miss the way here. */ turn: boolean; /** How many buildings it is for. */ homes: number };
/** How far before a turn an arrow stands, how far apart two are at least, and after how much of nothing there is one more (m). People from at least so many buildings must come by. */
const BEFORE = 9, APART = 44, NOTHING = 62, HOMES = 12;
/** Two more where everybody comes by: before the roadblock on Main Street, and in the middle of the shops. */
const ALWAYS: readonly Pt[] = [{ x: -121.5, z: 147 }, { x: -4, z: 147 }];
/** The way everybody takes from their door, and how many come by each spot. */
export function crowdOf(net: Net, plots: readonly Plot[]) {
  const flow = new Int32Array(net.spots.length), ways = plots.map((q) => wayFrom(net, nearestSpot(net, along(q.sides[q.front], q.door, 1)))).filter((w) => w.length > 1);
  for (const w of ways) for (const i of w) flow[i]++; return { ways, flow };
}
/** Every arrow. `plots`: the buildings the ways start at. */
export function arrowsOf(net: Net, plots: readonly Plot[]): Arrow[] {
  const { ways, flow } = crowdOf(net, plots);
  const out: Arrow[] = [], near = (i: number, m: number) => Math.min(...out.filter((a) => Math.abs(net.far[a.at] - net.far[i]) < m * 1.5).map((a) => gap(a, net.spots[i])), Infinity);
  const put = (i: number, turn: boolean) => {
    const reach = turn ? BEFORE + 9 : 10, way = wayFrom(net, i), s = net.spots[i]; let run = 0, j = 0; while (j < way.length - 1 && run < reach) { run += gap(net.spots[way[j]], net.spots[way[j + 1]]); j++; }
    const b = net.next[way[j]] < 0 ? FIELD_GATE : net.spots[way[j]], L = gap(s, b) || 1, n = net.spots[way[Math.min(1, way.length - 1)]], m = gap(s, n) || 1; out.push({ x: s.x, z: s.z, at: i, ux: (b.x - s.x) / L, uz: (b.z - s.z) / L, sx: (n.x - s.x) / m, sz: (n.z - s.z) / m, reach, half: s.half, paved: s.paved, turn, homes: flow[i] });
  };
  /** Where somebody who comes along `w` misses the way at its `k`th spot: an arrow a little before it. */
  const before = (w: readonly number[], k: number) => { let j = k, run = 0; while (j > 0 && run < BEFORE) { run += gap(net.spots[w[j]], net.spots[w[j - 1]]); j--; } return w[j]; };
  const misses = (w: readonly number[], k: number) => { if (net.spots[w[k]].to.length < 3) return false; const on = straightOn(net, w.slice(0, k + 1)); return !!on && !w.slice(k).includes(on[on.length - 1]) && Math.min(...w.slice(k, k + 12).map((i) => gap(net.spots[i], net.spots[on[on.length - 1]]))) > 4; };
  /** The ways most people came by, the longest first: the others run into them. */
  const long = [...ways].sort((a, b) => net.far[b[0]] - net.far[a[0]]);
  for (const w of long) for (let k = 2; k < w.length - 1; k++) { const i = before(w, k); if (flow[i] >= HOMES && misses(w, k) && !out.some((a) => gap(a, net.spots[i]) < 24)) put(i, true); }
  for (const p of ALWAYS) { const i = nearestSpot(net, p); if (gap(net.spots[i], p) < 8 && flow[i] >= HOMES && !out.some((a) => gap(a, net.spots[i]) < 14)) put(i, false); }
  for (const w of long) { let since = NOTHING * 0.6; for (let k = 1; k < w.length; k++) { since += gap(net.spots[w[k]], net.spots[w[k - 1]]); const last = near(w[k], APART); if (last < APART) { since = last; continue; } if (since > NOTHING && flow[w[k]] >= HOMES && net.spots[w[k]].paved && net.far[w[k]] > 25 && !w.slice(Math.max(0, k - 2), k + 3).some((i) => net.spots[i].deck)) { put(w[k], false); since = 0; } } }
  // and one more wherever somebody who trusts them would still go wrong
  for (let again = true, n = 0; again && n < 20; n++) { again = false; for (const a of [...out]) { const p = follow(net, out, a), k = p.findIndex((i, j) => j > 0 && net.far[i] > net.far[p[j - 1]] + 1); if (k < 1 || net.next[p[p.length - 1]] < 0) continue; const i = before(p, k - 1); if (out.some((b) => b.at === i)) continue; put(i, true); again = true; break; } }
  return out;
}
/** Somebody goes where the arrow `a` points and then along the streets: straight on, and wherever the next arrow says. The spots they come by. It ends at the field, or after `far` metres. */
export function follow(net: Net, arrows: readonly Arrow[], a: Arrow, far = 6000): number[] {
  const told = new Map(arrows.map((b) => [b.at, b])), out = [a.at]; let run = 0;
  while (run < far && net.next[out[out.length - 1]] >= 0) {
    const at = out[out.length - 1], says = told.get(at), on = says ? most(net, ahead(net, at, out.slice(-3, -1), says.reach), { x: says.ux, z: says.uz }) : straightOn(net, out); if (!on) break;
    for (let k = 1; k < on.length; k++) { run += gap(net.spots[on[k - 1]], net.spots[on[k]]); out.push(on[k]); if (told.has(on[k]) || net.next[on[k]] < 0) break; if (!says && net.spots[on[k]].to.length < 3) break; }
  }
  return out;
}
