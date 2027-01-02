/** Draws the swap meet and the lot of the gas station (`market.ts`): light roofs that gave way, racks of clothes, a sign painted by hand, and the pumps under their roof. In the town's own meshes and worn material. */
import { look } from '../build/skins';
import { mulberry32 } from '../land/util/rng';
import { quad, shaded, type Crew, type V } from './facade';
import type { Kit, Look } from './kit';
import { letters } from './letters';
import { BASE, IRON, METAL } from './ownParts';
import { BOARD, PUMPS, PYLON, type Market, type Popup, type Rack } from './market';
import { raiseWest } from './westView';
import { round, sheet } from './zoneView';

type Land = (x: number, z: number) => number;
type At = (x: number, z: number) => Crew;
type Spot = { x: number; z: number; yaw: number };
const STEEL = look('plain', 0.5, 0.5, 0.48, 0.5), DARK = look('plain', 0.05, 0.05, 0.05, 0.8), RUBBER = look('plain', 0.03, 0.03, 0.03, 0.9), WHITE = look('paint', 0.82, 0.8, 0.72), BLUE = look('paint', 0.07, 0.16, 0.25), RED = look('paint', 0.44, 0.1, 0.06), CARD = look('plain', 0.4, 0.3, 0.18, 0.95), INK = look('paint', 0.06, 0.06, 0.07);
const rndOf = (p: { x: number; z: number }) => mulberry32(Math.round(Math.abs(p.x * 61 + p.z * 37)));
const set = ({ shell, trim }: Crew, p: Spot, y: number) => { for (const k of [shell, trim]) { k.at(p.x, y, p.z, p.yaw); k.top = null; } };

