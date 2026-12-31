/** Every door in one drawing. Each has its own stretch of the mesh, and only one that moves is written again: a door on its own costs a drawing, one more for its glass, and another for every layer of shadow. */
import { BufferAttribute, BufferGeometry, DoubleSide, Group, Mesh, MeshStandardNodeMaterial, type Material, type Node, type Texture } from 'three/webgpu';
import { abs, attribute, cameraPosition, clamp, float, min, mix, normalWorldGeometry, normalize, positionWorld, reflect, select, smoothstep, texture, varying, vec2, vec3, vec4 } from 'three/tsl';
import { skyLight } from '../land/world/indoors';
import { look } from '../build/skins';
import { mirrored, sheen } from './panes';
import { Kit } from './kit';

let clear: MeshStandardNodeMaterial | null = null, seenIn: { env: Texture; dirt: Texture } | null = null;
/** What shows in the panes: the sky it mirrors, and the same weather as on the walls. Before the first one is made. */
export const lookOfGlass = (env: Texture, dirt: Texture) => { seenIn = { env, dirt }; };
type F = Node<'float'>;
/** The dark in an empty window: `dusted` makes it out of a sheet that looks like this. A room looks dark from the street by day, and you see into it only when you are near. Never from inside, and not at night, when a light in there shows. */
export const DARKNESS = look('plain', 0);
/**
 * The panes of the doors and windows you can go through. What is behind them comes through as it is: no gray over all of it. From outside the sky and the trees across the street show in
 * them, more the further you look along them; the dust sits round the edges, in the corners at the bottom and in a few streaks.
 */
export function clearGlass(): MeshStandardNodeMaterial {
  if (clear) return clear;
  const m = new MeshStandardNodeMaterial({ metalness: 0, roughness: 0.95, transparent: true, depthWrite: false, side: DoubleSide }); m.name = 'clear glass'; clear = m;
  const raw = varying(attribute('uv', 'vec2') as Node<'vec2'>), empty = raw.x.lessThan(-0.5), window = raw.x.greaterThan(3), at = raw.sub(select(window, 4, 0)), tooth = select(empty.not().and(raw.x.add(raw.y).lessThan(1e-4)), 1, 0), on = varying(attribute('_dirt', 'vec2') as Node<'vec2'>), see = normalize(positionWorld.sub(cameraPosition)), n = normalize(normalWorldGeometry), slant = clamp(abs(see.dot(n)), 0.02, 1) as unknown as F;
  const edge = min(min(at.x, float(1).sub(at.x)), min(at.y, float(1).sub(at.y))), cloud = seenIn ? (texture(seenIn.dirt, on.mul(vec2(0.23, 0.11))) as unknown as Node<'vec4'>) : vec4(0.5), low = smoothstep(0.35, 0, at.y);
  const film = clamp(smoothstep(0.62, 0.98, cloud.r).mul(0.16).add(smoothstep(0.075, 0, edge).mul(cloud.g.mul(0.5).add(0.16))).add(low.mul(cloud.g).mul(0.1)).add(tooth.mul(0.3)).add(0.012), 0, 0.85).mul(select(empty, 0, 1));
  // the group a window hangs in faces out, so its front is what you see from the street. From inside there is only a hint of the room in it
  const back = normalWorldGeometry.dot(see).greaterThan(0), sheer = sheen(slant).mul(select(back, 0.12, 1)).mul(select(empty, 0, 1)), dusk = smoothstep(8, 22, positionWorld.sub(cameraPosition).length()).mul(smoothstep(0.05, 0.25, skyLight.y)).mul(select(back, 0, select(empty, 0.9, select(window, 0.55, 0)))), sky = seenIn ? mirrored(seenIn.env, reflect(see, n) as unknown as Node<'vec3'>, 0.1) : vec3(0.3), clear_ = film.add(sheer.mul(float(1).sub(film))), a = clamp(clear_.add(dusk.mul(float(1).sub(clear_))), 0.004, 1);
  m.colorNode = mix(vec3(0.3, 0.285, 0.245), vec3(0.5, 0.53, 0.51), tooth).mul(film.div(a)); m.emissiveNode = sky.mul(sheer.mul(float(1).sub(film)).div(a)); m.opacityNode = a; m.envNode = vec3(0) as unknown as Node; return m;
}
/** One pane, for `clearGlass`: from corner to corner (m), looking along +z. `luck`: which part of the dust it gets. */
export function paneShape(all: { x0: number; x1: number; y0: number; y1: number; z?: number; luck: number }[]): BufferGeometry {
  const g = new BufferGeometry(), put = (name: string, k: number, of: (p: (typeof all)[number]) => number[]) => g.setAttribute(name, new BufferAttribute(new Float32Array(all.flatMap(of)), k));
  put('position', 3, ({ x0, x1, y0, y1, z = 0 }) => [x0, y0, z, x1, y0, z, x1, y1, z, x0, y1, z]); put('uv', 2, () => [0, 0, 1, 0, 1, 1, 0, 1]); put('_dirt', 2, ({ x0, x1, y0, y1, luck }) => { const a = luck * 3.7, b = luck * 7.3, w = x1 - x0, h = y1 - y0; return [a, b, a + w, b, a + w, b + h, a, b + h]; });
  const nor = new Int8Array(all.length * 16); for (let i = 2; i < nor.length; i += 4) nor[i] = 127; g.setAttribute('normal', new BufferAttribute(nor, 4, true)); g.setIndex(all.flatMap((_, i) => [0, 1, 2, 0, 2, 3].map((v) => v + i * 4))); return g;
}
/** The same for a drawing of nothing but windows, four corners each from the lower left. One whose last two corners are the same is a tooth of a broken one (`shards.ts`): it has the dust of the rim all over. What was drawn with `DARKNESS` is the dark behind them. */
export function dusted(g: BufferGeometry): BufferGeometry {
  const p = g.getAttribute('position'), color = g.getAttribute('color'), n = p.count, uv = new Float32Array(n * 2), dirt = new Float32Array(n * 2), far = (a: number, b: number) => Math.hypot(p.getX(a) - p.getX(b), p.getY(a) - p.getY(b), p.getZ(a) - p.getZ(b));
  for (let i = 0; i + 3 < n; i += 4) { const w = far(i, i + 1), h = far(i + 1, i + 2), luck = Math.abs(p.getX(i) * 0.37 + p.getZ(i) * 0.61) % 7, a = luck * 3.7, b = luck * 7.3; if (color && color.getX(i) + color.getY(i) < 0.01) uv.fill(-1, i * 2, i * 2 + 8); else if (far(i + 2, i + 3) > 1e-4) uv.set([4, 4, 5, 4, 5, 5, 4, 5], i * 2); dirt.set([a, b, a + w, b, a + w, b + h, a, b + h], i * 2); }
  g.setAttribute('uv', new BufferAttribute(uv, 2)); g.setAttribute('_dirt', new BufferAttribute(dirt, 2)); return g;
}
/** Its glass, if it has any: left, right, bottom and top (m). */
export type Pane = readonly [number, number, number, number] | null;
/** Makes one door in the frame it hangs in: the hinge at zero, its foot on zero, shut along x. */
export type Leaf = (k: Kit) => Pane;

