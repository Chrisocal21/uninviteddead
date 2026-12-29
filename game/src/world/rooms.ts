/** Draws the buildings you can go into: walls with real openings, rooms, and what stands in them. */
import { mulberry32 } from '../land/util/rng';
import { AWNINGS, GLASS, HOUSES, ROOFS, look, roof, windowAt, yawOf, type Pair, type V } from './fronts';
import { PARAPET, THICK as T, isWall, type Block, type Inside } from './inside';
import { partition } from './dressing';
import { modelFor } from './furniture';
import { Kit, type Look } from './kit';
import type { PlanName } from './plans';
import type { Plot } from './plots';

const TRIM = look('house_trim', 0.95), BASE = look('concrete', 0.72), BOARD = look('wood', 1, 0.88, 0.72), FELT = look('asphalt', 0.6), DARK = look('wood', 0.35, 0.32, 0.3);
const WOOD = look('wood', 0.62, 0.56, 0.5), PALE = look('plain', 0.52, 0.5, 0.44, 0.55), STEEL = look('plain', 0.24, 0.25, 0.25, 0.45);
/** Outside (null: a house color), inside walls, floor and the sign over the front. */
const STYLE: Record<PlanName, { out: Look | null; walls: Look; floor: Look; sign: Look | null }> = {
  store: { out: look('brick', 0.95, 0.85, 0.78), walls: look('plain', 0.34, 0.29, 0.2), floor: look('planks', 0.42, 0.36, 0.3), sign: AWNINGS[1] },
  house: { out: null, walls: look('plain', 0.36, 0.33, 0.25), floor: look('planks', 0.5, 0.4, 0.31), sign: null },
  diner: { out: look('siding', 0.85, 0.8, 0.7), walls: look('plain', 0.4, 0.33, 0.24), floor: look('concrete', 0.5, 0.44, 0.4), sign: AWNINGS[0] },
  clinic: { out: look('siding', 0.9, 0.9, 0.86), walls: look('plain', 0.4, 0.43, 0.38), floor: look('concrete', 0.62, 0.64, 0.6), sign: AWNINGS[2] },
  workshop: { out: look('tin', 0.9), walls: look('planks', 0.55, 0.47, 0.38), floor: look('concrete', 0.5), sign: null },
};
const CLOTH = [look('plain', 0.2, 0.24, 0.2), look('plain', 0.28, 0.17, 0.13), look('plain', 0.18, 0.21, 0.28), look('plain', 0.3, 0.25, 0.17)], TINS = [look('plain', 0.4, 0.14, 0.1), look('plain', 0.14, 0.24, 0.32), look('plain', 0.5, 0.44, 0.3), look('plain', 0.2, 0.3, 0.16), look('tin', 0.7)];