/** Four legs, a frame like a low pyramid, and what eighteen winters left of its cloth. */
function popup(c: Crew, p: Popup, at: Land) {
  set(c, p, at(p.x, p.z)); const { shell, trim } = c, rnd = rndOf(p), h = p.size / 2, T = 2.05, P = 2.85, fall = (x: number) => (p.state === 1 ? ((x + h) / p.size) * 1.25 : 0), eave = (x: number) => T - fall(x), l: Look = { ...look('cloth', ...p.tint), span: 1.1 }, top: V = [0, P - fall(0), 0];
  for (const s of [-1, 1]) for (const t of [-1, 1]) { const buckled = p.state === 1 && s > 0, e: V = [s * h, eave(s * h), t * h]; if (buckled) { const knee: V = [s * (h + 0.34), 0.42, t * (h + 0.1)]; shell.beam([s * h, -0.15, t * h], knee, 0.035, 0.035, STEEL, [0, 0, 1]).beam(knee, e, 0.035, 0.035, STEEL, [0, 0, 1]); } else shell.beam([s * h, -0.15, t * h], e, 0.035, 0.035, STEEL, [0, 0, 1]); shell.beam(e, top, 0.025, 0.025, STEEL); }
  for (const s of [-1, 1]) { trim.beam([-h, eave(-h), s * h], [h, eave(h), s * h], 0.025, 0.025, STEEL).beam([s * h, eave(s * h), -h], [s * h, eave(s * h), h], 0.025, 0.025, STEEL); } const torn = p.state === 2 ? 0.74 : 0.1 + rnd() * 0.16, side = Math.floor(rnd() * 4);
  // four sides of cloth, each from the eave to the top, and its hem
  for (let n = 0; n < 4; n++) {
    const a = (n * Math.PI) / 2, cs = Math.round(Math.cos(a)), sn = Math.round(Math.sin(a)), gone = p.state === 2 && n !== side; if (gone && rnd() < 0.7) continue;
    const q = (u: number, v: number): V => { const w = h * (1 - v) + 0.02, x0 = u * w, z0 = w, x = x0 * cs + z0 * sn, z = -x0 * sn + z0 * cs, sag = 0.13 * Math.sin(Math.PI * Math.min(1, v * 1.15)) * (1 - u * u * 0.6); return [x, T + (P - T) * v + 0.02 - fall(x) - sag, z]; };
    sheet(shell, Array.from({ length: 5 }, (_, j): V[] => Array.from({ length: 6 }, (_, i) => q((i / 5) * 2 - 1, j / 4))), l, true, () => rnd() < (n === side ? torn * 1.7 : torn));
    if (p.state < 2) for (let i = 0; i < 5; i++) { if (rnd() < 0.28) continue; const A = q((i / 5) * 2 - 1, 0), B = q(((i + 1) / 5) * 2 - 1, 0), d = 0.22 + (rnd() < 0.2 ? rnd() * 0.5 : 0), f: V[] = [[A[0], A[1] - d * 0.9, A[2]], [B[0], B[1] - d, B[2]], B, A]; shell.face(f, l).face([...f].reverse(), shaded(l, 0.7)); }
  }
}
function rack(c: Crew, r: Rack, at: Land) {
  set(c, r, at(r.x, r.z)); const { shell, trim } = c, rnd = rndOf(r), h = r.long / 2, C = [[0.2, 0.25, 0.34], [0.36, 0.14, 0.1], [0.34, 0.32, 0.24], [0.16, 0.2, 0.14], [0.42, 0.36, 0.28]] as const;
  for (const s of [-1, 1]) { shell.beam([s * h, 0, 0], [s * h, 1.5, 0], 0.035, 0.035, STEEL, [0, 0, 1]); trim.beam([s * h, 0.04, -0.28], [s * h, 0.04, 0.28], 0.035, 0.035, STEEL); } shell.beam([-h, 1.5, 0], [h, 1.5, 0], 0.03, 0.03, STEEL);
  for (let u = -h + 0.15; u < h - 0.1; u += 0.11 + rnd() * 0.16) { const long = 0.55 + rnd() * 0.45, w = 0.2 + rnd() * 0.05, t = (rnd() - 0.5) * 0.08, l = look('cloth', ...C[Math.floor(rnd() * C.length)]), f: V[] = [[u + t, 1.38 - long, -w], [u - t, 1.38 - long * (0.85 + rnd() * 0.15), w], [u, 1.33, w * 0.95], [u, 1.45, 0], [u, 1.33, -w * 0.95]]; for (const g of [[f[0], f[1], f[2], f[4]], [f[4], f[2], f[3]]]) trim.face(g, l).face([...g].reverse(), l); }
}
/** Two posts, boards, and letters somebody painted on them. */
function board(c: Crew, at: Land) {
  set(c, BOARD, at(BOARD.x, BOARD.z)); const { shell, trim } = c, h = BOARD.long / 2, wood = look('planks', 0.72, 0.62, 0.5), red = look('paint', 0.5, 0.1, 0.07), ink = look('paint', 0.1, 0.1, 0.12); for (const s of [-1, 1]) shell.beam([s * 1.5, -0.5, -0.06], [s * 1.52, 2.25, -0.06], 0.1, 0.1, look('wood', 0.5, 0.42, 0.34), [1, 0, 0]);
  for (let i = 0; i < 4; i++) shell.beam([-h, 1.02 + i * 0.29, 0.01], [h, 1.02 + i * 0.29 + (i === 3 ? -0.05 : 0), 0.01], 0.035, 0.275, shaded(wood, 0.85 + (i % 2) * 0.2)); letters(trim, 'SWAP MEET', 0, 1.53, 0.37, 0.032, red, 0.2); letters(trim, 'SATURDAY 8 TO 2', 0, 1.04, 0.24, 0.032, ink, 0.17);
}
/** One pump: a tall box with a window for the numbers on both sides, and a hose that hangs or lies where it was dropped. */
function pump(c: Crew, x: number, y: number, rnd: () => number, dropped: boolean) {
  const { shell, trim } = c, w = 0.72, d = 0.46; shell.box(x, y, 0, w, 0.95, d, WHITE).box(x, y + 0.95, 0, w, 0.5, d * 0.86, shaded(METAL, 1.3)).box(x, y + 1.45, 0, w + 0.06, 0.3, d, BLUE);
  for (const s of [-1, 1]) {
    const f = (a: number, b: number, y0: number, y1: number, z: number, l: Look) => { const p: V[] = [[x + a, y + y0, s * z], [x + b, y + y0, s * z], [x + b, y + y1, s * z], [x + a, y + y1, s * z]]; trim.face(s > 0 ? p : [...p].reverse(), l); };
    f(-0.29, 0.29, 1.02, 1.4, d * 0.43 + 0.006, DARK); for (const v of [1.25, 1.09]) f(-0.18, 0.2, v, v + 0.09, d * 0.43 + 0.01, look('plain', 0.3, 0.32, 0.27, 0.5)); f(-0.3, 0.3, 0.5, 0.56, d / 2 + 0.006, RED); f(-0.3, 0.3, 0.42, 0.47, d / 2 + 0.006, BLUE);
    // the hose, from the top down to its hook, or to the ground
    const side = x + s * (w / 2 + 0.05), low = dropped && s > 0, way: V[] = low ? [[side, y + 1.5, 0], [side + 0.1, y + 1, 0.16], [side + 0.12, y + 0.32, 0.45], [side + 0.2, y - 0.12, 0.85], [side - 0.1, y - 0.13, 1.35]] : [[side, y + 1.5, 0], [side + s * 0.09, y + 0.9, s * 0.1], [side + s * 0.1, y + 0.32, s * 0.14], [side + s * 0.05, y + 0.3, s * 0.2], [side, y + 0.95, s * 0.16]];
    for (let i = 1; i < way.length; i++) trim.beam(way[i - 1], way[i], 0.035, 0.035, RUBBER, [0, 0, 1]); const e = way[way.length - 1]; if (low) trim.beam(e, [e[0] - 0.22, e[1] + 0.01, e[2] + 0.06], 0.05, 0.04, IRON); else trim.box(side, y + 0.9, s * 0.16, 0.07, 0.24, 0.1, IRON);
  }
  // cardboard over the numbers: there was nothing left to sell
  if (rnd() < 0.8) { shell.face([[x - 0.27, y + 0.98, d / 2 + 0.02], [x + 0.25, y + 0.95, d / 2 + 0.02], [x + 0.26, y + 1.3, d / 2 + 0.02], [x - 0.26, y + 1.33, d / 2 + 0.02]], CARD); letters(trim, 'NO GAS', x, y + 1.08, 0.095, d / 2 + 0.026, INK, 0.2); }
}
function pumps(c: Crew, at: Land) {
  const y = at(PUMPS.x, PUMPS.z); set(c, PUMPS, y); const { shell, trim } = c, { long, wide, under, thick, island } = PUMPS, L = long / 2, W = wide / 2, rnd = rndOf(PUMPS);
  shell.box(0, -0.5, 0, island.long, 0.5 + island.high, island.wide, BASE); for (const u of PUMPS.posts) { shell.box(u, 0, 0, 0.3, under, 0.3, shaded(WHITE, 0.9)); trim.box(u, island.high, 0, 0.36, 0.9, 0.36, shaded(BLUE, 0.9)); } PUMPS.at.forEach((u, i) => pump(c, u, island.high, rnd, i === 0));
  // the roof: light below, a band all round, and a corner of the band that came off
  const top = under + thick; shell.face([[-L, under, -W], [L, under, -W], [L, under, W], [-L, under, W]], shaded(WHITE, 0.8)).face([[-L, top - 0.06, W], [L, top - 0.06, W], [L, top - 0.06, -W], [-L, top - 0.06, -W]], look('bitumen', 0.8));
  for (const [x, z, yaw, len] of [[-L, W, 0, long], [L, W, Math.PI / 2, wide], [L, -W, Math.PI, long], [-L, -W, -Math.PI / 2, wide]] as const) {
    const cs = Math.cos(yaw), sn = Math.sin(yaw), p = (u: number, v: number, o: number): V => [x + u * cs + o * sn, v, z - u * sn + o * cs], band = (u0: number, u1: number, y0: number, y1: number, o: number, l: Look, k: Kit = trim) => k.face([p(u0, y0, o), p(u1, y0, o), p(u1, y1, o), p(u0, y1, o)], l), cut = yaw === Math.PI ? 1.5 : 0;
    band(0, len, under, top, 0, shaded(METAL, 0.8), shell); band(cut, len, under, top, 0.02, WHITE); band(cut, len, under + 0.1, under + 0.3, 0.026, BLUE); band(cut, len, under + 0.34, under + 0.4, 0.026, RED);
  }
  for (const u of [-2.2, 2.2]) for (const v of [-2.3, 2.3]) trim.box(u, under - 0.05, v, 1.2, 0.05, 0.5, look('plain', 0.55, 0.55, 0.5, 0.3)); for (const s of [0, 1]) { set(c, { ...PUMPS, yaw: PUMPS.yaw + (s ? 0 : Math.PI) }, y); letters(trim, 'STILLWATER GAS', s ? 0 : 0.5, top - 0.28, 0.24, W + 0.04, INK, 0.18, (i) => !s && i === 8); }
}
/** Two posts and three boards, the same on both sides: the name, the prices as they were on the last day, and the burgers. */
function pylon(c: Crew, at: Land) {
  const y = at(PYLON.x, PYLON.z), { shell, trim } = c, H = PYLON.high, w = PYLON.wide / 2; set(c, PYLON, y); for (const s of [-1, 1]) shell.beam([s * 1.2, -0.6, 0], [s * 1.2, H, 0], 0.2, 0.2, STEEL, [0, 0, 1]); shell.box(0, 5.95, 0, w * 2, 1.6, 0.34, shaded(METAL, 0.8)).box(0, 3.95, 0, w * 2, 1.8, 0.3, shaded(METAL, 0.8)).box(0, 2.75, 0, w * 2, 1, 0.3, shaded(METAL, 0.8));
  for (const s of [0, 1]) {
    set(c, { ...PYLON, yaw: PYLON.yaw + s * Math.PI }, y); quad(trim, -w + 0.06, w - 0.06, 6, 7.5, 0.176, BLUE); letters(trim, 'STILLWATER', 0, 6.9, 0.34, 0.184, WHITE, 0.17); letters(trim, 'GAS', 0, 6.1, 0.6, 0.184, WHITE, 0.19, (i) => s === 1 && i === 0);
    quad(trim, -w + 0.06, w - 0.06, 4, 5.7, 0.156, WHITE); for (const [i, [name, price]] of ([['REGULAR', '3 29'], ['PREMIUM', '3 59'], ['DIESEL', '3 49']] as const).entries()) { const v = 5.2 - i * 0.54; letters(trim, name, -0.68, v + 0.04, 0.24, 0.164, INK, 0.16); letters(trim, price, 0.92, v, 0.38, 0.164, INK, 0.17, (k) => (i * 3 + k + s) % 5 === 1); }
    quad(trim, -w + 0.06, w - 0.06, 2.8, 3.7, 0.156, RED); letters(trim, 'BURGERS', 0, 3, 0.48, 0.164, WHITE, 0.18);
  }
}

export function raiseMarket(m: Market, pairAt: At, at: Land) {
  raiseWest(m.west, pairAt, at); for (const p of m.popups) popup(pairAt(p.x, p.z), p, at); for (const r of m.racks) rack(pairAt(r.x, r.z), r, at); board(pairAt(BOARD.x, BOARD.z), at); pumps(pairAt(PUMPS.x, PUMPS.z), at); pylon(pairAt(PYLON.x, PYLON.z), at);
  // a box that fell over between the pumps and the door, and what rolled out of it
  const q = { x: -1006.2, z: 499.6, yaw: 0.5 }, c = pairAt(q.x, q.z); set(c, q, at(q.x, q.z)); c.trim.box(0, 0, 0, 0.5, 0.34, 0.36, CARD); for (let i = 0; i < 4; i++) round(c.trim, 0.5 + i * 0.23, 0, 0.2 - (i % 2) * 0.35, 0.05, 0.02, STEEL, 8);
}
