/** Draws the houses of `homes.ts`: every box with its own walls, windows and roof, and on them porches, dormers, garages and chimneys, each kind with the windows and the trim people gave it. The parts come from `facade.ts` and `ownParts.ts`. */
import { COVERS, HOUSE_SKINS, look, wallLook } from '../build/skins';
import { mulberry32 } from '../land/util/rng';
import { since } from './age';
import { boardsOver, casing, doorIn, downpipe, meter, quad, rollDoor, shaded, shutter, sides, wallFace, wallLamp, windowIn, type Crew, type Sash, type V, type WindowLook } from './facade';
import { steps, type Site } from './fronts';
import { BACK, UNIT, off, unitAt, unitsAlong, wallOf, type Box, type Door, type Home, type HomeKind, type Porch, type Rect, type Way } from './homes';
import type { Hole } from './inside';
import type { Look } from './kit';
import { letters } from './letters';
import { BASE, Frame, IRON, METAL, room, seen } from './ownParts';
import type { Plot } from './plots';
import { LAND } from './stoops';
import { SOUND, patchesOf, slope, tiredOf, type Tired } from './tired';

const TRIM = look('house_trim', 0.95), BRICK = look('brick', 1, 0.9, 0.82), DARK = look('plain', 0.035, 0.035, 0.037, 0.9), DECK = look('planks', 0.72, 0.62, 0.5);
/** A house's wall, by its number in the table: the nine of the town, and ten more. */
const WALLS: readonly Look[] = [...HOUSE_SKINS.map(([m, p]) => wallLook(m, p)), look('shakes', 1.05), look('shakes', 1.7, 1.75, 1.7), look('cedar', 0.95), look('stucco', 0.85, 0.79, 0.66), look('siding', 0.75, 0.55, 0.42), look('siding', 0.42, 0.5, 0.42), look('block', 0.66, 0.7, 0.66), look('tin', 0.95), look('boards', 0.34, 0.14, 0.1), look('cedar', 0.8), look('seam', 0.74, 0.72, 0.64, 0.6)];
const LOWS = [BRICK, look('stone', 0.9), look('shakes', 1)], EDGES = [TRIM, look('paint', 0.95, 0.88, 0.72), look('paint', 0.36, 0.42, 0.36), look('paint', 0.42, 0.3, 0.22), look('paint', 0.2, 0.15, 0.11), look('paint', 0.55, 0.56, 0.54)];
const PAINTS = [look('door', 0.95), look('paint', 0.1, 0.17, 0.12), look('paint', 0.09, 0.14, 0.24), look('paint', 0.42, 0.11, 0.07), look('paint', 0.75, 0.7, 0.58), look('panel', 1.1), look('paint', 0.5, 0.33, 0.1)];

/** The windows of each kind: how wide and from where to where on its floor, how far apart, and how they open. `big`: the one of the living room. `up`: the ones upstairs. */
type Panes_ = { w: number; y0: number; y1: number; every: number; sash: Sash; up?: { w: number; y0: number; y1: number }; big?: { w: number; y0: number; y1: number; across: number }; shutters?: true; pair?: true; round: WindowLook['round'] };
const S = (across: number, up: number, slides: Sash['slides']): Sash => ({ across, up, slides });
const KINDS: Record<Exclude<HomeKind, 'storage' | 'strip' | 'station'>, Panes_> = {
  farmhouse: { w: 0.86, y0: 0.62, y1: 2.12, every: 2.5, sash: S(2, 2, 'up'), up: { w: 0.8, y0: 0.66, y1: 1.98 }, round: 'boards' },
  plain: { w: 0.9, y0: 0.68, y1: 2.1, every: 2.45, sash: S(2, 1, 'up'), up: { w: 0.84, y0: 0.72, y1: 2 }, shutters: true, round: 'boards' },
  cottage: { w: 0.84, y0: 0.82, y1: 2.05, every: 2.9, sash: S(1, 1, 'up'), shutters: true, round: 'boards' },
  bungalow: { w: 0.78, y0: 0.8, y1: 2.08, every: 3.1, sash: S(3, 1, 'up'), pair: true, round: 'boards' },
  ranch: { w: 1.45, y0: 1.05, y1: 2.05, every: 3.4, sash: S(1, 1, 'side'), big: { w: 2.5, y0: 0.55, y1: 2.05, across: 1 }, round: 'none' },
  split: { w: 1.35, y0: 0.95, y1: 2.02, every: 3.2, sash: S(1, 1, 'side'), up: { w: 1.6, y0: 0.9, y1: 2 }, big: { w: 2.1, y0: 0.6, y1: 2.02, across: 1 }, round: 'none' },
  duplex: { w: 1.1, y0: 0.9, y1: 2.05, every: 2.8, sash: S(1, 1, 'up'), up: { w: 1.1, y0: 0.9, y1: 2 }, round: 'boards' },
  mobile: { w: 1, y0: 1.05, y1: 1.85, every: 3, sash: S(1, 1, 'side'), round: 'none' },
  cabin: { w: 0.72, y0: 0.95, y1: 1.85, every: 2.9, sash: S(2, 1, null), up: { w: 0.7, y0: 0.95, y1: 1.8 }, round: 'boards' },
  workshop: { w: 0.95, y0: 1.35, y1: 2.05, every: 5.5, sash: S(3, 2, null), round: 'none' },
};
const WAYS: readonly Way[] = ['n', 'e', 's', 'w'];
/** From the left end of a wall to its right one, seen from outside. */
const ends = ([x0, x1, z0, z1]: Rect, side: Way): [[number, number], [number, number]] => (side === 's' ? [[x0, z1], [x1, z1]] : side === 'e' ? [[x1, z1], [x1, z0]] : side === 'n' ? [[x1, z0], [x0, z0]] : [[x0, z0], [x0, z1]]);
/** How far from its left end a spot is that lies `v` along it. */
const along = (r: Rect, side: Way, v: number) => { const { a, b } = wallOf(r, side); return side === 's' || side === 'w' ? v - a : b - v; };
const covers = (b: Box): Rect => b.roof ?? b.at, flat = (r: Box['ridge']) => r === 'x' || r === 'z';
/** Which stretch of a wall another box stands against. */
function against(r: Rect, side: Way, o: Rect): [number, number] | null { const w = wallOf(r, side), a = Math.max(w.a, side === 'n' || side === 's' ? o[0] : o[2]), b = Math.min(w.b, side === 'n' || side === 's' ? o[1] : o[3]); if (b - a < 0.05) return null; const [x, z] = off(r, side, (a + b) / 2, 0.06); if (!(x > o[0] && x < o[1] && z > o[2] && z < o[3])) return null; const p = along(r, side, a), q = along(r, side, b); return p < q ? [p, q] : [q, p]; }

