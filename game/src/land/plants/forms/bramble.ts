/**
 * Blackberries: long canes that rise, arch over and come down again, so thick with leaves that it is dark behind them. Three shapes: a mound, a curtain that has gone up a wall, and a small bush, the way it starts out in a yard.
 * A wall or a fence runs along x with its face at z = 0; the thicket lies in front of it, the way +z. Everything is drawn with the one leaf card: wood and the dark inside take their color from the knot painted at its foot.
 */
import { type Vec3, v3, add, sub, scale, cross, norm, len } from '../../util/vec';
import { between } from '../../util/rng';
import type { BrambleSpec } from '../species';
import type { PlantMesh } from '../generator';
import { UP, MeshBuilder, type Info } from '../mesh';

/** Where on the card the knot is: a plain spot, the same at any distance. */
const KNOT: [number, number] = [0.5, 0.055];
type Shape = { /** Half as long as this (m), this high, and from here to there in front of the wall. */ half: number; high: number; back: number; front: number };
/** At size 1. The curtain is as high as the eaves of a small house. */
export const MOUND: Shape = { half: 1.35, high: 1.45, back: -0.75, front: 1.05 }, CURTAIN: Shape = { half: 1.3, high: 2.9, back: 0.05, front: 0.75 }, BUSH: Shape = { half: 0.72, high: 1.35, back: -0.7, front: 0.7 };

