/** Draws the old arch bridge under and beside its road (`bridge.ts` draws the road itself): white concrete with eighteen winters on it. Where everything is, `arch.ts` says. */
import { DECK_TOP } from '../land/valley/types';
import { COLUMN, EDGE, FOOT, INSET, LITTLE, OUT, RIB, SOLID, BAY, banks, columns, down, inner, joints, outer, towers, type Arch } from './arch';
import type { Kit, Look, V } from './kit';
import { RAIL, RAIL_THICK, type Deck } from './solid';
import type { Bridge } from './square';

const white = (t: number, warm = 1): Look => ({ layer: 'stucco', tint: [t, t * (0.99 - 0.01 * warm), t * (0.97 - 0.03 * warm)], span: 3.4 });
const WHITE = white(1), WORN = white(0.86), GRAY = white(0.62), DIM = white(0.5), BROKEN: Look = { layer: 'concrete', tint: [0.9, 0.85, 0.76] }, RUST: Look = { layer: 'plain', tint: [0.2, 0.075, 0.03], rough: 0.95 }, GLOBE: Look = { layer: 'plain', tint: [0.86, 0.86, 0.8], rough: 0.35 };
const HIGH = RAIL - DECK_TOP;
/** The parapet: how thick its cap is, how far the panels lie back between its posts, how wide a post is, and the ledge under it. */
const CAP = 0.13, BACK = 0.045, POST = 0.42, LEDGE = -0.32;
/** The frame of the parts below is this far under the road, so the dirt that is splashed up from the ground stays off them. */
const BELOW = -24;

