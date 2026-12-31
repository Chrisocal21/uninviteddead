/** The ways into the buildings you can go into: their doors and windows, what keeps them shut, and what the dead do about it. Pure rules, no drawing. */
import type { Solid } from '../gun/cast';
import type { Pt } from '../land/valley/types';
import { comesOff, might, weak } from '../life/boards';
import type { Years } from './age';
import { lost } from './broken';
import type { Door } from './doors';
import { THICK, type Hole, type Inside } from './inside';
import { along, type Side } from './plots';

export type Way = {
  /** Named by where it is, so a save still fits when more buildings open. */ key: string; s: Inside; /** Its wall, seen from outside. */ side: Side; hole: Hole;
  /** The door in it, or null for a window. */ door: Door | null; /** A window that still has its glass. */ glass: boolean;
  boards: number; /** What has been knocked off the outermost thing in the way. */ hurt: number; /** How long the boards have been out there (days): `life/boards.ts`. */ old: number;
};
/** A way in as the dead see it: into one of the town's buildings, or into something built of the kit. */
export type Breach = Pick<Way, 'key' | 'side' | 'hole' | 'glass' | 'boards' | 'hurt'> & { old?: number;
  s: { floor: number }; door: { open: boolean; broken?: boolean } | null;
  /** The piece it is, null for a gap; not there at all in the town's own. */ piece?: object | null; /** What it takes in all. */ most?: number;
  /** They climb it when it is open, rather than walk. */ climb?: boolean; /** It lets nobody through while it stands. */ shut?: boolean;
};
/** What is kept in a save. */
export type KeptWay = { boards: number; hurt: number; glass: boolean; broken: boolean; /** Not there in saves from before boards got old: they count as new. */ old?: number };
/** How many boards fit, how much a door and a board can take, how hard and how often one of the dead hits (s). One of them needs 20 s for a door and 12 for a board. */
export const FULL = 3, DOOR = 100, BOARD = 60, BLOW = 5.75, BEAT = 1.15;
/** A window with its sill higher than this is no way in (m). How long climbing through a lower one takes them (s). */
const HIGH = 1.4;
export const CLIMB = 2.6;
/** What it takes: a board, a new door, mending what is there, and making all the old boards of one door or window good again. */
export const COST = { board: { plank: 1, nails: 2 }, door: { plank: 2, nails: 4 }, mend: { plank: 0, nails: 1 }, patch: { plank: 1, nails: 3 } } as const;
export type Job = keyof typeof COST;
/** How far off you can work on one, and how far off banging and hammering are heard (m). */
const REACH = 2; export const BANG = 40, HAMMER = 30;
/** The most of them at one shut way in. At an open one they wait their turn. */
export const EACH = 2;

const mid = (w: Breach) => (w.hole.from + w.hole.to) / 2;
/** Where a window is, and how high its sill: what the years go by (`broken.ts`). */
export const midOf = (w: Breach): [x: number, z: number, y: number] => { const p = along(w.side, mid(w)); return [p.x, p.z, w.hole.y0]; };
/**
 * Every door, and every window low enough to climb through. `years`: how old each of the buildings is, and what it tells: about every third window is broken, and none in one that was looked after (`broken.ts`).
 * Where nobody says, two windows in each lost their glass long ago. What a save knows of a window (`kept`) comes before all of that.
 */
export function waysOf(insides: Inside[], doors: Door[], kept: Record<string, KeptWay> = {}, years: readonly (Years | undefined)[] = []): Way[] {
  return insides.flatMap((s, nth) => {
    const own = doors.filter((o) => o.s === s), out: Way[] = [];
    s.outer.forEach(({ side, windows, doors: holes }, n) => {
      const add = (hole: Hole, door: Door | null) => { const p = along(side, (hole.from + hole.to) / 2); out.push({ key: `${p.x.toFixed(1)},${p.z.toFixed(1)}`, s, side, hole, door, glass: !door, boards: 0, hurt: 0, old: 0 }); };
      for (const h of holes) add(h, own[n === 0 ? 0 : 1]);
      windows.forEach((h, i) => { if (h.y0 <= HIGH && !(s.plan === 'store' && n === 0 && i === 0)) add(h, null); }); // the shop's first window was boarded up for good
    });
    const panes = out.filter((w) => !w.door), first = Math.abs(Math.round(s.front.a.x * 7 + s.front.a.z * 13));
    if (years[nth]) for (const w of panes) w.glass = !lost(years[nth], ...midOf(w)); else for (let k = 0; k < Math.min(2, panes.length); k++) panes[(first + k * 2) % panes.length].glass = false;
    for (const w of out) { const was = kept[w.key]; if (!was) continue; w.boards = was.boards; w.hurt = was.hurt; w.old = (was.boards && was.old) || 0; if (w.door) { if (was.broken) w.door.broken = w.door.open = true; } else w.glass = was.glass; }
    return out;
  });
}
export const keepWays = (all: Way[]): Record<string, KeptWay> => Object.fromEntries(all.map((w) => [w.key, { boards: w.boards, hurt: w.hurt, glass: w.glass, broken: !!w.door?.broken, ...(w.boards && w.old ? { old: Math.round(w.old * 100) / 100 } : {}) }]));

