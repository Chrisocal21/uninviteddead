/** What was for sale: boxes, tins, bottles and books with made-up labels, set out along a shelf the way eighteen years and the looters left them. Drawn in the frame of whatever they stand on: it faces +z. */
import { look } from '../build/skins';
import { LEFT } from '../loot/shops';
import type { Kit, Look } from './kit';
import type { Stock } from './lay';
import { aspect, pic, type Pic } from './pictures';

type V = [number, number, number];
type Part = readonly [number, number, number, number];
/** `flat`: a packet or a paper that leans. `row`: a run of spines. `end`: a long box seen from its end. `spool`: fishing line, and its picture does not count. */
type Good = { pic: Pic; as: 'box' | 'bag' | 'can' | 'bottle' | 'jug' | 'flat' | 'row' | 'end' | 'spool'; w: number; h: number; d: number };
const TIN = look('plain', 0.5, 0.5, 0.48, 0.34);
/** `w`: how wide, or how thick when it is round. How high follows from its picture. */
const good = (id: Pic, as: Good['as'], w: number, d = 0.06): Good => ({ pic: id, as, w, d: as === 'can' || as === 'bottle' || as === 'jug' ? w : d, h: as === 'can' ? (Math.PI * w) / aspect(id) : as === 'bottle' ? 0.29 : as === 'jug' ? 0.27 : w / aspect(id) });
const cans = (w: number, ...ids: Pic[]) => ids.map((i) => good(i, 'can', w)), boxes = (w: number, d: number, ...ids: Pic[]) => ids.map((i) => good(i, 'box', w, d)), bags = (w: number, d: number, ...ids: Pic[]) => ids.map((i) => good(i, 'bag', w, d));
/** `full`: how much of the shelf still has something on it. `gap`: how far apart its boards are (m). */
export const STOCK: Record<Stock, { goods: Good[]; full: number; gap: number }> = {
  food: { full: LEFT.food, gap: 0.36, goods: [...boxes(0.19, 0.06, 'box_oats', 'box_flakes', 'box_puffs'), ...boxes(0.15, 0.05, 'box_pancake'), ...boxes(0.12, 0.04, 'box_noodles'), ...boxes(0.2, 0.07, 'box_crackers'), ...boxes(0.13, 0.07, 'box_tea'), ...bags(0.14, 0.09, 'bag_flour', 'bag_rice', 'bag_sugar'), ...bags(0.2, 0.09, 'bag_chips'), good('can_coffee', 'can', 0.12), good('jug_syrup', 'bottle', 0.07), good('jug_vinegar', 'bottle', 0.075), good('jug_ketchup', 'bottle', 0.065), good('jug_mustard', 'bottle', 0.06)] },
  tins: { full: LEFT.tins, gap: 0.32, goods: [...cans(0.075, 'can_soup', 'can_corn', 'can_peas', 'can_peach', 'can_chili', 'can_stew'), ...cans(0.086, 'can_fish'), good('can_coffee', 'can', 0.12)] },
  drinks: { full: LEFT.drinks, gap: 0.34, goods: [...cans(0.066, 'can_lemon', 'can_root', 'can_beer'), good('jug_water', 'jug', 0.12)] },
  house: { full: LEFT.house, gap: 0.36, goods: [...boxes(0.17, 0.06, 'box_soap', 'box_soapflakes'), good('jug_soap', 'jug', 0.11), ...boxes(0.22, 0.13, 'pack_towel'), ...boxes(0.24, 0.11, 'pack_tissue'), ...boxes(0.075, 0.07, 'bulb'), ...boxes(0.06, 0.03, 'cells_d')] },
  pets: { full: LEFT.pets, gap: 0.6, goods: [...bags(0.36, 0.13, 'bag_dog', 'bag_coal'), ...boxes(0.17, 0.06, 'box_dog')] },
  drug: { full: LEFT.drug, gap: 0.27, goods: [...boxes(0.095, 0.035, 'med_aspirin', 'med_cold', 'med_bands', 'med_vit', 'med_gauze', 'med_drops'), ...cans(0.055, 'med_rx'), ...boxes(0.18, 0.09, 'pack_tissue')] },
  hardware: { full: LEFT.hardware, gap: 0.33, goods: [...boxes(0.13, 0.07, 'nails_a', 'nails_b'), ...boxes(0.075, 0.07, 'bulb'), ...boxes(0.06, 0.03, 'cells_d'), ...cans(0.12, 'paint_white')] },
  paint: { full: LEFT.paint, gap: 0.31, goods: cans(0.17, 'paint_white', 'paint_red', 'paint_white', 'paint_green') },
  auto: { full: LEFT.auto, gap: 0.33, goods: [...boxes(0.115, 0.06, 'oil'), ...boxes(0.14, 0.08, 'coolant'), ...boxes(0.06, 0.03, 'cells_d')] },
  seed: { full: LEFT.seed, gap: 0.26, goods: (['seed_corn', 'seed_beet', 'seed_tomato', 'seed_squash'] as Pic[]).map((i) => good(i, 'flat', 0.09, 0.05)) },
  shoes: { full: LEFT.shoes, gap: 0.37, goods: [good('shoe_end', 'end', 0.2, 0.31)] },
  books: { full: LEFT.books, gap: 0.285, goods: [good('spines_old', 'row', 0.95, 0.15), good('spines_mixed', 'row', 0.95, 0.14)] },
  video: { full: LEFT.video, gap: 0.26, goods: [good('spines_video', 'row', 0.95, 0.11)] },
  ammo: { full: LEFT.ammo, gap: 0.22, goods: [...boxes(0.1, 0.06, 'shells_red'), ...boxes(0.085, 0.05, 'rounds_box')] },
  spirits: { full: LEFT.spirits, gap: 0.37, goods: [good('jug_rye', 'bottle', 0.08), good('jug_gin', 'bottle', 0.075), good('jug_plum', 'bottle', 0.075)] },
  mags: { full: LEFT.mags, gap: 0.32, goods: (['mag_angler', 'mag_timber', 'mag_kitchen', 'mag_engine'] as Pic[]).map((i) => good(i, 'flat', 0.21, 0.07)) },
  bread: { full: LEFT.bread, gap: 0.33, goods: boxes(0.26, 0.12, 'bread') },
  boxes: { full: LEFT.boxes, gap: 0.4, goods: [good('shoe_end', 'end', 0.3, 0.34)] },
  odds: { full: LEFT.odds, gap: 0.42, goods: [good('spines_mixed', 'row', 0.5, 0.14), good('spines_video', 'row', 0.5, 0.11), ...boxes(0.24, 0.11, 'pack_tissue'), good('jug_plum', 'bottle', 0.08)] },
  tackle: { full: LEFT.tackle, gap: 0.3, goods: [{ pic: 'cells_d', as: 'spool', w: 0.09, h: 0.034, d: 0.09 }, { pic: 'cells_d', as: 'spool', w: 0.075, h: 0.03, d: 0.075 }, good('mag_angler', 'flat', 0.17, 0.06), ...boxes(0.1, 0.06, 'nails_b')] },
  pots: { full: LEFT.pots, gap: 0.42, goods: [good('seed_corn', 'flat', 0.09)] },
};

