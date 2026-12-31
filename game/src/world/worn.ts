/**
 * What every wall, roof and board is made of: one material over two stacks of pictures (`kit.ts` says which picture a face has).
 * The photos are CC0, from Poly Haven and ambientCG (`tools/assets/walls.py`). Eighteen years of weather are put on them here: dirt splashed up from the ground, streaks run down from the top of a wall, moss on roofs and north sides, stains and dust indoors.
 */
import { DataArrayTexture, LinearFilter, LinearMipmapLinearFilter, NoColorSpace, NormalRGPacking, RGBAFormat, RepeatWrapping, SRGBColorSpace, Texture, UnsignedByteType, type Node } from 'three/webgpu';
import { Fn, abs, attribute, float, int, max, min, mix, normalMap, normalWorldGeometry, positionWorld, select, smoothstep, step, texture, uv, varying, vec2, vec3 } from 'three/tsl';
import type { Tier } from '../land';
import { GroundMaterial } from '../land/world/ground';
import { LAYERS, PACK, PHOTOS } from './kit';
import { rained } from '../land/world/wet';

const BASE = `${import.meta.env.BASE_URL}assets/buildings/photos/`;
/** Pixels to a side: the colors, and the relief with the roughness. */
const SIZES: Record<Tier, [number, number]> = { low: [512, 256], medium: [768, 512], high: [1024, 512] };

const fetched = async (file: string) => { const r = await fetch(`${BASE}${file}`); if (!r.ok) throw new Error(`${file}: ${r.status}`); return r.blob(); };
/** Pictures in one stack. The bottom of a picture is at v = 0. `null` leaves that layer flat. */
async function stack(files: (string | null)[], size: number, colors: boolean): Promise<DataArrayTexture> {
  const px = size * size * 4, data = new Uint8Array(px * files.length), g = new OffscreenCanvas(size, size).getContext('2d', { willReadFrequently: true })!, blobs = files.map((f) => (f ? fetched(f) : null));
  for (const b of blobs) b?.catch(() => {}); // a failure is thrown when its turn comes
  for (const [i, b] of blobs.entries()) {
    const blob = await b; if (!blob) { new Uint32Array(data.buffer, i * px, size * size).fill(0xffe68080); continue; }
    const image = await createImageBitmap(blob, { imageOrientation: 'flipY', colorSpaceConversion: 'none', premultiplyAlpha: 'none', resizeWidth: size, resizeHeight: size, resizeQuality: 'high' });
    g.drawImage(image, 0, 0); image.close(); data.set(g.getImageData(0, 0, size, size).data, i * px);
  }
  g.canvas.width = g.canvas.height = 0;
  const t = new DataArrayTexture(data, size, size, files.length);
  t.format = RGBAFormat; t.type = UnsignedByteType; t.colorSpace = colors ? SRGBColorSpace : NoColorSpace;
  t.wrapS = t.wrapT = RepeatWrapping; t.magFilter = LinearFilter; t.minFilter = LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = colors ? 8 : 4; t.needsUpdate = true;
  t.onUpdate = () => ((t.image as { data: Uint8Array | null }).data = null); // uploaded: let the CPU copy go
  return t;
}
/** Blotches (red), streaks down a wall (green) and specks (blue), without a seam. */
export async function weatherMap(): Promise<Texture> {
  const t = new Texture(await createImageBitmap(await fetched('weather.jpg'), { colorSpaceConversion: 'none' })); t.wrapS = t.wrapT = RepeatWrapping; t.minFilter = LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.flipY = false; t.needsUpdate = true; return t;
}

