/**
 * The paper people put up in 2019: printed sheets that said where to go and what to bring, and handmade ones. In clusters where people stood and waited, single ones along the way and beside doors. Where each one hangs. Pure rules, no drawing (`marksView.ts`; the pictures are painted by `tools/assets/marks.py`).
 * No names and no faces one could make out, and nobody looks for a child.
 */
import type { Pt, Road } from '../land/valley/types';
import { luck, town, type Years } from './age';
import type { Canvas, Shaft } from './canvas';
import { OFF, searched, shapeOf, type Mark, type MarkName } from './marks';
import { along, street, type Plot } from './plots';
import type { TradeName } from './trades';

const PRINTED = ['n_where', 'n_bring', 'n_curfew', 'n_water', 'n_bus', 'n_where2', 'n_rag', 'n_rag2', 'n_scrap'] as const, BY_HAND = ['n_him', 'n_her', 'n_dog', 'n_hand'] as const;
/** Where people stood in line, or waited for news. The clinic and the shops with food and medicine first. */
const WAITED: Partial<Record<TradeName, number>> = { market: 5, drugs: 4, bakery: 4, clinic: 4, grocery: 3, cafe: 3, hall: 4 };
/** One sheet of paper: which, and how it hangs. `at`: a number for all its luck. */
const sheet = (pic: MarkName, x: number, z: number, at: string, big = 1): Pick<Mark, 'pic' | 'w' | 'h' | 'turn' | 'paper' | 'curl'> => { const h = (0.38 + 0.08 * luck(x, z, `${at} big`)) * big, c = luck(x, z, `${at} curl`); return { pic, w: h * shapeOf(pic), h, turn: (luck(x, z, `${at} turn`) - 0.5) * 0.24, paper: true, ...(c > 0.35 ? { curl: c } : {}) }; };

/** Up to `n` sheets round the door of a building, on its windows and on bare wall. */
function round(q: Plot, { floor, bare, glass }: Canvas, pics: readonly MarkName[], age: number, reach: number): Mark[] {
  const s = q.sides[q.front], out: Mark[] = [], took: [number, number, number, number][] = [], X = q.p[0].x, Z = q.p[0].z;
  const panes = glass.map((g) => ({ g, u: (g.x - s.a.x) * s.ux + (g.z - s.a.z) * s.uz, out: (g.z - s.a.z) * s.ux - (g.x - s.a.x) * s.uz, y: g.y - floor })).filter(({ g, out, u }) => g.ux * s.ux + g.uz * s.uz > 0.98 && Math.abs(out) < 1 && u > -0.5 && u < s.L + 0.5);
  pics.forEach((pic, i) => {
    const p = sheet(pic, X, Z, `sheet ${i}`), w = p.w + 0.06, h = p.h + 0.06;
    for (let k = 0; k < 40; k++) {
      const l = (about: string) => luck(X + k, Z, `${about} ${i}`), u = q.door + (l('along') - 0.5) * 2 * reach * Math.min(1, 0.35 + k / 24), y = 1.28 + l('up') * 0.42; if (u < w || u > s.L - w || took.some(([a, b, c, d]) => Math.abs(a - u) < (c + w) / 2 && Math.abs(b - y) < (d + h) / 2)) continue;
      const pane = panes.find((v) => u - w / 2 > v.u + 0.03 && u + w / 2 < v.u + v.g.w - 0.03 && y - h / 2 > v.y + 0.03 && y + h / 2 < v.y + v.g.h - 0.03), o = pane ? pane.out : bare.room(q.front, u, w, y - h / 2, y + h / 2, 0, 0.35)?.out; if (o === undefined) continue;
      const at = along(s, u, o + OFF); out.push({ ...p, on: 'wall', x: at.x, y: floor + y, z: at.z, ux: s.ux, uz: s.uz, age, ...(pane?.g.way ? { way: pane.g.way } : {}) }); took.push([u, y, w, h]); return;
    }
  });
  return out;
}
/** `n` of them, none twice. */
function some<T>(all: readonly T[], n: number, x: number, z: number, about: string): T[] { return [...all].map((v, i) => [luck(x, z, `${about} ${i}`), v] as const).sort((a, b) => a[0] - b[0]).slice(0, n).map(([, v]) => v); }

