/** Draws anything made of the kit, in the town's own worn textures: a house on the street and your base come out of the same code. */
import { BufferAttribute, BufferGeometry, EdgesGeometry, Group, LineBasicNodeMaterial, LineSegments, Mesh, MeshBasicNodeMaterial, type Material, type PerspectiveCamera } from 'three/webgpu';
import type { V } from '../world/fronts';
import { pierced, type Hole } from '../world/inside';
import { town } from '../world/age';
import { Kit, type Look } from '../world/kit';
import { boarded, paneled } from '../world/doorsView';
import { DARKNESS, clearGlass, createLeaves, dusted } from '../world/leaves';
import { blown } from '../world/broken';
import { blownIn, dice, rag, snapped, splinters, teeth } from '../world/shards';
import type { Pt } from '../land/valley/types';
import { CELL, DECK, LOW, POST, RAIL, STOREY, THICK, at, corners, eaveOf, edges, filed, into, isDeck, isLow, isPane, isRoof, isWall, pitch, roofOn, wallOn, type Kind, type Land, type Piece } from './pieces';
import { BEAMS, COVERS, FLOORS, LININGS, PLASTER, WALLS, beamLook, look, wallLook } from './skins';
import { sound } from './siege';
import { footing, holeOf, stepsOf } from './stand';

const TRIM = look('house_trim', 0.95), UNDER = look('house_trim', 0.5, 0.48, 0.45), BASE = look('concrete', 0.72), BEAM = look('wood', 0.5, 0.45, 0.4), PAINT = [look('door', 0.95), look('green', 0.8), look('trim', 0.5, 0.32, 0.28), look('planks', 0.7, 0.62, 0.52)];
/** Bare lumber, dark wood and iron for frames, what a room is plastered with if you say nothing, its ceiling, and the blocks and the board round a foundation. */
const RAW = look('plywood', 0.92, 0.75, 0.53), OAK = look('plywood', 0.5, 0.35, 0.225), IRON = look('paint', 0.2, 0.21, 0.2, 0.6), ROOM = look('plain', 0.64, 0.6, 0.49), CEILING = look('plain', 0.66, 0.64, 0.57), FOOT = look('block', 0.36, 0.35, 0.32), RIM = look('plywood', 0.34, 0.27, 0.2), DARK = look('panel', 0.6);
/** How far a roof hangs over (m), how wide a block of it is drawn together (yours, which changes often, and the town's), how far off the fine work shows, and how far a piece looks for its neighbors. */
const EAVE = 0.45, BLOCK = 14, STREET = 34, NEAR = 70, REACH = 5, GONE = 99;
const darker = (l: Look, k: number): Look => ({ ...l, tint: l.tint!.map((t) => t * k) as V });
type Out = { shell: Kit; trim: Kit; glass: Kit };

const doorPaint = (p: Piece) => PAINT[p.mat === 7 && !p.paint ? 0 : (p.mat + p.paint) % PAINT.length];
/** Rough walls have a door of boards, the others one with panels. */
const doorOf = (p: Piece, wide: number, high: number) => (WALLS[p.mat].inside && !p.town ? paneled : boarded)(wide, high, 1, doorPaint(p));
/** What frames its openings and corners. */
const trimOf = (p: Piece): Look => { const m = WALLS[p.mat]; return p.town || p.paint || m.inside || m.sort === 'stone' ? TRIM : m.sort === 'metal' ? IRON : OAK; };
/** How beaten up a piece looks: 0 to 3. */
export const stageOf = (p: Piece) => Math.min(3, Math.ceil((1 - sound(p)) * 4 - 0.6));
const HOLE = look('plain', 0.05, 0.045, 0.04), SPLINTER = look('planks', 0.95, 0.8, 0.6), RUBBLE = look('concrete', 0.6);
/** Splintered boards and holes, on both sides of a wall. */
function battered(k: Kit, p: Piece, stage: number) {
  const h = holeOf(p), half = p.w / 2, hard = WALLS[p.mat].sort === 'stone'; let s = Math.abs(Math.round(p.x * 71 + p.z * 131 + p.y * 17)) + 1; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  for (let i = 0; i < stage * 3; i++) {
    const wide = 0.3 + rnd() * 0.45, y = 0.45 + rnd() * 1.25, u = (rnd() - 0.5) * (p.w - wide - 0.5), tall = 0.1 + rnd() * 0.1, tip = (rnd() - 0.5) * 0.16;
    if (h && u + wide / 2 > h.from - half - 0.12 && u - wide / 2 < h.to - half + 0.12 && y + tall > h.y0 - 0.12) continue;
    for (const [v, out] of [[0.008, 1], [-THICK - 0.008, -1]]) {
      k.beam([u - wide / 2, y, v], [u + wide / 2, y + tip, v], 0.014, tall, HOLE);
      if (hard) { for (let j = 0; j < 3; j++) k.box(u + (rnd() - 0.5) * wide, 0, v + out * (0.08 + rnd() * 0.12), 0.09, 0.06, 0.08, RUBBLE); continue; }
      k.beam([u - wide * 0.55, y + 0.03, v + out * 0.012], [u - wide * 0.08, y - 0.02 + tip, v + out * 0.075], 0.02, tall * 0.55, SPLINTER).beam([u + wide * 0.56, y + tip, v + out * 0.012], [u + wide * 0.2, y + tip - 0.05, v + out * 0.06], 0.02, tall * 0.5, SPLINTER);
    }
  }
}