/** Nothing in it at all. */
export const gapes = (w: Breach) => !w.shut && !w.boards && (w.door ? w.door.open : !w.glass);
/** How much one of its boards can take: less when they are old. */
export const tough = (w: { old?: number }) => BOARD * might(w.old ?? 0);
/** How much it can still take. */
export const holds = (w: Breach) => (w.piece !== undefined ? (w.glass ? 1 : 0) + (w.glass && !w.shut ? 0 : (w.most ?? 0) - w.hurt) : w.door && !w.door.open ? DOOR - w.hurt + w.boards * tough(w) : (w.glass ? 1 : 0) + (w.boards ? Math.max(1, tough(w) - w.hurt) + (w.boards - 1) * tough(w) : 0));
/** One blow from outside: the door or the glass goes first, then the boards. What gave way, if anything did. */
export function bang(w: Way, by = BLOW): 'door' | 'glass' | 'board' | null {
  if (gapes(w)) return null;
  if (w.glass) { w.glass = false; return 'glass'; }
  w.hurt += by;
  if (w.door && !w.door.open) { if (w.hurt < DOOR) return null; w.hurt = 0; w.door.open = w.door.broken = true; return 'door'; }
  if (w.hurt < tough(w)) return null;
  off(w); return 'board';
}
const off = (w: Way) => { w.hurt = 0; w.boards--; if (!w.boards) w.old = 0; };
/** What there is to do to it with a hammer, the first thing first. An open door has to be shut before anything else. */
export const jobsOf = (w: Way): Job[] => [...(weak(w) ? ['patch' as const] : []), ...(w.hurt > 0 ? ['mend' as const] : w.door?.broken && !w.boards ? ['door' as const] : w.boards < FULL && !(w.door && w.door.open && !w.door.broken) ? ['board' as const] : [])];
export const jobOf = (w: Way): Job | null => jobsOf(w)[0] ?? null;
export function work(w: Way, job: Job) { if (job === 'mend') w.hurt = 0; else if (job === 'patch') w.old = w.hurt = 0; else if (job === 'door') { w.door!.broken = false; w.door!.open = false; } else if (w.boards < FULL) { w.old = (w.old * w.boards) / (w.boards + 1); w.boards++; } }
/** What was knocked off a door that is shut stays knocked off when a board behind it goes. */
const doors = (w: Way) => (w.door && !w.door.open ? w.hurt : 0);
/** What you get for the last board: ask before you take it off. */
export const refund = (w: Way) => comesOff(w.old, (w.hurt - doors(w)) / BOARD);
/** Takes the last board off again. */
export const pry = (w: Way) => { if (!w.boards) return false; const hurt = doors(w); off(w); w.hurt = hurt; return true; };

/** Which third of the opening each board covers: low, high, then the gap at your eyes. */
const THIRDS = [0, 2, 1];
export const boardsOf = (w: Way): [number, number][] => { const { y0, y1 } = w.hole, h = (y1 - y0) / FULL; return THIRDS.slice(0, w.boards).map((k) => [y0 + k * h, y0 + (k + 1) * h]); };
/** The boards, to bump into, look at and shoot at. They are on the inside. */
export const solidsOf = (w: Way): Solid[] => { const { from, to } = w.hole, a = -THICK, b = -THICK - 0.05, points = [along(w.side, from, a), along(w.side, to, a), along(w.side, to, b), along(w.side, from, b)]; return boardsOf(w).map(([y0, y1]) => ({ points, y0: w.s.floor + y0, y1: w.s.floor + y1, wood: true })); };

type Vec = { x: number; y: number; z: number };
/** How far along this look it goes through the opening, or Infinity. `d` is one metre long. */
export function meets(w: Way, eye: Vec, d: Vec, spare = 0): number {
  const { side, hole, s } = w, nx = -side.uz, nz = side.ux, over = d.x * nx + d.z * nz; if (Math.abs(over) < 1e-6) return Infinity;
  const off = (eye.x - side.a.x) * nx + (eye.z - side.a.z) * nz, t = (-THICK / 2 - off) / over; if (t < 0) return Infinity;
  const x = (eye.x + d.x * t - side.a.x) * side.ux + (eye.z + d.z * t - side.a.z) * side.uz, y = eye.y + d.y * t - s.floor;
  return x > hole.from - spare && x < hole.to + spare && y > hole.y0 - spare && y < hole.y1 + spare ? t : Infinity;
}
/** The one you are looking at from near enough. */
export function wayBy(all: Way[], eye: Vec, d: Vec): Way | null { let best: Way | null = null, least = REACH; for (const w of all) { const t = meets(w, eye, d, 0.1); if (t < least) { least = t; best = w; } } return best; }
/** Where to stand at it, outside or in. */
export const stand = (w: Breach, out: boolean): Pt => along(w.side, mid(w), out ? 0.55 : -THICK - 0.55);
/** The building somebody is in, not just at. */
export const housed = (insides: Inside[], p: Vec): Inside | null => insides.find((s) => { if (p.y < s.floor - 0.8 || p.y > s.floor + s.ceiling) return false; const { x, d } = s.into(p.x, p.z); return x > 0.02 && x < s.W - 0.02 && d > 0.02 && d < s.D - 0.02; }) ?? null;

