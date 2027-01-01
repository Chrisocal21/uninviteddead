/** What the shops of Main Street look like inside: each with its own counter, shelves and back rooms, the way such a shop was in 2019. Everything is made up. Pure rules, no drawing. */
import { RIGS } from './cars/rigs';
import type { Hole } from './inside';
import { Lay, T, light, way, type Plan, type Stock, type To } from './lay';
import { AJAR, ENGINE, LOCKER } from './station';
import type { ThingName } from './things';

/** The street wall of a shop: a wide way in and windows on both sides, as on the shops that are shut. */
function street(W: number, at: number, tall: number, roll?: Hole): Pick<Plan, 'door' | 'shown' | 'roll'> {
  const wide = W > 9 ? 1.7 : 1.3, y1 = Math.min(3, 2.5 + Math.max(0, tall - 4) * 0.35, tall - 0.5), door = way(at - wide / 2, wide, Math.min(2.25, y1)), shown: Hole[] = [];
  for (const [a, b] of [[0.5, door.from - 0.32], [door.to + 0.32, (roll ? roll.from - 0.4 : W) - 0.5]]) { const far = b - a, m = Math.max(1, Math.ceil(far / 5)); if (far > 0.8) for (let i = 0; i < m; i++) shown.push({ from: a + (far * i) / m + (i ? 0.25 : 0), to: a + (far * (i + 1)) / m - (i < m - 1 ? 0.25 : 0), y0: 0.56, y1 }); }
  return { door, shown, roll };
}
/** How high the ceiling hangs under a wall this tall. */
const under = (tall: number, most = 3.8) => Math.min(most, tall - 0.8);
const up = (mid: number, half = 0.5): Hole => light(mid, half, 1.75, 2.55);
/** A back room: steel shelves with their backs to the side walls, boxes, and whatever else is named. */
function stock(l: Lay, d0: number, d1: number, seed: number, o: { left?: boolean; right?: boolean; x0?: number; x1?: number } = {}) {
  const x0 = o.x0 ?? T, x1 = o.x1 ?? l.R; let k = seed;
  for (const [on, to, at] of [[o.left !== false, 'x+', x0], [o.right !== false, 'x-', x1]] as [boolean, To, number][]) if (on) for (let d = d0 + 0.9; d + 0.6 < d1 - 1.2; d += 1.35) {
    const t = k++ % 5; if (t === 4) { l.against('box', to, at, d - 0.2); l.against('box', to, at, d + 0.24, { y0: 0 }); continue; }
    const b = l.against(t === 2 ? 'shelves_bins' : 'shelves_steel', to, at, t === 2 ? d + 0.45 : d, t === 1 ? { spot: 'shelf' } : {}); if (t === 2) d += 1.1; else for (const [u, y] of [[0.3, 0.64], [0.7, 1.147]]) if ((k * 7 + Math.round(u * 10)) % 3) l.loose(k % 2 ? 'box' : 'crate_fold', b.x0 + (b.x1 - b.x0) * 0.5, b.d0 + (b.d1 - b.d0) * u, y, k, { size: 0.72 });
  }
}
const chairs = (l: Lay, name: ThingName, to: To, at: number, from: number, n: number, step: number) => { for (let i = 0; i < n; i++) l.against(name, to, at, from + i * step); };
/** A table with a chair on each side. */
function dine(l: Lay, x: number, d: number) { l.put('table', x - 0.6, x + 0.6, d - 0.375, d + 0.375, 0.76, 'd-'); l.put('seat', x - 0.22, x + 0.22, d - 0.68, d - 0.4, 0.9, 'd+'); l.put('seat', x - 0.22, x + 0.22, d + 0.4, d + 0.68, 0.9, 'd-'); }

