/** Draws what was left behind the ambulance that broke down (`breakdown.ts` says where), each thing on the ground as it slopes there. */
import { mulberry32 } from '../land/util/rng';
import { STRETCHER, leftAt, type LeftThere } from './breakdown';
import { look } from '../build/skins';
import { shaded, type Pair, type V } from './facade';
import type { Kit } from './kit';

const STEEL = look('steel', 0.42, 0.42, 0.41, 0.5), RUBBER = look('plain', 0.03, 0.03, 0.032), PAD = look('leather', 0.3, 0.31, 0.29), SHEET = look('cloth', 0.62, 0.6, 0.53), WOOL = look('cloth', 0.16, 0.2, 0.27), STRAP = look('cloth', 0.5, 0.19, 0.04), BAG = look('cloth', 0.42, 0.1, 0.045), PALE = look('cloth', 0.66, 0.64, 0.56), RED = look('plain', 0.46, 0.05, 0.03, 0.35), GREEN = look('steel', 0.13, 0.24, 0.15, 0.5);
type Ground = (x: number, z: number) => number;

export function leftovers({ shell, trim }: Pair, it: { x: number; z: number; yaw: number; seed: number }, groundAt: Ground) {
  /** The frame of one of them: x along it, z across, 0 on the ground. */
  const on = (what: LeftThere, half = 0.3) => { const { x, z, yaw } = leftAt(it, what), c = Math.cos(yaw), s = Math.sin(yaw), h = (u: number, v: number) => groundAt(x + u * c + v * s, z - u * s + v * c), a = h(half, 0), b = h(-half, 0), d = h(0, half), e = h(0, -half); for (const k of [shell, trim]) k.at(x, (a + b + d + e) / 4, z, yaw, (a - b) / 2 / half, (d - e) / 2 / half); };
  on('stretcher', 0.75); stretcher(shell, trim); on('blanket'); heap(shell, it.seed); on('bag', 0.2); bag(shell, trim); on('things', 0.2); things(trim); on('triangle', 0.2); triangle(shell, trim, true); on('fallen', 0.2); triangle(shell, trim, false);
}
/** Out on its wheels, its back up, both straps open, the sheet half off it. Whoever lay on it is gone. */
function stretcher(k: Kit, trim: Kit) {
  const [L, W] = STRETCHER, y = 0.62, z = W / 2 - 0.02, up: V = [0.86, y + 0.42, 0];
  k.box(-0.33, y, 0, 1.24, 0.09, W - 0.1, PAD).beam([0.29, y + 0.045, 0], up, W - 0.1, 0.09, PAD);
  for (const g of [-z, z]) { k.beam([-L / 2, y - 0.01, g], [L / 2 - 0.05, y - 0.01, g], 0.028, 0.028, STEEL).beam([-0.72, y, g * 0.86], [0.42, 0.1, g * 0.86], 0.026, 0.026, STEEL).beam([0.5, y, g * 0.86], [-0.64, 0.1, g * 0.86], 0.026, 0.026, STEEL); for (const x of [-0.66, 0.44]) { trim.box(x, 0, g * 0.86, 0.13, 0.1, 0.03, RUBBER).box(x, 0.015, g * 0.86, 0.1, 0.13, 0.03, RUBBER); } trim.beam([-0.5, y + 0.16, g], [0.12, y + 0.16, g], 0.022, 0.022, STEEL).beam([-0.5, y, g], [-0.5, y + 0.16, g], 0.022, 0.022, STEEL).beam([0.12, y, g], [0.12, y + 0.16, g], 0.022, 0.022, STEEL); }
  for (const x of [-L / 2, L / 2 - 0.05]) k.beam([x, y - 0.01, -z], [x, y - 0.01, z], 0.028, 0.028, STEEL);
  // the straps: undone, one end over each side
  for (const [x, drop] of [[-0.62, 0.3], [0.2, 0.42]] as const) for (const g of [-1, 1]) trim.beam([x, y + 0.1, g * 0.1], [x + 0.02, y + 0.095, g * (z + 0.03)], 0.05, 0.008, STRAP).beam([x + 0.02, y + 0.095, g * (z + 0.03)], [x + 0.05, y - drop * (g > 0 ? 1 : 0.6), g * (z + 0.05)], 0.05, 0.008, STRAP).box(x + 0.05, y - drop * (g > 0 ? 1 : 0.6) - 0.05, g * (z + 0.05), 0.06, 0.06, 0.012, STEEL);
  // the sheet slid off to one side and hangs to the ground
  const top = y + 0.1, us = [-0.85, -0.6, -0.36, -0.1], rows = us.map((x, i): V[] => [[x, top + 0.012, -0.16 + i * 0.05], [x, top + 0.014, z - 0.02], [x + 0.02, top - 0.03, z + 0.05], [x + 0.05 * (i % 2), 0.32 - 0.06 * i, z + 0.09], [x + 0.06, 0.03, z + 0.17 + 0.05 * (i % 2)]]);
  for (let i = 1; i < rows.length; i++) for (let j = 1; j < rows[0].length; j++) { const q = [rows[i - 1][j], rows[i][j], rows[i][j - 1], rows[i - 1][j - 1]], l = shaded(SHEET, 0.72 + ((i * 7 + j * 3) % 5) * 0.06); k.face(q, l).face([...q].reverse(), shaded(l, 0.7)); }
  k.box(0.66, y + 0.33, 0, 0.3, 0.09, 0.36, PALE);
}
/** A wool blanket, dropped on the way. */
function heap(k: Kit, seed: number) {
  const rnd = mulberry32(seed ^ 0x17), N = 6, M = 5, at = Array.from({ length: N + 1 }, (_, i) => Array.from({ length: M + 1 }, (_, j): V => { const u = i / N, v = j / M, in_ = Math.min(u, 1 - u, v, 1 - v) * 2; return [(u - 0.5) * 1.25 + (rnd() - 0.5) * 0.14, 0.012 + Math.min(1, in_ * 1.7) * (0.05 + rnd() * 0.15), (v - 0.5) * 0.85 + (rnd() - 0.5) * 0.12]; }));
  for (let i = 1; i <= N; i++) for (let j = 1; j <= M; j++) { const [a, b, c, d] = [at[i - 1][j], at[i][j], at[i][j - 1], at[i - 1][j - 1]], l = shaded(WOOL, 0.75 + rnd() * 0.4); k.face([a, b, c], l).face([a, c, d], l); }
}
/** The bag with the bandages, on its side and open. */
function bag(k: Kit, trim: Kit) {
  k.box(0, 0, 0, 0.54, 0.25, 0.3, BAG); trim.box(0, 0.09, 0.152, 0.55, 0.05, 0.006, PALE).box(0, 0.09, -0.152, 0.55, 0.05, 0.006, PALE).box(0.02, 0.251, 0.02, 0.42, 0.004, 0.2, RUBBER); k.beam([0, 0.25, -0.14], [0.03, 0.31, -0.36], 0.5, 0.012, BAG);
  for (const x of [-0.13, 0.13]) trim.beam([x, 0.25, 0.1], [x * 0.7, 0.36, 0.17], 0.03, 0.012, RUBBER); trim.beam([-0.09, 0.36, 0.17], [0.09, 0.36, 0.17], 0.03, 0.014, RUBBER);
}
/** Rolls of bandage, a few packets and a bottle of oxygen that nobody could use. */
function things(k: Kit) {
  for (const [x, z, a] of [[0.05, 0.02, 0.3], [0.2, -0.13, 1.1], [-0.2, 0.12, 2]] as const) k.beam([x, 0.035, z], [x + Math.cos(a) * 0.08, 0.035, z + Math.sin(a) * 0.08], 0.07, 0.07, PALE); for (const [x, z, a] of [[0.34, 0.1, 0.5], [-0.06, -0.22, 1.9], [-0.36, -0.05, 0.1]] as const) k.beam([x, 0.012, z], [x + Math.cos(a) * 0.13, 0.014, z + Math.sin(a) * 0.13], 0.09, 0.012, SHEET);
  k.beam([-0.55, 0.06, 0.28], [-0.05, 0.06, 0.4], 0.12, 0.12, GREEN).beam([-0.05, 0.06, 0.4], [0.03, 0.06, 0.42], 0.05, 0.05, STEEL);
}
/** `up`: it stands and looks both ways along the road. Else the wind had it. */
function triangle(k: Kit, trim: Kit, up: boolean) {
  const r = 0.27, p = (a: number, q: number): V => { const x = Math.sin(a) * q, y = Math.cos(a) * q; return up ? [x, y + r * 0.5 + 0.09, y * 0.12] : [x, 0.03, y]; }, c = [0, 1, 2].map((i) => p((i * 2 * Math.PI) / 3, r)), n: V = up ? [0, 0, 1] : [0, 1, 0];
  for (let i = 0; i < 3; i++) k.beam(c[i], c[(i + 1) % 3], up ? 0.014 : 0.055, up ? 0.055 : 0.014, i ? RED : shaded(RED, 0.8), up ? undefined : n);
  if (up) trim.beam([-0.2, 0.02, -0.12], [0.2, 0.02, 0.12], 0.035, 0.02, STEEL).beam([-0.2, 0.02, 0.12], [0.2, 0.02, -0.12], 0.035, 0.02, STEEL).beam([0, 0.02, 0], [0, 0.1, 0], 0.03, 0.02, STEEL);
}