type Made = { h: Home; f: Frame; c: Crew; q: Plot; rnd: () => number; wall: Look; low: Look | null; cover: Look; edge: Look; paint: Look; gable: Look; win: WindowLook; kind: Panes_; tired: Tired; age: number; site: Site };

/** A roof over one box: two slopes, or one. It runs on under the roof it leans against, and hangs over everywhere else. */
function lid(m: Made, b: Box, main: boolean) {
  const { h, f, c, cover, edge } = m, { shell, trim } = c, r = covers(b), under = shaded(edge, 0.6), low = m.h.kind === 'workshop' || m.h.kind === 'mobile', hang = low ? 0.18 : 0.42, tired = main ? m.tired : SOUND, seed = m.q.seed + (main ? 0 : 7), lift = low ? 0.06 : 0.14;
  if (flat(b.ridge)) {
    const x = b.ridge === 'x', half = (x ? r[3] - r[2] : r[1] - r[0]) / 2, L = (x ? r[1] - r[0] : r[3] - r[2]) / 2, mid: [number, number] = [(r[0] + r[1]) / 2, (r[2] + r[3]) / 2], rise = (b.peak - b.top) / half;
    /** How far it runs on at each end: into the slope of a roof it meets, not at all at a wall, a little over a gable. */
    const end = (side: Way): { by: number; free: boolean } => { for (const o of h.boxes) { if (o === b) continue; const g = against(r, side, covers(o)); if (!g || g[1] - g[0] < half * 1.2) continue; if (o.top >= b.peak - 0.1) return { by: 0, free: false }; if (flat(o.ridge) && o.ridge !== b.ridge) { const w = covers(o), deep = (o.ridge === 'x' ? w[3] - w[2] : w[1] - w[0]) / 2; return { by: Math.min(deep, ((b.peak - o.top) / (o.peak - o.top)) * deep + 0.25) - Math.abs(wallOf(r, side).at - wallOf(w, BACK[side]).at), free: false }; } if (o.peak >= b.peak) return { by: 0, free: false }; } return { by: hang, free: true }; };
    const [e0, e1] = x ? [end('w'), end('e')] : [end('n'), end('s')], a = -L - e0.by, z = L + e1.by, out = half + hang, y = b.top - rise * hang, T = b.peak;
    f.home(); for (const k of [shell, trim]) k.at(mid[0], m.q.floor, mid[1], x ? Math.PI / 2 : 0);
    const sag = tired.sag, drop = (t: number) => sag * Math.sin(Math.PI * t), up = Math.hypot(out, T - y);
    for (const [i, s] of [-1, 1].entries()) {
      slope(shell, [[s * out, y, a], [s * out, y, z], [0, T, z], [0, T, a]], cover, under, lift, drop, main ? patchesOf(m.q, tired, i, 2, z - a, up) : [], seed + i);
      shell.beam([s * out, y + lift / 2 - 0.02, a], [s * out, y + lift / 2 - 0.02, z], 0.04, lift + 0.08, edge);
      for (const [e, at] of [[e0, a], [e1, z]] as const) if (e.free) shell.beam([s * out, y + lift / 2, at], [0, T + lift / 2, at], 0.045, lift + 0.1, edge);
      // gutters: some hang by one end, some are gone
      const lot = m.h.kind === 'strip' || m.h.kind === 'station' ? 1 : m.rnd(); if (!low && lot > 0.07 * since(m.age, 0.2)) { const g = s * (out + 0.06), lo = y + lift - 0.06; if (lot < 0.17 * since(m.age, 0.2)) { const cut = a + (z - a) * (0.45 + 0.3 * m.rnd()); trim.beam([g, lo, a], [g, lo, cut], 0.1, 0.09, METAL).beam([g, lo - 0.02, cut + 0.05], [g + s * 0.12, lo - 1.1 - m.rnd() * 0.5, z - 0.3], 0.1, 0.09, METAL); } else trim.beam([g, lo, a], [g, lo, z], 0.1, 0.09, METAL); }
    }
    if (sag < 0.02) shell.beam([0, T + lift, a], [0, T + lift, z], 0.24, 0.05, shaded(cover, 0.85));
  } else {
    const s = b.ridge as Way, lean = h.boxes.some((o) => o !== b && against(r, s, o.at)), w = wallOf(r, s), deep = s === 'n' || s === 's' ? r[3] - r[2] : r[1] - r[0], rise = (b.peak - b.top) / deep, back = lean ? 0 : hang, A = w.a - hang, B = w.b + hang;
    const p = (v: number, d: number): V => { const [x, z] = off(r, s, v, -d); return [x, b.peak - rise * d, z]; };
    f.home(); slope(shell, [p(A, deep + hang), p(B, deep + hang), p(B, -back), p(A, -back)], cover, under, lift, () => 0, [], seed);
    const e = [p(A, deep + hang), p(B, deep + hang), p(B, -back), p(A, -back)].map(([x, y, z]): V => [x, y + lift / 2, z]); for (const [i, j] of [[0, 1], [1, 2], [0, 3], ...(lean ? [] : [[2, 3]])]) shell.beam(e[i], e[j], 0.045, lift + 0.08, edge);
  }
}
/** What closes the wall under a roof: the gables, or the side of a single slope. */
function under(m: Made, b: Box) {
  const { f, c } = m, r = covers(b), l = b === m.h.boxes[0] || b.floors > 1 ? m.gable : m.wall; f.home();
  const put = (p: V[], side: Way) => { const n: V = side === 'n' ? [0, 0, -1] : side === 's' ? [0, 0, 1] : side === 'w' ? [-1, 0, 0] : [1, 0, 0]; c.shell.face(seen(p, n), l, undefined, n, side === 'n' || side === 's' ? [1, 0, 0] : [0, 0, 1]); };
  if (flat(b.ridge)) for (const side of b.ridge === 'x' ? (['w', 'e'] as const) : (['n', 's'] as const)) { const { a, b: e } = wallOf(r, side), y = (v: number, h: number): V => { const [x, z] = off(r, side, v, 0); return [x, h, z]; }; put([y(a, b.top), y(e, b.top), y((a + e) / 2, b.peak)], side); }
  else for (const side of WAYS) { if (side === b.ridge || side === BACK[b.ridge as Way]) continue; const { a, b: e } = wallOf(r, side), y = (v: number, h: number): V => { const [x, z] = off(r, side, v, 0); return [x, h, z]; }, first = b.ridge === 'n' || b.ridge === 'w'; put([y(a, b.top), y(e, b.top), y(first ? a : e, b.peak)], side); }
}

