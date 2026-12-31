/**
 * Draws the insides of the buildings you can go into. `furnishOpen` puts the floors, walls and ceilings into the town itself, so a window is never empty from afar.
 * `nearRoom` draws everything else, one thing at a time, for `roomsView.ts`: skirting and lamps, what stands on the floor, the shelves and what is left on them, and what hangs on the walls.
 */
import { mulberry32 } from '../land/util/rng';
import { look } from '../build/skins';
import { dress, partition, restsOn } from './dressing';
import { casing, frameIn, quad, shaded, sides, type Pair, type V } from './facade';
import { finishOf, type Done } from './finishes';
import { fitOut, frameOf, lathe, onBoards, showsAll, solid } from './fittings';
import { bayInside } from './firehall';
import { yawOf } from './fronts';
import { modelFor } from './furniture';
import { lid, tube } from './goods';
import { INNER, THICK as T, isWall, type Block, type Hole, type Inside, type What } from './inside';
import type { Kit, Look } from './kit';
import { FACING, type Decor, type To, type Zone } from './lay';
import { hang, type Pic } from './pictures';
import type { Plot } from './plots';
import { STANDS, cabinet } from './stands';
import type { Shapes, ThingName } from './things';

const OVER = look('concrete', 0.72), SILL = look('wood', 0.95, 0.82, 0.66), STEP = look('concrete', 0.62), BLACK = look('plain', 0.03, 0.03, 0.031, 0.6), CORD = look('plain', 0.05, 0.05, 0.05, 0.6), WHITE = look('plain', 0.72, 0.71, 0.66, 0.5), MILK = look('plain', 0.86, 0.85, 0.79, 0.25), METAL = look('plain', 0.32, 0.32, 0.31, 0.42), FRAME = look('panel', 0.55);
/** How far back the pane of a window is, counted from outside. */
const PANE = 0.1;

type Gap = Hole & { /** Its wall runs along the front, or into the building, */ along: 'x' | 'd'; /** and stands between these two. */ a: number; b: number; kind: 'window' | 'door' | 'way' };
/** Every opening of a building in the building's own frame. */
function gapsOf(s: Inside): Gap[] {
  const { W, D } = s, back = (h: Hole, L: number): Hole => ({ ...h, from: L - h.to, to: L - h.from }), gap = (h: Hole, along: Gap['along'], a: number, b: number, kind: Gap['kind']): Gap => ({ ...h, along, a, b, kind });
  return [...s.outer.flatMap(({ windows, doors }, i) => [...windows.map((h) => [h, 'window'] as const), ...doors.map((h) => [h, 'door'] as const)].map(([h, kind]) => (i === 0 ? gap(h, 'x', 0, T, kind) : i === 1 ? gap(h, 'd', W - T, W, kind) : i === 2 ? gap(back(h, W), 'x', D - T, D, kind) : gap(back(h, D), 'd', 0, T, kind)))), ...(s.inner ?? []).flatMap((r) => r.holes.map((h) => gap(h, r.along, r.at, r.at + INNER, 'way')))];
}
/** The doors for engines: you can see through their panes, so there is no wall behind them. */
const baysOf = (s: Inside): Hole[] => (s.plan === 'fire' ? [s.roll, s.roll2].flatMap((h) => (h ? [h] : [])) : []);
/** A piece of a wall (from, to, bottom, top) with a hole in it from the floor up to `y`. */
const without = ([a, b, y0, y1]: number[], from: number, to: number, y: number): number[][] => (from >= b || to <= a || y0 >= y ? [[a, b, y0, y1]] : [[a, from, y0, y1], [to, b, y0, y1], [Math.max(a, from), Math.min(b, to), y, y1]].filter(([p, q, u, v]) => q - p > 1e-3 && v - u > 1e-3));
/** One side of a room: the wall that looks `to`, `L` long, its pieces and its openings, all counted from its left end as you stand before it. */
type Wall = { to: To; L: number; pieces: number[][]; gaps: Gap[]; /** From the building's own frame to a place along it. */ u(v: number): number };
function wallsOf(s: Inside, z: Zone, all: Gap[]): Wall[] {
  const high = z.high ?? s.ceiling;
  return (['d+', 'x+', 'd-', 'x-'] as const).map((to) => {
    const across = to[0] === 'd', flip = to === 'd+' || to === 'x-', L = across ? z.x1 - z.x0 : z.d1 - z.d0, start = across ? (flip ? z.x1 : z.x0) : flip ? z.d1 : z.d0, u = (v: number) => (flip ? start - v : v - start), span = (lo: number, hi: number) => (flip ? [u(hi), u(lo)] : [u(lo), u(hi)]);
    const on = (a: number, b: number) => Math.abs(to === 'd+' ? b - z.d0 : to === 'd-' ? a - z.d1 : to === 'x+' ? b - z.x0 : a - z.x1) < 0.02;
    const pieces = s.blocks.flatMap((b) => { if (!isWall(b) || !(across ? on(b.d0, b.d1) : on(b.x0, b.x1))) return []; const [p, q] = across ? span(b.x0, b.x1) : span(b.d0, b.d1), from = Math.max(0, p), end = Math.min(L, q), y1 = Math.min(high, b.y1); return end - from > 0.002 && y1 - b.y0 > 0.002 ? [[from, end, b.y0, y1]] : []; });
    if (to === 'd+' && z.d0 < T + 0.01) for (const h of baysOf(s)) { const [from, end] = span(h.from, h.to); if (from > -0.02 && end < L + 0.02) pieces.splice(0, pieces.length, ...pieces.flatMap((p) => without(p, from, end, h.y1))); }
    const gaps = all.flatMap((g) => { if ((g.along === 'x') !== across || !on(g.a, g.b)) return []; const [from, end] = span(g.from, g.to); return from > -0.02 && end < L + 0.02 ? [{ ...g, from, to: end }] : []; });
    return { to, L, pieces, gaps, u };
  });
}
/** The color of its woodwork. */
const woodOf = (o: Done) => o.cornice ?? o.skirt;

