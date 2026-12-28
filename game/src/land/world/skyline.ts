/**
 * Red-rock country on the northern horizon, traced from real elevation data by `tools/mountains/bake.py` (Castle Valley near
 * Moab, Utah; USGS 3D Elevation Program, public domain). One mesh with detail only where the map can see it; a small picture
 * carries which way each patch of rock faces, so the cliffs stay crisp without the triangles.
 */
import { BufferAttribute, BufferGeometry, LinearFilter, LinearMipmapLinearFilter, Mesh, Texture } from 'three/webgpu';
import { attribute, cameraPosition, cameraViewMatrix, color, float, mix, mx_noise_float, normalize, positionWorld, smoothstep, texture, uv, vec2, vec3, vec4 } from 'three/tsl';
import { GroundMaterial, snowNode } from './ground';

/** `half`: how far (radians) the skyline reaches to either side of north. `near`: where (m from the middle) it starts. */
export type Skyline = { object: Mesh; half: number; near: number };

const HEAD = 48, FULL = 65535;

/** Read the baked shape: points as (direction, distance, height, real elevation), then triangles. */
export function readSkyline(buf: ArrayBuffer): { geometry: BufferGeometry; half: number; near: number } {
  const [points, tris, n] = new Uint32Array(buf, 0, 3), [half, near, far, lo, hi, low, high] = new Float32Array(buf, 16, 7);
  const q = new Uint16Array(buf, HEAD, points * 4), pos = new Float32Array(points * 3), at = new Float32Array(points * 2), real = new Float32Array(points);
  for (let k = 0; k < points; k++) {
    const u = q[k * 4] / n, v = q[k * 4 + 1] / n, a = half * (2 * u - 1), r = near * (far / near) ** v;
    pos.set([Math.sin(a) * r, lo + (q[k * 4 + 2] / FULL) * (hi - lo), -Math.cos(a) * r], k * 3);
    at.set([u, v], k * 2);
    real[k] = low + (q[k * 4 + 3] / FULL) * (high - low);
  }
  const index = new Uint16Array(buf, HEAD + points * 8, tris * 3), geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(pos, 3));
  geometry.setAttribute('uv', new BufferAttribute(at, 2));
  geometry.setAttribute('elevation', new BufferAttribute(real, 1));
  geometry.setIndex(new BufferAttribute(index, 1));
  // no normals: the picture has them
  return { geometry, half, near };
}

/** Load the skyline. Null (and a warning) if its files are missing: the ordinary mountains stand there instead. */
export async function loadSkyline(base = `${import.meta.env.BASE_URL}assets/mountains`): Promise<Skyline | null> {
  try {
    const [shape, relief] = await Promise.all(['utah.bin', 'utah.webp'].map(async (f) => {
      const res = await fetch(`${base}/${f}`);
      if (!res.ok || res.headers.get('content-type')?.startsWith('text/html')) throw new Error(`${f}: ${res.status}`);
      return res.blob();
    }));
    const [{ geometry, half, near }, image] = await Promise.all([
      shape.arrayBuffer().then(readSkyline), createImageBitmap(relief, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' })]);
    const map = new Texture(image);
    map.flipY = false;
    map.magFilter = LinearFilter;
    map.minFilter = LinearMipmapLinearFilter;
    map.anisotropy = 4;
    map.needsUpdate = true;
    const object = new Mesh(geometry, redRock(map));
    object.name = 'skyline';
    object.castShadow = object.receiveShadow = false;
    return { object, half, near };
  } catch (e) {
    console.warn('the red-rock skyline failed to load', e);
    return null;
  }
}

function redRock(map: Texture): GroundMaterial {
  const mat = new GroundMaterial({ roughness: 1, metalness: 0 });
  const t = texture(map, uv()), nx = t.r.mul(2).sub(1), nz = t.g.mul(2).sub(1), p = positionWorld, h = attribute<'float'>('elevation', 'float');
  const n = normalize(vec3(nx, float(1).sub(nx.mul(nx)).sub(nz.mul(nz)).max(0.0001).sqrt(), nz)), up = n.y, dist = p.sub(cameraPosition).length();
  mat.normalNode = normalize(cameraViewMatrix.mul(vec4(n, 0)).xyz);

  // the layers in the rock run level: bands by real elevation, a little wavy, each a different red
  const wave = mx_noise_float(p.xz.div(420)).mul(14), band = (size: number, seed: number) => mx_noise_float(vec2(h.add(wave).div(size), seed));
  const streaks = mx_noise_float(vec3(p.x.div(19), p.y.div(120), p.z.div(19))).add(mx_noise_float(p.div(vec3(55, 160, 55))).mul(0.7)); // dark stains running down the walls
  const wall = mix(color('#8a4128'), color('#b87450'), smoothstep(-0.7, 0.8, band(70, 3.1).add(band(19, 8.7).mul(0.6)).add(mx_noise_float(p.div(48)).mul(0.5)))).mul(streaks.mul(0.2).add(1));
  const slope = mix(color('#7a4630'), color('#a2704c'), smoothstep(-0.7, 0.7, band(34, 5.3).mul(0.7).add(mx_noise_float(p.xz.div(90)).mul(0.6))));
  // juniper and sage: dark dots on sandy flats, thinning up the slopes
  const near = smoothstep(4200, 1800, dist), dots = smoothstep(0.02, 0.3, mx_noise_float(p.xz.div(11)).add(mx_noise_float(p.xz.div(130)).mul(0.45)));
  const flat = mix(color('#a08058'), color('#858254'), smoothstep(-0.3, 0.4, mx_noise_float(p.xz.div(210))));
  const scrub = (c: ReturnType<typeof color>, much: number) => mix(c, color('#3f4c2b'), mix(float(0.45), dots, near).mul(much));
  const steep = smoothstep(0.78, 0.6, up), sandy = smoothstep(0.86, 0.96, up);
  let c = mix(mix(scrub(slope as never, 0.5), scrub(flat as never, 0.8), sandy), wall, steep);
  // the far peaks: fir forest, then bare rock, then snow
  const fir = smoothstep(2150, 2450, h.add(mx_noise_float(p.xz.div(160)).mul(180))).mul(smoothstep(0.5, 0.7, up));
  c = mix(c, color('#34452f'), fir.mul(0.85));
  c = mix(c, color('#77706a'), smoothstep(2900, 3150, h));
  // the first foothills carry on the woods of the map's edge
  const edge = p.xz.length();
  c = mix(c, mix(color('#2b3a22'), color('#4f5c35'), smoothstep(-0.4, 0.4, mx_noise_float(p.xz.div(34)))), smoothstep(1900, 1450, edge.add(mx_noise_float(p.xz.div(120)).mul(260))).mul(smoothstep(0.55, 0.75, up).max(smoothstep(1480, 1350, edge))));
  const snow = snowNode(vec3(p.x, h.sub(2750), p.z), up.add(0.12), [0, 260], 90);
  mat.groundColorNode = mix(c.mul(t.b.mul(1.5).add(0.25)), color('#e6ebf2'), snow);
  return mat;
}
