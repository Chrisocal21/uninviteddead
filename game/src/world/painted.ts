/**
 * Letters painted on a wall, as flat pieces with two level edges each, so that a wall can be cut along them: then the paint lies in the wall itself and does not flicker, however far away one stands. Pure rules, no drawing.
 * Only the letters somebody needed are here. In a letter's own space it is 1 high, and `WIDE` wide.
 */

/** Between two heights: its left and its right edge at the lower one and at the upper one. */
export type Slab = { y0: number; y1: number; l0: number; r0: number; l1: number; r1: number };
const S = 0.21, WIDE = 0.74, slab = (y0: number, y1: number, l0: number, r0: number, l1 = l0, r1 = r0): Slab => ({ y0, y1, l0, r0, l1, r1 });
/** How far the round corner of a ring has come in at `y`, for a corner this big. */
const round = (y: number, r: number) => { const t = 1 - Math.min(1, Math.max(0, Math.min(y, 1 - y) / r)); return r * (1 - Math.sqrt(1 - t * t)); };
/** A ring: its left half, its right half and what closes it. `gap`: from where to where the right half is missing. `flat`: its left side is a straight post. */
function ring(gap: [number, number] | null = null, flat = false, from = 0): Slab[] {
  const R = 0.32, r = R - S + 0.05, k = 1 - from, at = [0, 0.03, 0.09, 0.18, S, S + 0.03, S + 0.1, 0.36, ...(gap ?? []), 0.64, 0.9 - S, 0.97 - S, 1 - S, 0.82, 0.91, 0.97, 1].filter((v, i, a) => a.indexOf(v) === i).sort((a, b) => a - b), out: Slab[] = [];
  const outer = (y: number) => round(y, R), inner = (y: number) => S + round((y - S) / (1 - 2 * S), r / (1 - 2 * S)) * 0.8, put = (y0: number, y1: number, l0: number, r0: number, l1: number, r1: number) => out.push(slab(from + y0 * k, from + y1 * k, l0, r0, l1, r1));
  for (let i = 1; i < at.length; i++) {
    const a = at[i - 1], b = at[i], m = (a + b) / 2; if (b - a < 1e-6) continue; const oa = outer(a), ob = outer(b), la = flat ? 0 : oa, lb = flat ? 0 : ob;
    if (m < S || m > 1 - S) { put(a, b, la, WIDE - oa, lb, WIDE - ob); continue; }
    const ia = inner(a), ib = inner(b); put(a, b, la, flat ? S : ia, lb, flat ? S : ib);
    if (!gap || m < gap[0] || m > gap[1]) put(a, b, WIDE - ia, WIDE - oa, WIDE - ib, WIDE - ob);
  }
  return out;
}
const post = (l: number, y0 = 0, y1 = 1) => slab(y0, y1, l, l + S), bar = (y0: number, r = WIDE, l = 0) => slab(y0, y0 + S, l, r);
/** The same letter, squeezed between two heights. */
const between = (all: Slab[], a: number, b: number): Slab[] => all.map((s) => ({ ...s, y0: a + s.y0 * (b - a), y1: a + s.y1 * (b - a) }));
const LETTERS: Record<string, () => Slab[]> = {
  A: () => [slab(0, 1, 0, S * 1.05, WIDE / 2 - S * 0.52, WIDE / 2), slab(0, 1, WIDE - S * 1.05, WIDE, WIDE / 2, WIDE / 2 + S * 0.52), slab(0.2, 0.38, 0.14, WIDE - 0.14)],
  C: () => ring([0.36, 0.64]), D: () => ring(null, true),
  E: () => [post(0), bar(0), bar(0.4, WIDE * 0.86), bar(1 - S)], F: () => [post(0), bar(0.4, WIDE * 0.86), bar(1 - S)],
  G: () => [...ring([0.46, 0.64]), slab(0.33, 0.5, WIDE * 0.5, WIDE)], I: () => [post((WIDE - S) / 2)], L: () => [post(0), bar(0)],
  N: () => [post(0), post(WIDE - S), slab(0, 1, WIDE - S * 1.2, WIDE, 0, S * 1.2)], O: () => ring(),
  R: () => [post(0, 0, 0.45), ...ring(null, true, 0.4), slab(0, 0.42, WIDE - S * 1.1, WIDE + 0.03, WIDE * 0.36, WIDE * 0.36 + S * 1.1)],
  T: () => [post((WIDE - S) / 2), bar(1 - S)], U: () => ring().filter((s) => s.y1 <= 0.361).concat(slab(0.36, 1, 0, S), slab(0.36, 1, WIDE - S, WIDE)),
  B: () => [...between(ring(null, true), 0, 0.55), ...between(ring(null, true), 0.45, 1)], H: () => [post(0), post(WIDE - S), bar(0.4)], P: () => [post(0, 0, 0.45), ...ring(null, true, 0.4)],
  M: () => [post(0, 0, 1), post(WIDE - S, 0, 1), slab(0.3, 1, WIDE / 2 - S * 0.5, WIDE / 2 + S * 0.35, 0, S * 1.1), slab(0.3, 1, WIDE / 2 - S * 0.35, WIDE / 2 + S * 0.5, WIDE - S * 1.1, WIDE)],
  // a ring that is open on the right above and on the left below
  S: () => [...ring().filter((s) => (s.y1 <= S + 1e-6 || s.y0 >= 1 - S - 1e-6 ? true : s.y1 <= 0.5 ? s.l0 + s.r0 > WIDE : s.y0 >= 0.5 && s.l0 + s.r0 < WIDE)), slab(0.36, 0.42, WIDE - S, WIDE, WIDE - S, WIDE), slab(0.58, 0.64, 0, S), slab(0.4, 0.5, 0.12, WIDE, 0.03, WIDE - 0.03), slab(0.5, 0.6, 0.03, WIDE - 0.03, 0, WIDE - 0.12), slab(S, 0.3, 0, S), slab(0.7, 1 - S, WIDE - S, WIDE)],
  W: () => [slab(0, 1, 0.1, 0.1 + S * 0.85, 0, S * 0.85), slab(0, 1, WIDE - 0.1 - S * 0.85, WIDE - 0.1, WIDE - S * 0.85, WIDE), slab(0, 0.75, 0.12, 0.12 + S * 0.8, WIDE / 2 - S * 0.4, WIDE / 2 + S * 0.4), slab(0, 0.75, WIDE - 0.12 - S * 0.8, WIDE - 0.12, WIDE / 2 - S * 0.4, WIDE / 2 + S * 0.4)],
  Y: () => [post((WIDE - S) / 2, 0, 0.47), slab(0.44, 1, (WIDE - S) / 2, (WIDE + S) / 2, 0, S * 1.1), slab(0.44, 1, (WIDE - S) / 2, (WIDE + S) / 2, WIDE - S * 1.1, WIDE)],
};
/** One line of them, `high` tall, its middle at (x, y), and `step` from one letter to the next. `n`: which letter it is of. */
export function written(text: string, x: number, y: number, high: number, step: number): (Slab & { n: number })[] {
  const left = x - ((text.length - 1) * step + WIDE * high) / 2, low = y - high / 2;
  return [...text].flatMap((c, n) => (c === ' ' ? [] : LETTERS[c]().map((s) => { const o = left + n * step; return { n, y0: low + s.y0 * high, y1: low + s.y1 * high, l0: o + s.l0 * high, r0: o + s.r0 * high, l1: o + s.l1 * high, r1: o + s.r1 * high }; })));
}
/** Is this spot in it? */
export const within = (s: Slab, x: number, y: number) => { if (y < s.y0 || y > s.y1) return false; const t = (y - s.y0) / (s.y1 - s.y0); return x >= s.l0 + (s.l1 - s.l0) * t && x <= s.r0 + (s.r1 - s.r0) * t; };
/** Which letters there are, for whoever writes something. */
export const HAS = Object.keys(LETTERS);

