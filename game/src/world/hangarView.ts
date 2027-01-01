/** Draws the six hangars by the runway: sheet metal on a slab, a low gable, and big doors that slide on a rail toward the runway. Their own small door stays where it always was. */
import { luck } from './age';
import { doorIn, quad, shaded, wallFace, type Crew } from './facade';
import { look } from './fronts';
import { BASE, Frame, METAL, gabled, room, saddle } from './ownParts';
import type { Plot } from './plots';
import { along } from './plots';

const SHEETS = [[0.74, 0.75, 0.72], [0.62, 0.6, 0.52], [0.55, 0.62, 0.58]] as const, ROOF = look('seam', 0.5, 0.52, 0.52);

export function hangar(c: Crew, q: Plot) {
  const xs = q.p.map((p) => p.x), zs = q.p.map((p) => p.z), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs), w = (x1 - x0) / 2, e = (z1 - z0) / 2, mid = { x: (x0 + x1) / 2, z: (z0 + z1) / 2, yaw: 0 };
  const { shell, trim } = c, f = new Frame(c, mid, q.floor, q.low), T = q.top - q.floor, peak = q.roofPeak! - q.floor, /** Its ridge runs along the runway when it is wide. */ wide = w > e * 1.3, lot = (n: string) => luck(mid.x, mid.z, n), WALL = look('seam', ...SHEETS[Math.floor(lot('sheet') * SHEETS.length)]), EDGE = shaded(WALL, 0.72), LEAF = shaded(WALL, 0.88);
  const at = along(q.sides[q.front], q.door, 0), u = at.x - mid.x, v = at.z - mid.z;
  // north, west, south, east: each from its left end, seen from outside
  for (const [side, a, b] of [['n', [w, -e], [-w, -e]], ['w', [-w, -e], [-w, e]], ['s', [-w, e], [w, e]], ['e', [w, e], [w, -e]]] as const) {
    const gable = wide === (side === 'w' || side === 'e'), L = f.wall(a, b, gable ? peak : T), here = side === 's' ? v > e - 0.6 : side === 'w' ? u < 0.6 - w : side === 'e' ? u > w - 0.6 : v < 0.6 - e, x = side === 's' ? u + w : side === 'n' ? w - u : side === 'w' ? v + e : e - v;
    const door = here ? [{ from: x - 0.5, to: x + 0.5, y0: 0, y1: 2.1 }] : []; f.foot(L, BASE); gabled(shell, L, T, door, WALL, gable ? peak : null);
    for (const s of [0, L - 0.14]) shell.slab(s, s + 0.14, -0.1, T, 0, 0.03, EDGE);
    if (side === 's') { // the doors for the planes: leaves one behind the other on a rail over them
      const H = T - 0.55, open = Math.min(L - 2, wide ? 15 : 11.4), from = (L - open) / 2, n = Math.round(open / 2.9), one = open / n;
      for (let i = 0; i < n; i++) { const l = from + i * one, r = l + one, z = i % 2 ? 0.07 : 0.13; wallFace(shell, L, 0.03, H, [{ from: 0, to: l, y0: 0, y1: H }, ...(door[0] && door[0].from < r && door[0].to > l ? [{ ...door[0], from: Math.max(l, door[0].from - 0.06), to: Math.min(r, door[0].to + 0.06), y1: 2.16 }] : []), { from: r, to: L, y0: 0, y1: H }], LEAF, z); trim.slab(l, l + 0.07, 0.03, H, 0, z + 0.025, EDGE).slab(r - 0.07, r, 0.03, H, 0, z + 0.025, EDGE); }
      trim.slab(Math.max(0.1, from - one), Math.min(L - 0.1, from + open + one), H, H + 0.16, 0, 0.24, METAL); quad(trim, from, from + open, -0.1, 0.03, 0.15, METAL);
    }
    for (const d of door) { const z = side === 's' ? 0.16 : 0.05; for (const s of [d.from - 0.08, d.to]) trim.slab(s, s + 0.08, 0, 2.18, 0, z, EDGE); trim.slab(d.from - 0.08, d.to + 0.08, 2.1, 2.18, 0, z, EDGE); doorIn(c, d, 'panels', look('paint', 0.5, 0.52, 0.5), EDGE, room(0.2, L - 0.2, 0, T - 0.3, 8, 'work', Math.floor(lot('door') * 1023)), 0.1, 0.04); }
  }
  f.home(); if (wide) for (const k of [shell, trim]) k.at(0, q.floor, 0, Math.PI / 2);
  const [a, b] = wide ? [e, w] : [w, e]; saddle(c, { x0: -a, x1: a, z0: -b, z1: b, eave: T, ridge: peak, out: 0.25, ends: [0.25, 0.25] }, ROOF, EDGE);
  f.done();
}
