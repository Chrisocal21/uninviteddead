/**
 * The far woods: past the mid band every tree is a picture of itself, on a board that turns to face you.
 *
 * Bake, while loading: every model of a tree is drawn from eight sides, looking down a little, into two sheets: its color, and which way it faces with how much of the
 * sky it sees there. Both are drawn at twice their size and made smaller, with nothing where there is no leaf, so that a crown's edge is soft and its smaller
 * sizes keep its color. Drawn: one board per tree of the valley, all in one draw, with the two views nearest to where you stand mixed. They are lit as the trees they stand
 * for are, and take over from them pixel by pixel (`fade.ts`).
 */
import {
  Box2, BufferAttribute, Color, DoubleSide, Group, InstancedBufferGeometry, InstancedInterleavedBuffer, InterleavedBufferAttribute, LinearFilter, LinearMipmapLinearFilter, Mesh, NodeMaterial, OrthographicCamera,
  RenderTarget, Scene, Vector2, Vector4, type Node, type Texture, type WebGPURenderer,
} from 'three/webgpu';
import {
  abs, atan, attribute, cameraPosition, cameraProjectionMatrix, cameraViewMatrix, cameraWorldMatrix, cos, float, floor, fract, int, max, mix, normalGeometry, positionGeometry, pow, screenCoordinate, select, sign, sin, texture,
  uniformArray, uv, varying, vec2, vec3, vec4,
} from 'three/tsl';
import { INSTANCE_STRIDE, type ValleyData } from '../valley/types';
import type { OpenAir } from '../world/air';
import type { WorldQuality } from '../world/quality';
import { herdOf } from './draw';
import { bayer4Node, farFadeNode, FADE } from './fade';
import type { PlantModelSet } from './generator';
import { PlantLighting, PlantMaterial, SHEEN, shadeOf, softEdge, softly, withered, type PlantMaterials } from './material';
import { thinned } from './solid';
import { PLANT_KINDS, TREE_KINDS, VARIANTS } from './species';
import { GPU_STRIDE } from './stand';

/** The layer the far trees are on. */
export const IMPOSTOR_LAYER = 4;
const VIEWS = 8, ACROSS = 2, DOWN = (TREE_KINDS.length * VARIANTS) / ACROSS;
/** How far down the bake looks (radians): the far woods are mostly seen from a little above. */
const TILT = (8 * Math.PI) / 180;
const CUT = 0.5;
/**
 * How much of the direct light reaches a far crown. A tree shades itself, dark inside and on its far side; a flat picture cannot, and in sunlight it came out
 * brighter than the tree it takes over from.
 */
const CROWN_SHADE = 0.62;

/** The board that holds a model (`positions`, xyz) seen from every side: half its width, its foot and its top (m), with a little air round it. */
export function frameOf(positions: Float32Array): [half: number, foot: number, top: number] {
  const c = Math.cos(TILT), s = Math.sin(TILT); let w = 0, lo = Infinity, hi = -Infinity;
  for (let i = 0; i < positions.length; i += 3) { const r = Math.hypot(positions[i], positions[i + 2]), y = positions[i + 1] * c; w = Math.max(w, r); lo = Math.min(lo, y - r * s); hi = Math.max(hi, y + r * s); }
  const m = (hi - lo) * 0.012 + 0.02; return [w * 1.03 + 0.05, lo / c - m, hi / c + m];
}

export type Pictures = { color: Texture; facing: Texture; frames: [number, number, number][]; dispose(): void };
const i0 = attribute('i0', 'vec4') as Node<'vec4'>, i1 = attribute('i1', 'vec4') as Node<'vec4'>, i2 = attribute('i2', 'vec4') as Node<'vec4'>, info = attribute('info', 'vec4') as Node<'vec4'>;

