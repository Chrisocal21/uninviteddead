/**
 * Gives the rooms round you their daylight (`daylight.ts` works it out, `land/world/indoors.ts` draws with it): the nearest few, worked out beside the game by `daylightClient.ts` (or here, a bit each frame, where that is not possible),
 * and added up again whenever a door opens, a pane breaks, a board goes up or the sun moves on.
 */
import { SLOTS, type Indoors } from '../land/world/indoors';
import type { Piece } from '../build/pieces';
import { GD, GX, NY, blend, brightAt, openingsOf, spread, type Lit, type Opening } from './daylight';
import type { Helper } from './daylightClient';
import type { Door } from './doors';
import type { Inside } from './inside';
import type { Way } from './ways';

/** How much gets through a pane that has not been cleaned since 2019, a hole with nothing in it, a shut door's gaps, and past the curtains of a home. */
const PANE = 0.72, GAP = 1, SHUT = 0.03, CURTAIN = 0.78;
/** Rooms further off than this keep the light of outdoors (m), how long working it out may take in one frame (ms), and how many are kept worked out. */
const FAR = 62, SPARE = 2.2, KEEP = 40;
/** How much brighter or darker the sun makes one way in before the room is added up again. Less than this nobody sees (under one part in fifty). */
const STEP = 0.04;
type Sun = { x: number; y: number; z: number; /** 0 to 1. */ power: number };

/** What each way in is made of, by where it is. */
export function letsIn(rooms: Inside[], ways: Way[], doors: Door[], pieces: () => Piece[]): (n: number) => number[] {
  const near = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z) < 0.35;
  const made = rooms.map((s) => {
    const own = ways.filter((w) => w.s === s), hung = doors.filter((d) => d.s === s);
    return openingsOf(s).map((o) => { const p = s.at(o.x, o.d), way = own.find((w) => near(p, { x: w.side.a.x + w.side.ux * ((w.hole.from + w.hole.to) / 2), z: w.side.a.z + w.side.uz * ((w.hole.from + w.hole.to) / 2) })), door = o.door ? hung.find((d) => near(p, s.at((d.hole.from + d.hole.to) / 2, d.d))) : undefined; return { o, p, way, door }; });
  });
  const kit = new Map<number, (Piece | undefined)[]>();
  return (n) => {
    const s = rooms[n], cloth = s.plan === 'house' ? CURTAIN : 1;
    if (!ways.some((w) => w.s === s) && !kit.has(n)) { const all = pieces().filter((q) => (q.kind === 'window' || q.kind === 'door') && Math.abs(q.y - s.floor) < 0.3); kit.set(n, made[n].map(({ p }) => all.find((q) => near(p, q)))); }
    return made[n].map(({ o, way, door }, i) => {
      const piece = kit.get(n)?.[i];
      if (piece) return piece.kind === 'door' ? (piece.open || piece.gone ? GAP : SHUT) : (piece.gone ? GAP : PANE) * cloth;
      if (o.door) { const open = door ? door.open || !!door.broken : false, boards = way?.boards ?? 0; return (open ? GAP : SHUT) * (1 - (boards / 3) * 0.94); }
      if (!way) return s.plan === 'store' && o.d === 0 && o.y0 < 1.4 ? 0.12 : PANE * cloth; // the shop's first window was boarded up for good
      return (way.glass ? PANE : GAP) * (1 - (way.boards / 3) * 0.94) * cloth;
    });
  };
}