/** All the walls of one box, with what is in them. */
function wallsOf(m: Made, i: number) {
  const { h, f, c, q, wall, low, edge, win, kind, rnd } = m, { shell, trim } = c, b = h.boxes[i], tall = b.top / b.floors, plain = h.kind === 'workshop' || h.kind === 'mobile', wide = (v: Look) => v.layer === 'block' || v.layer === 'stucco' || plain;
  for (const side of WAYS) {
    const [p0, p1] = ends(b.at, side), top = b.ridge === side ? b.peak : b.top, L = f.wall(p0, p1, top), near = h.boxes.flatMap((o) => { if (o === b) return []; const g = against(b.at, side, o.at); return g ? [{ from: g[0], to: g[1], y: o.ridge === BACK[side] || flat(o.ridge) ? o.peak : o.top }] : []; });
    if (near.some((o) => o.from < 0.06 && o.to > L - 0.06 && o.y >= top - 0.05)) continue; // all of it is inside
    const mine = h.doors.filter((d) => d.box === i && d.side === side), porches = (h.porches ?? []).filter((p) => BACK[p.on] === side && against(b.at, side, p.at)), at = (v: number) => along(b.at, side, v);
    const doors = mine.map((d): { d: Door; o: Hole } => { const u = at(d.at), w = d.wide ?? (d.kind === 'glass' && h.kind !== 'mobile' ? 1.7 : 0.94); return { d, o: { from: u - w / 2, to: u + w / 2, y0: d.wide ? 0.02 - h.up : 0, y1: d.wide ? (d.high ?? 2.2) - h.up * 0.5 : 2.08 } }; });
    const wins: { o: Hole; look: WindowLook; up: boolean }[] = [], front = h.doors[0].side === side && h.doors[0].box === i;
    for (const [j, way, n, v, w = (n && kind.up ? kind.up : kind).w] of h.panes ?? []) if (j === i && way === side) { const s = n && kind.up ? { ...kind, ...kind.up } : kind, x = at(v); wins.push({ o: { from: x - w / 2, to: x + w / 2, y0: n * tall + s.y0, y1: n * tall + s.y1 }, look: { ...win, sash: w > 1.3 ? S(1, 1, 'side') : s.sash }, up: n > 0 }); }
    if (!h.panes) for (let n = 0; n < b.floors; n++) {
      const y = n * tall, s = n && kind.up ? { ...kind, ...kind.up } : kind, taken = [...(n ? [] : doors.map(({ o }) => [o.from - 0.45, o.to + 0.45])), ...near.filter((o) => n === 0).map((o) => [o.from - 0.25, o.to + 0.25])].sort((u, v) => u[0] - v[0]), free: [number, number][] = []; let from = 0.45; for (const [u, v] of taken) { if (u > from) free.push([from, Math.min(u, L - 0.45)]); from = Math.max(from, v); } if (from < L - 0.45) free.push([from, L - 0.45]);
      for (const [u, v] of free) {
        const M = v - u; if (M < s.w + 0.2) continue;
        if (!n && front && s.big && M > s.big.w + 0.5) { const x = (u + v) / 2; wins.push({ o: { from: x - s.big.w / 2, to: x + s.big.w / 2, y0: s.big.y0, y1: s.big.y1 }, look: { ...win, sash: S(s.big.across, 1, 'side') }, up: false }); continue; }
        const count = Math.max(1, Math.round(M / s.every)); for (let k = 0; k < count; k++) {
          const x = u + ((k + 0.5) * M) / count, lot = rnd(); if (!front && !n && lot < 0.16) continue; const bath = !front && lot > 0.88, w = bath ? 0.58 : s.w, lo = bath ? 1.35 : s.y0, set = s.pair && !bath && M / count > 2.1 ? [-0.46, 0.46] : [0];
          for (const e of set) { let y0 = y + lo; const y1 = y + s.y1, over = Math.max(-1, ...near.filter((o) => x + w > o.from && x - w < o.to).map((o) => o.y), ...(n ? porches.map((p) => p.high + 0.1) : [])); y0 = Math.max(y0, over + 0.28); if (y1 - y0 < 0.55 || y1 > top - 0.12) continue; wins.push({ o: { from: x + e - w / 2, to: x + e + w / 2, y0, y1 }, look: { ...win, sash: bath ? S(1, 1, 'up') : s.sash }, up: n > 0 }); }
        }
      }
    }
    const holes = [...doors.map((v) => v.o), ...wins.map((v) => v.o)], skirt = low && !plain ? (h.kind === 'split' ? 1 : 0.84) : 0, bottom = Math.min(-0.12, -h.up);
    f.foot(L, h.kind === 'mobile' ? look('tin', 0.8) : h.kind === 'cabin' ? LOWS[1] : BASE, -0.12, h.kind === 'mobile' ? 0 : 0.02);
    if (h.doors.some((d) => d.wide && d.box === i && d.side === side)) { const g = doors.filter((v) => v.d.wide).map((v) => v.o); wallFace(shell, L, bottom, -0.12, g, BASE, 0.022); }
    /** Floor by floor: a window may stand over a door. */ const face = (from: number) => { for (let n = 0; n < b.floors; n++) wallFace(shell, L, n ? n * tall : from, n === b.floors - 1 ? top : (n + 1) * tall, holes.filter((o) => Math.min(b.floors - 1, Math.floor(Math.max(0, (o.y0 + o.y1) / 2) / tall)) === n), wall); };
    if (skirt) { wallFace(shell, L, -0.12, skirt, holes.filter((o) => o.y0 < skirt), low!, 0.03); face(skirt); let u = 0; for (const o of doors.map((v) => v.o).sort((p, s) => p.from - s.from)) { if (o.from - 0.12 > u) trim.slab(u, o.from - 0.12, skirt - 0.02, skirt + 0.05, 0, 0.06, edge); u = o.to + 0.12; } if (L > u) trim.slab(u, L, skirt - 0.02, skirt + 0.05, 0, 0.06, edge); } else face(-0.12);
    if (!wide(wall)) { for (const u of [0, L - 0.12]) shell.slab(u, u + 0.12, -0.12, top, 0, 0.035, edge); trim.slab(0, L, top - 0.2, top, 0, 0.03, edge); } else if (h.kind === 'mobile') trim.slab(0, L, 1.0, 1.06, 0, 0.012, shaded(edge, 0.8)).slab(0, L, top - 0.08, top, 0, 0.03, METAL);
    for (const { o, look: l, up } of wins) {
      const x = (o.from + o.to) / 2, lot = rnd(), age = since(m.age, 0.1), nailed = h.shut ? (rnd() < 0.35 ? 2 : 1) : lot < 0.13 * age ? 1 + Math.floor(rnd() * 1.5) : 0;
      windowIn(c, o, l, room(Math.max(0.15, x - 1.9), Math.min(L - 0.15, x + 1.9), Math.max(0, o.y0 - 0.9), 2.4, 3.6, h.kind === 'workshop' ? 'work' : 'home', Math.floor(rnd() * 1023)), nailed, rnd);
      if (kind.shutters && o.to - o.from < 1 && o.y1 - o.y0 > 1 && (front || up)) for (const [u, v] of [[o.from - 0.46, o.from - 0.12], [o.to + 0.12, o.to + 0.46]]) if (u > 0.14 && v < L - 0.14 && rnd() > 0.1 * age) shutter(c, u, v, o, PAINTS[h.dress.paint], 0);
    }
    for (const { d, o } of doors) {
      const first = d === h.doors[0], paint = first ? m.paint : shaded(PAINTS[(h.dress.paint + 1 + mine.indexOf(d)) % PAINTS.length], 0.9); casing(trim, o, 0.11, 0.035, edge);
      if (d.wide) { if (h.kind === 'workshop') { const half = d.wide / 2, l = shaded(look('planks', 0.7, 0.62, 0.54), 0.9); for (const u of [o.from, o.from + half]) { quad(shell, u + 0.02, u + half - 0.02, o.y0, o.y1, 0.03, l); trim.beam([u + 0.1, o.y0 + 0.12, 0.05], [u + half - 0.1, o.y1 - 0.12, 0.05], 0.03, 0.12, edge).slab(u + 0.03, u + half - 0.03, o.y0 + 0.05, o.y0 + 0.19, 0.03, 0.065, edge).slab(u + 0.03, u + half - 0.03, o.y1 - 0.2, o.y1 - 0.06, 0.03, 0.065, edge); } } else rollDoor(c, o, shaded(TRIM, 0.9), edge, 0.12, rnd() < 0.4); continue; }
      doorIn(c, o, d.kind ?? 'panels', paint, d.kind === 'glass' ? METAL : win.frame, room(Math.max(0.2, o.from - 1), Math.min(L - 0.2, o.to + 1), 0, 2.4, 4.5, 'home', Math.floor(rnd() * 1023)), 0.1, 0.035, d.kind === 'glass' && o.to - o.from > 1.5);
      if (d.shut) boardsOver(trim, { ...o, y0: 0.25, y1: 1.95 }, rnd); const porch = porches.some((p) => d.at > wallOf(p.at, side).a && d.at < wallOf(p.at, side).b), x = (o.from + o.to) / 2;
      if (d.hood) hood(m, d.hood, x); if (!d.shut && (porch || d.hood || rnd() < 0.5)) wallLamp(c, o.to + 0.3 > L - 0.1 ? o.from - 0.3 : o.to + 0.3, 1.72); if (first) trim.slab(o.from - 0.42, o.from - 0.18, 1.45, 1.57, 0, 0.02, IRON);
      if (!porch) { const [u, v] = spot(m, b.at, side, d.at, 0.6), drop = q.floor - m.site.groundAt(u, v); if (drop > 0.08) steps(c, x, d.kind === 'glass' ? 2 : 1.5, drop, 0, drop > 0.5); }
    }
    if (i === 0 && side === BACK[h.doors[0].side] && !near.length && L > 4) meter(c, L - 0.7, 1.15, b.top); if (!plain && flat(b.ridge) && (b.ridge === 'x') === (side === 'n' || side === 's') && !near.length && rnd() > 0.2) { const [u, v] = spot(m, b.at, side, wallOf(b.at, side).a + 0.3, 0.2); downpipe(c, along(b.at, side, wallOf(b.at, side).a + 0.26), m.site.groundAt(u, v) - q.floor, b.top, METAL); }
  }
}
/** A spot beside a wall, in the world. */
const spot = ({ h }: Made, r: Rect, side: Way, v: number, out: number): [number, number] => { const [x, z] = off(r, side, v, out), c = Math.cos(h.yaw), s = Math.sin(h.yaw); return [h.x + x * c + z * s, h.z - x * s + z * c]; };
/** A small roof over a door, in the wall's own frame. */
function hood({ c, cover, edge }: Made, kind: 'gable' | 'shed', x: number) {
  const { shell, trim } = c, top = shell.top, y = 2.32, o = 0.95, w = 0.85; shell.top = trim.top = null; const dark = shaded(edge, 0.6);
  if (kind === 'shed') { const p: V[] = [[x - w, y, o], [x + w, y, o], [x + w, y + 0.42, 0], [x - w, y + 0.42, 0]]; shell.face(p, cover).face([...p].reverse().map(([a, b, d]): V => [a, b - 0.06, d]), dark); trim.beam([x - w, y - 0.03, o], [x + w, y - 0.03, o], 0.05, 0.14, edge); for (const s of [-1, 1]) trim.beam([x + s * w, y - 0.03, o], [x + s * w, y + 0.39, 0], 0.04, 0.12, edge); }
  else { const r = y + 0.5; for (const s of [-1, 1]) { const p: V[] = [[x + s * w, y, o], [x + s * w, y, 0], [x, r, 0], [x, r, o]]; shell.face(seen(p, [s, 1.5, 0]), cover, undefined, undefined, [0, 0, 1]).face(seen(p.map(([a, b, d]): V => [a, b - 0.06, d]), [-s, -1.5, 0]), dark); trim.beam([x + s * w, y - 0.03, o], [x, r - 0.03, o], 0.05, 0.13, edge).beam([x + s * w, y - 0.03, 0], [x + s * w, y - 0.03, o], 0.06, 0.1, edge); } shell.face([[x - w, y - 0.02, o - 0.06], [x + w, y - 0.02, o - 0.06], [x, r - 0.04, o - 0.06]], edge); }
  for (const s of [-1, 1]) trim.beam([x + s * (w - 0.1), y - 0.75, 0.04], [x + s * (w - 0.1), y - 0.06, o - 0.12], 0.07, 0.07, edge).beam([x + s * (w - 0.1), y - 0.1, 0], [x + s * (w - 0.1), y - 0.1, o], 0.07, 0.07, edge); shell.top = trim.top = top;
}
/** A porch: boards on posts, a railing with what the years left of it, and its roof. */
function porch(m: Made, p: Porch) {
  const { f, c, edge, cover, q, rnd, h } = m, { shell, trim } = c, r = p.at, out = BACK[p.on], deep = out === 'n' || out === 's' ? r[3] - r[2] : r[1] - r[0], [x0, x1, z0, z1] = r, low = Math.min(...[[x0, z0], [x1, z0], [x1, z1], [x0, z1]].map(([x, z]) => { const k = Math.cos(h.yaw), s = Math.sin(h.yaw); return m.site.groundAt(h.x + x * k + z * s, h.z - x * s + z * k); })) - q.floor - 0.3;
  const wood = shaded(DECK, 0.85 + 0.2 * rnd()), post = p.stout ? 0.24 : h.kind === 'cabin' ? 0.17 : 0.12, pole = h.kind === 'cabin' ? look('cedar', 0.75) : edge, top = (v: number) => p.high - ((p.high - p.low) * v) / deep;
  f.home(); shell.box((x0 + x1) / 2, -0.16, (z0 + z1) / 2, x1 - x0, 0.15, z1 - z0, wood); for (const side of WAYS) if (side !== p.on) { const L = f.wall(...ends(r, side), null); quad(shell, 0, L, low, -0.16, -0.06, shaded(wood, 0.5)); trim.slab(0, L, -0.2, 0, 0, 0.03, edge); } f.home();
  // where the posts go: along the outer edge, and back along the sides
  const { a, b } = wallOf(r, out), n = Math.max(1, Math.round((b - a) / (p.stout ? 3.3 : 2.5))), gate = p.step, stand = Array.from({ length: n + 1 }, (_, i) => a + post / 2 + 0.04 + ((b - a - post - 0.08) * i) / n).map((v) => (p.steps === out && Math.abs(v - gate) < 0.95 && n > 1 ? gate + (v < gate ? -0.95 : 0.95) : v));
  const roofed = p.roof !== 'none' || p.stout; if (roofed) for (const v of stand) { const [x, z] = off(r, out, v, -post / 2 - 0.05), y = p.roof === 'none' ? m.h.boxes[0].top - 0.1 : p.low - 0.16; if (p.stout) { shell.box(x, low, z, 0.5, 0.9 - low, 0.5, BRICK).box(x, 0.9, z, 0.56, 0.07, 0.56, BASE).beam([x, 0.97, z], [x, y, z], 0.3, 0.3, edge); } else { shell.beam([x, low, z], [x, y, z], post, post, pole, [0, 0, 1]); trim.box(x, y - 0.1, z, post + 0.07, 0.1, post + 0.07, pole); } }
  if (roofed) { const [u, v] = [off(r, out, a, -post / 2 - 0.05), off(r, out, b, -post / 2 - 0.05)], y = (p.roof === 'none' ? m.h.boxes[0].top : p.low) - 0.1; shell.beam([u[0], y, u[1]], [v[0], y, v[1]], 0.12, 0.2, pole); }
  // the railing
  if (p.rail !== false) for (const side of WAYS) {
    if (side === p.on) continue; const w = wallOf(r, side), run = side === out ? [...stand.map((v, i) => [v, stand[i + 1]] as const)].slice(0, -1) : [[w.a + 0.06, w.b - 0.06] as const];
    for (const [u, v] of run) { if (v === undefined || (side === p.steps && p.step > u - 0.2 && p.step < v + 0.2 && v - u < 2.4)) continue; const parts: [number, number][] = side === p.steps && p.step > u && p.step < v ? [[u, p.step - 0.85], [p.step + 0.85, v]] : [[u, v]]; for (const [s, e] of parts) { if (e - s < 0.35 || rnd() < 0.14 * since(m.age, 0.1)) continue; const A = off(r, side, s, -0.1), B = off(r, side, e, -0.1); trim.beam([A[0], 0.88, A[1]], [B[0], 0.88, B[1]], 0.08, 0.05, edge).beam([A[0], 0.14, A[1]], [B[0], 0.14, B[1]], 0.05, 0.05, edge); const k = Math.round((e - s) / 0.16); for (let i = 1; i < k; i++) { if (rnd() < 0.12 * since(m.age, 0.1)) continue; const [x, z] = off(r, side, s + ((e - s) * i) / k, -0.1); trim.post(x, 0.14, z, 0.035, 0.74, edge); } } }
  }
  const at = (v: number, d: number, y: number): V => { const [x, z] = off(r, p.on, v, -d); return [x, y, z]; }, [A, B] = [a - 0.2, b + 0.2], dark = shaded(edge, 0.6);
  if (p.roof === 'shed' || p.roof === 'flat') { const e = deep + 0.28, s: [V, V, V, V] = [at(A, e, top(e)), at(B, e, top(e)), at(B, 0, p.high), at(A, 0, p.high)]; slope(shell, s, p.roof === 'flat' ? look('tin', 0.85) : cover, dark, 0.08, () => 0, [], q.seed + 3); const l = s.map(([x, y, z]): V => [x, y + 0.02, z]); for (const [i, j] of [[0, 1], [0, 3], [1, 2]]) shell.beam(l[i], l[j], 0.045, 0.16, edge); }
  else if (p.roof === 'gable') { const mid = (a + b) / 2, peak = p.low + 0.95, e = deep + 0.25; for (const [s, v] of [[A, 0], [B, 1]] as const) { const l: [V, V, V, V] = [at(s, e, p.low - 0.08), at(s, 0, p.low - 0.08), at(mid, 0, peak), at(mid, e, peak)]; slope(shell, l, cover, dark, 0.09, () => 0, [], q.seed + 4 + v); shell.beam([l[0][0], l[0][1] + 0.04, l[0][2]], [l[3][0], l[3][1] + 0.04, l[3][2]], 0.05, 0.18, edge).beam([l[0][0], l[0][1] + 0.03, l[0][2]], [l[1][0], l[1][1] + 0.03, l[1][2]], 0.05, 0.14, edge); } shell.face(seen([at(a, deep, p.low - 0.02), at(b, deep, p.low - 0.02), at(mid, deep, peak - 0.05)], (() => { const [x, z] = off([0, 0, 0, 0], out, 0, 1); return [x, 0, z] as V; })()), m.gable); }
  // up and down: the boards themselves, and the steps before them
  const L = f.wall(...ends(r, out), null), P = shell.spot(L / 2, 0, 0), Q = shell.spot(L / 2, 0, -1), nx = P.x - Q.x, nz = P.z - Q.z; c.stoops?.push({ x: P.x - nx * deep, z: P.z - nz * deep, nx, nz, y: q.floor + 0.02, w: L, drop: 0.3, n: 1, from: deep - LAND, rail: false });
  f.wall(...ends(r, p.steps), null); const [u, v] = spot(m, r, p.steps, p.step, 0.5), drop = q.floor - m.site.groundAt(u, v); if (drop > 0.08) steps(c, along(r, p.steps, p.step), 1.5, drop, 0.3 - LAND, drop > 0.7); f.home();
}
/** A window with a small roof of its own, on a slope of the main roof. */
function dormer(m: Made, side: Way, at: number, wide: number, text?: string) {
  const { h, f, c, cover, edge, win, rnd } = m, { shell } = c, b = h.boxes[0], r = covers(b), deep = (side === 'n' || side === 's' ? r[3] - r[2] : r[1] - r[0]) / 2, rise = (b.peak - b.top) / deep, d0 = text ? -0.1 : 1, y0 = b.top + rise * Math.max(0, d0), y1 = y0 + (text ? 1.5 : 1.25), y2 = y1 + wide * (text ? 0.2 : 0.3), w = wide / 2, lay = 0.14;
  const inner = [side === 'w' ? r[0] + d0 : r[0], side === 'e' ? r[1] - d0 : r[1], side === 'n' ? r[2] + d0 : r[2], side === 's' ? r[3] - d0 : r[3]] as const; f.wall(...ends(inner, side), null); const x = along(r, side, at), back = (y: number) => -((y - b.top) / rise - d0);
  const o: Hole = { from: x - w + 0.45, to: x + w - 0.45, y0: y0 + 0.3, y1: y1 - 0.14 }; shell.face([[x - w, y0 - 0.1, 0], [x + w, y0 - 0.1, 0], [x + w, y0 + 0.3, 0], [x - w, y0 + 0.3, 0]], m.gable); if (text) quad(shell, x - w, x + w, y0 + 0.3, y1, 0, m.gable); else { quad(shell, x - w, o.from, y0 + 0.3, y1, 0, m.gable); quad(shell, o.to, x + w, y0 + 0.3, y1, 0, m.gable); quad(shell, o.from, o.to, o.y1, y1, 0, m.gable); windowIn(c, o, { ...win, sash: S(4, 1, 'side') }, room(o.from, o.to, y0, 1.9, 2.2, 'home', Math.floor(rnd() * 1023)), h.shut ? 1 : 0, rnd); }
  shell.face([[x - w, y1, 0], [x + w, y1, 0], [x, y2, 0]], m.gable);
  for (const s of [-1, 1]) { shell.face(seen([[x + s * w, y0 - 0.1, 0], [x + s * w, y1, 0], [x + s * w, y1, back(y1)]], [s, 0, 0]), m.gable); const e = x + s * (w + 0.22), yl = y1 - ((y2 - y1) / w) * 0.22; slope(shell, [[e, yl, 0.3], [e, yl, back(yl) - 0.2], [x, y2, back(y2) - 0.2], [x, y2, 0.3]], cover, shaded(edge, 0.6), lay * 0.6, () => 0, [], m.q.seed + 9 + s); shell.beam([e, yl + 0.04, 0.3], [x, y2 + 0.04, 0.3], 0.045, 0.17, edge); }
  if (text) { shell.slab(x - w + 0.5, x + w - 0.5, y0 + 0.42, y0 + 1.22, 0, 0.07, look('paint', 0.1, 0.17, 0.12)); letters(c.trim, text, x, y0 + 0.58, 0.48, 0.085, look('paint', 0.9, 0.85, 0.7)); } f.home();
}
function chimney({ h, f, c, q, rnd }: Made, [x, z]: readonly [number, number]) {
  const b = h.boxes[0].at, { shell } = c, within = x > b[0] && x < b[1] && z > b[2] && z < b[3], top = Math.max(...h.boxes.map((o) => o.peak)) + 0.55, from = within ? h.boxes[0].top : q.low - q.floor, l = h.kind === 'cabin' ? LOWS[1] : shaded(BRICK, 0.85 + rnd() * 0.25), [w, d] = within ? [0.62, 0.62] : h.boxes[0].ridge === 'x' ? [0.62, 1.15] : [0.62, 1.15]; f.home();
  if (!within) shell.box(x, from, z, w, 2.2 - from, d + 0.5, l).box(x, 2.2, z, w, top - 2.2, d, l); else shell.box(x, from, z, w, top - from, d, l); shell.box(x, top, z, w + 0.14, 0.1, d + 0.14, BASE); c.trim.box(x, top + 0.1, z, 0.26, 0.3, 0.26, look('plain', 0.3, 0.14, 0.08, 0.9));
}