/** How a wall ends: it stops there, leaves a corner of the room open, is closed by the next one, stands inside the next one, or goes on in it. */
const FREE = 0, INNER = 1, SHUT = 2, OUTER = 3, ON = 4;
function endOf(p: Piece, k: number, by: Piece[], like: (q: Piece) => boolean = (q) => isWall(q.kind)): number {
  const c = at(p, (k * p.w) / 2, 0), mine = at(p, k * (p.w / 2 - THICK / 2), -THICK / 2), next = at(p, k * (p.w / 2 + THICK / 2), -THICK / 2), fills = (q: Piece, s: Pt) => { const { u, v } = into(q, s.x, s.z); return Math.abs(u) < q.w / 2 && v < 0 && v > -THICK; }; let end = FREE;
  for (const q of by) {
    if (q === p || !like(q) || Math.abs(q.y - p.y) > 0.3 || ![-1, 1].some((s) => { const o = at(q, (s * q.w) / 2, 0); return Math.hypot(o.x - c.x, o.z - c.z) < 0.15; })) continue;
    const turn = Math.cos(q.yaw - p.yaw); if (turn > 0.98) { if (fills(q, next)) return ON; } else if (Math.abs(turn) < 0.3) end = Math.max(end, fills(q, mine) ? OUTER : fills(q, next) ? SHUT : INNER);
  }
  return end;
}
/** Walls that cross each other are this much different in height, so their tops do not flicker where they meet. */
const lift = (p: Piece) => (Math.abs(Math.sin(p.yaw + 0.3)) > Math.abs(Math.cos(p.yaw + 0.3)) ? 0.003 : 0);
const slabs = (k: Kit, u0: number, u1: number, y0: number, y1: number, v0: number, v1: number, l: Look) => k.box((u0 + u1) / 2, y0, (v0 + v1) / 2, u1 - u0, y1 - y0, v1 - v0, l);
/** A timber standing up, `w` along the wall. */
const stud = (k: Kit, u: number, y0: number, y1: number, v0: number, v1: number, l: Look, w = 0.05) => k.beam([u, y0, (v0 + v1) / 2], [u, y1, (v0 + v1) / 2], w, v1 - v0, l, [0, 0, 1]);

/** `by`: what stands near it, which decides where walls run on, where a roof ends and where its gables are. `plain`: only its shape, for a piece that is not built yet. */
export function draw(out: Out, p: Piece, by: Piece[], heightAt: Land['heightAt'], plain = false) {
  const { shell, trim, glass } = out, half = p.w / 2, deep = p.d / 2;
  const own = (turn = 0) => { for (const k of [shell, trim, glass]) k.at(p.x, p.y, p.z, p.yaw + turn); }, within = (on: boolean, top: number | null = null) => { for (const k of [shell, trim]) { k.indoors = on; k.top = top; } };
  own(); within(false);
  if (isWall(p.kind) || p.kind === 'half') return upright(out, p, by, heightAt, plain);
  if (p.kind === 'foundation') {
    const f = FLOORS[p.mat], down = footing(p, heightAt), sides = edges(p), rim = f.sort === 'wood' ? RIM : f.sort === 'metal' ? IRON : darker(f.look.layer === 'tile' || f.look.layer === 'checker' ? BASE : f.look, 0.9);
    const open = sides.map((e) => { const x = e.x + (Math.sin(e.yaw) * e.deep) / 2, z = e.z + (Math.cos(e.yaw) * e.deep) / 2; return !by.some((q) => q !== p && q.kind === 'foundation' && Math.abs(q.y - p.y) < 0.03 && Math.hypot(q.x - x, q.z - z) < 0.35); }), IN = 0.05;
    sides.forEach(({ yaw, long, deep: across }, k) => { // blocks, set back a little under the board
      if (!open[k]) return; const a = -long / 2 + (open[(k + 3) % 4] ? IN : 0), b = long / 2 - (open[(k + 1) % 4] ? IN : 0), v = across / 2;
      shell.at(p.x, p.y, p.z, yaw).face([[a, -down, v - IN], [b, -down, v - IN], [b, -DECK, v - IN], [a, -DECK, v - IN]], FOOT, [0, 0, 0]).face([[-long / 2, -DECK, v], [long / 2, -DECK, v], [long / 2, 0, v], [-long / 2, 0, v]], rim, [0, 0, 0]).face([[-long / 2, -DECK, v - IN], [long / 2, -DECK, v - IN], [long / 2, -DECK, v], [-long / 2, -DECK, v]], rim);
    });
    own(); within(covered(p, by)); shell.face([[-half, 0, deep], [half, 0, deep], [half, 0, -deep], [-half, 0, -deep]], f.look);
  } else if (p.kind === 'floor') {
    const e = 0.02, f = FLOORS[p.mat]; within(true); if (p.town || !plain) shell.face([[-half, -0.03, -deep], [half, -0.03, -deep], [half, -0.03, deep], [-half, -0.03, deep]], BEAM); within(covered(p, by)); // the one nobody sees keeps the sun out along the top of the walls
    const done = by.some((q) => isWall(q.kind) && Math.abs(q.y + STOREY - p.y) < 0.3 && (!!q.lining || WALLS[q.mat].inside)), under = done || plain || p.town || f.sort !== 'wood';
    shell.face([[-half, 0, deep], [half, 0, deep], [half, 0, -deep], [-half, 0, -deep]], f.look); within(true);
    const y = under ? -DECK : -0.05; shell.face([[-half, y, -deep], [half, y, -deep], [half, y, deep], [-half, y, deep]], done ? (p.town ? darker(PLASTER, 0.75) : CEILING) : darker(f.look, 0.7));
    if (!under) for (let i = -2.5; i <= 2.5; i++) trim.beam([(i * p.w) / 6, (y - DECK) / 2, -deep + e], [(i * p.w) / 6, (y - DECK) / 2, deep - e], 0.055, DECK + y, RAW);
    within(false); for (const { yaw, long, deep: across, x, z } of edges(p)) { if (by.some((q) => q !== p && q.kind === 'floor' && Math.abs(q.y - p.y) < 0.03 && Math.hypot(q.x - x - (Math.sin(yaw) * across) / 2, q.z - z - (Math.cos(yaw) * across) / 2) < 0.35)) continue; shell.at(p.x, p.y, p.z, yaw); shell.face([[-long / 2, -DECK, across / 2 - e], [long / 2, -DECK, across / 2 - e], [long / 2, 0, across / 2 - e], [-long / 2, 0, across / 2 - e]], f.sort === 'wood' ? RIM : BEAM); }
  } else if (p.kind === 'stairs') {
    within(covered(p, by)); const n = 13, r = STOREY / n, t = p.d / n, f = FLOORS[p.mat].look, u = half - THICK - 0.02, wood = p.town ? BEAM : OAK, sides = edges(p);
    for (let i = 0; i < n; i++) { const v = deep - (i + 1) * t; slabs(shell, -u, u, r * (i + 1) - 0.045, r * (i + 1), v - 0.02, v + t + 0.02, f); slabs(shell, -u + 0.03, u - 0.03, r * i, r * (i + 1) - 0.045, v + t - 0.03, v + t, darker(f, 0.75)); }
    for (const k of [-1, 1]) {
      const x = k * u, wall = wallOn(by, sides[k > 0 ? 1 : 3], p.y); shell.beam([x, 0.02, deep - 0.05], [x, STOREY - 0.12, -deep + 0.02], 0.06, 0.28, wood); if (plain) continue;
      const m = k * (u - (wall ? 0.02 : 0)), rise = STOREY / p.d, over = 0.92, y = (v: number) => (deep - v) * rise + over; trim.beam([m, y(deep - 0.12), deep - 0.12], [m, y(-deep + 0.16), -deep + 0.16], 0.055, 0.07, wood, undefined, true); if (wall) continue;
      for (const v of [deep - 0.12, -deep + 0.16]) trim.post(m, y(v) - over, v, 0.09, over + 0.08, wood); for (let i = 1; i < 12; i++) { const v = deep - 0.12 - (i * (p.d - 0.28)) / 12; trim.post(m, y(v) - over + 0.08, v, 0.028, over - 0.12, wood); }
    }
  } else if (p.kind === 'rail') railing(trim, shell, p, by, plain);
  else if (p.kind === 'post') upholds(shell, trim, p, by, plain);
  else if (p.kind === 'steps') {
    const st = stepsOf(p, by, heightAt) ?? { drop: 0.2, long: 0.8, half: half - 0.03 }, n = Math.max(1, Math.round((st.long - 0.5) / 0.3)), f = FLOORS[p.mat], u = st.half, wood = f.sort === 'wood';
    for (let i = 0; i < n; i++) { const v1 = 0.5 + i * 0.3, v0 = i ? v1 - 0.3 : 0, y = -(st.drop * i) / n - 0.012; slabs(shell, -u, u, y - 0.05, y, v0, v1 + 0.025, f.look); slabs(shell, -u + (wood ? 0.05 : 0), u - (wood ? 0.05 : 0), wood ? -st.drop - 0.5 : -st.drop - 0.5, y - 0.05, v0, v1, wood ? RIM : darker(f.look, 0.82)); }
  } else roof(out, p, by, plain);
}