const lit = (light: number, layer: Look['layer'], rough: number): Look => ({ layer, tint: [light, light, light], rough });
/** A box with its picture on the front. Its other sides take the color of the picture's edge. (x, z): the middle of its front, before it is turned. */
export function boxOf(k: Kit, id: Pic, x: number, y: number, z: number, w: number, h: number, d: number, yaw = 0, light = 1, rough = 0.8) {
  const { layer, part: [u0, v0, u1, v1] } = pic(id), c = Math.cos(yaw), s = Math.sin(yaw), l = lit(light, layer, rough), e = lit(light * 0.86, layer, rough), q = (a: number, b: number, v: number): V => [x + a * c + b * s, y + v, z - a * s + b * c], m = w / 2, edge: Part = [u0, v0, u0 + (u1 - u0) * 0.05, v1], cap: Part = [u0, v1 - (v1 - v0) * 0.05, u1, v1];
  k.picture([q(-m, 0, 0), q(m, 0, 0), q(m, 0, h), q(-m, 0, h)], l, [u0, v0, u1, v1]).picture([q(-m, -d, 0), q(-m, 0, 0), q(-m, 0, h), q(-m, -d, h)], e, edge).picture([q(m, 0, 0), q(m, -d, 0), q(m, -d, h), q(m, 0, h)], e, edge).picture([q(-m, 0, h), q(m, 0, h), q(m, -d, h), q(-m, -d, h)], l, cap);
}
/** A paper or plastic bag: fat in the middle, pinched at the top. */
function bag(k: Kit, id: Pic, x: number, y: number, z: number, w: number, h: number, d: number, yaw: number, light: number) {
  const { layer, part: [u0, v0, u1, v1] } = pic(id), c = Math.cos(yaw), s = Math.sin(yaw), l = lit(light, layer, 0.7), e = lit(light * 0.85, layer, 0.7), zc = z - d / 2, p = (a: number, b: number, v: number): V => [x + a * c + b * s, y + v, zc - a * s + b * c], m = w / 2;
  const rows: [number, number, number][] = [[0, 0.42, 0.94], [0.45, 0.56, 1], [0.86, 0.3, 0.95], [1, 0.06, 0.92]];
  for (let i = 1; i < rows.length; i++) { const [a, b0, w0] = rows[i - 1], [t, b1, w1] = rows[i], va = v0 + (v1 - v0) * a, vb = v0 + (v1 - v0) * t; k.picture([p(-m * w0, b0 * d, a * h), p(m * w0, b0 * d, a * h), p(m * w1, b1 * d, t * h), p(-m * w1, b1 * d, t * h)], l, [u0, va, u1, vb]); for (const g of [-1, 1]) { const f = [p(g * m * w0, g * b0 * d, a * h), p(g * m * w0, -g * b0 * d, a * h), p(g * m * w1, -g * b1 * d, t * h), p(g * m * w1, g * b1 * d, t * h)] as [V, V, V, V]; k.picture(f, e, [u0, va, u0 + (u1 - u0) * 0.05, vb]); } }
}
/** A round piece from `y0`, `r0` thick at the bottom and `r1` at the top. `part`: a label round it with its front twice, or null. `half`: only the side you see on a shelf. `turn`: in eighths. */
export function tube(k: Kit, x: number, y0: number, z: number, r0: number, r1: number, h: number, l: Look, part: Part | null = null, half = false, turn = 0) {
  const n = 8, at = (i: number, r: number, y: number): V => { const a = ((i - 2) * Math.PI) / 4; return [x + Math.sin(a) * r, y, z + Math.cos(a) * r]; };
  for (let i = 0; i < (half ? 4 : n); i++) { const f: [V, V, V, V] = [at(i, r0, y0), at(i + 1, r0, y0), at(i + 1, r1, y0 + h), at(i, r1, y0 + h)]; if (part) { const j = (i + turn) % n, [u0, v0, u1, v1] = part; k.picture(f, l, [u0 + ((u1 - u0) * j) / n, v0, u0 + ((u1 - u0) * (j + 1)) / n, v1]); } else k.face(f, l); }
}
/** The top of something round. */
export const lid = (k: Kit, x: number, y: number, z: number, r: number, l: Look, n = 8) => k.face(Array.from({ length: n }, (_, i): V => { const a = ((i - 2) * 2 * Math.PI) / n; return [x + Math.sin(a) * r, y, z + Math.cos(a) * r]; }), l);
const CAPS = [look('plain', 0.45, 0.06, 0.05, 0.5), look('plain', 0.6, 0.56, 0.45, 0.5), look('plain', 0.08, 0.14, 0.24, 0.5)], GLASSES = [look('plain', 0.09, 0.045, 0.02, 0.12), look('plain', 0.16, 0.2, 0.17, 0.12), look('plain', 0.03, 0.06, 0.035, 0.12)];
const LINES = [look('plain', 0.3, 0.46, 0.26, 0.25), look('plain', 0.5, 0.56, 0.58, 0.2), look('plain', 0.62, 0.5, 0.12, 0.25), look('plain', 0.12, 0.24, 0.42, 0.25)], REEL = [look('plain', 0.05, 0.05, 0.052, 0.4), look('plain', 0.56, 0.54, 0.48, 0.45), look('plain', 0.4, 0.07, 0.05, 0.4)];
/** A spool of fishing line on its side, its middle at (x, z). */
export function spool(k: Kit, x: number, y: number, z: number, r: number, h: number, rnd: () => number) { const e = REEL[Math.floor(rnd() * 3)], t = h * 0.13; tube(k, x, y, z, r, r, t, e); lid(k, x, y + t, z, r, e); tube(k, x, y + t, z, r * 0.8, r * 0.8, h - 2 * t, LINES[Math.floor(rnd() * 4)]); tube(k, x, y + h - t, z, r, r, t, e); lid(k, x, y + h, z, r, e); lid(k, x, y + h + 0.0006, z, r * 0.3, REEL[0]); }
/** One of them, its front edge at `z`. */
export function putGood(k: Kit, g: Good, x: number, y: number, z: number, rnd: () => number, half = true) {
  const light = 0.72 + rnd() * 0.24, yaw = (rnd() - 0.5) * 0.24, { layer, part } = pic(g.pic), r = g.w / 2, zc = z - r, turn = rnd() < 0.7 ? 0 : Math.floor(rnd() * 8), l = lit(light, layer, 0.5);
  if (g.as === 'spool') return spool(k, x, y, zc, r, g.h, rnd);
  if (g.as === 'box' || g.as === 'end' || g.as === 'row') boxOf(k, g.pic, x, y, z, g.w, g.h, g.d, g.as === 'row' ? 0 : yaw * (g.as === 'end' ? 0.3 : 1), light);
  else if (g.as === 'bag') bag(k, g.pic, x, y, z, g.w, g.h, g.d, yaw, light);
  else if (g.as === 'can') { tube(k, x, y, zc, r, r, g.h, l, part, half, turn); lid(k, x, y + g.h, zc, r, TIN); }
  else if (g.as === 'flat') { const m = g.w / 2, h = g.h, b = 0.05 + rnd() * 0.03; k.picture([[x - m, y, z], [x + m, y, z], [x + m, y + h * 0.97, z - b], [x - m, y + h * 0.97, z - b]], lit(light, layer, 0.7), part); }
  else {
    const jug = g.as === 'jug', H = g.h, wrap = Math.min((Math.PI * g.w) / aspect(g.pic), H * 0.5), a = H * 0.1, glass = jug ? look('plain', 0.5, 0.52, 0.5, 0.25) : GLASSES[Math.floor(rnd() * 3)], neck = jug ? 0.2 : 0.17, s0 = a + wrap + H * 0.03, s1 = Math.max(s0 + H * 0.12, H * (jug ? 0.84 : 0.7));
    tube(k, x, y, zc, r, r, a, glass, null, half); tube(k, x, y + a, zc, r, r, wrap, l, part, half, turn); tube(k, x, y + a + wrap, zc, r, r, s0 - a - wrap, glass, null, half); tube(k, x, y + s0, zc, r, g.w * neck, s1 - s0, glass, null, half); tube(k, x, y + s1, zc, g.w * neck, g.w * neck, H - s1 - 0.02, glass, null, half); tube(k, x, y + H - 0.03, zc, g.w * neck * 1.15, g.w * neck * 1.15, 0.03, CAPS[Math.floor(rnd() * 3)], null, half); lid(k, x, y + H, zc, g.w * neck * 1.15, CAPS[0]);
  }
}
/** Along a shelf from `x0` to `x1`, its board at `y`, from its back at `z0` to its front edge at `z1`, with `high` over it. The same things stand together, with gaps where somebody helped themselves. */
export function fillShelf(k: Kit, stock: Stock, x0: number, x1: number, y: number, z0: number, z1: number, high: number, rnd: () => number, full = STOCK[stock].full) {
  const all = STOCK[stock].goods.filter((g) => g.h < high - 0.015 && g.d < z1 - z0 + 0.03); if (!all.length) return;
  let x = x0 + 0.015 + rnd() * 0.05, g = all[Math.floor(rnd() * all.length)];
  while (x < x1 - 0.05) {
    if (rnd() < 0.75) g = all[Math.floor(rnd() * all.length)]; const row = g.as === 'row', step = g.w + (row ? 0 : g.as === 'can' ? 0.006 : 0.012), n = row ? 1 : g.w > 0.15 && g.as === 'can' ? 1 + Math.floor(rnd() * 3) : 2 + Math.floor(rnd() * 5), deep = z1 - z0 - g.d;
    if (rnd() > full) { x += n * step * (0.7 + rnd() * 0.6) + (row ? -rnd() * 0.5 : 0); continue; }
    const up = g.as === 'end' ? Math.max(1, Math.floor((high - 0.02) / g.h)) : g.as === 'spool' ? 1 + Math.floor(rnd() * 3) : g.as === 'can' && g.h * 2 < high - 0.02 && rnd() < 0.45 ? 2 : 1, push = rnd() * deep * 0.5;
    for (let i = 0; i < n; i++, x += step) {
      const w = row ? Math.min(g.w, x1 - x) : g.w; if (x + w > x1 + 0.001 || (row && w < 0.12)) { x = x1; break; } if (!row && rnd() < 0.2) continue;
      if (row) { const { layer, part: [u0, v0, u1, v1] } = pic(g.pic), a = rnd() * (1 - w / g.w), light = 0.72 + rnd() * 0.25, zf = z1 - 0.02 - rnd() * deep * 0.6, h = g.h * (0.94 + rnd() * 0.12); k.picture([[x, y, zf], [x + w, y, zf], [x + w, y + h, zf], [x, y + h, zf]], lit(light, layer, 0.8), [u0 + (u1 - u0) * a, v0, u0 + (u1 - u0) * (a + w / g.w), v1]).face([[x, y + h, zf], [x + w, y + h, zf], [x + w, y + h, zf - g.d], [x, y + h, zf - g.d]], look('paint', 0.62, 0.56, 0.42)).face([[x + w, y, zf], [x + w, y, zf - g.d], [x + w, y + h, zf - g.d], [x + w, y + h, zf]], look('leather', 0.14, 0.1, 0.07)).face([[x, y, zf - g.d], [x, y, zf], [x, y + h, zf], [x, y + h, zf - g.d]], look('leather', 0.12, 0.08, 0.06)); }
      else for (let j = 0; j < up; j++) { if (j && rnd() < 0.3) break; putGood(k, g, x + g.w / 2, y + j * g.h, z1 - 0.018 - Math.min(deep, push + rnd() * 0.02), rnd); }
    }
    x += 0.012;
  }
}
/** Lies on everything: what it lies on shows through, browner and duller. */
const dusty = (l: Look, by: number): Look => ({ ...l, rough: 1, tint: (l.tint ?? [1, 1, 1]).map((v, i) => v * by * [1, 0.95, 0.86][i]) as V });
const CARTONS = [look('plain', 0.29, 0.21, 0.13, 1), look('plain', 0.24, 0.185, 0.125, 1), look('plain', 0.33, 0.26, 0.18, 1)], INNER = look('plain', 0.17, 0.12, 0.075, 1), RUSTY = look('plain', 0.3, 0.2, 0.13, 0.7);
/** What is left on a board of a shelf that has nothing for you: dust on `board`, if it is told what that is made of, with clean spots where the boxes stood, and here and there an empty box with its flaps torn or a can somebody stepped on. Nobody would want any of it. */
export function litter(k: Kit, x0: number, x1: number, y: number, z0: number, z1: number, high: number, rnd: () => number, board: Look | null) {
  const long = x1 - x0, deep = z1 - z0; if (long < 0.2 || deep < 0.08) return; const flat = (a: number, b: number, c: number, d: number, up: number, l: Look) => k.face([[a, y + up, d], [b, y + up, d], [b, y + up, c], [a, y + up, c]], l);
  const CARTON = CARTONS[Math.floor(rnd() * 3)]; if (board) flat(x0 - 0.03, x1 + 0.03, z0, z1, 0.0015, dusty(board, 0.66)); if (board) for (let x = x0 + rnd() * 0.5; x < x1 - 0.12;) { const w = Math.min(x1 - x - 0.01, 0.07 + rnd() * 0.13), d = Math.min(deep * 0.8, 0.05 + rnd() * 0.12), z = z1 - 0.02 - rnd() * (deep - d - 0.02); flat(x, x + w, z - d, z, 0.003, dusty(board, 0.84)); x += w + 0.02 + rnd() * 0.6; }
  const what = rnd(), x = x0 + 0.16 + rnd() * Math.max(0, long - 0.34), yaw = (rnd() - 0.5) * 0.9, c = Math.cos(yaw), s = Math.sin(yaw), mid = (z0 + z1) / 2, p = (a: number, v: number, b: number): V => [x + a * c + b * s, y + v, mid - a * s + b * c], both = (f: V[], l: Look, back = INNER) => k.face(f, l).face([...f].reverse(), back);
  if (what < 0.11 && high > 0.16 && deep > 0.14) { // an open box, one side of it torn down
    const w = 0.1 + rnd() * 0.04, d = Math.min(deep * 0.36, 0.09), h = Math.min(high * 0.55, 0.11 + rnd() * 0.06), t = h * (0.25 + rnd() * 0.3); k.face([p(-w, 0.005, d), p(w, 0.005, d), p(w, 0.005, -d), p(-w, 0.005, -d)], INNER);
    both([p(-w, 0, d), p(w, 0, d), p(w, h, d), p(w * 0.35, t * 1.5, d), p(-w * 0.1, t, d), p(-w * 0.6, t * 1.3, d), p(-w, h * 0.8, d)], CARTON); both([p(w, 0, -d), p(-w, 0, -d), p(-w, h, -d), p(w, h, -d)], CARTON); both([p(-w, 0, -d), p(-w, 0, d), p(-w, h * 0.8, d), p(-w, h, -d)], CARTON); both([p(w, 0, d), p(w, 0, -d), p(w, h, -d), p(w, h, d)], CARTON);
    both([p(w, h, d), p(w, h, -d), p(w + 0.055, h - 0.03, -d + 0.01), p(w + 0.05, h - 0.035, d - 0.02)], CARTON); if (h + 0.05 < high) both([p(-w, h, -d), p(w, h, -d), p(w * 0.9, h + 0.045, -d - 0.02), p(-w * 0.85, h + 0.04, -d - 0.025)], INNER, CARTON);
  } else if (what < 0.21) { const z = z1 - 0.045 - rnd() * Math.max(0, deep - 0.09), l = rnd() < 0.6 ? RUSTY : TIN; tube(k, x, y, z, 0.037, 0.034, 0.016, l); lid(k, x, y + 0.016, z, 0.034, l); }
  else if (what < 0.3) both([p(-0.12, 0.004, 0.06), p(0.03, 0.02, 0.075), p(0.13, 0.005, 0.05), p(0.11, 0.004, -0.06), p(-0.02, 0.006, -0.045), p(-0.1, 0.012, -0.07)], CARTON);
}
/** A clay pot and what is left of the flower in it. */
export function clayPot(k: Kit, x: number, y: number, z: number, size: number, rnd: () => number, dead = 0.75) {
  const r = 0.085 * size, h = 0.15 * size, clay = look('plain', 0.36 + rnd() * 0.08, 0.15, 0.08), stem = look('wood', 0.75, 0.6, 0.36); tube(k, x, y, z, r * 0.7, r * 0.95, h * 0.8, clay); tube(k, x, y + h * 0.78, z, r * 1.1, r * 1.12, h * 0.22, clay); lid(k, x, y + h * 0.93, z, r, look('plain', 0.06, 0.045, 0.03)); if (rnd() > dead) return;
  for (let i = 0, n = 3 + Math.floor(rnd() * 4); i < n; i++) { const a = rnd() * 6.28, t = (0.12 + rnd() * 0.24) * size, o = rnd() * 0.12 * size, p: V = [x + Math.cos(a) * o * 0.4, y + h + t * 0.6, z + Math.sin(a) * o * 0.4], e: V = [x + Math.cos(a) * o * 1.6, y + h + t * (rnd() < 0.4 ? 0.55 : 1), z + Math.sin(a) * o * 1.6]; k.beam([x, y + h * 0.9, z], p, 0.006, 0.006, stem).beam(p, e, 0.005, 0.005, stem); const w = 0.035 * size, leaf = look('cloth', 0.26, 0.17, 0.07); k.face([[e[0] - w, e[1] - w, e[2]], [e[0] + w, e[1] - w * 0.3, e[2]], [e[0] + w * 0.4, e[1] + w, e[2] + w]], leaf).face([[e[0] + w * 0.4, e[1] + w, e[2] + w], [e[0] + w, e[1] - w * 0.3, e[2]], [e[0] - w, e[1] - w, e[2]]], leaf); }
}
