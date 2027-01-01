/** Letters cut out of metal, as they stand on a public building: each a few straight strokes, drawn into the town's meshes. No picture and no font. */
import type { Kit, Look } from './kit';

type Stroke = [number, number][];
const arc = (cx: number, cy: number, rx: number, ry: number, from: number, to: number, n: number): Stroke => Array.from({ length: n + 1 }, (_, i) => { const a = ((from + ((to - from) * i) / n) * Math.PI) / 180; return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]; });
/** How wide each is, 1 high, and its strokes. */
const SHAPES: Record<string, [wide: number, strokes: Stroke[]]> = {
  0: [0.64, [arc(0.32, 0.5, 0.32, 0.5, 0, 360, 14)]], 1: [0.3, [[[0, 0.78], [0.27, 1], [0.27, 0]]]], 2: [0.62, [[...arc(0.31, 0.7, 0.3, 0.3, 160, -35, 7), [0, 0], [0.62, 0]]]], 3: [0.62, [[...arc(0.3, 0.75, 0.28, 0.25, 150, -80, 7)], arc(0.3, 0.27, 0.31, 0.27, 85, -150, 8)]], 4: [0.68, [[[0.5, 0], [0.5, 1], [0, 0.3], [0.68, 0.3]]]],
  5: [0.62, [[[0.56, 1], [0.08, 1], [0.04, 0.54], ...arc(0.3, 0.32, 0.31, 0.32, 125, -150, 8)]]], 6: [0.64, [[[0.5, 1], [0.06, 0.48]], arc(0.32, 0.31, 0.31, 0.31, 0, 360, 12)]], 7: [0.6, [[[0, 1], [0.6, 1], [0.2, 0]]]], 8: [0.62, [arc(0.31, 0.76, 0.25, 0.24, 0, 360, 12), arc(0.31, 0.27, 0.31, 0.27, 0, 360, 12)]], 9: [0.64, [arc(0.32, 0.69, 0.31, 0.31, 0, 360, 12), [[0.58, 0.52], [0.14, 0]]]],
  B: [0.62, [[[0, 0], [0, 1], [0.32, 1], ...arc(0.32, 0.76, 0.24, 0.24, 90, -90, 5), [0, 0.52]], [[0.3, 0.52], ...arc(0.32, 0.26, 0.3, 0.26, 90, -90, 5), [0, 0]]]], F: [0.54, [[[0.54, 1], [0, 1], [0, 0]], [[0, 0.52], [0.48, 0.52]]]],
  A: [0.82, [[[0, 0], [0.41, 1], [0.82, 0]], [[0.14, 0.32], [0.68, 0.32]]]], C: [0.78, [arc(0.44, 0.5, 0.44, 0.5, 48, 312, 9)]], D: [0.74, [[[0, 0], [0, 1], [0.3, 1], ...arc(0.3, 0.5, 0.44, 0.5, 90, -90, 7), [0, 0]]]], E: [0.56, [[[0.56, 1], [0, 1], [0, 0], [0.56, 0]], [[0, 0.52], [0.5, 0.52]]]],
  G: [0.84, [[...arc(0.45, 0.5, 0.45, 0.5, 48, 340, 9), [0.88, 0.46], [0.52, 0.46]]]], H: [0.72, [[[0, 0], [0, 1]], [[0.72, 0], [0.72, 1]], [[0, 0.52], [0.72, 0.52]]]], I: [0.06, [[[0.03, 0], [0.03, 1]]]], L: [0.52, [[[0, 1], [0, 0], [0.52, 0]]]], M: [0.86, [[[0, 0], [0, 1], [0.43, 0.3], [0.86, 1], [0.86, 0]]]],
  J: [0.5, [[[0.5, 1], [0.5, 0.26], ...arc(0.25, 0.26, 0.25, 0.26, 0, -160, 6)]]], K: [0.66, [[[0, 0], [0, 1]], [[0.62, 1], [0, 0.42]], [[0.2, 0.6], [0.66, 0]]]],
  N: [0.74, [[[0, 0], [0, 1], [0.74, 0], [0.74, 1]]]], O: [0.92, [arc(0.46, 0.5, 0.46, 0.5, 0, 360, 14)]], Q: [0.92, [arc(0.46, 0.5, 0.46, 0.5, 0, 360, 14), [[0.56, 0.26], [0.9, -0.06]]]], P: [0.6, [[[0, 0], [0, 1], [0.34, 1], ...arc(0.34, 0.74, 0.26, 0.26, 90, -90, 5), [0, 0.48]]]], R: [0.64, [[[0, 0], [0, 1], [0.34, 1], ...arc(0.34, 0.74, 0.26, 0.26, 90, -90, 5), [0, 0.48]], [[0.32, 0.48], [0.64, 0]]]],
  S: [0.62, [[...arc(0.32, 0.75, 0.28, 0.25, 35, 250, 6), ...arc(0.3, 0.26, 0.3, 0.26, 70, -150, 7)]]], T: [0.7, [[[0, 1], [0.7, 1]], [[0.35, 1], [0.35, 0]]]], U: [0.7, [[[0, 1], [0, 0.35], ...arc(0.35, 0.35, 0.35, 0.35, 180, 360, 7), [0.7, 1]]]], V: [0.8, [[[0, 1], [0.4, 0], [0.8, 1]]]], W: [1.12, [[[0, 1], [0.28, 0], [0.56, 0.95], [0.84, 0], [1.12, 1]]]], Y: [0.76, [[[0, 1], [0.38, 0.48], [0.76, 1]], [[0.38, 0.48], [0.38, 0]]]],
};
const GAP = 0.3, SPACE = 0.62;
/** How long a line of them is, 1 high. */
export const longOf = (text: string, gap = GAP) => [...text].reduce((s, l) => s + (l === ' ' ? SPACE + gap - GAP : (SHAPES[l]?.[0] ?? 0) + gap), -gap);
/** A line of letters on a wall that faces +z, its middle at `x`, its foot at `y`, `high` tall. `bold`: how thick a stroke is, as a part of that. `lost`: which of them fell off. `gap`: between two of them, for one that is 1 high. */
export function letters(k: Kit, text: string, x: number, y: number, high: number, z: number, l: Look, bold = 0.14, lost?: (nth: number) => boolean, gap = GAP) {
  let at = x - (longOf(text, gap) * high) / 2; const t = (bold * high) / 2;
  for (const [nth, c] of [...text].entries()) {
    if (c === ' ') { at += (SPACE + gap - GAP) * high; continue; } const s = SHAPES[c]; if (!s) continue;
    if (!lost?.(nth)) for (const line of s[1]) for (let i = 1; i < line.length; i++) {
      const [ax, ay] = line[i - 1], [bx, by] = line[i], d = Math.hypot(bx - ax, by - ay) || 1, ux = ((bx - ax) / d) * t, uy = ((by - ay) / d) * t, e = 0.55, p = at + ax * high - ux * e, q = y + ay * high - uy * e, r = at + bx * high + ux * e, v = y + by * high + uy * e;
      k.face([[p + uy, q - ux, z], [r + uy, v - ux, z], [r - uy, v + ux, z], [p - uy, q + ux, z]], l);
    }
    at += (s[0] + gap) * high;
  }
}