/** Draw the sheets. `size`: pixels a tree is tall in them (it gets half as many across). */
export async function bakeImpostors(renderer: WebGPURenderer, models: PlantModelSet, materials: PlantMaterials, size: number): Promise<Pictures> {
  const trees = TREE_KINDS.flatMap((k) => models.slice(PLANT_KINDS.indexOf(k) * VARIANTS, (PLANT_KINDS.indexOf(k) + 1) * VARIANTS)), frames = trees.map((m) => frameOf(m.lods[0].positions)), W = (VIEWS * ACROSS * size) / 2;
  const sheet = (k: number) => { const t = new RenderTarget(W * k, size * k * DOWN, { depthBuffer: false, generateMipmaps: true, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter }); t.texture.anisotropy = 4; renderer.initRenderTarget(t); t.texture.generateMipmaps = false; return t; };
  const row = (k: number) => new RenderTarget(W * k * 2, size * k * 2, { generateMipmaps: true, minFilter: LinearMipmapLinearFilter }), sheets = [sheet(1), sheet(0.5)], rows = [row(1), row(0.5)];

  // where a corner comes on the row: i0 is the middle of its place, its foot, and half its width and its height there (all of the row being −1 to 1); i1 the model's frame; i2 the side it is seen from
  const c = cos(i2.x), s = sin(i2.x), p = positionGeometry, tilt = [Math.cos(TILT), Math.sin(TILT)], across = p.x.mul(c).sub(p.z.mul(s)), out = p.x.mul(s).add(p.z.mul(c)), up = p.y.mul(tilt[0]).sub(out.mul(tilt[1])), near = p.y.mul(tilt[1]).add(out.mul(tilt[0]));
  const place = vec4(i0.x.add(across.div(i1.x).mul(i0.z)), i0.y.add(up.div(tilt[0]).sub(i1.y).div(i1.z.sub(i1.y)).mul(i0.w)), float(0.5).sub(near.div(200)), 1);
  const n = normalGeometry.normalize(), flat = n.xz.div(abs(n.x).add(abs(n.y)).add(abs(n.z))), signs = vec2(select(flat.x.lessThan(0), -1, 1), select(flat.y.lessThan(0), -1, 1)), round = select(n.y.lessThan(0), float(1).sub(abs(flat.yx)).mul(signs), flat);
  const make = (from: PlantMaterial, value: Node<'vec4'>) => { const m = new NodeMaterial(); m.vertexNode = place as Node<'vec4'>; m.fragmentNode = value; if (from.cutNode) m.maskNode = from.cutNode; m.side = DoubleSide; m.fog = false; return m; };
  const stuff = ['bark', 'leaf'] as const, paint = stuff.map((k) => [make(materials[k], vec4(pow(max(materials[k].plantColorNode!, 0), vec3(1 / 2.2)), 1) as Node<'vec4'>), make(materials[k], vec4(varying(round).mul(0.5).add(0.5), varying(info.w), 1) as Node<'vec4'>)]);

  const herd = herdOf(trees), all = trees.map((_, t) => {
    const at = new Float32Array(VIEWS * GPU_STRIDE), [half, foot, top] = frames[t];
    for (let v = 0; v < VIEWS; v++) at.set([((((t % ACROSS) * VIEWS + v + 0.5) / (VIEWS * ACROSS)) * 2 - 1), -1, 1 / (VIEWS * ACROSS), 2, half, foot, top, 0, (v * 2 * Math.PI) / VIEWS, 1, 0, 0], v * GPU_STRIDE);
    const buf = new InstancedInterleavedBuffer(at, GPU_STRIDE, 1);
    return stuff.flatMap((_, k) => {
      const span = herd.spans[1][t][k]; if (!span) return [];
      const g = new InstancedBufferGeometry(); for (const [name, a] of Object.entries(herd.attributes)) g.setAttribute(name, a);
      g.setIndex(herd.index); g.setDrawRange(...span); g.instanceCount = VIEWS; [0, 1, 2].forEach((i) => g.setAttribute(`i${i}`, new InterleavedBufferAttribute(buf, 4, i * 4)));
      const m = new Mesh(g, paint[k][0]); m.frustumCulled = false; return [{ m, k }];
    });
  });

  const scene = new Scene(), camera = new OrthographicCamera(), was = { color: renderer.getClearColor(new Color()), alpha: renderer.getClearAlpha(), target: renderer.getRenderTarget() }, half = (t: RenderTarget) => new Box2(new Vector2(), new Vector2(t.width / 2, t.height / 2));
  renderer.setClearColor(0x000000, 0);
  try {
    for (const pass of [0, 1]) { // every shader at once, for the row it is drawn on
      const some = paint.map((pair, k) => { const m = all.flat().find((x) => x.k === k)!.m.clone(); m.material = pair[pass]; return m; });
      scene.add(...some); renderer.setRenderTarget(rows[pass]); await renderer.compileAsync(scene, camera); scene.remove(...some);
    }
    for (let r = 0; r < DOWN; r++) {
      const here = all.slice(r * ACROSS, (r + 1) * ACROSS).flat(); scene.add(...here.map((x) => x.m));
      for (const pass of [0, 1]) {
        for (const { m, k } of here) m.material = paint[k][pass];
        renderer.setRenderTarget(rows[pass]); renderer.render(scene, camera);
        sheets[pass].texture.generateMipmaps = r === DOWN - 1; // the last one makes the smaller sizes
        renderer.copyTextureToTexture(rows[pass].texture, sheets[pass].texture, half(rows[pass]), new Vector2(0, r * (rows[pass].height / 2)), 1);
      }
      scene.remove(...here.map((x) => x.m));
    }
  } catch (e) { for (const t of sheets) t.dispose(); throw e; } finally {
    renderer.setRenderTarget(was.target); renderer.setClearColor(was.color, was.alpha);
    for (const { m } of all.flat()) m.geometry.dispose(); for (const m of paint.flat()) m.dispose(); for (const t of rows) t.dispose();
  }
  return { color: sheets[0].texture, facing: sheets[1].texture, frames, dispose() { for (const t of sheets) t.dispose(); } };
}

