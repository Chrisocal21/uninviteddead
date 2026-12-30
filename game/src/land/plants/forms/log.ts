/** Dead wood: fallen logs, stumps and broken trees still standing, and what grows on them: moss, ferns, hemlock seedlings, huckleberry. */
import { type Vec3, v3, add, scale, norm } from '../../util/vec';
import { between } from '../../util/rng';
import type { PlantMesh } from '../generator';
import type { PictureName } from '../pictures';
import { DEG, UP, MeshBuilder, bole, bough, flare, part, smooth, strip, tube, type Lit, type Skin } from '../mesh';

/** Both LODs, and how many of each one's corners are wood: what grows on it is nothing to bump into. */
export type Wood = { lods: [PlantMesh, PlantMesh]; wood: [number, number] };

const open: Lit = (p, face) => ({ n: norm(add(scale(face, 0.6), UP)), light: 0.9 });
type Sprig = { p: Vec3; az: number; l: number; kind: 'fern' | 'seedling' | 'salal' | 'huckle' };
/** A small plant on dead wood: a fern, a seedling, or a sprig. */
function sprig(mb: MeshBuilder, s: Sprig, near: boolean) {
  if (s.kind === 'fern') { const n = near ? 7 : 4; for (let k = 0; k < n; k++) strip(mb, { picture: 'fern', frond: (k % 3) as 0 | 1 | 2, path: bough(s.p, s.az + (k * 2 * Math.PI) / n, s.l, near ? 3 : 2, (q) => (72 - 95 * q) * DEG), up: UP, wide: s.l * (near ? 0.58 : 0.9), sway: [0, 0.015], flutter: 0.008, phase: 0 }, open); return; }
  const [picture, lean]: [PictureName, number] = s.kind === 'seedling' ? ['hemlock2', 86] : s.kind === 'salal' ? ['salal', 58] : ['huckle', 66], n = s.kind === 'seedling' ? 2 : near ? 5 : 3;
  for (let k = 0; k < n; k++) { const az = s.az + (s.kind === 'seedling' ? k * 90 * DEG : (k * 2 * Math.PI) / n); strip(mb, { picture, path: bough(s.p, az, s.l * (k ? 0.85 : 1), near ? 2 : 1, () => lean * DEG), up: v3(Math.cos(az), 0.4, Math.sin(az)), wide: s.l * 0.52, fold: s.kind === 'seedling' ? 0 : 0.2, sway: [0, 0.03 * s.l], flutter: 0.01, phase: 0 }, open); }
}

/** A log `length` m long and `r` m thick at its root end, lying along x on the ground. */
export function buildLog(rng: () => number, length: number, r: number, variant: number): Wood {
  const sag = between(rng, -0.1, 0.1), bend = between(rng, -0.3, 0.3), bump = rng() * 2 * Math.PI; rng(); rng();
  const at = (t: number): Vec3 => v3((t - 0.5) * length, r * 0.75 + sag * Math.sin(Math.PI * t) * r, bend * Math.sin(Math.PI * t));
  const radius = (t: number) => r * (1 - 0.3 * t) * (1 + 0.25 * Math.exp((-t * length) / 0.4)) * (1 + 0.05 * Math.sin(9 * t + bump));
  const stubs = Array.from({ length: 2 + Math.floor(rng() * 3) }, () => ({ t: between(rng, 0.25, 0.9), a: between(rng, -0.6, 2.2), l: between(rng, 0.2, 0.5) }));
  const skin: Skin = { bark: 'dead', size: 0.9, moss: () => 1.25, light: (p) => 0.4 + 0.6 * smooth(0, 1.2 * r, p.y) };
  // torn out of the ground with its roots, or snapped
  const torn = variant === 3 || variant === 5, roots = Array.from({ length: torn ? 11 : 0 }, (_, i) => ({ a: (i / 11) * 2 * Math.PI + rng() * 0.4, l: between(rng, 0.7, 1.7) * r, out: between(rng, -0.2, 0.5) }));
  const grown: Sprig[] = Array.from({ length: 2 + Math.floor(rng() * 4) }, () => { const t = between(rng, 0.08, 0.92), c = at(t), side = between(rng, -0.45, 0.45), q = rng(); return { p: v3(c.x, c.y + radius(t) * Math.cos(side) - 0.02, c.z + radius(t) * Math.sin(side)), az: rng() * 7, l: q < 0.45 ? between(rng, 0.3, 0.55) : between(rng, 0.35, 0.95), kind: q < 0.45 ? 'fern' : q < 0.75 ? 'seedling' : q < 0.88 ? 'huckle' : 'salal' }; });
  const lod = (segs: number, sides: number, near: boolean): [PlantMesh, number] => {
    const mb = new MeshBuilder(), ts = Array.from({ length: segs + 1 }, (_, i) => i / segs);
    tube(mb, ts.map(at), ts.map(radius), sides, skin, { start: true, end: true });
    if (near) for (const s of stubs) { const c = at(s.t), rr = radius(s.t), dy = Math.cos(s.a), dz = Math.sin(s.a); tube(mb, [c, v3(c.x, c.y + dy * (rr + s.l), c.z + dz * (rr + s.l))], [rr * 0.3, rr * 0.18], 5, { ...skin, size: 0.4 }, { end: true }); }
    const wood = mb.vertices, butt = at(0);
    for (const [i, q] of roots.entries()) {
      if (!near && i % 2) continue;
      const d = v3(-q.out, Math.sin(q.a), Math.cos(q.a)), p0 = add(butt, scale(v3(0.05, d.y, d.z), 0.45 * r)), p1 = add(p0, scale(d, 0.6 * q.l + 0.4 * r)), p2 = add(p1, scale(v3(-0.5 * q.out, 0.75 * d.y - 0.25, d.z), 0.6 * q.l));
      tube(mb, near ? [p0, p1, p2] : [p0, p2], near ? [0.3 * r, 0.16 * r, 0.03 * r] : [0.3 * r, 0.05 * r], near ? 5 : 3, { ...skin, size: 0.5, moss: () => 0.5, light: () => 0.75 });
    }
    for (const [i, g] of grown.entries()) if (near || i < 3) sprig(mb, g, near);
    return [mb.build(), wood];
  };
  const a = lod(Math.min(24, Math.ceil(length / 0.5)), 10, true), b = lod(6, 6, false);
  return { lods: [a[0], b[0]], wood: [a[1], b[1]] };
}