/** One thing in a room. `part` takes `u` along it and `v` out from its back. */
function furnish({ shell, trim }: Pair, b: Block, rnd: () => number) {
  const to = b.to ?? (b.d1 - b.d0 > b.x1 - b.x0 ? 'x+' : 'd-'), turned = to[0] === 'x', U = turned ? b.d1 - b.d0 : b.x1 - b.x0, V = turned ? b.x1 - b.x0 : b.d1 - b.d0, H = b.y1;
  const part = (k: Kit, u0: number, u1: number, v0: number, v1: number, y0: number, y1: number, l: Look) => {
    const a = to[1] === '+' ? v0 : V - v1, c = to[1] === '+' ? v1 : V - v0, [x0, x1, d0, d1] = turned ? [b.x0 + a, b.x0 + c, b.d0 + u0, b.d0 + u1] : [b.x0 + u0, b.x0 + u1, b.d0 + a, b.d0 + c];
    k.box((x0 + x1) / 2, b.y0 + y0, -(d0 + d1) / 2, x1 - x0, y1 - y0, d1 - d0, l);
  };
  const legs = (h: number, l: Look, t = 0.06) => { for (const u of [0.03, U - 0.03 - t]) for (const v of [0.03, V - 0.03 - t]) part(shell, u, u + t, v, v + t, 0, h, l); };
  /** Drawers or doors on the front, with a pull on each. */
  const fronts = (across: number, down: number, y0: number, y1: number, l: Look) => {
    for (let i = 0; i < across; i++) for (let j = 0; j < down; j++) {
      const w = U / across, h = (y1 - y0) / down, open = rnd() < 0.2 && down > 1 ? 0.14 : 0;
      part(trim, i * w + 0.02, (i + 1) * w - 0.02, V - 0.02, V + 0.015 + open, y0 + j * h + 0.015, y0 + (j + 1) * h - 0.015, l);
      part(trim, (i + 0.5) * w - 0.05, (i + 0.5) * w + 0.05, V + 0.015 + open, V + 0.035 + open, y0 + (j + 0.62) * h, y0 + (j + 0.62) * h + 0.02, STEEL);
    }
  };
  const cloth = CLOTH[Math.floor(rnd() * CLOTH.length)], paint = [look('wood', 0.75, 0.6, 0.48), look('plain', 0.4, 0.4, 0.34), look('green', 0.75)][Math.floor(rnd() * 3)];
  switch (b.what) {
    case 'counter':
      part(shell, 0, U, 0, V - 0.03, 0, H - 0.05, paint); part(shell, -0.02, U + 0.02, -0.0, V + 0.05, H - 0.05, H, look('wood', 0.45, 0.4, 0.36));
      if (b.spot === 'cupboard') fronts(Math.max(1, Math.round(U / 0.55)), 1, 0.1, H - 0.08, paint); break;
    case 'crate': part(shell, 0, U, 0, V, 0, H - b.y0, BOARD); break;
    case 'bench': case 'table': case 'desk': {
      const top = b.what === 'bench' && H < 0.6 ? cloth : WOOD;
      part(shell, 0, U, 0, V, H - 0.07, H, top); legs(H - 0.07, DARK);
      if (b.what === 'desk') { part(shell, 0.04, 0.46, 0.05, V - 0.05, 0.12, H - 0.07, WOOD); for (let j = 0; j < 3; j++) part(trim, 0.06, 0.44, V - 0.05, V - 0.02, 0.15 + j * 0.18, 0.31 + j * 0.18, look('wood', 0.5, 0.42, 0.36)); }
      for (let n = 0; n < 3; n++) if (rnd() < 0.6) { const u = 0.1 + rnd() * (U - 0.4), v = 0.08 + rnd() * Math.max(0.02, V - 0.35), s = 0.07 + rnd() * 0.12; part(trim, u, u + s * 1.4, v, v + s, H, H + 0.03 + rnd() * 0.14, TINS[Math.floor(rnd() * 5)]); }
      break;
    }
    case 'shelf': { // ends, boards, and what the looters left
      for (const u of [0, U / 2 - 0.02, U - 0.04]) part(shell, u, u + 0.04, 0, V, 0, H, WOOD);
      for (let y = 0.12; y < H - 0.1; y += 0.5) {
        part(shell, 0, U, 0, V, y, y + 0.03, WOOD);
        for (let u = 0.15; u < U - 0.3; u += 0.24 + rnd() * 0.3) if (rnd() < 0.38) { const w = 0.08 + rnd() * 0.14, v = 0.04 + rnd() * Math.max(0, V - w - 0.08); part(trim, u, u + w, v, v + w, y + 0.03, y + 0.15 + rnd() * 0.18, TINS[Math.floor(rnd() * 5)]); }
      }
      break;
    }
    case 'books':
      part(shell, 0, U, 0, 0.03, 0, H, WOOD); for (const u of [0, U - 0.04]) part(shell, u, u + 0.04, 0, V, 0, H, WOOD);
      for (let y = 0.05; y < H; y += 0.36) { part(shell, 0, U, 0, V, y, y + 0.03, WOOD); for (let u = 0.05; u < U - 0.1; u += 0.045) if (y < H - 0.3 && rnd() < 0.6) part(trim, u, u + 0.036, 0.04, 0.2 + rnd() * 0.05, y + 0.03, y + 0.2 + rnd() * 0.09, TINS[Math.floor(rnd() * 4)]); }
      break;
    case 'sofa': {
      const back = H > 1 ? 0.14 : 0.24, arm = H > 1 ? 0 : 0.18;
      part(shell, 0, U, 0, V, 0.08, 0.42, cloth); part(shell, 0, U, 0, back, 0.42, H, cloth);
      if (arm) { for (const u of [0, U - arm]) part(shell, u, u + arm, back, V, 0.42, 0.6, cloth); for (const u of [arm, U / 2]) part(trim, u + 0.02, u + U / 2 - arm - 0.02, back, V - 0.03, 0.42, 0.5, { ...cloth, tint: cloth.tint!.map((t) => t * 1.25) as V }); }
      break;
    }
    case 'screen': // an old set on a low stand
      part(shell, 0, U, 0, V, 0, 0.45, WOOD); part(shell, U / 2 - 0.36, U / 2 + 0.36, 0.03, V - 0.06, 0.45, H, DARK); part(trim, U / 2 - 0.3, U / 2 + 0.3, V - 0.06, V - 0.045, 0.52, H - 0.06, GLASS); break;
    case 'bed': {
      part(shell, 0, U, 0, V, 0.12, 0.3, WOOD); part(shell, 0.03, U - 0.03, 0.05, V - 0.03, 0.3, H, PALE); part(shell, 0, U, 0, 0.05, 0, H + 0.45, WOOD);
      part(trim, 0.01, U - 0.01, V * 0.38, V - 0.01, 0.26, H + 0.03, cloth); for (const u of U > 1 ? [0.1, U / 2 + 0.05] : [0.1]) part(trim, u, u + Math.min(0.55, U - 0.2), 0.1, 0.45, H, H + 0.1, PALE); break;
    }
    case 'dresser': part(shell, 0, U, 0, V - 0.02, 0, H, WOOD); fronts(2, 3, 0.08, H - 0.05, look('wood', 0.5, 0.42, 0.36)); break;
    case 'cabinet': part(shell, 0, U, 0, V - 0.02, 0, H - 0.04, PALE); part(shell, -0.01, U + 0.01, 0, V, H - 0.04, H, look('plain', 0.62, 0.62, 0.58, 0.4)); fronts(2, 1, 0.08, H - 0.08, PALE); part(trim, 0.06, U - 0.06, 0, 0.12, 1.35, 1.95, look('plain', 0.3, 0.34, 0.35, 0.2)); break;
    case 'fridge': part(shell, 0, U, 0, V - 0.05, 0, H, PALE); part(shell, 0.01, U - 0.01, V - 0.045, V, 0.06, H * 0.62, PALE); part(shell, 0.01, U - 0.01, V - 0.045, V, H * 0.62 + 0.02, H - 0.01, PALE); for (const y of [H * 0.38, H * 0.68]) part(trim, 0.05, 0.08, V, V + 0.035, y, y + 0.3, STEEL); break;
    case 'stove': part(shell, 0, U, 0, V - 0.02, 0, H - 0.02, PALE); part(shell, 0, U, 0, V, H - 0.02, H, STEEL); part(shell, 0, U, 0, 0.06, H, H + 0.18, PALE); part(trim, 0.07, U - 0.07, V - 0.02, V + 0.005, 0.25, 0.68, GLASS); part(trim, 0.07, U - 0.07, V + 0.005, V + 0.04, 0.73, 0.755, STEEL); for (const u of [0.27, 0.73]) for (const v of [0.3, 0.72]) part(trim, u * U - 0.08, u * U + 0.08, v * V - 0.08, v * V + 0.08, H, H + 0.02, DARK); break;
    case 'tub': part(shell, 0, U, 0, 0.08, 0, H, PALE); part(shell, 0, U, V - 0.08, V, 0, H, PALE); for (const u of [0, U - 0.1]) part(shell, u, u + 0.1, 0.08, V - 0.08, 0, H, PALE); part(shell, 0.1, U - 0.1, 0.08, V - 0.08, 0, 0.16, PALE); break;
    case 'toilet': part(shell, 0.08, U - 0.08, 0.15, V - 0.12, 0, 0.3, PALE); part(shell, 0.02, U - 0.02, 0.15, V, 0.3, H, PALE); part(shell, 0, U, 0, 0.17, 0.36, 0.8, PALE); break;
    case 'stool': part(shell, 0, U, 0, V, H - 0.09, H, cloth); part(shell, U / 2 - 0.035, U / 2 + 0.035, V / 2 - 0.035, V / 2 + 0.035, 0, H - 0.09, STEEL); part(shell, 0.05, U - 0.05, 0.05, V - 0.05, 0, 0.03, STEEL); break;
    case 'tools': part(shell, 0, U, 0, V - 0.02, 0.08, H, look('plain', 0.3, 0.07, 0.05, 0.5)); fronts(1, 5, 0.12, H - 0.04, look('plain', 0.33, 0.08, 0.06, 0.5)); break;
    default: break;
  }
}

