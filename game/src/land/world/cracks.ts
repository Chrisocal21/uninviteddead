/** Where the cracks in the picture of the worn street are, as a small map a plant can read: the spot of a crack in every square hand of it, so grass comes up out of the crack and not beside it. */
import { DataTexture, NearestFilter, RGBAFormat, RepeatWrapping, UnsignedByteType } from 'three/webgpu';

/** Cells along and across the picture, and what `loose` (its alpha) says in a crack: dirt, and no gravel hole. */
export const CELLS: readonly [number, number] = [128, 64];
const DIRT = [88, 176] as const, LEAST = 10;

/** For each cell: how far along and across it the crack is (red and green, 0 to 255), and whether there is one (blue). `px`: four bytes a dot. */
export function cracksOf(px: Uint8Array, w: number, h: number): Uint8Array<ArrayBuffer> {
  const [nx, ny] = CELLS, cw = w / nx, ch = h / ny, out = new Uint8Array(nx * ny * 4);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    let n = 0, best = -1, near = Infinity; const o = (j * nx + i) * 4;
    for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) {
      const at = (j * ch + y) * w + i * cw + x, v = px[at * 4 + 3]; if (v < DIRT[0] || v > DIRT[1]) continue;
      n++; const d = (x - cw / 2) ** 2 + (y - ch / 2) ** 2 - v / 4; if (d < near) { near = d; best = y * cw + x; }
    }
    if (n < LEAST) continue;
    out[o] = Math.round((((best % cw) + 0.5) / cw) * 255); out[o + 1] = Math.round(((Math.floor(best / cw) + 0.5) / ch) * 255); out[o + 2] = 255;
  }
  return out;
}
export function crackMap(px: Uint8Array, w: number, h: number): DataTexture {
  const t = new DataTexture(cracksOf(px, w, h), ...CELLS, RGBAFormat, UnsignedByteType);
  t.wrapS = RepeatWrapping; t.magFilter = t.minFilter = NearestFilter; t.generateMipmaps = false; t.needsUpdate = true; return t;
}
