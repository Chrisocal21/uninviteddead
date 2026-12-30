/** Draws what is left in the streets (`clutter.ts` says where), in the same worn material as the buildings. No real makes. */
import type { CarPart } from '../build/strip';
import { mulberry32 } from '../land/util/rng';
import { BELT, CAB, isCar, parkedPose, type Item } from './clutter';
import { GLASS, look, type Pair, type V } from './fronts';
import type { Kit, Look } from './kit';
import { laidOf } from './tires';
import { layTires } from './tiresView';

const DARK = look('plain', 0.035, 0.035, 0.037, 0.8), STEEL = look('plain', 0.24, 0.25, 0.25, 0.45), BAY = look('plain', 0.055, 0.052, 0.048, 0.85), CABIN = look('plain', 0.085, 0.078, 0.07, 0.9), WOOD = look('wood', 0.62, 0.56, 0.5), BOARD = look('planks', 0.75, 0.68, 0.58), POLE = look('wood', 0.42, 0.35, 0.29);
const PAINTS = [look('plain', 0.3, 0.06, 0.045, 0.45), look('plain', 0.07, 0.12, 0.2, 0.45), look('plain', 0.4, 0.39, 0.35, 0.45), look('plain', 0.1, 0.16, 0.11, 0.5), look('plain', 0.33, 0.26, 0.15, 0.5), look('plain', 0.14, 0.14, 0.15, 0.45), look('tin', 0.75, 0.62, 0.5)];
const BAGS = look('plain', 0.03, 0.032, 0.035, 0.4), BINS = [look('plain', 0.05, 0.11, 0.07, 0.6), look('plain', 0.06, 0.08, 0.13, 0.6), look('plain', 0.09, 0.09, 0.09, 0.6)];

/** A face that looks away from `mid`, whichever way round it was given. */
function facing(k: Kit, p: V[], l: Look, mid: V) {
  const [a, b] = p, c = p[p.length - 1], u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  k.face(n[0] * (a[0] - mid[0]) + n[1] * (a[1] - mid[1]) + n[2] * (a[2] - mid[2]) > 0 ? p : [...p].reverse(), l);
}
/** A round thing lying across, from z0 to z1. */
function drum(k: Kit, x: number, y: number, z0: number, z1: number, r: number, l: Look, cap: Look, n = 10) {
  const at = (i: number, z: number, q = r): V => [x + Math.cos((i / n) * Math.PI * 2) * q, y + Math.sin((i / n) * Math.PI * 2) * q, z], mid: V = [x, y, (z0 + z1) / 2];
  for (let i = 0; i < n; i++) facing(k, [at(i, z0), at(i + 1, z0), at(i + 1, z1), at(i, z1)], l, mid);
  for (const z of [z0, z1]) { facing(k, Array.from({ length: n }, (_, i) => at(i, z)), l, mid); facing(k, Array.from({ length: n }, (_, i) => at(i, z + Math.sign(z - mid[2]) * 0.01, r * 0.58)), cap, mid); }
}

/** Where in the two kits something was drawn: from and to, in corners of triangles. */
export type Span = { shell: [number, number]; trim: [number, number] };
export const during = ({ shell, trim }: Pair, draw: () => void): Span => { const a = shell.thirds, b = trim.thirds; draw(); return { shell: [a, shell.thirds], trim: [b, trim.thirds] }; };
/** How far a car comes down when it stands on its brakes (m), and how thick those are. */
const HUB = 0.13;
export const sinks = (it: Item) => (it.kind === 'pickup' ? 0.37 : 0.32) - HUB;

