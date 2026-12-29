/** The rooms of a town house made of the kit, whatever its size, and what stands in them. You can always walk from the door to every room and to everything there is to search. Pure rules, no drawing. */
import type { Spot } from '../loot/loot';
import { slot, topOf, type Slot } from '../world/furniture';
import type { Block, What } from '../world/inside';

export type Use = 'living' | 'kitchen' | 'bath' | 'bed' | 'store' | 'hall';
export type Room = { use: Use; cells: [number, number][] };
/** An edge between two squares, on the near side (`row`: towards the street) or the left side of square (i, j). */
export type Edge = { i: number; j: number; row: boolean };
/** `way`: null is a wall, 'door' has a door in it, 'open' has nothing at all. */
export type Partition = Edge & { way: 'door' | 'open' | null };
/** Where the stairs stand, and which way: 0 climbs away from the street, 3 to the right. */
export type Up = { i: number; j: number; turn: number };
export type Storey = { rooms: Room[]; inner: Partition[] };
export type Shape = { nx: number; nd: number; /** The squares with the front and back doors. */ way: number; back: number | null; up: Up | null; floors: number };

const key = (i: number, j: number) => `${i},${j}`;
/** The square at the foot of the stairs, and the one at the top. */
export const foot = (u: Up): [number, number] => (u.turn === 0 ? [u.i, u.j - 1] : [u.i - 1, u.j]), head = (u: Up): [number, number] => (u.turn === 0 ? [u.i, u.j + 1] : [u.i + 1, u.j]);