/** A wall with or without an opening, or a low one. */
function upright({ shell, trim, glass }: Out, p: Piece, by: Piece[], heightAt: Land['heightAt'], plain: boolean) {
  const half = p.w / 2, m = WALLS[p.mat], low = p.kind === 'half', high = low ? LOW - 0.05 : STOREY, face = wallLook(p.mat, p.paint), t = trimOf(p), h = holeOf(p), indoors = m.layer === 'plain' || m.layer === 'panel';
  const own = (turn = 0) => { for (const k of [shell, trim, glass]) k.at(p.x, p.y, p.z, p.yaw + turn); }, within = (on: boolean, top: number | null = null) => { for (const k of [shell, trim]) { k.indoors = on; k.top = top; } };
  // boards and bricks run on from one wall to the next: every wall that faces this way is measured from the same spot, over the floor of the house
  const floor = Math.min(p.y, ...by.filter((q) => q.kind === 'foundation' && q.y < p.y + 0.3 && Math.abs((p.y - q.y) / STOREY - Math.round((p.y - q.y) / STOREY)) < 0.05).map((q) => q.y)), c = Math.cos(p.yaw), s = Math.sin(p.yaw), u = p.x * c - p.z * s, v = p.x * s + p.z * c, y = p.y - floor;
  const lining = low ? null : LININGS[p.lining ?? 0]?.look ?? (p.town ? PLASTER : m.inside ? ROOM : null), framed = !lining && !low && m.frame, inner = lining ?? (low && m.inside ? face : darker(face, 0.72)), back = framed ? 0.03 : THICK;
  const like = low ? (q: Piece) => isWall(q.kind) || q.kind === 'half' : undefined, ends = [endOf(p, -1, by, like), endOf(p, 1, by, like)], past = ends.map((e) => (e === OUTER ? (framed ? 0.004 : THICK) : e === INNER && !framed ? -THICK : 0)), top = high - (low ? 0 : 0.01) - lift(p);
  const parts = pierced(p.w, h ? [h] : [], high).map(([a, b, y0, y1]) => [a - half, b - half, y0, y1]), eave = by.reduce((n, q) => (isRoof(q.kind) ? Math.max(n, eaveOf(q) - floor) : n), -Infinity);
  shell.at(0, floor, 0, p.yaw); within(indoors, eave > 0 ? eave : null);
  for (const [a, b, y0, y1] of parts) shell.face([[u + a, y + y0, v], [u + b, y + y0, v], [u + b, y + y1, v], [u + a, y + y1, v]], face, [0, 0, 0]);
  within(!low || indoors, low ? null : STOREY - DECK + y);
  for (const [a, b, y0, y1] of parts) { const l = a > -half + 1e-3 ? a : -half + past[0], r = b < half - 1e-3 ? b : half - past[1]; shell.face([[u + r, y + y0, v - back], [u + l, y + y0, v - back], [u + l, y + Math.min(y1, top), v - back], [u + r, y + Math.min(y1, top), v - back]], inner, [0, 0, 0]); }
  own(); const l = -half + (ends[0] === OUTER ? 0.004 : 0), r = half + (ends[1] === INNER ? THICK : ends[1] === OUTER ? -0.004 : 0), edge = m.sort === 'wood' ? (framed ? RAW : t) : darker(face, 0.85);
  shell.face([[l, top, 0], [r, top, 0], [r, top, -THICK], [l, top, -THICK]], edge); // its top, and an end that stands free
  if (ends[0] === FREE) shell.face([[-half + 0.003, 0, -THICK], [-half + 0.003, 0, 0], [-half + 0.003, top, 0], [-half + 0.003, top, -THICK]], edge); if (ends[1] === FREE) shell.face([[half - 0.003, 0, 0], [half - 0.003, 0, -THICK], [half - 0.003, top, -THICK], [half - 0.003, top, 0]], edge);
  within(indoors);
  ends.forEach((e, i) => { // a board down the corner, where no other wall carries on
    if (!m.corners || e === ON || e === SHUT) return; const more = e === OUTER ? 0.035 : 0; if (i) trim.slab(half - 0.11, half + more, 0, high, 0, 0.035, t); else trim.slab(-half, -half + 0.11, 0, high, 0, 0.035, t);
  });
  if (low) { const cap = m.sort === 'stone' ? BASE : t; slabs(trim, -half - (ends[0] === FREE ? 0.03 : 0), half + (ends[1] === FREE || ends[1] === OUTER ? 0.03 : 0), LOW - 0.05 - lift(p), LOW - lift(p), -THICK - 0.03, 0.03, cap); return; }
  const stage = p.kind === 'door' ? 0 : stageOf(p); if (stage) battered(trim, p, stage);
  const a = h ? h.from - half : 0, b = h ? h.to - half : 0, foot = h?.y0 === 0, above = by.some((q) => { if (q.kind !== 'floor' || Math.abs(q.y - p.y - STOREY) > 0.3) return false; const o = into(p, q.x, q.z); return o.v < 0 && o.v > -2 && Math.abs(o.u) < 1; }), under = above ? STOREY - DECK : top;
  if (framed && !plain) { // you see how it was put together
    within(true); const L = -half + (ends[0] === OUTER ? THICK : 0.003), R = half - (ends[1] === OUTER ? THICK : 0.003), v0 = -THICK, v1 = -back - 0.003, plate = (x0: number, x1: number, y0: number) => { if (x1 - x0 > 0.05) trim.beam([x0, y0 + 0.025, (v0 + v1) / 2], [x1, y0 + 0.025, (v0 + v1) / 2], v1 - v0, 0.05, RAW); };
    if (foot) { plate(L, a - 0.05, 0); plate(b + 0.05, R, 0); } else plate(L, R, 0); plate(L, R, under - 0.05);
    const at_ = [L + 0.025, ...Array.from({ length: 4 }, (_, i) => -half + ((i + 1) * p.w) / 5), R - 0.025]; for (const x of at_) { if (!h || x < a - 0.09 || x > b + 0.09) stud(trim, x, 0.05, under - 0.05, v0, v1, RAW); else if (x > a && x < b) { if (h.y0 > 0.3) stud(trim, x, 0.05, h.y0 - 0.05, v0, v1, RAW); stud(trim, x, h.y1 + 0.05, under - 0.05, v0, v1, RAW); } }
    if (h) { for (const x of [a - 0.025, b + 0.025]) stud(trim, x, 0.05, under - 0.05, v0, v1, RAW); plate(a, b, h.y1); if (h.y0) plate(a, b, h.y0 - 0.05); }
    if (ends[1] === INNER) stud(trim, half + THICK / 2, 0, under, -THICK, 0, RAW, THICK);
  } else if (!plain && !p.town && lining) { // skirting, and a board under the ceiling
    const dark = p.lining === 8, w = dark ? DARK : TRIM, L = -half + past[0], R = half - past[1], run = (x0: number, x1: number, y0: number, y1: number, d: number) => { if (x1 - x0 > 0.03) trim.slab(-x1, -x0, y0, y1, THICK, THICK + d, w); };
    if (p.lining !== 12) { own(Math.PI); within(true, STOREY - DECK); trim.thin = true; if (foot) { run(L, a - 0.12, 0, 0.12, 0.016); run(b + 0.12, R, 0, 0.12, 0.016); } else run(L, R, 0, 0.12, 0.016); run(L, R, under - 0.07, under, 0.022); trim.thin = false; own(); }
  }
  if (!h) return; within(indoors);
  const lintel = m.sort === 'stone' && !p.town ? BASE : t; // the sides of the opening
  shell.face([[a, h.y0, 0], [a, h.y0, -THICK], [a, h.y1, -THICK], [a, h.y1, 0]], t).face([[b, h.y0, -THICK], [b, h.y0, 0], [b, h.y1, 0], [b, h.y1, -THICK]], t).face([[a, h.y1, -THICK], [b, h.y1, -THICK], [b, h.y1, 0], [a, h.y1, 0]], t); if (h.y0) shell.face([[a, h.y0, 0], [b, h.y0, 0], [b, h.y0, -THICK], [a, h.y0, -THICK]], t);
  if (isPane(p.kind)) {
    trim.slab(a - 0.1, a, h.y0 - 0.1, h.y1 + 0.1, 0, 0.06, t).slab(b, b + 0.1, h.y0 - 0.1, h.y1 + 0.1, 0, 0.06, t).slab(a - 0.1, b + 0.1, h.y1, h.y1 + (lintel === t ? 0.1 : 0.16), 0, lintel === t ? 0.062 : 0.045, lintel).slab(a - 0.14, b + 0.14, h.y0 - 0.1, h.y0, 0, 0.12, lintel);
    const bars = p.kind === 'wide' ? [-(b - a) / 6, (b - a) / 6] : [0], mid = p.kind === 'wide' ? h.y1 - 0.42 : (h.y0 + h.y1) / 2;
    if (p.gone && p.lost) { const rnd = dice(p.x, p.z, 'bars'); for (const x of bars) for (const [y0, y1] of [[h.y0, mid], [mid, h.y1]]) snapped(trim, { x0: x - 0.025, x1: x + 0.025, y0, y1, z0: -0.115, z1: -0.065 }, t, rnd); snapped(trim, { x0: a, x1: b, y0: mid - 0.025, y1: mid + 0.025, z0: -0.1125, z1: -0.0675 }, t, rnd); } // the years took its glass, and its bars went with it
    else { for (const x of bars) trim.box(x, h.y0, -0.09, 0.05, h.y1 - h.y0, 0.05, t); trim.box(0, mid - 0.025, -0.09, b - a, 0.05, 0.045, t); }
    if (!plain && !p.town) for (const [x0, x1, y0, y1] of [[a, a + 0.045, h.y0, h.y1], [b - 0.045, b, h.y0, h.y1], [a, b, h.y1 - 0.045, h.y1], [a, b, h.y0, h.y0 + 0.055]]) slabs(trim, x0, x1, y0, y1, -0.115, -0.065, t); // the sash
    for (const [x0, x1, y0, y1] of [[a - 0.08, a, h.y0, h.y1 + 0.08], [b, b + 0.08, h.y0, h.y1 + 0.08], [a, b, h.y1, h.y1 + 0.08], [a - 0.08, b + 0.08, h.y0 - 0.06, h.y0]]) slabs(trim, x0, x1, y0, y1, -THICK - 0.02, -THICK + 0.01, t); // round it in the room
    if (!p.gone) glass.face([[a, h.y0, -0.09], [b, h.y0, -0.09], [b, h.y1, -0.09], [a, h.y1, -0.09]], TRIM);
    else if (!plain) { // what is left of it, and what the wind did
      const o: Hole = { from: a, to: b, y0: h.y0, y1: h.y1 }, rnd = dice(p.x, p.z, `shards ${Math.round(p.y)}`); glass.face([[a, h.y0, -0.15], [b, h.y0, -0.15], [b, h.y1, -0.15], [a, h.y1, -0.15]], DARKNESS); for (const t of teeth(o, rnd)) glass.face(t.map(([x, y]): V => [x, y, -0.09]), TRIM, undefined, [0, 0, 1]);
      within(false); splinters(trim, o, (x, z) => { const q = trim.spot(x, 0, z); return heightAt(q.x, q.z) - q.y; }, rnd, 14); if (p.lost && blown(p.x, p.z)) rag(trim, o, -0.09, rnd, 0.12); within(true); splinters(trim, o, () => 0, rnd, 8, -1); if (p.lost) blownIn(trim, o, rnd); within(indoors);
    }
  } else {
    for (const [v0, v1] of [[0, 0.07], [-THICK - 0.03, -THICK]]) for (const [x0, x1, y0, y1] of [[a - 0.12, a, 0, h.y1 + 0.12], [b, b + 0.12, 0, h.y1 + 0.12], [a, b, h.y1, h.y1 + 0.12]]) slabs(trim, x0, x1, y0, y1, v0, v1, t);
    const st = stepsOf(p, by, heightAt);
    if (st) { const n = Math.max(1, Math.round((st.long - 0.5) / 0.3)); for (let i = 0; i < n; i++) slabs(shell, -0.85, 0.85, -st.drop - 0.5, -(st.drop * i) / n - 0.02, i ? 0.2 + i * 0.3 : 0, 0.5 + i * 0.3, BASE); }
  }
}