/** What makes a house a home, made here: rugs, curtains and pictures. */
function cosy({ trim }: Pair, s: Inside, rnd: () => number, home: () => void) {
  const pick = <V,>(l: V[]) => l[Math.floor(rnd() * l.length)], lighter = (l: Look, k: number): Look => ({ ...l, tint: l.tint!.map((t) => t * k) as V });
  const rug = (x0: number, x1: number, d0: number, d1: number) => { const c = pick(CLOTH), b = 0.12; trim.box((x0 + x1) / 2, 0.002, -(d0 + d1) / 2, x1 - x0, 0.01, d1 - d0, c); trim.box((x0 + x1) / 2, 0.004, -(d0 + d1) / 2, x1 - x0 - b * 2, 0.012, d1 - d0 - b * 2, lighter(pick(CLOTH), 1.3)); };
  home();
  const table = s.blocks.find((b) => b.what === 'table'), bed = s.blocks.find((b) => b.what === 'bed'), wall = partition(s);
  if (table) rug(table.x0 - 0.35, table.x1 + 0.75, table.d0 - 0.45, table.d1 + 0.45);
  if (bed) rug(bed.x0 - 0.7, bed.x0 + 0.3, bed.d0 + 0.35, bed.d1 - 0.35);
  for (const b of wall) { // a landscape on each piece of the wall wide enough, a little crooked
    if (b.x1 - b.x0 < 0.7) continue;
    const x = (b.x0 + b.x1) / 2 + (rnd() - 0.5) * 0.1, w = Math.min(0.75, b.x1 - b.x0 - 0.25), h = w * 0.68, y = 1.42, z = -b.d0, sky = pick([look('plain', 0.42, 0.47, 0.48), look('plain', 0.55, 0.43, 0.28), look('plain', 0.3, 0.36, 0.44)]);
    trim.box(x, y, z + 0.015, w, h, 0.03, DARK).box(x, y + 0.04, z + 0.022, w - 0.08, h - 0.08, 0.03, sky).box(x, y + 0.04, z + 0.024, w - 0.08, h * 0.26, 0.03, look('plain', 0.11, 0.17, 0.1)).box(x - w * 0.14, y + 0.04 + h * 0.26, z + 0.023, w * 0.4, h * 0.2, 0.03, look('plain', 0.2, 0.25, 0.24));
  }
  for (const o of s.outer) {
    trim.at(o.side.a.x, s.floor, o.side.a.z, yawOf(o.side));
    for (const h of o.windows) {
      const c = lighter(pick(CLOTH), 1.5), y0 = h.y0 - 0.03, y1 = h.y1 + 0.1, z = -T - 0.055;
      trim.box((h.from + h.to) / 2, y1, z, h.to - h.from + 0.7, 0.025, 0.025, DARK);
      for (const side of [-1, 1]) {
        if (rnd() < 0.16) continue; // somebody took this one
        const edge = side < 0 ? h.from : h.to, n = 5, w = 0.075;
        for (let i = 0; i < n; i++) trim.box(edge + side * (0.24 - i * w), y0 + rnd() * 0.05, z + (i % 2 ? 0.014 : -0.014), w + 0.012, y1 - y0 - 0.03, 0.03, i % 2 ? c : lighter(c, 0.8));
      }
    }
  }
}

