/** One small picture of smooth noise for every shader of the land: reading it costs a fraction of working the noise out for each dot of the screen. */
import { DataTexture, type DataArrayTexture, LinearFilter, LinearMipmapLinearFilter, RGBAFormat, RepeatWrapping, UnsignedByteType, type Node } from 'three/webgpu';
import { int, texture, vec2 } from 'three/tsl';
import { mulberry32 } from '../util/rng';

const SIZE = 512;
/** For each channel, how many waves lie across the picture (coarse, then half as strong and finer, not on the same grid) and how far it swings. */
const WAVES: readonly [number, number, number][] = [[8, 17, 0.4], [7, 15, 0.4], [3, 0, 0.32], [48, 103, 0.4]];
const fade = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);

/** One octave: `n` waves across, joining up at the edges. */
function octave(out: Float32Array, n: number, amp: number, rng: () => number) {
  const gx = new Float32Array(n * n), gy = new Float32Array(n * n), at = Float32Array.from({ length: SIZE }, (_, i) => ((i + 0.5) / SIZE) * n), cell = Int32Array.from(at, Math.floor), f = at.map((v, i) => v - cell[i]), w = f.map(fade);
  for (let i = 0; i < n * n; i++) { const a = rng() * Math.PI * 2; gx[i] = Math.cos(a) * amp; gy[i] = Math.sin(a) * amp; }
  for (let y = 0, o = 0; y < SIZE; y++) {
    const j0 = cell[y] * n, j1 = ((cell[y] + 1) % n) * n, fy = f[y], v = w[y];
    for (let x = 0; x < SIZE; x++, o++) {
      const i0 = cell[x], i1 = (i0 + 1) % n, fx = f[x], u = w[x];
      const a = gx[j0 + i0] * fx + gy[j0 + i0] * fy, b = gx[j0 + i1] * (fx - 1) + gy[j0 + i1] * fy, c = gx[j1 + i0] * fx + gy[j1 + i0] * (fy - 1), d = gx[j1 + i1] * (fx - 1) + gy[j1 + i1] * (fy - 1);
      const top = a + (b - a) * u; out[o] += top + (c + (d - c) * u - top) * v;
    }
  }
}

/** The picture's bytes: every channel lies round 128. */
export function noisePixels(): Uint8Array<ArrayBuffer> {
  const rng = mulberry32(0x9015e), px = new Uint8Array(SIZE * SIZE * 4);
  WAVES.forEach(([a, b, swing], ch) => {
    const v = new Float32Array(SIZE * SIZE); octave(v, a, 1, rng); if (b) octave(v, b, 0.5, rng);
    let sum = 0; for (const x of v) sum += x * x;
    const k = (127 * swing) / Math.sqrt(sum / v.length); // the same spread everywhere, whatever the dice gave
    for (let i = 0; i < v.length; i++) px[i * 4 + ch] = Math.max(0, Math.min(255, Math.round(127.5 + v[i] * k)));
  });
  return px;
}

/** The noise as a layer of another picture, `times` of it along each side: for a material that has no picture to spare. */
export type NoiseIn = { map: DataArrayTexture; layer: number; times: number };
/** Fill such a layer of `size` dots across. Returns how many times the noise lies along it. */
export function fillNoise(to: Uint8Array, size: number): number {
  const from = new Uint32Array(noisePixels().buffer), all = new Uint32Array(to.buffer, to.byteOffset, size * size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x += SIZE) all.set(from.subarray((y % SIZE) * SIZE, ((y % SIZE) + 1) * SIZE), y * size + x);
  return size / SIZE;
}

let made: DataTexture | null = null;
function picture(): DataTexture {
  if (made) return made;
  const t = new DataTexture(noisePixels(), SIZE, SIZE, RGBAFormat, UnsignedByteType);
  t.wrapS = t.wrapT = RepeatWrapping; t.magFilter = LinearFilter; t.minFilter = LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
  return (made = t);
}

/**
 * Four noises at once, each about -1 to 1, from a picture laid over `across` metres: red and green patches an eighth of that wide, blue a third, alpha
 * a fiftieth. `turn` it, so two sizes of it never line up. Not inside a branch.
 */
export const noiseNode = (xz: Node<'vec2'>, across: number, turn = 0, from?: NoiseIn): Node<'vec4'> => {
  const c = Math.cos(turn) / across, s = Math.sin(turn) / across, at = turn ? vec2(xz.x.mul(c).sub(xz.y.mul(s)), xz.x.mul(s).add(xz.y.mul(c))) : xz.div(across);
  return (from ? texture(from.map, at.div(from.times)).depth(int(from.layer)) : texture(picture(), at)).mul(2).sub(1) as Node<'vec4'>;
};