/** Rough boards, balusters or bars, by what it is made of. */
function railing(trim: Kit, shell: Kit, p: Piece, by: Piece[], plain: boolean) {
  const half = p.w / 2, l = beamLook(p.mat, p.paint), v = -0.08, steel = BEAMS[p.mat]?.sort === 'metal', like = (q: Piece) => q.kind === 'rail', ends = [endOf(p, -1, by, like), endOf(p, 1, by, like)], t = steel ? 0.05 : 0.1, a = -half + (ends[0] === FREE || ends[0] === OUTER ? 0.08 : 0), b = half - (ends[1] === FREE || ends[1] === OUTER ? 0.08 : 0);
  shell.post(a, 0, v, t, RAIL + 0.04, l); if (ends[1] === FREE || ends[1] === INNER || ends[1] === SHUT) shell.post(b, 0, v, t, RAIL + 0.04, l);
  if (steel) { trim.beam([a, RAIL - 0.02, v], [b, RAIL - 0.02, v], 0.06, 0.04, l); for (const y of [0.16, 0.34, 0.52, 0.7]) trim.beam([a, y, v], [b, y, v], 0.018, 0.018, l); if (!plain) shell.post((a + b) / 2, 0, v, 0.04, RAIL - 0.02, l); return; }
  if (!p.mat) { for (const y of [0.32, 0.62, 0.92]) shell.beam([a, y, v + 0.065], [b, y, v + 0.065], 0.028, 0.14, l); shell.post((a + b) / 2, 0, v, 0.08, RAIL, l); shell.beam([a - 0.05, RAIL + 0.01, v + 0.02], [b + 0.05, RAIL + 0.01, v + 0.02], 0.16, 0.035, l); return; }
  shell.beam([a, RAIL - 0.03, v], [b, RAIL - 0.03, v], 0.1, 0.05, l); trim.beam([a, 0.12, v], [b, 0.12, v], 0.05, 0.06, l); const n = plain ? 6 : 20; for (let i = 1; i < n; i++) trim.post(a + ((b - a) * i) / n, 0.12, v, 0.032, RAIL - 0.17, l);
}
/** A post at the corner of a deck, a little in from its edges, with braces up to what it holds. */
function upholds(shell: Kit, trim: Kit, p: Piece, by: Piece[], plain: boolean) {
  const l = beamLook(p.mat, p.paint), steel = BEAMS[p.mat]?.sort === 'metal', c = { u: 0, v: 0 }, near = (q: Piece) => corners(q).some((k) => Math.hypot(k.x - p.x, k.z - p.z) < 0.35);
  for (const q of by) if (isDeck(q.kind) && Math.abs(q.y - p.y) < 0.3 && near(q)) { const o = into(p, q.x, q.z); c.u += Math.sign(Math.round(o.u)); c.v += Math.sign(Math.round(o.v)); }
  const u = Math.sign(c.u), v = Math.sign(c.v), x = u * 0.1, z = v * 0.1, holds = by.filter((q) => (q.kind === 'floor' && Math.abs(q.y - p.y - STOREY) < 0.3 && near(q)) || (isRoof(q.kind) && Math.abs(eaveOf(q) - p.y - STOREY) < 0.3 && near(q))), high = holds.some((q) => q.kind === 'floor') ? STOREY - DECK : STOREY;
  if (steel) { shell.box(x, 0, z, 0.11, high, 0.11, l); trim.box(x, 0, z, 0.24, 0.015, 0.24, l).box(x, high - 0.015, z, 0.24, 0.015, 0.24, l); return; }
  shell.post(x, 0, z, POST, high, l); if (plain) return; trim.box(x, 0, z, POST + 0.07, 0.14, POST + 0.07, l).box(x, high - 0.1, z, POST + 0.06, 0.1, POST + 0.06, l);
  if (holds.length) for (const [du, dv] of [[u, 0], [0, v]]) if (du || dv) shell.beam([x + du * 0.06, high - 0.62, z + dv * 0.06], [x + du * 0.56, high - 0.08, z + dv * 0.56], 0.08, 0.1, l);
}