/** The floors, walls and ceilings of a building you can go into. The outside is in `fronts.ts`. */
export function furnishOpen({ shell: k }: Pair, s: Inside, q: Plot) {
  const { W, D, ceiling: C } = s, all = gapsOf(s), zones = s.zones ?? [], home = () => k.at(s.front.a.x, s.floor, s.front.a.z, yawOf(s.front)); k.indoors = true; k.top = C; home();
  k.face([[0, C + 0.27, -D], [W, C + 0.27, -D], [W, C + 0.27, 0], [0, C + 0.27, 0]], OVER); // never seen: it keeps the sun out along the top of the walls
  for (const z of zones) {
    const o = finishOf(z.as, q.seed), h = z.high ?? C; home();
    k.face([[z.x0, 0, -z.d0], [z.x1, 0, -z.d0], [z.x1, 0, -z.d1], [z.x0, 0, -z.d1]], o.floor).face([[z.x0, h, -z.d1], [z.x1, h, -z.d1], [z.x1, h, -z.d0], [z.x0, h, -z.d0]], o.ceiling);
    for (const w of wallsOf(s, z, all)) { frameOf(s, z, w.to, 0, k); for (const [a, b, y0, y1] of w.pieces) { const m = o.low && o.dado ? Math.min(Math.max(o.dado, y0), y1) : y0; if (o.low && m > y0) quad(k, a, b, y0, m, 0, o.low, [0, 0, 0]); if (y1 > m) quad(k, a, b, m, y1, 0, o.wall, [0, 0, 0]); } }
  }
  for (const z of zones) if (z.d0 < T + 0.01) for (const h of baysOf(s)) if (h.from > z.x0 && h.to < z.x1) { frameOf(s, z, 'd+', 0, k); const at = z.x1; bayInside(k, k, { ...h, from: at - h.to, to: at - h.from }, C, q.seed, h === s.roll ? s.ajar : 0); }
  // the thickness of the walls in every opening, with a sill or a step
  for (const g of all) {
    const z = zones.find((r) => (g.along === 'x' ? (Math.abs(g.b - r.d0) < 0.02 || Math.abs(g.a - r.d1) < 0.02) && g.from > r.x0 - 0.02 && g.to < r.x1 + 0.02 : (Math.abs(g.b - r.x0) < 0.02 || Math.abs(g.a - r.x1) < 0.02) && g.from > r.d0 - 0.02 && g.to < r.d1 + 0.02)), l = z ? woodOf(finishOf(z.as, q.seed)) : SILL, first = g.a < 0.01, last = g.along === 'x' ? g.b > D - 0.01 : g.b > W - 0.01;
    const a = g.kind === 'window' && first ? PANE : g.a, b = g.kind === 'window' && last ? g.b - PANE : g.b, sill = g.kind === 'window' ? l : g.kind === 'door' ? STEP : SILL;
    if (g.along === 'x') { home(); sides(k, g, -a, -b, l, sill); } else { frameOf(s, { x0: 0, x1: W, d0: 0, d1: D }, 'x+', 0, k); sides(k, g, b, a, l, sill); }
  }
  k.indoors = false; k.top = null;
}

