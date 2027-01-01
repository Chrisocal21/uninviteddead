/**
 * Where a wall is bare: one flat face, wall or board or door, with no window, trim, pipe or lamp on it. Looked up in what was really drawn (`Kit.each`), so it is right for every front, however it is made.
 * For what people put on walls: paint and paper (`marks.ts`).
 */
import type { Crew } from './fronts';
import type { Kit } from './kit';
import type { Glass } from './panes';
import { along, type Plot, type Side } from './plots';
import { waysOf } from './ways';
import type { Span } from './junk';
import { doorsOf } from './doors';
import type { Inside } from './inside';

/** The walls are looked at in squares this big, up to this high over the floor and this far below it (m). */
const CELL = 0.08, HIGH = 3.4, LOW = 0.2;
/** A face this near in depth is the same one (m). Looked at from this far in front of the wall to this far back in it. */
const SAME = 0.014, ON = 0.6, IN = 0.12, /** A post or a rail up to this far out hides what is behind it (m), and so much of a spot may be hidden. */ VEIL = 3.2, HIDDEN = 0.15;
export type Spot = { /** Metres along the side. */ u: number; /** How far in front of the wall the face there is. */ out: number; /** What color it is there (linear). */ tone: Tone };
export type Tone = [number, number, number];
/** What the photos of walls and doors are like on the whole (linear): the mean of each file. Those that are not here are pale and get their color from the paint. */
const PHOTO: Partial<Record<string, Tone>> = { brick: [0.178, 0.102, 0.078], cedar: [0.259, 0.14, 0.082], concrete: [0.231, 0.229, 0.207], panel: [0.185, 0.096, 0.048], planks: [0.285, 0.237, 0.18], plywood: [0.349, 0.24, 0.15], shakes: [0.228, 0.19, 0.145], stone: [0.344, 0.329, 0.294], tin: [0.208, 0.161, 0.132], wood: [0.16, 0.131, 0.101], siding: [0.59, 0.554, 0.482], paint: [0.588, 0.556, 0.479], plain: [0.818, 0.818, 0.818] }, PALE: Tone = [0.69, 0.68, 0.65];
export type Bare = {
  /** The nearest spot to `u` metres along side `k` where `w` metres are one flat face from `y0` to `y1` over the floor, no more than `reach` away, or null. `gaps`: this share of it may lie further back, as between boards. */
  room(k: number, u: number, w: number, y0: number, y1: number, reach: number, gaps?: number): Spot | null;
};
/** `drawn`: the two kits a building is in, and from where to where (`during` in `junk.ts`). `floor`: how high its floor is. */
export function bareOf(shell: Kit, trim: Kit, drawn: Span, sides: readonly Side[], floor: number): Bare {
  const rows = Math.ceil((HIGH + LOW) / CELL), walls = sides.map((s) => { const n = Math.max(1, Math.ceil(s.L / CELL)); return { s, n, /** The outermost thing there, and the outermost flat face that covers the whole square. */ top: new Float32Array(n * rows).fill(-9), face: new Float32Array(n * rows).fill(-9), veil: new Uint8Array(n * rows), /** Its color, by its number in `tones`. */ hue: new Uint16Array(n * rows) }; });
  const tones: Tone[] = [], known = new Map<string, number>(), toneOf = (k: Kit, corner: number) => { const { layer, tint } = k.paintAt(corner), key = `${layer} ${tint}`; let i = known.get(key); if (i === undefined) { const p = PHOTO[layer] ?? PALE; known.set(key, i = tones.push([p[0] * tint[0], p[1] * tint[1], p[2] * tint[2]]) - 1); } return i; };
  const see = (kit: Kit) => (t: Float32Array, corner: number) => {
    const low = Math.min(t[1], t[4], t[7]) - floor, high = Math.max(t[1], t[4], t[7]) - floor; if (low > HIGH || high < -LOW) return; let tone: number | undefined;
    for (const { s, n, top, face, veil, hue } of walls) {
      let u0 = Infinity, u1 = -Infinity, lo = Infinity, hi = -Infinity; for (let k = 0; k < 9; k += 3) { const x = t[k] - s.a.x, z = t[k + 2] - s.a.z, u = x * s.ux + z * s.uz, out = z * s.ux - x * s.uz; u0 = Math.min(u0, u); u1 = Math.max(u1, u); lo = Math.min(lo, out); hi = Math.max(hi, out); }
      if (u1 < 0 || u0 > s.L || hi < -IN || lo > VEIL) continue; const flat = hi - lo < 0.004, before = lo > ON;
      const a = Math.max(0, Math.floor(u0 / CELL + (flat ? 0.5 : 0))), b = Math.min(n, Math.ceil(u1 / CELL - (flat ? 0.5 : 0))), c = Math.max(0, Math.floor((low + LOW) / CELL + (flat ? 0.5 : 0))), d = Math.min(rows, Math.ceil((high + LOW) / CELL - (flat ? 0.5 : 0)));
      for (let j = c; j < d; j++) for (let i = a; i < b; i++) { const at = j * n + i; if (before) { veil[at] = 1; continue; } if (hi > top[at]) top[at] = hi; if (flat && hi > face[at]) { face[at] = hi; hue[at] = tone ??= toneOf(kit, corner); } }
    }
  };
  shell.each(...drawn.shell, see(shell)); trim.each(...drawn.trim, see(trim));
  return {
    room(k, u, w, y0, y1, reach, gaps = 0) {
      const { s, n, top, face, veil, hue } = walls[k], from = Math.max(0, Math.floor((y0 + LOW) / CELL)), to = Math.min(rows, Math.ceil((y1 + LOW) / CELL)), half = w / 2;
      const look = (m: number): number | null => {
        if (m - half < 0.05 || m + half > s.L - 0.05) return null; const a = Math.max(0, Math.floor((m - half) / CELL)), b = Math.min(n, Math.ceil((m + half) / CELL)); let most = -9, over = -9, back = 0, hid = 0;
        for (let i = a; i < b; i++) for (let j = from; j < to; j++) { most = Math.max(most, face[j * n + i]); over = Math.max(over, top[j * n + i]); } if (most < -1 || over > most + SAME) return null;
        for (let i = a; i < b; i++) for (let j = from; j < to; j++) { if (face[j * n + i] < most - SAME) back++; hid += veil[j * n + i]; }
        const all = (b - a) * (to - from); return back <= gaps * all && hid <= HIDDEN * all ? most : null;
      };
      const mean = (m: number): Tone => { const sum: Tone = [0, 0, 0], a = Math.max(0, Math.floor((m - half) / CELL)), b = Math.min(n, Math.ceil((m + half) / CELL)); for (let i = a; i < b; i++) for (let j = from; j < to; j++) tones[hue[j * n + i]]?.forEach((v, c) => { sum[c] += v / ((b - a) * (to - from)); }); return sum; };
      for (let d = 0; d <= reach; d += CELL) for (const m of d ? [u - d, u + d] : [u]) { const out = look(m); if (out !== null) return { u: m, out, tone: mean(m) }; } return null;
    },
  };
}
/** What a building gives to write on: how high its floor is, and where its walls are bare. `leaf`: its front door stays shut. */
export type Canvas = { floor: number; bare: Bare; leaf: boolean; /** Its windows, the whole ones. */ glass: Glass[] };
/** How far back in the wall `waysView.ts` hangs its glass (m). */
const BACK = 0.09;
/** `open`: if you can go into it. `since`: how many sheets of glass there were before it. */
export function canvasOf({ shell, trim, panes, years }: Crew, drawn: Span, q: Plot, open: Inside | null, since: number): Canvas {
  const own = open ? waysOf([open], doorsOf([open]), undefined, [years]).filter((w) => !w.door && w.glass).map(({ key, side, hole: { from, to, y0, y1 } }): Glass => ({ ...along(side, from, -BACK), y: open.floor + y0, ux: side.ux, uz: side.uz, w: to - from, h: y1 - y0, way: key })) : [];
  let bare: Bare | null = null; // looked at the first time somebody asks: most walls are never written on
  return { floor: q.floor, bare: { room: (...at) => (bare ??= bareOf(shell, trim, drawn, q.sides, q.floor)).room(...at) }, leaf: !open, glass: [...panes.whole(since), ...own] };
}