/** Nails by the pound, paint, and a wall of tools with nothing on it. */
function hardware(W: number, D: number, at: number, tall = 4.35): Plan {
  const l = new Lay(W, D), { R, B } = l, s = Math.min(D * 0.62, 23), r = l.across(s, [way(T + 1.2), way(W / 2 - 0.65)]);
  l.room('hardware', T, s, 'tubes').room('stock', r, B, 'bulbs');
  const till = l.fit('panelled', R - 4.6, R - 1.7, 3.3, 3.95, 1, 'd-', { spot: 'till' }); l.on(till, 'register', 0.25, 0.45).on(till, 'desk_lamp', 0.9, 0.3, 0.4, { size: 0.7 });
  const kinds: Stock[] = ['hardware', 'paint', 'house', 'auto', 'hardware', 'seed', 'odds', 'hardware']; let n = 0;
  for (const x of [2.5, 4.85, W - 5.75, W - 3.4]) for (const [a, b] of [[6.6, 12.4], [14, s - 3]]) l.fit('gondola', x, x + 0.9, a, b, 1.5, undefined, { stock: kinds[n++], spot: n === 3 ? 'shelf' : undefined });
  l.fit('rack', T, T + 0.42, 2.6, 11.4, 2.1, 'x+', { stock: 'paint' }); l.fit('pegs', T, T + 0.5, 12.2, s - 1.6, 0.92, 'x+', { spot: 'tools' });
  l.fit('rack', R - 0.42, R, 5.6, 13, 2.1, 'x-', { stock: 'hardware' }); l.fit('rack', R - 0.42, R, 13.6, s - 1.4, 2.1, 'x-', { stock: 'house' }); l.fit('drawers', W / 2 + 1.2, W / 2 + 4.2, s - 0.46, s, 2, 'd-');
  l.stand('hand_truck', R - 0.5, 4.9, 'x-'); l.stand('propane', T + 0.4, 1.6); l.loose('broom', T + 2.7, s - 0.3, 0, 0.1, { lean: -0.12 }).loose('lamp_shop', W / 2, 9.5, 0, 0, { hangs: true }).hook('wall_clock', 'd-', s, W / 2 + 2.7, 2.6);
  l.pin('prices', 'd-', s, 4.3, 1.75, 0.6, 0.02).pin('poster_mill', 'd-', s, 5.4, 1.8, 0.66, -0.02).pin('sign_save', 'd-', s, W / 2 + 2.7, 3.05, 1.3).pin('calendar', 'x-', R, 4.7, 1.7, 0.42);
  l.fit('lumber', T, T + 1, r + 1.8, B - 2.6, 2.3, 'x+'); const bench = l.put('bench', W / 2 + 1.5, R - 1, B - 0.8, B, 0.95, 'd-', { spot: 'tools' }); l.on(bench, 'vice', 0.9, 0.7).on(bench, 'toolbox', 0.3, 0.4, 0.2);
  l.against('drill_press', 'x-', R, r + 1); l.against('tool_chest', 'x-', R, r + 2.1); l.fit('pallet', 5, 6.2, r + 3, r + 4.1, 0.75, 'd-'); l.fit('pallet', 5, 6.2, r + 6, r + 7.1, 1.1, 'd-'); l.fit('pallet', 8.4, 9.6, r + 3.6, r + 4.7, 0.5, 'd-'); l.against('shelves_bins', 'x-', R, r + 5, { spot: 'shelf' }); l.against('shelves_steel', 'x-', R, r + 7.6);
  return l.done({ ...street(W, at, tall), back: way(W / 2 - 1.1), lights: [0.22, 0.4, 0.78].map((k) => light(D * k, 0.6, 1.9, 2.8)), high: [up(3.2), up(W - 3.4)], ceiling: under(tall) });
}
/** A long glass counter before an empty rack, coats, boots, and a bench where rods were mended. */
function sports(W: number, D: number, at: number, tall = 4.35): Plan {
  const l = new Lay(W, D), { R, B } = l, a = Math.min(19, D * 0.5), r = l.across(a, [way(R - 1.9)]), b = Math.min(27.5, D * 0.74), q = l.across(b, [way(T + 1)]);
  l.room('sports', T, a, 'shades').room('workshop', r, b, 'bulbs').room('stock', q, B, 'bulbs');
  l.fit('guns', T, T + 0.32, 3, 9.6, 2.3, 'x+'); const till = l.fit('case', T + 1.62, T + 2.22, 3, 9.6, 1.02, 'x+', { stock: 'ammo', spot: 'till' }); l.on(till, 'register', 0.2, 0.4);
  for (const [x, d] of [[4.85, 3], [6.95, 3], [4.85, 6.5], [6.95, 6.5]]) l.fit('clothes', x, x + 0.6, d, d + 2.2, 1.5);
  l.fit('gondola', 4.75, 5.6, 10.4, a - 2, 1.5, undefined, { stock: 'shoes', spot: 'shelf' }); l.fit('rack', T, T + 0.42, 11.2, a - 0.8, 2.1, 'x+', { stock: 'tackle' }); l.fit('rack', R - 0.42, R, 3, a - 3, 2.1, 'x-', { stock: 'shoes' }); l.fit('carton', T + 0.1, T + 0.5, 10, 10.34, 0.24, 'x+');
  l.put('bench', 2.4, 2.9, 12.2, 14, 0.46); l.hook('mirror', 'd-', a, 3, 1.5).pin('derby', 'd-', a, 4.6, 1.6, 0.6, 0.03).pin('trail_map', 'd-', a, 6, 1.65, 1.15).pin('poster_ridge', 'x-', R, a - 1.7, 1.7, 0.7).pin('picture_lake', 'x+', T, 10.4, 1.7, 0.5);
  const bench = l.put('bench', R - 0.8, R, r + 2, b - 0.8, 0.95, 'x-', { spot: 'tools' }); l.on(bench, 'vice', 0.1, 0.7).on(bench, 'desk_lamp', 0.5, 0.25, 0, { size: 0.8 }).on(bench, 'toolbox', 0.75, 0.4, 0.3); l.fit('pegs', T, T + 0.5, r + 3.4, b - 0.6, 0.92, 'x+'); l.against('stool_metal', 'x+', R - 1.4, r + 4);
  stock(l, q, B, 3); return l.done({ ...street(W, at, tall), back: way(W / 2 - 0.4), lights: [0.3, 0.6, 0.85].map((k) => light(D * k, 0.6, 1.9, 2.8)), high: [up(2), up(R - 1.6)], ceiling: under(tall) });
}
/** A glass counter with crumbs in it, two tables, and the ovens. */
function bakery(W: number, D: number, at: number, tall = 4.35): Plan {
  const l = new Lay(W, D), { R, B } = l, s = Math.min(D * 0.52, 10.4), r = l.across(s, [way(T + 0.7)]);
  l.room('bakery', T, s, 'globes').room('cook', r, B, 'tubes');
  const till = l.fit('case', 3, R, 6, 6.65, 1.15, 'd-', { stock: 'bread', spot: 'till' }); l.on(till, 'register', 0.12, 0.45).on(till, 'basket', 0.7, 0.5, 0.3); l.fit('rack', 3.1, R, s - 0.4, s, 2, 'd-', { stock: 'bread' });
  dine(l, 1.4, 2.1); dine(l, R - 1.2, 2.1); dine(l, 1.3, 5); l.pin('menu', 'd-', s, 2.5, 1.9, 0.62).pin('picture_dusk', 'x+', T, 3.5, 1.6, 0.6, 0.03).hook('wall_clock', 'd-', s, 5.6, 2.6).pin('help', 'x-', R, 4.9, 1.5, 0.34, -0.05);
  l.fit('oven', R - 1, R, r + 1.2, r + 4.4, 1.75, 'x-'); l.fit('steelbench', 3, 5.6, r + 2, r + 2.9, 0.9, 'd-'); l.fit('steelbench', 3, 5.6, r + 4.6, r + 5.5, 0.9, 'd-', { spot: 'cupboard' }); l.fit('sink', T, T + 0.62, r + 3, r + 4.8, 0.92, 'x+');
  l.against('rack', 'x+', T, r + 5.8, { spot: 'shelf' }); l.against('rack', 'x+', T, r + 6.8); l.fit('pallet', R - 1.3, R - 0.1, B - 2.6, B - 1.5, 0.7, 'x-'); l.against('fan', 'x-', R, r + 5.3, { size: 0.5 });
  return l.done({ ...street(W, at, tall), back: way(W / 2 - 0.65), lights: [], high: [up(1.7), up(R - 1.5)], ceiling: under(tall, 3.6) });
}
/** Three chairs before three mirrors. Whoever cut hair here lived behind the shop. */
function barber(W: number, D: number, at: number, tall = 4.35): Plan {
  const l = new Lay(W, D), { R, B } = l, s = Math.min(10.4, D * 0.35), r = l.across(s, [way(T + 0.6)]), b = Math.min(19.4, D * 0.64), q = l.across(b, [way(R - 1.8)]);
  l.room('barber', T, s, 'globes').room('living', r, b, 'shades').room('stock', q, B, 'bulbs');
  l.fit('basins', R - 0.46, R, 2.3, 8.6, 0.9, 'x-', { spot: 'cupboard' }); for (const d of [3.35, 5.45, 7.55]) l.stand('barber_chair', R - 1.6, d, 'x-');
  chairs(l, 'chair_green', 'x+', T, 3, 4, 0.76); l.stand('table_small', T + 0.35, 6.55, 'x+'); l.loose('boombox', T + 0.35, 6.55, 0.53, 1.5, { size: 0.8 }); const till = l.against('cabinet_painted', 'd-', s, 4.4, { spot: 'till' }); l.on(till, 'register', 0.3, 0.5);
  l.pin('barber_blade', 'd-', s, 6.2, 1.9, 0.7).pin('prices', 'd-', s, 3.1, 1.7, 0.5).pin('dance', 'x+', T, 3.4, 1.65, 0.5, 0.02).pin('derby', 'x+', T, 4.6, 1.65, 0.5, -0.03).pin('picture_river', 'x+', T, 5.8, 1.7, 0.6).hook('wall_clock', 'x+', T, 8, 2.2);
  l.put('bed', R - 1.45, R, r + 0.3, r + 2.3, 0.55, 'd+'); l.against('cabinet_old', 'x-', R, r + 4.4, { spot: 'dresser' }); l.put('stove', T, T + 0.64, r + 3.2, r + 3.82, 0.94, 'x+'); l.put('counter', T, T + 0.62, r + 3.9, r + 5.6, 0.92, 'x+', { spot: 'cupboard' }); l.put('fridge', T, T + 0.7, r + 5.7, r + 6.42, 1.75, 'x+', { spot: 'fridge' });
  const set = l.stand('table_small', 3.6, b - 0.4, 'd-'); l.on(set, 'tv_old', 0.5, 0.5); l.against('armchair_modern', 'd+', r + 4.6, 3.7); l.pin('picture_winter', 'x+', T, r + 1.7, 1.6, 0.62, 0.02).pin('calendar', 'd+', r, 3.4, 1.6, 0.4);
  stock(l, q, B, 1); return l.done({ ...street(W, at, tall), back: way(W / 2 - 0.65), lights: [], high: [up(1.6), up(R - 1.4)], ceiling: under(tall, 3.5) });
}
/** Popcorn and tickets in front, and thirteen rows before a torn screen. */
function theatre(W: number, D: number, at: number, tall = 3.4): Plan {
  const l = new Lay(W, D), { R, B } = l, s = 6.9, r = l.across(s, [way(T + 0.15, 1.4), way(R - 1.55, 1.4)]), high = Math.min(5.6, tall * 2 - 1.2);
  l.room('lobby', T, s, 'globes', T, R, 3.25).room('hall', r, B, undefined);
  const till = l.fit('case', 3, W - 3, 4.6, 5.2, 1.05, 'd-', { stock: 'food', spot: 'till' }); l.on(till, 'register', 0.8, 0.45); l.fit('popcorn', T, T + 0.7, 3.2, 4, 1.8, 'x+'); l.fit('ticket', R - 1.15, R, 2, 3.3, 2.15, 'd-'); l.fit('backbar', 3.1, W - 3.1, s - 0.3, s, 2.1, 'd-', { stock: 'drinks', spot: 'cupboard' });
  l.pin('poster_ferry', 'x+', T, 1.7, 1.7, 0.8).pin('poster_ridge', 'x+', T, 5.5, 1.7, 0.8, 0.02).pin('poster_mill', 'x-', R, 5.2, 1.7, 0.8, -0.015).pin('sign_popcorn', 'd-', s, W / 2, 2.62, 1.5).pin('sign_smoke', 'x-', R, 1.4, 2, 0.4);
  const x0 = 1.8, x1 = W - 1.8; for (let i = 0; i < Math.floor((B - 5.8 - 8.4) / 1.02); i++) { const d = 8.4 + i * 1.02; if (i === 6) l.fit('seats', x0 + 2.4, x1, d, d + 0.58, 0.95, 'd+'); else l.fit('seats', x0, x1, d, d + 0.58, 0.95, 'd+'); }
  l.fit('stage', 2.3, R, B - 4.2, B, 0.72, 'd-', { spot: 'chest' }); l.pin('sign_exit', 'd-', B, T + 0.95, 2.4, 0.5); l.loose('box', 4, B - 1, 0.72, 0.4).loose('lamp_shop', 7.4, B - 0.8, 0.72, 0.8);
  return l.done({ ...street(W, at, tall), back: way(T + 0.3, 1.3), lights: [], ceiling: high });
}
/** A soda fountain in front, shelves down the middle, and the prescriptions behind a high counter. */
function drugs(W: number, D: number, at: number, tall = 4.35): Plan {
  const l = new Lay(W, D), { R, B } = l, s = Math.min(20, D * 0.69), r = l.across(s, [way(T + 0.25)]);
  l.room('drugs', T, s, 'globes').room('stock', r, B, 'bulbs');
  const bar = l.fit('bar', T + 1.58, T + 2.18, 2.6, 8.4, 1.05, 'x+', { spot: 'till' }); l.on(bar, 'register', 0.92, 0.4); l.fit('backbar', T, T + 0.32, 2.6, 8.4, 2.1, 'x+', { stock: 'drinks' }); for (let d = 3.2; d < 8.2; d += 1.05) l.stand('stool_metal', T + 2.55, d, 'x+');
  l.fit('rack', R - 0.4, R, 2.6, 15.6, 2.1, 'x-', { stock: 'drug', spot: 'medicine' }); l.fit('gondola', 3, 3.85, 10, 15.4, 1.45, undefined, { stock: 'drug' }); l.fit('rack', T, T + 0.4, 9.8, 15.6, 2.1, 'x+', { stock: 'house' }); l.fit('spinner', 4.9, 5.5, 8.6, 9.2, 1.7, undefined, { stock: 'mags' });
  const rx = l.fit('panelled', T + 1.5, R, 17, 17.62, 1.18, 'd-'); l.on(rx, 'register', 0.8, 0.5).on(rx, 'medical_box', 0.35, 0.5, 0.2); l.fit('rack', T + 1.9, R, s - 0.4, s, 2.3, 'd-', { stock: 'drug', spot: 'medicine' });
  l.pin('rx_blade', 'd-', s, W / 2 + 0.4, 2.85, 0.8).pin('sign_staff', 'd-', s, T + 0.9, 2.3, 0.42).pin('eyechart', 'x+', T, 16.6, 1.6, 0.5).pin('menu', 'x+', T, 9.1, 1.9, 0.55, 0.02);
  const desk = l.against('desk_office', 'x-', R, r + 1.6, { spot: 'desk' }); l.on(desk, 'desk_lamp', 0.84, 0.35, 0.3, { size: 0.6 }).on(desk, 'books_row', 0.22, 0.4).on(desk, 'tin_milk', 0.55, 0.4); stock(l, r + 2.4, B, 1, { left: false });
  return l.done({ ...street(W, at, tall), back: way(W / 2 - 0.65), lights: [], high: [up(1.4)], ceiling: under(tall, 3.6) });
}
/** A bar down one side, booths down the other, and a pool table at the back. */
function tavern(W: number, D: number, at: number, tall = 4.35): Plan {
  const l = new Lay(W, D), { R, B } = l, s = Math.min(17.6, D * 0.61), r = l.across(s, [way(T + 0.4), way(R - 1.7)]);
  l.room('tavern', T, s, 'shades').room('cook', r, B, 'bulbs');
  const bar = l.fit('bar', T + 1.68, T + 2.3, 2.4, 11.4, 1.08, 'x+', { spot: 'till' }); l.on(bar, 'register', 0.86, 0.35).on(bar, 'oil_lamp', 0.4, 0.4).on(bar, 'wine_a', 0.55, 0.5); l.fit('backbar', T, T + 0.4, 2.4, 11.4, 2.35, 'x+', { stock: 'spirits', spot: 'cupboard' }); for (let d = 3; d < 11.2; d += 1.15) l.stand('stool_metal', T + 2.72, d, 'x+');
  for (const d of [1.35, 3.85, 6.35]) { l.put('sofa', R - 1.5, R, d, d + 0.55, 1.1, 'd+'); const t = l.put('table', R - 1.4, R, d + 0.85, d + 1.5, 0.76, 'd-'); l.put('sofa', R - 1.5, R, d + 1.8, d + 2.35, 1.1, 'd-'); if (d > 2) l.on(t, d > 5 ? 'wine_c' : 'oil_lamp', 0.75, 0.6); }
  l.fit('jukebox', R - 0.62, R, 9.4, 10.35, 1.5, 'x-'); l.fit('pool', 3.5, 4.86, 12.9, 15.4, 0.82); l.hook('dartboard', 'x-', R, 12.2, 1.73).pin('beer_blade', 'x-', R, 9, 2.3, 0.72).pin('derby', 'x-', R, 13.6, 1.7, 0.5, 0.04).pin('picture_dusk', 'x-', R, 14.8, 1.75, 0.7).pin('sign_wc', 'd-', s, T + 1.05, 2.4, 0.44).pin('supper', 'd-', s, 3.6, 1.6, 0.42, -0.04).loose('lamp_shop', 4.18, 14.1, 0, 0, { hangs: true, size: 1.1 });
  l.fit('kegs', R - 1.3, R, r + 3, r + 4.6, 1.1, 'x-'); l.fit('sink', T, T + 0.62, r + 2.2, r + 4, 0.92, 'x+'); l.put('stove', T, T + 0.7, r + 4.3, r + 5.1, 0.94, 'x+'); l.fit('steelbench', 3, 5, r + 3.4, r + 4.2, 0.9, 'd-', { spot: 'cupboard' }); l.fit('freezer', R - 0.8, R, r + 5.4, r + 7, 0.9, 'x-', { spot: 'fridge' }); l.against('shelves_steel', 'x+', T, r + 6.4); l.against('crate_wood', 'x+', T, r + 7.6); l.against('crate_wood', 'x+', T, r + 7.6, { y0: 0.35 });
  return l.done({ ...street(W, at, tall), back: way(W / 2 - 0.65), lights: [], high: [up(1.6), up(R - 1.4)], ceiling: under(tall, 3.5) });
}
/** Boxes to the ceiling, a bench to sit on, and a mirror for your feet. */
function shoes(W: number, D: number, at: number, tall = 4.35): Plan {
  const l = new Lay(W, D), { R, B } = l, s = Math.min(14, D * 0.5), r = l.across(s, [way(R - 1.7)]);
  l.room('shoes', T, s, 'globes').room('stock', r, B, 'bulbs');
  l.fit('rack', T, T + 0.4, 2.4, s - 0.6, 2.3, 'x+', { stock: 'shoes', spot: 'shelf' }); l.fit('rack', R - 0.4, R, 2.4, s - 2, 2.3, 'x-', { stock: 'shoes' }); for (const d of [3, 6.3]) l.put('bench', 3.1, 3.7, d, d + 2, 0.46);
  const till = l.fit('panelled', T + 1.7, T + 4, 10.4, 11, 1, 'd-', { spot: 'till' }); l.on(till, 'register', 0.2, 0.45); l.hook('mirror', 'd-', s, 2.2, 1.45, { size: 1.5 }).pin('shoes', 'd-', s, 2.5, 2.75, 3.6).pin('sign_save', 'x-', R, s - 1.2, 1.7, 0.7, 0.03).loose('box', 4.9, 5.2, 0, 0.6, { size: 0.7 });
  for (const [x, w] of [[T, 0.45], [2.55, 0.9], [R - 0.45, 0.45]]) l.fit('racks', x, x + w, r + 1.9, B - 2, 2.3, x < 1 ? 'x+' : x > 4 ? 'x-' : undefined, { stock: 'shoes', spot: x < 1 ? 'dresser' : undefined });
  return l.done({ ...street(W, at, tall), back: way(W / 2 + 0.4), lights: [], high: [up(1.4)], ceiling: under(tall, 3.6) });
}
/** What the whole town gave away: coats, lamps, chairs, and other people's pictures. */
function thrift(W: number, D: number, at: number, tall = 4.35): Plan {
  const l = new Lay(W, D), { R, B } = l, s = Math.min(18, D * 0.64), r = l.across(s, [way(T + 0.8)]);
  l.room('thrift', T, s, 'tubes').room('stock', r, B, 'bulbs');
  for (const [x, d] of [[2.05, 3.6], [2.05, 7.2], [4, 7.2], [4, 3.6]]) l.fit('clothes', x, x + 0.6, d, d + 2.2, 1.5, undefined, { spot: x < 3 && d > 5 ? 'dresser' : undefined }); l.fit('rack', T, T + 0.4, 2.4, 10.4, 2, 'x+', { stock: 'odds' }); l.fit('rack', T, T + 0.36, 11.4, s - 1.2, 2, 'x+', { stock: 'books', spot: 'shelf' });
  const till = l.fit('panelled', R - 1.9, R, 3.2, 3.8, 1, 'd-', { spot: 'till' }); l.on(till, 'register', 0.3, 0.45); l.against('cabinet_old', 'x-', R, 7); l.against('armchair_modern', 'x-', R, 9.2); l.against('rocker', 'x-', R, 10.5); const low = l.against('table_small', 'x-', R, 11.6); l.on(low, 'tv_old', 0.5, 0.5); l.against('chair_lounge', 'x-', R, 13); l.against('chair_painted', 'x-', R, 14.2);
  l.fit('gondola', 3.4, 4.3, 11.2, s - 1.8, 1.45, undefined, { stock: 'odds' }); l.pin('sign_save', 'd-', s, 5, 2.4, 1.2).pin('picture_lake', 'd-', s, 3.3, 1.7, 0.7, 0.05).pin('picture_winter', 'd-', s, 4.2, 1.5, 0.5, -0.06).pin('picture_river', 'd-', s, 5.1, 1.75, 0.62, 0.02).pin('piano', 'x-', R, 5.1, 1.6, 0.36).hook('mantel_clock', 'x+', T, 10.9, 1.3).loose('lamp_globe', 6.2, s - 0.5, 0, 0);
  stock(l, r, B, 2); return l.done({ ...street(W, at, tall), back: way(W / 2 - 0.4), lights: [], high: [up(1.6), up(R - 1.3)], ceiling: under(tall, 3.6) });
}
/** A marble counter with bars on it, and the vault, which somebody got open. */
function bank(W: number, D: number, at: number, tall = 4.35): Plan {
  const l = new Lay(W, D), { R, B } = l, s = Math.min(10.8, D * 0.64), k = 4, r = l.across(s, [way(R - 1.75)]); l.into(k, r, B, [way(r + 1.3, 1.3, 2.15)]);
  l.room('bank', T, s, 'globes').room('vault', r, B, 'bulbs', T, k).room('office', r, B, 'bulbs', k + 0.14, R);
  l.fit('grilles', T, R - 1.5, 7, 7.7, 1.12, 'd-', { spot: 'till' }); l.stand('desk_office', T + 0.75, 3.4, 'x+', { spot: 'desk' }); l.stand('chair_school', T + 1.75, 3, 'x-'); l.stand('chair_school', T + 1.75, 3.8, 'x-'); l.stand('plant', R - 0.6, 1); for (const [x, d] of [[3.1, 5.4], [4.7, 5.4]]) l.fit('post', x, x + 0.3, d, d + 0.3, 0.98, 'd-');
  l.put('desk', T + 0.7, T + 2.2, s - 0.72, s - 0.02, 0.76, 'd-'); l.pin('picture_dusk', 'x-', R, 3.4, 1.8, 0.9, 0.01, 0.66).pin('sign_staff', 'd-', s, R - 2.4, 1.75, 0.42).hook('wall_clock', 'd-', s, 3.4, 2.7, { size: 1.3 }).pin('valley', 'x+', T, 5.5, 1.8, 1, -0.015, 0.7);
  l.fit('boxwall', T, T + 0.5, r + 0.3, B - 0.6, 2.2, 'x+', { spot: 'chest' }); l.fit('boxwall', T + 0.55, k - 0.05, B - 0.5, B, 2.2, 'd-'); l.fit('vaultdoor', k + 0.16, k + 0.52, r + 2.7, r + 4.5, 2.15, 'x+');
  l.against('cabinet_painted', 'x-', R, r + 2.4, { spot: 'desk' }); return l.done({ ...street(W, at, tall), back: way(R - 1.7, 1.25), lights: [], high: [up(k + 0.7, 0.4)], ceiling: under(tall, 3.7) });
}
/** Old books, a chair by the window, and nobody to tell you to buy one. */
function books(W: number, D: number, at: number, tall = 4.35): Plan {
  const l = new Lay(W, D), { R, B } = l, s = Math.min(11.6, D * 0.69), r = l.across(s, [way(R - 1.9)]);
  l.room('books', T, s, 'shades').room('office', r, B, 'bulbs');
  l.fit('rack', T, T + 0.34, 3.2, s - 0.4, 2.3, 'x+', { stock: 'books', spot: 'shelf' }); l.fit('rack', R - 0.34, R, 5.4, s - 2.2, 2.3, 'x-', { stock: 'books' }); for (const x of [2.2, 4.5]) l.fit('gondola', x, x + 0.72, 5.4, s - 1.9, 1.75, undefined, { stock: 'books' });
  const till = l.fit('panelled', R - 2, R, 3.1, 3.7, 1, 'd-', { spot: 'till' }); l.on(till, 'register', 0.25, 0.45).on(till, 'books_row', 0.75, 0.5); l.stand('armchair_modern', T + 0.75, 1.5, 'x+'); l.loose('lamp_globe', T + 0.4, 2.35).fit('spinner', 2.6, 3.2, 3.2, 3.8, 1.7, undefined, { stock: 'mags' });
  l.pin('books_blade', 'd-', s, 1.5, 1.9, 0.66).pin('trail_map', 'd-', s, 3.6, 1.8, 1.2, 0.01).pin('lostcat', 'x-', R, 4.7, 1.6, 0.36, 0.05).hook('mantel_clock', 'd-', s, 2.4, 2.4);
  l.against('desk_office', 'x+', T, r + 1.5, { spot: 'desk' }); l.against('bookshelf', 'd-', B, 1.6); l.stand('box', 3.4, r + 0.6, 'd-'); l.stand('box', 3.4, r + 0.6, 'x+', { y0: 0.34 }); return l.done({ ...street(W, at, tall), back: way(W / 2 + 0.2), lights: [], high: [up(1.5, 0.4)], ceiling: under(tall, 3.7) });
}
/** Five rows, two lanes, dead coolers. Most of the food went in the first week. */
function grocery(W: number, D: number, at: number, tall = 4.35): Plan {
  const l = new Lay(W, D), { R, B } = l, s = Math.min(18.6, D * 0.75), r = l.across(s, [way(T + 0.95), way(R - 2.6, 1.6)]);
  l.room('grocery', T, s, 'tubes').room('stock', r, B, 'bulbs');
  for (const [i, x] of [10.2, 12.5].entries()) { const lane = l.fit('checkout', x, x + 0.85, 2.4, 4.7, 0.92, 'x-', { spot: i ? undefined : 'till' }); l.on(lane, 'register', 0.15, 0.35); }
  const kinds: Stock[] = ['food', 'tins', 'drinks', 'house', 'pets']; [2.5, 4.75, 7, 9.25, 11.5].forEach((x, i) => l.fit('gondola', x, x + 0.9, 6.5, s - 2.6, 1.55, undefined, { stock: kinds[i], spot: i === 1 ? 'shelf' : undefined }));
  l.fit('cooler', T, T + 0.75, 5.4, s - 2.6, 2.15, 'x+', { stock: 'drinks', spot: 'fridge' }); l.fit('cooler', 3, 8, s - 0.75, s, 2.15, 'd-', { stock: 'drinks' }); l.fit('produce', R - 1, R, 5.4, 9.4, 0.95, 'x-'); l.fit('rack', R - 0.42, R, 10.2, s - 1.2, 2, 'x-', { stock: 'bread', spot: 'cupboard' }); l.fit('case', 8.6, R - 3, s - 0.8, s, 1.2, 'd-');
  l.fit('carton', 2.72, 3.16, 5.9, 6.24, 0.26, 'd-'); l.fit('carton', 5.05, 5.4, 6.02, 6.32, 0.22, 'd-'); l.fit('carton', 3.68, 4.1, 9.3, 9.62, 0.24, 'x+'); l.fit('cart', 6.6, 7.55, 4.2, 5.2, 0.56, 'd-'); l.fit('spinner', 8.9, 9.5, 3.2, 3.8, 1.7, undefined, { stock: 'tackle' });
  l.fit('freezer', T + 0.02, T + 0.82, 2.2, 3.9, 0.9, 'x+'); l.loose('basket', 8.6, 2, 0, 0.4).loose('basket', 8.65, 2.05, 0.09, 0.6).pin('ice', 'x+', T, 3, 1.7, 0.6).pin('sign_save', 'd-', s, 10.4, 2.9, 1.5).pin('help', 'x-', R, 3.2, 1.6, 0.4, 0.03).pin('floor_sale', 'x-', R, 4.4, 1.7, 0.6, -0.04).hook('wall_clock', 'd-', s, 5.5, 2.75);
  l.fit('pallet', 5.6, 6.8, r + 1.7, r + 2.8, 0.9, 'd-'); l.fit('pallet', 8.6, 9.8, r + 1.7, r + 2.8, 0.55, 'd-'); l.stand('hand_truck', 8, B - 0.6, 'd-'); stock(l, r + 0.4, B + 0.6, 0);
  return l.done({ ...street(W, at, tall), back: way(W / 2 + 2.4), lights: [0.3, 0.55].map((q) => light(D * q, 0.6, 1.9, 2.8)), high: [up(3), up(6)], ceiling: under(tall, 3.7) });
}
/** Parts in front, a lift and a rack of tires behind a door that rolls. */
function auto(W: number, D: number, at: number, tall = 4.2): Plan {
  const l = new Lay(W, D), { R, B } = l, k = Math.min(9.3, W * 0.6), s = 10.2, roll: Hole = { from: W - 4, to: W - 1, y0: -0.02, y1: Math.min(2.7, tall - 0.4) }; l.into(k, T, s, [way(5.6)]); const r = l.across(s, [way(T + 1)], T, k + 0.14);
  l.room('store', T, s, 'tubes', T, k).room('garage', T, B, 'tubes', k + 0.14, R).room('garage', r, B, 'tubes', T, k + 0.14);
  const till = l.fit('panelled', 2.6, 6.6, 6.5, 7.1, 1, 'd-', { spot: 'till' }); l.on(till, 'register', 0.2, 0.45); l.fit('rack', 2.9, k - 0.1, s - 0.42, s, 2.1, 'd-', { stock: 'auto', spot: 'shelf' }); l.fit('rack', T, T + 0.42, 2.2, 6, 2.1, 'x+', { stock: 'auto' }); l.fit('gondola', 3, 3.9, 2.2, 5, 1.45, undefined, { stock: 'auto' }); chairs(l, 'chair_school', 'x-', k, 3.2, 2, 0.75);
  for (const [x, to] of [[11.2, 'x+'], [14.5, 'x-']] as [number, To][]) l.fit('lift', x - 0.22, x + 0.22, 5.2, 5.85, 2.75, to); l.fit('tirerack', R - 0.72, R, 9.4, 13.6, 1.95, 'x-'); l.against('tires', 'x-', R, 14.6); l.against('tool_chest', 'x+', k + 0.14, 2.6); l.against('tool_cart', 'x+', k + 0.14, 8.6, { spot: 'tools' }); l.fit('compressor', k + 0.16, k + 0.72, 3.4, 4.8, 1.05, 'x+');
  const bench = l.put('bench', 3, 9, B - 0.8, B, 0.95, 'd-', { spot: 'tools' }); l.on(bench, 'vice', 0.08, 0.7).on(bench, 'toolbox', 0.4, 0.45, 0.2).on(bench, 'desk_lamp', 0.75, 0.25, 0, { size: 0.8 }); l.fit('pegs', T, T + 0.5, r + 5, r + 8.6, 0.92, 'x+'); l.stand('drum_blue', T + 0.36, r + 3.2); l.stand('drum_green', T + 0.36, r + 3.9); l.stand('tires', 6.4, r + 4.6); l.stand('drill_press', T + 0.4, B - 2.2, 'x+');
  l.pin('auto', 'd-', s, 6, 2.72, 5).pin('oil', 'x+', T, 6.6, 1.7, 0.6).pin('calendar', 'd-', B, 9.8, 1.6, 0.42).pin('sign_smoke', 'x-', R, 8.4, 2, 0.5).pin('hydro', 'd-', B, 13, 1.8, 0.5);
  return l.done({ ...street(W, at, tall, roll), back: way(W / 2 + 2.6), lights: [0.36, 0.62].map((q) => light(D * q, 0.7, 1.7, 2.6)), high: [up(5)], ceiling: Math.min(3.45, tall - 0.6) });
}
/** Sacks on pallets, seed by the scoop, and chairs round the stove where everybody sat. */
function feed(W: number, D: number, at: number, tall = 4.35): Plan {
  const l = new Lay(W, D), { R, B } = l, s = Math.min(21, D * 0.66), r = l.across(s, [way(T + 1.4, 1.5), way(W / 2 - 0.7, 1.4)]);
  l.room('feed', T, s, 'shades').room('stock', r, B, 'bulbs');
  const till = l.fit('panelled', R - 4.4, R - 1.5, 3.2, 3.9, 1, 'd-', { spot: 'till' }); l.on(till, 'register', 0.25, 0.45).on(till, 'oil_lamp', 0.8, 0.4); l.fit('rack', R - 0.44, R, 4.9, 12.2, 2.1, 'x-', { stock: 'pets', spot: 'shelf' }); l.fit('rack', R - 0.44, R, 12.8, s - 1.2, 2.1, 'x-', { stock: 'hardware' });
  l.stand('barrel_stove', 3.3, 4.7); l.stand('rocker', 1.9, 4.2, 'x+'); l.stand('rocker', 3.3, 6.3, 'd-'); l.stand('chair_dining', 4.7, 4.9, 'x-'); l.fit('drawers', T, T + 0.46, 7.6, 11.4, 2, 'x+', { spot: 'cupboard' }); l.fit('rack', T, T + 0.42, 12.2, s - 1.6, 2.1, 'x+', { stock: 'seed' });
  const high = [0.75, 0.45, 0.95, 0.3, 0.6, 0.8, 0.5, 0.95, 0.4]; let n = 0; for (const x of [3.2, 6.2, 9.2]) for (const d of [8.4, 11.8, 15.2]) l.fit('pallet', x, x + 1.25, d, d + 1.1, high[n++], 'd-'); for (const d of [9.6, 13.2]) l.fit('spinner', 12, 12.6, d, d + 0.6, 1.7, undefined, { stock: 'seed' });
  l.hook('wall_clock', 'd-', s, W / 2 + 2, 2.6).pin('feed', 'd-', s, W / 2 + 3.6, 3.2, 5).pin('prices', 'd-', s, W / 2 + 3.2, 1.7, 0.6, 0.02).pin('yardsale', 'd-', s, W / 2 + 4.4, 1.6, 0.4, -0.05).loose('broom', T + 0.5, s - 0.5, 0, 1.2, { lean: -0.1 });
  for (const [x, d, h] of [[T + 0.05, r + 2.4, 1.6], [T + 0.05, r + 4.9, 0.8], [3.4, B - 1.4, 1.2]]) l.fit('hay', x, x + 2.3, d, d + 1.2, h, 'd-'); l.fit('lumber', R - 1, R, r + 1.6, B - 1.4, 2.3, 'x-'); l.fit('pallet', 8.8, 10.05, r + 3, r + 4.1, 0.6, 'd-'); l.stand('drum_green', 12, r + 1, 'd-'); l.stand('hand_truck', 10.6, r + 0.45, 'd+');
  return l.done({ ...street(W, at, tall), back: way(W / 2 - 0.7, 1.4), lights: [0.24, 0.45, 0.8].map((q) => light(D * q, 0.65, 1.9, 2.8)), high: [up(3), up(W - 3)], ceiling: Math.min(4.1, tall - 0.5) });
}
/** Two rows of machines, and a sock. */
function laundry(W: number, D: number, at: number, tall = 4.35): Plan {
  const l = new Lay(W, D), { R, B } = l, s = Math.min(16.4, D * 0.66), r = l.across(s, [way(R - 1.75)]);
  l.room('laundry', T, s, 'tubes').room('stock', r, B, 'bulbs');
  l.fit('washers', T, T + 0.74, 2.4, 2.4 + 0.7 * Math.floor((s - 4.6) / 0.7), 0.94, 'x+', { spot: 'dresser' }); l.fit('dryers', R - 0.86, R, 5.6, 5.6 + 0.82 * Math.floor((s - 8.2) / 0.82), 1.96, 'x-'); chairs(l, 'chair_school', 'x-', R, 1.7, 4, 0.8);
  for (const d of [4.2, 7.7]) l.fit('steelbench', 3.15, 3.95, d, d + 2.1, 0.88, undefined, { spot: d < 5 ? 'cupboard' : undefined }); l.fit('rack', T, T + 0.4, s - 2.1, s - 0.7, 2, 'x+', { stock: 'house', spot: 'shelf' }); l.loose('basket', 3.5, 5, 0.88, 0.4).loose('basket', 4.5, 11.3, 0, 0.9).pin('wash_rules', 'x+', T, 3.3, 1.75, 0.6, 0.01).pin('sign_broke', 'x-', R, 7.4, 2.15, 0.34, -0.06).pin('sign_smoke', 'd-', s, 2, 2, 0.4).pin('lostcat', 'd-', s, 3, 1.6, 0.36, 0.05).hook('wall_clock', 'd-', s, 2.5, 2.7);
  l.fit('boiler', T + 0.1, T + 1.1, r + 1.2, r + 2.2, 2.2, 'x+'); l.fit('sink', T, T + 0.62, r + 3.4, r + 5, 0.92, 'x+'); l.against('shelves_steel', 'x-', R, r + 3.4); l.against('shelves_steel', 'x-', R, r + 4.7);
  return l.done({ ...street(W, at, tall), back: way(W / 2 - 0.65), lights: [], high: [up(1.6), up(R - 1.3)], ceiling: under(tall, 3.5) });
}
/** Pots on steps, and what became of the flowers. */
function florist(W: number, D: number, at: number, tall = 4.35): Plan {
  const l = new Lay(W, D), { R, B } = l, s = Math.min(11.6, D * 0.54), r = l.across(s, [way(T + 0.6)]);
  l.room('florist', T, s, 'globes').room('stock', r, B, 'bulbs');
  l.fit('tiers', T, T + 1, 2.2, 7, 1.15, 'x+', { stock: 'pots' }); l.fit('cooler', R - 0.75, R, 4.6, 7.8, 2.15, 'x-', { stock: 'pots' }); l.fit('tiers', 3, 4.4, 3.2, 5.2, 0.8, 'd-', { stock: 'pots' }); const till = l.fit('panelled', T + 2.4, R, 8.9, 9.55, 1, 'd-', { spot: 'till' }); l.on(till, 'register', 0.2, 0.45); l.fit('rack', T + 2.6, R, s - 0.4, s, 2, 'd-', { stock: 'pots', spot: 'shelf' });
  l.stand('planter_tall', R - 0.7, 1.4); l.stand('plant', R - 0.6, 3); l.pin('florist', 'd-', s, 4.8, 2.7, 3.6).pin('picture_river', 'x+', T, 8.2, 1.7, 0.6, 0.03).pin('open', 'x-', R, 8.6, 1.7, 0.4);
  l.fit('steelbench', 3, 5.4, r + 2.4, r + 3.3, 0.9, 'd-', { spot: 'tools' }); l.fit('sink', R - 0.62, R, r + 1.8, r + 3.6, 0.92, 'x-'); l.fit('pallet', R - 1.3, R - 0.05, r + 5, r + 6.1, 0.6, 'x-'); l.fit('rack', T, T + 0.42, r + 2.6, B - 2, 2, 'x+', { stock: 'pots' }); l.stand('planter_low', 4, B - 1);
  return l.done({ ...street(W, at, tall), back: way(W / 2 - 1.6), lights: [], high: [up(R - 1.5)], ceiling: under(tall, 3.6) });
}