export function archOver(k: Kit, b: Bridge, a: Arch, d: Deck, groundAt: (x: number, z: number) => number, rnd: () => number) {
  const L = d.length, H = d.half, W = H - INSET, some = (p: number, q: number) => p + rnd() * (q - p), yaw = Math.atan2(-d.uz, d.ux), rise = (d.y1 - d.y0) / L;
  let zero = 0;
  /** What follows is drawn in a frame this far over the road; rain runs down it from `top`. */
  const frame = (y: number, top: number | null) => { zero = y; k.at(b.a.x, b.a.y + DECK_TOP + y, b.a.z, yaw, rise); k.indoors = false; k.top = top === null ? null : top - y; };
  const rain = (top: number) => { k.top = top - zero; };
  const at = ([x, y, z]: V): V => [x, y - zero, z], face = (p: V[], look: Look, from?: V, facing?: V | V[]) => k.face(p.map(at), look, from && at(from), facing);
  /** A box from corner to corner, without the faces in `not`: (t)op, (b)ottom, (l)eft, (r)ight along the road, and (n)ear, (f)ar across it. */
  const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, look: Look, not = '') => {
    const o: V = [0, 0, 0]; // one picture runs over all of it
    if (!not.includes('f')) face([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], look, o); if (!not.includes('n')) face([[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]], look, o);
    if (!not.includes('r')) face([[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], look, o); if (!not.includes('l')) face([[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], look, o);
    if (!not.includes('t')) face([[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], look, o); if (!not.includes('b')) face([[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], look, o);
  };
  /** The same on both sides of the road: `z0` and `z1` count from its middle outward. */
  const both = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, look: Look, not = '') => { box(x0, x1, y0, y1, z0, z1, look, not); box(x0, x1, y0, y1, -z1, -z0, look, not.replace(/[nf]/g, (c) => (c === 'n' ? 'f' : 'n'))); };
  /** A wall with a curved underside, cut at `xs`, from z0 to z1. `turn`: it runs across the road instead, and z is along it. */
  const curved = (xs: number[], low: (x: number) => number, high: (x: number) => number, z0: number, z1: number, look: Look, under: Look, top: Look | null = null, turn = 0, sides = 'nf') => {
    const p = (x: number, y: number, z: number): V => (turn ? [turn + z, y, -x] : [x, y, z]), way = (x: number, y: number, z: number): V => { const l = Math.hypot(x, y, z); return turn ? [z / l, y / l, -x / l] : [x / l, y / l, z / l]; }, o: V = [0, 0, 0];
    const lie = (f: (x: number) => number, i: number, s: number): V => { const q = xs[Math.max(0, i - 1)], r = xs[Math.min(xs.length - 1, i + 1)]; return way((f(r) - f(q)) * s, -(r - q) * s, 0); };
    for (let i = 0; i + 1 < xs.length; i++) {
      const m = xs[i], n = xs[i + 1], lm = low(m), ln = low(n), hm = high(m), hn = high(n);
      if (sides.includes('f')) face([p(n, ln, z1), p(n, hn, z1), p(m, hm, z1), p(m, lm, z1)], look, o); if (sides.includes('n')) face([p(m, lm, z0), p(m, hm, z0), p(n, hn, z0), p(n, ln, z0)], look, o);
      face([p(m, lm, z0), p(n, ln, z0), p(n, ln, z1), p(m, lm, z1)], under, undefined, [lie(low, i, 1), lie(low, i + 1, 1), lie(low, i + 1, 1), lie(low, i, 1)]);
      if (top) face([p(m, hm, z1), p(n, hn, z1), p(n, hn, z0), p(m, hm, z0)], top, undefined, [lie(high, i, -1), lie(high, i + 1, -1), lie(high, i + 1, -1), lie(high, i, -1)]);
    }
  };
  /** One of the small arches: flat on top and round at its ends, up to `high`. */
  const little = (x0: number, x1: number, high: number, z0: number, z1: number, look: Look, turn = 0, sides = 'nf', steps = 12) => {
    const c = (x0 + x1) / 2, r = (x1 - x0) / 2, xs = Array.from({ length: steps + 1 }, (_, i) => { const u = -Math.cos((Math.PI * i) / steps); return c + r * Math.sign(u) * Math.abs(u) ** 0.8; });
    curved(xs, (x) => LITTLE.spring + (LITTLE.crown - LITTLE.spring) * Math.max(0, 1 - Math.min(1, Math.abs((x - c) / r)) ** 2.5) ** 0.4, () => high, z0, z1, look, GRAY, null, turn, sides);
  };
  /** Something round and upright: how wide it is at every height. */
  const turned = (x: number, z: number, rings: [r: number, y: number][], look: Look, n = 8) => {
    for (let i = 0; i + 1 < rings.length; i++) {
      const [r0, y0] = rings[i], [r1, y1] = rings[i + 1], s = Math.hypot(r1 - r0, y1 - y0) || 1, up = (r0 - r1) / s, out = (y1 - y0) / s;
      for (let j = 0; j < n; j++) {
        const p = (j / n) * Math.PI * 2, q = ((j + 1) / n) * Math.PI * 2, c = (t: number, r: number, y: number): V => [x + Math.cos(t) * r, y, z + Math.sin(t) * r], f = (t: number): V => [Math.cos(t) * out, up, Math.sin(t) * out];
        const low = r0 > 0.001, high = r1 > 0.001; if (low && high) face([c(q, r0, y0), c(p, r0, y0), c(p, r1, y1), c(q, r1, y1)], look, undefined, [f(q), f(p), f(p), f(q)]); else if (low) face([c(q, r0, y0), c(p, r0, y0), c(p, r1, y1)], look, undefined, [f(q), f(p), f(p)]); else face([c(p, r0, y0), c(p, r1, y1), c(q, r1, y1)], look, undefined, [f(p), f(p), f(q)]);
      }
    }
  };
  const ends = towers(a), [l, r] = banks(a, L), spots = joints(a, L);

  // ---- the arch: two ribs from tower to tower, one with the deck in the middle, and struts between them
  frame(BELOW, -0.1);
  const from = a.mid - a.half, to = a.mid + a.half, solid = SOLID * BAY, spread = (p: number, q: number, n: number) => Array.from({ length: n + 1 }, (_, i) => p + ((q - p) * i) / n), low = (t: number) => inner(a, t), over = (t: number) => outer(a, t), flat = () => EDGE;
  for (const s of [-1, 1]) {
    const z0 = s < 0 ? -W : W - RIB, z1 = s < 0 ? RIB - W : W;
    rain(-0.1); curved(spread(a.mid - solid, a.mid + solid, 12), low, flat, z0, z1, WHITE, GRAY);
    rain(-6); curved(spread(from, a.mid - solid, 10), low, over, z0, z1, WHITE, GRAY, WORN); curved(spread(a.mid + solid, to, 10), low, over, z0, z1, WHITE, GRAY, WORN);
  }
  rain(-3); for (let n = -4; n <= 4; n++) { const t = a.mid + n * BAY * 2, y = inner(a, t) + (n ? 0.75 : 0.5); box(t - 0.28, t + 0.28, y - 0.35, y + 0.35, RIB - W, W - RIB, GRAY, 'nf'); }

  // ---- the columns, and the small round arches between them, along the road and across it
  const stand = [...columns(a)], gaps: [number, number][] = [];
  { const row = [from, ...stand.filter((t) => t < a.mid), a.mid - solid]; for (let i = 0; i + 1 < row.length; i++) gaps.push([row[i] + (i ? COLUMN / 2 : 0), row[i + 1] - (i + 2 < row.length ? COLUMN / 2 : 0)]); for (const [p, q] of [...gaps]) gaps.push([2 * a.mid - q, 2 * a.mid - p]); }
  const wide = (bank: { legs: number[]; wall: number }, tower: number) => { const s = Math.sign(bank.wall - tower), row = [tower, ...bank.legs, bank.wall]; for (let i = 0; i + 1 < row.length; i++) { const p = row[i] + (i ? (s * COLUMN) / 2 : 0), q = row[i + 1] - (i + 2 < row.length ? (s * COLUMN) / 2 : 0); gaps.push([Math.min(p, q), Math.max(p, q)]); } };
  wide(l, ends[0][0]); wide(r, ends[1][1]);
  rain(-0.1); for (const [p, q] of gaps) { little(p, q, EDGE, W - COLUMN, W, WHITE); little(p, q, EDGE, -W, COLUMN - W, WHITE); }
  for (const t of [...stand, ...l.legs, ...r.legs]) {
    const on = stand.includes(t), foot = on ? Math.min(over(t - COLUMN / 2), over(t + COLUMN / 2)) - 0.05 : down(d, t - 1, t + 1, W, groundAt);
    if (!on) frame(foot + 1, 0); rain(LITTLE.crown + 1.2); both(t - COLUMN / 2, t + COLUMN / 2, foot, EDGE, W - COLUMN, W, WHITE, 'tb');
    rain(LITTLE.spring + 1); both(t - COLUMN / 2 - 0.08, t + COLUMN / 2 + 0.08, LITTLE.spring - 0.2, LITTLE.spring, W - COLUMN - 0.08, W + 0.08, WORN);
    if (!on) both(t - 0.62, t + 0.62, foot, foot + 1.6, W - 1.02, W + 0.22, WORN, 'b');
    if (!on) frame(BELOW, null); rain(-0.1); little(COLUMN - W, W - COLUMN, EDGE, -0.28, 0.28, GRAY, t, 'nf', 8);
  }

  // ---- the towers: a foot, a shaft with a deep panel in each side between its corners, and on top the wide block
  for (const [x0, x1] of ends) {
    const low = down(d, x0, x1, W, groundAt), w = W + OUT, foot = Math.max(low + 1.6, inner(a, a.mid + a.half) - 0.15), corner = 0.95, top = LITTLE.spring; frame(low + 1.2, null);
    rain(foot + 0.9); both(x0 - FOOT, x1 + FOOT, low, foot, 0, w + FOOT, WORN, 'bn');
    rain(top + 0.6); box(x0 + 0.32, x1 - 0.32, foot, top, -w + 0.16, w - 0.16, WORN, 'tb'); // what lies back in the panels
    for (const [p, q] of [[x0, x0 + corner], [x1 - corner, x1]]) { both(p, q, foot, top, w - RIB - OUT, w, WHITE, 'tb'); both(p - 0.07, q + 0.07, top - 0.22, top, w - RIB - OUT - 0.07, w + 0.07, WORN); }
    box(x0, x1, top - 0.75, top, -w, w, WHITE, 't'); rain(-0.55); box(x0, x1, top, -0.85, -w, w, WHITE, 'tb');
    rain(HIGH + 1.1); both(x0 - 0.02, x1 + 0.02, -1.08, -0.85, W - 0.3, H + 0.12, WORN, 'tn'); // the molding, and the block over it
    const out = H + 0.34, up = HIGH + 0.34; both(x0 - 0.16, x1 + 0.16, -0.85, up, H - RAIL_THICK, out, WHITE); both(x0 - 0.24, x1 + 0.24, up, up + 0.1, H - RAIL_THICK - 0.04, out + 0.08, WORN);
    both(x0 + 0.24, x1 - 0.24, -0.5, up - 0.28, out, out + 0.05, WHITE, 'n'); // its raised panel
    rain(-1); for (const x of [x0 + 0.85, x1 - 0.85]) bracket(x, 0.17, H + 0.1, -1.08, w);
  }

  // ---- the walls at the very ends, where the road comes off the bank
  for (const { at, wall } of [l, r]) { const end = at[at.length - 1], x0 = Math.min(end, wall), x1 = Math.max(end, wall), low = down(d, x0, x1, W, groundAt); frame(low + 1, 0.4); box(x0, x1, low, EDGE, -W, W, WHITE, 'tb'); }

  // ---- under the road: the slab, a beam at every bracket, and the edge that stands out over the ribs
  frame(BELOW, null);
  box(0, L, -0.35, 0, W - H, H - W, DIM, 'tlrnf'); both(0, L, -0.35, 0, H - W, W - COLUMN + 0.05, DIM, 'tlrnf');
  for (const t of spots) if (![...stand, ...l.legs, ...r.legs].includes(t) && t > l.wall && t < r.wall) box(t - 0.16, t + 0.16, -0.95, -0.35, COLUMN - W, W - COLUMN, DIM, 'tnf');
  function bracket(x: number, half: number, out: number, top: number, from: number) { // thick where it leaves the edge, and it runs down into the wall
    const p: [number, number][] = [[out, top], [out, top - 0.27], [from + (out - from) * 0.42, top - 0.66], [from, top - 0.88]];
    for (const s of [-1, 1]) {
      const q = (i: number, e: number): V => [x + e * half * s, p[i][1], p[i][0] * s];
      face([[x + half * s, top, from * s], q(3, 1), q(2, 1), q(1, 1), q(0, 1)], WHITE, undefined, [s, 0, 0]); face([q(0, -1), q(1, -1), q(2, -1), q(3, -1), [x - half * s, top, from * s]], WHITE, undefined, [-s, 0, 0]);
      for (let i = 0; i < 3; i++) face([q(i + 1, -1), q(i + 1, 1), q(i, 1), q(i, -1)], i ? WORN : WHITE);
    }
  }
  rain(0.1); for (const t of spots) if (t > 0.5 && t < L - 0.5) bracket(t, 0.15, H + 0.02, EDGE, W);

  // ---- the parapet: long panels between short posts, a cap on it, and a ledge under it; here and there a piece is gone
  const cuts: [number, number][] = [[0, ends[0][0]], [ends[0][1], ends[1][0]], [ends[1][1], L]], t0 = H - RAIL_THICK;
  rain(HIGH + 0.75);
  for (const [p, q] of cuts) {
    both(p, q, LEDGE, HIGH - CAP, t0 + BACK * 0.6, H - BACK, WHITE, 'tblr'); both(p, q, EDGE, LEDGE, t0, H + 0.1, WORN, 'nlr');
    const here = [p, ...spots.filter((t) => t > p + 0.1 && t < q - 0.1), q];
    for (const t of here.slice(p === 0 ? 0 : 1, q === L ? undefined : -1)) { const m = Math.min(L - POST / 2, Math.max(POST / 2, t)); both(m - POST / 2, m + POST / 2, LEDGE, HIGH - CAP, t0, H, WHITE, 'tb'); both(m - POST / 2 - 0.04, m + POST / 2 + 0.04, HIGH, HIGH + 0.045, t0 - 0.02, H + 0.05, WORN, 'b'); }
    for (let i = 0; i + 1 < here.length; i++) for (const s of [-1, 1]) {
      const m = here[i], n = here[i + 1], cap = (x0: number, x1: number, not: string) => { const [z0, z1] = s > 0 ? [t0 - 0.03, H + 0.06] : [-H - 0.06, 0.03 - t0]; box(x0, x1, HIGH - CAP, HIGH, z0, z1, WORN, not); };
      if (rnd() > 0.16 || n - m < 1.5) { cap(m, n, 'lr'); continue; }
      const x0 = some(m + POST, n - POST - 0.7), x1 = x0 + some(0.35, 0.7), z0 = s > 0 ? t0 : -H, z1 = z0 + RAIL_THICK, dip = HIGH - CAP - some(0.04, 0.16), mid = some(x0 + 0.1, x1 - 0.1); // the edge broke off, down to the iron in it
      cap(m, x0, 'l'); cap(x1, n, 'r');
      for (const [e0, y0, e1, y1] of [[x0, HIGH - 0.05, mid, dip], [mid, dip, x1, HIGH - 0.07]]) { face([[e0, y0, z1], [e1, y1, z1], [e1, y1, z0], [e0, y0, z0]], BROKEN); for (const z of [z0, z1]) { const c: V[] = [[e0, dip - 0.02, z], [e1, dip - 0.02, z], [e1, y1, z], [e0, y0, z]]; face(z === z1 ? c : c.reverse(), BROKEN, undefined, [0, 0, z === z1 ? 1 : -1]); } }
      k.beam(at([x0 - 0.02, HIGH - 0.06, (z0 + z1) / 2]), at([x1 + 0.02, HIGH - 0.075, (z0 + z1) / 2 + 0.02]), 0.022, 0.022, RUST);
    }
  }

  // ---- the slim posts with a globe on top: at the towers, and one more on the way there. One lost its globe, one is snapped off
  const lamps: [number, number, number][] = [...ends.flatMap(([p, q]): [number, number, number][] => [[(p + q) / 2, 1, HIGH + 0.44], [(p + q) / 2, -1, HIGH + 0.44]]), ...[l.legs[0], r.wall].flatMap((t): [number, number, number][] => [[t, 1, HIGH + 0.045], [t, -1, HIGH + 0.045]])];
  frame(BELOW, null);
  lamps.forEach(([x, s, y], i) => {
    const z = s * (H + (i < 4 ? 0.08 : -RAIL_THICK / 2)), h = i < 4 ? 2.65 : 2.4, snapped = i === 6, w = i < 4 ? 0.29 : 0.15;
    if (i < 4) box(x - w, x + w, y, y + 0.22, z - w, z + w, WORN, 'b');
    turned(x, z, snapped ? [[0.17, y], [0.15, y + 0.8], [0.05, y + 1], [0, y + 0.96]] : [[i < 4 ? 0.21 : 0.17, y], [0.13, y + h], [0.2, y + h + 0.05], [0.2, y + h + 0.13], [0.1, y + h + 0.16]], snapped ? WORN : WHITE);
    if (!snapped && i !== 2) turned(x, z, Array.from({ length: 6 }, (_, j): [number, number] => [0.2 * Math.sin((Math.PI * j) / 5), y + h + 0.34 - 0.2 * Math.cos((Math.PI * j) / 5)]), GLOBE);
  });
  k.top = null;
}
