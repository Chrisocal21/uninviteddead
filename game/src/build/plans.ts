/** Blueprints: dragging out many pieces at once, what can be built next, and what you know how to build yet. Pure rules, no drawing. */
import { GOALS, type GoalId } from '../life/goals';
import type { Pt } from '../land/valley/types';
import { KINDS, NAMES, STOREY, against, at, costOf, deckOn, eaveOf, edgeOn, into, isDeck, isRoof, isWall, onEdge, postOn, rests, roofOn, skinsOf, type Kind, type Land, type Piece, type Try } from './pieces';
import { BEAMS, COVERS, FLOORS, WALLS } from './skins';
import { plus, type Cost } from './stuff';

type Vec = { x: number; y: number; z: number };
/** The longest row, the most in one go, how many storeys of wall, how many blueprints can wait, and how far off a row is dragged (m). */
export const ROW = 10, MOST = 40, HIGH = 3, WAITING = 160, FAR = 30;
const keep = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v)) + 0;

/** These are put up one at a time. */
const SINGLE = new Set<Kind>(['stairs', 'steps', 'post']);
/** Where your look meets a piece's own plane: along it, across it and up it (m). */
export function sight(p: Piece, eye: Vec, d: Vec): { u: number; v: number; h: number } {
  const o = into(p, eye.x, eye.z), to = into(p, eye.x + d.x, eye.z + d.z), du = to.u - o.u, dv = to.v - o.v, flat = Math.hypot(du, dv) || 1e-6;
  const wall = onEdge(p.kind), level = p.y + (isRoof(p.kind) ? 0.8 : 0); let t = wall ? -o.v / (dv || 1e-9) : (level - eye.y) / (d.y || 1e-9);
  if (!(t > 0) || t * flat > FAR) t = FAR / flat; // past the edge of it, or up at the sky: as far as a row goes
  return { u: o.u + du * t, v: o.v + dv * t, h: eye.y + d.y * t - p.y };
}
/** How many pieces along (`i`) and across, or up for a wall (`j`), a row has grown. `from` is where you looked when it began: a short click is one piece, however far off you look. */
export function stretch(p: Piece, eye: Vec, d: Vec, from = { u: 0, v: 0, h: 0 }): { i: number; j: number } {
  if (SINGLE.has(p.kind)) return { i: 0, j: 0 };
  const { u, v, h } = sight(p, eye, d), i = keep(Math.round((u - from.u) / p.w), -ROW + 1, ROW - 1);
  if (onEdge(p.kind)) return { i, j: !isWall(p.kind) ? 0 : keep(Math.floor(h / STOREY) - Math.max(0, Math.floor(from.h / STOREY)), 0, HIGH - 1) };
  if (isRoof(p.kind)) return { i, j: 0 };
  const most = Math.max(1, Math.floor(MOST / (Math.abs(i) + 1))); return { i, j: keep(Math.round((v - from.v) / p.d), 1 - Math.min(ROW, most), Math.min(ROW, most) - 1) };
}
/** Is there one like it on that spot already? */
const there = (p: Piece, all: Piece[]) => (onEdge(p.kind) ? !!edgeOn(all, p, p.y) : p.kind === 'post' ? !!postOn(all, p, p.y) : isRoof(p.kind) ? !!roofOn(all, p, eaveOf(p)) : isDeck(p.kind) ? !!deckOn(all, p, p.y) || (p.kind === 'floor' && all.some((q) => q.kind === 'stairs' && Math.abs(q.y + STOREY - p.y) < 0.3 && Math.hypot(q.x - p.x, q.z - p.z) < 0.4)) : false);
export const stands = (p: Piece, all: Piece[]) => p.kind === 'foundation' || rests(p, all).length > 0;
/** Every piece of a dragged row, nearest to its start first. Spots that are built on are left out. */
export function row(first: Piece, { i, j }: { i: number; j: number }, all: Piece[], land: Land): Try[] {
  const out: Try[] = [], held = [...all], wall = onEdge(first.kind), steps: [number, number][] = [];
  for (let a = 0; a <= Math.abs(i); a++) for (let b = 0; b <= Math.abs(j); b++) steps.push([a * (Math.sign(i) || 1), b * (Math.sign(j) || 1)]);
  steps.sort((a, b) => Math.abs(a[0]) + Math.abs(a[1]) - Math.abs(b[0]) - Math.abs(b[1]));
  for (const [a, b] of steps.slice(0, MOST)) {
    const piece = { ...first, ...at(first, a * first.w, wall ? 0 : b * first.d), y: first.y + (wall ? b * STOREY : 0) }; if (there(piece, held)) continue;
    const no = against(piece, held, land) ?? (stands(piece, held) ? null : 'Nothing holds it up here'); out.push({ piece, no }); if (!no) held.push(piece);
  }
  return out;
}