/** Is there a roof or a floor over it? */
const covered = (p: Piece, by: Piece[]) => !!p.town || by.some((q) => (isRoof(q.kind) || q.kind === 'floor') && q.y > p.y + 1.5 && Math.abs(q.x - p.x) < 1.6 && Math.abs(q.z - p.z) < 1.6);
function roof({ shell, trim }: Out, p: Piece, by: Piece[], plain: boolean) {
  const cover = COVERS[p.mat].look, half = p.w / 2, deep = p.d / 2, eave = eaveOf(p), sides = edges(p), t = 0.12;
  const next = sides.map((e) => roofOn(by, { x: e.x + (Math.sin(e.yaw) * e.deep) / 2, z: e.z + (Math.cos(e.yaw) * e.deep) / 2 }, eave));
  /** Does the roof beside it go on in the same line? */
  const goes = (k: number) => { const q = next[k]; return !!q && q.kind === p.kind && Math.abs(q.up - p.up) < 0.1 && Math.abs(Math.cos(q.yaw - p.yaw)) > 0.98; }, left = goes(3) ? 0 : EAVE, right = goes(1) ? 0 : EAVE;
  /** The wall under it is what its gables are made of. */
  const under = by.filter((q) => isWall(q.kind) && q.mat !== 7 && q.mat !== 14).sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0], wall = under ? wallLook(under.mat, under.paint) : wallLook(1, 0), inner = darker(under && WALLS[under.mat].inside ? UNDER : wall, 0.75);
  shell.at(p.x, p.y, p.z, p.yaw);
  const h = (v: number) => pitch(p, v), a = -half - left, b = half + right;
  // one slope, or both sides of the ridge
  const low = next[0] ? 0 : EAVE, back = p.kind === 'ridge' && !next[2] ? EAVE : 0, slab = (v0: number, v1: number) => {
    const y0 = h(v0), y1 = h(v1), flip = v0 < v1, f: V[] = [[a, y0, v0], [b, y0, v0], [b, y1, v1], [a, y1, v1]], top = f.map(([x, y, v]) => [x, y + t, v] as V), order = (q: V[], up: boolean) => (flip !== up ? q : [...q].reverse());
    shell.face(order(top, true), cover, flip ? [b, h(0) + t, 0] : [0, h(0) + t, 0]).face(order(f, false), UNDER);
  };
  if (p.kind === 'slope') slab(deep + low, -deep); else { slab(deep + low, 0); slab(-deep - back, 0); }
  // boards along the edges
  if (!next[0]) shell.beam([a, h(deep + low) + t / 2, deep + low], [b, h(deep + low) + t / 2, deep + low], 0.05, 0.22, TRIM);
  if (back) shell.beam([a, h(-deep - back) + t / 2, -deep - back], [b, h(-deep - back) + t / 2, -deep - back], 0.05, 0.22, TRIM);
  if (p.kind === 'ridge') shell.beam([a, h(0) + t, 0], [b, h(0) + t, 0], 0.22, 0.06, darker(cover, 0.85));
  for (const [open, x] of [[left, a], [right, b]]) if (open) { const run: number[] = p.kind === 'ridge' ? [deep + low, 0, -deep - back] : [deep + low, -deep]; for (let i = 1; i < run.length; i++) shell.beam([x, h(run[i - 1]) + t / 2, run[i - 1]], [x, h(run[i]) + t / 2, run[i]], 0.05, 0.22, TRIM); }
  // rafters, where nothing was nailed over them
  if (!plain && !p.town) { trim.at(p.x, p.y, p.z, p.yaw); trim.indoors = true; const run: [number, number][] = p.kind === 'ridge' ? [[deep, 0], [-deep, 0]] : [[deep, -deep]]; for (let i = -2; i <= 2; i++) for (const [v0, v1] of run) trim.beam([(i * p.w) / 5, h(v0) - 0.05, v0], [(i * p.w) / 5, h(v1) - 0.05, v1], 0.05, 0.12, RAW); trim.indoors = false; }
  // the gables: from the top of the walls up to the roof, measured like the walls under them
  const fill = (yaw: number, ps: [number, number][], v: number) => { // ps: [along, over the walls]
    const c = Math.cos(yaw), s = Math.sin(yaw), u = p.x * c - p.z * s, w = p.x * s + p.z * c + v, face: V[] = ps.map(([k, y]) => [u + k, y + 6 * STOREY, w]);
    shell.at(0, eave - 6 * STOREY, 0, yaw).face(face, wall, [0, 0, 0]).face(face.map(([x, y, z]) => [x, y, z - 0.1] as V).reverse(), inner);
  };
  const line = p.kind === 'ridge' ? [deep, 0, -deep] : [deep, -deep], tall = (v: number) => p.up + h(v) + 0.02;
  if (!goes(1)) { const top = line.map((v): [number, number] => [-v, tall(v)]); fill(p.yaw + Math.PI / 2, [[-deep, 0], [deep, 0], ...top.reverse()], half); }
  if (!goes(3)) { const top = line.map((v): [number, number] => [v, tall(v)]); fill(p.yaw - Math.PI / 2, [[-deep, 0], [deep, 0], ...top], half); }
  if (p.kind === 'slope' && !next[2]) fill(p.yaw + Math.PI, [[-half, 0], [half, 0], [half, tall(-deep)], [-half, tall(-deep)]], deep);
}

