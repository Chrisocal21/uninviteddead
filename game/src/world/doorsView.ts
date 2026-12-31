/** Draws the doors of the buildings you can go into, and swings them. */
import type { Material } from 'three/webgpu';
import { LEAF, type Door } from './doors';
import { shaded } from './facade';
import { look, yawOf } from './fronts';
import { THICK } from './inside';
import type { Look } from './kit';
import { createLeaves, type Leaf, type Pane } from './leaves';
import type { PlanName } from './plans';

/** How far one swings (radians), and how long that takes (s). */
const WIDE = 1.62, TIME = 0.32;
/** The front door of each, and whether there is glass in it. */
const FRONT: Record<PlanName, [Look, boolean]> = {
  house: [look('door', 0.95), false], store: [look('boards', 0.24, 0.36, 0.28), true], diner: [look('steel', 0.62, 0.6, 0.56, 0.5), true], clinic: [look('steel', 0.7, 0.72, 0.7, 0.5), true], workshop: [look('planks', 0.7, 0.62, 0.52), false],
  hardware: [look('boards', 0.42, 0.15, 0.11), true], sports: [look('panel', 1.1), true], bakery: [look('boards', 0.66, 0.6, 0.46), true], barber: [look('boards', 0.16, 0.24, 0.34), true], theatre: [look('panel', 0.75), true], drugs: [look('boards', 0.26, 0.4, 0.36), true], tavern: [look('panel', 0.7), false], shoes: [look('boards', 0.5, 0.45, 0.36), true],
  thrift: [look('boards', 0.36, 0.42, 0.4), true], bank: [look('panel', 0.9), true], books: [look('boards', 0.2, 0.3, 0.24), true], grocery: [look('steel', 0.6, 0.6, 0.57, 0.45), true], auto: [look('steel', 0.5, 0.52, 0.52, 0.5), true], feed: [look('planks', 1.1, 0.95, 0.8), false], laundry: [look('steel', 0.62, 0.62, 0.58, 0.45), true], florist: [look('boards', 0.62, 0.68, 0.56), true], fire: [look('paint', 0.5, 0.09, 0.06), true],
};
/** And the one at the back. */
const REAR = look('steel', 0.42, 0.43, 0.4, 0.6);
const METAL = look('plain', 0.42, 0.42, 0.4, 0.3), DARK = look('wood', 0.35, 0.32, 0.3);

/** A plain one, with boards across it. `to`: which way it goes from its hinge. */
export const boarded = (wide: number, high: number, to: 1 | -1, paint: Look): Leaf => (k) => {
  k.indoors = true; const w = wide - 0.015, m = (to * wide) / 2, rail = { ...paint, tint: paint.tint!.map((v) => v * 0.8) as [number, number, number] };
  k.box(m, 0.015, 0, w, high - 0.03, LEAF * 0.7, paint);
  for (const y of [0.015, high * 0.46, high - 0.165]) k.box(m, y, 0, w, 0.15, LEAF, rail);
  for (const x of [0.07, wide - 0.07]) k.box(to * x, 0.02, 0, 0.12, high - 0.04, LEAF * 0.98, rail);
  k.box(to * (wide - 0.1), 0.98, 0, 0.05, 0.05, LEAF + 0.12, DARK);
  return null;
};
/** One with four panels set into it, and a knob on both sides. */
export const paneled = (wide: number, high: number, to: 1 | -1, paint: Look): Leaf => (k) => {
  k.indoors = true; const e = shaded(paint, 0.84), st = 0.115, mid = wide / 2, at = (a: number, b: number, y0: number, y1: number, l: Look, t: number) => k.box((to * (a + b)) / 2, y0, 0, b - a, y1 - y0, t, l), rows: [number, number][] = [[0.24, 0.92], [1.06, high - 0.13]];
  at(0.008, st, 0.015, high - 0.015, paint, LEAF); at(wide - st, wide - 0.008, 0.015, high - 0.015, paint, LEAF); at(st, wide - st, 0.015, 0.24, paint, LEAF * 0.98); at(st, wide - st, 0.92, 1.06, paint, LEAF * 0.98); at(st, wide - st, high - 0.13, high - 0.015, paint, LEAF * 0.98); at(mid - 0.05, mid + 0.05, 0.24, high - 0.13, paint, LEAF * 0.96);
  for (const [y0, y1] of rows) for (const [a, b] of [[st, mid - 0.05], [mid + 0.05, wide - st]]) { at(a, b, y0, y1, e, LEAF * 0.4); at(a + 0.05, b - 0.05, y0 + 0.05, y1 - 0.05, paint, LEAF * 0.72); }
  at(wide - 0.085, wide - 0.035, 0.93, 1.07, METAL, LEAF + 0.012); at(wide - 0.08, wide - 0.04, 0.985, 1.025, METAL, LEAF + 0.11);
  return null;
};