/** On so many of the poles there is something; two that carry paper stand this far apart (m). A pole at a street that nobody came along has none. */
const POLES = 0.42, BETWEEN = 45, BESIDE = 9, /** How deep a pole is in the ground. */ UNDER = 0.8;
/** Every notice in town. `near`: how many people came by a spot (0: nobody), and where they were sent, for the cluster at the last corner. */
export function noticesOf(plots: readonly Plot[], walls: ReadonlyMap<number, Canvas>, poles: readonly Shaft[], years: readonly Years[], trades: ReadonlyMap<number, TradeName | null>, roads: Road[], corner: Pt | null, came: (p: Pt) => number): Mark[] {
  const out: Mark[] = [], X = (q: Plot) => q.p[0].x, Z = (q: Plot) => q.p[0].z, /** The first of them there is none of close by. */ fresh = (all: readonly MarkName[], x: number, z: number) => all.find((n) => !out.some((m) => m.pic === n && Math.hypot(m.x - x, m.z - z) < 70)) ?? all[all.length - 1];
  for (const crowd of [true, false]) for (const [i, c] of walls) {
    const q = plots[i], y = years[i], n = WAITED[trades.get(i)!] ?? 0; if (y.age <= 0 || n > 0 !== crowd) continue;
    if (n) { const by = Math.floor(n / 2), pics = [...some(PRINTED.slice(0, 7), n - by, X(q), Z(q), 'printed'), ...some([...BY_HAND, 'n_gas'] as const, by, X(q), Z(q), 'by hand')]; out.push(...round(q, c, some(pics, pics.length, X(q), Z(q), 'order'), y.age, 3.2)); continue; }
    // one beside a door, more often where a building tells of people
    if (y.fate === 'kept' || luck(X(q), Z(q), 'a note') > (y.fate === 'people' ? 0.7 : q.kind === 'shop' ? 0.3 : 0.12)) continue; const lot = luck(X(q), Z(q), 'which note'), other = some(PRINTED, 3, X(q), Z(q), 'printed');
    const pic = fresh(q.kind === 'shop' ? (lot < 0.4 ? ['n_gas', ...other] : other) : [...(lot < 0.36 ? ['n_sister', 'n_noon'] as const : lot < 0.66 ? ['n_noon', 'n_sister'] as const : lot < 0.78 ? ['n_dog'] as const : []), ...other], X(q), Z(q));
    const p = sheet(pic, X(q), Z(q), 'sheet 0'), v = 1.42, s = q.sides[q.front]; // on the door itself, if no search team wrote on it
    const door = c.leaf && !searched(q, y) ? c.bare.room(q.front, q.door, p.w + 0.04, v - p.h / 2, v + p.h / 2, 0.08) : null; if (door) { const at = along(s, door.u, door.out + OFF); out.push({ ...p, on: 'wall', x: at.x, y: c.floor + v, z: at.z, ux: s.ux, uz: s.uz, age: y.age }); continue; }
    out.push(...round(q, c, [pic], y.age, 1.7));
  }
  const shut = [...out], hung: Pt[] = [];
  for (const s of poles) {
    const [x, , z] = s.a, last = corner && Math.hypot(corner.x - x, corner.z - z) < 40; if (!last && (came({ x, z }) < 8 || luck(x, z, 'paper on it') > POLES) || hung.some((p) => Math.hypot(p.x - x, p.z - z) < (last ? 20 : BETWEEN)) || shut.some((m) => Math.hypot(m.x - x, m.z - z) < BESIDE)) continue;
    const { at } = street({ x, z }, roads), L = Math.hypot(at.x - x, at.z - z) || 1, n = last ? 3 : luck(x, z, 'how many') < 0.55 ? 1 : 2, pics: MarkName[] = [];
    for (const p of some([...PRINTED, ...BY_HAND, ...BY_HAND], 99, x, z, 'pole')) if (pics.length < n && !pics.includes(p) && fresh([p, 'n_scrap'], x, z) === p) pics.push(p); if (!pics.length) continue; hung.push({ x, z });
    // to the street, turned a little towards those who come along it, one over the other
    let y = 1.62 + 0.12 * luck(x, z, 'how high'); const base = Math.atan2(at.z - z, at.x - x) + (luck(x, z, 'side') < 0.5 ? 1 : -1) * (0.35 + 0.6 * luck(x, z, 'how far round')) * Math.min(1, L);
    pics.forEach((pic, i) => {
      const p = sheet(pic, x, z, `sheet ${i}`, 0.84), h = p.h, m = y - h / 2 + 0.1, t = (m + UNDER) / (s.b[1] - s.a[1]), r = s.ra + (s.rb - s.ra) * t, a = base + (i ? (luck(x, z, `round ${i}`) - 0.5) * 1.1 : 0);
      out.push({ ...p, on: 'pole', turn: p.turn * 0.5, x: s.a[0] + (s.b[0] - s.a[0]) * t, y: s.a[1] + (s.b[1] - s.a[1]) * t, z: s.a[2] + (s.b[2] - s.a[2]) * t, ux: Math.sin(a), uz: -Math.cos(a), r: r + 0.006, lx: (s.b[0] - s.a[0]) / (s.b[1] - s.a[1]), lz: (s.b[2] - s.a[2]) / (s.b[1] - s.a[1]), age: town.age }); y -= h + 0.03;
    });
  }
  return out;
}
