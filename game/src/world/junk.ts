/** Draws what is left in the streets (`clutter.ts` says where), in the same worn material as the buildings. No real makes. */
import { mulberry32 } from '../land/util/rng';
import { ARM, UNDER, UPRIGHT, onPole, type Lean, type Strand } from './askew';
import { leftovers } from './breakdownView';
import type { Item } from './clutter';
import { look, type Pair, type V } from './fronts';
import type { Kit, Look } from './kit';
import { laidOf } from './tires';
import { layTires } from './tiresView';

const DARK = look('plain', 0.035, 0.035, 0.037, 0.8), STEEL = look('plain', 0.24, 0.25, 0.25, 0.45), WOOD = look('wood', 0.62, 0.56, 0.5), BOARD = look('planks', 0.75, 0.68, 0.58), POLE = look('wood', 0.42, 0.35, 0.29);
const BAGS = look('plain', 0.03, 0.032, 0.035, 0.4), BINS = [look('plain', 0.05, 0.11, 0.07, 0.6), look('plain', 0.06, 0.08, 0.13, 0.6), look('plain', 0.09, 0.09, 0.09, 0.6)];

/** A face that looks away from `mid`, whichever way round it was given. */
function facing(k: Kit, p: V[], l: Look, mid: V) {
  const [a, b] = p, c = p[p.length - 1], u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  k.face(n[0] * (a[0] - mid[0]) + n[1] * (a[1] - mid[1]) + n[2] * (a[2] - mid[2]) > 0 ? p : [...p].reverse(), l);
}
/** Where in the two kits something was drawn: from and to, in corners of triangles. */
export type Span = { shell: [number, number]; trim: [number, number] };
export const during = ({ shell, trim }: Pair, draw: () => void): Span => { const a = shell.thirds, b = trim.thirds; draw(); return { shell: [a, shell.thirds], trim: [b, trim.thirds] }; };
/** Draws one thing. Cars are drawn elsewhere (`cars/carsView.ts`). `over`: how far a pole leans. */
export function drop(pair: Pair, it: Item, groundAt: (x: number, z: number) => number, over: Lean = UPRIGHT): void {
  const { shell, trim } = pair, rnd = mulberry32(it.seed), y = groundAt(it.x, it.z);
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
      const lean = (rnd() - 0.5) * 0.12, n = 7, from = [shell.points, trim.points], ring = (h: number, r: number): V[] => Array.from({ length: n }, (_, i) => [lean * (h / H) + Math.cos((i / n) * Math.PI * 2) * r, h, Math.sin((i / n) * Math.PI * 2) * r]), a = ring(-0.8, 0.15), b = ring(H, 0.1);
      for (let i = 0; i < n; i++) facing(shell, [a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]], POLE, [0, H / 2, 0]);
      shell.box(lean, H - 0.55, 0, 0.1, 0.12, 2.1, POLE); for (const z of ARM) trim.box(lean, H - 0.43, z, 0.07, 0.14, 0.07, STEEL);
      if (rnd() < 0.25) shell.box(lean + 0.02, H - 1.9, 0.32, 0.38, 0.8, 0.38, STEEL);
      if (over.by) { const c = Math.cos(it.yaw), s = Math.sin(it.yaw), u = over.x * c - over.z * s, v = over.x * s + over.z * c; [shell, trim].forEach((k, i) => k.tip(from[i], [0, 0, 0], [v, 0, -u], over.by)); } break;
    }
    case 'paper': { const w = L / 2, d = W / 2, c = 0.35 + rnd() * 0.2; trim.face([[-w, 0.035, d], [w, 0.035, d], [w, 0.05, -d], [-w, 0.035, -d]], look('plain', c, c * 0.97, c * 0.86)); break; }
    case 'tires': case 'tire': { // on the ground as it slopes there, a finger deep in it
      const [a, b, c, d] = it.points.map((p) => groundAt(p.x, p.z)); for (const k of [shell, trim]) k.at(it.x, (a + b + c + d) / 4 - 0.012, it.z, it.yaw, (b + c - a - d) / 2 / L, (c + d - a - b) / 2 / W);
      layTires(pair, laidOf(it.kind, it.seed), 0.86 + rnd() * 0.22); break;
    }
    case 'ambulance': leftovers(pair, it, groundAt); break; // itself is drawn with the cars
    default: break;
  }
}
/** Wires from pole to pole, sagging. They run straight, so an arm's left is the next one's left. `leans`: how each of the two stands. `strands`: what became of each wire (`askew.ts`). */
export function wire({ trim }: Pair, a: Item, b: Item, groundAt: (x: number, z: number) => number, leans: [Lean, Lean] = [UPRIGHT, UPRIGHT], strands: Strand[] = []) {
  const end = (p: Item, lean: Lean, z: number): V => { const o = onPole(p, lean, p.high - UNDER, z); return [p.x + o.x, groundAt(p.x, p.z) + o.y, p.z + o.z]; }, run = (at: V[], thick: number) => { for (let i = 1; i < at.length; i++) trim.beam(at[i - 1], at[i], thick, thick, DARK); };
  trim.at(0, 0, 0);
  ARM.forEach((z, k) => {
    const s = strands[k] ?? { how: 'up' }, p = end(a, leans[0], z), q = end(b, leans[1], z), N = s.how === 'low' ? 14 : 6, sag = s.how === 'low' ? s.sag : 1.1;
    if (s.how !== 'torn') { run(Array.from({ length: N + 1 }, (_, i): V => { const t = i / N, x = p[0] + (q[0] - p[0]) * t, w = p[2] + (q[2] - p[2]) * t, y = p[1] + (q[1] - p[1]) * t - sag * 4 * t * (1 - t); return [x, sag > 2 ? Math.max(y, groundAt(x, w) + 0.03) : y, w]; }), 0.028); return; }
    // it came off one pole, hangs down the other, and lies on over the road
    const [top, off] = s.from ? [q, p] : [p, q], [f] = s.path, foot = groundAt(f.x, f.z), down = Array.from({ length: 7 }, (_, i): V => { const t = i / 7, w = t ** 2.4; return [top[0] + (f.x - top[0]) * w, foot + 0.03 + (top[1] - foot) * (1 - t) ** 1.12, top[2] + (f.z - top[2]) * w]; });
    // as the ground runs, with a spot between every two: a road is round, and a curb stands up
    const flat = s.path.flatMap((o, i) => (i ? [{ x: (o.x + s.path[i - 1].x) / 2, z: (o.z + s.path[i - 1].z) / 2 }, o] : [o])).map((o): V => [o.x, groundAt(o.x, o.z) + 0.035, o.z]); run([...down, ...flat], 0.034);
    run([off, [off[0] + 0.05, off[1] - s.stub * 0.5, off[2] + 0.04], [off[0] + 0.22, off[1] - s.stub, off[2] + 0.1]], 0.028);
  });
}