/** The long buildings of the self storage: one door of sheet metal beside the other. A few stand open. */
function storage(m: Made) {
  const { h, f, c, wall, rnd } = m, { shell, trim } = c, b = h.boxes[0], long: readonly Way[] = b.ridge === 'x' ? ['n', 's'] : ['w', 'e'], tone = [look('shutter', 0.62, 0.25, 0.1), look('shutter', 0.16, 0.3, 0.42), look('shutter', 0.2, 0.34, 0.24)][h.n % 3], tall = b.top > 3.5 ? 3 : UNIT.tall, post = look('seam', 0.5, 0.49, 0.45, 0.6);
  for (const side of WAYS) {
    const L = f.wall(...ends(b.at, side), b.top), w = wallOf(b.at, side), doors = long.includes(side) ? unitsAlong(w.a, w.b) : [], open = (h.units ?? []).filter((u) => u.side === side).map((u) => unitAt(w.a, w.b, u.at)), hole = (v: number): Hole => { const u = along(b.at, side, v); return { from: u - UNIT.door / 2, to: u + UNIT.door / 2, y0: 0, y1: tall }; };
    f.foot(L, BASE, 0, 0.02); wallFace(shell, L, 0, b.top, doors.map(hole), wall); for (const u of [0, L - 0.16]) shell.slab(u, u + 0.16, 0, b.top, 0, 0.03, post);
    for (const v of doors) {
      const o = hole(v), lot = rnd(), rust = shaded(tone, 0.72 + 0.4 * rnd()), isOpen = open.includes(v), ajar = isOpen ? tall - 0.28 : lot < 0.07 ? 0.25 + lot * 6 : 0, x = (o.from + o.to) / 2;
      sides(trim, o, 0, -0.08, post, null); if (ajar < tall - 0.4) quad(shell, o.from, o.to, ajar, tall, -0.07, rust); else trim.slab(o.from, o.to, tall - 0.26, tall, -0.3, -0.06, rust); // rolled up under its box
      if (ajar) { trim.slab(o.from, o.to, ajar, ajar + 0.06, -0.09, -0.05, IRON); }
      if (ajar || isOpen) { const k = shell, dark = look('tin', 0.3), D = isOpen ? UNIT.deep : 1, top = tall + 0.1; k.face([[o.from, 0, -D], [o.to, 0, -D], [o.to, top, -D], [o.from, top, -D]], dark).face([[o.from, 0, 0], [o.from, 0, -D], [o.from, top, -D], [o.from, top, 0]], dark).face([[o.to, 0, -D], [o.to, 0, 0], [o.to, top, 0], [o.to, top, -D]], dark).face([[o.from, top, -D], [o.to, top, -D], [o.to, top, 0], [o.from, top, 0]], DARK).face([[o.from, 0.012, 0], [o.to, 0.012, 0], [o.to, 0.012, -D], [o.from, 0.012, -D]], look('concrete', 0.5)); if (isOpen) goods(m, x, -D); }
      for (const u of [o.from - 0.09, o.to]) trim.slab(u, u + 0.09, 0, tall + 0.09, 0, 0.045, post); trim.slab(o.from - 0.09, o.to + 0.09, tall, tall + 0.12, 0, 0.06, post);
      if (!ajar) { trim.slab(x - 0.22, x + 0.22, 0.02, 0.07, -0.07, -0.02, IRON); if (lot > 0.3) trim.slab(o.to - 0.3, o.to - 0.08, 0.95, 1, -0.07, -0.03, METAL).slab(o.to - 0.24, o.to - 0.15, 0.86, 0.96, -0.04, -0.005, look('steel', 0.7, 0.62, 0.3, 0.4)); } // most still have their lock
    }
  }
  f.home();
}
/** What is left in a unit that stands open: boxes, a shelf, somebody's things. In the wall's frame, `back` is its end. */
function goods({ c, rnd }: Made, x: number, back: number) {
  const { trim } = c, card = (k: number) => look('plain', 0.34 * k, 0.24 * k, 0.14 * k, 0.95), wood = look('wood', 0.6, 0.5, 0.4); let u = x - 1.1;
  while (u < x + 0.9) { const w = 0.38 + rnd() * 0.3, h = 0.3 + rnd() * 0.22, k = 0.8 + rnd() * 0.4, n = Math.floor(rnd() * 4); for (let i = 0; i < n; i++) trim.box(u + w / 2 + (rnd() - 0.5) * 0.06, 0.012 + i * h, back + 0.34, w, h - 0.012, 0.42, card(k * (0.9 + 0.1 * i))); u += w + 0.07; }
  if (rnd() < 0.6) { const s = x + (rnd() < 0.5 ? -0.98 : 0.98); for (const y of [0.35, 0.95, 1.5]) trim.box(s, y, back + 1.15, 0.4, 0.03, 1, wood); for (const z of [0.68, 1.62]) for (const e of [-0.18, 0.18]) trim.post(s + e, 0, back + z, 0.035, 1.7, wood); for (let i = 0; i < 4; i++) trim.box(s, [0.38, 0.98, 0.98, 1.53][i], back + 0.85 + rnd() * 0.6, 0.2, 0.16 + rnd() * 0.14, 0.2, look('plain', 0.1 + rnd() * 0.3, 0.1 + rnd() * 0.2, 0.1 + rnd() * 0.2, 0.7)); }
}

