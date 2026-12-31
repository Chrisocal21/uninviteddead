/**
 * The Valley's ground: six CC0 photo texture sets (meadow, forest floor, granite, moss, sand, mud) blended by the biome maps.
 * Each kind of map is one array texture (a layer per set), so the whole ground costs two texture bindings.
 */
import { MeshStandardNodeMaterial, type DataArrayTexture, type Node, type NodeBuilder } from 'three/webgpu';
import {
  Fn, If, abs, cameraPosition, cameraViewMatrix, clamp, dFdx, dFdy, diffuseColor, float, floor, fract, int, ivec2, max, min, mix,
  mx_noise_float, normalize, positionWorld, pow, property, select, sin, smoothstep, step, texture, vec2, vec3, vec4,
} from 'three/tsl';
import type { Tier } from '../render/quality';
import { noiseNode, type NoiseIn } from './noise';
import { loadPhotoSets, type PhotoSets } from './photos';
import { WORLD_QUALITY } from './quality';
import { layLong } from './long';
import { layLoose } from './loose';
import { COVERED, PEBBLES, layStreets, loadStreets, noiseIn, type StreetPictures } from './road';
import type { ValleyTextures } from './textures';
import type { Layout } from '../valley/types';
import { mirror, pooled, rained } from './wet';

export { loadPhotoSets, type PhotoSets };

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
export type GroundSets = PhotoSets<GroundSetName> & { streets: StreetPictures };

/** Load the ground sets for `tier` (2k or 1k files) into two array textures, and then the pictures of the streets. */
export const loadGroundSets = async (tier: Tier, base = `${import.meta.env.BASE_URL}assets/textures/ground`): Promise<GroundSets> => {
  const sets = await loadPhotoSets(GROUND_SETS, base, WORLD_QUALITY[tier].textureSize, FLAT);
  return { ...sets, streets: await loadStreets() };
};

/** Metres per tile of each set. Against tiling, the tile is shifted by an offset that changes over about 20 metres. */
const TILE: Record<GroundSetName, number> = { meadow: 4, forest: 4, granite: 6, moss: 3, sand: 4, mud: 4 };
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