/** Cuts a stretch of wall from `x0` to `x1` and `y0` to `y1` along the edges of `slabs`, into pieces that fill it without a gap. `more`: other heights to cut at. */
export function cut<T extends Slab>(x0: number, x1: number, y0: number, y1: number, slabs: readonly T[], more: readonly number[] = []): { y0: number; y1: number; l0: number; r0: number; l1: number; r1: number; /** The ones it lies in. */ of: T[] }[] {
  const mine = slabs.filter((s) => s.y1 > y0 && s.y0 < y1 && Math.max(s.r0, s.r1) > x0 && Math.min(s.l0, s.l1) < x1), out: ReturnType<typeof cut<T>> = [];
  const levels = [y0, y1, ...more, ...mine.flatMap((s) => [s.y0, s.y1])].filter((y) => y >= y0 && y <= y1).sort((a, b) => a - b).filter((y, i, a) => !i || y - a[i - 1] > 1e-4);
  const clamp = (v: number) => Math.min(x1, Math.max(x0, v));
  for (let i = 1; i < levels.length; i++) {
    const a = levels[i - 1], b = levels[i], m = (a + b) / 2, here = mine.filter((s) => s.y0 < m && s.y1 > m), edges: [number, number][] = [[x0, x0], [x1, x1]];
    for (const s of here) for (const [p, q] of [[s.l0, s.l1], [s.r0, s.r1]]) { const on = (y: number) => clamp(p + ((q - p) * (y - s.y0)) / (s.y1 - s.y0)); edges.push([on(a), on(b)]); }
    edges.sort((p, q) => p[0] + p[1] - q[0] - q[1]);
    for (let k = 1; k < edges.length; k++) for (const e of [0, 1] as const) edges[k][e] = Math.max(edges[k][e], edges[k - 1][e]); // where two edges cross within one row, neither may run past the other
    for (let k = 1; k < edges.length; k++) {
      const [p, q] = edges[k - 1], [r, t] = edges[k]; if (r - p < 1e-4 && t - q < 1e-4) continue;
      const x = (p + q + r + t) / 4, of = here.filter((s) => within(s, x, m)), last = out[out.length - 1];
      if (last && last.y0 === a && last.y1 === b && last.r0 === p && last.r1 === q && last.of.length === of.length && last.of.every((s, j) => s === of[j])) { last.r0 = r; last.r1 = t; } else out.push({ y0: a, y1: b, l0: p, r0: r, l1: q, r1: t, of });
    }
  }
  return out;
}
