/** The way to you round walls and through doors: how far every spot nearby is from you on foot. Worked out a little each frame. Pure rules. */
import type { Pt } from '../land/valley/types';

const CELL = 0.5, HALF = 800, N = (HALF * 2) / CELL;
/** How far round the target ways are found (m), and spots looked at each frame. */
export const FIELD = 45;
const R = FIELD / CELL, W = R * 2 + 1, EACH = 1500;
const AROUND = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];

export class Route {
  private known = new Uint8Array(N * N); // 0 not looked at yet, 1 open, 2 blocked
  private far = new Uint16Array(W * W); private next = new Uint16Array(W * W); private queue = new Int32Array(W * W);
  private at = { i: 0, j: 0 }; private to = { i: 0, j: 0 }; private head = 0; private tail = 0; private ready = false;
  constructor(private blocked: (x: number, z: number) => boolean) {}

  private cell = (v: number) => Math.floor((v + HALF) / CELL);
  open(i: number, j: number): boolean {
    if (i < 0 || j < 0 || i >= N || j >= N) return false;
    const k = j * N + i;
    if (!this.known[k]) this.known[k] = this.blocked((i + 0.5) * CELL - HALF, (j + 0.5) * CELL - HALF) ? 2 : 1;
    return this.known[k] === 1;
  }

  /** Look again at the spots within `r` of here: something big came or went. */
  forget(x: number, z: number, r: number) { for (let j = Math.max(0, this.cell(z - r)); j <= Math.min(N - 1, this.cell(z + r)); j++) for (let i = Math.max(0, this.cell(x - r)); i <= Math.min(N - 1, this.cell(x + r)); i++) this.known[j * N + i] = 0; }

  /** Go on with the map of ways, and start it over from `target` once it is done. */
  update(target: Pt, each = EACH) {
    if (this.head >= this.tail) {
      if (this.tail) { [this.far, this.next] = [this.next, this.far]; this.at = this.to; this.ready = true; }
      this.to = { i: this.cell(target.x), j: this.cell(target.z) };
      this.next.fill(0); this.head = 0; this.tail = 1; this.queue[0] = R * W + R; this.next[this.queue[0]] = 1;
    }
    for (let n = 0; n < each && this.head < this.tail; n++) {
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
    return moved ? { x: (this.at.i + x - R + 0.5) * CELL - HALF, z: (this.at.j + y - R + 0.5) * CELL - HALF } : null;
  }
}