/** Shops under one roof: what stands over each, on which color, and the wall of their front. */
const FRONTS = { strip: { names: ['VIDEO', 'LAUNDROMAT', 'PIZZA'], boards: [look('paint', 0.42, 0.11, 0.07), look('paint', 0.09, 0.14, 0.24), look('paint', 0.1, 0.17, 0.12)], wall: look('stucco', 0.78, 0.72, 0.6) }, station: { names: ['GROCERIES  BAIT  ICE', 'BIG FIR BURGERS'], boards: [look('paint', 0.09, 0.2, 0.3), look('paint', 0.44, 0.12, 0.07)], wall: look('siding', 0.84, 0.8, 0.7) } };
/** With a walk along their front, and a roof over it where the building has one. */
function strip(m: Made) {
  const { h, f, c, q, wall, edge, rnd } = m, { shell, trim } = c, b = h.boxes[0], r = covers(b), [x0, x1, z0] = b.at, gas = h.kind === 'station', { names, boards, wall: front } = FRONTS[gas ? 'station' : 'strip'], lit = look('paint', 0.9, 0.85, 0.7);
  for (const side of WAYS) {
    const L = f.wall(...ends(b.at, side), b.top), mine = h.doors.filter((d) => d.side === side); f.foot(L, BASE, 0, 0.02);
    if (side !== 'n') { const doors = mine.map((d): Hole => { const u = along(b.at, side, d.at); return { from: u - 0.48, to: u + 0.48, y0: 0, y1: 2.08 }; }); wallFace(shell, L, 0, b.top, doors, wall); for (const o of doors) { casing(trim, o, 0.08, 0.03, edge); doorIn(c, o, 'panels', shaded(METAL, 1.2), METAL, null, 0.08, 0.03); } if (side === 's') { meter(c, 2, 1.1, b.top); meter(c, 2.6, 1.1, b.top); } continue; }
    const holes: Hole[] = [], shops = mine.map((d, i) => { const u = along(b.at, side, d.at), door: Hole = { from: u - 0.9, to: u + 0.9, y0: 0, y1: 2.25 }, glass = [[u - 3.6, u - 1.1], [u + 1.1, u + 3.6]].map(([from, to]): Hole => ({ from, to, y0: 0.5, y1: 2.45 })); holes.push(door, ...glass); return { u, door, glass, i }; }); wallFace(shell, L, 0, b.top, holes, front); 
    for (const { u, door, glass, i } of shops) {
      sides(trim, door, 0, -0.12, METAL); doorIn(c, door, 'glass', METAL, METAL, room(u - 2.5, u + 2.5, 0, 2.9, 7, 'shop', 100 + i * 310), 0.1, 0.03, true);
      for (const [k, o] of glass.entries()) { windowIn(c, o, { deep: 0.1, lining: METAL, sill: METAL, frame: METAL, sash: S(2, 1, null), round: 'none', trim: METAL }, room(u - 3.8, u + 3.8, 0, 2.9, 7, 'shop', 100 + i * 310), i === 1 && k ? 2 : i === 2 && !k ? 1 : 0, rnd); shell.slab(o.from - 0.05, o.to + 0.05, 0, 0.48, 0, 0.05, BRICK); }
      shell.slab(u - 2.9, u + 2.9, 2.56, 3.1, 0, 0.08, boards[i]); letters(trim, names[i], u, 2.66, 0.34, 0.095, lit);
    }
  }
  if (gas) { // a step of concrete before both doors, one at the side door, the hatch where burgers were handed out, and a roof over it
    f.home(); shell.box(0, -0.5, z0 - 0.8, x1 - x0, 0.5, 1.6, BASE).box(x0 - 0.55, -0.9, -3.6, 1.1, 0.88, 1.3, BASE); f.wall([x1, z0], [x0, z0], null); const u = along(b.at, 'n', -8.9); shell.slab(u - 0.75, u + 0.75, 0.98, 1.04, 0, 0.42, METAL); trim.slab(u - 0.7, u + 0.7, 1.04, 1.95, 0, 0.03, shaded(METAL, 0.7)); letters(trim, 'ORDER', u, 2.02, 0.16, 0.05, look('paint', 0.35, 0.09, 0.06)); under(m, b); lid(m, b, true); return;
  }
  // the walk, its posts, and the boards over them with the roof's own edge
  f.home(); const D = r[2], up = BASE; shell.box((x0 + x1) / 2, -0.35, (D + z0) / 2, x1 - x0, 0.36, z0 - D, up); for (let i = 0; i <= 8; i++) { const x = x0 + 0.2 + ((x1 - x0 - 0.4) * i) / 8; if (i === 4) continue; shell.beam([x, -0.3, D + 0.2], [x, b.top - 0.1, D + 0.2], 0.18, 0.18, look('cedar', 0.8), [0, 0, 1]); trim.box(x, 0, D + 0.2, 0.3, 0.3, 0.3, BRICK); } shell.beam([x0, b.top - 0.12, D + 0.2], [x1, b.top - 0.12, D + 0.2], 0.16, 0.28, look('cedar', 0.8));
  c.stoops?.push((() => { f.wall([x1, z0], [x0, z0], null); const L = x1 - x0, a = shell.spot(L / 2, 0, 0), o = shell.spot(L / 2, 0, 1); f.home(); return { x: a.x, z: a.z, nx: o.x - a.x, nz: o.z - a.z, y: q.floor + 0.02, w: L, drop: 0.2, n: 1, from: z0 - D - LAND, rail: false }; })());
  under(m, b); lid(m, b, true); dormer(m, 'n', 0, 6.4, 'TIMBER PLACE'); 
}