export function createBuilds(material: Material, heightAt: Land['heightAt']) {
  const object = new Group(); object.name = 'built';
  const pane = clearGlass();
  const blocks = new Map<string, { group: Group; fine: Mesh[]; x: number; z: number; r: number }>(), doors = new Map<Piece, { i: number; x: number; z: number; now: number; jolt: number; /** How it hangs, and `GONE` when it does not. */ yaw: number; lean: number; /** What it is made of. */ of: string }>(), madeOf = (p: Piece) => `${p.mat} ${p.paint}`, leaves = createLeaves(material), key = (p: Piece) => { const b = p.town ? STREET : BLOCK; return `${Math.floor(p.x / b)},${Math.floor(p.z / b)},${b}`; };
  object.add(leaves.object);
  const make = (all: Piece[], k: string) => {
    const old = blocks.get(k); if (old) { object.remove(old.group); old.group.traverse((o) => { if (o instanceof Mesh) o.geometry.dispose(); }); blocks.delete(k); }
    const mine = all.filter((p) => key(p) === k); if (!mine.length) return; const by = filed(all);
    const kits = { shell: new Kit(), trim: new Kit(), glass: new Kit() }, group = new Group(), fine: Mesh[] = [];
    for (const p of mine) { kits.shell.age = kits.trim.age = p.age ?? town.age; draw(kits, p, by(p, REACH), heightAt); }
    for (const n of ['shell', 'trim', 'glass'] as const) {
      if (!kits[n].triangles) continue;
      const m = new Mesh(n === 'glass' ? dusted(kits[n].geometry()) : kits[n].geometry(), n === 'glass' ? pane : material); m.name = `built ${n}`; m.castShadow = n === 'shell'; m.receiveShadow = n !== 'glass'; if (n === 'glass') m.renderOrder = 2; if (n !== 'shell') fine.push(m); group.add(m);
    }
    const [i, j, b] = k.split(',').map(Number); blocks.set(k, { group, fine, x: (i + 0.5) * b, z: (j + 0.5) * b, r: b * 0.7 }); object.add(group);
  };
  return {
    object, pane,
    /** Draws again whatever is near these, or everything. */
    show(all: Piece[], changed?: Piece[]) {
      const keys = new Set((changed ? changed.flatMap((c) => [...all.filter((q) => Math.abs(q.x - c.x) < CELL * 2.2 && Math.abs(q.z - c.z) < CELL * 2.2), c]) : all).map(key));
      if (!changed) for (const k of blocks.keys()) keys.add(k);
      for (const k of keys) make(all, k);
      const have = all.filter((p) => p.kind === 'door'); if (have.length === doors.size && have.every((p) => doors.get(p)?.of === madeOf(p))) return;
      const was = new Map(doors); doors.clear(); leaves.fill(have.map((p) => { const h = holeOf(p)!; return doorOf(p, h.to - h.from, h.y1); }));
      have.forEach((p, i) => { const { x, z } = at(p, holeOf(p)!.from - p.w / 2, -THICK + 0.05), d = was.get(p); doors.set(p, { i, x, z, now: d?.now ?? (p.open ? 1 : 0), jolt: d?.jolt ?? 0, yaw: GONE, lean: 0, of: madeOf(p) }); });
    },
    /** It was struck just now. */
    jolt(p: Piece) { const d = doors.get(p); if (d) d.jolt = 1; },
    update(dt: number, { position: c }: PerspectiveCamera) {
      for (const b of blocks.values()) { const on = Math.hypot(b.x - c.x, b.z - c.z) < NEAR + b.r; for (const m of b.fine) m.visible = on; }
      for (const [p, d] of doors) {
        const goal = p.open ? 1 : 0, worn = 1 - sound(p); d.jolt = Math.max(0, d.jolt - dt / 0.4); d.now = goal > d.now ? Math.min(goal, d.now + dt / 0.32) : Math.max(goal, d.now - dt / 0.32);
        const e = d.now * d.now * (3 - 2 * d.now), give = (1 - e) * (0.035 * worn + 0.05 * d.jolt * d.jolt * Math.abs(Math.cos((1 - d.jolt) * 14))), yaw = p.gone ? GONE : p.yaw + 1.62 * e + give, lean = -0.022 * worn * (1 - e);
        if (yaw === d.yaw && lean === d.lean) continue; d.yaw = yaw; d.lean = lean; if (p.gone) leaves.hide(d.i); else leaves.put(d.i, d.x, p.y, d.z, yaw, lean);
      }
    },
  };
}

