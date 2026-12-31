/** The rooms of each kind of building you can go into. `x` runs along the front, `d` into the building (m). Pure rules, no drawing. */
import type { Block } from './inside';
import { I, Lay, T, WAY, light, way, type Plan, type Row } from './lay';
import { SHOP_PLANS } from './shops';

/** From this deep a home has a second row of rooms (m). */
const DEEP = 11.5;
/** A deep one: the living room, then the kitchen beside a small bedroom, then a back room beside the big bedroom. */
function deepHouse(W: number, D: number, at: number): Plan {
  const l = new Lay(W, D), { R, B } = l, k = W * 0.5, s1 = D * 0.36, s2 = D * 0.68, on = k - 1.6;
  const r1 = l.across(s1, [way(on), way(k + 0.35)]), r2 = l.across(s2, [way(on)]); l.into(k, r1, s2); l.into(k, r2, B, [way(r2 + 0.3)]);
  l.room('living', T, s1, 'shades').room('kitchen', r1, s2, 'globes', T, k).room('bedroom', r1, s2, 'globes', k + I, R).room('stock', r2, B, 'bulbs', T, k).room('bedroom', r2, B, 'globes', k + I, R);
  l.put('sofa', T, T + 0.9, 1.5, 3.4, 0.8, 'x+'); l.put('table', T + 1.35, T + 1.85, 1.95, 2.95, 0.42); l.put('screen', R - 0.45, R, 1.5, 2.7, 1.05, 'x-'); l.put('books', R - 0.34, R, 3.05, 4.05, 1.9, 'x-', { spot: 'desk' }); l.put('boxes', R - 0.44, R - 0.02, T + 0.02, T + 0.58, 0.34);
  l.put('counter', T, T + 0.62, r1 + 0.15, s2 - 1.45, 0.92, 'x+', { spot: 'cupboard' }); l.put('stove', T, T + 0.64, s2 - 1.4, s2 - 0.78, 0.94, 'x+'); l.put('fridge', T, T + 0.7, s2 - 0.74, s2 - 0.02, 1.75, 'x+', { spot: 'fridge' });
  l.put('bed', R - 1.45, R, s2 - 2, s2, 0.55, 'd-');
  l.put('shelf', T, T + 0.5, r2 + 0.3, r2 + 1.9, 1.8, 'x+', { spot: 'tools', stock: 'odds' });
  l.put('bed', R - 1.45, R, B - 2, B, 0.55, 'd-'); l.put('dresser', R - 0.5, R, r2 + 0.15, r2 + 1.15, 0.95, 'x-', { spot: 'dresser' });
  if (W > 8) { l.put('nightstand', R - 1.95, R - 1.5, B - 0.45, B, 0.6, 'd-'); l.put('plant', T, T + 0.48, s1 - 0.52, s1 - 0.02, 0.8); }
  const shown = [[0.6, at - 1.05], [at + 1.05, W - 0.6]].filter(([a, c]) => c - a > 0.7).map(([a, c]) => light((a + c) / 2, Math.min(0.8, (c - a) / 2), 0.85, 2.1));
  return l.done({ door: way(at - WAY / 2), back: way(on), shown, lights: [light(s1 * 0.5, 0.6, 0.9, 2.1), light((r1 + s2) / 2, 0.5, 1.05, 2.1), light((r2 + B) / 2, 0.5, 1.05, 2.1)], ceiling: 2.6 });
}
/** A room at the front and two or three behind it. */
function house(W: number, D: number, at: number): Plan {
  if (D > DEEP) return deepHouse(W, D, at);
  const s = D * 0.53, bath = W > 9, k = W * (bath ? 0.4 : 0.45), b = k + I + (bath ? 2.1 : 0), R = W - T, B = D - T, r = s + I, things: Block[] = [];
  const put = (what: Block['what'], x0: number, x1: number, d0: number, d1: number, y1: number, to?: Block['to'], spot?: Block['spot'], y0 = 0) => things.push({ what, x0, x1, d0, d1, y0, y1, to, spot });
  put('sofa', T, T + 0.9, 1.5, 3.4, 0.8, 'x+'); put('table', T + 1.35, T + 1.85, 1.95, 2.95, 0.42);
  put('screen', R - 0.45, R, 1.5, 2.7, 1.05, 'x-'); put('books', R - 0.34, R, 3.05, 4.05, 1.9, 'x-', 'desk');
  put('counter', T, T + 0.62, r + 0.3, B - 1.45, 0.92, 'x+', 'cupboard'); put('stove', T, T + 0.64, B - 1.4, B - 0.78, 0.94, 'x+'); put('fridge', T, T + 0.7, B - 0.74, B - 0.02, 1.75, 'x+', 'fridge');
  put('bed', R - 1.45, R, B - 2, B, 0.55, 'd-'); put('dresser', R - 0.5, R, r + 0.2, r + 1.2, 0.95, 'x-', 'dresser');
  if (bath) { put('tub', k + I, b - I, B - 0.72, B, 0.56); put('cabinet', b - I - 0.42, b - I, r + 1.35, r + 1.95, 0.85, 'x-', 'medicine'); put('toilet', k + I, k + I + 0.6, B - 1.2, B - 0.8, 0.42, 'x+'); }
  put('plant', T, T + 0.48, s - 0.52, s - 0.02, 0.8); put('boxes', R - 0.44, R - 0.02, T + 0.02, T + 0.58, 0.34);
  if (bath) put('chair', b + 0.02, b + 1.02, B - 1.12, B - 0.02, 0.5, 'd-'); // low enough to sit on
  const l = new Lay(W, D).room('living', T, s, 'shades').room('kitchen', r, B, 'globes', T, k); if (bath) l.room('bath', r, B, 'bulbs', k + I, b - I); l.room('bedroom', r, B, 'globes', bath ? b : k + I, R);
  const halls = [way(k - 1.5), way(b + 0.15)];
  if (bath) halls.push(way(k + I + 0.12));
  const rows: Row[] = [{ along: 'x', at: s, from: T, to: R, holes: halls }, { along: 'd', at: k, from: r, to: B, holes: [] }];
  if (bath) rows.push({ along: 'd', at: b - I, from: r, to: B, holes: [] });
  const shown = [[0.6, at - 1.05], [at + 1.05, W - 0.6]].filter(([a, c]) => c - a > 0.7).map(([a, c]) => light((a + c) / 2, Math.min(0.8, (c - a) / 2), 0.85, 2.1));
  return { door: way(at - WAY / 2), back: way(k - 1.5), shown, lights: [light(s * 0.45, 0.6, 0.9, 2.1), light((s + D) / 2, 0.5, 1.05, 2.1)], ceiling: 2.6, rows, things, zones: l.zones, decor: l.decor };
}