type Stretch = { from: number; n: number; mesh: Mesh; base: Float32Array; faces: Int8Array };
export function createLeaves(material: Material) {
  const object = new Group(), wood = new Mesh(new BufferGeometry(), material), glass = new Mesh(new BufferGeometry(), clearGlass()); let each: Stretch[][] = [];
  wood.name = 'doors wood'; wood.castShadow = wood.receiveShadow = true; glass.name = 'doors glass'; glass.renderOrder = 2; wood.frustumCulled = glass.frustumCulled = wood.visible = glass.visible = false; object.add(wood, glass);
  const write = (i: number, at: (s: Stretch, a: number, pos: Float32Array, nor: Int8Array) => void) => {
    for (const s of each[i]) {
      const p = s.mesh.geometry.getAttribute('position') as BufferAttribute, n = s.mesh.geometry.getAttribute('normal') as BufferAttribute; for (let a = s.from; a < s.from + s.n; a++) at(s, a, p.array as Float32Array, n.array as Int8Array);
      p.addUpdateRange(s.from * 3, s.n * 3); n.addUpdateRange(s.from * 4, s.n * 4); p.needsUpdate = n.needsUpdate = true;
    }
  };
  /** It is gone: all its corners in one spot, far below. */
  const hide = (i: number) => write(i, (_, a, pos) => { pos[a * 3] = pos[a * 3 + 2] = 0; pos[a * 3 + 1] = -500; });
  return {
    object, hide,
    /** Which doors there are. They show once they are put somewhere. */
    fill(all: Leaf[]) {
      const k = new Kit(), cuts: [number, number, Pane][] = all.map((make) => { const from = k.points; k.at(0, 0, 0); const pane = make(k); return [from, k.points - from, pane]; }), panes = cuts.filter((c) => c[2]);
      const g = paneShape(panes.map(([, , p], i) => ({ x0: p![0], x1: p![1], y0: p![2], y1: p![3], luck: i * 0.618 })));
      wood.geometry.dispose(); glass.geometry.dispose(); wood.geometry = k.geometry(); glass.geometry = g; wood.visible = k.triangles > 0; glass.visible = panes.length > 0;
      const own = (mesh: Mesh) => ({ mesh, base: (mesh.geometry.getAttribute('position').array as Float32Array).slice(), faces: (mesh.geometry.getAttribute('normal').array as Int8Array).slice() }), w = own(wood), v = own(glass); let c = 0;
      each = cuts.map(([from, n, pane]) => [{ from, n, ...w }, ...(pane ? [{ from: c++ * 4, n: 4, ...v }] : [])]); all.forEach((_, i) => hide(i)); for (const m of [wood, glass]) for (const n of ['position', 'normal']) (m.geometry.getAttribute(n) as BufferAttribute).clearUpdateRanges(); // they go over whole the first time
    },
    /** Hangs one: where its hinge stands, which way it is turned, and how far it leans along itself (radians). */
    put(i: number, x: number, y: number, z: number, yaw: number, lean = 0) {
      const c = Math.cos(yaw), s = Math.sin(yaw), cl = Math.cos(lean), sl = Math.sin(lean);
      write(i, ({ base, faces }, a, pos, nor) => {
        const p = a * 3, n = a * 4, u = base[p] * cl - base[p + 1] * sl, w = base[p + 2], m = faces[n] * cl - faces[n + 1] * sl, o = faces[n + 2];
        pos[p] = x + u * c + w * s; pos[p + 1] = y + base[p] * sl + base[p + 1] * cl; pos[p + 2] = z - u * s + w * c;
        nor[n] = Math.round(m * c + o * s); nor[n + 1] = Math.round(faces[n] * sl + faces[n + 1] * cl); nor[n + 2] = Math.round(o * c - m * s);
      });
    },
  };
}