export function home(c: Crew, q: Plot, site: Site) {
  const h = q.home!, rnd = mulberry32(q.seed ^ 0x3a7), f = new Frame(c, h, q.floor, q.low), age = c.years?.age ?? 0, { dress } = h, fade = 0.86 + 0.14 * rnd(), edge = shaded(EDGES[dress.edge], 0.9 + 0.1 * rnd()), wall = shaded(WALLS[dress.wall], fade), kind = KINDS[h.kind as keyof typeof KINDS] ?? KINDS.workshop, hard = kind.round === 'none';
  const m: Made = { h, f, c, q, rnd, site, age, wall, edge, kind, low: dress.low === undefined ? null : LOWS[dress.low], cover: COVERS[dress.cover].look, paint: PAINTS[dress.paint], gable: dress.gable === undefined ? wall : shaded(WALLS[dress.gable], 0.95), tired: h.kind === 'storage' || h.kind === 'strip' || h.kind === 'station' || h.shut ? SOUND : tiredOf(q, c.years, true), win: { deep: hard ? 0.1 : 0.075, lining: edge, sill: edge, frame: h.kind === 'mobile' || hard ? look('paint', 0.72, 0.72, 0.7) : edge, sash: kind.sash, round: kind.round, trim: edge } };
  if (h.kind === 'strip' || h.kind === 'station') strip(m); else { if (h.kind === 'storage') storage(m); else h.boxes.forEach((_, i) => wallsOf(m, i)); h.boxes.forEach((b, i) => { under(m, b); lid(m, b, i === 0); }); }
  for (const p of h.porches ?? []) porch(m, p); for (const d of h.dormers ?? []) dormer(m, d.side, d.at, d.wide); if (h.chimney) chimney(m, h.chimney);
  c.shell.top = c.trim.top = null; f.done();
}