/** Which one of the dead goes for: an open way before anything else, or else whatever gives first, the walk counted. `at`: how many are at it already, or Infinity if it cannot get there. */
export function weakest<T extends Breach>(ways: T[], from: Pt, at: (w: T) => number, out = true): T | null { return choose(ways.map((way) => ({ way, out, more: 0 })), from, at)?.way ?? null; }
export function choose<T extends Breach>(ways: { way: T; out: boolean; more: number }[], from: Pt, at: (w: T) => number): { way: T; out: boolean; more: number } | null {
  let best: { way: T; out: boolean; more: number } | null = null, least = Infinity;
  for (const c of ways) {
    const { way: w, out, more } = c, n = at(w), open = gapes(w); if (n === Infinity || (n >= EACH && !open)) continue;
    const p = stand(w, out), cost = more + (open ? Math.max(0, n + 1 - EACH) * CLIMB : 1000 + (holds(w) / BLOW) * BEAT) + Math.hypot(p.x - from.x, p.z - from.z) / 1.7;
    if (cost < least) { least = cost; best = c; }
  }
  return best;
}
/** Where to walk next to get round a building to a spot outside it. */
export function round(s: Inside, from: Pt, to: Pt): Pt {
  const a = s.into(from.x, from.z), b = s.into(to.x, to.z), M = 0.9, m = 0.3;
  const crosses = (p: typeof a, q: typeof a) => { let t0 = 0, t1 = 1; for (const [o, v, lo, hi] of [[p.x, q.x - p.x, -m, s.W + m], [p.d, q.d - p.d, -m, s.D + m]]) { if (Math.abs(v) < 1e-9) { if (o <= lo || o >= hi) return false; continue; } const u = (lo - o) / v, w = (hi - o) / v; t0 = Math.max(t0, Math.min(u, w)); t1 = Math.min(t1, Math.max(u, w)); } return t1 - t0 > 1e-6; };
  if (!crosses(a, b)) return to;
  const corners = [{ x: -M, d: -M }, { x: s.W + M, d: -M }, { x: s.W + M, d: s.D + M }, { x: -M, d: s.D + M }], far = (p: typeof a, q: typeof a) => Math.hypot(p.x - q.x, p.d - q.d);
  const rest = (p: typeof a, left: number): number => (!crosses(p, b) ? far(p, b) : left ? Math.min(...corners.filter((c) => far(c, p) > 0.1 && !crosses(p, c)).map((c) => far(p, c) + rest(c, left - 1))) : Infinity);
  let best = to, least = Infinity;
  for (const c of corners) { if (far(a, c) < 0.4 || crosses(a, c)) continue; const L = far(a, c) + rest(c, 2); if (L < least) { least = L; best = s.at(c.x, c.d); } }
  return best;
}

/** How likely they wake you (0 to 1). `ways`: of the house you sleep in, or null out in the open. Every night is a little worse. */
export function risk(ways: Way[] | null, night: number, /** Cans on a string round your bedroll. */ cans = false, /** What lies between the open and the room you built yourself, if you are in one. */ room: 'door' | 'open' | 'glass' | 'shut' | null = null): number {
  const worse = 0.04 * Math.max(0, night - 1);
  if (room === 'door') return 1;
  if (room === 'glass' || room === 'shut') return Math.min(0.95, (room === 'glass' ? 0.2 : 0.08) + worse);
  if (!ways) return Math.min(0.95, (cans ? 0.35 : 0.5) + worse);
  if (ways.some((w) => w.door && gapes(w))) return 1;
  const base = ways.every((w) => w.boards) ? 0.05 : !ways.some(gapes) && ways.every((w) => !w.door || w.boards) ? 0.2 : 0.5;
  return Math.min(0.95, base + worse);
}
/** Is one of the dead `d` m off too close to lie down? One who is after you counts from further off, and one who only wanders by counts for less when you are behind shut doors. */
export const tooClose = (d: number, after: boolean, shut: boolean) => d < (after ? 45 : shut ? 9 : 22);
/** What to say about the place you are about to sleep in. */
export const safety = (r: number) => (r >= 1 ? 'A door is open' : r >= 0.5 ? 'Not safe' : r >= 0.2 ? 'Fairly safe' : 'Safe');