/** The ones that still have something under them, built or meant to be. */
export function supported(plans: Piece[], all: Piece[]): Piece[] {
  const up = [...all]; let wait = plans.slice();
  for (let more = true; more;) { more = false; wait = wait.filter((p) => { if (!stands(p, up)) return true; up.push(p); more = true; return false; }); }
  return plans.filter((p) => !wait.includes(p));
}
/** The next one to put up for somebody standing there: from the ground up, and near by. `ok`: nobody is in the way of it, and so on. */
export function nextUp(plans: Piece[], all: Piece[], from: Pt, ok: (p: Piece) => boolean = () => true): Piece | null {
  const far = (p: Piece) => Math.hypot(p.x - from.x, p.z - from.z) + (p.kind === 'foundation' ? 0 : 6);
  return plans.slice().sort((a, b) => far(a) - far(b)).find((p) => stands(p, all) && ok(p)) ?? null;
}
export const total = (list: Piece[]): Cost => list.reduce((n, p) => plus(n, costOf(p.kind, p.mat)), {} as Cost);

/** What you learn to build, and from which goal. Nothing: you know it from the start. In the order of `skins.ts`. */
const FROM_KIND: Partial<Record<Kind, GoalId>> = { stairs: 'build', ridge: 'build' };
const FROM_WALL: (GoalId | null)[] = ['house', null, 'tree', 'house', 'horde2', 'horde3', 'horde1', 'house', 'tree', 'horde2', 'horde1', 'berries', 'horde3', 'horde2', 'house', null], FROM_COVER: (GoalId | null)[] = ['house', 'house', null, 'horde2', 'horde1', 'horde1', 'tree', 'horde2', 'horde2', null];
const FROM_FLOOR: (GoalId | null)[] = [null, 'tree', 'horde1', null, 'house', 'house', 'house', 'house', 'house', 'house', 'berries', 'horde2', 'horde2'], FROM_BEAM: (GoalId | null)[] = [null, 'house', 'house', 'horde1'];
const listOf = (k: Kind) => (isWall(k) || k === 'half' ? FROM_WALL : isRoof(k) ? FROM_COVER : k === 'rail' || k === 'post' ? FROM_BEAM : FROM_FLOOR);
/** Paint, and what the room sees of a wall. */
export const FROM_PAINT: GoalId = 'house';
/** The goal that teaches you this one, or null if you know it. */
export function lockOf(kind: Kind, mat: number, done: ReadonlySet<GoalId>): GoalId | null {
  const need = [FROM_KIND[kind], listOf(kind)[mat]]; return need.find((g) => g && !done.has(g)) ?? null;
}
export const toLearn = (g: GoalId) => `To learn it: ${GOALS[g].title.toLowerCase()}`;
/** What reaching a goal teaches you. */
export function learned(g: GoalId): string[] {
  return [...KINDS.filter((k) => FROM_KIND[k] === g).map((k) => NAMES[k]), ...([[FROM_WALL, WALLS, 'walls'], [FROM_COVER, COVERS, 'roofs'], [FROM_FLOOR, FLOORS, 'floors'], [FROM_BEAM, BEAMS, 'posts and railings']] as const).flatMap(([from, list, what]) => list.filter((_, i) => from[i] === g).map((s) => `${s.name} (${what})`)), ...(g === FROM_PAINT ? ['Paint', 'Wallpaper'] : [])];
}
/** The same in one short line: three names, or how many and what for. */
export function learnedLine(g: GoalId): string {
  const all = learned(g); if (all.length <= 3) return all.join(', ');
  const kinds = [...new Set(all.map((s) => s.match(/\((.+)\)$/)?.[1]).filter((s) => s !== undefined))]; if (all.includes('Paint')) kinds.push('paint');
  const last = kinds.pop(); return `${all.length} things${last ? ` for ${kinds.length ? `${kinds.join(', ')} and ${last}` : last}` : ''}`.replace(' and paint', ', and paint');
}
/** The first one of these you know. */
export const known = (kind: Kind, want: number, done: ReadonlySet<GoalId>) => (!lockOf(kind, want, done) ? want : Math.max(0, skinsOf(kind).findIndex((_, i) => !lockOf(kind, i, done))));
