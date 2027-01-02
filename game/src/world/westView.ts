/** Draws what belongs to the houses at the western edge (`west.ts`): fences, sheds, the camp, and the front of the grocery store. In the town's own meshes and worn material. */
import { look } from '../build/skins';
import { mulberry32 } from '../land/util/rng';
import { casing, doorIn, quad, rollDoor, shaded, sides, wallFace, wallLamp, windowIn, type Crew, type V } from './facade';
import { footOf, type Block } from './groundwork';
import type { Hole } from './inside';
import type { Kit, Look } from './kit';
import { letters } from './letters';
import { BASE, Frame, IRON, METAL, room } from './ownParts';
import { BOARDS_HIGH, CAMP, LINK_HIGH, RAILS_HIGH, SEATS, type Piece, type Shed, type Table, type Tarp, type West } from './west';
import { raiseZone, round, sheet } from './zoneView';

type Land = (x: number, z: number) => number;
type At = (x: number, z: number) => Crew;
const PIPE = look('plain', 0.33, 0.33, 0.32, 0.6), WIRE = look('plain', 0.27, 0.27, 0.26, 0.7), PLANK = look('planks', 0.66, 0.58, 0.48), WOOD = look('wood', 0.75, 0.66, 0.54), BARK = look('wood', 0.42, 0.34, 0.27), ASH = look('plain', 0.1, 0.095, 0.09, 1), COAL = look('plain', 0.025, 0.024, 0.024, 0.95), STONE = look('stone', 0.75), DARK = look('plain', 0.04, 0.04, 0.042, 0.9);
const rndOf = (p: { x: number; z: number }) => mulberry32(Math.round(Math.abs(p.x * 53 + p.z * 29)));

