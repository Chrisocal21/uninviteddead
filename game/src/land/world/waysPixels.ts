/**
 * The pictures of streets and paths over the whole land, as plain bytes: how far every spot is from the nearest one's edge, where the lines are painted, and which way the road runs there.
 * Three seconds of work on land this big, so a helper does it while the page does other things (`waysWorker.ts`). No drawing in here.
 */
import { SAMPLE, type Layout, type Road } from '../valley/types';
import { sdPolygon, toSegment2 } from '../valley/geom';
import { walkOutline, walkSections } from '../valley/walkway';
import { grown } from '../../world/plots';

/** So many texels to a side for the pictures of streets and paths: one every 0.78 m. */
export const roadGrid = (size: number) => Math.round(size / SAMPLE);
/** The layer of `roads` that holds which way they run. */
export const WAY = 1;
/** Metres along a road after which the picture of its wear starts again. */
export const WEAR = 25.6;
/** How far every point near a road is from its edge: smooth between texels, so a road's edge stays crisp up close. And which way the road runs there. */
/** Two layers of four bytes a spot, or null without roads. */
export function roadPixels(layout: Layout): Uint8Array<ArrayBuffer> | null {
  if (!layout.roads?.length) return null;
  const n = roadGrid(layout.size), both = new Uint8Array(n * n * 8).fill(255), px = both.subarray(0, n * n * 4), half = layout.size / 2, cell = layout.size / n;
  const draw = (pts: { x: number; z: number }[], pad: number, ch: number, d: (x: number, z: number) => number) => {
    const at = (v: number) => Math.min(n - 1, Math.max(0, Math.round((v + half) / cell - 0.5)));
    const xs = pts.map((p) => p.x), zs = pts.map((p) => p.z), x1 = at(Math.max(...xs) + pad), z1 = at(Math.max(...zs) + pad);
    for (let iz = at(Math.min(...zs) - pad); iz <= z1; iz++) for (let ix = at(Math.min(...xs) - pad); ix <= x1; ix++) {
      const o = (iz * n + ix) * 4 + ch, v = Math.round(255 * Math.min(1, Math.max(0, 0.5 + d(-half + (ix + 0.5) * cell, -half + (iz + 0.5) * cell) / 16)));
      if (v < px[o]) px[o] = v;
    }
  };
  for (const r of layout.roads) for (let i = 1; i < r.points.length; i++) {
    const a = r.points[i - 1], b = r.points[i], ch = r.kind === 'paved' ? 0 : 1, edge = r.half;
    draw([a, b], edge + 8, ch, (x, z) => Math.sqrt(toSegment2(x, z, a, b)) - edge);
  }
  for (const end of layout.bridgeEnds ?? []) {
    const at = (out: number, side: number) => ({ x: end.x + end.nx * out - end.nz * side, z: end.z + end.nz * out + end.nx * side });
    const wing = end.half - 0.15;
    const apron = [at(-0.2, -wing), at(2.6, -wing + 0.75), at(2.6, wing - 0.75), at(-0.2, wing)];
    draw(apron, 8, 0, (x, z) => sdPolygon({ x, z }, apron));
  }
  for (const w of layout.walks ?? []) for (const corner of w.tar ?? []) draw(corner, 8, 0, (x, z) => sdPolygon({ x, z }, corner) - 0.06);
  for (const t of layout.tar ?? []) draw(t, 8, 0, (x, z) => sdPolygon({ x, z }, t));
  for (const lot of layout.lots ?? []) draw(lot, 8, 1, (x, z) => sdPolygon({ x, z }, lot));
  paint(layout, px);
  ways(layout, px, both.subarray(n * n * 4));
  return both;
}

/** Steps, or a slab, lie before a door this far out and to each side (m). */
const STEPS = { out: 1.9, half: 1.05 };
/** How far every point near a sidewalk or path is from its edge, and from the walls. */
/** Two bytes a spot, or null without walks. */
export function walkPixels(layout: Layout): Uint8Array<ArrayBuffer> | null {
  if (!layout.walks?.length) return null;
  const n = roadGrid(layout.size), px = new Uint8Array(n * n * 2).fill(255), half = layout.size / 2, cell = layout.size / n, at = (v: number) => Math.min(n - 1, Math.max(0, Math.round((v + half) / cell - 0.5)));
  const draw = (pts: { x: number; z: number }[], pad: number, d: (x: number, z: number) => number, ch = 0) => {
    const xs = pts.map((p) => p.x), zs = pts.map((p) => p.z), x1 = at(Math.max(...xs) + pad), z1 = at(Math.max(...zs) + pad);
    for (let iz = at(Math.min(...zs) - pad); iz <= z1; iz++) for (let ix = at(Math.min(...xs) - pad); ix <= x1; ix++) {
      const o = (iz * n + ix) * 2 + ch, v = Math.round(255 * Math.min(1, Math.max(0, 0.5 + d(-half + (ix + 0.5) * cell, -half + (iz + 0.5) * cell) / 8)));
      if (v < px[o]) px[o] = v;
    }
  };
  for (const w of layout.walks) if (w.drawn !== 'no') {
    if (w.solid) {
      const slab = grown(w.points, w.half) ?? w.points;
      draw(slab, 4, (x, z) => sdPolygon({ x, z }, slab));
      continue;
    }
    const sections = walkSections(w.points);
    // Short, overlapping polygons keep the texel raster local and leave the true ends square.
    for (let i = 0; i + 1 < sections.length; i += 7) {
      const slab = walkOutline(sections.slice(Math.max(0, i - 1), i + 9), w.half);
      draw(slab, 4, (x, z) => sdPolygon({ x, z }, slab));
    }
  }
  for (const pad of layout.pads ?? []) draw(pad.points, 4, (x, z) => sdPolygon({ x, z }, pad.points), 1);
  for (const w of layout.walks) if (w.doorstep !== undefined) {
    const [a, b] = w.points, L = Math.hypot(b.x - a.x, b.z - a.z) || 1, ux = (b.x - a.x) / L, uz = (b.z - a.z) / L, at_ = (u: number, v: number) => ({ x: a.x + ux * u - uz * v, z: a.z + uz * u + ux * v }), steps = [at_(-0.4, -STEPS.half), at_(STEPS.out, -STEPS.half), at_(STEPS.out, STEPS.half), at_(-0.4, STEPS.half)];
    draw(steps, 4, (x, z) => sdPolygon({ x, z }, steps), 1);
  }
  return px;
}