/** The paint is in `color`, how rough it is in its alpha; `_layer` holds which picture, how high over its floor the corner is, how far under the top of its wall, and whether it is indoors, with how old it is. */
export async function wornMaterial(tier: Tier, weather: Promise<Texture> = weatherMap()): Promise<GroundMaterial> {
  const [big, small] = SIZES[tier], photo = (n: string) => (PHOTOS as readonly string[]).includes(n) || n.startsWith('props');
  const [colors, relief, sky] = await Promise.all([stack(LAYERS.map((n) => `${n}.webp`), big, true), stack(LAYERS.map((n) => (photo(n) ? `${n}.jpg` : null)), small, false), weather]);
  const paint = attribute('color', 'vec4') as Node<'vec4'>, at = varying(attribute('_layer', 'vec4') as Node<'vec4'>), which = int(at.x.mul(PACK.pictures).add(0.5)), high = at.y.mul(PACK.tall).add(PACK.low), under = at.z.mul(PACK.under), inside = step(0.5, at.w), outside = float(1).sub(inside);
  /** How old it is: what the years put on it, and nothing else, goes by this. */
  const age = float(1).sub(min(at.w, float(1).sub(at.w)).div(0.49)).clamp(0, 1);
  const n = normalWorldGeometry, level = abs(n.y).greaterThan(0.6), along = positionWorld.x.mul(n.z).sub(positionWorld.z.mul(n.x)), wall = vec2(along, positionWorld.y), flat = positionWorld.xz;
  const wide = texture(sky, select(level, flat, wall).div(7.3)), close = texture(sky, select(level, flat.yx, wall.yx).div(2.3)), run = texture(sky, vec2(along.div(3.1), positionWorld.y.div(13))).g;
  const fine = texture(relief, uv()).depth(which), dull = smoothstep(0.1, 0.3, paint.a), upright = float(1).sub(smoothstep(0.3, 0.6, abs(n.y))), up = smoothstep(0.35, 0.7, n.y);
  let c: Node<'vec3'> = texture(colors, uv()).depth(which).rgb.mul(paint.rgb);
  c = c.mul(mix(mix(0.84, 1.12, wide.r), mix(0.93, 1.04, wide.r), inside));
  // outdoors: dirt splashed up the walls, soot and rain run down from the top, the shade under the eaves, and moss where it stays damp
  const splash = smoothstep(1.7, -0.15, high.add(wide.r.add(close.r).sub(1).mul(1.1))).mul(age), streak = run.mul(smoothstep(3, 0.05, under)).mul(upright).mul(outside).mul(age), eaves = mix(1, smoothstep(-0.25, 0.75, under), upright.mul(outside).mul(0.55));
  const north = smoothstep(0.25, -0.75, n.z).mul(upright), damp = wide.r.mul(0.62).add(close.r.mul(0.38)).add(up.mul(0.17)).add(north.mul(0.07)).add(smoothstep(1.3, -0.1, high).mul(0.16).sub(0.09).mul(upright));
  const moss = smoothstep(0.74, 0.95, damp).mul(outside).mul(dull).mul(mix(0.85, 0.55, upright)).mul(close.b.mul(0.5).add(0.6)).mul(smoothstep(0.15, 1, age));
  c = mix(c, c.mul(vec3(0.52, 0.48, 0.42)), streak.mul(0.75).mul(dull));
  c = mix(c, c.mul(vec3(0.58, 0.51, 0.43)).add(vec3(0.014, 0.011, 0.007)), splash.mul(splash).mul(upright.mul(outside).mul(0.8).add(inside.mul(upright).mul(0.35))).mul(dull));
  c = mix(c, mix(vec3(0.045, 0.06, 0.018), vec3(0.1, 0.115, 0.04), close.r), moss);
  // indoors: water stains under the ceiling, and dust lying in drifts on the floor
  const stain = smoothstep(0.62, 0.72, wide.r).mul(smoothstep(1.7, 0.1, under)).mul(upright).mul(inside).mul(age);
  c = mix(c, c.mul(vec3(0.74, 0.6, 0.42)), stain.mul(0.7).mul(dull));
  const dust = smoothstep(0.35, 0.85, wide.r.mul(0.6).add(close.r.mul(0.4))).mul(up).mul(inside).mul(dull).mul(age);
  c = mix(c, vec3(0.17, 0.15, 0.125), dust.mul(0.42));
  const m = new GroundMaterial({ metalness: 0 }); m.name = 'worn building';
  // rain: what lies open to the sky soaks, a wall only a little, and less under the eaves
  const soak = rained.mul(outside).mul(up.add(upright.mul(0.4).mul(smoothstep(0.3, 2.2, under)))).clamp(0, 1);
  m.groundColorNode = c.mul(eaves).mul(mix(1, 0.66, soak));
  m.receivedShadowNode = Fn((([shadow]: [Node<'float'>]) => shadow.mul(float(1).sub(inside.mul(smoothstep(0.34, 0.2, under)).mul(upright)))) as never) as unknown as () => Node; // no sun gets in over the top of a wall
  const rough = mix(paint.a, fine.b.mul(paint.a.div(0.92)), dull);
  const dry = max(mix(rough, float(0.95), max(max(splash.mul(0.5), moss), dust.mul(0.8)).mul(dull)), 0.05); m.roughnessNode = mix(dry, min(dry, 0.34), soak);
  const bump = normalMap(fine.rgb as unknown as Node<'vec3'>, vec2(1.15, 1.15).mul(dull)); bump.unpackNormalMode = NormalRGPacking; m.normalNode = bump;
  return m;
}
