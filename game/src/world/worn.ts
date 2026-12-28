/** The worn building material: one stack of pictures for every wall, roof and board. From Open Most Days (`game/src/world/buildings.ts`); the pictures are threejs-worldgen's (AskAlice, Apache 2.0). */
import { DataArrayTexture, LinearFilter, LinearMipmapLinearFilter, RGBAFormat, RepeatWrapping, SRGBColorSpace, UnsignedByteType, type Node } from 'three/webgpu';
import { attribute, float, int, mix, mx_noise_float, positionWorld, smoothstep, texture, uv, varying, vec3 } from 'three/tsl';
import type { Tier } from '../land';
import { GroundMaterial } from '../land/world/ground';
import { LAYERS } from './kit';

const BASE = `${import.meta.env.BASE_URL}assets/buildings/textures/`;

async function pictures(size: number): Promise<DataArrayTexture> {
  const px = size * size * 4, data = new Uint8Array(px * LAYERS.length), g = new OffscreenCanvas(size, size).getContext('2d', { willReadFrequently: true })!;
  g.imageSmoothingQuality = 'high';
  const files = LAYERS.map(async (n) => { const r = await fetch(`${BASE}${n}.jpg`); if (!r.ok) throw new Error(`${n}.jpg: ${r.status}`); return r.blob(); });
  for (const f of files) f.catch(() => {}); // a failure is thrown when its turn comes
  for (const [i, f] of files.entries()) {
    const image = await createImageBitmap(await f);
    g.drawImage(image, 0, 0, size, size);
    image.close();
    data.set(g.getImageData(0, 0, size, size).data, i * px);
  }
  const t = new DataArrayTexture(data, size, size, LAYERS.length);
  t.format = RGBAFormat; t.type = UnsignedByteType; t.colorSpace = SRGBColorSpace;
  t.wrapS = t.wrapT = RepeatWrapping; t.magFilter = LinearFilter; t.minFilter = LinearMipmapLinearFilter;
  t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true;
  t.onUpdate = () => ((t.image as { data: Uint8Array | null }).data = null); // uploaded: let the CPU copy go
  return t;
}

/** Colour in `color`, smoothness in its alpha; `_layer` holds which picture, and how high over its floor the corner is. */
export async function wornMaterial(tier: Tier): Promise<GroundMaterial> {
  const stack = await pictures(tier === 'low' ? 512 : 1024), paint = attribute('color', 'vec4') as Node<'vec4'>, at = varying(attribute('_layer', 'vec2') as Node<'vec2'>);
  // dirt splashed up the walls: heaviest at the ground, gone 2.5 m up
  const splash = smoothstep(2.5, -0.3, at.y.add(mx_noise_float(positionWorld.mul(0.9)).mul(0.9))), dull = smoothstep(0.1, 0.3, paint.a);
  const c = texture(stack, uv()).depth(int(at.x.add(0.5))).rgb.mul(paint.rgb), m = new GroundMaterial({ metalness: 0 });
  m.name = 'worn building';
  m.groundColorNode = mix(c, c.mul(vec3(0.6, 0.53, 0.45)).add(vec3(0.02, 0.014, 0.008)), splash.mul(splash).mul(0.7).mul(dull));
  m.roughnessNode = mix(paint.a, float(0.95), splash.mul(0.5).mul(dull));
  return m;
}