/** Pieces that are only drawn so far: chalk lines on every edge, and a thin wash of color between them. */
export function createDraft(heightAt: Land['heightAt'], color: string, wash = 0.16) {
  const fill = new MeshBasicNodeMaterial({ color, transparent: true, opacity: wash, depthWrite: false, polygonOffset: true, polygonOffsetFactor: 1 }), ink = new LineBasicNodeMaterial({ color, transparent: true, opacity: 0.9, depthWrite: false }), object = new Group(); let was = '', drawn: (Mesh | LineSegments)[] = [];
  object.name = 'draft'; object.visible = false;
  return {
    object,
    /** `all`: what stands round them, themselves too. `stamp`: changes when any of that does. */
    show(list: Piece[], all: Piece[], stamp: number) {
      object.visible = list.length > 0; if (!list.length) return;
      const k = `${stamp};${list.map((p) => [p.kind, p.x, p.y, p.z, p.yaw, p.up, p.mat].map((v) => (typeof v === 'number' ? v.toFixed(2) : v)).join()).join(';')}`; if (k === was) return; was = k;
      const kit = new Kit(), by = filed(all); for (const p of list) draw({ shell: kit, trim: kit, glass: new Kit() }, p, by(p, REACH), heightAt, true);
      for (const m of drawn) { object.remove(m); m.geometry.dispose(); }
      const g = kit.geometry(), mesh = new Mesh(g, fill), lines = new LineSegments(new EdgesGeometry(g, 30), ink); mesh.renderOrder = 3; lines.renderOrder = 4; mesh.frustumCulled = lines.frustumCulled = false; drawn = [mesh, lines]; object.add(mesh, lines);
    },
  };
}
/** The snapping grid, chalked on the ground round where the next foundation goes. */
export function createGrid(heightAt: Land['heightAt']) {
  const ink = new LineBasicNodeMaterial({ color: '#efe6d2', transparent: true, opacity: 0.34, depthWrite: false }), g = new BufferGeometry(), object = new LineSegments(g, ink), N = 3, STEPS = 2, at_ = new Float32Array((N * 2 + 2) * 2 * (N * 2 + 1) * STEPS * 6); let was = '';
  g.setAttribute('position', new BufferAttribute(at_, 3)); object.name = 'grid'; object.visible = false; object.frustumCulled = false; object.renderOrder = 2;
  return {
    object,
    show(p: Piece | null) {
      object.visible = !!p; if (!p) return;
      const k = [p.x, p.z, p.yaw].map((v) => v.toFixed(2)).join(); if (k === was) return; was = k; let n = 0;
      const lo = -(N + 0.5) * CELL, long = (N * 2 + 1) * STEPS, put = (u: number, v: number) => { const q = at(p, u, v); at_[n++] = q.x; at_[n++] = heightAt(q.x, q.z) + 0.05; at_[n++] = q.z; };
      for (let i = 0; i <= N * 2 + 1; i++) for (let j = 0; j < long; j++) { const a = lo + i * CELL, b = lo + (j * CELL) / STEPS, c = b + CELL / STEPS; put(a, b); put(a, c); put(b, a); put(c, a); }
      g.getAttribute('position').needsUpdate = true;
    },
  };
}
/** As it is indoors: no moss on it. */
const clean = (g: BufferGeometry) => { const a = g.getAttribute('_layer'); for (let i = 0; i < a.count; i++) a.setW(i, 1); return g; };
/** How deep one is that is not square. */
const DEEP: Partial<Record<Kind, number>> = { post: 0.5, steps: 1 };
/** One of these on its own, for its picture in the build menu. */
export function sample(kind: Kind, mat: number, paint: number, lining: number, material: Material): Group {
  const thin = isWall(kind) || isLow(kind), p: Piece = { kind, mat, paint, lining, x: 0, y: 0, z: 0, yaw: 0, w: kind === 'post' ? 0.5 : CELL, d: thin ? THICK : (DEEP[kind] ?? CELL), up: 0, open: false }, kits = { shell: new Kit(), trim: new Kit(), glass: new Kit() }, g = new Group();
  draw(kits, p, [p], () => (kind === 'foundation' ? -0.4 : kind === 'steps' ? -0.62 : 0)); if (kind === 'door') { const h = holeOf(p)!, k = kits.trim.at(h.from - p.w / 2, 0, -THICK + 0.05); doorOf(p, h.to - h.from, h.y1)(k); }
  for (const n of ['shell', 'trim'] as const) if (kits[n].triangles) g.add(new Mesh(clean(kits[n].geometry()), material));
  return g;
}
/** A piece of what it is made of, held up to look at. */
export function swatch(l: Look, material: Material): Group { const k = new Kit(), g = new Group(); k.top = null; k.face([[-0.6, 0.4, 0], [0.6, 0.4, 0], [0.6, 1.6, 0], [-0.6, 1.6, 0]], l); g.add(new Mesh(clean(k.geometry()), material)); return g; }
