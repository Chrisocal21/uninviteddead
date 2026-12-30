/**
 * What plants are made of: leaves (pictures of whole branches and fronds, cut out, lit from both sides), bark (seven kinds, mossy where it is damp) and
 * boulders. Every plant is drawn instanced: the vertex shader puts each one in its place from three packed vec4s (`i0` x, y, z, yaw · `i1` scale, leanX,
 * leanZ, tint · `i2` band, health, phase, how much it bends) and moves it in the shared wind. All kinds share these three materials: which picture or bark
 * a corner wears is in the corner itself (`Info` in mesh.ts), so one draw can hold any mix of plants, and there is little to build while loading.
 *
 * The woods are leaves over leaves, dozens deep, so what is worked out for a pixel of leaf is kept to one look at its picture, its shadow and the lamps.
 * The sky's light and the haze change slowly over a branch: they are worked out at its corners.
 */
import { Color, CustomBlending, DoubleSide, LightingModel, NodeMaterial, OneFactor, Vector3, Vector4, ZeroFactor, type Node, type NodeBuilder } from 'three/webgpu';
import {
  Fn, abs, attribute, cameraPosition, clamp, cos, dFdx, dFdy, diffuseColor, dot, float, fract, fwidth, int, log2, max, mix, mx_noise_float, normalLocal, normalMap, normalView, normalViewGeometry,
  normalWorld, positionGeometry, positionViewDirection, positionWorld, pow, screenCoordinate, select, sin, smoothstep, texture, uniform, uniformArray, uv, varying, vec2, vec3, vec4,
} from 'three/tsl';
import type { OpenAir } from '../world/air';
import type { GroundSets } from '../world/ground';
import type { LightState } from '../world/lighting';
import { bayer4Node, bandNodes, type Fades } from './fade';
import { PICTURE, PICTURES, PICTURE_NAMES, type PictureName } from './pictures';
import type { PlantTextures } from './textures';
import { windNodes, type WindUniforms } from './wind';

/** Leaves are cut out where their alpha is below this. */
export const ALPHA_TEST = 0.45;

/** The key light, for what else glows when it shines through (the garden's leaves). */
export type PlantLight = { key: Node<'color'> & { value: Color }; keyDir: Node<'vec3'> & { value: Vector3 } };
const WHITER = new Color();
export function setPlantLight(l: PlantLight, s: LightState): void {
  l.key.value.set(s.keyColor);
  // nearer white than the sun itself, or the low sun turns the evergreens as rusty as autumn
  const { r, g, b } = l.key.value, y = r * 0.2126 + g * 0.7152 + b * 0.0722; l.key.value.lerp(WHITER.setRGB(y, y, y), 0.55).multiplyScalar(s.keyIntensity);
  l.keyDir.value.set(s.keyDir.x, s.keyDir.y, s.keyDir.z);
}
/** How much of the key light comes through a leaf standing at `at`: 1 looking straight at the sun, 0 with it behind you. Shadows are not in it. */
export const throughLeaf = (l: PlantLight, at: Node<'vec3'>): Node<'float'> => max(dot(at.sub(cameraPosition).normalize(), l.keyDir), 0);

// ---------- one plant in its place ----------

const i0 = attribute('i0', 'vec4') as Node<'vec4'>, i1 = attribute('i1', 'vec4') as Node<'vec4'>, i2 = attribute('i2', 'vec4') as Node<'vec4'>, info = attribute('info', 'vec4') as Node<'vec4'>;
/** Which picture or bark this corner wears, and in what time its bough swings (0 to 1): see `lookOf`. */
const look = int(info.z), phase = clamp(fract(info.z).sub(0.1).div(0.8), 0, 1) as Node<'float'>;

/** Turn `v` about +y by the plant's yaw (a model's +x ends up along (cos yaw, 0, −sin yaw), as scatter lays logs). */
const yawed = (v: Node<'vec3'>) => { const c = cos(i0.w), s = sin(i0.w); return vec3(v.x.mul(c).add(v.z.mul(s)), v.y, v.z.mul(c).sub(v.x.mul(s))) as Node<'vec3'>; };
/** Where a corner is: scaled, turned, leant (more the higher up), moved to the plant's place, plus `sway`. */
const placed = (sway: Node<'vec3'> | null) => Fn(() => {
  const q = yawed(positionGeometry.mul(i1.x)).toVar(), p = vec3(q.x.add(i1.y.mul(q.y)), q.y, q.z.add(i1.z.mul(q.y))).add(i0.xyz);
  return sway ? p.add(sway) : p;
})() as Node<'vec3'>;

