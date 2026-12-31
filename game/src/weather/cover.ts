/** What keeps the rain off: the highest thing over each quarter of a metre, out of the shapes of the town itself, so a porch, an awning and a bridge count as they are drawn. Pure rules, no drawing. */
import { isDeck, isRoof, over, pitch, type Piece } from '../build/pieces';

/** The corners of triangles, three numbers each, and which three make one. */
export type Shapes = { at: ArrayLike<number>; of: ArrayLike<number> };
/** One cell, and one tile of them (m). */
export const FINE = 0.25, TILE = 16;
const N = TILE / FINE, NONE = -Infinity, key = (i: number, j: number) => (i + 4096) * 8192 + (j + 4096);

export class Cover {
  private bins = new Map<number, number[]>(); private tiles = new Map<number, Float32Array>(); private mine = new Map<number, number>(); private mark = '';
  /** Null: you are not in a truck. Otherwise its cab: a box, turned. */ cab: { x: number; z: number; yaw: number; wide: number; long: number; top: number } | null = null;
  constructor(private town: Shapes) {
    const { at, of } = town;
    for (let t = 0; t < of.length; t += 3) {
      const [a, b, c] = [of[t] * 3, of[t + 1] * 3, of[t + 2] * 3], flat = Math.abs((at[b] - at[a]) * (at[c + 2] - at[a + 2]) - (at[c] - at[a]) * (at[b + 2] - at[a + 2])) / 2;
      if (flat < 0.01) continue; // a wall, or a thing too small to stand under
      const x0 = Math.floor(Math.min(at[a], at[b], at[c]) / TILE), x1 = Math.floor(Math.max(at[a], at[b], at[c]) / TILE), z0 = Math.floor(Math.min(at[a + 2], at[b + 2], at[c + 2]) / TILE), z1 = Math.floor(Math.max(at[a + 2], at[b + 2], at[c + 2]) / TILE);
      for (let i = x0; i <= x1; i++) for (let j = z0; j <= z1; j++) { const k = key(i, j), l = this.bins.get(k); if (l) l.push(t); else this.bins.set(k, [t]); }
    }
  }
  /** Works out one tile round here that is not done yet, so the first rain does not do them all at once. True when there was one. */
  ready(x: number, z: number, far: number): boolean {
    for (let i = Math.floor((x - far) / TILE); i <= Math.floor((x + far) / TILE); i++) for (let j = Math.floor((z - far) / TILE); j <= Math.floor((z + far) / TILE); j++) if (!this.tiles.has(key(i, j))) { this.tile(i, j); return true; }
    return false;
  }
  private tile(i: number, j: number): Float32Array {
    const out = new Float32Array(N * N).fill(NONE), { at, of } = this.town, ox = i * TILE + FINE / 2, oz = j * TILE + FINE / 2; this.tiles.set(key(i, j), out);
    for (const t of this.bins.get(key(i, j)) ?? []) {
      const a = of[t] * 3, b = of[t + 1] * 3, c = of[t + 2] * 3, ax = at[a], az = at[a + 2], bx = at[b], bz = at[b + 2], cx = at[c], cz = at[c + 2], d = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz);
      const u0 = Math.max(0, Math.floor((Math.min(ax, bx, cx) - ox) / FINE)), u1 = Math.min(N - 1, Math.ceil((Math.max(ax, bx, cx) - ox) / FINE)), v0 = Math.max(0, Math.floor((Math.min(az, bz, cz) - oz) / FINE)), v1 = Math.min(N - 1, Math.ceil((Math.max(az, bz, cz) - oz) / FINE));
      for (let v = v0; v <= v1; v++) for (let u = u0; u <= u1; u++) {
        const x = ox + u * FINE, z = oz + v * FINE, p = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / d, q = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / d; if (p < -0.001 || q < -0.001 || p + q > 1.001) continue;
        const y = p * at[a + 1] + q * at[b + 1] + (1 - p - q) * at[c + 1]; if (y > out[v * N + u]) out[v * N + u] = y;
      }
    }
    return out;
  }
  /** What you built yourself, and the houses made of the same pieces. Only worked out again when something changed. */
  built(all: readonly Piece[]) {
    let sum = 0; for (const p of all) sum += p.x * 3 + p.y * 7 + p.z; const mark = `${all.length} ${sum.toFixed(2)}`; if (mark === this.mark) return; this.mark = mark; this.mine.clear();
    for (const p of all) {
      const roof = isRoof(p.kind); if (!roof && !(isDeck(p.kind) && p.kind !== 'foundation')) continue; const r = Math.hypot(p.w, p.d) / 2;
      for (let i = Math.floor((p.x - r) / FINE); i <= Math.floor((p.x + r) / FINE); i++) for (let j = Math.floor((p.z - r) / FINE); j <= Math.floor((p.z + r) / FINE); j++) {
        const x = (i + 0.5) * FINE, z = (j + 0.5) * FINE; if (!over(p, x, z)) continue;
        const v = (x - p.x) * Math.sin(p.yaw) + (z - p.z) * Math.cos(p.yaw), y = p.y + (roof ? pitch(p, v) : 0), k = (i + 65536) * 131072 + (j + 65536); if (y > (this.mine.get(k) ?? NONE)) this.mine.set(k, y);
      }
    }
  }
  /** The top of what is over this spot, or null under the open sky. */
  readonly roofAt = (x: number, z: number): number | null => {
    const { cab } = this; let y = NONE;
    if (cab) { const dx = x - cab.x, dz = z - cab.z, s = Math.sin(cab.yaw), c = Math.cos(cab.yaw); if (Math.abs(dx * c - dz * s) < cab.wide / 2 && Math.abs(dx * s + dz * c) < cab.long / 2) y = cab.top; }
    const i = Math.floor(x / TILE), j = Math.floor(z / TILE), t = this.tiles.get(key(i, j)) ?? this.tile(i, j), u = Math.min(N - 1, Math.floor((x - i * TILE) / FINE)), v = Math.min(N - 1, Math.floor((z - j * TILE) / FINE)); y = Math.max(y, t[v * N + u]);
    if (this.mine.size) y = Math.max(y, this.mine.get((Math.floor(x / FINE) + 65536) * 131072 + (Math.floor(z / FINE) + 65536)) ?? NONE);
    return y === NONE ? null : y;
  };
  /** Is this spot dry? `y`: how high your head is. */
  dry(x: number, y: number, z: number): boolean { const top = this.roofAt(x, z); return top !== null && top > y; }
}