export function createRoomLight(indoors: Indoors, rooms: Inside[], lets: (n: number) => number[], helper: Helper | null = null) {
  const empty = () => ({ n: -1, through: [] as number[], warm: [] as number[] });
  const lit = new Map<number, Lit>(), used: number[] = [], slots: { n: number; through: number[]; warm: number[] }[] = Array.from({ length: SLOTS }, empty), cells = new Uint8Array(GX * GD * NY * 4);
  const middle = rooms.map((s) => ({ ...s.at(s.W / 2, s.D / 2), r: Math.hypot(s.W, s.D) / 2 })), openings: (Opening & { wx: number; wz: number })[][] = [];
  const looks = (n: number) => (openings[n] ??= openingsOf(rooms[n]).map((o) => { const a = rooms[n].at(o.x, o.d), b = rooms[n].at(o.x + o.nx, o.d + o.nd); return { ...o, wx: b.x - a.x, wz: b.z - a.z }; }));
  let work: { n: number; g?: Generator<void, Lit> } | null = null, wait = 0;
  /** How much brighter each opening is for the sun shining in at it. */
  const shone = (n: number, sun: Sun) => looks(n).map((o) => 2.6 * sun.power * Math.max(0, o.wx * sun.x + o.wz * sun.z) * Math.min(1, Math.max(0, sun.y) * 4 + 0.15));
  const box = (s: Inside) => ({ a: s.front.a, ux: s.front.ux, uz: s.front.uz, W: s.W, D: s.D, floor: s.floor, ceiling: s.ceiling });
  const show = (slot: number, n: number, through: number[], warm: number[]) => { blend(lit.get(n)!, through, warm, cells); indoors.put(slot, box(rooms[n]), cells); slots[slot] = { n, through, warm }; };
  /** Adds up one room, and only one in a frame: a room that is new here or has a door or window that changed, and otherwise the one the sun has moved on from the most. Says whether there was one. */
  const paint = (sun: Sun) => {
    let slot = -1, n = -1, through: number[] = [], warm: number[] = [], most = STEP;
    for (const q of list) {
      if (!lit.has(q)) continue; const has = slots.findIndex((s) => s.n === q), i = has >= 0 ? has : slots.findIndex((s) => s.n < 0); if (i < 0) continue;
      const s = slots[i], t = lets(q), w = shone(q, sun), fresh = has < 0 || s.through.length !== t.length || t.some((v, k) => Math.abs(v - s.through[k]) > 1e-3), by = fresh ? Infinity : w.reduce((m, v, k) => Math.max(m, Math.abs(v - s.warm[k])), 0);
      if (by > most) { slot = i; n = q; through = t; warm = w; most = by; } if (fresh) break;
    }
    if (slot < 0) return false; show(slot, n, through, warm); return true;
  };
  /** Rooms where something was taken out: worked out again, and the old light stays until then. */
  const again = new Set<number>();
  const done = (n: number, l: Lit) => { again.delete(n); for (const s of slots) if (s.n === n) s.through = []; if (!lit.has(n)) used.push(n); lit.set(n, l); while (used.length > KEEP) { const k = used.findIndex((q) => !slots.some((s) => s.n === q)); if (k < 0) break; lit.delete(used.splice(k, 1)[0]); } };
  /** The nearest rooms, the one you are in first. */
  const wanted = (x: number, y: number, z: number) => middle.map((m, n) => { const s = rooms[n], p = s.into(x, z), far = Math.hypot(Math.max(-p.x, p.x - s.W, 0), Math.max(-p.d, p.d - s.D, 0)); return { n, far: far + Math.abs(y - 1.6 - s.floor) * 0.4, flat: far }; }).filter((q) => q.flat < FAR).sort((a, b) => a.far - b.far).slice(0, SLOTS).map((q) => q.n);
  let list: number[] = [];
  /** Something about a door or a window changed: add it up again now. */
  let stale = true;
  return {
    /** `at`: where you look from. */
    update(dt: number, at: { x: number; y: number; z: number }, sun: Sun) {
      wait -= dt;
      if (wait <= 0) { wait = 0.4; list = wanted(at.x, at.y, at.z); slots.forEach((s, i) => { if (s.n >= 0 && !list.includes(s.n)) { indoors.clear(i); slots[i] = empty(); } }); stale = true; }
      if (stale) stale = paint(sun);
      const next = () => list.find((q) => !lit.has(q)) ?? list.find((q) => again.has(q)), finished = (n: number, l: Lit) => { done(n, l); work = null; stale = true; };
      if (helper) {
        const n = work ? undefined : next();
        // an answer that nobody waits for any more is about a room that has changed since
        if (n !== undefined) { const mine = (work = { n }); helper(rooms[n], (l) => { if (!l) helper = null; if (work !== mine) return; if (l) finished(n, l); else work = null; }); }
      } else for (const until = performance.now() + SPARE; performance.now() < until;) { const n = work?.n ?? next(); if (n === undefined) break; work ??= { n }; const r = (work.g ??= spread(rooms[n])).next(); if (r.done) finished(n, r.value); }
      // your eyes open in the dark
      const n = list.find((q) => { const s = rooms[q], p = s.into(at.x, at.z); return p.x > 0 && p.x < s.W && p.d > 0 && p.d < s.D && at.y > s.floor && at.y < s.floor + s.ceiling + 0.2; }), l = n === undefined ? undefined : lit.get(n), p = n === undefined ? null : rooms[n].into(at.x, at.z);
      const goal = l && p ? 1 + 0.55 * (1 - brightAt(rooms[n!], l, p.x, p.d, lets(n!))) : 1; indoors.eyes += (goal - indoors.eyes) * (1 - Math.exp(-dt / 0.7));
    },
    /** A door or a window is not what it was. */
    changed() { stale = true; },
    /** Something that stood in this room is gone, and its shade with it. */
    moved(s: Inside) { const n = rooms.indexOf(s); if (n < 0) return; if (lit.has(n)) again.add(n); if (work?.n === n) work = null; },
    /** All of the nearest at once: while loading. */
    fill(at: { x: number; y: number; z: number }, sun: Sun) { list = wanted(at.x, at.y, at.z); for (const n of list) if (!lit.has(n)) { const g = spread(rooms[n]); for (let r = g.next(); ; r = g.next()) if (r.done) { done(n, r.value); break; } } list.forEach((n, i) => show(i, n, lets(n), shone(n, sun))); wait = 0.4; },
    /** For testing. */
    get now() { return slots.map((s) => s.n); },
  };
}