/** Everything in a room of a kit house that has no file of its own: the rest of the furniture, rugs, curtains and pictures. */
export function fillRoom(pair: Pair, s: Inside, seed: number) {
  const home = () => { for (const k of [pair.shell, pair.trim]) k.at(s.front.a.x, s.floor, s.front.a.z, yawOf(s.front)); }; home();
  s.blocks.forEach((b, i) => { if (!isWall(b) && b.what !== 'boards' && !modelFor(b)) furnish(pair, b, mulberry32(seed + i * 131)); });
  cosy(pair, s, mulberry32(seed ^ 0x7e3), home);
}

export function raiseOpen(pair: Pair, s: Inside, q: Plot, groundAt: (x: number, z: number) => number) {
  const { shell, trim } = pair, style = STYLE[s.plan], rnd = mulberry32(q.seed ^ 0x51d), out = style.out ?? HOUSES[Math.floor(rnd() * HOUSES.length)], cover = ROOFS[Math.floor(rnd() * ROOFS.length)], { W, D, ceiling: C, top } = s, flat = q.roof === 'flat';
  const home = () => { for (const k of [shell, trim]) k.at(s.front.a.x, s.floor, s.front.a.z, yawOf(s.front)); };
  const box = (k: Kit, x0: number, x1: number, d0: number, d1: number, y0: number, y1: number, l: Look) => k.box((x0 + x1) / 2, y0, -(d0 + d1) / 2, x1 - x0, y1 - y0, d1 - d0, l);
  home();
  let low = Infinity;
  for (const [x, d] of [[0, 0], [W, 0], [W, D], [0, D], [W / 2, 0], [W / 2, D]]) { const p = s.at(x, d); low = Math.min(low, groundAt(p.x, p.z)); }
  box(shell, -0.02, W + 0.02, -0.02, D + 0.02, low - s.floor - 0.6, -0.03, BASE);
  shell.face([[0, 0, 0], [W, 0, 0], [W, 0, -D], [0, 0, -D]], style.floor);
  shell.face([[0, C, -D], [W, C, -D], [W, C, 0], [0, C, 0]], { ...style.walls, tint: style.walls.tint!.map((v) => v * 0.62) as V });
  if (flat) shell.face([[0, C + 0.3, 0], [W, C + 0.3, 0], [W, C + 0.3, -D], [0, C + 0.3, -D]], FELT);
  s.blocks.forEach((b, i) => {
    if (b.what === 'wall') { // plaster inside; the outside is laid over it below
      const e = 0.012, y1 = flat ? b.y1 : Math.min(b.y1, C);
      if (y1 > b.y0) box(shell, Math.max(e, b.x0), Math.min(W - e, b.x1), Math.max(e, b.d0), Math.min(D - e, b.d1), b.y0, y1, style.walls);
    } else if (b.what === 'inner') box(shell, b.x0, b.x1, b.d0, b.d1, b.y0, b.y1, style.walls);
    else if (b.what !== 'boards' && !modelFor(b)) furnish(pair, b, mulberry32(q.seed + i * 131));
  });
  if (s.plan === 'house') { cosy(pair, s, mulberry32(q.seed ^ 0x7e3), home); home(); }
  if (s.plan === 'store') box(shell, W / 2 - 0.12, W / 2 + 0.12, T, D - T, C - 0.26, C, look('wood', 0.5, 0.45, 0.4));
  // the outside, wall by wall, with frames round every opening. The glass is long gone.
  s.outer.forEach((w, n) => {
    for (const k of [shell, trim]) k.at(w.side.a.x, s.floor, w.side.a.z, yawOf(w.side));
    for (const [a, b, y0, y1] of w.pieces) shell.face([[a, y0, 0], [b, y0, 0], [b, y1, 0], [a, y1, 0]], out, [0, 0, 0]);
    if (out.layer !== 'brick') trim.slab(0, 0.11, 0, top, 0, 0.035, TRIM).slab(w.side.L - 0.11, w.side.L, 0, top, 0, 0.035, TRIM);
    for (const h of w.windows) {
      trim.slab(h.from - 0.1, h.from, h.y0 - 0.1, h.y1 + 0.1, 0, 0.06, TRIM).slab(h.to, h.to + 0.1, h.y0 - 0.1, h.y1 + 0.1, 0, 0.06, TRIM).slab(h.from, h.to, h.y1, h.y1 + 0.1, 0, 0.06, TRIM).slab(h.from - 0.14, h.to + 0.14, h.y0 - 0.1, h.y0, 0, 0.12, TRIM);
      trim.box((h.from + h.to) / 2, h.y0, -0.09, 0.05, h.y1 - h.y0, 0.05, TRIM);
      if (s.plan !== 'store' ? (rnd(), false) : h === w.windows[0] && n === 0) for (let y = h.y0 + 0.1, i = 0; y < h.y1 - 0.1; y += 0.42, i++) shell.beam([h.from - 0.15, y + 0.05 * (i % 2), 0.1], [h.to + 0.15, y + 0.09 * ((i + 1) % 3), 0.1], 0.035, 0.24, BOARD); // somebody boarded it up
    }
    for (let f = 1; f < (flat ? 1 : q.floors); f++) { const n = Math.floor(w.side.L / 3.1); for (let c = 0; c < n; c++) windowAt(pair, ((c + 0.5) * w.side.L) / n, f * q.storey + 0.9, f * q.storey + 2.1, 1, rnd); }
  });
  home();
  for (const { d, out: way, hole: h } of s.doors) { // frames, and steps down
    const z = -d, z1 = z - 0.07 * way; // `way` is into the depth
    for (const [x0, x1, y0, y1] of [[h.from - 0.12, h.from, 0, h.y1 + 0.12], [h.to, h.to + 0.12, 0, h.y1 + 0.12], [h.from, h.to, h.y1, h.y1 + 0.12]]) trim.box((x0 + x1) / 2, y0, (z + z1) / 2, x1 - x0, y1 - y0, 0.07, TRIM);
    const p = s.at((h.from + h.to) / 2, d + way * 1.2), drop = s.floor - groundAt(p.x, p.z), n = Math.max(1, Math.ceil(drop / 0.2));
    for (let i = 0; i < n; i++) { const w = (1.3 * (n - i)) / n; box(shell, h.from - 0.25, h.to + 0.25, way < 0 ? -w : d, way < 0 ? 0 : d + w, -drop - 0.4, (-drop * (n - 1 - i)) / n - (i === n - 1 ? 0.01 : 0), BASE); }
  }
  const { sign } = style;
  if (sign) { shell.slab(0.2, W - 0.2, 2.78, 3.45, 0, 0.1, sign); trim.slab(0.1, W - 0.1, 3.45, 3.58, 0, 0.18, TRIM).slab(0.1, W - 0.1, 2.68, 2.78, 0, 0.14, TRIM); }
  if (flat) trim.slab(-0.05, W + 0.05, PARAPET - 0.35, PARAPET - 0.08, 0, 0.2, TRIM);
  else roof(pair, { ...q, floor: s.floor, top: s.floor + top }, out, cover);
}