/** The volunteer fire station: a room to meet in, a small kitchen behind it, and the hall with their old engine in it. It was the only one that never got out. The axe hangs on the back wall and the generator stands beside it (`station.ts`). */
function fire(W: number, D: number, at: number, tall = 4.35): Plan {
  const l = new Lay(W, D), { R, B } = l, k = 8.6, s = 7.4, [roll, roll2, roll3] = [10.1, 14.3, 18.5].map((from): Hole => ({ from, to: from + 3.6, y0: -0.02, y1: 3.2 })), shown: Hole[] = [[0.95, 2.55], [5.95, 7.55]].map(([from, to]) => ({ from, to, y0: 1, y1: 2.2 })), bay = l.into(k, T, B, [way(4.4), way(10.6)]), r = l.across(s, [way(5.8)], T, k);
  l.room('office', T, s, 'tubes', T, k).room('cook', r, B, 'tubes', T, k).room('garage', T, B, 'tubes', bay, R);
  // where they met on the first Tuesday
  l.stand('table_long', 2.5, 4.4, 'x+'); for (const d of [3.7, 5]) { l.stand('chair_school', 1.6, d, 'x+'); l.stand('chair_school', 3.4, d, 'x-'); }
  l.against('desk_office', 'x-', k, 2.6, { spot: 'desk' }); l.pin('valley', 'd-', s, 2.4, 1.75, 1.4, 0.01, 0.98).pin('calendar', 'd-', s, 4.4, 1.6, 0.42, 0.03).pin('supper', 'x+', T, 2.1, 1.6, 0.46, -0.04).pin('trail_map', 'x+', T, 5.1, 1.7, 1.2, 0.01).hook('wall_clock', 'x-', k, 6.7, 2.4, { size: 1.2 }).pin('sign_smoke', 'x-', k, 1.1, 1.8, 0.4);
  // the kitchen: coffee and a sandwich after a long night
  l.put('counter', 0.9, 3.4, B - 0.62, B, 0.92, 'd-', { spot: 'cupboard' }); l.put('stove', 3.45, 4.15, B - 0.66, B, 0.92, 'd-'); l.put('fridge', T + 0.02, T + 0.72, r + 0.5, r + 1.2, 1.75, 'x+', { spot: 'fridge' }); dine(l, 2.9, r + 2.6); l.against('medical_box', 'x-', k, r + 1, {}); l.pin('sign_staff', 'x+', T, r + 2.6, 1.7, 0.42);
  // the hall: room for three. The old engine is still in the first door, the places beside it are empty
  l.fit('hoses', R - 0.62, R, 1.5, 4.3, 1.5, 'x-'); l.fit('clothes', R - 0.6, R, 5, 7.6, 1.75, 'x-'); l.against('tool_chest', 'x-', R, 9.1, { spot: 'tools' }); l.fit('compressor', bay + 0.02, bay + 0.58, 7.2, 8.6, 1.05, 'x+');
  l.fit('boxwall', bay, bay + 0.5, 1, 3.6, 2, 'x+', { spot: 'dresser' }); l.against('shelves_steel', 'd-', B, bay + 5.1 - 1.4, { spot: 'shelf' }); l.stand('drum_blue', R - 0.5, 12.6); l.stand('tires', R - 0.55, 11.4); l.stand('box', bay + 0.5, 9.4, 'x+'); l.loose('broom', bay + 0.12, 6.5, 0, 0.2, { lean: -0.12 }).pin('sign_exit', 'd-', B, 11.35, 2.5, 0.6).pin('derby', 'x+', bay, 9.9, 1.6, 0.4, 0.05);
  const { x, d } = ENGINE; for (const [a, b, high] of RIGS.engine.parts) l.things.push({ what: 'rig', x0: x - RIGS.engine.wide / 2, x1: x + RIGS.engine.wide / 2, d0: d - b, d1: d - a, y0: 0, y1: high });
  l.things.push({ what: 'rig', x0: LOCKER.x - 0.45, x1: LOCKER.x, d0: LOCKER.d - LOCKER.half, d1: LOCKER.d + LOCKER.half, y0: 0.6, y1: 1.15, to: 'x+', spot: 'locker' });
  return l.done({ ...street(W, at, tall, roll), shown, back: way(10.7), roll2, roll3, ajar: AJAR, lights: [], high: [up(1.7), up(15), up(20)], ceiling: 3.75 });
}
export const SHOP_PLANS = { hardware, sports, bakery, barber, theatre, drugs, tavern, shoes, thrift, bank, books, grocery, auto, feed, laundry, florist, fire } as const satisfies Record<string, (W: number, D: number, at: number, tall?: number) => Plan>;
