/** The brush: vine maple, salmonberry, salal, huckleberry. Stems from one root, each carrying whole sprays. */
import { type Vec3, v3, add, scale, norm } from '../../util/vec';
import { between } from '../../util/rng';
import type { PlantMesh } from '../generator';
import type { PictureName } from '../pictures';
import { DEG, UP, MeshBuilder, along, bough, part, smooth, strip, tube, type BarkName, type Lit } from '../mesh';

export type Habit = {
  picture: PictureName; /** How much larger than life its sprays may be. */ scale: number; bark: BarkName; moss: number;
  stems: number; /** Degrees a stem stands from the ground at its root and at its tip. */ rise: readonly [number, number]; /** How thick a stem is for its length; 0: the picture's own stem is enough. */ thick: number;
  /** Sprays on a stem, how far they stand off it (degrees), and how far a spray's sides hang. */ sprays: number; off: number; fold: number; /** From how far up a stem they grow (0 to 1). */ from: number;
};
export const VINE_MAPLE: Habit = { picture: 'vine', scale: 1.15, bark: 'alder', moss: 0.9, stems: 6, rise: [72, 4], thick: 0.0085, sprays: 6, off: 52, fold: 0.16, from: 0.3 };
export const SALMONBERRY: Habit = { picture: 'berry', scale: 1.2, bark: 'cedar', moss: 0.1, stems: 9, rise: [84, 16], thick: 0.0045, sprays: 4, off: 48, fold: 0.3, from: 0.2 };
export const SALAL: Habit = { picture: 'salal', scale: 1.35, bark: 'cedar', moss: 0, stems: 10, rise: [66, 26], thick: 0, sprays: 0, off: 0, fold: 0.3, from: 0 };
export const HUCKLEBERRY: Habit = { picture: 'huckle', scale: 0.95, bark: 'alder', moss: 0.2, stems: 5, rise: [80, 40], thick: 0.006, sprays: 5, off: 44, fold: 0.22, from: 0.24 };

/** Both LODs of a bush about `h` m tall. */
export function buildShrub(rng: () => number, h: number, height: number, o: Habit): [PlantMesh, PlantMesh] {
  const H = height * o.scale; type Spray = { path: Vec3[]; l: number; flip: boolean; foot: number }; type Stem = { path: Vec3[]; l: number; sprays: Spray[]; phase: number };
  const stems: Stem[] = Array.from({ length: o.stems }, (_, i) => {
    const az = i * 137.5 * DEG + (rng() - 0.5) * 0.7, low = i < 2 ? 1.12 : between(rng, 0.62, 1), foot = v3(0.035 * h * Math.cos(az), -0.03, 0.035 * h * Math.sin(az)), rise = (s: number) => Math.min(88, (o.rise[0] + (o.rise[1] - o.rise[0]) * s) * low) * DEG;
    const probe = bough(foot, az, 1, 8, rise)[8].y, l = o.thick ? (h * between(rng, 0.78, 1)) / Math.max(0.35, probe) : Math.min(H, h * 1.25) * between(rng, 0.78, 1.1), path = bough(foot, az, l, 8, rise, (rng() - 0.5) * 0.6, 0.02), sprays: Spray[] = [], first = rng() < 0.5 ? 1 : -1;
    for (let k = 0; k <= o.sprays && o.sprays; k++) {
      const end = k === o.sprays, s = end ? 0.94 : o.from + ((0.96 - o.from) * (k + rng() * 0.7)) / o.sprays, at = along(path, s), side = k % 2 ? first : -first, len = Math.min(H, l * 0.62) * between(rng, 0.75, 1.1) * (1 - 0.25 * s);
      sprays.push({ path: bough(at.p, Math.atan2(at.d.z, at.d.x) + (end ? 0 : side * (o.off + (rng() - 0.5) * 34) * DEG), len, 4, (q) => Math.asin(at.d.y) * 0.45 + 0.22 - 0.75 * q, 0, 0.03), l: len, flip: rng() < 0.5, foot: s });
    }
    return { path, l, sprays, phase: rng() };
  });
  const lit: Lit = (p, face) => { const r = Math.hypot(p.x, p.z), o2 = norm(v3(p.x, 0.35 * h, p.z), UP); return { n: norm(add(add(scale(o2, 0.6), scale(UP, 0.35)), scale(face, 0.55))), light: 0.42 + 0.58 * smooth(0.1 * h, 0.8 * h, p.y + 0.35 * r) }; };
  const swing = (l: number) => 0.03 * Math.pow(l, 1.4);
  const lod = (near: boolean) => {
    const mb = new MeshBuilder();
    stems.forEach((s, i) => {
      if (o.thick) { const n = near ? 4 : 2; tube(mb, part(s.path, 0, near ? 0.96 : 0.8, n), Array.from({ length: n + 1 }, (_, k) => (0.004 + o.thick * s.l) * (1 - (0.72 * k) / n)), near ? 4 : 3, { bark: o.bark, size: 0.3, moss: () => o.moss, light: (p) => 0.4 + 0.5 * smooth(0, h, p.y), sway: (q) => swing(s.l * q), phase: s.phase }); }
      else if (near || i % 2 === 0) { const k = near ? 1 : 1.15, path = part(s.path.map((p) => add(s.path[0], scale(add(p, scale(s.path[0], -1)), k))), 0, 1, near ? 3 : 1); strip(mb, { picture: o.picture, path, up: v3(Math.cos(i * 137.5 * DEG), 1.2, Math.sin(i * 137.5 * DEG)), wide: s.l * k * (near ? 0.56 : 0.78), fold: o.fold, flip: i % 3 === 0, sway: [0, swing(s.l)], flutter: 0.012, phase: s.phase }, lit); }
      for (const [k, b] of s.sprays.entries()) {
        if (!near && k % 2 && k !== o.sprays) continue;
        const big = near ? 1 : 1.32, path = part(b.path.map((p) => add(b.path[0], scale(add(p, scale(b.path[0], -1)), big))), 0, 1, near ? 2 : 1), foot = swing(s.l * b.foot);
        strip(mb, { picture: o.picture, path, up: UP, wide: b.l * big * 0.54, fold: o.fold, flip: b.flip, sway: [foot, foot + swing(b.l)], flutter: 0.02, phase: s.phase }, lit);
      }
    });
    return mb.build();
  };
  return [lod(true), lod(false)];
}