/** A shop's: a frame round a tall pane, with a bar to push. */
const glazed = (wide: number, high: number, to: 1 | -1, paint: Look): Leaf => (k): Pane => {
  k.indoors = true; const st = 0.095, e = shaded(paint, 0.86), at = (a: number, b: number, y0: number, y1: number, l: Look, t = LEAF * 0.9) => k.box((to * (a + b)) / 2, y0, 0, b - a, y1 - y0, t, l);
  at(0.008, st, 0.015, high - 0.015, paint); at(wide - st, wide - 0.008, 0.015, high - 0.015, paint); at(st, wide - st, 0.015, 0.27, e); at(st, wide - st, high - 0.13, high - 0.015, e); for (const [a, b, y0, y1] of [[st, st + 0.014, 0.27, high - 0.13], [wide - st - 0.014, wide - st, 0.27, high - 0.13], [st, wide - st, 0.27, 0.284], [st, wide - st, high - 0.144, high - 0.13]]) at(a, b, y0, y1, e, LEAF * 0.5);
  at(st * 0.6, wide - st * 0.6, 1.0, 1.045, METAL, LEAF + 0.075); at(st + 0.06, wide - st - 0.06, 0.03, 0.24, METAL, LEAF + 0.006); at(wide - 0.075, wide - 0.03, 0.88, 1.2, METAL, LEAF + 0.012);
  const mid = (to * wide) / 2, half = wide / 2 - st; return [mid - half, mid + half, 0.27, high - 0.13];
};

export function createDoors(all: Door[], material: Material) {
  const { object, fill, put, hide } = createLeaves(material), made: Leaf[] = []; object.name = 'doors';
  const hung = all.map((o) => {
    const { s, hole, d, out } = o, wide = (hole.to - hole.from) / (o.hinge === 'both' ? 2 : 1), inner = d - out * (THICK - LEAF / 2);
    const parts = (o.hinge === 'both' ? (['from', 'to'] as const) : [o.hinge]).map((side) => {
      const p = s.at(hole[side], inner), to = side === 'from' ? 1 : -1, yaw = yawOf(s.outer[0].side), [paint, glass] = FRONT[s.plan];
      made.push(out < 0 ? (glass ? glazed : boarded)(wide, hole.y1, to, paint) : boarded(wide, hole.y1, to, s.plan === 'house' ? FRONT.house[0] : REAR)); return { i: made.length - 1, p, yaw, to, turn: -out * to };
    });
    return { o, parts, now: -1, wear: 0, jolt: 0, gone: false };
  });
  fill(made);
  return {
    object,
    /** How beaten up it is, 0 to 1: it hangs crooked and gives at the latch. `hit`: it was struck just now. */
    wear(o: Door, share: number, hit = false) { const h = hung.find((k) => k.o === o); if (!h) return; h.wear = share; if (hit) h.jolt = 1; else h.now = -1; },
    update(dt: number) {
      for (const h of hung) {
        const gone = !!h.o.broken; if (gone !== h.gone) { h.gone = gone; h.now = -1; } if (gone) { if (h.now < 0) for (const { i } of h.parts) hide(i); h.now = 0; continue; }
        const goal = h.o.open ? 1 : 0, was = h.now, shut = h.jolt > 0 || was < 0; h.jolt = Math.max(0, h.jolt - dt / 0.4);
        h.now = was < 0 ? goal : goal > was ? Math.min(goal, was + dt / TIME) : Math.max(goal, was - dt / TIME);
        if (h.now === was && !shut) continue; const e = h.now * h.now * (3 - 2 * h.now), give = (1 - e) * (0.035 * h.wear + 0.05 * h.jolt * h.jolt * Math.abs(Math.cos((1 - h.jolt) * 14)));
        for (const { i, p, yaw, turn, to } of h.parts) put(i, p.x, h.o.s.floor, p.z, yaw + turn * (WIDE * e + give), -to * 0.022 * h.wear * (1 - e));
      }
    },
  };
}