/** Booths, a bar with stools, and the kitchen behind. */
function diner(W: number, D: number, at: number): Plan {
  const s = D * 0.66, R = W - T, B = D - T, r = s + I, things: Block[] = [];
  const put = (what: Block['what'], x0: number, x1: number, d0: number, d1: number, y1: number, to?: Block['to'], spot?: Block['spot'], y0 = 0) => things.push({ what, x0, x1, d0, d1, y0, y1, to, spot });
  for (const [x0, x1] of [[T, T + 1.5], [R - 1.5, R]]) { put('sofa', x0, x1, 1, 1.55, 1.05, 'd+'); put('table', x0, x1 - (x0 > T ? 0 : 0.1), 1.85, 2.5, 0.76); put('sofa', x0, x1, 2.8, 3.35, 1.05, 'd-'); }
  put('plant', R - 0.5, R - 0.02, T + 0.02, T + 0.5, 0.8);
  const end = W - 2.7, l = new Lay(W, D).room('diner', T, s, 'globes').room('cook', r, B, 'tubes');
  put('counter', 1.7, end, s - 2.05, s - 1.45, 1.05, 'd+', 'till');
  for (let x = 2.1; x < end - 0.3; x += 1) put('stool', x, x + 0.36, s - 2.65, s - 2.29, 0.72);
  put('shelf', 1.7, end, s - 0.36, s, 1.9, 'd-', 'shelf');
  put('stove', 2.8, 3.8, B - 0.7, B, 0.94, 'd-'); put('counter', 3.85, W - 3, B - 0.66, B, 0.92, 'd-', 'cupboard'); put('fridge', W - 2.9, W - 2.1, B - 0.74, B, 1.85, 'd-', 'fridge');
  put('crate', R - 0.8, R, B - 0.9, B - 0.1, 0.75); put('shelf', T, T + 0.4, r + 0.3, r + 1.5, 1.9, 'x+', 'shelf');
  return {
    door: way(at - WAY / 2, WAY, 2.2), back: way(1.1, 1.3), shown: [{ from: 0.6, to: at - 1.05, y0: 0.8, y1: 2.4 }, { from: at + 1.05, to: W - 0.6, y0: 0.8, y1: 2.4 }],
    lights: [light(2.2, 0.8, 1, 2.3), light(s - 2.4, 0.6, 1, 2.3), light((s + D) / 2, 0.45, 1.5, 2.3)], ceiling: 3.1, rows: [{ along: 'x', at: s, from: T, to: R, holes: [way(W - 2.1)] }], things, zones: l.zones, decor: l.decor,
  };
}