/** Where the plaster came down under the ceiling, or off the bottom of the wall (`up`): straight along that edge, uneven on the other. `deep`: how far, from left to right (m). */
function bare(k: Kit, x: number, edge: number, half: number, deep: number[], z: number, l: Look, up: boolean) {
  const at = deep.map((d, i): V => [x - half + (2 * half * i) / (deep.length - 1), up ? edge + d : edge - d, z]); k.face(up ? [[x, edge, z], [x + half, edge, z], ...at.reverse(), [x - half, edge, z]] : [[x, edge, z], [x - half, edge, z], ...at, [x + half, edge, z]], l, undefined, [0, 0, 1]);
}
const UNDER: Record<'lath' | 'brick' | 'block', Look> = { lath: { ...look('planks', 0.95, 0.82, 0.66), span: 0.42 }, brick: look('brick', 0.95, 0.85, 0.78), block: look('block', 0.5, 0.48, 0.44) };
/** Skirting, mouldings, the woodwork round the openings, and where the plaster came off. */
function woodwork({ shell: S, trim: D }: Pair, w: Wall, o: Done, high: number, rnd: () => number, house: boolean) {
  const l = woodOf(o), clear = (a: number, b: number) => !w.gaps.some((g) => b > g.from - 0.1 && a < g.to + 0.1);
  // the rail stops at the woodwork of a door or window
  const beside = (x: number, side: 'from' | 'to', y: number) => { const g = w.gaps.find((g) => Math.abs(g[side] - x) < 0.02 && g.y0 < y + 0.05 && g.y1 > y - 0.05); return g ? (g.kind === 'window' ? 0.074 : 0.084) : 0; };
  for (const [a, b, y0, y1] of w.pieces) { if (y0 < 0.01) S.slab(a, b, 0, 0.115, 0, 0.017, o.skirt); if (o.rail && o.dado && o.dado > y0 && o.dado < y1) { const from = a + beside(a, 'to', o.dado), to = b - beside(b, 'from', o.dado); if (to > from) S.slab(from, to, o.dado - 0.022, o.dado + 0.034, 0, 0.026, o.rail); } if (o.cornice && y1 > high - 0.01) S.slab(a, b, high - 0.1, high, 0, 0.05, o.cornice).slab(a, b, high - 0.125, high - 0.1, 0, 0.022, o.cornice); }
  for (const g of w.gaps) {
    if (g.kind !== 'window') { casing(S, g, 0.085, 0.024, l); continue; } casing(S, g, 0.075, 0.022, l); S.slab(g.from - 0.12, g.to + 0.12, g.y0 - 0.032, g.y0 + 0.004, 0, 0.075, l); D.slab(g.from - 0.075, g.to + 0.075, g.y0 - 0.12, g.y0 - 0.032, 0, 0.016, l);
    // the window from the inside: its frame, and the bars across it
    const z = PANE - T + 0.034, i = frameIn(S, g, 0.05, z, 0.034, l), wide = g.to - g.from, m = (g.from + g.to) / 2, v = (g.y0 + g.y1) / 2; if (wide > 1.35 || !house) { if (wide < 2.4) S.slab(m - 0.025, m + 0.025, i.y0, i.y1, z - 0.034, z, l); } else S.slab(i.from, i.to, v - 0.022, v + 0.022, z - 0.034, z, l);
  }
  if (!o.under || o.wall.layer === 'panel' || w.L < 3.5) return;
  // eighteen years of rain through the roof: now and then the plaster has come down, always from an edge
  for (let x = 1.2 + rnd() * 6; x < w.L - 1.2; x += 6 + rnd() * 9) {
    if (rnd() < 0.45) continue; const up = !o.dado && rnd() < 0.3, half = 0.4 + rnd() * 0.75, far = up ? 0.16 + rnd() * 0.2 : 0.2 + rnd() * 0.42, n = 15; if (x - half < 0.12 || x + half > w.L - 0.12 || !clear(x - half, x + half)) continue;
    let r = 0.8; const deep = Array.from({ length: n }, (_, i) => { r = Math.min(1.05, Math.max(0.45, r + (rnd() - 0.5) * 0.5)); return 0.012 + far * Math.sin((Math.PI * i) / (n - 1)) ** 0.55 * r; }), edge = up ? 0.115 : high - (o.cornice ? 0.125 : 0.002);
    bare(D, x, edge, half + 0.03, deep.map((d) => d + 0.026), 0.004, o.wall.layer.startsWith('paper') ? look('plain', 0.62, 0.57, 0.46) : shaded(o.wall, 1.2), up); bare(D, x, edge, half, deep, 0.0065, UNDER[o.under], up);
  }
}

