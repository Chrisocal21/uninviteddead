/** What you do with furniture: choose it, put it down, move it with all that is in it and on it, and take it apart. The rules are in `furnish.ts`. */
import type { Material, Object3D, Vector3 } from 'three/webgpu';
import type { Vec } from '../gun/cast';
import { LAMPS, type LampLight } from '../land/world/indoors';
import type { Pt } from '../land/valley/types';
import type { Shapes } from '../world/things';
import { MOST, REACH, furn, lightAt, pointedAt, settled, shining, spotAt, spotFor, thingOf, type Around, type FurnId, type Placed, type Spot } from './furnish';
import { createFurnishView } from './furnishView';
import { GLOW, createLampView } from './lampView';
import { told, type Cost } from './stuff';
import { tended } from '../world/placed';

/** Something you did, taken back and done again. Why not, or null. */
export type Step = { back(): string | null; again(): string | null };
export type PlacerTold = {
  around: Around; me(): { x: number; y: number; z: number };
  /** Takes it out of your stores. False: there is not enough. */ pay(c: Cost): boolean; /** Into your pack. Why not, or null. */ keep(c: Cost): string | null; free(): boolean; /** Why you cannot build at all, or null. */ handless(c: Cost): string | null;
  say(text: string): void; /** It is up, or in parts again. */ knock(up: boolean): void; /** It is set down. */ set(): void; step(s: Step): void;
  /** What stands where has changed: these came, went or moved. */ changed(near: { x: number; z: number }[]): void; /** A fire, to burn in a stove, and what the clock says. */ flames(): Object3D; hours(): number;
  /** Your generator, while it runs. */ power(): Pt | null; /** What your lamps throw on the walls round them, every frame. */ lamps(list: LampLight[]): void; /** How far your eyes have opened. */ exposure(): number;
};
/** How bright a lamp of 1 is. */
const BRIGHT = 2.6;
/** Something small that stands on what you move: where, from its middle. */
type Rider = { p: Placed; u: number; v: number; h: number; turn: number };