/** A plant's own shade of its kind's green (`tint` −1 to 1): a little lighter or darker, a little yellower or bluer. */
export const shadeOf = (tint: Node<'float'>): Node<'vec3'> => { const v = fract(tint.mul(91.7).add(0.5)).sub(0.5); return vec3(tint.mul(0.09).add(1), 1, float(1).sub(tint.mul(0.12))).mul(v.mul(0.26).add(1)) as Node<'vec3'>; };
/** A leaf's color on a plant that is not well: browner as `health` falls from 1. */
export const withered = (c: Node<'vec3'>, health: Node<'float'>): Node<'vec3'> => mix(vec3(dot(c, vec3(0.3, 0.59, 0.11))).mul(vec3(1.5, 0.98, 0.55)), c, clamp(health.mul(1.35), 0, 1)) as Node<'vec3'>;

/**
 * How much of a pixel (0..1) lies inside the line where `alpha` crosses `cut`. `soft` (0 to 1): the picture is seen so small that its alpha is no line any more
 * but how much of the pixel is leaf, and that is what is taken. Cut at a line there, fine sprays ran together into broad leaves.
 */
export const softEdge = (alpha: Node<'float'>, cut: number, soft: Node<'float'> | number = 0) => clamp(alpha.sub(cut).div(max(max(fwidth(alpha), soft), 1e-4)).add(0.5), 0, 1) as Node<'float'>;
/** Cut `m` out sample by sample by its opacity, leaving the picture's own alpha as it was (the last stage divides by it). */
export function softly(m: NodeMaterial) {
  m.alphaToCoverage = true;
  m.blending = CustomBlending;
  m.blendSrc = OneFactor; m.blendDst = ZeroFactor;
  m.blendSrcAlpha = ZeroFactor; m.blendDstAlpha = OneFactor;
}

// ---------- light ----------

type Direct = { lightDirection: Node<'vec3'>; lightColor: Node<'vec3'>; reflectedLight: { directDiffuse: { addAssign(v: unknown): void }; directSpecular: { addAssign(v: unknown): void } } };
/**
 * The light on a plant: the sun and the lamps on the side that faces them and, through a leaf, on the side that does not, brightest looking
 * into the light; the sky's light as worked out at the corners (`sky`). `shade`: how far a direct light reaches in (0 to 1). `through`: how much a leaf lets by. `gloss`: a wet shine.
 */
export class PlantLighting extends LightingModel {
  constructor(private readonly o: { sky: Node<'vec3'>; shade: Node<'float'>; through?: Node<'float'>; gloss?: Node<'float'>; /** What of any light its waxy skin throws back uncolored. */ sheen?: number }) { super(); }
  direct(input: unknown) {
    const { lightDirection: l, lightColor, reflectedLight } = input as Direct, { through, gloss, shade } = this.o, n = normalView, nl = dot(n, l), light = lightColor.mul(shade).mul(1 / Math.PI).toVar(), c = diffuseColor.rgb;
    if (!through) { reflectedLight.directDiffuse.addAssign(light.mul(c).mul(max(nl, 0))); return; }
    const against = max(dot(positionViewDirection, l).negate(), 0), front = max(nl.mul(0.8).add(0.2), 0), back = max(nl.mul(-0.5).add(0.12), 0).mul(0.8).add(against.mul(against).mul(0.95)).mul(through);
    reflectedLight.directDiffuse.addAssign(light.mul(c.add(this.o.sheen ?? 0).mul(front).add(c.mul(vec3(1.3, 1.22, 0.42)).mul(back))));
    if (gloss) { const h = l.add(positionViewDirection).normalize(), s = max(dot(n, h), 0); reflectedLight.directSpecular.addAssign(light.mul(pow(s, 18).mul(gloss))); }
  }
  indirect(builder: NodeBuilder) { (builder.context as { reflectedLight: { indirectDiffuse: { addAssign(v: unknown): void } } }).reflectedLight.indirectDiffuse.addAssign(this.o.sky.mul(diffuseColor.rgb.add(this.o.sheen ?? 0))); }
}

/**
 * A plant material: placed in `positionNode` (the shadow pass copies it, so the shadows stand where the plants do), its color from `plantColorNode` and
 * not `colorNode` (the shadow pass reads that one for its alpha, and would work out the bark for every shadow), its light and its haze as above.
 * `cutNode` is the leaves' cut alone: what an impostor is baked with.
 */