/** What can be taken off it is drawn by itself, and says where: under the hood and behind the doors there is something to see. */
function car(pair: Pair, it: Item, rnd: () => number): Record<CarPart, Span> {
  const { shell, trim } = pair, paint = PAINTS[Math.floor(rnd() * PAINTS.length)], L = it.long / 2, W = it.wide / 2, H = it.high, truck = it.kind === 'pickup', [c0, c1] = CAB[it.kind as keyof typeof CAB], sill = 0.3, mid: V = [0, 0.6, 0];
  // the body, slice by slice from the tail: [along, height, half width]. The fourth slice is the doors, and the fifth the hood
  const tail = truck ? BELT : BELT - 0.04, cut: V[] = [[-L, tail - 0.12, W * 0.93], [-L + 0.12, tail, W], [c0 - (truck ? 0 : 0.35), truck ? BELT : BELT + 0.02, W], [c1 + 0.55, BELT, W], [L - 0.4, BELT - 0.12, W * 0.97], [L, BELT - 0.24, W * 0.88]];
  const over = (i: number) => { const [x0, y0, w0] = cut[i - 1], [x1, y1, w1] = cut[i]; shell.face([[x0, y0, w0], [x1, y1, w1], [x1, y1, -w1], [x0, y0, -w0]], paint); };
  const beside = (i: number) => { const [x0, y0, w0] = cut[i - 1], [x1, y1, w1] = cut[i]; for (const k of [-1, 1]) facing(shell, [[x0, sill, w0 * k], [x1, sill, w1 * k], [x1, y1, w1 * k], [x0, y0, w0 * k]], paint, mid); };
  for (let i = 1; i < cut.length; i++) { if (i !== 4 && i !== 3 && !(truck && i === 2)) over(i); if (i !== 3) beside(i); }
  facing(shell, [[-L, sill, W * 0.93], [-L, sill, -W * 0.93], [-L, tail - 0.12, -W * 0.93], [-L, tail - 0.12, W * 0.93]], paint, mid);
  facing(shell, [[L, sill, W * 0.88], [L, sill, -W * 0.88], [L, BELT - 0.24, -W * 0.88], [L, BELT - 0.24, W * 0.88]], paint, mid);
  facing(shell, [[-L, sill, W * 0.9], [L, sill, W * 0.88], [L, sill, -W * 0.88], [-L, sill, -W * 0.9]], DARK, mid);
  /** The inside of a box: what you see of it when its lid or its side is off. */
  const hollow = (x0: number, x1: number, y0: number, y1: number, w: number, l: Look, sides = true) => {
    const m: V = [(x0 + x1) / 2, (y0 + y1) / 2, 0], inward = (p: V[]) => { const c = p.reduce((q, v) => [q[0] + v[0] / 4, q[1] + v[1] / 4, q[2] + v[2] / 4] as V, [0, 0, 0]); facing(shell, p, l, [c[0] * 2 - m[0], c[1] * 2 - m[1], c[2] * 2 - m[2]]); };
    inward([[x0, y0, w], [x1, y0, w], [x1, y0, -w], [x0, y0, -w]]); for (const x of [x0, x1]) inward([[x, y0, w], [x, y0, -w], [x, y1, -w], [x, y1, w]]); if (sides) for (const k of [-w, w]) inward([[x0, y0, k], [x1, y0, k], [x1, y1, k], [x0, y1, k]]);
  };
  hollow(c1 + 0.57, L - 0.42, 0.36, BELT - 0.13, W * 0.94, BAY); trim.box((c1 + L) / 2 + 0.05, 0.37, -W * 0.45, 0.3, 0.2, 0.2, DARK); // where the engine was, and the box the battery sat in
  hollow(cut[2][0] + 0.02, c1 + 0.53, 0.33, BELT - 0.01, W * 0.96, CABIN, false); shell.box(c1 + 0.42, 0.62, 0, 0.2, 0.26, W * 1.86, CABIN); trim.box((c0 + c1) / 2, 0.33, 0, c1 - c0, 0.12, 0.2, CABIN);
  { const x = c1 + 0.2, z = -W * 0.45, r = 0.18, at = (i: number): V => [x - Math.sin((i / 8) * Math.PI * 2) * r * 0.45, 0.86 + Math.sin((i / 8) * Math.PI * 2) * r * 0.9, z + Math.cos((i / 8) * Math.PI * 2) * r]; for (let i = 0; i < 8; i++) trim.beam(at(i), at(i + 1), 0.022, 0.022, DARK); trim.beam([x, 0.86, z], [x + 0.18, 0.76, z], 0.03, 0.03, DARK); }
  if (truck) { // the open bed
    const x0 = -L + 0.12, x1 = c0, w = W - 0.09, y = 0.62, bed = look('tin', 0.5);
    shell.face([[x0, y, w], [x1, y, w], [x1, y, -w], [x0, y, -w]], bed);
    const inside: V = [(x0 + x1) / 2, 0.8, 0], turned = (p: V[]) => { const at: V = [p[0][0] * 2 - inside[0], 0.8, p[0][2] * 2 - inside[2]]; facing(shell, p, bed, at); };
    for (const k of [-1, 1]) { turned([[x0, y, w * k], [x1, y, w * k], [x1, BELT, w * k], [x0, BELT, w * k]]); shell.face(k > 0 ? [[x0, BELT, W], [x1, BELT, W], [x1, BELT, w], [x0, BELT, w]] : [[x0, BELT, -w], [x1, BELT, -w], [x1, BELT, -W], [x0, BELT, -W]], paint); }
    turned([[x0, y, w], [x0, y, -w], [x0, BELT, -w], [x0, BELT, w]]); turned([[x1, y, w], [x1, y, -w], [x1, BELT, -w], [x1, BELT, w]]);
  }
  // the cabin: a roof on posts, and glass all round
  const b0 = c0 - (truck ? 0.02 : it.kind === 'wagon' ? 0.12 : 0.55), b1 = c1 + 0.6, w = W * 0.93, t = W * 0.76, at = (x: number, y: number, z: number): V => [x, y, z], up: V = [(c0 + c1) / 2, 1.1, 0];
  shell.beam([c0 - 0.02, H - 0.025, 0], [c1 + 0.02, H - 0.025, 0], t * 2 + 0.05, 0.06, paint);
  const post = (x0: number, x1: number, k: number, wide = 0.07) => shell.beam([x0, BELT - 0.02, w * k], [x1, H - 0.03, t * k], wide, 0.05, paint, [0, 0, 1]);
  for (const k of [-1, 1]) { post(b0, c0, k, 0.1); post(b1, c1, k); post((c0 + c1) / 2 + 0.05, (c0 + c1) / 2, k); if (it.kind === 'wagon') post(c0 + 0.75, c0 + 0.75, k); shell.beam([cut[2][0], sill + 0.05, (W - 0.05) * k], [c1 + 0.55, sill + 0.05, (W - 0.05) * k], 0.08, 0.1, paint); }
  // bumpers and lights
  for (const [x, s] of [[L, 1], [-L, -1]]) { trim.box(x + 0.03 * s, 0.36, 0, 0.12, 0.17, it.wide * 0.94, STEEL); for (const k of [-1, 1]) trim.box(x, s > 0 ? 0.54 : 0.6, W * 0.64 * k, 0.04, 0.13, 0.28, s > 0 ? look('plain', 0.5, 0.5, 0.46, 0.3) : look('plain', 0.25, 0.02, 0.02, 0.3)); }
  trim.box(L + 0.005, 0.54, 0, 0.03, 0.13, W * 0.7, DARK);
  const flat = rnd() < 0.5 ? Math.floor(rnd() * 4) : -1, wheels = ([[L - 0.85, 1], [L - 0.85, -1], [-L + 0.9, 1], [-L + 0.9, -1]] as const).map(([x, k], i) => { const r = truck ? 0.37 : 0.32; return { x, k, r, y: i === flat ? r - 0.06 : r }; });
  for (const { x, k, r } of wheels) drum(shell, x, r, (W - 0.16) * k, (W - 0.03) * k, HUB, STEEL, DARK, 8);
  return {
    wheels: during(pair, () => { for (const { x, k, r, y } of wheels) drum(shell, x, y, (W - 0.2) * k, (W + 0.025) * k, r, DARK, STEEL); }),
    engine: during(pair, () => over(4)),
    doors: during(pair, () => {
      beside(3); over(3);
      for (const k of [-1, 1]) facing(shell, [at(b0, BELT, w * k), at(b1, BELT, w * k), at(c1, H - 0.03, t * k), at(c0, H - 0.03, t * k)], GLASS, up);
      facing(shell, [at(b1, BELT, w), at(b1, BELT, -w), at(c1, H - 0.03, -t), at(c1, H - 0.03, t)], GLASS, up); facing(shell, [at(b0, BELT, w), at(b0, BELT, -w), at(c0, H - 0.03, -t), at(c0, H - 0.03, t)], GLASS, up);
      for (const k of [-1, 1]) for (const x of truck ? [c0, c1 + 0.35] : [c0 - 0.1, (c0 + c1) / 2 + 0.05, c1 + 0.4]) trim.box(x, 0.36, (W + 0.002) * k, 0.018, BELT - 0.42, 0.012, DARK);
    }),
  };
}