/** Every tree of the valley, thinned by `density`, as the chip wants it: x, y, z, yaw · scale, leanX, leanZ, tint · which picture, health, 0, 0. */
export function farTrees({ tiles }: Pick<ValleyData, 'tiles'>, density: number): Float32Array {
  const out: number[] = [];
  for (const { plants: { kind, variant, data } } of tiles) for (let i = 0; i < kind.length; i++) {
    const s = i * INSTANCE_STRIDE, k = TREE_KINDS.indexOf(PLANT_KINDS[kind[i]]); if (k < 0 || (data[s + 9] <= 1 && thinned(data[s + 7], i, density))) continue;
    out.push(...data.subarray(s, s + 8), k * VARIANTS + variant[i], Math.min(1, data[s + 9]), 0, 0);
  }
  return new Float32Array(out);
}

export type ImpostorLayer = { object: Group; /** The tree standing here is gone. */ hide(x: number, z: number): void; dispose(): void };

export function createImpostorLayer(data: ValleyData, pics: Pictures, q: WorldQuality, materials: PlantMaterials, air: OpenAir, castShadow: boolean): ImpostorLayer {
  const inst = farTrees(data, q.treeDensity), geo = new InstancedBufferGeometry(), buf = new InstancedInterleavedBuffer(inst, GPU_STRIDE, 1), broad = [0.45, 0.5, 0.95, 0.9, 0.9]; // how much light the leaves of each kind let through
  geo.setAttribute('position', new BufferAttribute(new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 1, 0]), 3)); geo.setAttribute('normal', new BufferAttribute(new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1]), 3));
  geo.setAttribute('uv', new BufferAttribute(new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), 2)); geo.setIndex([0, 1, 3, 0, 3, 2]); [0, 1, 2].forEach((i) => geo.setAttribute(`i${i}`, new InterleavedBufferAttribute(buf, 4, i * 4))); geo.instanceCount = inst.length / GPU_STRIDE;

  // its corners: turned to face you, or, in a shadow map, the light
  type Columns = { element(i: number): Node<'vec4'> };
  const frame = uniformArray(pics.frames.map((f, i) => new Vector4(...f, broad[Math.floor(i / VARIANTS)])), 'vec4').element(int(i2.x.add(0.5))) as unknown as Node<'vec4'>, base = i0.xyz, flat = (cameraProjectionMatrix as unknown as Columns).element(3).w;
  const to = mix(cameraPosition.sub(base), (cameraWorldMatrix as unknown as Columns).element(2).xyz, flat), dir = to.xz.div(max(to.xz.length(), 1e-4)).toVar();
  const f = fract(atan(dir.x, dir.y).sub(i0.w).div(2 * Math.PI)).mul(VIEWS).toVar(), a = floor(f), b = a.add(1).mod(VIEWS), up = mix(frame.y, frame.z, uv().y).mul(i1.x), side = uv().x.sub(0.5).mul(2).mul(frame.x).mul(i1.x);
  const placed = base.add(vec3(dir.y, 0, dir.x.negate()).mul(side)).add(vec3(i1.y.mul(up), up, i1.z.mul(up))) as Node<'vec3'>, dist = base.sub(materials.fades.eye).length();
  const mat = new PlantMaterial(); mat.name = 'far trees'; mat.side = DoubleSide; mat.haze = varying(air.haze(placed), 'vFarHaze') as Node<'vec4'>;
  mat.positionNode = select(dist.greaterThanEqual(q.midTree - FADE).and(dist.lessThanEqual(q.viewDistance)), placed, base) as Node<'vec3'>;
  const views = varying(vec4(a, b, f.sub(a), farFadeNode(materials.fades, base)), 'vFarViews'), own = varying(vec4(floor(i2.x.div(ACROSS).add(0.01)), i2.x.add(0.01).mod(ACROSS).floor(), i2.y, frame.w), 'vFarOwn'), spun = varying(vec2(cos(i0.w), sin(i0.w)), 'vFarSpun');

  // its pixels: the two views nearest to where you stand
  const cell = vec2(uv().x, float(1).sub(uv().y)), at = (v: Node<'float'>) => vec2(own.y.add(0.5).floor().mul(VIEWS).add(v).add(cell.x).div(VIEWS * ACROSS), own.x.add(0.5).floor().add(cell.y).div(DOWN)), ua = at(views.x as Node<'float'>), ub = at(views.y as Node<'float'>);
  const pic = mix(texture(pics.color, ua), texture(pics.color, ub), views.z).toVar(), mine = bayer4Node(screenCoordinate.xy).lessThan(views.w), edge = softEdge(pic.a as Node<'float'>, CUT);
  mat.maskShadowNode = pic.a.greaterThan(CUT).and(mine); mat.maskNode = edge.greaterThan(0).and(mine); mat.opacityNode = edge; softly(mat);
  mat.plantColorNode = withered(pow(pic.rgb.div(max(pic.a, 1e-3)), vec3(2.2)).mul(varying(shadeOf(i1.w), 'vFarShade')) as Node<'vec3'>, own.z as Node<'float'>);
  const look = mix(texture(pics.facing, ua), texture(pics.facing, ub), views.z), g = look.rgb.div(max(look.a, 1e-3)).toVar(), o = g.xy.mul(2).sub(1).toVar(), ny = float(1).sub(abs(o.x)).sub(abs(o.y)).toVar(), folded = max(ny.negate(), 0);
  const n = vec3(o.x.sub(sign(o.x).mul(folded)), ny, o.y.sub(sign(o.y).mul(folded))).normalize().toVar(), world = vec3(n.x.mul(spun.x).add(n.z.mul(spun.y)), n.y, n.z.mul(spun.x).sub(n.x.mul(spun.y))).toVar();
  mat.normalNode = (cameraViewMatrix as unknown as Node<'mat4'>).mul(vec4(world, 0)).xyz.normalize() as Node<'vec3'>;
  const from = (v: Node<'vec3'>, name: string) => varying(air.light(v), name) as Node<'vec3'>, above = from(vec3(0, 1, 0), 'vFarAbove'), below = from(vec3(0, -1, 0), 'vFarBelow'), beside = from(vec3(dir.x, 0, dir.y) as Node<'vec3'>, 'vFarBeside'), y2 = n.y.mul(n.y);
  mat.light = new PlantLighting({ sky: mix(beside, select(n.y.greaterThan(0), above, below), y2).mul(g.z) as Node<'vec3'>, shade: g.z.mul(0.55).add(0.45).mul(CROWN_SHADE) as Node<'float'>, through: own.w as Node<'float'>, sheen: SHEEN });

  const mesh = new Mesh(geo, mat), object = new Group(); mesh.name = object.name = 'far trees'; mesh.frustumCulled = false; mesh.castShadow = castShadow; mesh.receiveShadow = true; mesh.layers.set(IMPOSTOR_LAYER); object.add(mesh);
  mesh.renderOrder = 1; // after the land and the near trees, so that what stands before them hides them
  return {
    object,
    hide(x, z) { for (let i = 0; i < inst.length; i += GPU_STRIDE) if (Math.abs(inst[i] - x) < 0.06 && Math.abs(inst[i + 2] - z) < 0.06 && inst[i + 1] > -1e4) { inst[i + 1] = -1e5; buf.addUpdateRange(i, GPU_STRIDE); buf.needsUpdate = true; } }, // past the farthest that is drawn
    dispose() { object.remove(mesh); geo.dispose(); mat.dispose(); },
  };
}