/** Lights that have not worked since 2019, set out over a room, and the ceiling round them. */
function overhead({ shell: S, trim: D }: Pair, s: Inside, z: Zone, o: Done, shapes: Shapes, rnd: () => number) {
  const h = z.high ?? s.ceiling, w = z.x1 - z.x0, deep = z.d1 - z.d0; let under = h; for (const k of [S, D]) k.at(s.front.a.x, s.floor, s.front.a.z, yawOf(s.front));
  if (o.beams) { const [l, gap] = o.beams, big = gap > 1, t = big ? 0.24 : 0.17; under = h - t; for (let d = z.d0 + gap * 0.5; d < z.d1; d += gap) S.beam([z.x0, h - t / 2, -d], [z.x1, h - t / 2, -d], big ? 0.14 : 0.05, t, shaded(l, 0.85 + rnd() * 0.25)); }
  if (o.ceiling.layer === 'ceiling') {
    // its tiles are 0.6 m, and this is where the photo has the lines between them (`Kit.face`)
    const t = 0.6, shift = (z.x0 * 0.37 - z.d1 * 0.61 + h * 0.13) % 1, x0 = z.x0 - ((shift * 6) % 1) * t, z0 = -z.d1 - ((shift * 6) % 1) * t, n = Math.floor((z.x1 - x0) / t), m = Math.floor((-z.d0 - z0) / t), used = new Set<string>(), at = (i: number, j: number) => ({ x: x0 + i * t, q: z0 + j * t });
    const flat = (k: Kit, a: number, b: number, p: number, q: number, y: number, l: Look) => k.face([[a, y, p], [b, y, p], [b, y, q], [a, y, q]], l);
    if (z.lamps === 'tubes') for (let j = 2; j < m - 1; j += 4) for (let i = Math.max(1, Math.round(n / 4) - 1); i < n - 2; i += Math.max(4, Math.round(n / Math.max(1, Math.round(w / 3.6))))) { const { x, q } = at(i, j), dead = rnd() < 0.16; for (const c of [0, 1]) used.add(`${i + c},${j}`); flat(S, x + 0.01, x + t * 2 - 0.01, q + 0.01, q + t - 0.01, h - 0.006, WHITE); flat(S, x + 0.06, x + t * 2 - 0.06, q + 0.06, q + t - 0.06, h - 0.008, dead ? BLACK : MILK); if (dead) for (const c of [0.2, 0.4]) lathe(D, h - 0.035, q + c, [[x + 0.1, 0.014], [x + t * 2 - 0.1, 0.014]], MILK, 6); }
    for (let i = 0, some = Math.floor((w * deep) / 34 + rnd() * 1.6); i < some; i++) { const a = 1 + Math.floor(rnd() * (n - 2)), b = 1 + Math.floor(rnd() * (m - 2)); if (used.has(`${a},${b}`)) continue; used.add(`${a},${b}`); const { x, q } = at(a, b); flat(D, x + 0.012, x + t - 0.012, q + 0.012, q + t - 0.012, h - 0.005, BLACK); }
  } else if (z.lamps === 'tubes') for (let d = z.d0 + Math.min(2, deep / 2); d < z.d1 - 0.8; d += 3.4) for (let i = 0, n = Math.max(1, Math.round(w / 4.4)); i < n; i++) {
    const x = z.x0 + ((i + 0.5) * w) / n, y = under - 0.16, tip = rnd() < 0.14 ? 0.2 : 0; if (rnd() < 0.08) continue; S.beam([x - 0.62, y + 0.03 - tip, -d], [x + 0.62, y + 0.03, -d], 0.2, 0.06, WHITE); for (const g of [-0.055, 0.055]) if (rnd() < 0.86) D.beam([x - 0.58, y - 0.022 - tip, -d + g], [x + 0.58, y - 0.022, -d + g], 0.028, 0.028, MILK); D.beam([x + 0.5, y + 0.06, -d], [x + 0.5, h, -d], 0.008, 0.008, CORD); if (!tip) D.beam([x - 0.5, y + 0.06, -d], [x - 0.5, h, -d], 0.008, 0.008, CORD);
  }
  if (!z.lamps || z.lamps === 'tubes') return; const wide = z.lamps === 'bulbs' ? 4.6 : 3.9, nx = Math.max(1, Math.round(w / wide)), nd = Math.max(1, Math.round(deep / wide));
  for (let i = 0; i < nx; i++) for (let j = 0; j < nd; j++) {
    const x = z.x0 + ((i + 0.5) * w) / nx, q = -(z.d0 + ((j + 0.5) * deep) / nd);
    if (z.lamps === 'bulbs') { const y = under - (h > 2.8 ? 0.5 : 0.2); lid(D, x, h - 0.012, q, 0.05, CORD); D.beam([x, h, q], [x, y, q], 0.008, 0.008, CORD); tube(D, x, y - 0.05, q, 0.016, 0.018, 0.05, BLACK); tube(D, x, y - 0.115, q, 0.028, 0.016, 0.065, MILK); tube(D, x, y - 0.135, q, 0.012, 0.028, 0.02, MILK); continue; }
    if (h < 3) { // close under a low ceiling
      if (z.lamps === 'globes') { tube(S, x, h - 0.03, q, 0.15, 0.15, 0.03, METAL); tube(S, x, h - 0.11, q, 0.09, 0.14, 0.08, MILK); S.face(Array.from({ length: 8 }, (_, n): V => { const a = (-n * Math.PI) / 4; return [x + Math.sin(a) * 0.09, h - 0.11, q + Math.cos(a) * 0.09]; }), MILK); }
      else { const y = h - 0.46; D.beam([x, h, q], [x, y + 0.16, q], 0.01, 0.01, CORD); tube(S, x, y, q, 0.21, 0.07, 0.17, look('cloth', 0.62, 0.55, 0.4)); for (let n = 0; n < 8; n++) { const p = (r: number, v: number, c: number): V => [x + Math.sin((c * Math.PI) / 4) * r, v, q + Math.cos((c * Math.PI) / 4) * r]; S.face([p(0.205, y, n + 1), p(0.205, y, n), p(0.066, y + 0.168, n), p(0.066, y + 0.168, n + 1)], look('cloth', 0.72, 0.66, 0.52)); } tube(D, x, y + 0.04, q, 0.028, 0.02, 0.07, MILK); } continue;
    }
    const n: ThingName = z.lamps === 'globes' ? 'lamp_globe' : 'lamp_shop', e = shapes(n), tall = e.by[1] * 65535, size = Math.min(1, (h - 2.15) / tall), room = h - tall * size; S.thing(e, x - (e.lo[0] + (e.by[0] * 65535) / 2) * size, room - e.lo[1] * size, q - (e.lo[2] + (e.by[2] * 65535) / 2) * size, 0, size);
  }
}