/** Says where the parts of a car are that can come off it. */
export function drop(pair: Pair, it: Item, groundAt: (x: number, z: number) => number): Record<CarPart, Span> | null {
  const { shell, trim } = pair, rnd = mulberry32(it.seed), y = groundAt(it.x, it.z);
  if (isCar(it.kind)) {
    const pose = parkedPose(it, groundAt);
    for (const k of [shell, trim]) k.at(it.x, pose.y, it.z, it.yaw, pose.pitch, pose.roll);
    return car(pair, it, rnd);
  }
  for (const k of [shell, trim]) k.at(it.x, y, it.z, it.yaw);
  const { long: L, wide: W, high: H } = it;
  switch (it.kind) {
    case 'bin': {
      const l = BINS[Math.floor(rnd() * 3)], mid: V = it.down ? [0, 0.3, 0] : [0, 0.5, 0], tall = it.down ? L : H;
      // narrower at the foot; lying down, its height runs along x
      const at = (u: number, h: number, v: number): V => (it.down ? [h - tall / 2, u + 0.3, v] : [u, h, v]), ring = (h: number, r: number): V[] => [at(-r, h, -r), at(r, h, -r), at(r, h, r), at(-r, h, r)], a = ring(0.05, 0.22), b = ring(tall - 0.1, 0.29);
      for (let i = 0; i < 4; i++) facing(shell, [a[i], a[(i + 1) % 4], b[(i + 1) % 4], b[i]], l, mid);
      facing(shell, a, l, mid); facing(shell, b, it.down ? DARK : l, mid);
      if (it.down) trim.box(tall / 2 + 0.25, 0.01, 0.1, 0.55, 0.05, 0.6, l); else { const c = ring(tall - 0.09, 0.32), d = ring(tall, 0.3); for (let i = 0; i < 4; i++) facing(shell, [c[i], c[(i + 1) % 4], d[(i + 1) % 4], d[i]], l, mid); facing(shell, d, l, mid); }
      break;
    }
    case 'bags':
      for (const [x, z, r] of [[-0.2, 0, 0.29], [0.24, 0.05, 0.24], [0.02, -0.12, 0.2]]) { // lumps, tied at the top
        const ring = (h: number, q: number): V[] => Array.from({ length: 7 }, (_, i) => { const a = (i / 7) * Math.PI * 2 + r * 9, e = q * (0.88 + 0.24 * ((i * 37 + Math.round(r * 100)) % 10) / 10); return [x + Math.cos(a) * e, h, z + Math.sin(a) * e]; }), rows = [ring(-0.04, r * 0.85), ring(r * 0.6, r), ring(r * 1.25, r * 0.7), ring(r * 1.6, r * 0.12)], mid: V = [x, r * 0.6, z];
        for (let j = 1; j < 4; j++) for (let i = 0; i < 7; i++) facing(shell, [rows[j - 1][i], rows[j - 1][(i + 1) % 7], rows[j][(i + 1) % 7], rows[j][i]], BAGS, mid);
      }
      break;
    case 'dumpster': {
      const l = [look('green', 0.7), look('plain', 0.08, 0.12, 0.2, 0.6), look('tin', 0.7, 0.6, 0.5)][Math.floor(rnd() * 3)], open = rnd() < 0.5;
      shell.box(0, 0.12, 0, L, H - 0.24, W - 0.12, l); for (const x of [-0.6, 0, 0.6]) trim.box(x, 0.14, 0, 0.06, H - 0.3, W - 0.04, l); trim.box(0, H - 0.2, 0, L + 0.06, 0.08, W - 0.04, l);
      for (const x of [-L / 4, L / 4]) if (open && x > 0) shell.beam([x, H - 0.1, -W / 2 + 0.02], [x, H + 0.45, -W / 2 - 0.22], L / 2 - 0.04, 0.04, DARK, [0, 0, 1]); else shell.box(x, H - 0.12, 0, L / 2 - 0.03, 0.05, W, DARK);
      for (const x of [-0.8, 0.8]) for (const z of [-0.4, 0.4]) trim.box(x, 0, z, 0.1, 0.13, 0.08, DARK); break;
    }
    case 'pallets': for (let n = 0, h = 0; h < H - 0.1; n++, h += 0.15) { const o = (rnd() - 0.5) * 0.1; for (let i = 0; i < 5; i++) shell.box(o, h + 0.11, -W / 2 + 0.08 + i * ((W - 0.16) / 4), L, 0.025, 0.12, BOARD); for (const x of [-L / 2 + 0.06, 0, L / 2 - 0.06]) shell.box(x + o, h, 0, 0.07, 0.11, W, BOARD); } break;
    case 'bench': for (const z of [0.02, 0.16]) shell.box(0, 0.42, z, L, 0.04, 0.12, WOOD); for (const h of [0.56, 0.72]) shell.box(0, h, -0.14, L, 0.12, 0.035, WOOD); for (const x of [-L / 2 + 0.2, L / 2 - 0.2]) { shell.box(x, 0, 0.17, 0.05, 0.42, 0.05, DARK); shell.box(x, 0, -0.17, 0.05, H, 0.05, DARK); trim.box(x, 0.38, 0, 0.05, 0.04, 0.38, DARK); } break;
    case 'mailbox': { const l = [STEEL, look('plain', 0.07, 0.07, 0.08, 0.5), look('plain', 0.35, 0.34, 0.3, 0.6)][Math.floor(rnd() * 3)], lean = (rnd() - 0.5) * 0.25; shell.beam([0, -0.2, 0], [lean, H - 0.24, 0], 0.09, 0.09, WOOD, [0, 0, 1]); shell.box(lean, H - 0.24, 0.02, 0.2, 0.22, W, l); trim.box(lean + 0.11, H - 0.12, -0.05, 0.02, 0.16, 0.05, look('plain', 0.35, 0.03, 0.03, 0.5)); break; }
    case 'fence': {
      for (const x of [-L / 2 + 0.04, L / 2 - 0.04]) shell.box(x, -0.35, 0, 0.09, H + 0.35, 0.09, WOOD);
      for (const h of [0.3, H - 0.25]) shell.box(0, h, 0, L, 0.08, 0.04, WOOD);
      for (let x = -L / 2 + 0.17; x < L / 2 - 0.1; x += 0.185) { if (rnd() < 0.1) continue; const lean = rnd() < 0.1 ? (rnd() - 0.5) * 0.3 : 0; trim.beam([x, -0.02, 0.035], [x + lean, H - 0.02 - rnd() * 0.06, 0.035], 0.14, 0.022, BOARD, [0, 0, 1]); }
      break;
    }
    case 'pole': {
      const lean = (rnd() - 0.5) * 0.12, n = 7, ring = (h: number, r: number): V[] => Array.from({ length: n }, (_, i) => [lean * (h / H) + Math.cos((i / n) * Math.PI * 2) * r, h, Math.sin((i / n) * Math.PI * 2) * r]), a = ring(-0.8, 0.15), b = ring(H, 0.1);
      for (let i = 0; i < n; i++) facing(shell, [a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]], POLE, [0, H / 2, 0]);
      shell.box(lean, H - 0.55, 0, 0.1, 0.12, 2.1, POLE); for (const z of ARM) trim.box(lean, H - 0.43, z, 0.07, 0.14, 0.07, STEEL);
      if (rnd() < 0.25) shell.box(lean + 0.02, H - 1.9, 0.32, 0.38, 0.8, 0.38, STEEL); break;
    }
    case 'paper': { const w = L / 2, d = W / 2, c = 0.35 + rnd() * 0.2; trim.face([[-w, 0.035, d], [w, 0.035, d], [w, 0.05, -d], [-w, 0.035, -d]], look('plain', c, c * 0.97, c * 0.86)); break; }
    case 'tires': case 'tire': { // on the ground as it slopes there, a finger deep in it
      const [a, b, c, d] = it.points.map((p) => groundAt(p.x, p.z)); for (const k of [shell, trim]) k.at(it.x, (a + b + c + d) / 4 - 0.012, it.z, it.yaw, (b + c - a - d) / 2 / L, (c + d - a - b) / 2 / W);
      layTires(pair, laidOf(it.kind, it.seed), 0.86 + rnd() * 0.22); break;
    }
    default: break;
  }
  return null;
}
/** Where the wires sit on a pole's arm. */
const ARM = [-0.92, 0.92];
/** Wires from pole to pole, sagging. They run straight, so an arm's left is the next one's left. */
export function wire({ trim }: Pair, a: Item, b: Item, groundAt: (x: number, z: number) => number) {
  const ya = groundAt(a.x, a.z) + a.high - 0.28, yb = groundAt(b.x, b.z) + b.high - 0.28, end = (p: Item, z: number) => ({ x: p.x + z * Math.sin(p.yaw), z: p.z + z * Math.cos(p.yaw) }), N = 6;
  trim.at(0, 0, 0);
  for (const z of ARM) {
    const p = end(a, z), q = end(b, z), at = (k: number): V => [p.x + (q.x - p.x) * k, ya + (yb - ya) * k - 1.1 * 4 * k * (1 - k), p.z + (q.z - p.z) * k];
    for (let i = 0; i < N; i++) trim.beam(at(i / N), at((i + 1) / N), 0.028, 0.028, DARK);
  }
}