/** Bare paving left between the lines and the edge of a street that meets this one (m). */
const JUNCTION = 1.5;
/** Blue below 0.5 enables paint, below 0.25 adds highway edge lines. */
function paint(layout: Layout, px: Uint8Array) {
  const paved = layout.roads!.filter((r) => r.kind === 'paved');
  for (const r of paved) if (r.paint) {
    const spots = new Map<number, { d: number; out: number }>();
    spotsAlong(layout, r, r.half + 2, (c, d) => { if (d < (spots.get(c)?.d ?? Infinity)) spots.set(c, { d, out: d - r.half - 0.5 }); });
    for (const o of paved) if (o !== r) spotsAlong(layout, o, o.half + JUNCTION + 2, (c, d) => { const s = spots.get(c); if (s) s.out = Math.max(s.out, o.half + JUNCTION - d); });
    const n = roadGrid(layout.size), where = (i: number) => ((i + 0.5) / n - 0.5) * layout.size, own = (c: number) => layout.unpainted?.some((b) => { const x = where(c % n), z = where(Math.floor(c / n)); return x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1; });
    for (const [c, s] of spots) if (s.out < 0 && !own(c)) px[c * 4 + 2] = r.paint === 2 ? 24 : 90;
  }
}

/** Every spot within `reach` of the road: which, how far, on which side, how far along, and the way the road runs there. */
function spotsAlong(layout: Layout, r: Pick<Road, 'points'>, reach: number, f: (c: number, d: number, side: number, along: number, ux: number, uz: number) => void) {
  const n = roadGrid(layout.size), half = layout.size / 2, cell = layout.size / n, at = (v: number) => Math.min(n - 1, Math.max(0, Math.round((v + half) / cell - 0.5)));
  for (let i = 1, from = 0; i < r.points.length; i++) {
    const a = r.points[i - 1], b = r.points[i], L = Math.hypot(b.x - a.x, b.z - a.z), x1 = at(Math.max(a.x, b.x) + reach), z1 = at(Math.max(a.z, b.z) + reach);
    if (L < 1e-3) continue;
    const ux = (b.x - a.x) / L, uz = (b.z - a.z) / L;
    for (let iz = at(Math.min(a.z, b.z) - reach); iz <= z1; iz++) for (let ix = at(Math.min(a.x, b.x) - reach); ix <= x1; ix++) {
      const x = -half + (ix + 0.5) * cell - a.x, z = -half + (iz + 0.5) * cell - a.z, t = Math.min(L, Math.max(0, x * ux + z * uz)), d = Math.hypot(x - ux * t, z - uz * t);
      if (d < reach) f(iz * n + ix, d, ux * z < uz * x ? -1 : 1, from + t, ux, uz);
    }
    from += L;
  }
}

/** Which road a spot belongs to (where two meet, the greater one's paving goes through), how far along it, and its direction. Its middle goes into the alpha of `px`. */
function ways(layout: Layout, px: Uint8Array, out: Uint8Array) {
  out.fill(128);
  const best = new Float32Array(roadGrid(layout.size) ** 2).fill(Infinity), byte = (v: number) => Math.round(127.5 + 127.5 * Math.min(1, Math.max(-1, v)));
  layout.roads!.forEach((r, k) => {
    const rank = r.paint === 2 ? 3 : r.paint ? 1.5 : r.kind === 'paved' ? 0.5 : 0;
    spotsAlong(layout, r, r.half + 2.5, (c, d, side, along, ux, uz) => {
      if (d - r.half - rank >= best[c]) return;
      best[c] = d - r.half - rank;
      const turn = ((along + k * 7.3) / WEAR) * Math.PI * 2, o = c * 4;
      out[o] = byte(Math.cos(turn)); out[o + 1] = byte(Math.sin(turn)); out[o + 2] = byte(ux); out[o + 3] = byte(uz);
      px[o + 3] = Math.round(255 * Math.min(1, Math.max(0, 0.5 + (d * side * 1.5) / 16)));
    });
  });
  // a path of its own runs its own way; a sidewalk goes by the street it lies along
  layout.walks?.forEach((w, k) => {
    if (!w.solid) spotsAlong(layout, w, w.half + 1, (c, d, _, along, ux, uz) => {
      if (100 + d >= best[c]) return;
      best[c] = 100 + d;
      const turn = ((along + k * 7.3) / WEAR) * Math.PI * 2, o = c * 4;
      out[o] = byte(Math.cos(turn)); out[o + 1] = byte(Math.sin(turn)); out[o + 2] = byte(ux); out[o + 3] = byte(uz);
    });
  });
}
