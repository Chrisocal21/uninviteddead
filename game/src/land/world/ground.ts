/**
 * The Valley's ground: six CC0 photo texture sets (meadow, forest floor, granite, moss, sand, mud) blended by the biome maps.
 * Each kind of map is one array texture (a layer per set), so the whole ground costs two texture bindings.
 */
import {
  DataArrayTexture, LinearFilter, LinearMipmapLinearFilter, MeshStandardNodeMaterial, RepeatWrapping, RGBAFormat, SRGBColorSpace,
  UnsignedByteType, type Node, type NodeBuilder,
} from 'three/webgpu';
import {
  Fn, If, abs, cameraPosition, cameraViewMatrix, clamp, dFdx, dFdy, diffuseColor, float, floor, fract, int, ivec2, max, mix,
  mx_noise_float, normalize, positionWorld, pow, select, sin, smoothstep, texture, vec2, vec3, vec4, min,
} from 'three/tsl';
import type { Tier } from '../render/quality';
import { WORLD_QUALITY } from './quality';
import type { ValleyTextures } from './textures';
import { HIGHWAY_LANE, type Layout } from '../valley/types';

/** The ground sets, in layer order. */
export const GROUND_SETS = ['meadow', 'forest', 'granite', 'moss', 'sand', 'mud'] as const;
export type GroundSetName = (typeof GROUND_SETS)[number];
/** Stand-in colours (the old debug colours) for a set whose files fail to load. */
const FLAT: Record<GroundSetName, [number, number, number]> = {
  meadow: [122, 154, 69], forest: [47, 74, 38], granite: [138, 138, 132], moss: [70, 96, 44], sand: [216, 201, 160], mud: [107, 90, 64],
};

/**
 * The loaded ground: per layer, `albedo` holds the diffuse colour (sRGB) with roughness in alpha; `normal` the GL normal map.
 * `average` is each set's mean colour (linear) and roughness: what its texture blurs to far away.
 */
export type GroundSets = PhotoSets<GroundSetName>;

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
async function download(url: string): Promise<Blob> {
  const res = await fetch(url);
  if (!res.ok || !res.headers.get('content-type')?.startsWith('image/')) throw new Error(`${url}: ${res.status}`);
  return res.blob();
}

/** Decode a JPG into RGBA bytes at the canvas's size, rows flipped so the image's top lands at v = 1 (three's convention). */
async function pixels(blob: Blob, g: OffscreenCanvasRenderingContext2D): Promise<Uint8ClampedArray> {
  const bmp = await createImageBitmap(blob, { colorSpaceConversion: 'none', premultiplyAlpha: 'none', imageOrientation: 'flipY' });
  const { width, height } = g.canvas;
  g.drawImage(bmp, 0, 0, width, height);
  bmp.close();
  return g.getImageData(0, 0, width, height).data;
}

