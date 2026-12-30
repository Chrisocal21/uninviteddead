/** What dresses the rooms you can go into: which things lie on what, and what hangs where. Pure rules, no drawing. What stands on the floor is laid out in `plans.ts`, so nobody walks through it. */
import { FACING as TURNED, facing } from './furniture';
import { isWall, type Block, type Inside } from './inside';
import type { Decor } from './lay';
import { sizeOf, type ThingName } from './things';

/** The first wall across the building, from floor to ceiling, in its pieces from left to right. */
export function partition(s: Inside): Block[] {
  const all = s.blocks.filter((b) => b.what === 'inner' && b.y0 === 0 && b.d1 - b.d0 < 0.2), first = Math.min(...all.map((b) => b.d0));
  return all.filter((b) => b.d0 === first).sort((a, b) => a.x0 - b.x0);
}

/** What this lies on, if it lies on something that stands on the floor: it goes when that goes. */
export const restsOn = (s: Inside, t: Decor): Block | null => (!t.thing || t.hangs || t.flat || t.y < 0.15 ? null : s.blocks.find((b) => !isWall(b) && b.y1 > t.y - 0.05 && b.y0 < t.y - 0.05 && t.x > b.x0 - 0.04 && t.x < b.x1 + 0.04 && t.d > b.d0 - 0.04 && t.d < b.d1 + 0.04) ?? null);

export function dress(s: Inside): Decor[] {
  const out: Decor[] = [...(s.decor ?? [])], seed = Math.abs(Math.round(s.front.a.x * 7 + s.front.a.z * 13)), pick = <V,>(l: readonly V[], n = 0) => l[(seed + n) % l.length];
  /** On top of `b`: `u` along it (0 to 1), in the middle from front to back unless told (`v`: 0 at its back). */
  const on = (b: Block, thing: ThingName, u: number, turn = 0, size = 1, v = 0.5) => {
    const deep = b.d1 - b.d0 > b.x1 - b.x0, yaw = facing(b), back = yaw === TURNED['d+'] || yaw === TURNED['x+'], k = back ? v : 1 - v, at = (a: number, c: number, q: number) => a + (c - a) * q;
    out.push({ thing, x: deep ? at(b.x0, b.x1, k) : at(b.x0, b.x1, u), d: deep ? at(b.d0, b.d1, u) : at(b.d0, b.d1, k), y: b.y1, yaw: yaw + turn, size });
  };
  /** On the wall behind `b`, its middle this high. */
  const above = (b: Block, thing: ThingName, y: number, size = 1) => { const m = { x: (b.x0 + b.x1) / 2, d: (b.d0 + b.d1) / 2 }, to = b.to; if (to) out.push({ thing, x: to === 'x+' ? b.x0 : to === 'x-' ? b.x1 : m.x, d: to === 'd+' ? b.d0 : to === 'd-' ? b.d1 : m.d, y, yaw: TURNED[to], flat: true, size }); };
  const walled = (b: Block) => { const to = b.to; return !!to && s.blocks.some((w) => (w.what === 'wall' || w.what === 'inner') && w.y0 < 1.3 && w.y1 > 1.9 && (to[0] === 'x' ? w.d0 < (b.d0 + b.d1) / 2 - 0.3 && w.d1 > (b.d0 + b.d1) / 2 + 0.3 && Math.abs(to === 'x+' ? w.x1 - b.x0 : w.x0 - b.x1) < 0.03 : w.x0 < (b.x0 + b.x1) / 2 - 0.3 && w.x1 > (b.x0 + b.x1) / 2 + 0.3 && Math.abs(to === 'd+' ? w.d1 - b.d0 : w.d0 - b.d1) < 0.03)); };
  const home = s.plan === 'house', old = home || !s.decor?.length;
  for (const b of old ? s.blocks : []) {
    if (b.what === 'dresser') { on(b, pick(['boombox', 'desk_lamp', 'oil_lamp']), 0.28, 0, 0.75); on(b, pick(['mantel_clock', 'frame', 'basket'], 1), 0.74, 0.2, 0.8, 0.35); if (walled(b)) above(b, 'mirror', 1.62, 1.1); }
    else if (b.what === 'desk') { on(b, 'desk_lamp', 0.86, 0.3, 0.6); if (home) on(b, 'books_row', 0.25, 0.1); }
    else if (b.what === 'bench' && b.y1 > 0.8) { on(b, 'toolbox', 0.3, 0.2); if (s.plan === 'workshop') on(b, 'vice', 0.92, 0, 1, 0.72); }
    else if (b.what === 'counter' && s.plan === 'diner' && b.spot === 'till') { on(b, 'boombox', 0.12, Math.PI, 0.75); on(b, 'register', 0.86, 0, 0.8); }
    else if (b.what === 'counter' && b.spot === 'till') on(b, 'register', 0.3, 0, 0.8);
    else if (b.what === 'counter' && home) { on(b, 'pot', 0.86, 0.4); on(b, pick(['microwave', 'basket', 'tin_milk'], 2), 0.13, 0.08, 0.85, 0.4); }
    else if (b.what === 'table' && home && b.y1 < 0.6) on(b, pick(['basket', 'books_row', 'mantel_clock'], 3), 0.5, 0.35, 0.8);
    else if (b.what === 'nightstand') on(b, pick(['oil_lamp', 'desk_lamp'], Math.round(b.d0)), 0.5, 0.2, 0.55);
    else if (b.what === 'books' && home) on(b, pick(['frame', 'basket', 'books_row'], 4), 0.5, 0, 0.7);
    else if (b.what === 'cabinet' && walled(b)) above(b, home ? 'mirror' : 'medical_box', home ? 1.6 : 1.5, home ? 0.95 : 1);
  }
  if (!old) return out;
  const [wall] = partition(s), back = s.D - 0.22;
  if (home) { // in the kitchen, on the wall across from the cupboards
    const side = s.blocks.filter((b) => b.what === 'inner' && b.y0 === 0 && b.x1 - b.x0 < 0.2 && b.d1 - b.d0 > 1).sort((a, b) => a.x0 - b.x0)[0];
    if (side) out.push({ thing: 'wall_clock', x: side.x0, d: (side.d0 + side.d1) / 2, y: 1.8, yaw: TURNED['x-'], flat: true });
  } else if (wall) out.push({ thing: 'wall_clock', x: s.plan === 'diner' ? s.W / 2 : (wall.x0 + wall.x1) / 2, d: wall.d0, y: s.plan === 'diner' ? 2.55 : 2.2, yaw: 0, flat: true });
  if (s.plan === 'workshop') out.push({ thing: 'dartboard', x: s.W / 2, d: back, y: 1.75, yaw: 0, flat: true });
  return out.filter((t) => t.pic || (t.thing && sizeOf(t.thing)));
}