export function roomsOf({ nx, nd, way, back, up, floors }: Shape, rnd: () => number): Storey[] {
  const out: Storey[] = [];
  for (let f = 0; f < (up ? floors : 1); f++) {
    const of = new Map<string, Room>(), rooms: Room[] = [], all: [number, number][] = []; for (let j = 0; j < nd; j++) for (let i = 0; i < nx; i++) all.push([i, j]);
    const add = (use: Use, cells: [number, number][]) => { const r: Room = { use, cells: [] }; for (const [i, j] of cells) if (i >= 0 && j >= 0 && i < nx && j < nd && !of.has(key(i, j))) { of.set(key(i, j), r); r.cells.push([i, j]); } if (r.cells.length) rooms.push(r); return r; };
    const free = () => all.filter(([i, j]) => !of.has(key(i, j))), beside = ([i, j]: [number, number]): [number, number][] => [[i - 1, j], [i + 1, j], [i, j - 1], [i, j + 1]], touches = (c: [number, number], ...uses: Use[]) => beside(c).some(([i, j]) => uses.includes(of.get(key(i, j))?.use as Use));
    if (f === 0) { // the front room, with the stairs in it
      let lo = Math.max(0, Math.min(way - 1, nx - 3)), hi = Math.min(nx - 1, lo + (nd === 1 && nx < 4 ? 1 : 2)); hi = Math.max(hi, way); const more: [number, number][] = [];
      if (up) { const [i, j] = foot(up); lo = Math.min(lo, i); hi = Math.max(hi, i); more.push([up.i, up.j]); for (let k = 0; k <= j; k++) more.push([i, k]); }
      const deep = nd > 4 ? 2 : 1; add('living', [...all.filter(([i, j]) => i >= lo && i <= hi && j < deep), ...more]);
      // the kitchen has the back door
      const at = free().find(([i, j]) => i === back && j === nd - 1) ?? free().find((c) => touches(c, 'living'));
      if (at) { const k = add('kitchen', [at]); if (nx * nd > 8 && free().length > 2) { const next = free().filter((c) => beside(c).some(([i, j]) => i === at[0] && j === at[1])).sort((a, b) => Number(touches(b, 'living')) - Number(touches(a, 'living')))[0]; if (next) { of.set(key(...next), k); k.cells.push(next); } } }
    } else add('hall', [head(up!), [up!.i, up!.j]]);
    if (free().length > 1) { const few = (c: [number, number]) => beside(c).filter(([i, j]) => i >= 0 && j >= 0 && i < nx && j < nd && !of.has(key(i, j))).length, near = free().filter((c) => touches(c, 'living', 'kitchen', 'hall')); near.sort((a, b) => few(a) - few(b)); if (near[0]) add('bath', [near[0]]); }
    let beds = 0;
    for (let left = free(); left.length; left = free()) { // the biggest piece that fits from the first square on
      const [i, j] = left[0], open = (w: number, d: number) => { for (let a = 0; a < w; a++) for (let b = 0; b < d; b++) if (i + a >= nx || j + b >= nd || of.has(key(i + a, j + b))) return 0; return w * d; };
      const [w, d] = ([[2, 2], [2, 1], [1, 2], [1, 1]] as const).find(([a, b]) => open(a, b))!, cells: [number, number][] = []; for (let a = 0; a < w; a++) for (let b = 0; b < d; b++) cells.push([i + a, j + b]);
      const use: Use = beds < 1 || (beds < 4 && w * d > 1) ? 'bed' : 'store'; if (use === 'bed') beds++; add(use, cells);
    }
    // walls between the rooms, and a way into each: from the front room or the hall if it can be
    const inner: Partition[] = []; for (const [i, j] of all) for (const row of [true, false]) { const a = of.get(key(i, j)), b = of.get(row ? key(i, j - 1) : key(i - 1, j)); if (a && b && a !== b) inner.push({ i, j, row, way: null }); }
    const stair = up ? key(up.i, up.j) : '', sides = (e: Edge): [string, string] => [key(e.i, e.j), e.row ? key(e.i, e.j - 1) : key(e.i - 1, e.j)], rank: Record<Use, number> = { living: 0, hall: 0, kitchen: 1, store: 3, bed: 4, bath: 9 }, joined = new Set<Room>([rooms[0]]);
    for (;;) {
      let best: Partition | null = null, least = Infinity;
      for (const e of inner) { const [p, q] = sides(e), a = of.get(p)!, b = of.get(q)!; if (p === stair || q === stair || joined.has(a) === joined.has(b)) continue; const from = joined.has(a) ? a : b, c = rank[from.use] + rnd() * 0.8; if (c < least) { least = c; best = e; } }
      if (!best) break; const [p, q] = sides(best), a = of.get(p)!, b = of.get(q)!; joined.add(a); joined.add(b);
      const uses = [a.use, b.use]; best.way = uses.includes('living') && uses.includes('kitchen') && rnd() < 0.6 ? 'open' : 'door';
    }
    out.push({ rooms, inner });
  }
  return out;
}

/** What each room wants, the first things first. */
type Wish = { what: What; slot?: Slot; spot?: Spot; size?: [number, number, number] };
const WISHES: Record<Use, Wish[]> = {
  living: [{ what: 'sofa' }, { what: 'screen', slot: 'tv' }, { what: 'books', slot: 'bookshelf', spot: 'desk' }, { what: 'armchair' }, { what: 'plant', size: [0.48, 0.8, 0.48] }],
  kitchen: [{ what: 'counter', spot: 'cupboard' }, { what: 'stove' }, { what: 'fridge', spot: 'fridge' }],
  bath: [{ what: 'tub' }, { what: 'toilet' }, { what: 'cabinet', spot: 'medicine' }],
  bed: [{ what: 'bed' }, { what: 'nightstand' }, { what: 'dresser', spot: 'dresser' }, { what: 'boxes', size: [0.42, 0.34, 0.56] }],
  store: [{ what: 'rack', spot: 'tools' }, { what: 'rack', spot: 'shelf' }, { what: 'boxes', size: [0.42, 0.34, 0.56] }, { what: 'crate', size: [0.8, 0.75, 0.8] }],
  hall: [{ what: 'cabinet' }],
};
export type Rect = { x0: number; x1: number; d0: number; d1: number };
type Way = NonNullable<Block['to']>;
const meets = (a: Rect, b: Rect) => a.x0 < b.x1 - 1e-6 && a.x1 > b.x0 + 1e-6 && a.d0 < b.d1 - 1e-6 && a.d1 > b.d0 + 1e-6;
const OUT: Record<Way, [number, number]> = { 'x+': [1, 0], 'x-': [-1, 0], 'd+': [0, 1], 'd-': [0, -1] };
const WALL = 0.22, HALF = 0.65, GRID = 0.25, BODY = 0.27;