/** Both LODs. */
export function buildBramble(s: BrambleSpec, rng: () => number, shape: 'wall' | 'mound' | 'bush'): [PlantMesh, PlantMesh] {
  const up = shape === 'wall', small = shape === 'bush', { half, high, back, front } = up ? CURTAIN : small ? BUSH : MOUND, mid = (back + front) / 2, deep = (front - back) / 2;
  // how high it stands along x, and how far out it comes at a height: lumpy
  const lumps = Array.from({ length: 4 }, () => [between(rng, 1.5, 4.5), rng() * 6.3, between(rng, 0.05, 0.13)]);
  const lump = (x: number) => lumps.reduce((v, [f, p, a]) => v + a * Math.sin(x * f + p), 0);
  const crest = (u: number) => high * Math.max(0.12, Math.max(0, 1 - u * u) ** (up ? 0.35 : small ? 0.4 : 0.5) * (small ? 0.74 : up ? 0.86 : 1) + 0.55 * lump(u * half));
  /** A spot on its skin: `u` along (-1 to 1), `a` from the back foot (0) over the top to the front foot (1). A curtain only has a front. */
  const skin = (u: number, a: number, k = 1): Vec3 => {
    const h = crest(u), w = Math.sqrt(Math.max(0.05, 1 - u * u * 0.9));
    if (up) { const y = h * (1 - a); return v3(u * half, y * (0.5 + 0.5 * k), back + (front - back) * k * w * (0.32 + 0.68 * Math.sqrt(Math.max(0, a))) * (1 + 0.6 * lump(y * 2 + u))); }
    const t = Math.PI * a; return v3(u * half, h * Math.sin(t) * k, mid - deep * w * k * Math.cos(t) * (1 + 0.5 * lump(u * 3 + a * 4)));
  };
  const face = (u: number, a: number): Vec3 => { const e = 0.03, p = skin(u, a), n = cross(sub(skin(u, Math.min(1, a + e)), skin(u, Math.max(0, a - e))), sub(skin(Math.min(0.98, u + e), a), skin(Math.max(-0.98, u - e), a))), m = norm(n, v3(0, 0.5, 1)); const out = up ? v3(p.x * 0.2, 0.3, 1) : v3(p.x * 0.4, 0.8, p.z - mid); return m.x * out.x + m.y * out.y + m.z * out.z < 0 ? scale(m, -1) : m; };

  type Cane = { pts: Vec3[]; r: number }; type Leaf = { p: Vec3; axis: Vec3; n: Vec3; size: number; ao: number; sway: number };
  const canes: Cane[] = [], leaves: Leaf[] = [];
  const shade = (y: number, out: number) => Math.min(1, 0.42 + 0.3 * out + 0.32 * Math.min(1, Math.max(0, y) / (high * 0.8)));
  // the skin: leaves close by each other, each its own way, hanging a little
  const rows = up ? 11 : small ? 7 : 10, along = up ? 9 : small ? 6 : 10;
  for (let i = 0; i < rows; i++) for (let j = 0; j < along; j++) {
    const u = -0.96 + (1.92 * (j + between(rng, 0.1, 0.9))) / along, a = up ? (i + between(rng, 0, 1)) / rows : 0.05 + (0.9 * (i + between(rng, 0, 1))) / rows, out = i % 3 === 0 ? between(rng, 0.76, 0.9) : between(rng, 0.88, 1.12), p = skin(u, a, out), n = norm(add(face(u, a), scale(v3(rng() - 0.5, rng() - 0.35, rng() - 0.5), 0.75)));
    if (p.y < 0.03) p.y = 0.03 + 0.1 * rng();
    const spin = rng() * Math.PI * 2, t = norm(cross(n, UP), v3(1, 0, 0)), b = cross(n, t), axis = norm(add(add(scale(t, Math.cos(spin)), scale(b, Math.sin(spin))), v3(0, -0.25, 0)));
    leaves.push({ p: sub(p, scale(axis, s.leaf.size * 0.4)), axis, n, size: s.leaf.size * between(rng, 0.8, 1.25), ao: shade(p.y, out - 0.3), sway: 0.25 + 0.4 * (p.y / high) });
  }
  // the canes: up out of it, over, and down again in front, the last ones far out over the grass
  const N = up ? 9 : small ? 8 : 13;
  for (let k = 0; k < N; k++) {
    const wild = small || k % 3 === 0, x0 = between(rng, -0.8, 0.8) * half, z0 = up ? between(rng, 0.12, 0.4) : mid + between(rng, -0.4, 0.4) * deep, u = x0 / half, h = crest(u) * (small ? between(rng, 1, 1.45) : wild ? (up ? between(rng, 1.02, 1.12) : between(rng, 1.18, 1.45)) : between(rng, 0.95, 1.12));
    const dir = up ? between(rng, -0.75, 0.75) : between(rng, 0, Math.PI * 2), dx = up ? Math.sin(dir) : Math.cos(dir), dz = up ? Math.cos(dir) : Math.sin(dir), far = (up ? between(rng, 0.5, 0.95) : between(rng, 0.8, 1.35) * (small ? 0.62 : wild ? 1.15 : 1)), drop = up ? between(rng, 0.25, 0.7) * h : h * between(rng, 0.75, 1), pts: Vec3[] = [], seg = 7;
    for (let i = 0; i <= seg; i++) {
      const t = (i / seg) * (small ? 0.72 : 1), over = up ? Math.max(0, (t - 0.55) / 0.45) : t; // a curtain's go straight up the wall first
      const y = up ? (t < 0.55 ? h * Math.sin((t / 0.55) * Math.PI * 0.5) : h - drop * over ** 1.7) : 4 * h * t * (1 - t) * (1 - 0.18 * t) + (1 - t) * 0.02, go = up ? over ** 0.8 : t ** 1.1;
      pts.push(v3(x0 + dx * far * go + 0.04 * Math.sin(t * 9 + k), Math.max(0.02, y), Math.max(up ? 0.06 : back * 1.05, z0 * (up ? 1 - 0.7 * Math.min(1, t / 0.4) * (over ? 0 : 1) : 1) + dz * far * go)));
    }
    canes.push({ pts, r: between(rng, 0.007, 0.012) });
    for (let i = 2; i < (small ? 8 : wild ? 13 : 9); i++) {
      const t = (i + 0.5 * rng()) / (small ? 8 : wild ? 13 : 9), f = Math.min(seg - 1e-4, t * seg), c = Math.floor(f), p = add(scale(pts[c], 1 - (f - c)), scale(pts[c + 1], f - c)), d = norm(sub(pts[c + 1], pts[c])), sideways = norm(cross(d, UP), v3(1, 0, 0)), way = i % 2 ? 1 : -1;
      const axis = norm(add(add(scale(sideways, way), scale(d, 0.55)), v3(0, between(rng, -0.35, 0.25), 0))), n = norm(add(UP, scale(sideways, way * -0.35)));
      leaves.push({ p, axis, n: norm(sub(n, scale(axis, n.x * axis.x + n.y * axis.y + n.z * axis.z))), size: s.leaf.size * between(rng, 0.7, 1), ao: shade(p.y, 0.75), sway: 0.35 + 0.65 * t });
    }
  }

  const dark = (mb: MeshBuilder, nu: number, na: number) => { // so thick that nothing shows through
    const ids: number[][] = [];
    for (let j = 0; j <= nu; j++) { const u = -0.93 + (1.86 * j) / nu; ids.push(Array.from({ length: na + 1 }, (_, i) => { const a = up ? i / na : 0.02 + (0.96 * i) / na, p = skin(u, a, small ? 0.6 : 0.72); return mb.vert(p, face(u, a), ...KNOT, [0.12, 1, 1, 0.24 + 0.2 * (p.y / high)] as Info); })); }
    for (let j = 0; j < nu; j++) for (let i = 0; i < na; i++) mb.quad(ids[j][i], ids[j + 1][i], ids[j + 1][i + 1], ids[j][i + 1]);
  };
  const leaf = (mb: MeshBuilder, l: Leaf, big = 1) => {
    const size = l.size * big, side = scale(norm(cross(l.axis, l.n)), size / 2), tip = scale(l.axis, size), soft = norm(add(l.n, scale(norm(v3(l.p.x * 0.5, 0.7, l.p.z + 0.3)), 0.6)));
    const at = (p: Vec3, u: number, v: number) => mb.vert(v3(p.x, Math.max(0.01, p.y), up ? Math.max(0.015, p.z) : p.z), soft, u, v, [Math.min(1, l.sway + 0.1 * v), 1, 1, l.ao] as Info);
    mb.quad(at(sub(l.p, side), 0, 0), at(add(l.p, side), 1, 0), at(add(add(l.p, side), tip), 1, 1), at(add(sub(l.p, side), tip), 0, 1));
  };
  const cane = (mb: MeshBuilder, c: Cane, sides: number, step: number) => {
    const rings: number[][] = [], pts = c.pts.filter((_, i) => i % step === 0 || i === c.pts.length - 1);
    pts.forEach((p, i) => { const d = norm(sub(pts[Math.min(pts.length - 1, i + 1)], pts[Math.max(0, i - 1)])), a = norm(cross(d, UP), v3(1, 0, 0)), b = cross(a, d), t = i / (pts.length - 1), r = c.r * (1 - 0.6 * t) * (sides === 2 ? 1.6 : 1);
      rings.push(Array.from({ length: sides }, (_, k) => { const q = (k / sides) * Math.PI * 2, o = add(scale(a, Math.cos(q)), scale(b, Math.sin(q))); return mb.vert(add(p, scale(o, r)), o, ...KNOT, [0.35 + 0.65 * t, 1, 1, 0.75 + 0.25 * t] as Info); })); });
    for (let i = 0; i + 1 < rings.length; i++) for (let k = 0; k < (sides === 2 ? 1 : sides); k++) { const l = (k + 1) % sides; mb.quad(rings[i][k], rings[i][l], rings[i + 1][l], rings[i + 1][k]); }
  };
  const near = new MeshBuilder(); near.begin('leaf'); dark(near, 6, 5); for (const c of canes) if (len(sub(c.pts[0], c.pts[3])) > 0.1) cane(near, c, 3, 1); for (const l of leaves) leaf(near, l);
  // further off: the inside, every third cane, and half the leaves, bigger
  const some = leaves.filter((_, i) => i % 2 === 0), far = new MeshBuilder(); far.begin('leaf'); dark(far, 4, 3); for (const c of canes) if (canes.indexOf(c) % 3 === 0) cane(far, c, 2, 2); for (const l of some) leaf(far, l, 1.42);
  return [near.build(), far.build()];
}
