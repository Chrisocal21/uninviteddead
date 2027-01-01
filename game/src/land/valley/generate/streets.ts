/** Cut and fill the real terrain from a smoothed centerline. Rendering, walking and driving all read this surface. */
import { sdPolygon } from '../geom';
import { DECK_TOP, type Layout, type Road } from '../types';
import { curbRise, walkSections } from '../walkway';
import type { WaterMaps } from './carve';
import { alongRoad, near, toSegment } from './places';
import { sampleHeight, type HeightGrid } from './shape';

const CROWN = 0.02, STEP = 2;
/** Beside a street the land keeps its own shape as far as a bank allows: up a cut and down a fill, no steeper than this. */
const CUT = 1.2, FILL = 0.8, SHOULDER = 0.9, BANK = 9;
/** The survey knows the hills best: smoothing a street moves it no further than this (m). */
const MOVED = 0.7;
/** How far round a building its own ground counts, and how far under the floor it stays (m). */
const YARD = 6, UNDER = 0.08;
/** A front path follows the lie of the land: this much smoother, and never a trench or a wall (m). */
const PATH = 0.3;
const smooth = (x: number) => {
  const t = Math.min(1, Math.max(0, x));
  return t * t * (3 - 2 * t);
};

function profile(g: HeightGrid, road: Road, ends: Layout['bridgeEnds']) {
  const line = alongRoad(road, STEP), raw = line.map((p) => sampleHeight(g, p.x, p.z));
  const distance = [0];
  for (let i = 1; i < line.length; i++) distance.push(distance[i - 1] + Math.hypot(line[i].x - line[i - 1].x, line[i].z - line[i - 1].z));
  const radius = road.paint === 2 ? 24 : 15, maxGrade = road.paint === 2 ? 0.08 : 0.14;
  const h = raw.map((_, i) => {
    let sum = 0, weight = 0;
    for (let k = Math.max(0, i - 2 * radius); k < Math.min(raw.length, i + 2 * radius + 1); k++) {
      const w = smooth(1 - Math.abs(distance[i] - distance[k]) / radius);
      sum += raw[k] * w; weight += w;
    }
    return sum / weight;
  });
  // Limit short humps and dips from both directions, sharing the cut and fill.
  const low = h.slice(), high = h.slice();
  for (let i = 1; i < h.length; i++) {
    const step = maxGrade * (distance[i] - distance[i - 1]);
    low[i] = Math.min(low[i], low[i - 1] + step);
    high[i] = Math.max(high[i], high[i - 1] - step);
  }
  for (let i = h.length - 2; i >= 0; i--) {
    const step = maxGrade * (distance[i + 1] - distance[i]);
    low[i] = Math.min(low[i], low[i + 1] + step);
    high[i] = Math.max(high[i], high[i + 1] - step);
  }
  for (let i = 0; i < h.length; i++) h[i] += Math.min(MOVED, Math.max(-MOVED, (low[i] + high[i]) / 2 - h[i]));
  for (const i of [0, line.length - 1]) {
    const p = line[i], end = ends?.find((q) => Math.hypot(q.x - p.x, q.z - p.z) < 0.3);
    if (!end) continue;
    const lift = end.y - h[i];
    for (let k = 0; k < h.length; k++) h[k] += lift * smooth(1 - Math.abs(distance[k] - distance[i]) / 24);
  }
  return h;
}