export function createPlacer(all: Placed[], material: Material, shapes: Shapes, o: PlacerTold) {
  const under = (p: Placed) => Number.isFinite(o.around.over(p.x, p.z, p.y - (furn(p.id).fit === 'ceiling' ? 1.9 : 0))), covered = new WeakMap<Placed, boolean>(), view = createFurnishView(material, shapes, (p) => { const yes = under(p); covered.set(p, yes); return yes; }, o.flames), bulbs = createLampView(); view.object.add(bulbs.object); let burnt = 0;
  let id: FurnId | null = null, turn = 0, now: Spot | null = null, target: Placed | null = null, moving: { p: Placed; was: Spot; riders: Rider[] } | null = null, idle = false;
  const put_ = (list: Placed[], where: { x: number; z: number }[] = list) => { view.show(all, where); o.changed(where); };
  const add = (list: Placed[]) => { all.push(...list); put_(list); }, drop = (list: Placed[], also: Placed[] = []) => { all.splice(0, all.length, ...all.filter((q) => !list.includes(q))); put_(list, [...list, ...also]); };
  /** What stands on it. */
  const ridersOf = (p: Placed): Rider[] => { const q = furn(p.id); if (!q.tops) return []; const c = Math.cos(p.yaw), s = Math.sin(p.yaw); return all.flatMap((r) => { if (r === p || furn(r.id).fit !== 'small') return []; const dx = r.x - p.x, dz = r.z - p.z, u = dx * c - dz * s, v = dx * s + dz * c, h = r.y - p.y; return u > q.x0 && u < q.x1 && v > q.z0 && v < q.z1 && q.tops!.some((y) => Math.abs(y - h) < 0.04) ? [{ p: r, u, v, h, turn: r.yaw - p.yaw }] : []; }); };
  const ride = (p: Placed, riders: Rider[]) => { for (const r of riders) { const at = spotAt(p, r.u, r.v); Object.assign(r.p, { x: at.x, y: p.y + r.h, z: at.z, yaw: p.yaw + r.turn }); } };
  /** Down onto whatever is under them now. */
  const land = (list: Placed[]) => { for (const p of list) p.y = Math.max(o.around.floor(p.x, p.z, p.y + 0.05), ...all.filter((q) => q !== p && !list.includes(q)).flatMap((q) => ridersOn(q, p))); };
  const ridersOn = (q: Placed, p: Placed) => { const f = furn(q.id), dx = p.x - q.x, dz = p.z - q.z, c = Math.cos(q.yaw), s = Math.sin(q.yaw), u = dx * c - dz * s, v = dx * s + dz * c; return u > f.x0 && u < f.x1 && v > f.z0 && v < f.z1 ? (f.tops ?? []).map((y) => q.y + y).filter((y) => y < p.y + 0.05) : []; };
  /** In parts again. Why not, or null. */
  const undo = (p: Placed): string | null => {
    if (!all.includes(p)) return 'It is gone'; if (p.pack?.stacks.length) return 'Empty it first'; if (p.soil?.crop) return 'Something grows in it. Pull it up first'; const no = o.free() ? null : o.keep(furn(p.id).back ?? furn(p.id).cost); if (no) return no;
    const riders = ridersOf(p).map((r) => r.p); drop([p]); if (riders.length) { land(riders); put_(riders); } return null;
  };
  const redo = (p: Placed): string | null => { if (all.length >= MOST) return `There are ${MOST} things in this town already`; const { cost } = furn(p.id); if (!o.free() && !o.pay(cost)) return `It takes ${told(cost)}`; add([p]); return null; };
  const apart = (p: Placed): string | null => { const no = undo(p); if (no) return no; target = null; o.knock(false); o.step({ back: () => redo(p), again: () => undo(p) }); return null; };
  const place = (p: Placed, s: Omit<Spot, 'no'>, riders: Rider[]) => { const from = { x: p.x, z: p.z }; Object.assign(p, { x: s.x, y: s.y, z: s.z, yaw: s.yaw }); ride(p, riders); put_([p, ...riders.map((r) => r.p)], [from, p]); };
  const cancel = () => { const m = moving; if (!m) return false; moving = null; id = null; now = null; idle = true; all.push(m.p, ...m.riders.map((r) => r.p)); put_([m.p]); return true; };
  return {
    object: view.object, ghost: view.ghost, all, get id() { return id; }, get now() { return now; }, get target() { return target; }, get moving() { return moving?.p ?? null; }, /** Nothing in your hands: you look round at what stands there. */ get idle() { return idle; }, cancel,
    /** This one stands there from now on, made somewhere else than in the build menu. */
    stand(p: Placed) { add([p]); },
    /** This one is gone, whole or in parts. */
    away(p: Placed) { if (target === p) target = null; drop([p]); },
    choose(to: FurnId | null) { cancel(); if (id !== to) turn = 0; id = to; now = null; idle = false; if (!to) view.hold(null, null); },
    turn(way: number) { turn = (turn + way + 240) % 24; },
    /** Puts down what is in your hands, or picks up what you look at. */
    put() {
      if (!id) return void this.lift(); if (!now) return o.say({ wall: 'Look at a wall', ceiling: 'Look at the ceiling', floor: 'Look at the floor', small: 'Look at the floor or at a table' }[furn(id).fit]); if (now.no) return o.say(now.no); const s = { ...now };
      if (moving) {
        const { p, was, riders } = moving; moving = null; id = null; now = null; idle = true; all.push(p, ...riders.map((r) => r.p)); place(p, s, riders); o.set();
        const go = (to: Omit<Spot, 'no'>) => () => { if (!all.includes(p)) return 'It is gone'; const on = ridersOf(p); place(p, to, on); return null; }; return o.step({ back: go(was), again: go(s) });
      }
      const no = o.free() ? null : o.handless(furn(id).cost); if (no) return o.say(no); const p = thingOf(id, s), why = redo(p); if (why) return o.say(why);
      if (furn(id).cost.nails) o.knock(true); else o.set(); now = null; o.step({ back: () => undo(p), again: () => redo(p) });
    },
    /** Takes apart the one you look at, or puts back the one you were moving. */
    down(): boolean { if (cancel()) return true; const p = target; if (!p) { if (id) { id = null; now = null; idle = true; view.hold(null, null); } return idle; } const no = apart(p); if (no) o.say(no === 'Empty it first' ? 'There are things in it. Empty it first, or move it as it is' : no); return true; }, apart,
    /** Picks up the one you look at, with what is in it and on it. */
    lift(): boolean { if (moving) return cancel(); const p = target; if (!p) return false; const riders = ridersOf(p), gone = [p, ...riders.map((r) => r.p)]; moving = { p, was: { x: p.x, y: p.y, z: p.z, yaw: p.yaw, no: null }, riders }; id = p.id; turn = 0; now = null; target = null; idle = false; drop(gone); o.set(); return true; },
    /** `free`: nothing is in the way of looking at one. `far`: how far off the first wall is. */
    update(eye: Vec, d: Vec, loose: boolean, far: number) { const seen = pointedAt(all, eye, d, REACH); target = !moving && seen && seen.t < far + 0.12 ? seen.p : null; now = id ? spotFor(id, eye, d, turn, loose, o.around, all, o.me()) : null; view.hold(id, now, moving?.riders.map((r) => ({ id: r.p.id, x: r.u, y: r.h, z: r.v, yaw: r.turn }))); },
    rest() { now = target = null; view.hold(null, null); }, near(at: Vector3) {
      view.update(at, o.hours()); const lit = shining(all, at, o.power()); if (!lit.length && !burnt) return; burnt = lit.length; const t = performance.now() / 1000;
      const now_ = lit.map((p, i) => { const lamp = furn(p.id).lamp!; return { id: p.id, lamp, at: lightAt(p), power: lamp.tint === 'flame' ? 1 + 0.05 * Math.sin(t * 11 + i * 2) + 0.04 * Math.sin(t * 23.7 + i) : 1 }; });
      bulbs.show(now_.map((l) => ({ ...l.at, size: l.lamp.size, tint: l.lamp.tint, power: l.power })), at, o.exposure());
      o.lamps(now_.filter((l) => l.id !== 'lamp_post').slice(0, LAMPS).map((l) => { const k = l.lamp.bright * BRIGHT * l.power, [r, g, b] = GLOW[l.lamp.tint]; return { ...l.at, far: l.lamp.far, color: [r * k, g * k, b * k] as const }; }));
    },
    /** Walls or floors came or went near these. What hung on them is in parts, and the rest stands on what is there now. */
    settle(near: { x: number; z: number }[]): { falls: Placed[] } {
      const by = all.filter((p) => near.some((q) => Math.hypot(q.x - p.x, q.z - p.z) < 4.5)), falls = by.filter((p) => settled(p, o.around) === 'falls'); if (falls.length) all.splice(0, all.length, ...all.filter((q) => !falls.includes(q)));
      const moved = by.filter((p) => { if (falls.includes(p)) return false; const { fit } = furn(p.id); if (fit !== 'floor') return false; const y = o.around.floor(p.x, p.z, p.y + 0.5); if (Math.abs(y - p.y) < 0.004) return false; const on = ridersOf(p); p.y = y; ride(p, on); return true; });
      const other = by.filter((p) => !falls.includes(p) && covered.get(p) !== undefined && covered.get(p) !== under(p)), again = [...falls, ...moved, ...other]; if (again.length) view.show(all, again); return { falls };
    },
    /** What came, went or changed in the other player's game. Null: it is gone. Nobody pays or gets anything for it here. */
    heard(news: readonly { key: string; to: Placed | null }[], name: (p: Placed) => string, /** It is not their game: what is in a box comes as what they moved (`world/stores.ts`). */ bare = false) {
      const by = new Map(all.map((p) => [name(p), p])), gone: Placed[] = [], come: Placed[] = [], again: Placed[] = [];
      for (const { key, to } of news) { const p = by.get(key); if (!to) { if (p) gone.push(p); } else if (p) { if (!bare && p.pack && to.pack) p.pack.stacks.splice(0, Infinity, ...to.pack.stacks); const lit = p.off !== to.off || p.until !== to.until || p.label !== to.label; Object.assign(p, { y: to.y }, to.label !== undefined ? { label: to.label } : {}, to.until !== undefined ? { until: to.until } : {}); if (to.off) p.off = true; else delete p.off; if (to.shut) p.shut = true; else delete p.shut; if (to.trap) p.trap = to.trap; for (const k of ['rain', 'tight', 'dry', 'wax'] as const) if (to[k] === undefined) delete p[k]; else Object.assign(p, { [k]: to[k] }); if (p.soil && to.soil) tended(p.soil, to.soil); if (lit) again.push(p); } else if (all.length + come.length < MOST) come.push(to); }
      if (target && gone.includes(target)) target = null; if (gone.length) all.splice(0, all.length, ...all.filter((q) => !gone.includes(q))); all.push(...come); const list = [...gone, ...come, ...again]; if (list.length) put_(list); return { gone, come };
    },
    /** All of it, once the world round it is there. */ redraw: () => view.show(all), warm(yes: boolean, at: { x: number; y: number; z: number }) { view.hold(yes ? 'crate' : null, yes ? { ...at, yaw: 0, no: 'x' } : null); bulbs.show(yes ? [{ ...at, size: 0.05, tint: 'bulb', power: 1 }] : [], at, 1); },
  };
}
export type Placer = ReturnType<typeof createPlacer>;
