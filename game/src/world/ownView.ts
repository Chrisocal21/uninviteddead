/** The buildings of Concrete that look like their real ones: each has a drawing of its own here, in place of the one `fronts.ts` would make up. Where their walls are is in `own.ts`. */
import { happened, luck, since } from './age';
import { boardsOver, doorIn, downpipe, shaded, wallLamp, type Crew, type V, type WindowLook } from './facade';
import { look, type Site } from './fronts';
import { HALL, type Own } from './own';
import { green } from './churchView';
import { white } from './hillView';
import { hangar } from './hangarView';
import { BASE, Frame, IRON, METAL, bare, gabled, rakes, room, row, saddle, slab, windows, writing } from './ownParts';
import { hang, type Pic } from './pictures';
import type { Plot } from './plots';
import { dice } from './shards';
import { fallenShingles } from './tired';

const WHITE = look('house_trim', 0.95);

/** The town hall: sage boards, darker trim, tall white sashes, and a porch with a ramp in the corner. */
function hall(c: Crew, q: Plot, { groundAt }: Site) {
  const { base, west, east, wing, north, corner, south, eave: T, ridge, low, porch } = HALL, { shell, trim } = c, f = new Frame(c, base, q.floor, q.low), age = c.years?.age ?? 0;
  const SAGE = look('siding', 0.5, 0.68, 0.62), GREEN = look('paint', 0.2, 0.27, 0.215), ROOF = look('shingles', 1, 0.98, 0.95), RAIL = look('paint', 0.36, 0.46, 0.38), mid = (west + east) / 2, back = (corner + south) / 2;
  const win: WindowLook = { deep: 0.1, lining: GREEN, sill: GREEN, frame: WHITE, sash: { across: 1, up: 1, slides: 'up' }, round: 'boards', trim: GREEN }, [Y0, Y1] = [1.05, 3.4];
  const edges = (L: number, a = true, b = true) => { if (a) shell.slab(0, 0.15, -0.12, T, 0, 0.045, GREEN); if (b) shell.slab(L - 0.15, L, -0.12, T, 0, 0.045, GREEN); trim.slab(0, L, -0.16, -0.02, -0.02, 0.035, GREEN); };
  // the gable on the street
  let L = f.wall([east, north], [west, north], ridge); f.foot(L, BASE);
  { const h = row([L / 2 - 2.58, L / 2, L / 2 + 2.58], 1.06, Y0, Y1); gabled(shell, L, T, h, SAGE, ridge); rakes(shell, 0, L, T, ridge, 0.5, { ...SAGE, layer: 'boards', tint: [0.38, 0.5, 0.4] }); windows(c, h, win, L, true); edges(L); }
  trim.slab(L / 2 - 0.09, L / 2 + 0.09, 5.45, 5.6, 0, 0.12, IRON).box(L / 2, 5.3, 0.18, 0.2, 0.16, 0.16, look('plain', 0.55, 0.53, 0.45, 0.4)).slab(L / 2 - 0.08, L / 2 + 0.08, ridge - 0.95, ridge - 0.8, 0, 0.1, IRON); // the lamp, and the horn under the ridge
  trim.slab(L / 2 - 1.65, L / 2 + 1.65, 3.92, 4.2, 0, 0.018, shaded(SAGE, 0.94)); // where the school's name was
  // along the west, where the wing ends in a gable too
  L = f.wall([west, north], [west, south], T); f.foot(L, BASE);
  { const from = corner - north, h = [...row([1.7, 4.6, 7.5, 10.4], 1.06, Y0, Y1), ...row([from + 2.2, from + 6.8], 1.06, Y0, Y1)]; shell.top = trim.top = low; gabled(shell, L, T, h, SAGE, low, from, L); rakes(shell, from, L, T, low, 0.4, { ...SAGE, layer: 'boards', tint: [0.38, 0.5, 0.4] }); windows(c, h, win, L, true); edges(L); downpipe(c, 0.3, groundAt(q.p[1].x, q.p[1].z) - q.floor, T - 0.3, GREEN); }
  L = f.wall([west, south], [wing, south], T); f.foot(L, BASE);
  { const h = row([1.9, 4.6, 8.6, 11.3], 1.06, Y0, Y1); gabled(shell, L, T, h, SAGE); windows(c, h, win, L, true); edges(L); downpipe(c, L - 0.3, groundAt(q.p[3].x, q.p[3].z) - q.floor, T - 0.3, GREEN); }
  // the east end of the wing: the sheriff's own door
  L = f.wall([wing, south], [wing, corner], low); f.foot(L, BASE);
  { const door = { from: q.door - 0.5, to: q.door + 0.5, y0: 0, y1: 2.12 }, h = row([1.75, L - 1.75], 1.06, Y0, Y1); gabled(shell, L, T, [door, ...h], SAGE, low); rakes(shell, 0, L, T, low, 0.4, { ...SAGE, layer: 'boards', tint: [0.38, 0.5, 0.4] }); windows(c, h, win, L, true); edges(L);
    shell.slab(door.from - 0.17, door.from, 0, 2.12, 0, 0.045, GREEN).slab(door.to, door.to + 0.17, 0, 2.12, 0, 0.045, GREEN).slab(door.from - 0.22, door.to + 0.22, 2.12, 2.34, 0, 0.06, GREEN); doorIn(c, door, 'half', look('paint', 0.62, 0.6, 0.52), GREEN, room(0.2, L - 0.2, 0, 3, 6, 'work', 611), 0.1, 0.04); wallLamp(c, door.to + 0.5, 2);
    shell.box(q.door, -0.5, 0.6, 1.5, 0.48, 1.2, BASE);
    trim.slab(q.door - 0.75, q.door + 0.75, 2.46, 2.86, 0, 0.05, look('paint', 0.05, 0.06, 0.09)); writing(c, 'SHERIFF', q.door, 2.66, 0.2, 0.195, 0.052, look('paint', 0.95, 0.72, 0.22)); }
  // the corner: papers and a bench on one wall, the front door in the other
  L = f.wall([wing, corner], [east, corner], T); f.foot(L, BASE); gabled(shell, L, T, [], SAGE); edges(L, true, false);
  { const lot = (n: string) => luck(q.p[4].x, q.p[4].z, n), PAPERS: Pic[] = ['derby', 'supper', 'lostcat', 'help', 'dance', 'yardsale']; trim.slab(0.72, 2.12, 1.28, 2.2, 0, 0.03, look('paint', 0.72, 0.62, 0.45)); for (const [x0, x1, y0, y1] of [[0.68, 2.16, 1.24, 1.3], [0.68, 2.16, 2.18, 2.24], [0.68, 0.74, 1.3, 2.18], [2.1, 2.16, 1.3, 2.18]]) trim.slab(x0, x1, y0, y1, 0, 0.045, GREEN);
    PAPERS.forEach((id, i) => { if (!happened(age, lot(`paper ${i}`), 0.45)) hang(trim, id, 0.97 + (i % 3) * 0.45, 1.53 + (i > 2 ? 0.42 : 0), 0.034 + i * 0.001, 0.36, 0.36, (lot(`crooked ${i}`) - 0.5) * (0.06 + 0.5 * since(age, 0.3)), 1 - 0.25 * age); }); 
    trim.slab(0.55, 2.25, 0.4, 0.47, 0.06, 0.52, look('leather', 0.42, 0.12, 0.1)).slab(0.55, 2.25, 0.55, 0.98, 0.05, 0.12, look('leather', 0.42, 0.12, 0.1)); for (const x of [0.6, 2.2]) trim.slab(x - 0.04, x + 0.04, 0, 0.62, 0.05, 0.52, IRON); }
  L = f.wall([east, corner], [east, north], T); f.foot(L, BASE);
  { const door = { from: 0.95, to: 1.95, y0: 0, y1: 2.12 }, h = row([4.6, 7.6, 10.6], 1.06, Y0, Y1); gabled(shell, L, T, [door, ...h], SAGE); windows(c, h, win, L, true); edges(L, false); trim.slab(door.from - 0.15, door.from, 0, 2.12, 0, 0.045, GREEN).slab(door.to, door.to + 0.15, 0, 2.12, 0, 0.045, GREEN).slab(door.from - 0.18, door.to + 0.18, 2.12, 2.32, 0, 0.055, GREEN); doorIn(c, door, 'half', GREEN, WHITE, room(0.2, L - 0.2, 0, 3.4, 8, 'work', 407), 0.1, 0.04); if (age > 0 && luck(q.p[5].x, q.p[5].z, 'front door') < 0.5) boardsOver(trim, { ...door, y0: 0.4, y1: 1.9 }, dice(q.p[5].x, q.p[5].z, 'front door')); }
  // the porch: its floor, two posts, railings, a small roof on them, and the ramp to the sidewalk
  f.home(); const X = east + porch.out, Z = corner - porch.deep, H = porch.high, R = 0.95;
  shell.box((east + X) / 2, -0.6, (corner + Z) / 2, porch.out, 0.58, porch.deep, BASE).box(X - 0.85, -0.6, Z - 0.2, 1.5, 0.49, 0.6, BASE);
  for (const [x, z] of [[X - 0.12, Z + 0.12], [X - 1.65, Z + 0.12], [X - 0.12, corner - 0.1]]) shell.post(x, -0.02, z, 0.15, H, GREEN);
  { const top: V = [east, H + 0.85, corner], a: V = [east, H, Z - 0.3], b: V = [X + 0.3, H, Z - 0.3], d: V = [X + 0.3, H, corner + 0.05]; slab(shell, [a, b, top], ROOF, shaded(GREEN, 0.7), [1, 0, 0]); slab(shell, [b, d, top], ROOF, shaded(GREEN, 0.7), [0, 0, 1]); shell.beam([a[0], H + 0.04, a[2]], [b[0], H + 0.04, b[2]], 0.05, 0.2, GREEN).beam([b[0], H + 0.04, b[2]], [d[0], H + 0.04, d[2]], 0.05, 0.2, GREEN); }
  const rail = (a: V, b: V) => { const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[2] - a[2]) / 0.13)), up = (p: V, y: number): V => [p[0], p[1] + y, p[2]]; trim.beam(up(a, R), up(b, R), 0.09, 0.05, RAIL).beam(up(a, 0.12), up(b, 0.12), 0.05, 0.07, RAIL); for (let i = 0; i <= n; i++) { const t = i / n, p: V = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; if (i % 9 === 0 || i === n) trim.beam(up(p, 0), up(p, R + 0.06), 0.09, 0.09, RAIL); else if (!happened(age, luck(base.x + p[0], base.z + p[2], 'baluster'), 0.3)) trim.beam(up(p, 0.14), up(p, R - 0.02), 0.035, 0.035, RAIL); } };
  rail([east + 0.05, 0, Z + 0.1], [X - 1.72, 0, Z + 0.1]); rail([X - 0.1, 0, Z + 0.2], [X - 0.1, 0, corner - 1.72]);
  { const far = X + 3.4, end = f.c.trim.spot(far, 0, corner - 0.9), fall = Math.min(-0.03, groundAt(end.x, end.z) - q.floor); shell.face([[X, -0.02, corner - 0.15], [far, fall + 0.02, corner - 0.15], [far, fall + 0.02, corner - 1.6], [X, -0.02, corner - 1.6]], BASE); for (const z of [corner - 0.15, corner - 1.6]) { shell.beam([X, -0.3, z], [far, fall - 0.28, z], 0.12, 0.62, BASE); rail([X + 0.05, 0, z], [far, fall + 0.04, z]); } }
  // the roofs: the schoolroom's runs into the wing's and ends over its ridge
  const out = 0.45, m = (ridge - T) / (east - mid), foot = T - m * out, a = north - out, under = shaded(GREEN, 0.7), over = (y: number) => (ridge - y) / m;
  for (const s of [-1, 1]) {
    const x = mid + s * (east - mid + out), p: V = [mid + s * over(low - 0.15), low - 0.15, back - 0.05]; slab(shell, [[x, foot, a], [x, foot, corner - 0.4], p, [mid, ridge, back - 1.2], [mid, ridge, a]], ROOF, under, [0, 0, 1]);
    shell.beam([x, foot + 0.05, a], [x, foot + 0.05, corner - 0.4], 0.05, 0.22, GREEN).beam([x, foot + 0.05, a], [mid, ridge + 0.05, a], 0.05, 0.26, GREEN); trim.beam([x + s * 0.07, foot + 0.12, a], [x + s * 0.07, foot + 0.12, corner - 0.4], 0.12, 0.11, METAL);
  }
  slab(shell, [[mid - over(low - 0.15), low - 0.15, back - 0.05], [mid + over(low - 0.15), low - 0.15, back - 0.05], [mid, ridge, back - 1.2]], ROOF, under, [1, 0, 0]);
  shell.beam([mid, ridge + 0.14, a], [mid, ridge + 0.14, back - 1.2], 0.26, 0.05, shaded(ROOF, 0.85));
  { const slopes = since(age, 0.3); if (slopes > 0) { const up: V = [-1 / Math.hypot(1, m), m / Math.hypot(1, m), 0]; bare(trim, [mid + 2.9, ridge - 2.9 * m, -3.4], [0, 0, 1], up, 0.5 + 0.55 * slopes, q.seed); bare(trim, [mid - 3.4, ridge - 3.4 * m, -6.5], [0, 0, 1], [-up[0], up[1], 0], 0.4 + 0.5 * slopes, q.seed + 7); } }
  for (const k of [shell, trim]) k.at(0, q.floor, back, Math.PI / 2); saddle(c, { x0: -(south - corner) / 2, x1: (south - corner) / 2, z0: west, z1: wing, eave: T, ridge: low }, ROOF, GREEN);
  f.home(); trim.beam([4.9, low - 0.9, back + 1], [4.9, low + 0.1, back + 1], 0.1, 0.1, METAL); shell.box(-4.6, T, back + 0.9, 0.62, low - T + 0.75, 0.62, look('brick', 0.8, 0.72, 0.66)).box(-4.6, low + 0.7, back + 0.9, 0.76, 0.1, 0.76, BASE);
  f.done(); for (const k of [shell, trim]) k.at(0, q.floor, 0);
  if (age > 0.4) fallenShingles(trim, q.p[5], q.p[0], { x: 1, z: 0 }, ROOF, (x, z) => groundAt(x, z) - q.floor, 7);
}

const VIEWS: Record<Own, (c: Crew, q: Plot, site: Site) => void> = { hall, green, white, hangar };
export function own(c: Crew, q: Plot, site: Site) { VIEWS[q.own!](c, q, site); }
