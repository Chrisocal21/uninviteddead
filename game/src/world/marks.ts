/**
 * What people wrote on the town in the weeks they fled: arrows and words in spray paint, and the sign on the door of every house somebody had searched. Where each one is, how big, and how old. Pure rules, no drawing (`marksView.ts`).
 * The sign on a door is our own: one slash (somebody went in and looked), beside it the day, under it how many came along. It never counts the dead.
 */
import { sdPolygon } from '../land/valley/geom';
import type { Pt, Road } from '../land/valley/types';
import { happened, luck, town, type Years } from './age';
import { arrowsOf, crowdOf, nearestSpot, netOf, type Arrow, type Net } from './arrows';
import type { Canvas, Canvases, Spot } from './canvas';
import where from './marks.json';
import { along, street, type Plot } from './plots';
import { noticesOf } from './notices';
import { FIELD_GATE } from './field';
import type { Bridge } from './square';
import type { TradeName } from './trades';

export type MarkName = keyof typeof where;
/** How wide a picture is against its height. */
export const shapeOf = (n: MarkName) => { const [a, b, c, d] = where[n]; return (c - a) / (d - b); };
/** `x, y, z`: its middle. `ux, uz`: on a wall which way its right side is, on the ground which way its top is. On a pole it is the pole's middle, and it goes round it: `r` thick, leaning by `lx, lz` for each metre up. `w`, `h`: how wide and high (m). `turn`: a little crooked. `paper`: a notice, and not paint. */
export type Mark = { pic: MarkName; on: 'street' | 'wall' | 'pole'; x: number; y: number; z: number; ux: number; uz: number; w: number; h: number; turn: number; age: number; paper?: true; /** One corner has come off and curls: how far (0 to 1). */ curl?: number; /** The window it is on: gone when that breaks. */ way?: string; r?: number; lx?: number; lz?: number };

const WAYS = ['way1', 'way2', 'way3', 'way4', 'way5'] as const, WORDS = ['road_school', 'road_field', 'road_school2', 'road_on'] as const, WALLS = ['wall1', 'wall2', 'wall3', 'wall4'] as const, DOORS = ['door1', 'door2', 'door3', 'door4', 'door5', 'door6', 'door7', 'door8'] as const;
const pick = <T,>(all: readonly T[], lot: number) => all[Math.min(all.length - 1, Math.floor(lot * all.length))];
/** The four corners of something that lies on a street and points along (ux, uz). */
export const lyingOf = (m: Pick<Mark, 'x' | 'z' | 'ux' | 'uz' | 'w' | 'h'>): Pt[] => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => ({ x: m.x - (i * m.w * m.uz) / 2 + (j * m.h * m.ux) / 2, z: m.z + (i * m.w * m.ux) / 2 + (j * m.h * m.uz) / 2 }));

/** The arrows on the asphalt, in the lane people came along, and a word before some of them. `taken`: what stands or lies there already. */
export function onStreets(arrows: readonly Arrow[], roads: Road[], taken: readonly Pt[][], groundAt: (x: number, z: number) => number, age = town.age): Mark[] {
  const out: Mark[] = []; if (age <= 0) return out;
  const free = (m: Mark) => { const c = lyingOf(m), all = [...c, ...c.map((p, i) => ({ x: (p.x + c[(i + 1) % 4].x) / 2, z: (p.z + c[(i + 1) % 4].z) / 2 }))]; return all.every((p) => street(p, roads).d < 0.05) && !taken.some((t) => Math.abs(t[0].x - m.x) < 14 && Math.abs(t[0].z - m.z) < 14 && (all.some((p) => sdPolygon(p, t) < 0.35) || t.some((p) => sdPolygon(p, c) < 0.35))) && !out.some((o) => Math.hypot(o.x - m.x, o.z - m.z) < 5 && lyingOf(o).some((p) => sdPolygon(p, c) < 0.2)); };
  let last = '';
  for (const a of arrows) {
    if (!a.paved || a.half < 2.2) continue; let mine: Mark | null = null;
    let pic = pick(WAYS, luck(a.x, a.z, 'which arrow')); if (pic === last) pic = WAYS[(WAYS.indexOf(pic) + 1) % WAYS.length];
    const long = Math.min(7.6, 4 + a.half * 0.75) * (0.9 + 0.2 * luck(a.x, a.z, 'how long'));
    search: for (const big of [1, 0.85, 0.7]) for (const back of [0, -2, 2, -4, 4]) for (const side of [0.42, 0.25, 0.1, -0.1]) {
      const x = a.x + a.sx * back - a.sz * a.half * side, z = a.z + a.sz * back + a.sx * a.half * side, h = long * big, t = (luck(a.x, a.z, 'crooked') - 0.5) * 0.14, c = Math.cos(t), s = Math.sin(t), m: Mark = { pic, on: 'street', x, y: groundAt(x, z), z, ux: a.ux * c - a.uz * s, uz: a.ux * s + a.uz * c, w: Math.min(h * 0.46, a.half * 0.8), h, turn: 0, age };
      if (free(m)) { mine = m; break search; }
    }
    if (!mine) continue; out.push(mine); last = pic;
    if (luck(a.x, a.z, 'a word') < 0.45) { const w = Math.min(3.2, a.half * 0.8), h = w * 1.15, d = mine.h / 2 + h / 2 + 0.9, x = mine.x - a.sx * d, z = mine.z - a.sz * d, m: Mark = { pic: pick(WORDS, luck(a.x, a.z, 'which word')), on: 'street', x, y: groundAt(x, z), z, ux: a.sx, uz: a.sz, w, h, turn: 0, age }; if (free(m)) out.push(m); }
  }
  return out;
}

