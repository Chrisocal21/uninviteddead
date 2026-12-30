/**
 * The plants' textures, for every kind at once: the pictures of branches, leaves and fronds (`pictures.ts`), a layer each, with what is leaf and what
 * is air in alpha; the barks (`BARKS`), and how each one's surface lies. They are made from CC0 scans by tools/trees/.
 */
import { ClampToEdgeWrapping, DataArrayTexture, LinearFilter, LinearMipmapLinearFilter, RGBAFormat, RepeatWrapping, SRGBColorSpace, UnsignedByteType } from 'three/webgpu';
import { BARKS } from './mesh';
import { PICTURE, PICTURE_NAMES } from './pictures';

export type PlantTextures = { /** sRGB, and alpha: leaf or air. */ leaves: DataArrayTexture; /** sRGB. */ bark: DataArrayTexture; /** Which way it faces across (red) and up (green), and how high it stands (blue). */ relief: DataArrayTexture };

/** Pixels of a bark's color, and of its relief. */
const BARK = 1024, RELIEF = 512;

/** A picture, asked for twice if it must be; null when it does not come: the valley is drawn without it. */
async function open(url: string): Promise<ImageBitmap | null> {
  for (let go = 0; go < 2; go++) try {
    const r = await fetch(url); if (r.ok && r.headers.get('content-type')?.startsWith('image/')) return await createImageBitmap(await r.blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
  } catch { /* once more */ }
  console.warn(`The picture ${url} did not load: a plain color stands in for it.`); return null;
}
function layers(data: Uint8Array, w: number, h: number, n: number, srgb: boolean, tiles: boolean, sharp: number) {
  const t = new DataArrayTexture(data, w, h, n); t.format = RGBAFormat; t.type = UnsignedByteType; if (srgb) t.colorSpace = SRGBColorSpace; t.wrapS = t.wrapT = tiles ? RepeatWrapping : ClampToEdgeWrapping;
  t.magFilter = LinearFilter; t.minFilter = LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = sharp; t.needsUpdate = true; t.onUpdate = () => ((t.image as { data: Uint8Array | null }).data = null); // on the chip now: the copy here can go
  return t;
}

/** Load them all, one decoding at a time, with a breath between so that the loading picture keeps moving. */
export async function loadPlantTextures(base = `${import.meta.env.BASE_URL}assets/textures`): Promise<PlantTextures> {
  const { width: w, height: h, across } = PICTURE, n = PICTURE_NAMES.length, files = ['branches', 'branches_cut'].map((f) => open(`${base}/leaves/${f}.webp`)), barks = BARKS.map((b) => [open(`${base}/bark/${b}.webp`), open(`${base}/bark/${b}_relief.jpg`)]);
  const g = new OffscreenCanvas(w, h).getContext('2d', { willReadFrequently: true })!, leaves = new Uint8Array(w * h * 4 * n), px = new Uint32Array(leaves.buffer), rows = n / across;
  /** Part of a picture on the canvas, its foot first: rows run down a picture, and up a texture. */
  const draw = (b: ImageBitmap | null, flat: string, x = 0, y = 0, nx = 1, ny = 1) => {
    const { width: cw, height: ch } = g.canvas; g.setTransform(1, 0, 0, -1, 0, ch); g.globalCompositeOperation = 'copy';
    if (b) g.drawImage(b, (x * b.width) / nx, (y * b.height) / ny, b.width / nx, b.height / ny, 0, 0, cw, ch); else { g.fillStyle = flat; g.fillRect(0, 0, cw, ch); }
    return g.getImageData(0, 0, cw, ch).data;
  };
  const [color, cut] = await Promise.all(files);
  for (let i = 0; i < n; i++) {
    const x = i % across, y = Math.floor(i / across), at = w * h * i; px.set(new Uint32Array(draw(color, '#3c4a2a', x, y, across, rows).buffer), at);
    const a = new Uint32Array(draw(cut, '#000', x, y, across, rows).buffer); for (let k = 0; k < a.length; k++) px[at + k] = (px[at + k] & 0xffffff) | ((a[k] & 255) << 24);
    if (i % 4 === 3) await new Promise((r) => setTimeout(r));
  }
  color?.close(); cut?.close();
  const bark = new Uint8Array(BARK * BARK * 4 * BARKS.length), relief = new Uint8Array(RELIEF * RELIEF * 4 * BARKS.length);
  for (const [i, pair] of barks.entries()) for (const [k, file] of pair.entries()) { const b = await file, s = k ? RELIEF : BARK; g.canvas.width = g.canvas.height = s; (k ? relief : bark).set(draw(b, k ? '#8080c0' : '#5a4c40'), s * s * 4 * i); b?.close(); }
  g.canvas.width = g.canvas.height = 0;
  return { leaves: layers(leaves, w, h, n, true, false, 4), bark: layers(bark, BARK, BARK, BARKS.length, true, true, 8), relief: layers(relief, RELIEF, RELIEF, BARKS.length, false, true, 4) };
}