/** Wire in a frame, `L` long and `T` high, from the spot the kit is at, along its x. */
function wire({ trim }: Crew, L: number, T: number) {
  const y0 = 0.08, H = T - 0.14, strip = (a: [number, number], b: [number, number]) => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = (-(b[1] - a[1]) / d) * 0.006, ny = ((b[0] - a[0]) / d) * 0.006, f: V[] = [[a[0] - nx, a[1] - ny, 0], [b[0] - nx, b[1] - ny, 0], [b[0] + nx, b[1] + ny, 0], [a[0] + nx, a[1] + ny, 0]]; trim.face(f, WIRE).face([...f].reverse(), WIRE); };
  for (let c = -H + 0.16; c < L; c += 0.42) for (const s of [0, 1]) { const a = Math.max(0, c), b = Math.min(L, c + H); if (b - a < 0.05) continue; strip([s ? L - a : a, y0 + a - c], [s ? L - b : b, y0 + b - c]); }
}
function fence(c: Crew, p: Piece, at: Land) {
  const { shell, trim } = c, rnd = rndOf(p), h = p.long / 2, cos = Math.cos(p.yaw), sin = Math.sin(p.yaw), ya = at(p.x - cos * h, p.z + sin * h), yb = at(p.x + cos * h, p.z - sin * h), rise = (yb - ya) / p.long; for (const k of [shell, trim]) { k.at(p.x - cos * h, ya, p.z + sin * h, p.yaw, rise, 0); k.top = null; }
  if (p.kind === 'link') { const T = LINK_HIGH; shell.beam([0, -0.5, 0], [0, T + 0.04, p.state ? 0.25 : 0], 0.06, 0.06, PIPE, [1, 0, 0]).beam([p.long, -0.5, 0], [p.long, T + 0.04, 0], 0.06, 0.06, PIPE, [1, 0, 0]); trim.beam([0, T, 0], [p.long, T, 0], 0.045, 0.045, PIPE); wire(c, p.long, T); return; }
  const H = p.kind === 'boards' ? BOARDS_HIGH : RAILS_HIGH, lean = p.state === 2 ? (rnd() < 0.5 ? -1 : 1) * 1.5 : p.state ? (rnd() < 0.5 ? -1 : 1) * (0.15 + rnd() * 0.2) : (rnd() - 0.5) * 0.07, q = (u: number, v: number, o = 0): V => [u, (p.state === 2 ? 0.07 : 0) + v * Math.cos(lean) - o * Math.sin(lean), v * Math.sin(lean) + o * Math.cos(lean)], tone = shaded(PLANK, 0.75 + 0.35 * rnd());
  shell.beam(q(0.04, p.state === 2 ? 0 : -0.5), q(0.04, H + 0.06), 0.1, 0.1, shaded(tone, 0.85), [1, 0, 0]);
  if (p.kind === 'rails') { for (const v of [0.5, 0.98]) if (rnd() > 0.15) { const d = rnd() < 0.16 ? -v + 0.08 : 0; shell.beam(q(0, v), q(p.long, v + d), 0.05, 0.13, tone); } return; }
  for (const v of [0.35, H - 0.3]) trim.beam(q(0, v, -0.05), q(p.long, v, -0.05), 0.05, 0.09, shaded(tone, 0.85)); const n = Math.round(p.long / 0.15), w = p.long / n; let from = 0; // boards side by side are one piece, as far as none is missing
  for (let i = 0; i <= n; i++) if (i === n || rnd() < 0.05) { if (i > from) { const a = from * w + 0.005, b = i * w - 0.005; shell.beam(q((a + b) / 2, 0.04), q((a + b) / 2, H), b - a, 0.025, tone, q(0, 0, 1)); for (let g = from + 1; g < i; g++) for (const s of [-1, 1]) trim.beam(q(g * w, 0.06, s * 0.0135), q(g * w, H - 0.005, s * 0.0135), 0.012, 0.004, DARK, q(0, 0, 1)); } from = i + 1; }
}
function small(c: Crew, s: Shed, at: Land) {
  const { shell, trim } = c, rnd = rndOf(s), y = at(s.x, s.z), h = s.long / 2, w = s.wide / 2, T = s.high; for (const k of [shell, trim]) { k.at(s.x, y, s.z, s.yaw); k.top = null; }
  if (s.as === 'shed') {
    const l = [look('planks', 0.72, 0.64, 0.55), look('tin', 0.9), look('siding', 0.5, 0.56, 0.48), look('boards', 0.34, 0.14, 0.1)][Math.floor(rnd() * 4)], roof = rnd() < 0.5 ? look('tin', 0.75) : look('shingles', 0.8), e = look('paint', 0.5, 0.48, 0.42), P = T + w * 0.55, side: V[][] = [[[-h, -0.3, w], [h, -0.3, w], [h, T, w], [-h, T, w]], [[h, -0.3, -w], [-h, -0.3, -w], [-h, T, -w], [h, T, -w]]];
    for (const f of side) shell.face(f, l); for (const t of [-1, 1]) { const f: V[] = [[t * h, -0.3, -w], [t * h, -0.3, w], [t * h, T, w], [t * h, P, 0], [t * h, T, -w]]; shell.face(t > 0 ? [f[1], f[0], f[4], f[2]] : [f[0], f[1], f[2], f[4]], l).face(t > 0 ? [f[2], f[4], f[3]] : [f[4], f[2], f[3]], l); }
    for (const t of [-1, 1]) { const f: V[] = [[-h - 0.15, T - 0.1, t * (w + 0.18)], [h + 0.15, T - 0.1, t * (w + 0.18)], [h + 0.15, P + 0.02, 0], [-h - 0.15, P + 0.02, 0]]; shell.face(t > 0 ? f : [...f].reverse(), roof, undefined, undefined, [1, 0, 0]).face((t > 0 ? [...f].reverse() : f).map(([x, v, z]): V => [x, v - 0.04, z]), shaded(WOOD, 0.5)); trim.beam([-h - 0.15, T - 0.1, t * (w + 0.18)], [h + 0.15, T - 0.1, t * (w + 0.18)], 0.03, 0.1, e); }
    const dw = Math.min(1.5, s.long * 0.4); quad(trim, -dw / 2, dw / 2, 0, 1.9, w + 0.02, shaded(PLANK, 0.8)); casing(trim, { from: -dw / 2, to: dw / 2, y0: 0, y1: 1.9 }, 0.08, 0.035 + w, e); trim.slab(-0.01, 0.01, 0, 1.9, w + 0.02, w + 0.03, DARK).slab(0.06, 0.12, 0.9, 1.1, w + 0.02, w + 0.06, IRON); return;
  }
  // a trailer on its wheels, or a box that was set down for good
  const l = s.as === 'box' ? look('shutter', 0.45, 0.2, 0.12) : look('tin', 1), low = s.as === 'box' ? 0.1 : 0.55; shell.box(0, low, 0, s.long, T - low, s.wide, l); shell.box(0, T, 0, s.long + 0.04, 0.05, s.wide + 0.04, shaded(l, 0.7)); for (const t of [-1, 1]) for (const u of [-h + 0.05, h - 0.05]) trim.box(u, low, t * (w - 0.03), 0.12, T - low, 0.1, shaded(l, 0.6));
  trim.box(h + 0.01, low + 0.08, 0, 0.02, T - low - 0.16, s.wide - 0.24, shaded(l, 0.85)).box(h + 0.03, low + 0.08, 0, 0.02, T - low - 0.16, 0.03, DARK); for (const v of [-0.4, 0.4]) trim.box(h + 0.045, low + 0.1, v, 0.03, T - low - 0.2, 0.035, IRON);
  if (s.as === 'trailer') { for (const t of [-1, 1]) for (const u of [0.1, 0.95]) shell.beam([u + h * 0.1, 0.34, t * (w - 0.3)], [u + h * 0.1, 0.34, t * (w - 0.06)], 0.66, 0.66, look('plain', 0.045, 0.045, 0.043, 0.95)); shell.beam([-h, 0.55, 0], [-h - 1.3, 0.45, 0], 0.12, 0.1, IRON).post(-h - 1.15, -0.1, 0, 0.07, 0.6, IRON); }
}
function tarp(c: Crew, t: Tarp, at: Land) {
  const { shell, trim } = c, y = at(t.x, t.z), h = t.long / 2, d = t.deep / 2, rnd = rndOf(t), l: Look = { ...look('cloth', ...t.tint), span: 1.1 }; for (const k of [shell, trim]) { k.at(t.x, y, t.z, t.yaw); k.top = null; }
  const rows = Array.from({ length: 6 }, (_, j): V[] => Array.from({ length: 8 }, (_, i) => { const u = (i / 7) * 2 - 1, v = j / 5; return [u * (h + 0.1), t.back + (t.front - t.back) * v - 0.22 * (1 - u * u) * Math.sin(Math.PI * v) - 0.05 * (1 - Math.abs(u)) * (v === 1 ? 1 : 0), -d + 2 * d * v + (v === 1 ? 0.12 : 0)]; })); sheet(shell, rows, l, true, (i, j) => i === 3 && j === 4 && rnd() < 0.5);
  for (const s of [-1, 1]) { shell.beam([s * h, -0.3, d], [s * (h + 0.02), t.front + 0.08, d + 0.03], 0.075, 0.075, BARK, [1, 0, 0]).beam([s * h, -0.3, -d], [s * h, t.back + 0.06, -d], 0.07, 0.07, BARK, [1, 0, 0]); trim.beam([s * h, t.front, d], [s * (h + 0.8), 0.02, d + 1.1], 0.012, 0.012, DARK).beam([s * (h + 0.8), -0.1, d + 1.1], [s * (h + 0.84), 0.18, d + 1.14], 0.03, 0.03, WOOD); } shell.beam([-h, t.front + 0.02, d], [h, t.front + 0.02, d], 0.06, 0.06, BARK);
}
/** A table of boards on two trestles, with what somebody laid out on it. */
function table(c: Crew, t: Table, at: Land) {
  const { shell, trim } = c, rnd = rndOf(t), h = t.long / 2, w = t.wide / 2, y = 0.76, p = (r: number, g: number, b: number, q = 0.6) => look('plain', r, g, b, q); for (const k of [shell, trim]) { k.at(t.x, at(t.x, t.z) - (t.down ? 0.36 : 0), t.z, t.yaw, t.down ? 0.32 : 0, 0); k.top = null; }
  for (let i = 0; i < 3; i++) shell.box((rnd() - 0.5) * 0.1, y - 0.04, -w + ((i + 0.5) * t.wide) / 3, t.long, 0.04, t.wide / 3 - 0.015, shaded(PLANK, 0.8 + rnd() * 0.3)); for (const s of [-1, 1]) { const u = s * (h - 0.35); trim.beam([u, y - 0.06, -w], [u, y - 0.06, w], 0.07, 0.07, WOOD); for (const v of [-1, 1]) trim.beam([u - 0.02, y - 0.08, v * (w - 0.1)], [u + s * 0.1, -0.1, v * w], 0.06, 0.06, WOOD); }
  const can = (x: number, z: number, r: number, high: number, l: Look) => round(trim, x, y, z, r, high, l, 8), TIN = p(0.45, 0.45, 0.43, 0.4);
  if (t.goods === 'food') { const L = [p(0.4, 0.09, 0.06), p(0.1, 0.22, 0.1), p(0.48, 0.34, 0.08), TIN]; for (let i = 0; i < 13; i++) { const x = -h + 0.18 + (i % 7) * 0.15, z = -0.24 + Math.floor(i / 7) * 0.14; can(x, z, 0.042, 0.11, L[Math.floor(rnd() * 4)]); } for (let i = 0; i < 5; i++) { const x = 0.25 + i * 0.16, z = -0.2 + (i % 2) * 0.1; can(x, z, 0.055, 0.15, p(0.3, 0.17 + rnd() * 0.12, 0.05, 0.2)); can(x, z, 0.057, 0.165, TIN); } trim.box(h - 0.3, y, 0.1, 0.34, 0.2, 0.42, p(0.32, 0.23, 0.13, 0.95)).box(0, y, 0.2, 0.3, 0.07, 0.2, p(0.45, 0.4, 0.3, 0.95)).box(-h + 0.3, y, 0.22, 0.24, 0.16, 0.14, p(0.28, 0.3, 0.16, 0.9)); }
  else if (t.goods === 'tools') { for (let i = 0; i < 6; i++) { const x = -h + 0.25 + i * 0.28, a = (rnd() - 0.5) * 0.3, l = 0.24 + rnd() * 0.16; trim.beam([x, y + 0.02, -l / 2], [x + a * l, y + 0.02, l / 2], 0.03, 0.025, i % 2 ? WOOD : IRON); if (i % 2) trim.box(x + a * l, y, l / 2, 0.11, 0.045, 0.045, IRON); } trim.box(h - 0.28, y, 0, 0.42, 0.2, 0.22, p(0.38, 0.07, 0.05, 0.45)).box(h - 0.28, y + 0.2, 0, 0.3, 0.03, 0.03, IRON); for (let i = 0; i < 3; i++) can(-h + 0.3 + i * 0.2, 0.27, 0.05, 0.1, TIN); round(trim, 0.1, y, 0.25, 0.13, 0.06, p(0.3, 0.24, 0.14, 0.95)); }
  else if (t.goods === 'dishes') { const W = [p(0.72, 0.7, 0.64, 0.3), p(0.16, 0.24, 0.36, 0.3), p(0.46, 0.32, 0.16, 0.4)]; for (let i = 0; i < 6; i++) { const x = -h + 0.22 + i * 0.34, l = W[Math.floor(rnd() * 3)], n = 1 + Math.floor(rnd() * 4); if (i % 2) for (let k = 0; k < n; k++) round(trim, x, y + k * 0.022, -0.12, 0.12, 0.016, l, 10); else for (let k = 0; k < 3; k++) can(x - 0.09 + k * 0.1, 0.15 - (k % 2) * 0.12, 0.04, 0.095, W[Math.floor(rnd() * 3)]); } can(h - 0.2, 0.1, 0.1, 0.2, TIN); round(trim, 0, y, 0.24, 0.07, 0.24, p(0.14, 0.26, 0.2, 0.25)); }
  else if (t.goods === 'records') { for (let i = 0; i < 4; i++) { const x = -h + 0.28 + i * 0.5; trim.box(x, y, 0.02, 0.38, 0.2, 0.36, p(0.34, 0.24, 0.14, 0.95)); for (let k = 0; k < 7; k++) { const z = -0.13 + k * 0.045, l = p(0.1 + rnd() * 0.4, 0.1 + rnd() * 0.3, 0.1 + rnd() * 0.3, 0.7); trim.beam([x, y + 0.03, z], [x, y + 0.3 + rnd() * 0.03, z - 0.05 + rnd() * 0.1], 0.31, 0.008, l, [0, 0, 1]); } } }
  else { const C = [look('cloth', 0.2, 0.25, 0.34), look('cloth', 0.36, 0.14, 0.1), look('cloth', 0.34, 0.32, 0.24), look('cloth', 0.16, 0.2, 0.14)]; for (let i = 0; i < 5; i++) for (let k = 0; k < 1 + Math.floor(rnd() * 4); k++) trim.box(-h + 0.25 + i * 0.36 + (rnd() - 0.5) * 0.03, y + k * 0.045, 0, 0.3, 0.042, 0.4, shaded(C[Math.floor(rnd() * 4)], 0.8 + rnd() * 0.4)); for (const s of [0, 0.13]) trim.box(h - 0.2 + s * 0.5, -0.02, 0.2 + s, 0.1, 0.14, 0.27, p(0.12, 0.08, 0.05, 0.8)); }
}
/** Stones in a ring, what burned in it, a pot on three sticks, and logs to sit on. */
function hearth(pairAt: At, at: Land) {
  const { x, z } = CAMP.fire, c = pairAt(x, z), { shell, trim } = c, rnd = rndOf(CAMP.fire); for (const k of [shell, trim]) { k.at(x, at(x, z), z); k.top = null; }
  for (let i = 0; i < 11; i++) { const a = (i / 11) * Math.PI * 2, r = 0.56 + rnd() * 0.05, s = 0.17 + rnd() * 0.09; shell.beam([Math.cos(a) * r, -0.06, Math.sin(a) * r], [Math.cos(a) * r, 0.1 + rnd() * 0.06, Math.sin(a) * r], s, s * (0.8 + rnd() * 0.4), shaded(STONE, 0.6 + rnd() * 0.5), [Math.cos(a), 0, Math.sin(a)]); }
  round(trim, 0, 0, 0, 0.47, 0.035, ASH, 12); for (let i = 0; i < 6; i++) { const a = i * 1.1 + rnd(), l = 0.2 + rnd() * 0.16; trim.beam([Math.cos(a) * 0.05, 0.1, Math.sin(a) * 0.05], [Math.cos(a) * l, 0.05, Math.sin(a) * l], 0.07, 0.07, COAL); }
  for (let i = 0; i < 3; i++) { const a = 0.5 + (i * Math.PI * 2) / 3; shell.beam([Math.cos(a) * 0.72, -0.1, Math.sin(a) * 0.72], [-Math.cos(a) * 0.06, 1.36, -Math.sin(a) * 0.06], 0.045, 0.045, BARK, [0, 0, 1]); } trim.beam([0, 1.3, 0], [0, 0.62, 0], 0.012, 0.012, DARK, [0, 0, 1]); round(shell, 0, 0.36, 0, 0.14, 0.2, look('plain', 0.03, 0.03, 0.032, 0.6), 12);
  for (const s of SEATS) { const k = pairAt(s.x, s.z).shell; k.at(s.x, at(s.x, s.z), s.z, s.yaw); k.top = null; k.beam([-0.62, 0.17, 0], [0.62, 0.17, 0], 0.34, 0.25, BARK).beam([-0.625, 0.17, 0], [0.625, 0.17, 0], 0.25, 0.34, BARK); }
}