/** So far before what it is on (m). */
export const OFF = 0.012;
const onWall = (q: Plot, k: number, { u, out }: Spot, y: number, floor: number, m: Omit<Mark, 'on' | 'x' | 'y' | 'z' | 'ux' | 'uz'>): Mark => { const s = q.sides[k], p = along(s, u, out + OFF); return { ...m, on: 'wall', x: p.x, y: floor + y, z: p.z, ux: s.ux, uz: s.uz }; };

/** So many arrows on walls at the most, and how far they keep from each other and from the ones on the street (m). */
const MANY = 12, APART = 80, AWAY = 30, /** How high over the floor they start. */ LOW = 0.9;
/** Arrows on bare walls along the ways most people came, each with a word where there is room. `walls`: the buildings one can write on, by plot. */
export function onWalls(net: Net, plots: readonly Plot[], roads: Road[], walls: ReadonlyMap<number, Canvas>, years: readonly Years[], streets: readonly Mark[]): Mark[] {
  const { flow } = crowdOf(net, plots), all: { marks: Mark[]; rank: number }[] = [];
  for (const [i, { floor, bare }] of walls) {
    const q = plots[i], { age, fate } = years[i]; if (age <= 0 || fate === 'kept') continue;
    q.sides.forEach((s, k) => {
      if (s.L < 3 || q.blind.includes(k)) return; const mid = along(s, s.L / 2, 1), { d } = street(mid, roads); if (d > 16) return;
      const at = nearestSpot(net, mid), n = net.next[at]; if (n < 0 || flow[at] < 10) return; const a = net.spots[at], b = net.spots[n], L = Math.hypot(b.x - a.x, b.z - a.z) || 1, way = ((b.x - a.x) * s.ux + (b.z - a.z) * s.uz) / L, face = ((a.x - mid.x) * -s.uz + (a.z - mid.z) * s.ux) / (Math.hypot(a.x - mid.x, a.z - mid.z) || 1); if (Math.abs(way) < 0.7 || face < 0.6) return;
      const lot = luck(s.a.x, s.a.z, 'arrow on a wall'), pic = pick(WALLS, luck(s.a.x, s.a.z, 'which arrow')), dir = way > 0 ? 1 : -1, turn = (lot - 0.5) * 0.1, base = { turn, age };
      for (const w of [3.4, 2.8, 2.2, 1.8]) {
        const h = w / shapeOf(pic), word = pick(['w_school', 'w_field', 'w_go'] as const, luck(s.a.x, s.a.z, 'which word')), ww = w * 0.78, wh = ww / shapeOf(word), both = bare.room(k, s.L / 2, w, LOW, LOW + wh + h, s.L / 2);
        const arrow = (at: Spot, y: number): Mark => onWall(q, k, at, y, floor, { pic, w: w * dir, h, ...base }); // turned round, it points left
        if (both !== null) { all.push({ marks: [arrow(both, LOW + wh + h / 2), onWall(q, k, { ...both, u: both.u + (lot - 0.5) * 0.3 }, LOW + wh / 2, floor, { pic: word, w: ww, h: wh, turn: -turn, age })], rank: d / 16 + lot * 0.6 - 0.6 }); return; }
        const one = bare.room(k, s.L / 2, w, 1, 1 + h, s.L / 2); if (one !== null) { all.push({ marks: [arrow(one, 1 + h / 2)], rank: d / 16 + lot * 0.6 }); return; }
      }
    });
  }
  const out: Mark[][] = [], far = (a: Mark, b: Mark, m: number) => Math.hypot(a.x - b.x, a.z - b.z) >= m;
  for (const { marks } of all.sort((a, b) => a.rank - b.rank)) if (out.length < MANY && out.every((o) => far(o[0], marks[0], APART)) && streets.every((o) => far(o, marks[0], AWAY))) out.push(marks);
  return out.flat();
}