export class PlantMaterial extends NodeMaterial {
  plantColorNode: Node<'vec3'> | null = null;
  cutNode: Node<'bool'> | null = null;
  light: PlantLighting | null = null;
  haze: Node<'vec4'> | null = null;
  constructor() { super(); this.lights = true; }
  setupPosition(builder: NodeBuilder) { normalLocal.assign(yawed(normalLocal)); return super.setupPosition(builder); }
  setupDiffuseColor(builder: NodeBuilder) { super.setupDiffuseColor(builder); if (this.plantColorNode) diffuseColor.rgb.assign(this.plantColorNode); }
  setupLightingModel() { return this.light!; }
  setupFog(builder: NodeBuilder, out: Node<'vec4'>) { const h = this.haze; return h ? (vec4(mix(out.rgb, h.rgb, h.a), out.a) as Node<'vec4'>) : super.setupFog(builder, out); }
}

/** What of any light a leaf's waxy skin throws back uncolored: without it the woods are greener than any real ones. */
export const SHEEN = 0.022;
/** How each picture looks in the valley's light: its color, how much light a leaf lets through, and how much it shines. */
const LEAVES: Record<PictureName, [r: number, g: number, b: number, through: number, gloss: number]> = {
  fir: [0.92, 1, 0.9, 0.35, 0], fir2: [0.92, 1, 0.9, 0.35, 0], hemlock: [0.95, 1, 0.85, 0.42, 0], hemlock2: [0.95, 1, 0.85, 0.42, 0], cedar: [0.95, 1, 0.8, 0.42, 0.02], cedar2: [0.95, 1, 0.8, 0.42, 0.02],
  twigs: [1, 1, 1, 0, 0], fern: [0.9, 1, 0.8, 0.75, 0.03], maple: [0.9, 0.95, 0.75, 0.9, 0.02], alder: [0.9, 0.95, 0.75, 0.8, 0.02], birch: [0.95, 1, 0.75, 0.9, 0.02], willow: [1, 1, 0.8, 0.8, 0.02],
  vine: [0.9, 0.95, 0.7, 1, 0.02], berry: [0.85, 0.95, 0.75, 0.9, 0.02], salal: [0.85, 0.95, 0.75, 0.35, 0.09], huckle: [0.95, 1, 0.75, 0.9, 0.01],
};

export type PlantMaterials = {
  bark: PlantMaterial; leaf: PlantMaterial; rock: PlantMaterial;
  light: PlantLight; /** Where each model gives way to the next (`fade.ts`): set `eye` to the camera's place every frame. */ fades: Fades;
};