/** A waiting room, and behind it a room with a couch and a room of medicine. */
function clinic(W: number, D: number, at: number): Plan {
  const s = D * 0.45, k = W * 0.5, R = W - T, B = D - T, r = s + I, things: Block[] = [];
  const put = (what: Block['what'], x0: number, x1: number, d0: number, d1: number, y1: number, to?: Block['to'], spot?: Block['spot'], y0 = 0) => things.push({ what, x0, x1, d0, d1, y0, y1, to, spot });
  const l = new Lay(W, D).room('clinic', T, s, 'tubes').room('clinic', r, B, 'tubes', T, k).room('stock', r, B, 'tubes', k + I, R);
  put('bench', T, T + 0.5, 1.1, 3.4, 0.46); put('desk', R - 1.9, R - 1.2, 1.7, 3.3, 0.78, 'x+', 'desk'); put('stool', R - 0.8, R - 0.42, 2.3, 2.68, 0.48);
  put('bed', T, T + 0.75, r + 1.7, r + 3.6, 0.72, 'd+'); put('plant', R - 0.5, R - 0.02, s - 0.52, s - 0.02, 0.8); put('cabinet', T, T + 0.45, r + 0.25, r + 1.25, 0.9, 'x+', 'medicine'); put('screen', k - 0.42, k, B - 1.6, B - 0.8, 1, 'x-');
  put('shelf', R - 0.42, R, r + 0.3, r + 2, 1.9, 'x-', 'medicine'); put('shelf', R - 0.42, R, r + 2.2, B - 0.2, 1.9, 'x-', 'medicine'); put('crate', k + I, k + I + 0.6, r + 2.2, r + 2.8, 0.55);
  return {
    door: way(at - WAY / 2, WAY, 2.2), back: way(k + I + 0.35), shown: [light((0.6 + at - 1.05) / 2, (at - 1.65) / 2, 0.9, 2.3), light((at + 1.05 + W - 0.6) / 2, (W - at - 1.65) / 2, 0.9, 2.3)],
    lights: [light(s * 0.5, 0.7, 1.1, 2.3), light((s + D) / 2, 0.5, 1.5, 2.3)], ceiling: 2.9, rows: [{ along: 'x', at: s, from: T, to: R, holes: [way(k - 1.6), way(k + I + 0.2)] }, { along: 'd', at: k, from: r, to: B, holes: [] }], things, zones: l.zones, decor: l.decor,
  };
}