export function raiseWest(w: West, pairAt: At, at: Land) {
  for (const p of w.pieces) fence(pairAt(p.x, p.z), p, at);
  for (const l of w.leaves) { const c = pairAt(l.x, l.z); for (const k of [c.shell, c.trim]) { k.at(l.x, at(l.x, l.z), l.z, l.yaw + l.open); k.top = null; } const T = LINK_HIGH - 0.05; c.shell.beam([0, -0.5, 0], [0, T + 0.15, 0], 0.09, 0.09, PIPE, [1, 0, 0]).beam([l.long - 0.03, 0.08, 0], [l.long - 0.03, T, 0], 0.05, 0.05, PIPE, [1, 0, 0]).beam([0, T, 0], [l.long, T, 0], 0.05, 0.05, PIPE).beam([0, 0.1, 0], [l.long, 0.1, 0], 0.05, 0.05, PIPE).beam([0, 0.1, 0], [l.long, T, 0], 0.035, 0.035, PIPE); wire(c, l.long, T); }
  for (const s of w.sheds) small(pairAt(s.x, s.z), s, at); for (const t of w.tarps) tarp(pairAt(t.x, t.z), t, at); for (const t of w.tables) table(pairAt(t.x, t.z), t, at); if (w.fire) hearth(pairAt, at); raiseZone(w.things, pairAt, at);
}