/** Things from the pack that a plan names by what they are. */
const STOOD: Partial<Record<What, [ThingName[], number]>> = { plant: [['plant'], 0.8], chair: [['chair_lounge'], 0.86], boxes: [['box'], 1], drum: [['drum_blue', 'drum_green'], 0.95], tires: [['tires'], 1] };
/** One thing that stands on the floor. What has a file of its own is drawn by `furnitureView.ts`. */
function stood(pair: Pair, s: Inside, b: Block, rnd: () => number, shapes: Shapes) {
  if (isWall(b) || b.what === 'boards' || b.what === 'rig') return; const known = STOOD[b.what], name = b.thing ?? known?.[0][Math.floor(rnd() * known[0].length)];
  if (name) {
    const q = shapes(name), size = b.size ?? known?.[1] ?? 1, p = s.at((b.x0 + b.x1) / 2, (b.d0 + b.d1) / 2), k = b.y1 - b.y0 > 0.5 ? pair.shell : pair.trim, round = known && b.what !== 'chair' ? (rnd() - 0.5) * (b.what === 'boxes' ? 0.2 : 6) : 0;
    k.at(p.x, s.floor + b.y0, p.z, yawOf(s.front) + FACING[b.to ?? 'd-'] + round).thing(q, -(q.lo[0] + (q.by[0] * 65535) / 2) * size, -q.lo[1] * size, -(q.lo[2] + (q.by[2] * 65535) / 2) * size, 0, size); return;
  }
  if (fitOut(pair, s, b, rnd, shapes) || modelFor(b)) return; const { shell: S, trim: D } = pair, [L, P] = frameOf(s, b, b.to ?? (b.d1 - b.d0 > b.x1 - b.x0 ? 'x+' : 'd-'), b.y0, S, D);
  (STANDS[b.what] ?? cabinet)({ S, D, L, P, H: b.y1 - b.y0, rnd, b, shapes, stock: 'odds', ceiling: s.ceiling - b.y0 });
}
/** A picture in a wooden frame, its middle at (0, y) on a wall that faces +z. */
function framed(k: Kit, id: Pic, x: number, y: number, z: number, w: number, h: number, tilt: number) {
  const c = Math.cos(tilt), n = Math.sin(tilt), e = 0.032, p = (u: number, v: number): V => [x + u * c - v * n, y + u * n + v * c, z + 0.013], a = w / 2 + e / 2, b = h / 2 + e / 2; hang(k, id, x, y, z + 0.008, w, h, tilt); k.thin = true; k.beam(p(-a - e / 2, b), p(a + e / 2, b), 0.026, e, FRAME).beam(p(-a - e / 2, -b), p(a + e / 2, -b), 0.026, e, FRAME).beam(p(-a, -b), p(-a, b), 0.026, e, FRAME).beam(p(a, -b), p(a, b), 0.026, e, FRAME); k.thin = false;
}
/** Something on a wall, on a shelf, or lying about. */
function laid({ shell: S, trim: D }: Pair, s: Inside, t: Decor, shapes: Shapes) {
  const p = s.at(t.x, t.d); for (const k of [S, D]) k.at(p.x, s.floor, p.z, yawOf(s.front) + t.yaw);
  if (t.pic) { const w = t.w ?? 0.4, h = t.h ?? 0.4; if (t.pic.startsWith('picture_') || t.pic === 'cork') framed(D, t.pic, 0, t.y, 0, w, h, t.tilt ?? 0); else hang(D, t.pic, 0, t.y, 0.007, w, h, t.tilt ?? 0); } if (!t.thing) return;
  const q = shapes(t.thing), z = t.size ?? 1, tall = q.by[1] * 65535; (tall * z > 0.6 ? S : D).thing(q, -(q.lo[0] + (q.by[0] * 65535) / 2) * z, t.hangs ? s.ceiling - (q.lo[1] + tall) * z : t.y - (q.lo[1] + (t.flat ? tall / 2 : 0)) * z, t.flat ? 0.004 - q.lo[2] * z : -(q.lo[2] + (q.by[2] * 65535) / 2) * z, 0, z, [1, 1, 1], 0.92, t.lean ?? 0);
}