/** One big room with a wide way in. */
function workshop(W: number, D: number, at: number): Plan {
  const R = W - T, B = D - T, things: Block[] = [];
  const put = (what: Block['what'], x0: number, x1: number, d0: number, d1: number, y1: number, to?: Block['to'], spot?: Block['spot'], y0 = 0) => things.push({ what, x0, x1, d0, d1, y0, y1, to, spot });
  put('bench', 3, W - 2.4, B - 0.8, B, 0.95); put('tools', W - 2.2, W - 1.2, B - 0.55, B, 1.25, 'd-', 'tools');
  put('shelf', T, T + 0.5, 2, 4.4, 2, 'x+', 'shelf'); put('shelf', T, T + 0.5, 4.7, 7, 2, 'x+', 'tools'); put('desk', R - 0.75, R, 3.6, 5.1, 0.78, 'x-', 'desk');
  put('crate', R - 1.1, R - 0.1, 1, 2, 0.95); put('crate', R - 1, R - 0.2, 2.15, 2.95, 0.7); put('crate', R - 0.95, R - 0.25, 1.15, 1.85, 1.6, undefined, undefined, 0.95);
  put('drum', T + 0.02, T + 0.6, 0.3, 0.88, 0.87); put('drum', T + 0.64, T + 1.22, 0.34, 0.92, 0.87); put('tires', R - 1.02, R - 0.02, 5.6, 6.6, 0.75);
  put('table', W / 2 - 1, W / 2 + 1, 4.3, 5.2, 0.8);
  return { door: way(at - 1.35, 2.7, 2.6), back: way(1.2), shown: [], lights: [light(D * 0.35, 0.7, 1.7, 2.6), light(D * 0.7, 0.7, 1.7, 2.6)], ceiling: 3.3, rows: [], things, zones: new Lay(W, D).room('workshop', T, B, 'tubes').zones, decor: [] };
}

/** Shelves of what the looters left, and a back room. */
function store(W: number, D: number): Plan {
  const mid = W / 2, split = Math.min(D * 0.66, 18), things: Block[] = [];
  const put = (what: Block['what'], x0: number, x1: number, d0: number, d1: number, y1: number, to?: Block['to'], spot?: Block['spot'], y0 = 0) => things.push({ what, x0, x1, d0, d1, y0, y1, to, spot });
  put('counter', W - 3.2, W - T, 3.2, 3.9, 1.05, 'd+', 'till');
  for (const x of [2.1, W - 3.1]) { put('shelf', x, x + 0.6, 6, 10.2, 1.7, undefined, x > 3 ? 'shelf' : undefined); put('shelf', x, x + 0.6, 11.8, split - 1.6, 1.7, undefined, x > 3 ? undefined : 'shelf'); }
  put('shelf', T, T + 0.42, 3, split - 2, 2.1);
  put('bench', T, T + 0.8, split + 1, split + 4, 0.95, undefined, 'tools');
  put('crate', W - 1.5, W - 0.5, D - 2.1, D - 1.1, 0.9, undefined, 'shelf'); put('crate', W - 1.35, W - 0.65, D - 3, D - 2.3, 0.65); put('crate', W - 1.4, W - 0.7, D - 1.95, D - 1.25, 1.55, undefined, undefined, 0.9);
  put('boxes', W - 0.9, W - 0.46, D - 4.1, D - 3.54, 0.34); put('boxes', W - 0.86, W - 0.44, D - 5, D - 4.44, 0.34);
  const shown = [{ from: 0.7, to: mid - 1.1, y0: 0.7, y1: 2.5 }, { from: mid + 1.1, to: W - 0.7, y0: 0.7, y1: 2.5 }];
  put('boards', shown[0].from, shown[0].to, -0.12, -0.08, shown[0].y1, undefined, undefined, shown[0].y0);
  return { door: way(mid - 0.65, 1.3, 2.2), back: way(1.1, 1.2), shown, lights: [0.2, 0.36, 0.52, 0.8].map((k) => light(D * k, 0.6, 1.55, 2.5)), ceiling: 3.3, rows: [{ along: 'x', at: split, from: T, to: W - T, holes: [way(W - 2.6)] }], things, zones: new Lay(W, D).room('store', T, split, 'tubes').room('stock', split + I, D - T, 'bulbs').zones, decor: [] };
}

export const PLANS = { store, house, diner, clinic, workshop, ...SHOP_PLANS } as const satisfies Record<string, (W: number, D: number, door: number, /** How high its street wall is, over the floor. */ tall?: number) => Plan>;
export type PlanName = keyof typeof PLANS;