/** The shaft of a pole as it was drawn: its middle at the foot and at the top, and how thick it is there (half, m). The first fourteen triangles of a pole are its shaft. */
export type Shaft = { a: [number, number, number]; b: [number, number, number]; ra: number; rb: number };
export function shaftOf(shell: Kit, drawn: Span): Shaft | null {
  const all = new Map<string, [number, number, number]>(); shell.each(drawn.shell[0], Math.min(drawn.shell[1], drawn.shell[0] + 42), (t) => { for (let k = 0; k < 9; k += 3) all.set([t[k], t[k + 1], t[k + 2]].map((v) => v.toFixed(3)).join(), [t[k], t[k + 1], t[k + 2]]); });
  const p = [...all.values()].sort((a, b) => a[1] - b[1]); if (p.length !== 14) return null;
  const mid = (r: typeof p) => r.reduce<[number, number, number]>((m, v) => [m[0] + v[0] / 7, m[1] + v[1] / 7, m[2] + v[2] / 7], [0, 0, 0]), a = mid(p.slice(0, 7)), c = mid(p.slice(7)), far = (m: number[], v: number[]) => Math.hypot(m[0] - v[0], m[1] - v[1], m[2] - v[2]);
  return { a, b: c, ra: far(a, p[0]), rb: far(c, p[13]) };
}
/** All there is to write on: the buildings, by plot, and the poles. */
export type Canvases = { walls: Map<number, Canvas>; poles: Shaft[] };
