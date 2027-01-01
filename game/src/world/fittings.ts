/**
 * What shops, bars and workshops are fitted with, made in code: shelves, counters, coolers, clothes rails, theatre seats, a pool table, washers, a vault. The goods on them come from `goods.ts`.
 * Each one is drawn in a frame of its own: its back at z = 0 and its front at +z, its left end at x = 0 as you stand before it, the floor at y = 0.
 */
import { look } from '../build/skins';
import { mulberry32 } from '../land/util/rng';
import { isOpen } from '../loot/shelves';
import { frameIn, quad, shaded, type Pair, type V } from './facade';
import { yawOf } from './fronts';
import { STOCK, clayPot, fillShelf, lid, litter, spool, tube } from './goods';
import type { Block, Inside } from './inside';
import type { Kit, Look } from './kit';
import { FACING, WOODEN, type Fit, type Stock, type To } from './lay';
import { hang, pic, type Pic } from './pictures';
import type { Shapes, ThingName } from './things';

/** Painted or bare metal: the plaster's grain, so fine that it reads as paint. */
export const metal = (r: number, g = r, b = r, rough = 0.92): Look => ({ ...look('plain', r, g, b, rough), span: 0.5 });
export const STEEL = metal(0.3, 0.3, 0.29, 0.42), CHROME = metal(0.34, 0.34, 0.33, 0.3), ENAMEL = metal(0.76, 0.73, 0.64, 0.42), BRASS = metal(0.46, 0.33, 0.13, 0.32), BLACK = metal(0.04, 0.04, 0.041, 0.5), GLASS = metal(0.05, 0.062, 0.066, 0.08), MIRROR = metal(0.4, 0.44, 0.45, 0.07), WOOD = look('wood', 1.35, 1.15, 0.9), OAK = look('panel', 1.2), DARK = look('wood', 0.5, 0.44, 0.38), LINING = look('wood', 0.75, 0.68, 0.6), MARBLE = metal(0.62, 0.59, 0.53, 0.3), RED = metal(0.42, 0.07, 0.055, 0.45), CARD = metal(0.8, 0.77, 0.66, 0.85), RUBBER = metal(0.05, 0.048, 0.046, 0.85), TREAD = look('shutter', 0.06, 0.058, 0.054, 0.95);
export const PAINTS = [look('boards', 0.36, 0.5, 0.46), look('boards', 0.72, 0.66, 0.5), look('boards', 0.5, 0.2, 0.15), look('panel', 1.25), look('boards', 0.3, 0.36, 0.42)];
const CLOTHES = ([[0.2, 0.26, 0.38], [0.42, 0.13, 0.1], [0.16, 0.24, 0.16], [0.5, 0.42, 0.28], [0.12, 0.12, 0.13], [0.36, 0.28, 0.2], [0.56, 0.52, 0.44], [0.28, 0.18, 0.28], [0.18, 0.32, 0.34]] as V[]).map((c) => look('cloth', ...c));

export type C = { /** Big pieces, and what you only see up close. */ S: Kit; D: Kit; L: number; P: number; H: number; rnd: () => number; b: Block; shapes: Shapes; /** From the floor to the ceiling here. */ ceiling: number; stock: Stock };
/** Puts the kits in the frame of something at this spot that looks `to`. How long it is, and how deep. */
export function frameOf(s: Inside, r: { x0: number; x1: number; d0: number; d1: number }, to: To, y: number, ...kits: Kit[]): [number, number] {
  const p = to === 'd-' ? s.at(r.x0, r.d1) : to === 'd+' ? s.at(r.x1, r.d0) : to === 'x+' ? s.at(r.x0, r.d0) : s.at(r.x1, r.d1), yaw = yawOf(s.front) + FACING[to]; for (const k of kits) k.at(p.x, s.floor + y, p.z, yaw);
  return to[0] === 'x' ? [r.d1 - r.d0, r.x1 - r.x0] : [r.x1 - r.x0, r.d1 - r.d0];
}
/** A box with all six sides, from corner to corner. */
export const solid = (k: Kit, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, l: Look) => k.box((x0 + x1) / 2, y0, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0, l);
export const rear = (k: Kit, x0: number, x1: number, y0: number, y1: number, z: number, l: Look) => k.face([[x1, y0, z], [x0, y0, z], [x0, y1, z], [x1, y1, z]], l);
export const disc = (k: Kit, x: number, y: number, z: number, r: number, l: Look, n = 16) => k.face(Array.from({ length: n }, (_, i): V => { const a = (i / n) * 2 * Math.PI; return [x + Math.cos(a) * r, y + Math.sin(a) * r, z]; }), l);
/** Something round that lies along x: its outline as [x, how thick] from left to right. */
export function lathe(k: Kit, y: number, z: number, line: [number, number][], ls: Look | Look[], n = 12) {
  for (let i = 1; i < line.length; i++) { const [x0, r0] = line[i - 1], [x1, r1] = line[i], l = Array.isArray(ls) ? ls[i - 1] : ls; for (let j = 0; j < n; j++) { const a = (j / n) * 2 * Math.PI, c = ((j + 1) / n) * 2 * Math.PI, p = (t: number, x: number, r: number): V => [x, y + Math.sin(t) * r, z + Math.cos(t) * r]; const f = [p(a, x0, r0), p(a, x1, r1), p(c, x1, r1), p(c, x0, r0)]; k.face(r0 < 1e-3 ? [f[0], f[1], f[2]] : r1 < 1e-3 ? [f[0], f[1], f[3]] : f, l); } }
}
/** A tire standing up, its axle along x. */
export const tire = (k: Kit, x: number, y: number, z: number, R: number, w: number) => lathe(k, y, z, [[x - w * 0.2, R * 0.6], [x - w * 0.42, R * 0.57], [x - w * 0.5, R * 0.82], [x - w * 0.4, R * 0.97], [x - w * 0.36, R], [x + w * 0.36, R], [x + w * 0.4, R * 0.97], [x + w * 0.5, R * 0.82], [x + w * 0.42, R * 0.57], [x + w * 0.2, R * 0.6]], [BLACK, RUBBER, RUBBER, TREAD, TREAD, TREAD, RUBBER, RUBBER, BLACK], 16);
const pull = (k: Kit, x: number, y: number, z: number, w = 0.09, l = STEEL) => k.slab(x - w / 2, x + w / 2, y, y + 0.016, z, z + 0.028, l);
/** Drawers or doors on a front at `z`. */
export function fronts(k: Kit, x0: number, x1: number, y0: number, y1: number, across: number, down: number, z: number, l: Look, rnd: () => number, handle = STEEL, open = 0.08) {
  const w = (x1 - x0) / across, h = (y1 - y0) / down; for (let i = 0; i < across; i++) for (let j = 0; j < down; j++) { const a = x0 + i * w + 0.012, b = a + w - 0.024, u = y0 + j * h + 0.01, v = u + h - 0.02, out = rnd() < open ? 0.06 + rnd() * 0.12 : 0.016; k.slab(a, b, u, v, z, z + out, l); pull(k, (a + b) / 2, h > 0.4 ? v - 0.1 : (u + v) / 2, z + out, Math.min(0.12, w * 0.4), handle); }
}
/** Sunk panels in a front. */
export function panels(k: Kit, x0: number, x1: number, y0: number, y1: number, z: number, l: Look, wide = 0.62) { const n = Math.max(1, Math.round((x1 - x0) / wide)), w = (x1 - x0) / n, e = shaded(l, 0.9); for (let i = 0; i < n; i++) frameIn(k, { from: x0 + i * w, to: x0 + (i + 1) * w, y0, y1 }, 0.075, z + 0.02, 0.02, i % 2 ? e : l); }

const SKINS = { steel: { post: metal(0.64, 0.62, 0.54, 0.5), back: metal(0.56, 0.54, 0.47, 0.6), board: metal(0.72, 0.7, 0.61, 0.5), kick: metal(0.12, 0.1, 0.08, 0.7) }, wood: { post: look('wood', 1.7, 1.4, 1.05), back: look('panel', 1.15), board: look('wood', 1.9, 1.6, 1.2), kick: look('wood', 0.8, 0.7, 0.6) } };
const LIPS = [metal(0.46, 0.1, 0.075, 0.5), metal(0.12, 0.26, 0.2, 0.5), metal(0.14, 0.2, 0.34, 0.5)];
const ODDS: ThingName[] = ['basket', 'pot', 'frame', 'mantel_clock', 'oil_lamp', 'boombox', 'books_row', 'desk_lamp', 'medical_box', 'tin_milk', 'toolbox', 'wall_clock'];
/** What lies on the boards once the goods are gone. It has luck of its own, so the rest of the shop stays as it is. */
const mess = (b: Block, L: number) => mulberry32(Math.round(b.x0 * 131 + b.d0 * 977 + L * 53)), HANGER = look('wood', 1.5, 1.2, 0.85), WALNUT = look('wood', 1.1, 0.75, 0.5, 0.4);
/** Shelves against a wall, or one side of a row in the middle of a shop. */
function rack(c: C, L: number, P: number, H: number, stock: Stock) {
  const boards: [number, number, number, number, number][] = [], { S, D, rnd, shapes } = c, wood = WOODEN.includes(stock), k = SKINS[wood ? 'wood' : 'steel'], n = Math.max(2, Math.round((H - 0.16) / STOCK[stock].gap)), step = (H - 0.14) / n, m = Math.max(1, Math.round(L / 1.22)), lip = LIPS[stock.length % 3];
  S.slab(0, L, 0.08, H, 0, 0.018, k.back).slab(0, L, 0, 0.09, 0, P - 0.05, k.kick); for (let i = 0; i <= m; i++) { const w = wood ? 0.032 : 0.045, x = Math.min(L - w, Math.max(0, (L * i) / m - w / 2)); S.slab(x, x + w, 0, H, 0, wood ? P : 0.05, k.post); }
  for (let j = 0; j < n; j++) {
    const y = 0.085 + j * step, p = wood || !j ? P : P - 0.05, top = y + 0.024; S.slab(0.004, L - 0.004, y, top, 0.018, p, k.board); if (!wood) { D.slab(0, L, y - 0.014, top + 0.006, p, p + 0.007, lip); for (let x = 0.12 + rnd() * 0.3; x < L - 0.1; x += 0.24 + rnd() * 0.5) quad(D, x, x + 0.055, y - 0.008, top, p + 0.0085, CARD); }
    for (let i = 0; i < m; i++) {
      const a = (L * i) / m + 0.03, b = (L * (i + 1)) / m - 0.03, high = step - 0.03;
      boards.push([a, b, top, p, high]); D.ware('goods', () => {
      if (stock === 'pots') { for (let x = a + 0.1; x < b - 0.08; x += 0.2 + rnd() * 0.25) if (rnd() < 0.5) clayPot(D, x, top, 0.05 + p * 0.45, 0.7 + rnd() * 0.5, rnd, 0.55); }
      else if (stock === 'odds' && rnd() < 0.5) { const t = ODDS[Math.floor(rnd() * ODDS.length)], q = shapes(t), w = q.by[0] * 65535, h = q.by[1] * 65535, d = q.by[2] * 65535, size = Math.min(1, high / h, (p - 0.03) / d, (b - a) / w); D.thing(q, a + (w * size) / 2 + rnd() * Math.max(0, b - a - w * size), top - q.lo[1] * size, p / 2, (rnd() - 0.5) * 0.7, size); }
      else fillShelf(D, stock, a, b, top, 0.02, p - 0.004, high, rnd);
      });
    }
  }
  D.ware('rest', () => { const m = mess(c.b, L); for (const [a, b, y, p, high] of boards) litter(D, a, b, y, 0.02, p - 0.004, high, m, k.board); });
  if (wood) S.slab(-0.015, L + 0.015, H, H + 0.045, 0, P + 0.025, k.post); else S.slab(0, L, H - 0.02, H, 0, 0.05, k.post);
}
/** The body of a counter with a clerk's side: shelves under the top. */
function body({ S, D, rnd, shapes }: C, L: number, P: number, H: number, l: Look, top: Look, over = 0.04) {
  S.slab(0, L, 0, 0.09, 0.02, P - 0.06, BLACK).slab(0, L, 0.08, H - 0.04, P - 0.05, P - 0.02, l); for (const x of [0, L - 0.03]) solid(S, x, x + 0.03, 0.05, H - 0.04, 0, P - 0.03, l); rear(S, 0, L, 0.06, H - 0.05, P - 0.05, DARK); solid(S, 0.03, L - 0.03, H * 0.48, H * 0.48 + 0.02, 0.02, P - 0.05, LINING);
  solid(S, -over / 2, L + over / 2, H - 0.045, H, -0.02, P + over, top); if (L > 1.5 && rnd() < 0.7) D.thing(shapes('box'), L * (0.25 + rnd() * 0.5), 0.02, P * 0.4, rnd(), 0.8);
}