/** Teams went block by block (m): so many of the blocks, and so many of the houses in one. */
const BLOCK = 115, BLOCKS = 0.62, HOUSES = 0.62;
/** Was this house searched back then? */
export const searched = (q: Plot, { age, fate }: Years) => fate !== 'kept' && (q.kind === 'house' || q.kind === 'other') && happened(Math.ceil(age), luck(Math.floor(q.p[0].x / BLOCK), Math.floor(q.p[0].z / BLOCK), 'searched block'), BLOCKS) && luck(q.p[0].x, q.p[0].z, 'searched') < HOUSES;
/** The sign of the search teams: on the door, or beside it where the door has glass in it or opens. */
export function onDoors(plots: readonly Plot[], walls: ReadonlyMap<number, Canvas>, years: readonly Years[]): Mark[] {
  const out: Mark[] = [];
  for (const [i, { floor, bare, leaf }] of walls) {
    const q = plots[i]; if (!searched(q, years[i])) continue;
    const lot = (about: string) => luck(q.p[0].x, q.p[0].z, about), pic = pick(DOORS, lot('which sign')), w = 0.6 + lot('how big') * 0.1, h = w / shapeOf(pic), turn = (lot('crooked') - 0.5) * 0.2, y = 1.32 + lot('how high') * 0.16, m = { pic, w, h, turn, age: years[i].age };
    const door = leaf ? bare.room(q.front, q.door, w, y - h / 2, y + h / 2, 0.08) : null, beside = door ?? [q.door + 1.05, q.door - 1.05].map((u) => bare.room(q.front, u, w + 0.04, y - h / 2, y + h / 2, 0.55)).find(Boolean); if (beside) out.push(onWall(q, q.front, beside, y, floor, m));
  }
  return out;
}

/** Everything written on a town. `field`: whether there is one here that everybody was sent to. `taken`: what stands or lies in the streets. */
export function marksOf(t: { plots: readonly Plot[]; roads: Road[]; bridges: readonly Bridge[]; years: readonly Years[]; canvases: Canvases; trades: ReadonlyMap<number, TradeName | null>; taken: readonly Pt[][]; groundAt: (x: number, z: number) => number; field: boolean }): Mark[] {
  if (town.age <= 0) return []; const { walls, poles } = t.canvases, doors = onDoors(t.plots, walls, t.years); if (!t.field) return doors;
  const net = netOf(t.roads, t.bridges), streets = onStreets(arrowsOf(net, t.plots), t.roads, t.taken, t.groundAt), { flow } = crowdOf(net, t.plots), painted = [...streets, ...onWalls(net, t.plots, t.roads, walls, t.years, streets), ...doors];
  const paper = noticesOf(t.plots, walls, poles, t.years, t.trades, t.roads, FIELD_GATE, (p) => { const i = nearestSpot(net, p); return Math.hypot(net.spots[i].x - p.x, net.spots[i].z - p.z) < 14 ? flow[i] : 0; });
  return [...painted, ...paper.filter((n) => painted.every((m) => m.on !== 'wall' || Math.hypot(m.x - n.x, m.z - n.z) > (Math.abs(m.w) + n.w) / 2 || Math.abs(m.y - n.y) > (m.h + n.h) / 2))];
}