/** A stump `h` m tall and `r` m thick, or, over 3 m, what is left of a tree that broke. */
export function buildStump(rng: () => number, h: number, r: number, variant: number): Wood & { /** How thick it is at its top, where it is thinnest (m). */ girth: number } {
  const lx = between(rng, -0.04, 0.04), lz = between(rng, -0.04, 0.04), standing = h > 3, thin = standing ? 0.45 : 0;
  const at = (y: number): Vec3 => v3(lx * (y + 0.1), y, lz * (y + 0.1)), swell = flare(rng, 6, standing ? 0.4 : 0.55, 0.2 + 0.55 * r), torn = Array.from({ length: 12 }, () => rng());
  const radius = (y: number, a: number) => r * (1 - (thin * Math.max(0, y)) / h) * swell(y, a) * (1 + 0.04 * Math.sin(3 * a + y));
  const skin: Skin = { bark: 'dead', size: Math.min(1, Math.max(0.5, 4 * r)), moss: (p) => (standing ? 1.1 * (1 - 0.6 * smooth(1, 6, p.y)) : 1.25), light: (p) => 0.5 + 0.5 * smooth(-0.05, 0.6, p.y) };
  const twigs = Array.from({ length: standing ? 5 + Math.floor(rng() * 5) : 0 }, () => { const y = between(rng, 0.3, 0.97) * h, l = between(rng, 0.5, 1.9), az = rng() * 7; return { path: bough(at(y), az, l, 3, (q) => 0.25 - 0.6 * q), l, flip: rng() < 0.5 }; });
  const rim = 0.82 * r * (1 - thin), top: Sprig[] = Array.from({ length: standing ? (variant % 2 ? 1 : 0) : 2 + (variant % 3) }, (_, i) => { const a = rng() * 7, d = (standing ? 0.2 : 0.7) * rim * Math.sqrt(rng()), q = (variant + i) % 3; return { p: v3(at(h).x + d * Math.cos(a), h - 0.03, at(h).z + d * Math.sin(a)), az: rng() * 7, l: q === 1 ? between(rng, 0.6, 1.3) : between(rng, 0.35, 0.7), kind: q === 0 ? 'fern' : q === 1 ? 'seedling' : variant % 2 ? 'huckle' : 'salal' }; });
  const low: Sprig[] = Array.from({ length: standing ? 2 : 3 }, () => { const a = rng() * 7, y = between(rng, 0.15, Math.min(1.2, 0.6 * h)); return { p: v3(at(y).x + 1.05 * r * Math.cos(a), y, at(y).z + 1.05 * r * Math.sin(a)), az: a, l: between(rng, 0.25, 0.45), kind: 'fern' }; });
  const lod = (near: boolean): [PlantMesh, number] => {
    const mb = new MeshBuilder(), sides = near ? 12 : 6, rings = near ? [-0.3, -0.03, 0.12, 0.3] : [-0.25, 0.14];
    const n = near ? Math.max(2, Math.min(9, Math.round(h / 0.7))) : standing ? 2 : 1, a = rings[rings.length - 1]; for (let i = 1; i <= n; i++) rings.push(a + ((h - a) * i) / n);
    bole(mb, rings, sides, at, radius, r, skin); const wood = mb.vertices, c = at(h), rt = radius(h, 0), pale: Skin = { ...skin, moss: () => 0.7, light: () => 0.8 };
    // broken off, not sawn: splinters stand round a hollow
    if (standing) for (let i = 0; i < (near ? 9 : 4); i++) { const b = (i / (near ? 9 : 4)) * 2 * Math.PI, p = v3(c.x + 0.72 * rt * Math.cos(b), h - 0.25, c.z + 0.72 * rt * Math.sin(b)); tube(mb, [p, v3(p.x, h + 0.12 + torn[i] ** 2 * 1.3 * (0.4 + rt), p.z)], [0.4 * rt, 0.05 * rt], 3, { ...pale, size: 0.4 }); }
    tube(mb, [v3(c.x, h - 0.02, c.z), v3(c.x, h - 0.01, c.z)], [rt * 0.99, rt * 0.99], sides, pale, { end: true });
    for (const [i, t] of twigs.entries()) if (near || i % 2 === 0) strip(mb, { picture: 'twigs', path: part(t.path, 0, 1, near ? 2 : 1), up: UP, wide: 0.5 * t.l, fold: near ? 0.2 : 0, flip: t.flip, sway: [0, 0.01], flutter: 0.004, phase: 0 }, open);
    for (const g of top) sprig(mb, g, near); if (near) for (const g of low) sprig(mb, g, true);
    return [mb.build(), wood];
  };
  const a = lod(true), b = lod(false);
  return { lods: [a[0], b[0]], wood: [a[1], b[1]], girth: r * (1 - thin) + Math.hypot(lx, lz) * (h + 0.1) };
}