/** The grocery store: a wide low box with its glass along the lot, a roof over the walk, and its name in big letters. Its front is the block's own front. */
export function grocery(c: Crew, b: Block, at: Land) {
  const { y, low } = footOf(b, at), f = new Frame(c, b, y, low), { shell, trim } = c, w = b.long / 2, e = b.wide / 2, T = b.high, rnd = mulberry32(3030), WALL = look('paintbrick', 0.8, 0.74, 0.62), BAND = look('stucco', 0.62, 0.3, 0.16), PIER = look('brick', 0.95, 0.85, 0.78), CAP = look('paint', 0.3, 0.28, 0.25), LIT = look('paint', 0.95, 0.9, 0.76), FRAME = look('paint', 0.16, 0.16, 0.16);
  for (const [a, q, side] of [[[-w, e], [w, e], 'front'], [[w, e], [w, -e], 'right'], [[w, -e], [-w, -e], 'back'], [[-w, -e], [-w, e], 'left']] as const) {
    const L = f.wall(a, q, T); f.foot(L, BASE, 0, 0.03);
    if (side !== 'front') {
      const holes: Hole[] = side === 'back' ? [{ from: 4, to: 7.4, y0: 0, y1: 3 }, { from: 9, to: 10, y0: 0, y1: 2.1 }, { from: L - 4, to: L - 3, y0: 0, y1: 2.1 }] : []; wallFace(shell, L, 0, T, holes, shaded(WALL, 0.92)); shell.slab(-0.05, L + 0.05, T - 0.02, T + 0.12, -0.3, 0.06, CAP);
      if (side === 'back') { rollDoor(c, holes[0], look('shutter', 0.5, 0.5, 0.48), CAP, 0.14); casing(trim, holes[0], 0.12, 0.04, CAP); for (const o of holes.slice(1)) { casing(trim, o, 0.09, 0.03, CAP); doorIn(c, o, 'panels', METAL, CAP, null, 0.08, 0.03); wallLamp(c, o.to + 0.35, 2.1); } for (const x of [3.7, 7.7]) shell.beam([x, -0.3, 0.5], [x, 0.95, 0.5], 0.16, 0.16, look('paint', 0.6, 0.46, 0.08), [1, 0, 0]); shell.slab(12, 15, 0.1, 2.2, 0, 1, shaded(METAL, 1.4)); }
      continue;
    }
    const mid = L / 2, door: Hole = { from: mid - 1.9, to: mid + 1.9, y0: 0, y1: 2.6 }, bays: Hole[] = [1.3, 5.2, 9.1].flatMap((d): Hole[] => [{ from: mid - 2.6 - d - 2.3, to: mid - 2.6 - d + 1.1, y0: 0.55, y1: 2.75 }, { from: mid + 2.6 + d - 1.1, to: mid + 2.6 + d + 2.3, y0: 0.55, y1: 2.75 }]), all = [door, ...bays];
    wallFace(shell, L, 0, 3.5, all, WALL); wallFace(shell, L, 3.5, T, [], BAND); shell.slab(-0.06, L + 0.06, T - 0.02, T + 0.14, -0.3, 0.08, CAP);
    for (const [i, o] of bays.entries()) { windowIn(c, o, { deep: 0.12, lining: FRAME, sill: FRAME, frame: FRAME, sash: { across: 3, up: 1, slides: null }, round: 'none', trim: FRAME }, room(Math.max(0.3, o.from - 3), Math.min(L - 0.3, o.to + 3), 0, 3.3, 9, 'shop', 640 + (i % 2) * 90), i === 1 || i === 4 ? 2 : i === 5 ? 1 : 0, rnd); shell.slab(o.from - 0.25, o.to + 0.25, 0, 0.5, 0, 0.06, PIER); }
    sides(trim, door, 0, -0.14, FRAME); doorIn(c, { ...door, to: mid }, 'glass', METAL, FRAME, room(mid - 5, mid + 5, 0, 3.3, 12, 'shop', 640), 0.1, 0.03, true); doorIn(c, { ...door, from: mid }, 'glass', METAL, FRAME, room(mid - 5, mid + 5, 0, 3.3, 12, 'shop', 640), 0.1, 0.03, true);
    // the roof over the walk
    const O = 2.7, Y = 3.1; shell.slab(0.4, L - 0.4, Y, Y + 0.14, 0, O, shaded(CAP, 1.3)).slab(0.35, L - 0.35, Y - 0.1, Y + 0.5, O, O + 0.1, BAND); for (let i = 0; i < 7; i++) { const x = 0.9 + ((L - 1.8) * i) / 6; if (i === 3) continue; shell.box(x, -0.4, O - 0.25, 0.4, Y + 0.4, 0.4, PIER); } shell.slab(0, L, -0.4, 0.02, 0, O + 0.3, BASE);
    // its name, on a board that stands up over the roof
    shell.slab(mid - 7.6, mid + 7.6, 3.95, 7, -0.1, 0.16, CAP); shell.slab(mid - 7.4, mid + 7.4, 4.1, 6.85, 0.16, 0.2, look('paint', 0.1, 0.21, 0.13)); letters(trim, 'TALL FIR', mid, 5.45, 1.05, 0.215, LIT, 0.17); letters(trim, 'FOODS', mid, 4.35, 0.8, 0.215, LIT, 0.15, (i) => i === 3);
    // carts that nobody brought back in, and the ice box by the door
    const cart = (x: number, z: number, turn: number, over: boolean) => { const k = trim, p = (u: number, v: number, o: number): V => { const [vv, oo] = over ? [0.25 - o, v - 0.1] : [v, o], cs = Math.cos(turn), sn = Math.sin(turn); return [x + u * cs + oo * sn, vv, z - u * sn + oo * cs]; }, r = 0.018; for (const o of [-0.25, 0.25]) { k.beam(p(-0.42, 0.12, o), p(0.42, 0.12, o), r * 1.5, r * 1.5, METAL).beam(p(-0.42, 0.12, o), p(-0.5, 1, o), r * 1.5, r * 1.5, METAL); for (const v of [0.5, 0.64, 0.78, 0.92]) k.beam(p(-0.46, v, o), p(0.46, v - 0.06, o * 0.85), r, r, METAL); for (const u of [-0.3, -0.1, 0.1, 0.3, 0.46]) k.beam(p(u, 0.46, o * 0.92), p(u, 0.9, o * 0.92), r, r, METAL); for (const u of [-0.38, 0.38]) k.box(...p(u, over ? 0.12 : 0, o), 0.09, 0.1, 0.05, DARK); } for (const u of [-0.46, -0.2, 0.05, 0.28, 0.46]) k.beam(p(u, 0.46, -0.24), p(u, 0.46, 0.24), r, r, METAL); k.beam(p(-0.52, 1, -0.27), p(-0.52, 1, 0.27), 0.03, 0.03, look('plain', 0.4, 0.06, 0.04, 0.5)); };
    for (let i = 0; i < 4; i++) cart(mid + 4.2 + i * 0.3, 1.5, Math.PI, false); cart(mid - 6, 3.9, 0.7, true); cart(mid + 9.5, 6.4, 2.2, false); shell.slab(mid - 4.6, mid - 2.7, 0.02, 1.9, 0.05, 0.85, look('paint', 0.72, 0.74, 0.74)); letters(trim, 'ICE', mid - 3.65, 1.2, 0.42, 0.87, look('paint', 0.1, 0.25, 0.5));
  }
  f.home(); const k: Kit = shell; k.face([[-w, T - 0.35, e], [w, T - 0.35, e], [w, T - 0.35, -e], [-w, T - 0.35, -e]], look('bitumen', 0.85)); for (const [x, z, s] of [[-8, -2, 1], [3, -4, 1.2], [10, 1, 0.8]]) k.box(x, T - 0.35, z, 2 * s, 1.2 * s, 1.6 * s, shaded(METAL, 1.5)); f.done();
}