/** The three materials every plant is drawn with. `air`: the sky's light and the haze, from the sky. */
export function createPlantMaterials(tex: PlantTextures, wind: WindUniforms, fades: Fades, ground: GroundSets, air: OpenAir): PlantMaterials {
  const { sway } = windNodes(wind), light: PlantLight = { key: uniform(new Color()) as PlantLight['key'], keyDir: uniform(new Vector3(0, 1, 0)) as PlantLight['keyDir'] };
  const seen = info.w, normal = yawed(attribute('normal', 'vec3') as Node<'vec3'>);
  const make = (name: string, flutter: Node<'float'> | null, still = false) => {
    const m = new PlantMaterial(); m.name = name; m.positionNode = placed(still ? null : (sway(i0.xyz, positionGeometry, positionGeometry.y.mul(i1.x), i2.w, info.x.mul(i1.x), flutter ?? float(0), phase, i2.z) as Node<'vec3'>));
    m.haze = varying(air.haze(placed(null)), 'vPlantHaze') as Node<'vec4'>; return m;
  };
  /** What of it shows between the model before and the model after, and the point of the change at which a trunk goes over whole. */
  const { share, whole } = bandNodes(fades, i0.xyz, i2.x, i1.w);

  const bark = (() => {
    const m = make('bark', null), t = uv(), layer = int(varying(info.z, 'vBarkLook'));
    m.positionNode = select(whole, m.positionNode!, i0.xyz.sub(vec3(0, 500, 0))) as Node<'vec3'>; // the model that is not its turn's folds away: no pixel has to be thrown out, so what is behind a trunk is never drawn
    const color = texture(tex.bark, t).depth(layer).rgb, lie = texture(tex.relief, t).depth(layer), n2 = lie.xy.mul(2).sub(1).toVar();
    m.normalNode = normalMap(vec3(lie.xy, max(float(1).sub(dot(n2, n2)), 0.04).sqrt().mul(0.5).add(0.5)), vec2(1.15));
    // moss: thick at the foot, on the shaded north side and on top of what lies or leans, thinning into the furrows' ridges
    const mossy = vec3(...(ground.average.moss.slice(0, 3) as [number, number, number])).mul(vec3(0.62, 0.68, 0.3)), damp = varying(info.y, 'vMoss'), patch = mx_noise_float(positionWorld.mul(vec3(1.7, 0.8, 1.7))), n = normalWorld;
    const grown = damp.mul(0.62).sub(n.z.mul(0.3)).add(n.y.mul(0.65)).add(patch.mul(0.6)).sub(lie.z.mul(0.35)).sub(0.12);
    m.plantColorNode = mix(color, mossy.mul(lie.z.mul(0.9).add(0.55)), smoothstep(0.08, 0.5, grown).mul(smoothstep(0.02, 0.15, damp)).mul(0.92)) as Node<'vec3'>;
    const shade = varying(seen, 'vBarkSeen'); m.light = new PlantLighting({ sky: varying(air.light(normal).mul(seen), 'vBarkSky').mul(lie.z.mul(0.55).add(0.62)) as Node<'vec3'>, shade: shade.mul(0.5).add(0.5) as Node<'float'> });
    return m;
  })();

  const leaf = (() => {
    const m = make('leaf', info.y.mul(i1.x) as Node<'float'>), t = uv(); m.side = DoubleSide;
    const of = (f: (n: PictureName) => Vector4) => uniformArray(PICTURE_NAMES.map(f), 'vec4').element(look) as unknown as Node<'vec4'>, own = of((n) => new Vector4(...LEAVES[n].slice(0, 3), PICTURES[n].thin)), kind = of((n) => new Vector4(LEAVES[n][3], LEAVES[n][4], 0, 0));
    const pic = texture(tex.leaves, t).depth(int(varying(info.z, 'vLeafLook'))), tone = varying(vec4(own.xyz.mul(shadeOf(i1.w)), own.w), 'vLeafTone'), more = varying(vec4(kind.xy, seen, i2.y), 'vLeafMore');
    const dx = dFdx(t).mul(vec2(PICTURE.width, PICTURE.height)), dy = dFdy(t).mul(vec2(PICTURE.width, PICTURE.height)), mip = max(log2(max(dot(dx, dx), dot(dy, dy))).mul(0.5), 0);
    m.cutNode = pic.a.greaterThan(ALPHA_TEST);
    // A mask, not `alphaTest`: the shadow pass's shared material takes each caster's `alphaTest`, and flipping it between zero and not made three build every shadow caster's key again every frame (about 7 ms).
    const lot = bayer4Node(screenCoordinate.xy), s = varying(share, 'vShare'), mine = lot.greaterThanEqual(s.y).and(lot.lessThan(s.x)); m.maskShadowNode = m.cutNode; // what casts a shadow never changes over
    const edge = softEdge(pic.a as Node<'float'>, ALPHA_TEST, clamp(mip.sub(0.25).mul(0.8), 0, 1) as Node<'float'>).toVar(); m.maskNode = edge.greaterThan(0.1).and(mine); m.opacityNode = edge; softly(m);
    m.plantColorNode = withered(pic.rgb.mul(tone.xyz) as Node<'vec3'>, more.w as Node<'float'>);
    m.normalNode = normalViewGeometry; // a crown is lit as one round thing: the normals point out of it on both sides of a leaf
    m.light = new PlantLighting({ sky: varying(air.light(normal).mul(seen), 'vLeafSky') as Node<'vec3'>, shade: more.z.mul(0.55).add(0.45) as Node<'float'>, through: more.x as Node<'float'>, gloss: more.y as Node<'float'>, sheen: SHEEN });
    return m;
  })();

  const rock = (() => {
    const m = make('rock', null, true), granite = 2, moss = 3; // layers in GROUND_SETS order
    // granite from three sides, 3 m to a tile (a boulder never moves), mossy where it faces up
    const p = positionWorld.div(3), n = normalWorld, w4 = pow(abs(n), vec3(4)), w = w4.div(w4.x.add(w4.y).add(w4.z)), side = (q: Node<'vec2'>) => texture(ground.albedo, q).depth(int(granite)).rgb;
    const stone = side(p.zy as Node<'vec2'>).mul(w.x).add(side(p.xz as Node<'vec2'>).mul(w.y)).add(side(p.xy as Node<'vec2'>).mul(w.z)).mul(vec3(0.55, 0.55, 0.53)), cover = smoothstep(0.35, 0.8, n.y).mul(smoothstep(-0.35, 0.2, mx_noise_float(positionWorld.mul(0.9))));
    m.positionNode = select(whole, m.positionNode!, i0.xyz.sub(vec3(0, 500, 0))) as Node<'vec3'>;
    m.plantColorNode = mix(stone, texture(ground.albedo, positionWorld.xz.div(1.5)).depth(int(moss)).rgb.mul(vec3(0.5, 0.56, 0.32)), cover) as Node<'vec3'>;
    const shade = varying(seen, 'vRockSeen'); m.light = new PlantLighting({ sky: varying(air.light(normal).mul(seen), 'vRockSky') as Node<'vec3'>, shade });
    return m;
  })();
  return { bark, leaf, rock, light, fades };
}