const CLOTHS = [look('cloth', 0.36, 0.42, 0.32), look('cloth', 0.52, 0.3, 0.22), look('cloth', 0.3, 0.36, 0.48), look('cloth', 0.6, 0.52, 0.34), look('cloth', 0.62, 0.58, 0.48)], RUGS = [look('carpet', 0.3, 0.09, 0.08), look('carpet', 0.12, 0.17, 0.26), look('carpet', 0.4, 0.33, 0.2), look('carpet', 0.14, 0.2, 0.13)], VIEWS: Pic[] = ['picture_lake', 'picture_dusk', 'picture_river', 'picture_winter'];
/** What makes a house a home: rugs, curtains and pictures. */
function homely({ trim: k }: Pair, s: Inside, rnd: () => number) {
  const pick = <V,>(l: readonly V[]) => l[Math.floor(rnd() * l.length)], home = () => k.at(s.front.a.x, s.floor, s.front.a.z, yawOf(s.front)); home();
  const rug = (x0: number, x1: number, d0: number, d1: number) => { x0 = Math.max(x0, T + 0.03); x1 = Math.min(x1, s.W - T - 0.03); const a = pick(RUGS), b = pick(RUGS), flat = (i: number, y: number, l: Look) => k.face([[x0 + i, y, -d0 - i], [x1 - i, y, -d0 - i], [x1 - i, y, -d1 + i], [x0 + i, y, -d1 + i]], l); solid(k, x0, x1, 0, 0.009, -d1, -d0, a); flat(0.09, 0.011, shaded(b, 1.7)); flat(0.13, 0.013, a); flat(0.24, 0.015, b === a ? shaded(a, 1.35) : b); };
  const table = s.blocks.find((b) => b.what === 'table' && b.y1 < 0.6), bed = s.blocks.find((b) => b.what === 'bed');
  if (table) rug(table.x0 - 0.45, table.x1 + 0.75, table.d0 - 0.5, table.d1 + 0.5); if (bed) rug(bed.x0 - 0.75, bed.x0 + 0.35, bed.d0 + 0.3, bed.d1 - 0.35);
  for (const b of partition(s)) { const wide = b.x1 - b.x0; if (wide < 0.75) continue; const w = Math.min(0.8, wide - 0.3); framed(k, pick(VIEWS), (b.x0 + b.x1) / 2 + (rnd() - 0.5) * 0.12, 1.62, -b.d0, w, w, (rnd() - 0.5) * 0.07); }
  for (const o of s.outer) {
    k.at(o.side.a.x, s.floor, o.side.a.z, yawOf(o.side)); const l = pick(CLOTHS), z = -T - 0.11; // clear of the boards you nail up behind them
    for (const h of o.windows) {
      const y0 = h.y0 - 0.16, y1 = h.y1 + 0.13; lathe(k, y1, z, [[h.from - 0.33, 0.024], [h.from - 0.29, 0.011], [h.to + 0.29, 0.011], [h.to + 0.33, 0.024]], FRAME, 6);
      for (const g of [-1, 1]) { if (rnd() < 0.14) continue; /* somebody took this one */ const e = g < 0 ? h.from - 0.27 : h.to + 0.27, w = 0.32 + rnd() * 0.14, n = 7; for (let i = 0; i < n; i++) { const a = e - g * ((i * w) / n), c = e - g * (((i + 1) * w) / n), out = i % 2 ? 0.045 : 0, to = i % 2 ? 0 : 0.045, sag = rnd() * 0.02, t = shaded(l, i % 2 ? 1 : 0.74), f: V[] = [[a, y0 + sag, z + out], [c, y0 + sag, z + to], [c, y1, z + to], [a, y1, z + out]]; k.face(f, t).face([...f].reverse(), shaded(t, 0.86)); } }
    }
  }
}