/** Outside of where anybody could get before, later streets may move the ground by this much more with every metre. */
const EASES = 0.3;
export function gradeStreets(g: HeightGrid, layout: Layout, water: WaterMaps): void { along_(g, layout, water); level(g, layout.under ?? []); }
/** How far past its two open ends the ground under a house comes back to what it is (m). */
const OPENS = 3;
function level({ size, grid, cell, h }: HeightGrid, under: NonNullable<Layout['under']>) {
  const at = (v: number) => (v + size / 2) / cell; for (const { x0, x1, z0, z1, x } of under) for (let j = Math.ceil(at(z0 - OPENS)); j <= at(z1 + OPENS); j++) { const z = j * cell - size / 2, k = smooth(1 - Math.max(z0 - z, z - z1, 0) / OPENS), y = h[j * grid + Math.round(at(x))]; for (let i = Math.floor(at(x0)); i <= Math.ceil(at(x1)); i++) { const c = j * grid + i; h[c] += (y - h[c]) * k; } }
}
function along_(g: HeightGrid, layout: Layout, water: WaterMaps): void {
  const b = layout.before; if (!b) return grade(g, layout, water);
  const { roads = [], walks = [], pads = [], lots = [] } = layout;
  grade(g, { ...layout, before: undefined, roads: roads.slice(0, b.roads), walks: walks.slice(0, b.walks), pads: pads.slice(0, b.pads), lots: lots.slice(0, b.lots) }, water);
  const { size, grid, cell, h } = g, was = h.slice();
  grade(g, { ...layout, before: undefined, bridgeEnds: [], roads: roads.slice(b.roads), walks: walks.slice(b.walks), pads: pads.slice(b.pads), lots: lots.slice(b.lots) }, water);
  const at = (i: number) => Math.abs(i * cell - size / 2), ease = b.reach + 30;
  for (let j = 0; j < grid; j++) if (at(j) < ease) for (let i = 0; i < grid; i++) { const far = Math.max(at(i), at(j)); if (far >= ease) continue; const c = j * grid + i, most = Math.max(0, far - b.reach - cell) * EASES; h[c] = Math.min(was[c] + most, Math.max(was[c] - most, h[c])); }
}
function grade(g: HeightGrid, layout: Layout, water: WaterMaps): void {
  const roads = layout.roads ?? [];
  if (!roads.length) return;
  const { size, grid, h } = g, m = water.mapGrid, was = layout.pads?.length ? h.slice() : h;
  const wet = (x: number, z: number) => {
    const at = (v: number) => Math.min(m - 1, Math.max(0, Math.round((v / size + 0.5) * (m - 1))));
    return water.kind[at(z) * m + at(x)] !== 0;
  };
  // Each road contributes once per cell, even at bends with many survey points.
  const cells = new Map<number, { sum: number; weight: number; edge: number; cover: number }>();
  for (const road of roads) {
    if (road.points.length < 2) continue;
    const height = profile(g, road, layout.bridgeEnds), ends = [road.points[0], road.points[road.points.length - 1]], decks = (layout.bridgeEnds ?? []).filter((q) => ends.some((p) => Math.hypot(q.x - p.x, q.z - p.z) < 0.3));
    const strip = road.kind !== 'paved' ? 0.8 : road.paint === 2 ? 1.1 : 2.7;
    const falloff = BANK, reach = road.half + strip + falloff;
    const closest = new Map<number, { d: number; y: number }>();
    let from = 0;
    for (let i = 1; i < road.points.length; i++) {
      const a = road.points[i - 1], b = road.points[i], length = Math.hypot(b.x - a.x, b.z - a.z), start = from; from += Math.max(1, Math.round(length / STEP));
      near(size, grid, [a, b], reach, (c, x, z) => {
        const { d, t } = toSegment(x, z, a, b); if (d >= reach) return;
        if (decks.some((q) => Math.hypot(x - q.x, z - q.z) < reach + 2 && (x - q.x) * q.nx + (z - q.z) * q.nz < -0.4)) return; // a street ends at its bridge: no earth under the deck
        const old = closest.get(c); if (old && old.d <= d) return;
        const on = start + t * (from - start), k = Math.min(height.length - 2, Math.floor(on)), y = height[k] + (height[k + 1] - height[k]) * (on - k);
        if (old) { old.d = d; old.y = y; } else closest.set(c, { d, y });
      });
    }
    for (const [c, { d, y }] of closest) {
      const edge = d - road.half, cover = smooth(1 - (edge - strip) / falloff);
      const weight = cover * Math.exp(-Math.max(0, edge) / 1.8) * (road.paint === 2 ? 2 : 1);
      const level = y - CROWN * Math.min(road.half + strip, d);
      const old = cells.get(c);
      if (old) {
        old.sum += level * weight;
        old.weight += weight;
        old.edge = Math.min(old.edge, edge);
        old.cover = Math.max(old.cover, cover);
      } else cells.set(c, { sum: level * weight, weight, edge, cover });
    }
  }
  /** How far outside the nearest sidewalk a spot is. */
  const curbs = new Map<number, number>(), beside = new Map<number, number>();
  for (const w of layout.walks ?? []) {
    if (!w.sidewalk) continue;
    const sections = walkSections(w.points), length = sections.at(-1)?.s ?? 0;
    const lots = (layout.lots ?? []).filter((o) => o.some((q) => sections.some(({ p }) => Math.abs(p.x - q.x) < 24 && Math.abs(p.z - q.z) < 24)));
    for (let i = 1; i < sections.length; i++) {
      const a = sections[i - 1], b = sections[i];
      near(size, grid, [a.p, b.p], w.half + BANK, (c, x, z) => {
        const { d, t } = toSegment(x, z, a.p, b.p);
        if (d - w.half < (beside.get(c) ?? BANK)) beside.set(c, d - w.half);
        if (d > w.half + 1.4) return;
        const lift = curbRise({ x, z }, a.s + (b.s - a.s) * t, length, lots) * smooth(1 - (d - w.half) / 1.4);
        if (lift > (curbs.get(c) ?? 0)) curbs.set(c, lift);
      });
    }
  }
  const roadLevel = (c: number) => {
    const cell = cells.get(c)!;
    return cell.sum / cell.weight + (curbs.get(c) ?? 0) * smooth((cell.edge + 0.1) / 0.65);
  };
  for (const [c, cell] of cells) {
    const x = (c % grid) * g.cell - size / 2, z = Math.floor(c / grid) * g.cell - size / 2;
    if (wet(x, z)) continue;
    const level = roadLevel(c), out = Math.max(0, Math.min(cell.edge - SHOULDER, (beside.get(c) ?? Infinity) - 0.3));
    h[c] += (Math.min(level + CUT * out, Math.max(level - FILL * out, h[c])) - h[c]) * (1 - smooth((out - 1.5) / (BANK - 1.5))); // and on a hill steeper than any bank it eases back into it
  }
  for (const lot of layout.lots ?? []) near(size, grid, lot, 2.5, (c, x, z) => {
    const cell = cells.get(c);
    if (!cell || cell.edge < 0 || wet(x, z)) return;
    const blend = smooth(1 - sdPolygon({ x, z }, lot) / 2.5) * cell.cover;
    const level = cell.sum / cell.weight + (roadLevel(c) - cell.sum / cell.weight) * (1 - blend);
    const correction = Math.min(0.8, Math.max(-0.8, level - h[c]));
    h[c] += correction * blend * smooth(cell.edge / 0.8);
  });
  for (const w of layout.walks ?? []) {
    if (w.doorstep === undefined) continue;
    const a = w.points[0], b = w.points[w.points.length - 1], length = Math.hypot(b.x - a.x, b.z - a.z);
    if (length < 0.5 || wet(a.x, a.z) || wet(b.x, b.z)) continue;
    const end = sampleHeight(g, b.x, b.z);
    // A doorstep is a short landing. Avoid turning a hillside lot into a sheer cut.
    const start = end + Math.max(-0.23 * length, Math.min(0.23 * length, w.doorstep - end));
    near(size, grid, [a, b], w.half + 1.4, (c, x, z) => {
      const { d, t } = toSegment(x, z, a, b), edge = cells.get(c)?.edge ?? Infinity;
      const blend = smooth(1 - (d - w.half) / 1.4) * smooth((1 - t) * length / 2) * smooth(edge / 2.5);
      if (blend > 0 && !wet(x, z)) h[c] += Math.min(PATH, Math.max(-PATH, start + (end - start) * t - h[c])) * blend;
    });
  }
  // Buildings keep the ground they were surveyed on: the nearer to a wall, the less of it a street may move, and none of it comes up through a floor.
  for (const { points, floor } of layout.pads ?? []) near(size, grid, points, YARD, (c, x, z) => {
    const d = sdPolygon({ x, z }, points); if (d > YARD) return;
    const free = 0.25 + Math.max(0, d) * 0.4, kept = Math.min(was[c] + free, Math.max(was[c] - free, h[c])), street = smooth((cells.get(c)?.edge ?? Infinity) / 1.5);
    h[c] = Math.min(h[c] + (kept - h[c]) * (d < 0 ? 1 : street), floor - UNDER + Math.max(0, d - 0.8) * 0.6);
  });
  // A flush landing across the whole deck width, with the surveyed approach resuming inland.
  for (const end of layout.bridgeEnds ?? []) near(size, grid, [end], end.half + 8, (c, x, z) => {
    const dx = x - end.x, dz = z - end.z, out = dx * end.nx + dz * end.nz, side = Math.abs(-dx * end.nz + dz * end.nx);
    if (out < -1.8 || out > 7 || side > end.half + 1.8 || wet(x, z)) return;
    const blend = smooth(1 - (out - 0.9) / 6.1) * smooth((out + 1.8) / 0.9) * smooth(1 - (side - end.half - 0.25) / 1.55);
    const joint = end.y + DECK_TOP + end.pitch * out - 0.015;
    h[c] += (joint - h[c]) * blend;
  });
}