const MAKE: Record<Exclude<Fit, 'gondola' | 'rack'>, (c: C) => void> = {
  panelled(c) { const l = PAINTS[Math.floor(c.rnd() * PAINTS.length)]; body(c, c.L, c.P, c.H, l, WOOD, 0.045); panels(c.D, 0, c.L, 0.1, c.H - 0.05, c.P - 0.02, l); },
  /** Glass in front once: now you can reach right in. */
  case(c) {
    const { S, D, L, P, H, rnd, stock } = c, base = Math.min(0.38, H * 0.36); S.slab(0, L, 0, 0.08, 0.03, P - 0.05, BLACK).slab(0, L, 0.08, base, 0, P, OAK); rear(S, 0, L, 0, base, 0, OAK); panels(D, 0, L, 0.1, base, P, OAK, 0.8); const n = Math.max(1, Math.round(L / 1.25)), shelf = base + (H - base) * 0.5;
    for (const y of [base, shelf]) { solid(S, 0.01, L - 0.01, y, y + 0.012, y > base ? 0.12 : 0.02, P - 0.03, y > base ? CHROME : look('cloth', 0.2, 0.06, 0.07)); D.ware('goods', () => fillShelf(D, stock, 0.06, L - 0.06, y + 0.013, 0.12, P - 0.06, H - shelf - 0.05, rnd, stock === 'bread' ? 0.2 : 0.16)); }
    for (let i = 0; i <= n; i++) { const x = Math.min(L - 0.022, (L * i) / n); for (const z of [0, P - 0.022]) solid(S, x, x + 0.022, base, H - 0.03, z, z + 0.022, CHROME); } for (const z of [0, P - 0.024]) solid(D, 0, L, base, base + 0.024, z, z + 0.024, CHROME); solid(S, -0.01, L + 0.01, H - 0.03, H, -0.01, P + 0.01, metal(0.3, 0.33, 0.33, 0.1)); solid(D, -0.012, L + 0.012, H - 0.034, H - 0.004, P + 0.008, P + 0.016, CHROME);
    for (let i = 0; i < n; i++) if (rnd() < 0.6) { const x = (L * i) / n + 0.04, w = L / n - 0.07; rear(S, x, x + w * 0.5, base + 0.02, H - 0.04, 0.012, OAK); quad(S, x, x + w * 0.5, base + 0.02, H - 0.04, 0.012, OAK); }
  },
  bar(c) {
    const { D, L, P, H, rnd } = c; body(c, L, P, H, OAK, look('wood', 1.1, 0.75, 0.5, 0.4), 0.1); panels(D, 0, L, 0.14, H - 0.12, P - 0.02, OAK, 0.8); solid(D, -0.05, L + 0.05, H - 0.1, H - 0.045, P + 0.02, P + 0.07, WOOD);
    lathe(D, 0.2, P + 0.13, [[-0.02, 0.022], [L + 0.02, 0.022]], BRASS, 8); for (let x = 0.3; x < L; x += 1.4) { D.beam([x, 0.2, P + 0.13], [x, 0.16, P - 0.02], 0.022, 0.022, BRASS); } const t = L * 0.62; solid(D, t - 0.2, t + 0.2, H, H + 0.2, P * 0.3, P * 0.3 + 0.1, CHROME); for (const x of [t - 0.13, t, t + 0.13]) { D.beam([x, H + 0.13, P * 0.3 + 0.1], [x, H + 0.1, P * 0.3 + 0.17], 0.018, 0.018, CHROME); solid(D, x - 0.016, x + 0.016, H + 0.2, H + 0.36, P * 0.3 + 0.03, P * 0.3 + 0.065, [RED, WOOD, BLACK][Math.floor(rnd() * 3)]); }
    for (let i = 0; i < L * 1.1; i++) { const x = 0.2 + rnd() * (L - 0.4), z = 0.12 + rnd() * (P - 0.24); if (Math.abs(x - t) < 0.3) continue; tube(D, x, H, z, 0.028, 0.034, 0.12, metal(0.45, 0.48, 0.46, 0.12)); lid(D, x, H + 0.02, z, 0.028, metal(0.12, 0.09, 0.05)); }
  },
  /** Bottles before a mirror. */
  backbar(c) {
    const { S, D, L, P, H, rnd, stock } = c, low = 0.92, o = c.b.parts ? 0 : 1, /* only a whole one sticks out at its ends */ n = Math.max(1, Math.round(L / 1.5)); S.slab(0, L, 0, 0.08, 0, P - 0.04, BLACK).slab(0, L, 0.08, low - 0.04, 0, P - 0.02, OAK).slab(-0.02 * o, L + 0.02 * o, low - 0.04, low, 0, P + 0.03, look('wood', 1.1, 0.75, 0.5, 0.4)); fronts(D, 0.02, L - 0.02, 0.1, low - 0.06, n * 2, 1, P - 0.02, OAK, rnd, BRASS, 0.05);
    quad(S, 0.04, L - 0.04, low, H - 0.1, 0.012, MIRROR); for (let i = 0; i <= n; i++) { const x = Math.min(L - 0.07, (L * i) / n); S.slab(x, x + 0.07, low, H, 0, P * 0.62, OAK); } S.slab(-0.03 * o, L + 0.03 * o, H - 0.1, H, 0, P * 0.75, OAK).slab(-0.05 * o, L + 0.05 * o, H, H + 0.05, 0, P * 0.85, WOOD);
    const rows = Math.max(1, Math.round((H - 0.1 - low) / 0.42)); for (let j = 0; j < rows; j++) { const y = low + (j * (H - 0.1 - low)) / rows; if (j) S.slab(0.07, L - 0.07, y, y + 0.022, 0.014, P * 0.56, WOOD); D.ware('goods', () => { for (let i = 0; i < n; i++) fillShelf(D, stock, (L * i) / n + 0.09, (L * (i + 1)) / n - 0.03, y + (j ? 0.022 : 0), 0.05, P * (j ? 0.55 : 0.8), (H - 0.1 - low) / rows - 0.04, rnd); }); }
    D.ware('rest', () => { const m = mess(c.b, L); for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) litter(D, (L * i) / n + 0.09, (L * (i + 1)) / n - 0.03, low + (j * (H - 0.1 - low)) / rows + (j ? 0.022 : 0), 0.05, P * (j ? 0.55 : 0.8), 0.3, m, WALNUT); });
  },
  /** Upright coolers with their doors, warm since 2019. */
  cooler(c) {
    const { S, D, L, P, H, rnd, stock } = c, n = Math.max(1, Math.round(L / 0.78)), w = L / n, y0 = 0.22, y1 = H - 0.34, flowers = stock === 'pots'; S.slab(0, L, 0, y0, 0, P, STEEL).slab(0, L, y1, H, 0, P, ENAMEL).slab(0, 0.04, y0, y1, 0, P, ENAMEL).slab(L - 0.04, L, y0, y1, 0, P, ENAMEL); quad(S, 0.04, L - 0.04, y0, y1, 0.03, metal(0.4, 0.4, 0.37, 0.6)); S.face([[L - 0.04, y0, P], [L - 0.04, y0, 0.03], [L - 0.04, y1, 0.03], [L - 0.04, y1, P]].reverse() as V[], ENAMEL).face([[0.04, y0, 0.03], [0.04, y0, P], [0.04, y1, P], [0.04, y1, 0.03]].reverse() as V[], ENAMEL);
    for (let x = 0.03; x < L; x += 0.05) quad(D, x, x + 0.022, 0.05, 0.17, P + 0.004, BLACK); hang(D, flowers ? 'florist' : 'ice', L / 2, (y1 + H) / 2, P + 0.008, flowers ? Math.min(L - 0.2, 2.2) : 0.3, flowers ? 0.27 : 0.3);
    const rows = flowers ? 2 : 5; for (let j = 0; j < rows; j++) { const y = y0 + 0.02 + (j * (y1 - y0 - 0.04)) / rows; S.slab(0.04, L - 0.04, y, y + 0.012, 0.03, P - 0.14, CHROME); D.ware('goods', () => { if (flowers) { for (let x = 0.2; x < L - 0.1; x += 0.3 + rnd() * 0.3) if (rnd() < 0.7) clayPot(D, x, y + 0.012, 0.3, 1.1, rnd, 0.9); } else fillShelf(D, stock, 0.07, L - 0.07, y + 0.012, 0.06, P - 0.15, (y1 - y0) / rows - 0.05, rnd, 0.2); }); }
    for (let i = 0; i < n; i++) { const a = i * w + 0.012, b = a + w - 0.024, l = metal(0.24, 0.24, 0.23, 0.35); frameIn(S, { from: a, to: b, y0, y1 }, 0.055, P + 0.03, 0.04, l); rear(S, a, b, y0, y0 + 0.055, P - 0.012, l); solid(D, b - 0.045, b - 0.022, y0 + 0.5, y1 - 0.5, P + 0.03, P + 0.065, CHROME); if (rnd() < 0.55) quad(S, a + 0.055, b - 0.055, y0 + 0.055, y1 - 0.055, P + 0.006, GLASS); }
  },
  /** Coats and shirts on a rail. */
  clothes(c) {
    const { S, D, L, P, H, rnd } = c, z = P / 2, top = H - 0.06; for (const x of [0.03, L - 0.03]) { solid(S, x - 0.015, x + 0.015, 0.04, top, z - 0.015, z + 0.015, CHROME); solid(S, x - 0.02, x + 0.02, 0.01, 0.045, 0.02, P - 0.02, STEEL); } lathe(D, top, z, [[0, 0.016], [L, 0.016]], CHROME, 6);
    /** Hangers with nothing on them any more. */ const empty: (() => void)[] = [], left = mess(c.b, L);
    for (let x = 0.1; x < L - 0.08;) {
      if (rnd() < 0.16) { x += 0.1 + rnd() * 0.3; continue; } const t = 0.024 + rnd() * 0.03, l = CLOTHES[Math.floor(rnd() * CLOTHES.length)], w = 0.2 + rnd() * 0.05, long = 0.62 + rnd() * 0.38, y1 = top - 0.05, y0 = y1 - long, lean = (rnd() - 0.5) * 0.05, a = x, b = x + t, dark = shaded(l, 0.75);
      const f = (g: number): V[] => [[g + lean, y0, z + w * 0.92], [g + lean, y0, z - w * 0.92], [g, y1 - 0.16, z - w], [g, y1 - 0.07, z - w], [g, y1, z - 0.05], [g, y1, z + 0.05], [g, y1 - 0.07, z + w], [g, y1 - 0.16, z + w]]; S.ware('goods', () => { S.face(f(b), l).face(f(a).reverse(), dark);
      for (const g of [-1, 1]) { const p = (s: number, y: number, v: number): V => [s, y, z + g * v], e: V[] = [p(a + lean, y0, w * 0.92), p(b + lean, y0, w * 0.92), p(b, y1 - 0.07, w), p(a, y1 - 0.07, w)], sh: V[] = [p(a, y1 - 0.07, w), p(b, y1 - 0.07, w), p(b, y1, 0.05), p(a, y1, 0.05)]; S.face(g > 0 ? e : e.reverse(), l).face(g > 0 ? sh : sh.reverse(), l); } }); const m = (a + b) / 2, hook = () => D.beam([m, y1 - 0.01, z], [m, top + 0.02, z], 0.005, 0.005, STEEL); D.ware('goods', hook); if (left() < 0.3) empty.push(() => { const w = (left() - 0.5) * 0.12; hook(); for (const g of [-1, 1]) D.beam([m, y1 - 0.01, z], [m + g * w, y1 - 0.075, z + g * 0.19], 0.012, 0.022, HANGER); D.beam([m - w, y1 - 0.075, z - 0.19], [m + w, y1 - 0.075, z + 0.19], 0.01, 0.01, HANGER); }); x = b + 0.006 + rnd() * 0.02;
    }
    D.ware('rest', () => empty.forEach((f) => f()));
  },
  /** A row of folding seats. */
  seats({ S, D, L, P, rnd }) {
    const n = Math.max(1, Math.floor(L / 0.56)), w = L / n, cover = look('cloth', 0.36, 0.06, 0.065), back = look('panel', 0.9);
    for (let i = 0; i <= n; i++) { const x = Math.min(L - 0.05, Math.max(0, i * w - 0.025)); solid(S, x, x + 0.05, 0, 0.56, 0.06, 0.34, BLACK); solid(S, x - 0.01, x + 0.06, 0.56, 0.595, 0.02, 0.44, WOOD); }
    for (let i = 0; i < n; i++) { const a = i * w + 0.035, b = a + w - 0.07, y0 = 0.36, y1 = 0.93; if (rnd() < 0.06) continue; S.face([[a, y0, 0.15], [b, y0, 0.15], [b, y1, 0.06], [a, y1, 0.06]], cover).face([[b, y0, 0.08], [a, y0, 0.08], [a, y1, 0], [b, y1, 0]], back).face([[a, y1, 0.06], [b, y1, 0.06], [b, y1, 0], [a, y1, 0]], cover).face([[a, y0, 0.08], [a, y0, 0.15], [a, y1, 0.06], [a, y1, 0]], cover).face([[b, y0, 0.15], [b, y0, 0.08], [b, y1, 0], [b, y1, 0.06]], cover); if (rnd() < 0.72) { solid(S, a, b, 0.42, 0.84, 0.17, 0.26, cover); quad(D, a, b, 0.42, 0.84, 0.262, back); } else solid(S, a, b, 0.4, 0.48, 0.14, Math.min(P, 0.56), cover); }
  },
  pool({ S, D, L, P, H, rnd }) {
    const cloth = look('cloth', 0.07, 0.26, 0.16), rail = look('wood', 1.1, 0.65, 0.4, 0.4); for (const x of [0.14, L - 0.3]) for (const z of [0.12, P - 0.28]) solid(S, x, x + 0.16, 0, H - 0.2, z, z + 0.16, OAK); solid(S, 0.04, L - 0.04, H - 0.24, H - 0.05, 0.04, P - 0.04, OAK); S.face([[0.1, H - 0.03, P - 0.1], [L - 0.1, H - 0.03, P - 0.1], [L - 0.1, H - 0.03, 0.1], [0.1, H - 0.03, 0.1]], cloth);
    solid(S, 0, L, H - 0.06, H, 0, 0.1, rail); solid(S, 0, L, H - 0.06, H, P - 0.1, P, rail); solid(S, 0, 0.1, H - 0.06, H, 0.1, P - 0.1, rail); solid(S, L - 0.1, L, H - 0.06, H, 0.1, P - 0.1, rail); for (const z of [0.1, P - 0.145]) solid(D, 0.13, L - 0.13, H - 0.035, H - 0.004, z, z + 0.045, cloth); for (const x of [0.1, L - 0.145]) solid(D, x, x + 0.045, H - 0.035, H - 0.004, 0.13, P - 0.13, cloth);
    for (const x of [0.09, L / 2, L - 0.09]) for (const z of [0.09, P - 0.09]) lid(D, x, H + 0.002, z, 0.058, BLACK, 12); const hues: V[] = [[0.7, 0.66, 0.54], [0.6, 0.42, 0.06], [0.08, 0.14, 0.4], [0.5, 0.05, 0.04], [0.2, 0.06, 0.24], [0.6, 0.2, 0.04], [0.05, 0.26, 0.12], [0.02, 0.02, 0.02]];
    for (const h of hues) { const x = 0.3 + rnd() * (L - 0.6), z = 0.3 + rnd() * (P - 0.6), r = 0.029, l = metal(...h, 0.2), y = H - 0.03; tube(D, x, y, z, r * 0.5, r, r * 0.6, l); tube(D, x, y + r * 0.6, z, r, r, r * 0.75, l); tube(D, x, y + r * 1.35, z, r, r * 0.45, r * 0.6, l); lid(D, x, y + r * 1.95, z, r * 0.45, l); } D.beam([L * 0.3, H + 0.012, P * 0.2], [L * 0.86, H + 0.012, P * 0.62], 0.02, 0.02, look('wood', 2.6, 2.1, 1.4));
  },
  washers({ S, D, L, P, H, rnd }) {
    const n = Math.max(1, Math.round(L / 0.7)), w = L / n; S.slab(0, L, H + 0.02, H + 0.16, 0, 0.12, STEEL); for (let i = 0; i < n; i++) { const a = i * w + 0.008, b = a + w - 0.016, m = (a + b) / 2, l = shaded(ENAMEL, 0.85 + rnd() * 0.15); S.slab(a, b, 0.05, H, 0, P, l).slab(a + 0.02, b - 0.02, 0, 0.05, 0.05, P - 0.06, BLACK); quad(D, a + 0.02, b - 0.02, H - 0.17, H - 0.03, P + 0.003, metal(0.16, 0.24, 0.3, 0.4)); disc(D, m - 0.18, H - 0.1, P + 0.01, 0.035, CHROME, 10); solid(D, m + 0.12, m + 0.24, H - 0.15, H - 0.05, P, P + 0.05, CHROME); if (rnd() < 0.86) { disc(D, m, 0.42, P + 0.012, 0.225, CHROME, 20); disc(D, m, 0.42, P + 0.02, 0.17, GLASS, 20); pull(D, m + 0.2, 0.41, P + 0.012, 0.05); } else { disc(D, m, 0.42, P + 0.006, 0.2, BLACK, 20); lathe(D, 0.42, P + 0.24, [[m - 0.27, 0.22], [m - 0.24, 0.22]], CHROME, 16); } quad(D, m - 0.07, m + 0.07, H + 0.05, H + 0.13, 0.124, CARD); }
  },
  dryers({ S, D, L, P, H, rnd }) {
    const n = Math.max(1, Math.round(L / 0.82)), w = L / n, h = (H - 0.06) / 2; S.slab(0, L, 0, 0.06, 0, P - 0.05, BLACK); for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) { const a = i * w + 0.006, b = a + w - 0.012, y = 0.06 + j * h, m = (a + b) / 2, l = shaded(ENAMEL, 0.82 + rnd() * 0.16), r = Math.min(w * 0.36, h * 0.34); S.slab(a, b, y + 0.005, y + h - 0.005, 0, P, l); disc(D, m, y + h * 0.42, P + 0.012, r, CHROME, 22); disc(D, m, y + h * 0.42, P + 0.02, r * 0.8, rnd() < 0.85 ? GLASS : BLACK, 22); quad(D, a + 0.03, b - 0.03, y + h - 0.13, y + h - 0.03, P + 0.003, metal(0.3, 0.13, 0.09, 0.4)); disc(D, a + 0.12, y + h - 0.08, P + 0.008, 0.028, CHROME, 10); quad(D, b - 0.24, b - 0.08, y + h - 0.11, y + h - 0.05, P + 0.006, CARD); }
  },
  /** Where the tellers stood: marble, and brass bars up to over your head. */
  grilles(c) {
    const { S, D, L, P, H, rnd } = c; body(c, L, P, H, OAK, MARBLE, 0.07); panels(D, 0, L, 0.12, H - 0.06, P - 0.02, OAK, 0.72); const n = Math.max(1, Math.round(L / 1.25)), w = L / n, y1 = H + 0.92, z = P * 0.62;
    for (let i = 0; i <= n; i++) { const x = Math.min(L - 0.08, Math.max(0, i * w - 0.04)); solid(S, x, x + 0.08, H, y1 + 0.1, z - 0.06, z + 0.06, OAK); } solid(S, -0.02, L + 0.02, y1, y1 + 0.14, z - 0.08, z + 0.08, OAK); solid(D, -0.04, L + 0.04, y1 + 0.14, y1 + 0.19, z - 0.11, z + 0.11, WOOD);
    for (let i = 0; i < n; i++) { const a = i * w + 0.05, b = a + w - 0.1, m = (a + b) / 2, y0 = H + 0.34; for (let x = a + 0.05; x < b; x += 0.075) { const low = Math.abs(x - m) < 0.24 ? y0 : H; if (rnd() > 0.04) solid(D, x - 0.006, x + 0.006, low, y1, z - 0.006, z + 0.006, BRASS); } solid(D, m - 0.27, m + 0.27, y0 - 0.02, y0 + 0.02, z - 0.012, z + 0.012, BRASS); solid(D, a, b, y1 - 0.2, y1 - 0.17, z - 0.01, z + 0.01, BRASS); solid(D, m - 0.15, m + 0.15, y1 + 0.03, y1 + 0.11, z + 0.08, z + 0.086, BRASS); }
  },
  /** Safe deposit boxes, a good many of them forced. */
  boxwall({ S, D, L, H, P, rnd }) {
    const w = 0.24, h = 0.137, n = Math.floor((L - 0.06) / w), m = Math.floor((H - 0.12) / h), l = metal(0.4, 0.4, 0.36, 0.38); S.slab(0, L, 0, H, 0, P, metal(0.2, 0.2, 0.19, 0.5)); const x0 = (L - n * w) / 2;
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = x0 + i * w + 0.006, y = 0.08 + j * h + 0.005, t = rnd(), b = a + w - 0.012, v = y + h - 0.01; if (t < 0.13) { quad(D, a, b, y, v, P + 0.002, BLACK); if (t < 0.08) D.face([[a, y, P + 0.004], [a + 0.09, y, P + 0.2], [a + 0.09, v, P + 0.2], [a, v, P + 0.004]], l).face([[a + 0.09, y, P + 0.2], [a, y, P + 0.004], [a, v, P + 0.004], [a + 0.09, v, P + 0.2]], l); continue; } D.slab(a, b, y, v, P, P + 0.006, shaded(l, 0.86 + rnd() * 0.2)); quad(D, a + 0.02, a + 0.06, v - 0.045, v - 0.02, P + 0.0075, BRASS); quad(D, b - 0.045, b - 0.025, y + 0.05, y + 0.07, P + 0.0075, BLACK); }
  },
  /** Round, a foot thick, and wide open. */
  vaultdoor({ S, D, L, P, H }) {
    const y = H / 2 + 0.02, z = P / 2, r = Math.min(L, H) / 2 - 0.05, n = 28, m = L / 2, l = metal(0.46, 0.46, 0.43, 0.3), ring = (r0: number, z0: number, r1: number, z1: number, k: Look) => { for (let i = 0; i < n; i++) { const a = (i / n) * 2 * Math.PI, b = ((i + 1) / n) * 2 * Math.PI, p = (t: number, q: number, v: number): V => [m + Math.cos(t) * q, y + Math.sin(t) * q, v]; S.face([p(a, r0, z0), p(b, r0, z0), p(b, r1, z1), p(a, r1, z1)], k); } };
    ring(r, 0.02, r, z + 0.02, l); ring(r, z + 0.02, r * 0.86, z + 0.03, shaded(l, 0.8)); ring(r * 0.86, z + 0.03, r * 0.84, P - 0.05, l); disc(S, m, y, P - 0.05, r * 0.84, shaded(l, 0.7), n); solid(S, 0, 0.12, 0, H, 0, P * 0.6, STEEL); for (let i = 0; i < 16; i++) { const a = (i / 16) * 2 * Math.PI; disc(D, m + Math.cos(a) * r * 0.75, y + Math.sin(a) * r * 0.75, P - 0.035, 0.032, CHROME, 8); }
    disc(D, m, y, P - 0.03, r * 0.4, l, 20); for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI + 0.3; D.beam([m - Math.cos(a) * 0.3, y - Math.sin(a) * 0.3, P + 0.02], [m + Math.cos(a) * 0.3, y + Math.sin(a) * 0.3, P + 0.02], 0.026, 0.026, CHROME); } disc(D, m, y, P + 0.045, 0.07, CHROME, 14);
  },
  /** A wall of tools, or the shapes of them. */
  pegs({ S, D, L, P, H, rnd }) {
    S.slab(0, L, 0, 0.08, 0, P - 0.06, BLACK).slab(0, L, 0.08, H - 0.04, 0, P - 0.02, WOOD).slab(-0.02, L + 0.02, H - 0.04, H, 0, P + 0.03, look('wood', 1.7, 1.4, 1.1)); fronts(D, 0.02, L - 0.02, 0.1, H - 0.06, Math.max(1, Math.round(L / 0.62)), 3, P - 0.02, OAK, rnd, BLACK, 0.14); const n = Math.max(1, Math.round(L / 1.45)), w = L / n; for (let i = 0; i < n; i++) hang(D, 'tool_board', (i + 0.5) * w, H + 0.62, 0.022, w - 0.01, 1.02); S.slab(0, L, H + 0.1, H + 1.14, 0, 0.02, look('plywood', 1.1)); casingRound(D, 0, L, H + 0.1, H + 1.14, 0.03, WOOD);
  },
  tirerack({ S, L, P, H, rnd }) {
    const R = 0.335, rows = Math.max(1, Math.floor(H / 0.9)), step = H / rows, l = metal(0.16, 0.24, 0.36, 0.5); for (let x = 0; x <= L + 0.01; x += L / Math.max(1, Math.round(L / 1.6))) { const a = Math.min(L - 0.05, x); for (const z of [0.05, P - 0.1]) solid(S, a, a + 0.05, 0, H, z, z + 0.05, l); }
    for (let j = 0; j < rows; j++) { const y = 0.12 + j * step; for (const z of [0.12, P - 0.17]) solid(S, 0, L, y, y + 0.045, z, z + 0.045, l); for (let x = 0.16; x < L - 0.14;) { const w = 0.2 + rnd() * 0.04; if (rnd() < 0.3) { x += w; continue; } tire(S, x + w / 2, y + R - 0.02, P / 2, R * (0.94 + rnd() * 0.08), w); x += w + 0.006; } }
  },
  /** One post of a car lift, its arms on the floor. */
  lift({ S, D, L, P, H }) { const l = metal(0.16, 0.26, 0.42, 0.45), m = L / 2; solid(S, 0, L, 0, 0.02, -0.1, P + 0.1, STEEL); solid(S, m - 0.15, m + 0.15, 0, H, 0.02, 0.2, l); for (const x of [m - 0.15, m + 0.11]) solid(S, x, x + 0.04, 0, H, 0.2, 0.3, l); solid(S, m - 0.13, m + 0.13, 0.08, 0.75, 0.18, 0.36, metal(0.5, 0.4, 0.08, 0.5)); for (const g of [-1, 1]) { S.beam([m + g * 0.08, 0.16, 0.32], [m + g * 0.75, 0.16, P + 0.72], 0.1, 0.09, l); lid(D, m + g * 0.75, 0.24, P + 0.72, 0.075, RUBBER, 10); tube(D, m + g * 0.75, 0.16, P + 0.72, 0.075, 0.075, 0.08, RUBBER); } solid(D, m - 0.1, m + 0.1, 1.2, 1.55, 0.3, 0.38, STEEL); },
  /** Mirrors, and a shelf with what a barber needs under each. */
  basins({ S, D, L, P, H, rnd }) {
    const n = Math.max(1, Math.round(L / 2.1)), w = L / n; S.slab(0, L, 0, 0.1, 0, P - 0.08, BLACK).slab(0, L, 0.1, H - 0.04, 0, P - 0.03, OAK).slab(-0.01, L + 0.01, H - 0.04, H, 0, P + 0.02, MARBLE); fronts(D, 0.02, L - 0.02, 0.12, H - 0.06, n * 3, 2, P - 0.03, OAK, rnd, BRASS, 0.1);
    for (let i = 0; i < n; i++) { const m = (i + 0.5) * w, y0 = H + 0.16, y1 = H + 1.2; quad(S, m - 0.62, m + 0.62, y0, y1, 0.03, MIRROR); frameIn(D, { from: m - 0.68, to: m + 0.68, y0: y0 - 0.06, y1: y1 + 0.06 }, 0.065, 0.05, 0.03, OAK); lid(D, m + 0.36, H + 0.004, P * 0.5, 0.19, metal(0.8, 0.79, 0.74, 0.2), 16); lid(D, m + 0.36, H + 0.006, P * 0.5, 0.155, metal(0.45, 0.44, 0.4, 0.25), 16); D.beam([m + 0.36, H, 0.08], [m + 0.36, H + 0.17, 0.08], 0.022, 0.022, CHROME).beam([m + 0.36, H + 0.17, 0.08], [m + 0.36, H + 0.15, 0.2], 0.02, 0.02, CHROME); fillShelf(D, 'spirits', m - 0.62, m + 0.05, H, 0.05, 0.22, 0.4, rnd, 0.6); solid(D, m - 0.3, m - 0.22, H + 0.004, H + 0.02, 0.25, 0.42, look('cloth', 0.6, 0.58, 0.5)); }
  },
  /** Sacks on a pallet. */
  pallet({ S, D, L, P, H, rnd, shapes }) {
    const l = look('wood', 2, 1.75, 1.35); for (const x of [0.02, L / 2 - 0.05, L - 0.12]) solid(S, x, x + 0.1, 0, 0.1, 0.02, P - 0.02, l); for (let i = 0; i < 7; i++) solid(S, 0, L, 0.1, 0.12, (i * (P - 0.1)) / 6, (i * (P - 0.1)) / 6 + 0.1, shaded(l, 0.8 + rnd() * 0.25)); const s = shapes('sacks'), sw = s.by[0] * 65535, sh = s.by[1] * 65535, sd = s.by[2] * 65535, size: V = [(L / 2 - 0.03) / sw, 0.95, (P - 0.06) / sd], h = sh * 0.82;
    for (let j = 0; 0.12 + (j + 0.7) * h < H; j++) for (const u of [0.25, 0.75]) { if (0.12 + (j + 1.7) * h > H && rnd() < 0.4) continue; (j ? D : S).thing(s, L * u + (rnd() - 0.5) * 0.05, 0.12 + j * h - s.lo[1], P / 2 + (rnd() - 0.5) * 0.05, (j % 2 ? Math.PI : 0) + (rnd() - 0.5) * 0.12, size, [0.92, 0.88, 0.8]); }
  },
  /** A wire stand you could turn. */
  spinner({ S, D, L, H, rnd, stock }) {
    const m = L / 2, r = L * 0.36; solid(S, m - 0.018, m + 0.018, 0, H, m - 0.018, m + 0.018, CHROME); tube(S, m, 0, m, 0.24, 0.2, 0.04, BLACK); lid(S, m, 0.04, m, 0.2, BLACK); const all = STOCK[stock].goods, flat = all.filter((g) => g.as === 'flat'), step = stock === 'mags' ? 0.33 : 0.19;
    for (let y = 0.35; y < H - step; y += step) for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 2, c = Math.cos(a), s = Math.sin(a), p = (u: number, v: number, w: number): V => [m + u * c + w * s, v, m - u * s + w * c], w = L * 0.4; D.beam(p(-w, y, r), p(w, y, r), 0.007, 0.007, CHROME).beam(p(-w, y + step * 0.4, r + 0.03), p(w, y + step * 0.4, r + 0.03), 0.006, 0.006, CHROME); if (stock === 'tackle' && rnd() < 0.75) { for (let u = -w + 0.05; u < w - 0.03; u += 0.098) for (let j = 0; j < 3; j++) if (rnd() < STOCK[stock].full) { const o = p(u, y + 0.012 + j * 0.036, r - 0.02); D.ware('goods', () => spool(D, o[0], o[1], o[2], 0.043, 0.034, rnd)); } continue; } const g = flat[Math.floor(rnd() * flat.length)]; if (!g) continue; for (let u = -w + g.w / 2; u < w - g.w / 2 + 0.01; u += g.w + 0.012) if (rnd() < STOCK[stock].full) { const h = Math.min(g.h, step * 0.95), sz = h / g.h, q = (g.w * sz) / 2; D.ware('goods', () => pictured(D, g.pic, [p(u - q, y + 0.01, r + 0.024), p(u + q, y + 0.01, r + 0.024), p(u + q, y + h, r - 0.02), p(u - q, y + h, r - 0.02)], 0.7 + rnd() * 0.25)); } }
  },
  /** Small drawers up to the top, each with its card. */
  drawers({ S, D, L, P, H, rnd }) {
    S.slab(0, L, 0, 0.08, 0, P - 0.03, BLACK).slab(0, L, 0.08, H, 0, P - 0.02, OAK).slab(-0.03, L + 0.03, H, H + 0.06, 0, P + 0.03, WOOD); const n = Math.max(2, Math.round(L / 0.3)); fronts(D, 0.02, L - 0.02, 0.1, 0.72, Math.round(n / 2), 2, P - 0.02, OAK, rnd, BRASS, 0.05); const w = (L - 0.04) / n, h = 0.155; for (let i = 0; i < n; i++) for (let y = 0.75, j = 0; y + h < H; y += h, j++) { const a = 0.02 + i * w + 0.008, b = a + w - 0.016, t = rnd(), out = t < 0.07 ? 0.1 + rnd() * 0.1 : 0.014; if (t > 0.975) { quad(D, a, b, y + 0.008, y + h - 0.008, P - 0.018, BLACK); continue; } D.slab(a, b, y + 0.008, y + h - 0.008, P - 0.02, P - 0.02 + out, shaded(OAK, 0.9 + rnd() * 0.25)); quad(D, (a + b) / 2 - 0.045, (a + b) / 2 + 0.045, y + h * 0.56, y + h * 0.82, P - 0.018 + out, CARD); D.slab((a + b) / 2 - 0.03, (a + b) / 2 + 0.03, y + h * 0.26, y + h * 0.42, P - 0.02 + out, P + out, BRASS); }
  },
  /** A checkout: the belt, and shelves for what you had not meant to buy. */
  checkout({ S, D, L, P, H, rnd }) {
    const b = L * 0.62; solid(S, 0, L, 0.08, H - 0.05, 0.08, P - 0.08, PAINTS[1]); solid(S, 0.03, L - 0.03, 0, 0.08, 0.12, P - 0.12, BLACK); solid(S, -0.01, L + 0.01, H - 0.05, H, 0, P, STEEL); S.face([[L - b, H + 0.003, P - 0.14], [L - 0.05, H + 0.003, P - 0.14], [L - 0.05, H + 0.003, 0.14], [L - b, H + 0.003, 0.14]], RUBBER); solid(D, L - b - 0.02, L - b + 0.02, H, H + 0.012, 0.12, P - 0.12, CHROME); for (const z of [0.08, P - 0.12]) solid(D, L - b, L - 0.02, H, H + 0.03, z, z + 0.04, CHROME);
    solid(S, 0.02, 0.06, H, 2.3, 0.02, 0.06, STEEL); solid(D, -0.06, 0.14, 2.3, 2.56, -0.02, 0.1, CARD); D.slab(L, L + 0.02, 0.3, H - 0.1, 0.1, P - 0.1, STEEL); for (const y of [0.32, 0.55]) { S.slab(L * 0.42, L - 0.05, y, y + 0.012, P - 0.08, P + 0.06, STEEL); D.ware('goods', () => fillShelf(D, 'mags', L * 0.44, L - 0.07, y + 0.012, P - 0.08, P + 0.05, 0.4, rnd, 0.35)); }
  },
  popcorn({ S, D, L, P, H }) {
    solid(S, 0, L, 0.16, 0.85, 0, P, RED); for (const z of [0.12, P - 0.12]) for (const x of [0.02, L - 0.06]) lathe(D, 0.12, z, [[x, 0.001], [x, 0.12], [x + 0.04, 0.12], [x + 0.04, 0.001]], RUBBER, 12); solid(S, -0.02, L + 0.02, 0.85, 0.9, -0.02, P + 0.02, CHROME); for (const x of [0, L - 0.03]) for (const z of [0, P - 0.03]) solid(S, x, x + 0.03, 0.9, H - 0.2, z, z + 0.03, RED); solid(S, -0.03, L + 0.03, H - 0.2, H, -0.03, P + 0.03, RED); hang(D, 'sign_popcorn', L / 2, H - 0.1, P + 0.032, L - 0.02, 0.17); hang(D, 'sign_popcorn', L / 2, 0.52, P + 0.004, L - 0.14, (L - 0.14) / 2.77);
    rear(S, 0.03, L - 0.03, 0.9, H - 0.2, 0.012, MIRROR); quad(S, 0.03, L - 0.03, 0.9, H - 0.2, 0.012, MIRROR); tube(D, L * 0.35, 1.32, P * 0.45, 0.13, 0.15, 0.17, CHROME); D.beam([L * 0.35, 1.49, P * 0.45], [L * 0.35, H - 0.2, P * 0.45], 0.02, 0.02, CHROME); solid(D, 0.04, L - 0.04, 0.9, 0.94, 0.04, P - 0.04, metal(0.62, 0.52, 0.3));
  },
  /** Where tickets were sold: a booth with a window. */
  ticket({ S, D, L, P, H }) {
    const l = look('panel', 1), y = 1.02; solid(S, 0, L, 0, y, 0, P, l); panels(D, 0, L, 0.1, y - 0.04, P, l, 0.55); solid(S, -0.03, L + 0.03, y, y + 0.045, -0.03, P + 0.08, MARBLE); for (const x of [0, L - 0.07]) for (const z of [0, P - 0.07]) solid(S, x, x + 0.07, y, H - 0.24, z, z + 0.07, l); solid(S, -0.05, L + 0.05, H - 0.24, H, -0.05, P + 0.05, l); hang(D, 'sign_ticket', L / 2, H - 0.12, P + 0.052, Math.min(L - 0.1, 0.62), 0.22); for (let x = 0.2; x < L - 0.1; x += 0.16) if (Math.abs(x - L / 2) > 0.16) solid(D, x - 0.006, x + 0.006, y + 0.04, H - 0.24, P - 0.04, P - 0.028, BRASS); solid(D, 0.07, L - 0.07, y + 0.42, y + 0.44, P - 0.042, P - 0.026, BRASS);
  },
  oven({ S, D, L, P, H, rnd }) { const n = Math.max(1, Math.round(L / 1.6)), w = L / n; for (let i = 0; i < n; i++) { const a = i * w + 0.02, b = a + w - 0.04; for (const x of [a, b - 0.06]) solid(S, x, x + 0.06, 0, 0.36, 0.06, P - 0.06, BLACK); S.slab(a, b, 0.36, H, 0, P - 0.03, metal(0.42, 0.42, 0.4, 0.38)); for (let j = 0; j < 3; j++) { const y = 0.42 + j * 0.42, open = rnd() < 0.2; if (open) { quad(D, a + 0.05, b - 0.24, y, y + 0.32, P - 0.026, BLACK); solid(D, a + 0.05, b - 0.24, y - 0.02, y + 0.01, P - 0.03, P + 0.26, STEEL); } else D.slab(a + 0.05, b - 0.24, y, y + 0.32, P - 0.03, P, STEEL); solid(D, a + 0.12, b - 0.31, y + 0.27, y + 0.29, P, P + 0.045, CHROME); for (const v of [0.08, 0.2]) disc(D, b - 0.12, y + v, P - 0.02, 0.03, BLACK, 10); } S.slab(a + 0.3, a + 0.55, H, H + 0.3, 0.1, 0.35, STEEL); } },
  /** Boards, two curtains, and what is left of the screen. */
  stage({ S, D, L, P, H, rnd, ceiling }) {
    S.slab(0, L, 0, H, 0, P, look('planks', 0.4, 0.34, 0.3)); S.face([[0, H, P], [L, H, P], [L, H, 0], [0, H, 0]], look('floor', 0.9)); solid(D, 0, L, H - 0.05, H + 0.006, P - 0.03, P + 0.03, BRASS); for (let i = 0; i < 3; i++) solid(S, 0.5, 1.4, 0, H - ((i + 1) * H) / 4, P + i * 0.28, P + (i + 1) * 0.28, look('planks', 0.5, 0.42, 0.36));
    const top = ceiling - 0.25, x0 = 0.9, x1 = L - 0.9, y0 = H + 0.75, y1 = top - 0.2, white = look('cloth', 1.05, 1.02, 0.94), t = x0 + (x1 - x0) * 0.68; S.face([[x0, y0, 0.12], [t - 0.2, y0, 0.12], [t + 0.15, y0 + (y1 - y0) * 0.55, 0.12], [t, y1, 0.12], [x0, y1, 0.12]], white).face([[t + 0.35, y0 + 0.1, 0.34], [x1, y0, 0.12], [x1, y1, 0.12], [t, y1, 0.12], [t + 0.15, y0 + (y1 - y0) * 0.55, 0.12]], white); quad(S, x0 - 0.12, x1 + 0.12, y0 - 0.12, y1 + 0.12, 0.05, BLACK);
    const red = look('cloth', 0.34, 0.05, 0.05), fold = (a: number, b: number, z: number, low: number) => { const n = Math.max(4, Math.round((b - a) / 0.13)), q = (b - a) / n; for (let i = 0; i < n; i++) { const u = a + i * q, o = i % 2 ? 0.09 : 0, e = i % 2 ? 0 : 0.09, sag = low + rnd() * 0.05; S.face([[u, sag, z + o], [u + q, sag, z + e], [u + q, top, z + e], [u, top, z + o]], i % 2 ? red : shaded(red, 0.72)).face([[u + q, sag, z + e], [u, sag, z + o], [u, top, z + o], [u + q, top, z + e]], shaded(red, 0.5)); } }; fold(0, 1.25, 0.5, H + 0.03); fold(L - 1.05, L, 0.5, H + 0.03); fold(0, L, 0.62, top - 0.55); lathe(D, top, 0.6, [[0, 0.025], [L, 0.025]], BLACK, 6);
  },
  /** Crates on a slope, and nothing in them you would want. */
  produce({ S, D, L, P, rnd, shapes }) {
    const g = look('carpet', 0.09, 0.2, 0.1), y0 = 0.52, y1 = 0.92; S.slab(0, L, 0, y0, 0, P, PAINTS[1]); S.face([[0, y0, P], [L, y0, P], [L, y1, 0], [0, y1, 0]], g).face([[0, y0, 0], [0, y0, P], [0, y1, 0]], PAINTS[1]).face([[L, y0, P], [L, y0, 0], [L, y1, 0]], PAINTS[1]); D.slab(0, L, y0 - 0.02, y0 + 0.1, P - 0.01, P + 0.015, WOOD); const c = shapes('crate_wood'), n = Math.floor(L / 0.88), a = Math.atan2(y1 - y0, P); for (let i = 0; i < n; i++) for (const v of [0.3, 0.74]) { if (rnd() < 0.2) continue; const z = P * v; S.thing(c, (i + 0.5) * (L / n), y1 - (y1 - y0) * v + 0.012, z, 0, [0.92, 0.42, 0.92], [0.85, 0.8, 0.72], 0.92, a); if (rnd() < 0.6) for (let k = 0; k < 5; k++) { const x = (i + 0.2 + rnd() * 0.6) * (L / n), q = z + (rnd() - 0.5) * 0.24, r = 0.022 + rnd() * 0.018, y = y1 - ((y1 - y0) * q) / P + 0.03, l = look('leather', 0.12 + rnd() * 0.08, 0.075, 0.035); tube(D, x, y, q, r * 0.6, r, r, l); tube(D, x, y + r, q, r, r * 0.5, r * 0.8, l); } }
    solid(S, 0.1, 0.14, 0.5, 1.75, 0.03, 0.07, WOOD); hang(D, 'floor_sale', 0.36, 1.55, 0.075, 0.52, 0.37, 0.05);
  },
  /** Steps with pots on them. */
  tiers({ S, D, L, P, H, rnd, b }) { const n = P > 1.6 ? 4 : 3, l = look('boards', 0.8, 0.79, 0.7); for (let i = 0; i < n; i++) { const y = (H * (n - i)) / n, z0 = (P * i) / n, z1 = (P * (i + 1)) / n; S.slab(0, L, y - 0.03, y, z0, z1, l).slab(0, L, 0.02, y - 0.03, z0, z1 - 0.05, shaded(l, 0.7)); D.ware('goods', () => { for (let x = 0.15; x < L - 0.1; x += 0.22 + rnd() * 0.26) if (rnd() < 0.72) clayPot(D, x, y, (z0 + z1) / 2, 0.8 + rnd() * 0.55, rnd); }); }
    D.ware('rest', () => { const m = mess(b, L); for (let i = 0; i < n; i++) for (let x = 0; x < L - 0.6; x += 1.2) litter(D, x + 0.05, Math.min(L - 0.05, x + 1.15), (H * (n - i)) / n, (P * i) / n + 0.03, (P * (i + 1)) / n - 0.03, 0.4, m, l); }); },
  /** Boards on iron arms. */
  lumber({ S, L, P, H, rnd }) { const n = Math.max(1, Math.round(L / 1.5)); for (let i = 0; i <= n; i++) { const x = Math.min(L - 0.08, Math.max(0, (L * i) / n - 0.04)); solid(S, x, x + 0.08, 0, H, 0, 0.1, metal(0.3, 0.13, 0.08, 0.7)); for (let y = 0.28; y < H; y += 0.62) solid(S, x + 0.01, x + 0.07, y, y + 0.06, 0.1, P - 0.04, metal(0.3, 0.13, 0.08, 0.7)); } for (let y = 0.34; y < H - 0.05; y += 0.62) for (let j = 0, layers = 1 + Math.floor(rnd() * 3); j < layers; j++) for (let z = 0.14; z < P - 0.2;) { const w = 0.09 + rnd() * 0.14; if (rnd() < 0.7) { const a = rnd() * 0.3, b = L - rnd() * L * 0.35, t = 0.7 + rnd() * 0.5; solid(S, a, b, y + j * 0.045, y + j * 0.045 + 0.04, z, z + w, look('wood', 2.4 * t, 1.95 * t, 1.35 * t)); } z += w + 0.012; } },
  hay({ S, D, L, P, H, rnd }) { const w = 1, h = 0.4, d = P / 2, l = look('carpet', 0.62, 0.45, 0.2); for (let j = 0; j < Math.round(H / h); j++) for (let i = 0; i < Math.floor(L / w); i++) for (let k = 0; k < 2; k++) { if (j && rnd() < 0.16) continue; const x = i * (L / Math.floor(L / w)) + 0.02 + rnd() * 0.04, z = k * d + 0.015, t = shaded(l, 0.75 + rnd() * 0.3); solid(S, x, x + L / Math.floor(L / w) - 0.05, j * h, j * h + h - 0.012, z, z + d - 0.03, t); for (const u of [0.28, 0.7]) solid(D, x + u * w, x + u * w + 0.012, j * h - 0.002, j * h + h - 0.006, z - 0.004, z + d - 0.026, metal(0.5, 0.2, 0.08)); } },
  kegs({ S, L, P, H, rnd }) { const r = 0.19, l = metal(0.48, 0.48, 0.46, 0.32); for (let j = 0; j < Math.floor(H / 0.55); j++) for (let x = r + 0.02; x < L - r + 0.01; x += r * 2 + 0.03) for (let z = r + 0.02; z < P - r + 0.01; z += r * 2 + 0.03) { if (j && rnd() < 0.4) continue; const y = j * 0.55; tube(S, x, y, z, r * 0.9, r * 0.9, 0.05, l); tube(S, x, y + 0.05, z, r * 0.94, r, 0.12, l); tube(S, x, y + 0.17, z, r, r, 0.2, l); tube(S, x, y + 0.37, z, r, r * 0.92, 0.1, l); tube(S, x, y + 0.47, z, r * 0.9, r * 0.9, 0.05, l); lid(S, x, y + 0.5, z, r * 0.9, shaded(l, 0.6)); } },
  jukebox({ S, D, L, P, H }) { const l = look('panel', 1.1), n = 10, m = L / 2, y = H - m, arch = (r: number, z: number): V[] => [[m - r, 0.06, z], [m + r, 0.06, z], ...Array.from({ length: n + 1 }, (_, i): V => { const a = (i / n) * Math.PI; return [m + Math.cos(a) * r, y + Math.sin(a) * r, z]; })]; S.face(arch(m, P), l); const a = arch(m, P), b = arch(m, 0); for (let i = 1; i < a.length; i++) if (i > 0) S.face([a[i], b[i], b[(i + 1) % a.length], a[(i + 1) % a.length]], shaded(l, 0.85)); const ring = (r0: number, r1: number, z: number, k: Look) => { for (let i = 0; i < n; i++) { const u = (i / n) * Math.PI, v = ((i + 1) / n) * Math.PI, p = (t: number, r: number): V => [m + Math.cos(t) * r, y + Math.sin(t) * r, z]; D.face([p(u, r0), p(u, r1), p(v, r1), p(v, r0)], k); } }; ring(m * 0.72, m * 0.9, P + 0.012, metal(0.5, 0.22, 0.05, 0.2)); quad(D, m * 0.1, m * 0.28, 0.2, y, P + 0.012, metal(0.5, 0.22, 0.05, 0.2)); quad(D, L - m * 0.28, L - m * 0.1, 0.2, y, P + 0.012, metal(0.5, 0.22, 0.05, 0.2)); quad(D, m * 0.36, L - m * 0.36, y - 0.02, y + m * 0.45, P + 0.012, GLASS); for (let i = 0; i < 9; i++) quad(D, m * 0.38, L - m * 0.38, y - 0.12 - i * 0.012 - 0.008, y - 0.12 - i * 0.012, P + 0.013, CARD); for (let x = m * 0.4; x < L - m * 0.38; x += 0.035) D.slab(x, x + 0.012, 0.16, y - 0.32, P, P + 0.014, CHROME); solid(D, m * 0.34, L - m * 0.34, y - 0.3, y - 0.26, P, P + 0.05, CHROME); },
  steelbench({ S, D, L, P, H, rnd, shapes }) { const l = metal(0.44, 0.44, 0.42, 0.3); solid(S, 0, L, H - 0.045, H, 0, P, l); for (const x of [0.04, L - 0.08]) for (const z of [0.04, P - 0.08]) solid(S, x, x + 0.04, 0, H - 0.04, z, z + 0.04, STEEL); solid(S, 0.03, L - 0.03, 0.2, 0.225, 0.03, P - 0.03, l); const pot = shapes('pot'), h = pot.by[1] * 65535; for (let x = 0.35; x < L - 0.2; x += 0.45 + rnd() * 0.5) if (rnd() < 0.6) D.thing(pot, x, (rnd() < 0.4 ? H : 0.225) - pot.lo[1] * Math.min(1, 0.5 / h), P * (0.35 + rnd() * 0.3), rnd() * 6, Math.min(1, 0.5 / h)); },
  sink({ S, D, L, P, H }) { const l = metal(0.46, 0.46, 0.44, 0.3); for (const x of [0.04, L - 0.08]) for (const z of [0.04, P - 0.08]) solid(S, x, x + 0.04, 0, H - 0.04, z, z + 0.04, STEEL); S.slab(0, L, H - 0.3, H, P - 0.02, P, l).slab(0, 0.02, H - 0.3, H, 0, P, l).slab(L - 0.02, L, H - 0.3, H, 0, P, l).slab(0, L, H, H + 0.3, 0, 0.02, l); const w = L * 0.36, holes: [number, number][] = [[0.06, 0.06 + w], [0.12 + w, 0.12 + w * 2]]; let at = 0; const top = (a: number, b: number, z0: number, z1: number) => S.face([[a, H, z1], [b, H, z1], [b, H, z0], [a, H, z0]], l); for (const [a, b] of holes) { top(at, a, 0, P); top(a, b, 0, 0.1); top(a, b, P - 0.07, P); const z0 = 0.1, z1 = P - 0.07, y = H - 0.26; S.face([[a, y, z1], [b, y, z1], [b, y, z0], [a, y, z0]], shaded(l, 0.5)); quad(S, a, b, y, H, z0, shaded(l, 0.7)); rear(S, a, b, y, H, z1, shaded(l, 0.7)); S.face([[a, y, z1], [a, y, z0], [a, H, z0], [a, H, z1]], shaded(l, 0.6)).face([[b, y, z0], [b, y, z1], [b, H, z1], [b, H, z0]], shaded(l, 0.6)); at = b; } top(at, L, 0, P); D.beam([0.09 + w, H, 0.06], [0.09 + w, H + 0.26, 0.06], 0.026, 0.026, CHROME).beam([0.09 + w, H + 0.26, 0.06], [0.05 + w, H + 0.22, 0.26], 0.022, 0.022, CHROME); },
  /** Fire hoses, each rolled up flat, standing side by side on two shelves. */
  hoses({ S, D, L, P, H, rnd }) {
    const l = metal(0.45, 0.1, 0.07, 0.5), rows = 2, step = (H - 0.1) / rows; for (const x of [0, L - 0.05]) for (const z of [0, P - 0.05]) solid(S, x, x + 0.05, 0, H, z, z + 0.05, l);
    for (let j = 0; j < rows; j++) { const y = 0.1 + j * step; solid(S, 0, L, y, y + 0.03, 0, P, l); for (let x = 0.1; x < L - 0.16; x += 0.115) { if (rnd() < 0.42) continue; const r = Math.min(P * 0.47, step * 0.42) * (0.88 + rnd() * 0.12), tan = rnd() < 0.7 ? metal(0.62, 0.55, 0.38) : metal(0.52, 0.2, 0.13), w = 0.075, c = y + 0.035 + r; for (const [k, a] of [[1, 1], [0.8, 0.86], [0.6, 1], [0.4, 0.86], [0.2, 1]]) lathe(D, c, P / 2, [[x + (1 - a) * 0.03, 0.001], [x + (1 - a) * 0.03, r * k], [x + w - (1 - a) * 0.03, r * k], [x + w - (1 - a) * 0.03, 0.001]], tan, 16); solid(D, x + 0.01, x + w - 0.01, c - 0.03, c + 0.03, P / 2 - 0.03, P / 2 + 0.03, BRASS); } }
  },
  compressor({ S, D, L, P }) { const l = metal(0.36, 0.08, 0.06, 0.45), z = P / 2, r = Math.min(0.24, P * 0.45), y = 0.2 + r; lathe(S, y, z, [[0.04, 0.001], [0.05, r * 0.7], [0.14, r], [L - 0.14, r], [L - 0.05, r * 0.7], [L - 0.04, 0.001]], l, 14); for (const x of [0.2, L - 0.26]) solid(S, x, x + 0.06, 0, 0.26, z - r * 0.7, z + r * 0.7, BLACK); solid(S, 0.2, L - 0.2, y + r - 0.02, y + r + 0.02, z - 0.16, z + 0.16, STEEL); solid(S, 0.28, 0.62, y + r + 0.02, y + r + 0.3, z - 0.13, z + 0.13, STEEL); for (let i = 0; i < 6; i++) solid(D, 0.26, 0.64, y + r + 0.06 + i * 0.04, y + r + 0.068 + i * 0.04, z - 0.15, z + 0.15, BLACK); lathe(S, y + r + 0.15, z, [[L - 0.56, 0.001], [L - 0.55, 0.12], [L - 0.24, 0.12], [L - 0.23, 0.001]], BLACK, 12); },
  freezer({ S, D, L, P, H }) { solid(S, 0, L, 0.06, H - 0.1, 0, P, ENAMEL); solid(S, 0.03, L - 0.03, 0, 0.06, 0.04, P - 0.04, BLACK); solid(S, -0.012, L + 0.012, H - 0.09, H, -0.005, P + 0.012, shaded(ENAMEL, 0.94)); hang(D, 'ice', L / 2, H * 0.46, P + 0.004, Math.min(0.5, L * 0.36), Math.min(0.5, L * 0.36)); solid(D, L / 2 - 0.1, L / 2 + 0.1, H - 0.07, H - 0.045, P + 0.012, P + 0.04, CHROME); },
  /** Boards on posts, both sides open, full of boxes. */
  racks(c) { const { S, D, L, P, H, rnd, stock } = c, l = look('wood', 1.9, 1.6, 1.2), m = Math.max(1, Math.round(L / 1.6)), n = Math.round((H - 0.1) / 0.55); for (let i = 0; i <= m; i++) { const x = Math.min(L - 0.05, Math.max(0, (L * i) / m - 0.025)); for (const z of [0, P - 0.05]) solid(S, x, x + 0.05, 0, H, z, z + 0.05, l); } for (let j = 0; j < n; j++) { const y = 0.08 + j * 0.55; solid(S, 0, L, y, y + 0.025, 0, P, l); D.ware('goods', () => { for (let i = 0; i < m; i++) fillShelf(D, stock, (L * i) / m + 0.04, (L * (i + 1)) / m - 0.04, y + 0.025, P * 0.3, P, 0.5, rnd, 0.72); }); }
    D.ware('rest', () => { const o = mess(c.b, L); for (let j = 0; j < n; j++) for (let i = 0; i < m; i++) litter(D, (L * i) / m + 0.04, (L * (i + 1)) / m - 0.04, 0.105 + j * 0.55, 0.03, P - 0.01, 0.5, o, l); }); },
  /** An empty box somebody dropped, its flaps open. */
  carton({ S, D, L, P, H, rnd }) {
    const l = look('plain', 0.4, 0.27, 0.15, 0.92), dark = shaded(l, 0.62), t = 0.008, tape = look('plain', 0.52, 0.42, 0.26, 0.5); solid(S, 0, L, 0, t, 0, P, dark); solid(S, 0, L, 0, H, 0, t, l); solid(S, 0, L, 0, H, P - t, P, l); solid(S, 0, t, 0, H, t, P - t, l); solid(S, L - t, L, 0, H, t, P - t, l); quad(D, L / 2 - 0.025, L / 2 + 0.025, 0, H, P + 0.001, tape);
    const flap = (a: V, b: V, x: number, z: number, long: number) => { const drop = -0.4 + rnd() * 1.1, o = Math.cos(drop) * long, h = Math.sin(drop) * long, f: V[] = [a, b, [b[0] + x * o, b[1] - h, b[2] + z * o], [a[0] + x * o, a[1] - h, a[2] + z * o]]; S.face(f, l).face([...f].reverse(), shaded(l, 0.8)); };
    flap([0, H, P], [L, H, P], 0, 1, P * 0.48); flap([L, H, 0], [0, H, 0], 0, -1, P * 0.48); flap([L, H, P], [L, H, 0], 1, 0, P * 0.48); flap([0, H, 0], [0, H, P], -1, 0, P * 0.48);
  },
  /** A shopping cart on its side: its wheels at the back, the mouth of its basket at the front. */
  cart({ S, D, L, P, H }) {
    const at = (u: number, v: number, w: number): V => [u * L, 0.012 + v * (H - 0.024), w * P], low = 0.5, wire = (a: V, b: V, r = 0.0065) => D.beam(a, b, r, r, CHROME), rail = (a: V, b: V) => S.beam(a, b, 0.024, 0.024, CHROME);
    /** Round the basket at `k` of its depth: it gets narrower towards the floor of it. */
    const ring = (k: number): V[] => { const u0 = 0.16 * (1 - k), u1 = 1 - 0.1 * (1 - k), v = 0.09 * (1 - k), w = low + (1 - low) * k; return [at(u0, v, w), at(u1, v + 0.05, w), at(u1, 0.95 - v, w), at(u0, 1 - v, w)]; }, mix = (a: V, b: V, t: number): V => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t], lo = ring(0), hi = ring(1);
    for (const k of [0.2, 0.4, 0.6, 0.8]) { const r = ring(k); r.forEach((p, i) => wire(p, r[(i + 1) % 4])); } for (const r of [lo, hi]) r.forEach((p, i) => S.beam(p, r[(i + 1) % 4], 0.013, 0.013, CHROME));
    for (let i = 0; i < 4; i++) { const n = i % 2 ? 7 : 13; for (let j = 0; j <= n; j++) wire(mix(lo[i], lo[(i + 1) % 4], j / n), mix(hi[i], hi[(i + 1) % 4], j / n)); } for (let j = 1; j < 9; j++) wire(mix(lo[0], lo[1], j / 9), mix(lo[3], lo[2], j / 9)); for (let j = 1; j < 5; j++) wire(mix(lo[0], lo[3], j / 5), mix(lo[1], lo[2], j / 5));
    for (const v of [0.12, 0.88]) { rail(at(0.1, v, 0.12), at(0.95, v * 0.8 + 0.1, 0.12)); rail(at(0.1, v, 0.12), at(0.16, v, low)); rail(at(0.16, v, low), at(0.02, v, 0.97)); rail(at(0.95, v * 0.8 + 0.1, 0.12), at(0.6, v, low)); } rail(at(0.1, 0.12, 0.12), at(0.1, 0.88, 0.12));
    S.beam(at(0, 0.04, 0.985), at(0, 0.96, 0.985), 0.034, 0.034, RED); for (const [u, v] of [[0.12, 0.12], [0.12, 0.88], [0.93, 0.2], [0.93, 0.8]]) { const [x, y, z] = at(u, v, 0.055); D.beam([x, y - 0.014, z], [x, y + 0.014, z], 0.1, 0.1, RUBBER); D.beam([x, y, z], at(u, v, 0.12), 0.03, 0.02, STEEL); }
  },
  /** A brass post, and a rope to the next. */
  post({ S, D, L, H }) { const m = L / 2; tube(S, m, 0, m, 0.15, 0.13, 0.03, BRASS); lid(S, m, 0.03, m, 0.13, BRASS, 12); tube(S, m, 0.03, m, 0.02, 0.02, H - 0.08, BRASS); tube(D, m, H - 0.05, m, 0.035, 0.03, 0.05, BRASS); lid(D, m, H, m, 0.03, BRASS); const l = look('cloth', 0.32, 0.05, 0.05); for (let i = 0; i < 8; i++) { const p = (t: number): V => [m + t * 1.6, H - 0.12 - Math.sin(t * Math.PI) * 0.3, m]; D.beam(p(i / 8), p((i + 1) / 8), 0.032, 0.032, l); } },
  /** A rack that held long guns. All of them are gone. */
  guns({ S, D, L, P, H }) {
    S.slab(0, L, 0, 0.7, 0, P, OAK).slab(-0.02, L + 0.02, 0.7, 0.74, 0, P + 0.03, WOOD).slab(0, L, 0.74, H, 0, 0.03, look('panel', 0.75)).slab(-0.02, L + 0.02, H, H + 0.06, 0, P * 0.8, WOOD); panels(D, 0, L, 0.08, 0.68, P, OAK, 0.8); const n = Math.max(1, Math.round(L / 1.65)), w = L / n, felt = look('cloth', 0.06, 0.13, 0.085);
    for (let i = 0; i <= n; i++) { const x = Math.min(L - 0.07, Math.max(0, i * w - 0.035)); solid(S, x, x + 0.07, 0.74, H, 0, P * 0.62, OAK); }
    // a rail with a notch for each barrel, and a groove for each butt
    solid(S, 0, L, H - 0.36, H - 0.27, 0.03, 0.055, felt); solid(S, 0, L, 0.74, 0.765, 0.03, P * 0.58, felt); for (let x = 0.1; x < L - 0.05; x += 0.125) { solid(D, x - 0.026, x + 0.026, H - 0.35, H - 0.28, 0.05, 0.125, WOOD); solid(D, x - 0.02, x + 0.02, 0.76, 0.8, 0.05, P * 0.56, WOOD); } D.beam([0.05, H - 0.42, 0.1], [L * 0.45, H - 0.45, 0.11], 0.014, 0.014, STEEL).beam([L * 0.45, H - 0.45, 0.11], [L * 0.47, 0.8, 0.16], 0.014, 0.014, STEEL); },
  boiler({ S, D, L, P, H, ceiling }) { const m = L / 2, z = P / 2, r = 0.36, l = metal(0.5, 0.47, 0.38, 0.5); tube(S, m, 0.12, z, r, r, H - 0.6, l); tube(S, m, H - 0.48, z, r, r * 0.4, 0.14, l); tube(S, m, 0, z, r * 0.9, r * 0.9, 0.12, BLACK); solid(S, m - 0.055, m + 0.055, H - 0.36, ceiling, z - 0.055, z + 0.055, STEEL); solid(D, m - 0.13, m + 0.13, 0.2, 0.44, z + r * 0.86, z + r + 0.03, STEEL); for (const x of [m - 0.24, m + 0.24]) D.beam([x, H - 0.6, z], [x, ceiling, z], 0.03, 0.03, BRASS); quad(D, m - 0.1, m + 0.1, 0.9, 1.15, z + r + 0.004, CARD); },
};
/** A board all round a picture. */
function casingRound(k: Kit, x0: number, x1: number, y0: number, y1: number, w: number, l: Look) { k.slab(x0, x1, y1, y1 + w, 0, 0.035, l).slab(x0, x1, y0 - w, y0, 0, 0.035, l).slab(x0 - w, x0, y0 - w, y1 + w, 0, 0.035, l).slab(x1, x1 + w, y0 - w, y1 + w, 0, 0.035, l); }
/** A picture on any flat piece. */
function pictured(k: Kit, id: Pic, p: [V, V, V, V], light: number) { const { layer, part } = pic(id); k.picture(p, { layer, tint: [light, light, light], rough: 0.6 }, part); }