/** Everything in a building that you only see from close by, one thing at a time. `shell` is for the big parts, `trim` for the small ones. After each thing it says which one on the floor that was, or lies on. */
export function* nearRoom(pair: Pair, s: Inside, seed: number, shapes: Shapes): Generator<Block | null> {
  const { shell: S, trim: D } = pair, all = gapsOf(s), house = s.plan === 'house'; S.indoors = D.indoors = true;
  for (const [i, z] of (s.zones ?? []).entries()) {
    const o = finishOf(z.as, seed), rnd = mulberry32(seed + i * 977 + 5), high = z.high ?? s.ceiling;
    for (const w of wallsOf(s, z, all)) { frameOf(s, z, w.to, 0, S, D); woodwork(pair, w, o, high, rnd, house); if (w.to === 'd+' && z.d0 < T + 0.01) for (const roll of s.plan === 'fire' ? [] : [s.roll, s.roll2]) if (roll) { const { from, to, y1 } = roll, a = w.u(to), b = w.u(from), l = look('shutter', 0.62, 0.6, 0.55, 0.6); quad(S, a, b, 0, y1, 0.03, l); for (const x of [a - 0.07, b - 0.01]) S.slab(x, x + 0.08, 0, y1 + 0.3, 0, 0.09, METAL); lathe(S, y1 + 0.2, 0.22, [[a - 0.05, 0.19], [b + 0.05, 0.19]], l, 12); } }
    yield null; overhead(pair, s, z, o, shapes, rnd); yield null;
  }
  for (const [i, b] of s.blocks.entries()) { if (isWall(b) || b.gone) continue; stood(pair, s, b, mulberry32(seed + i * 131), shapes); onBoards(pair, s, b, shapes); yield b; }
  for (const t of dress(s)) { const on = restsOn(s, t), put = () => laid(pair, s, t, shapes); if (on?.gone) continue; if (on && t.thing === 'box' && showsAll(s, on)) S.ware('goods', () => D.ware('goods', put)); else put(); yield on; }
  if (house) homely(pair, s, mulberry32(seed ^ 0x7e3)); S.indoors = D.indoors = false;
}