function arrayTexture(data: Uint8Array, size: number, layers: number, srgb: boolean): DataArrayTexture {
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

/** Load the ground sets for `tier` (2k or 1k files) into two array textures. */
export const loadGroundSets = (tier: Tier, base = `${import.meta.env.BASE_URL}assets/textures/ground`): Promise<GroundSets> =>
  loadPhotoSets(GROUND_SETS, base, WORLD_QUALITY[tier].textureSize, FLAT);

/** Metres per tile of each set. Against tiling, the tile is shifted by an offset that changes over about `BIG` metres. */
const TILE: Record<GroundSetName, number> = { meadow: 4, forest: 4, granite: 6, moss: 3, sand: 4, mud: 4 };
const BIG = 23;
/** Per-set colour grading (rgb gain, then saturation), so the photos sit together as one northern valley. */
const GRADE: Record<GroundSetName, [number, number, number, number]> = {
  meadow: [0.95, 1, 0.92, 0.95], forest: [0.46, 0.4, 0.3, 0.7], granite: [0.48, 0.48, 0.47, 0.8], moss: [0.52, 0.6, 0.34, 0.95],
  sand: [0.98, 0.92, 0.8, 0.9], mud: [0.85, 0.85, 0.85, 1],
};
/** Weights below this skip their set's samples. */
const SKIP = 0.02;
/**
 * Between `FAR0` and `FAR1` metres the photo textures fade to each set's average colour; beyond, they are not sampled at all
 * (no tile pattern can show, and most of a wide view costs no texture reads). Detail normals end at `NORMALS` metres.
 */
const FAR0 = 160, FAR1 = 420, NORMALS = 200;
const layer = (s: GroundSetName) => int(GROUND_SETS.indexOf(s));
type Grad = [Node<'vec2'>, Node<'vec2'>];

/**
 * Fractal noise in about [-1, 1]. Perlin noise is exactly zero on its lattice, so with whole-number octave ratios every octave
 * crosses zero at the same points and thresholded patches line up in a grid: each octave is turned and scaled by 2.13 instead.
 */
function fbm(p: Node<'vec2'>, octaves = 2): Node<'float'> {
  let sum: Node<'float'> = float(0), amp = 1, norm = 0, q = p;
  for (let i = 0; i < octaves; i++) {
    sum = sum.add(mx_noise_float(q.add(vec2(17.3 * i, 5.1 * i))).mul(amp));
    norm += amp;
    amp *= 0.5;
    q = vec2(q.x.mul(0.8).sub(q.y.mul(0.6)), q.x.mul(0.6).add(q.y.mul(0.8))).mul(2.13); // turned about 37°
  }
  return sum.div(norm * 0.6);
}

/**
 * A set's colour far away (its average, graded as the ground grades it), linear: what ground cover matches so the meadow
 * keeps its colour where the grass ends.
 */
export function gradedAverage(sets: GroundSets, s: GroundSetName): [number, number, number] {
  const [r, g, b] = sets.average[s], k = GRADE[s], t = [r * k[0], g * k[1], b * k[2]], l = 0.2126 * t[0] + 0.7152 * t[1] + 0.0722 * t[2];
  return t.map((v) => l + (v - l) * k[3]) as [number, number, number];
}

/** How much of the ground is tilled soil, and how much tall dry prairie, from the cover map's value. */
export const soilNode = (cover: Node<'float'>): Node<'float'> => smoothstep(0.38, 0.12, cover);
export const prairieNode = (cover: Node<'float'>): Node<'float'> => smoothstep(0.6, 0.95, cover);
/** Height (m) where snow starts to lie inside the square, and where it covers. */
export const SNOW: readonly [number, number] = [1250, 1600];
/** Snow cover (0 to 1) at world `p` with up-facing normal `up`: ragged at its lower edge, bare on steep rock. */
export function snowNode(p: Node<'vec3'>, up: Node<'float'>, from: readonly [number, number] = SNOW, ragged = 22): Node<'float'> {
  const drift = mx_noise_float(p.xz.div(ragged * 1.7)).add(mx_noise_float(p.xz.div(ragged * 0.37)).mul(0.5));
  return smoothstep(from[0], from[1], p.y.add(drift.mul(ragged))).mul(smoothstep(0.58, 0.8, up));
}
/** What dry prairie grass does to the meadow's colour. */
export const PRAIRIE_TINT = [1.95, 1.36, 1.75] as const;

/** The ground's large-scale life at world `xz`: brightness ±10% over about 160 m and a slow warm/cool drift (multiply by it). */
export function macroTintNode(xz: Node<'vec2'>): Node<'vec3'> {
  const macro = fbm(xz.div(160)), hue = mx_noise_float(xz.div(240).add(57.3));
  const life = vec3(float(1).add(hue.mul(0.04)), 1, float(1).sub(hue.mul(0.04))).mul(float(1).add(macro.mul(0.1)));
  // pasture is never one green: paler, drier swathes 60 to 100 m across
  return life.mul(mix(vec3(1), vec3(1.42, 1.12, 0.92), smoothstep(-0.05, 0.5, mx_noise_float(xz.div(85).add(13.7))).mul(0.75)));
}

/**
 * A standard material whose colour comes from `groundColorNode` instead of `colorNode`. The shadow pass reads `colorNode.a`
 * (for alpha), so with the ground in `colorNode` every shadow cascade ran the whole ground shader.
 */
export class GroundMaterial extends MeshStandardNodeMaterial {
  groundColorNode: Node<'vec3'> | null = null;
  setupDiffuseColor(builder: NodeBuilder) {
    super.setupDiffuseColor(builder);
    if (this.groundColorNode) diffuseColor.rgb.assign(this.groundColorNode);
  }
}

/**
 * Roads painted over the ground: `map` holds the distance to the nearest paving, gravel and painted lines, and to the middle of the painted road. The grit is the photo of
 * bare earth underneath, so close up it is as sharp as the fields.
 */
function roads(under: Node<'vec3'>, surf: Node<'vec4'>, xz: Node<'vec2'>, map: Node<'vec4'>, sets: GroundSets, layout: Layout, walk?: Node<'float'>): Node<'vec3'> {
  const m = sets.average.mud, LUM = vec3(0.2126, 0.7152, 0.0722), mean = 0.2126 * m[0] + 0.7152 * m[1] + 0.0722 * m[2];
  const grit = clamp(surf.rgb.dot(LUM).div(mean), 0.4, 1.9), sd = map.sub(0.5).mul(16), dist = xz.sub(cameraPosition.xz).length();
  const ragged = mx_noise_float(xz.div(1.7)).mul(0.22), soft = clamp(dist.mul(0.004), 0.05, 1.2);
  const cover = (d: Node<'float'>, w: Node<'float'>) => smoothstep(w, w.negate(), d);
  const walkDistance = walk?.sub(0.5).mul(8);
  // gravel: pale gray
  let c = mix(under, vec3(0.27, 0.255, 0.225).mul(mix(1, grit, 0.75)).mul(mx_noise_float(xz.div(5)).mul(0.1).add(1)), cover(sd.g.add(ragged), soft.add(0.18)));
  // paving: old gray asphalt with a gravel shoulder crumbling into it
  const shoulder = walkDistance ? smoothstep(0.6, 3.2, walkDistance) : float(1);
  c = mix(c, vec3(0.27, 0.245, 0.2).mul(mix(1, grit, 0.7)), cover(sd.r.sub(1.1).add(ragged.mul(1.5)), soft.add(0.2)).mul(shoulder));
  if (walkDistance) { // concrete slabs and narrow, straight tooling joints
    const w = walkDistance, seam = clamp(dist.mul(0.002), 0.012, 0.5), slab = abs(xz.div(1.5).sub(floor(xz.div(1.5))).sub(0.5)).mul(-1.5).add(0.75);
    const joint = smoothstep(seam.mul(2), seam, min(slab.x, slab.y)).mul(clamp(float(0.02).div(seam), 0, 1)).mul(0.5), stained = mx_noise_float(xz.div(3.1)).mul(0.12).add(mx_noise_float(xz.div(0.7)).mul(0.06)).add(1);
    const stone = vec3(0.255, 0.25, 0.235).mul(mix(1, grit, 0.3)).mul(stained).mul(float(1).sub(joint));
    c = mix(c, stone, cover(w, clamp(dist.mul(0.0015), 0.025, 0.35)));
  }
  const patch = smoothstep(0.35, 0.6, mx_noise_float(xz.div(vec2(9, 7)))).mul(0.35);
  let tar: Node<'vec3'> = vec3(0.092, 0.092, 0.094).mul(mix(1, grit, 0.35)).mul(float(1).sub(patch));
  const worn = smoothstep(-0.5, 0.35, mx_noise_float(xz.mul(1.9))).mul(0.35).add(0.55), aa = clamp(dist.mul(0.0025), 0.015, 0.4);
  const line = (d: Node<'float'>, at: number, w: number) => smoothstep(aa.add(w / 2), float(w / 2).sub(aa), abs(d.sub(at))).mul(clamp(float(w).div(aa.mul(2)), 0, 1));
  // a double yellow down the middle, and white edges on the highway (the only road this wide)
  const wide = Math.max(...layout.roads!.map((r) => (r.paint === 2 ? r.half : 0))), side = abs(sd.a.div(1.5)), inside = smoothstep(0.15, -0.15, sd.b).mul(worn);
  tar = mix(tar, vec3(0.5, 0.33, 0.05), line(side, 0.14, 0.11).mul(inside));
  if (wide) tar = mix(tar, vec3(0.52, 0.52, 0.5), line(side, Math.min(wide - 0.4, HIGHWAY_LANE), 0.12).mul(inside).mul(smoothstep(0.27, 0.20, map.b)));
  return mix(c, tar, cover(sd.r.add(ragged.mul(0.25).mul(shoulder)), mix(soft.mul(0.4), soft, shoulder)));
}

/**
 * The biome-blended ground: weights from `biomeA`/`biomeB`, moss on rock tops and in damp forest, planar sets with
 * anti-tiling, triplanar granite, macro tint, cavity, wet margins by the water, and detail normals whiteout-blended into the
 * terrain normal. Sets whose weight is near zero are not sampled, and far ground uses each set's average colour. Low tier
 * skips the detail normals and the second (anti-tiling) sample.
 */
export function createGroundMaterial(tex: ValleyTextures, sets: GroundSets, tier: Tier, layout?: Layout): MeshStandardNodeMaterial {
  const low = tier === 'low';
  const xz = positionWorld.xz, y = positionWorld.y, p = positionWorld;
  const nt = texture(tex.normalTex, tex.worldToUv(xz));
  const uv = tex.mapUv(xz), biomeA = texture(tex.biomeA, uv), biomeB = texture(tex.biomeB, uv);
  const PLANAR = ['meadow', 'forest', 'moss', 'sand', 'mud'] as const;
  const k = (s: GroundSetName) => 1 / TILE[s], kg = k('granite');
  const avg = (s: GroundSetName) => vec4(...sets.average[s]);
  const sample = (arr: DataArrayTexture, s: GroundSetName, u: Node<'vec2'>, du: Grad) => texture(arr, u).depth(layer(s)).grad(du[0], du[1]);

  /**
   * Everything the branches share, made into variables at the top of a shader function. Inside a branch, derivatives are
   * undefined, and three declares a shared value where it is first used, so a value first used in one set's branch would be
   * missing in the next set's. Includes the set weights (with moss), the planar gradients and granite's triplanar frames.
   */
  const frame = () => {
    const gx = dFdx(xz).toVar(), gy = dFdy(xz).toVar(), px = dFdx(p).toVar(), py = dFdy(p).toVar();
    const footprint = max(gx.length(), gy.length()).toVar(), dist = p.sub(cameraPosition).length().toVar();
    const a = biomeA.toVar(), b = biomeB.toVar(), N = normalize(nt.rgb.mul(2).sub(1)).toVar();
    // Ragged patches, `period` metres across (`bias` above 0 makes them fewer), faded to their average where a pixel covers
    // too much of them to show, so they never shimmer.
    const patches = (period: number, bias: number, edge: number, mean: number) => {
      const n = fbm(xz.div(period).add(period * 7.3)).mul(0.5).add(0.5), mid = 0.5 + bias;
      return mix(smoothstep(mid - edge, mid + edge, n), mean, smoothstep(period * 0.02, period * 0.08, footprint));
    };
    // moss on flat-ish rock tops, and on half the forest floor (more where it is damp). (Not inside an `If`: three then mixed
    // up the branch's variables with the surface function's, and stretches of rock lost their texture.)
    const mossRock = a.b.mul(smoothstep(0.55, 0.75, N.y)).mul(patches(9, 0.06, 0.04, 0.35)).toVar();
    const mossForest = a.r.mul(patches(7, -0.12, 0.14, 0.75)).mul(mix(0.8, 0.95, smoothstep(0.3, 0.8, b.g))).toVar();
    // tilled soil is the mud set, over whatever grew there
    const soil = soilNode(b.a).toVar(), wild = float(1).sub(soil).toVar();
    const w: Record<GroundSetName, Node<'float'>> = {
      meadow: a.g.mul(wild), forest: a.r.sub(mossForest).mul(wild), granite: a.b.sub(mossRock).mul(wild), moss: mossRock.add(mossForest).mul(wild),
      sand: a.a.mul(wild), mud: b.r.mul(wild).add(soil),
    };
    // Anti-tiling (after Inigo Quilez): a slow noise picks one of eight shifted copies of the tile, blending each into the
    // next, so neighbouring stretches of ground never show the same repeat.
    const l = mx_noise_float(xz.div(BIG)).mul(0.5).add(0.5).mul(8).toVar(), ia = floor(l);
    const offA = sin(vec2(3, 7).mul(ia)).toVar(), offB = sin(vec2(3, 7).mul(ia.add(1))).toVar(), f = fract(l).toVar();
    const bw = pow(abs(N), vec3(4)).toVar();
    bw.divAssign(bw.x.add(bw.y).add(bw.z));
    return {
      N, dist, w, offA, offB, f,
      grads: (s: GroundSetName): Grad => [gx.mul(k(s)), gy.mul(k(s))],
      tri: [
        { u: p.zy.mul(kg), g: [px.zy.mul(kg), py.zy.mul(kg)] as Grad, w: bw.x },
        { u: p.xz.mul(kg), g: [px.xz.mul(kg), py.xz.mul(kg)] as Grad, w: bw.y },
        { u: p.xy.mul(kg), g: [px.xy.mul(kg), py.xy.mul(kg)] as Grad, w: bw.z },
      ],
    };
  };

  const grade = (c: Node<'vec3'>, s: GroundSetName) => {
    const g = GRADE[s], tinted = c.mul(vec3(g[0], g[1], g[2]));
    return mix(vec3(tinted.dot(vec3(0.2126, 0.7152, 0.0722))), tinted, g[3]);
  };
  /** Albedo (rgb) and roughness (a), sampling only the sets with weight, and only near enough to tell. */
  const surface = Fn(() => {
    const { dist, w, grads, tri, offA, offB, f } = frame(), acc = vec4(0).toVar(), total = float(0).toVar();
    const far = smoothstep(FAR0, FAR1, dist).toVar();
    const add = (s: GroundSetName, sampled: () => Node<'vec4'>) => {
      If(w[s].greaterThan(SKIP), () => {
        const c = avg(s).toVar();
        If(dist.lessThan(FAR1), () => { // a fresh test per set: a shared one is declared inside the first set's branch
          c.assign(mix(sampled(), c, far));
        });
        acc.addAssign(vec4(grade(c.rgb, s), c.a).mul(w[s]));
        total.addAssign(w[s]);
      });
    };
    for (const s of PLANAR) add(s, () => {
      const u = xz.mul(k(s)), ca = sample(sets.albedo, s, low ? u : u.add(offA), grads(s));
      if (low) return ca;
      const cb = sample(sets.albedo, s, u.add(offB), grads(s));
      return mix(ca, cb, smoothstep(0.2, 0.8, f.sub(ca.rgb.sub(cb.rgb).dot(vec3(0.1)))));
    });
    // granite: triplanar, so cliffs stay crisp instead of smearing
    add('granite', () => tri.reduce<Node<'vec4'>>((sum, t) => sum.add(sample(sets.albedo, 'granite', t.u, t.g).mul(t.w)), vec4(0)));
    return acc.div(max(total, 1e-4));
  });

  /** The terrain normal with each set's detail normal whiteout-blended in (world space), out to `NORMALS` metres. */
  const detailNormal = Fn(() => {
    const { N, dist, w, grads, tri, offA, offB, f } = frame(), out = N.toVar();
    If(dist.lessThan(NORMALS), () => {
      const detail = float(1).sub(smoothstep(NORMALS * 0.3, NORMALS, dist)).toVar(), acc = vec3(0).toVar(), total = float(0).toVar();
      for (const s of PLANAR) {
        If(w[s].greaterThan(SKIP), () => {
          const u = xz.mul(k(s)).add(select(f.greaterThan(0.5), offB, offA)); // the copy that dominates the colour
          const d = sample(sets.normal, s, u, grads(s)).rgb.mul(2).sub(1);
          // u runs along +x and v along +z
          acc.addAssign(vec3(N.x.add(d.x.mul(detail)), N.y.mul(mix(1, d.z, detail)), N.z.add(d.y.mul(detail))).mul(w[s]));
          total.addAssign(w[s]);
        });
      }
      If(w.granite.greaterThan(SKIP), () => {
        // whiteout per projection (after Ben Golus), swizzled back into world space
        const t = tri.map((t) => sample(sets.normal, 'granite', t.u, t.g).rgb.mul(2).sub(1).mul(vec3(detail, detail, 1)));
        const nx = vec3(t[0].xy.add(N.zy), abs(t[0].z).mul(N.x)), ny = vec3(t[1].xy.add(N.xz), abs(t[1].z).mul(N.y));
        const nz = vec3(t[2].xy.add(N.xy), abs(t[2].z).mul(N.z));
        acc.addAssign(nx.zyx.mul(tri[0].w).add(ny.xzy.mul(tri[1].w)).add(nz.mul(tri[2].w)).mul(w.granite));
        total.addAssign(w.granite);
      });
      out.assign(normalize(acc.add(N.mul(max(float(SKIP).sub(total), 0))))); // nothing sampled: the terrain normal
    });
    return out;
  });

  const surf = surface() as Node<'vec4'>;
  const normal = low ? normalize(nt.rgb.mul(2).sub(1)) : (detailNormal() as Node<'vec3'>);

  // ---------- large-scale life: macro tint, cavity, wet margins ----------
  let colour: Node<'vec3'> = surf.rgb.mul(macroTintNode(xz));
  // prairie: straw-coloured. Soil: darker, in plough rows a metre apart that fade out before they can shimmer.
  const soil = soilNode(biomeB.a), prairie = prairieNode(biomeB.a).mul(biomeA.g);
  colour = colour.mul(mix(vec3(1), vec3(...PRAIRIE_TINT), prairie));
  const rows = sin(xz.y.mul(Math.PI * 2)).mul(float(1).sub(smoothstep(15, 70, p.sub(cameraPosition).length())));
  colour = colour.mul(mix(vec3(1), vec3(0.85, 0.76, 0.7).mul(rows.mul(0.28).add(1)), soil));
  // from afar the woods are the green of their crowns and undergrowth, not the brown of the leaf litter
  colour = mix(colour, vec3(0.034, 0.05, 0.018), biomeA.r.mul(smoothstep(70, 260, p.sub(cameraPosition).length())).mul(0.8));
  if (tex.roadTex) colour = roads(colour, surf, xz, texture(tex.roadTex, xz.div(tex.size).add(0.5)), sets, layout!, tex.walkTex ? texture(tex.walkTex, xz.div(tex.size).add(0.5)).r : undefined);
  colour = colour.mul(clamp(float(1).sub(nt.a.sub(0.5).mul(1.6)), 0.75, 1)); // 128 is flat; hollows hold more, so darker
  // Moisture is e^(−d/40), d metres from the water. A broad damp margin (full within about 4 m, dry by 11 m), and the
  // soaked strip the water laps (full within 1.5 m, gone by 3 m), so the waterline reads darker next to the real water.
  const wet = smoothstep(0.76, 0.9, biomeB.g), soaked = smoothstep(0.928, 0.963, biomeB.g);
  colour = colour.mul(mix(1, 0.72, wet)).mul(mix(1, 0.62, soaked));
  // Dry ground is never glossy. Wet ground is smoother, but not so smooth that the sky's sheen at a low angle outshines the
  // darkening (at 0.35 the wet band read lighter than the dry sand).
  let roughness: Node<'float'> = mix(mix(0.75, 1, surf.a), 0.6, wet);
  // Under water: the bed is wet and matt, and a little darker and greener the deeper it lies (the water's own colour and
  // opacity come from the lake and river surfaces). The level is the highest of the four nearest map nodes, so the cells
  // along the shore count as water and the line is drawn by the full-resolution ground height, without stair-steps.
  const m = tex.mapGrid, f = clamp(xz.add(tex.size / 2).div(tex.size / (m - 1)), 0, m - 2), i0 = floor(f);
  const wt = texture(tex.waterTex), lv = (dx: number, dz: number) => wt.load(ivec2(int(i0.x).add(dx), int(i0.y).add(dz))).r;
  const depth = max(max(lv(0, 0), lv(1, 0)), max(lv(0, 1), lv(1, 1))).sub(y);
  const under = smoothstep(0, 0.15, depth);
  colour = mix(colour, colour.mul(mix(vec3(0.9), vec3(0.6, 0.74, 0.72), smoothstep(0.3, 3, depth))), under);
  roughness = mix(roughness, 0.9, under); // no sky sheen from the bed under the water

  const snow = snowNode(p, nt.g.mul(2).sub(1)).mul(float(1).sub(under));
  colour = mix(colour, vec3(0.78, 0.82, 0.88), snow);
  roughness = mix(roughness, 0.7, snow);

  const mat = new GroundMaterial({ metalness: 0 });
  mat.groundColorNode = colour;
  mat.roughnessNode = roughness;
  mat.normalNode = cameraViewMatrix.mul(vec4(normal, 0)).xyz.normalize();
  return mat;
}