/** How it is made, when its plan does not say. */
export function fitOf(s: Inside, b: Block): Fit | null {
  if (b.fit) return b.fit; const thin = Math.min(b.x1 - b.x0, b.d1 - b.d0);
  return b.what === 'shelf' ? (b.to || thin < 0.55 ? 'rack' : 'gondola') : b.what === 'counter' && b.spot !== 'cupboard' ? (s.plan === 'diner' ? 'bar' : 'panelled') : null;
}
/** The storeroom's shelves are one piece each (`things.ts`): how high their boards are (m). */
const BOARDS: Partial<Record<ThingName, readonly [low: number, ...number[]]>> = { shelves_steel: [0.131, 1.649, 0.636, 1.143], rack: [0.43, 1.41, 0.92] };
/** You see from outside what is on it: drawn bare when there is nothing (`loot/shelves.ts`). */
export const showsAll = (s: Inside, b: Block): boolean => isOpen(fitOf(s, b)) || (!!b.thing && b.thing in BOARDS);
/** Cartons on the shelves of a storeroom, or what is left there without them. */
export function onBoards({ trim: D }: Pair, s: Inside, b: Block, shapes: Shapes) {
  const ys = b.thing && BOARDS[b.thing]; if (!ys) return; const rnd = mess(b, 1), [L, P] = frameOf(s, b, b.to ?? 'd-', b.y0, D), q = shapes('box'), w = q.by[0] * 65535, size = Math.min(0.72, (P - 0.04) / (q.by[2] * 65535), 0.4 / (q.by[1] * 65535));
  if (b.spot) D.ware('goods', () => { for (const y of ys.slice(0, 2)) for (let x = 0.08 + (w * size) / 2; x < L - 0.06 - (w * size) / 2; x += w * size + 0.03 + rnd() * 0.12) if (rnd() < 0.8) D.thing(q, x, y - q.lo[1] * size, P / 2, (rnd() - 0.5) * 0.25, size); });
  D.ware('rest', () => { for (const y of ys) litter(D, 0.05, L - 0.05, y, 0.05, P - 0.05, 0.4, rnd, null); });
}
const USUAL: Partial<Record<Inside['plan'], Stock[]>> = { store: ['food', 'tins', 'house', 'drinks', 'pets', 'food'], diner: ['spirits', 'tins'], clinic: ['drug'], workshop: ['hardware', 'auto'] };
/** Draws it. False when this is not a thing made here. */
export function fitOut({ shell: S, trim: D }: Pair, s: Inside, b: Block, rnd: () => number, shapes: Shapes): boolean {
  const fit = fitOf(s, b); if (!fit) return false; const usual = USUAL[s.plan] ?? ['odds'], stock = b.stock ?? usual[Math.floor(rnd() * usual.length)], H = b.y1 - b.y0, rest = { S, D, H, rnd, b, shapes, stock, ceiling: s.ceiling - b.y0 };
  const long = b.d1 - b.d0 > b.x1 - b.x0;
  if (fit === 'gondola') { const m = long ? (b.x0 + b.x1) / 2 : (b.d0 + b.d1) / 2; for (const to of (long ? ['x+', 'x-'] : ['d-', 'd+']) as To[]) { const r = to === 'x+' ? { ...b, x0: m } : to === 'x-' ? { ...b, x1: m } : to === 'd-' ? { ...b, d1: m } : { ...b, d0: m }, [L, P] = frameOf(s, r, to, b.y0, S, D); rack({ ...rest, L, P }, L, P, H, stock); } return true; }
  const [L, P] = frameOf(s, b, b.to ?? (long ? 'x+' : 'd-'), b.y0, S, D), c = { ...rest, L, P }; if (fit === 'rack') rack(c, L, P, H, stock); else MAKE[fit](c); return true;
}
