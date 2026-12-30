/** Photo pictures (CC0) read into array textures: one layer for each kind of surface. */
import { DataArrayTexture, LinearFilter, LinearMipmapLinearFilter, RGBAFormat, RepeatWrapping, SRGBColorSpace, UnsignedByteType } from 'three/webgpu';

const toLinear = (b: number) => (b / 255) ** 2.2;
/** Mean linear colour and roughness of RGBA bytes (sRGB diffuse in RGB, roughness in A), from a sparse sample. */
function mean(d: Uint8Array, from: number, to: number): [number, number, number, number] {
  const m = [0, 0, 0, 0];
  let n = 0;
  for (let p = from; p < to; p += 4 * 37) {
    m[0] += toLinear(d[p]); m[1] += toLinear(d[p + 1]); m[2] += toLinear(d[p + 2]); m[3] += d[p + 3] / 255;
    n++;
  }
  return [m[0] / n, m[1] / n, m[2] / n, m[3] / n];
}

/** Fetch an image file (the dev server answers a missing file with HTML, so check the type). */
export async function download(url: string): Promise<Blob> {
  const res = await fetch(url);
  if (!res.ok || !res.headers.get('content-type')?.startsWith('image/')) throw new Error(`${url}: ${res.status}`);
  return res.blob();
}

/** Decode a JPG into RGBA bytes at the canvas's size, rows flipped so the image's top lands at v = 1 (three's convention). */
export async function pixels(blob: Blob, g: OffscreenCanvasRenderingContext2D): Promise<Uint8ClampedArray> {
  const bmp = await createImageBitmap(blob, { colorSpaceConversion: 'none', premultiplyAlpha: 'none', imageOrientation: 'flipY' });
  const { width, height } = g.canvas;
  g.drawImage(bmp, 0, 0, width, height);
  bmp.close();
  return g.getImageData(0, 0, width, height).data;
}

export function arrayTexture(data: Uint8Array, size: number, layers: number, srgb: boolean): DataArrayTexture {
  const t = new DataArrayTexture(data, size, size, layers);
  t.format = RGBAFormat;
  t.type = UnsignedByteType;
  if (srgb) t.colorSpace = SRGBColorSpace;
  t.wrapS = t.wrapT = RepeatWrapping;
  t.magFilter = LinearFilter;
  t.minFilter = LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 8;
  t.needsUpdate = true;
  t.onUpdate = () => ((t.image as { data: Uint8Array | null }).data = null); // uploaded: let the CPU copy go
  return t;
}

/** Photo sets loaded into two array textures (a layer per set): diffuse with roughness in alpha, and the GL normal map. */
export type PhotoSets<N extends string> = {
  size: number; albedo: DataArrayTexture; normal: DataArrayTexture; average: Record<N, [number, number, number, number]>; missing: N[];
};

/**
 * Load `<base>/<name>_{diff,nor_gl,rough}_<res>.jpg` for each of `names` into two array textures at `size` px, plus `extra`
 * layers filled by the caller (painted sets). The files download in parallel but decode one at a time, each straight into
 * its layer, so only one image's pixels live beside the two arrays (decoding all at once peaked near 500 MB). A set whose
 * files fail falls back to its `flat` colour (and a warning), so the valley always renders.
 */
export async function loadPhotoSets<N extends string>(names: readonly N[], base: string, size: number, flat: Record<N, [number, number, number]>,
  extra: { name: N; fill(albedo: Uint8Array, normal: Uint8Array): void }[] = []): Promise<PhotoSets<N>> {
  const res = size === 2048 ? '2k' : '1k', px = size * size * 4, n = names.length + extra.length;
  const albedo = new Uint8Array(px * n), normal = new Uint8Array(px * n), missing: N[] = [];
  const files = names.map((name) => (['diff', 'nor_gl', 'rough'] as const).map((m) => download(`${base}/${name}_${m}_${res}.jpg`)));
  for (const f of files.flat()) f.catch(() => {}); // a failure is handled when its set comes up, not reported as unhandled first
  const g = new OffscreenCanvas(size, size).getContext('2d', { willReadFrequently: true })!;
  for (const [i, name] of names.entries()) {
    const at = i * px, [diff, nor, rough] = files[i];
    try {
      const d = await pixels(await diff, g);
      for (let p = 0; p < px; p += 4) { albedo[at + p] = d[p]; albedo[at + p + 1] = d[p + 1]; albedo[at + p + 2] = d[p + 2]; }
      const r = await pixels(await rough, g);
      for (let p = 3; p < px; p += 4) albedo[at + p] = r[p - 3];
      normal.set(await pixels(await nor, g), at);
    } catch (e) {
      console.warn(`photo set "${name}" failed to load; using a flat colour`, e);
      missing.push(name);
      const [cr, cg, cb] = flat[name];
      for (let p = 0; p < px; p += 4) {
        albedo[at + p] = cr; albedo[at + p + 1] = cg; albedo[at + p + 2] = cb; albedo[at + p + 3] = 235;
        normal[at + p] = 128; normal[at + p + 1] = 128; normal[at + p + 2] = 255; normal[at + p + 3] = 255;
      }
    }
  }
  g.canvas.width = g.canvas.height = 0; // let the canvas's backing store go now, not at the next collection
  extra.forEach((e, k) => {
    const at = (names.length + k) * px;
    e.fill(albedo.subarray(at, at + px), normal.subarray(at, at + px));
  });
  const all = [...names, ...extra.map((e) => e.name)];
  const average = Object.fromEntries(all.map((s, i) => [s, mean(albedo, i * px, (i + 1) * px)])) as PhotoSets<N>['average'];
  return { size, albedo: arrayTexture(albedo, size, n, true), normal: arrayTexture(normal, size, n, false), average, missing };
}