/** One storey, measured in the house's own frame. `windows`: the squares' outside edges with glass in them, as `side:n` (0 front, 1 right, 2 back, 3 left). */
export type Ground = { w: number; d: number; nx: number; nd: number; way: number | null; back: number | null; up: Up | null; /** The stairs come up here, not go up. */ top: boolean; windows: Set<string> };
/** The walls between the rooms, as they stand: across the house behind their line, into it left of theirs. */
export const wallsIn = (s: Storey, { w, d }: { w: number; d: number }): Rect[] => s.inner.filter((e) => e.way !== 'open').flatMap((e) => {
  const r: Rect = e.row ? { x0: e.i * w, x1: (e.i + 1) * w, d0: e.j * d, d1: e.j * d + WALL } : { x0: e.i * w - WALL, x1: e.i * w, d0: e.j * d, d1: (e.j + 1) * d };
  if (!e.way) return [r];
  const m = e.row ? (r.x0 + r.x1) / 2 : (r.d0 + r.d1) / 2; return e.row ? [{ ...r, x1: m - HALF }, { ...r, x0: m + HALF }] : [{ ...r, d1: m - HALF }, { ...r, d0: m + HALF }];
});

export function furnish(s: Storey, g: Ground, rnd: () => number): Block[] {
  const { w, d, nx, nd, up } = g, W = w * nx, D = d * nd, blocks: Block[] = [], clear: Rect[] = [], goals: { x: number; d: number }[] = [], walls: Rect[] = [...wallsIn(s, g), { x0: 0, x1: W, d0: 0, d1: WALL }, { x0: 0, x1: W, d0: D - WALL, d1: D }, { x0: 0, x1: WALL, d0: 0, d1: D }, { x0: W - WALL, x1: W, d0: 0, d1: D }], solid: Rect[] = [];
  /** Room to go through a door at (x, d) both ways, and for it to swing in towards (a, b). */
  const door = (x: number, dd: number, a: number, b: number) => {
    const far = 1.05, wide = HALF + 0.05; clear.push(a ? { x0: x - far, x1: x + far, d0: dd - wide, d1: dd + wide } : { x0: x - wide, x1: x + wide, d0: dd - far, d1: dd + far });
    const u = b === -1 ? HALF : -HALF, m = 0.14, long = 1.55; // the leaf, standing open
    clear.push(a ? { x0: Math.min(x, x + a * long), x1: Math.max(x, x + a * long), d0: dd + u - m, d1: dd + u + m } : { x0: x + u - m, x1: x + u + m, d0: Math.min(dd, dd + b * long), d1: Math.max(dd, dd + b * long) });
    if (a) goals.push({ x: x - 0.5, d: dd }, { x: x + 0.5, d: dd }); else goals.push({ x, d: dd - 0.5 }, { x, d: dd + 0.5 });
  };
  if (g.way !== null) door((g.way + 0.5) * w, 0, 0, 1); if (g.back !== null) door((g.back + 0.5) * w, D, 0, -1);
  for (const e of s.inner) if (e.way === 'door') { if (e.row) door((e.i + 0.5) * w, e.j * d, 0, 1); else door(e.i * w, (e.j + 0.5) * d, -1, 0); } else if (e.way) clear.push(e.row ? { x0: e.i * w + 0.4, x1: (e.i + 1) * w - 0.4, d0: e.j * d - 0.5, d1: e.j * d + 0.5 } : { x0: e.i * w - 0.5, x1: e.i * w + 0.5, d0: e.j * d + 0.4, d1: (e.j + 1) * d - 0.4 });
  if (up) { const c: Rect = { x0: up.i * w, x1: (up.i + 1) * w, d0: up.j * d, d1: (up.j + 1) * d }, k = 1.15; solid.push(c); const low = up.turn === 0 ? { ...c, d1: c.d0, d0: c.d0 - k } : { ...c, x1: c.x0, x0: c.x0 - k }, high = up.turn === 0 ? { ...c, d0: c.d1, d1: c.d1 + k } : { ...c, x0: c.x1, x1: c.x1 + k }, at = g.top ? high : low; clear.push(at); goals.push({ x: (at.x0 + at.x1) / 2, d: (at.d0 + at.d1) / 2 }); }
  const mi = Math.ceil(W / GRID), mj = Math.ceil(D / GRID), blocked = (r: Rect[]) => { const no = new Uint8Array(mi * mj); for (const q of r) for (let j = Math.max(0, Math.floor((q.d0 - BODY) / GRID)); j < mj && (j + 0.5) * GRID < q.d1 + BODY; j++) for (let i = Math.max(0, Math.floor((q.x0 - BODY) / GRID)); i < mi && (i + 0.5) * GRID < q.x1 + BODY; i++) if ((i + 0.5) * GRID > q.x0 - BODY && (j + 0.5) * GRID > q.d0 - BODY) no[j * mi + i] = 1; return no; };
  const hard = blocked([...walls, ...solid]);
  /** Can you still walk to every door and everything there is to use, with this one there too? */
  const reach = (more: Rect[], also: { x: number; d: number }[]) => {
    const no = blocked(more); for (let k = 0; k < no.length; k++) no[k] |= hard[k];
    const near = (p: { x: number; d: number }) => { let best = -1, least = 0.42; for (let j = Math.floor(p.d / GRID) - 2; j <= p.d / GRID + 2; j++) for (let i = Math.floor(p.x / GRID) - 2; i <= p.x / GRID + 2; i++) { if (i < 0 || j < 0 || i >= mi || j >= mj || no[j * mi + i]) continue; const far = Math.hypot((i + 0.5) * GRID - p.x, (j + 0.5) * GRID - p.d); if (far < least) { least = far; best = j * mi + i; } } return best; };
    const spots = [...goals, ...also].filter((p) => p.x > 0.2 && p.d > 0.2 && p.x < W - 0.2 && p.d < D - 0.2).map(near); if (spots.includes(-1)) return false;
    const seen = new Uint8Array(no.length), todo = [spots[0]]; if (!todo.length || todo[0] === undefined) return true; seen[spots[0]] = 1;
    while (todo.length) { const c = todo.pop()!, i = c % mi; for (const [q, ok] of [[c - 1, i > 0], [c + 1, i < mi - 1], [c - mi, c >= mi], [c + mi, c + mi < no.length]] as const) if (ok && !no[q] && !seen[q]) { seen[q] = 1; todo.push(q); } }
    return spots.every((c) => seen[c]);
  };
  for (const room of s.rooms) {
    const mine = new Set(room.cells.map(([i, j]) => key(i, j))), holds = (r: Rect) => [[r.x0, r.d0], [r.x1, r.d0], [r.x0, r.d1], [r.x1, r.d1], [(r.x0 + r.x1) / 2, (r.d0 + r.d1) / 2]].every(([x, b]) => mine.has(key(Math.floor(x / w), Math.floor(b / d))));
    /** The edges of the room: `at` its wall's face, and the way out of the wall. */
    const edges = room.cells.flatMap(([i, j]) => ([['d+', key(i, j - 1), j === 0 ? `0:${i}` : ''], ['d-', key(i, j + 1), j === nd - 1 ? `2:${i}` : ''], ['x+', key(i - 1, j), i === 0 ? `3:${j}` : ''], ['x-', key(i + 1, j), i === nx - 1 ? `1:${j}` : '']] as [Way, string, string][]).filter(([, o]) => !mine.has(o)).map(([to, , side]) => {
      const out = side !== '', deep = to[0] === 'd', from = deep ? i * w : j * d, long = deep ? w : d;
      const face = to === 'd+' ? j * d + WALL : to === 'd-' ? (j + 1) * d - (out ? WALL : 0) : to === 'x+' ? i * w + (out ? WALL : 0) : (i + 1) * w - WALL;
      return { to, face, from, long, glass: side !== '' && g.windows.has(side) };
    }));
    const rectAt = (to: Way, face: number, mid: number, wide: number, deep: number): Rect => to === 'd+' ? { x0: mid - wide / 2, x1: mid + wide / 2, d0: face, d1: face + deep } : to === 'd-' ? { x0: mid - wide / 2, x1: mid + wide / 2, d0: face - deep, d1: face } : to === 'x+' ? { x0: face, x1: face + deep, d0: mid - wide / 2, d1: mid + wide / 2 } : { x0: face - deep, x1: face, d0: mid - wide / 2, d1: mid + wide / 2 };
    const front = (r: Rect, to: Way, k: number): Rect => { const [a, b] = OUT[to]; return a ? { ...r, x0: a > 0 ? r.x1 : r.x0 - k, x1: a > 0 ? r.x1 + k : r.x0 } : { ...r, d0: b > 0 ? r.d1 : r.d0 - k, d1: b > 0 ? r.d1 + k : r.d0 }; }, middle = (r: Rect) => ({ x: (r.x0 + r.x1) / 2, d: (r.d0 + r.d1) / 2 });
    const put = (what: What, r: Rect, to: Way, y1: number, spot?: Spot, stand = 0): boolean => {
      if (!holds(r) || [...walls, ...solid, ...clear].some((q) => meets(q, r))) return false;
      const before = stand ? front(r, to, stand) : null, goal = before && middle(before); if (before && [...walls, ...solid].some((q) => meets(q, before))) return false;
      if (!reach([...solid.slice(up ? 1 : 0), r], goal ? [goal] : [])) return false;
      solid.push(r); if (before) clear.push(before); if (goal) goals.push(goal); blocks.push({ what, ...r, y0: 0, y1, to, spot }); return true;
    };
    const made: Partial<Record<What, { r: Rect; to: Way }>> = {}, big = room.cells.length;
    for (const { what, slot: named, spot, size } of WISHES[room.use]) {
      if (what === 'nightstand' && !made.bed) continue;
      if (big < 2 && (what === 'armchair' || what === 'crate' || (what === 'books' && room.use === 'living' && rnd() < 0.5))) continue;
      const s_ = named ?? (what as Slot), [wide, high, deep] = size ?? slot(s_).size, tries: { r: Rect; to: Way; c: number }[] = [], wideNow = what === 'counter' && big < 2 ? 1.2 : wide;
      for (const e of edges) {
        const mids = [e.from + WALL + wideNow / 2 + 0.02, e.from + e.long - WALL - wideNow / 2 - 0.02]; for (let t = e.from + 0.25; t < e.from + e.long; t += 0.25) mids.push(t);
        mids.forEach((mid, n) => {
          if (e.glass && high > 1.12 && Math.abs(mid - e.from - e.long / 2) < wideNow / 2 + 0.55) return; // never across a window
          const r = rectAt(e.to, e.face + (e.to[1] === '+' ? 0.02 : -0.02), mid, wideNow, deep), m = middle(r); let c = rnd() * 0.7 - (n < 2 ? 0.5 : 0);
          const by = (o: What, k: number) => { const q = made[o]; if (q) c += Math.min(6, Math.hypot(middle(q.r).x - m.x, middle(q.r).d - m.d)) * k; };
          if (what === 'screen' && made.sofa) { const q = made.sofa, [a, b] = OUT[q.to], f = middle(q.r), ahead = (m.x - f.x) * a + (m.d - f.d) * b, off = Math.abs((m.x - f.x) * b) + Math.abs((m.d - f.d) * a); c += off * 1.6 + (ahead > 1.4 ? Math.abs(ahead - 2.8) : 8) + (OUT[e.to][0] * a + OUT[e.to][1] * b < -0.5 ? 0 : 3); }
          else if (what === 'armchair') by('sofa', 0.5); else if (what === 'stove' || what === 'fridge') { by('counter', 0.8); if (made.counter && made.counter.to !== e.to) c += 0.6; } else if (what === 'nightstand') { by('bed', 2); if (made.bed && made.bed.to !== e.to) c += 4; }
          else if (what === 'sofa' && n < 2) c += 0.5; else if (what === 'bed' && n < 2) c += 0.7;
          tries.push({ r, to: e.to, c });
        });
      }
      tries.sort((a, b) => a.c - b.c); const stand = spot ? 0.6 : what === 'sofa' || what === 'toilet' || what === 'stove' ? 0.45 : 0;
      for (const t of tries.slice(0, 60)) if (put(what, t.r, t.to, size ? size[1] : topOf(s_), spot, stand)) { made[what] = t; break; }
      if (what === 'sofa' && made.sofa) { const { r, to } = made.sofa, [cw, , cd] = slot('coffee_table').size, f = front(r, to, 0.42), m = middle(r), face = to === 'd+' ? f.d1 : to === 'd-' ? f.d0 : to === 'x+' ? f.x1 : f.x0; put('table', rectAt(to, face, to[0] === 'd' ? m.x : m.d, cw, cd), to, topOf('coffee_table')); }
    }
    if (room.use === 'kitchen') { // a table out in the room, or against the wall, with a chair at each end
      const [tw, , td] = slot('table').size, spots: { x: number; d: number; c: number }[] = [], mid = room.cells.reduce((o, [i, j]) => ({ x: o.x + ((i + 0.5) * w) / big, d: o.d + ((j + 0.5) * d) / big }), { x: 0, d: 0 });
      for (const [i, j] of room.cells) for (let a = 0.5; a < w; a += 0.25) for (let b = 0.5; b < d; b += 0.25) { const x = i * w + a, z = j * d + b; spots.push({ x, d: z, c: Math.hypot(x - mid.x, z - mid.d) }); }
      spots.sort((a, b) => a.c - b.c); let done = false;
      for (const p of spots.slice(0, 70)) { for (const to of rnd() < 0.5 ? (['d-', 'x+'] as const) : (['x+', 'd-'] as const)) { const long = to === 'd-', r = rectAt(to, long ? p.d + td / 2 : p.x - td / 2, long ? p.x : p.d, tw, td); if (put('table', r, to, topOf('table'))) {
        const [cw, , cd] = slot('chair').size; for (const [side, look] of long ? ([['d-', 'd+'], ['d+', 'd-']] as [Way, Way][]) : ([['x-', 'x+'], ['x+', 'x-']] as [Way, Way][])) { const f = side === 'd-' ? r.d0 : side === 'd+' ? r.d1 : side === 'x-' ? r.x0 : r.x1, back = f + (side[1] === '+' ? 1 : -1) * (cd - 0.12), at = (long ? p.x : p.d) + (rnd() - 0.5) * 0.4, c = rectAt(look, back, at, cw, cd); const tucked = side === 'd-' ? { ...c, d1: r.d0 } : side === 'd+' ? { ...c, d0: r.d1 } : side === 'x-' ? { ...c, x1: r.x0 } : { ...c, x0: r.x1 }; put('seat', tucked, look, topOf('chair')); }
        done = true; break; } } if (done) break; }
    }
  }
  return blocks;
}
