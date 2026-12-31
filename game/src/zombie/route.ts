/** The way to you round walls and through doors: how far every spot nearby is from you on foot. Worked out a little each frame. Pure rules. */
import type { Pt } from '../land/valley/types';

const CELL = 0.5;
/**
 * What is known of the ground is kept in blocks of 32 m, each made when somebody first comes there, so it costs nothing to have more land. `BLOCK`: cells to a side of one, as a power of two.
 * `SIDE`: so many blocks to a side of the most there can ever be (8 km across).
 */
const BLOCK = 6, MASK = (1 << BLOCK) - 1, SIDE = 256, OFF = (SIDE / 2) << BLOCK, N = SIDE << BLOCK;
/** How far round the target ways are found (m), and spots looked at each frame. */
export const FIELD = 45;
const R = FIELD / CELL, W = R * 2 + 1, EACH = 1500;
const AROUND = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];

export class Route {
  private known: (Uint8Array | undefined)[]; // 0 not looked at yet, 1 open, 2 blocked
  private far = new Uint16Array(W * W); private next = new Uint16Array(W * W); private queue = new Int32Array(W * W);
  /** How many spots were looked at for the first time. */ private fresh = 0;
  private at = { i: 0, j: 0 }; private to = { i: 0, j: 0 }; private head = 0; private tail = 0; private ready = false;
  /** `same`: another one that walks the same ground, towards somebody else. They look at each spot only once between them. */
  constructor(private blocked: (x: number, z: number) => boolean, same?: Route) { this.known = same?.known ?? new Array<Uint8Array | undefined>(SIDE * SIDE).fill(undefined); }

  private cell = (v: number) => Math.floor(v / CELL) + OFF;
  /** Can you stand there? */
  free(x: number, z: number): boolean { return this.open(this.cell(x), this.cell(z)); }
  private open(i: number, j: number): boolean {
    if (i < 0 || j < 0 || i >= N || j >= N) return false;
    const b = (j >> BLOCK) * SIDE + (i >> BLOCK), all = (this.known[b] ??= new Uint8Array(1 << (2 * BLOCK))), k = ((j & MASK) << BLOCK) | (i & MASK);
    if (!all[k]) { this.fresh++; all[k] = this.blocked((i + 0.5 - OFF) * CELL, (j + 0.5 - OFF) * CELL) ? 2 : 1; }
    return all[k] === 1;
  }

  /** Look again at the spots within `r` of here: something big came or went. */
  forget(x: number, z: number, r: number) { for (let j = Math.max(0, this.cell(z - r)); j <= Math.min(N - 1, this.cell(z + r)); j++) for (let i = Math.max(0, this.cell(x - r)); i <= Math.min(N - 1, this.cell(x + r)); i++) { const all = this.known[(j >> BLOCK) * SIDE + (i >> BLOCK)]; if (all) all[((j & MASK) << BLOCK) | (i & MASK)] = 0; } }

  /** Go on with the map of ways, and start it over from `target` once it is done. `most`: no more than this many spots nobody has looked at before, as those take a while. */
  update(target: Pt, most = Infinity, each = EACH) {
    this.fresh = 0;
    if (this.head >= this.tail) {
      if (this.tail) { [this.far, this.next] = [this.next, this.far]; this.at = this.to; this.ready = true; }
      this.to = { i: this.cell(target.x), j: this.cell(target.z) };
      this.next.fill(0); this.head = 0; this.tail = 1; this.queue[0] = R * W + R; this.next[this.queue[0]] = 1;
    }
    for (let n = 0; n < each && this.head < this.tail && this.fresh < most; n++) {
      const c = this.queue[this.head++], x = c % W, y = (c - x) / W;
      for (let k = 0; k < 4; k++) {
        const a = x + AROUND[k][0], b = y + AROUND[k][1], e = b * W + a;
        if (a < 0 || b < 0 || a >= W || b >= W || this.next[e] || !this.open(this.to.i + a - R, this.to.j + b - R)) continue;
        this.next[e] = this.next[c] + 1; this.queue[this.tail++] = e;
      }
    }
  }

  /** Nothing in the way of a straight walk? */
  clear(a: Pt, b: Pt): boolean {
    const d = Math.hypot(b.x - a.x, b.z - a.z), n = Math.ceil(d / 0.35);
    for (let k = 1; k < n; k++) if (!this.open(this.cell(a.x + ((b.x - a.x) * k) / n), this.cell(a.z + ((b.z - a.z) * k) / n))) return false;
    return true;
  }

  /** A way on foot between any two spots, as turning points, or null. Looks at no more than `most` spots, so ask seldom. */
  path(from: Pt, to: Pt, most = 9000): Pt[] | null {
    const a = this.cell(from.x) + this.cell(from.z) * N, i1 = this.cell(to.x), j1 = this.cell(to.z), came = new Map<number, number>([[a, -1]]), line = [a];
    for (let n = 0; n < line.length && n < most; n++) {
      const c = line[n], i = c % N, j = (c - i) / N;
      if (Math.abs(i - i1) < 2 && Math.abs(j - j1) < 2) { const out: Pt[] = []; for (let k = c; k !== a && k !== -1; k = came.get(k)!) out.push({ x: ((k % N) + 0.5 - OFF) * CELL, z: (Math.floor(k / N) + 0.5 - OFF) * CELL }); return [...out.reverse(), { x: to.x, z: to.z }]; }
      for (let k = 0; k < 4; k++) { const u = i + AROUND[k][0], w = j + AROUND[k][1], e = u + w * N; if (came.has(e) || !this.open(u, w)) continue; came.set(e, c); line.push(e); }
    }
    return null;
  }

  /** Where to step next from here towards the target, or null if no way is known. */
  step(from: Pt): Pt | null {
    if (!this.ready) return null;
    let x = this.cell(from.x) - this.at.i + R, y = this.cell(from.z) - this.at.j + R, moved = false;
    for (let hop = 0; hop < 3; hop++) { // look three spots on, so the path is smooth
      let best = x >= 0 && y >= 0 && x < W && y < W ? this.far[y * W + x] || Infinity : Infinity, bx = x, by = y;
      for (const [a, b] of AROUND) {
        const u = x + a, v = y + b, f = u >= 0 && v >= 0 && u < W && v < W ? this.far[v * W + u] : 0;
        if (!f || f >= best || (a && b && !(this.far[y * W + u] && this.far[v * W + x]))) continue; // never cut a corner
        best = f; bx = u; by = v;
      }
      if (bx === x && by === y) break;
      x = bx; y = by; moved = true;
    }
    return moved ? { x: (this.at.i + x - R + 0.5 - OFF) * CELL, z: (this.at.j + y - R + 0.5 - OFF) * CELL } : null;
  }
}