/** The noise over the whole land that `macroTintNode` is made from, and more: patches of 85 and 97 m, 230 m, and 14 m. */
const wideNoise = (xz: Node<'vec2'>, from?: NoiseIn) => noiseNode(xz, 680, 0.6, from);
/** The ground's large-scale life at world `xz`: brightness ±10% over about 100 m and a slow warm/cool drift (multiply by it). */
export const macroTintNode = (xz: Node<'vec2'>): Node<'vec3'> => macroTint(wideNoise(xz));
function macroTint(n: Node<'vec4'>): Node<'vec3'> {
  const life = vec3(float(1).add(n.b.mul(0.04)), 1, float(1).sub(n.b.mul(0.04))).mul(float(1).add(n.g.mul(0.1)));
  // pasture is never one green: paler, drier swathes 60 to 100 m across
  return life.mul(mix(vec3(1), vec3(1.42, 1.12, 0.92), smoothstep(-0.05, 0.5, n.r.mul(0.8)).mul(0.75)));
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
 * The biome-blended ground: weights from the two biome maps, moss on rock tops and in damp forest, planar sets with
 * anti-tiling, triplanar granite, macro tint, streets, cavity, wet margins by the water, and detail normals whiteout-blended
 * into the terrain normal. Sets whose weight is near zero are not sampled, nor is anything that lies under asphalt, and far
 * ground uses each set's average colour. Low tier skips the sets' detail normals and the second (anti-tiling) sample.
 */
export function createGroundMaterial(tex: ValleyTextures, sets: GroundSets, tier: Tier, layout?: Layout): MeshStandardNodeMaterial {
  const low = tier === 'low';
  const PLANAR = ['meadow', 'forest', 'moss', 'sand', 'mud'] as const;
  const k = (s: GroundSetName) => 1 / TILE[s], kg = k('granite');
  const avg = (s: GroundSetName) => vec4(...sets.average[s]);
  const sample = (arr: DataArrayTexture, s: GroundSetName, u: Node<'vec2'>, du: Grad) => texture(arr, u).depth(layer(s)).grad(du[0], du[1]);
  const grade = (c: Node<'vec3'>, s: GroundSetName) => {
    const g = GRADE[s], tinted = c.mul(vec3(g[0], g[1], g[2]));
    return mix(vec3(tinted.dot(vec3(0.2126, 0.7152, 0.0722))), tinted, g[3]);
  };
  const heights = tex.heightTex.image.data as Float32Array;
  let highest = -Infinity; for (let i = 0; i < heights.length; i += 17) highest = Math.max(highest, heights[i]);

  // The colour's function works out roughness and normal on the way (they come from the same pictures) and leaves them here: the material asks for the colour first.
  const rough = property('float', 'GroundRough'), shape = property('vec3', 'GroundShape'), glow = property('vec3', 'GroundGlow');
  /**
   * Everything the branches share is made into variables at the top. Inside a branch, derivatives are undefined, and three declares a shared
   * value where it is first used, so a value first used in one set's branch would be missing in the next set's.
   */
  const ground = Fn(() => {
    const p = positionWorld.toVar(), xz = p.xz.toVar(), px = dFdx(p).toVar(), py = dFdy(p).toVar(), gx = px.xz.toVar(), gy = py.xz.toVar();
    const footprint = max(gx.length(), gy.length()).toVar(), dist = p.sub(cameraPosition).length().toVar();
    const nt = texture(tex.normalTex, tex.worldToUv(xz)).toVar(), a = tex.biomeNode('a', xz).toVar(), b = tex.biomeNode('b', xz).toVar();
    const N = normalize(nt.rgb.mul(2).sub(1)).toVar(), from = noiseIn(sets.streets), near = noiseNode(xz, 64, 0, from).toVar(), wide = wideNoise(xz, from).toVar();
    const roadUv = xz.div(tex.size).add(0.5), road = tex.roads ? (texture(tex.roads, roadUv).depth(int(0)) as Node<'vec4'>).toVar() : null, concrete = tex.walkTex ? texture(tex.walkTex, roadUv).rg.sub(0.5).mul(8).toVar() : null, walk = concrete ? concrete.x.toVar() : null;

    // ---- how much of each set lies here ----
    // Ragged patches, `period` metres across (`bias` above 0 makes them fewer), faded to their average where a dot covers
    // too much of them to show, so they never shimmer.
    const patches = (n: Node<'float'>, period: number, bias: number, edge: number, mean: number) =>
      mix(smoothstep(0.5 + bias - edge, 0.5 + bias + edge, n.mul(0.5).add(0.5)), mean, smoothstep(period * 0.02, period * 0.08, footprint));
    // moss on flat-ish rock tops, and on half the forest floor (more where it is damp)
    const mossRock = a.b.mul(smoothstep(0.55, 0.75, N.y)).mul(patches(near.r, 9, 0.06, 0.04, 0.35)).toVar();
    const mossForest = a.r.mul(patches(near.g, 7, -0.12, 0.14, 0.75)).mul(mix(0.8, 0.95, smoothstep(0.3, 0.8, b.g))).toVar();
    // tilled soil is the mud set, over whatever grew there; under asphalt there is nothing to work out
    const soil = soilNode(b.a).toVar(), open = (road ? step(COVERED, road.r.sub(0.5).mul(16)) : float(1)).toVar(), wild = float(1).sub(soil).mul(open).toVar();
    const w: Record<GroundSetName, Node<'float'>> = {
      meadow: a.g.mul(wild).toVar(), forest: a.r.sub(mossForest).mul(wild).toVar(), granite: a.b.sub(mossRock).mul(wild).toVar(), moss: mossRock.add(mossForest).mul(wild).toVar(),
      sand: a.a.mul(wild).toVar(), mud: b.r.mul(wild).add(soil.mul(open)).toVar(),
    };
    // Anti-tiling (after Inigo Quilez): a slow noise picks one of eight shifted copies of the tile, blending each into the
    // next, so neighbouring stretches of ground never show the same repeat.
    const l = near.b.mul(0.5).add(0.5).mul(8).toVar(), ia = floor(l), f = fract(l).toVar();
    const offA = sin(vec2(3, 7).mul(ia)).toVar(), offB = sin(vec2(3, 7).mul(ia.add(1))).toVar();
    const bw = pow(abs(N), vec3(4)).toVar();
    bw.divAssign(bw.x.add(bw.y).add(bw.z));
    const tri = [
      { u: p.zy.mul(kg), g: [px.zy.mul(kg), py.zy.mul(kg)] as Grad, w: bw.x },
      { u: p.xz.mul(kg), g: [px.xz.mul(kg), py.xz.mul(kg)] as Grad, w: bw.y },
      { u: p.xy.mul(kg), g: [px.xy.mul(kg), py.xy.mul(kg)] as Grad, w: bw.z },
    ];

    // ---- colour, roughness and normal: only the sets with weight, and only near enough to tell ----
    const acc = vec4(0).toVar(), bumps = vec3(0).toVar(), total = float(0).toVar(), far = smoothstep(FAR0, FAR1, dist).toVar(), detail = float(1).sub(smoothstep(NORMALS * 0.3, NORMALS, dist)).toVar();
    const add = (s: GroundSetName, sampled: () => Node<'vec4'>, bump: () => Node<'vec3'>) => If(w[s].greaterThan(SKIP), () => {
      const c = avg(s).toVar(), n = N.toVar();
      If(dist.lessThan(FAR1), () => { c.assign(mix(sampled(), c, far)); });
      if (!low) If(dist.lessThan(NORMALS), () => { n.assign(bump()); });
      acc.addAssign(vec4(grade(c.rgb, s), c.a).mul(w[s]));
      bumps.addAssign(n.mul(w[s]));
      total.addAssign(w[s]);
    });
    for (const s of PLANAR) {
      const u = xz.mul(k(s)), du: Grad = [gx.mul(k(s)), gy.mul(k(s))];
      add(s, () => {
        const ca = sample(sets.albedo, s, low ? u : u.add(offA), du);
        return low ? ca : mix(ca, sample(sets.albedo, s, u.add(offB), du), smoothstep(0.2, 0.8, f));
      }, () => {
        const d = sample(sets.normal, s, u.add(select(f.greaterThan(0.5), offB, offA)), du).rgb.mul(2).sub(1); // the copy that dominates the colour; u runs along +x and v along +z
        return vec3(N.x.add(d.x.mul(detail)), N.y.mul(mix(1, d.z, detail)), N.z.add(d.y.mul(detail)));
      });
    }
    // granite: triplanar, so cliffs stay crisp instead of smearing; its normals whiteout per projection (after Ben Golus), swizzled back into world space
    add('granite', () => tri.reduce<Node<'vec4'>>((sum, t) => sum.add(sample(sets.albedo, 'granite', t.u, t.g).mul(t.w)), vec4(0)), () => {
      const t = tri.map((t) => sample(sets.normal, 'granite', t.u, t.g).rgb.mul(2).sub(1).mul(vec3(detail, detail, 1)));
      const nx = vec3(t[0].xy.add(N.zy), abs(t[0].z).mul(N.x)), ny = vec3(t[1].xy.add(N.xz), abs(t[1].z).mul(N.y)), nz = vec3(t[2].xy.add(N.xy), abs(t[2].z).mul(N.z));
      return nx.zyx.mul(tri[0].w).add(ny.xzy.mul(tri[1].w)).add(nz.mul(tri[2].w));
    });
    acc.divAssign(max(total, 1e-4));
    const colour = acc.rgb.toVar(), roughness = mix(0.75, 1, acc.a).toVar(), normal = normalize(bumps.add(N.mul(max(float(SKIP).sub(total), 0)))).toVar(); // nothing there: the terrain's own

    // ---- large-scale life ----
    colour.mulAssign(macroTint(wide));
    // prairie: straw-coloured. Soil: darker, in plough rows a metre apart that fade out before they can shimmer.
    colour.mulAssign(mix(vec3(1), vec3(...PRAIRIE_TINT), prairieNode(b.a).mul(a.g)));
    const rows = sin(xz.y.mul(Math.PI * 2)).mul(float(1).sub(smoothstep(15, 70, dist)));
    colour.mulAssign(mix(vec3(1), vec3(0.85, 0.76, 0.7).mul(rows.mul(0.28).add(1)), soil));
    // from afar the woods are the green of their crowns and undergrowth, not the brown of the leaf litter
    colour.assign(mix(colour, vec3(0.034, 0.05, 0.018), a.r.mul(smoothstep(70, 260, dist)).mul(0.8)));
    if (layout?.overgrown) {
      const [mr, mg, mb] = sets.average.meadow, over = (arr: DataArrayTexture) => (across: number) => sample(arr, 'meadow', xz.div(across), [gx.div(across), gy.div(across)]);
      layLong({ dist, near, meadow: a.g.mul(wild), cover: b.a, colour, normal }, layout.overgrown.age, 0.2126 * mr + 0.7152 * mg + 0.0722 * mb, over(sets.albedo), low ? null : over(sets.normal));
    }
    if (road) layStreets({ xz, dist, footprint, gx, gy, near, wide, road, walk, woods: a.r, colour, rough: roughness, normal }, tex, sets.streets, layout!);
    if (road && concrete && layout?.overgrown) {
      const lu = xz.div(1.7), pu = xz.div(PEBBLES[0]);
      layLoose({ xz, dist, near, tar: road.r.sub(0.5).mul(16), walk: concrete.x, wall: concrete.y, colour, rough: roughness, normal }, layout.overgrown.age, layout.washed,
        () => sample(sets.albedo, 'forest', lu, [gx.div(1.7), gy.div(1.7)]), () => texture(sets.streets.layers, pu).depth(int(PEBBLES[1])).grad(gx.div(PEBBLES[0]), gy.div(PEBBLES[0])) as Node<'vec4'>);
    }
    colour.mulAssign(clamp(float(1).sub(nt.a.sub(0.5).mul(1.6)), 0.75, 1)); // 128 is flat; hollows hold more, so darker
    // Moisture is e^(−d/40), d metres from the water. A broad damp margin (full within about 4 m, dry by 11 m), and the
    // soaked strip the water laps (full within 1.5 m, gone by 3 m), so the waterline reads darker next to the real water.
    const wet = smoothstep(0.76, 0.9, b.g), soaked = smoothstep(0.928, 0.963, b.g);
    colour.mulAssign(mix(1, 0.72, wet).mul(mix(1, 0.62, soaked)));
    // Dry ground is never glossy. Wet ground is smoother, but not so smooth that the sky's sheen at a low angle outshines the
    // darkening (at 0.35 the wet band read lighter than the dry sand).
    roughness.assign(mix(roughness, 0.6, wet));
    // Under water: the bed is wet and matt, and a little darker and greener the deeper it lies (the water's own colour and
    // opacity come from the lake and river surfaces). The level is the highest of the four nearest map nodes, so the cells
    // along the shore count as water and the line is drawn by the full-resolution ground height, without stair-steps.
    const under = float(0).toVar();
    If(b.g.greaterThan(0.7), () => { // no water is near where it is drier
      const m = tex.mapGrid, i0 = floor(clamp(xz.add(tex.size / 2).div(tex.size / (m - 1)), 0, m - 2)), wt = texture(tex.waterTex), lv = (dx: number, dz: number) => wt.load(ivec2(int(i0.x).add(dx), int(i0.y).add(dz))).r;
      const depth = max(max(lv(0, 0), lv(1, 0)), max(lv(0, 1), lv(1, 1))).sub(p.y);
      under.assign(smoothstep(0, 0.15, depth));
      colour.assign(mix(colour, colour.mul(mix(vec3(0.9), vec3(0.6, 0.74, 0.72), smoothstep(0.3, 3, depth))), under));
      roughness.assign(mix(roughness, 0.9, under)); // no sky sheen from the bed under the water
    });
    if (highest > SNOW[0] - 80) {
      const snow = snowNode(p, nt.g.mul(2).sub(1)).mul(float(1).sub(under));
      colour.assign(mix(colour, vec3(0.78, 0.82, 0.88), snow));
      roughness.assign(mix(roughness, 0.7, snow));
    }
    // Rain: asphalt gets nearly black and mirrors the sky, grass and earth only darken. Puddles stand where it is flat, in patches a few metres wide.
    glow.assign(vec3(0));
    If(rained.greaterThan(0.002), () => {
      const w = rained.mul(float(1).sub(under)).toVar(), hard = (road ? float(1).sub(smoothstep(COVERED - 0.2, COVERED + 1.4, road.r.sub(0.5).mul(16))) : float(0)).toVar(), level = smoothstep(0.965, 0.992, N.y);
      const spot = near.r.mul(0.62).add(near.g.mul(0.38)).mul(0.5).add(0.5), pool = smoothstep(0.7, 0.76, spot.add(pooled.mul(0.17))).mul(level).mul(smoothstep(0.25, 0.8, w)).mul(pooled).mul(mix(0.3, 1, hard)).toVar();
      colour.mulAssign(mix(1, mix(0.74, 0.58, hard), w)); colour.mulAssign(mix(1, 0.5, pool));
      roughness.assign(mix(mix(roughness, min(roughness, mix(0.68, 0.36, hard)), w), 0.06, pool));
      normal.assign(normalize(mix(normal, N, pool.mul(0.94))));
      glow.assign(mirror(normalize(cameraPosition.sub(p)).dot(mix(N, normal, 0.35).normalize()), mix(w.mul(mix(0.05, 0.34, hard)), 0.8, pool)));
    });
    rough.assign(roughness);
    shape.assign(normal);
    return colour;
  });

  const mat = new GroundMaterial({ metalness: 0 });
  mat.groundColorNode = ground() as Node<'vec3'>;
  mat.roughnessNode = rough;
  mat.emissiveNode = glow; // the sky in the puddles
  mat.normalNode = cameraViewMatrix.mul(vec4(shape, 0)).xyz.normalize();
  return mat;
}
