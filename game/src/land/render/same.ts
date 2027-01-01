/**
 * Writes the shader of things that look the same once.
 *
 * Why: before the graphics chip can build a shader, three r186 writes its text, and that takes the page 20 to 40 ms each. It keeps what
 * it wrote under a key, but the key also holds much that never changes the text: metal 0 or not, how the lists of a shape lie in memory,
 * whether a material is the plain kind or the node kind, the serial number of every group of copies, and in the shadow maps the picture
 * of things nobody can see through. A visit wrote 379 shaders and 129 of them were different (measured Dec 30, 2026).
 *
 * Only what three keeps the text under is changed. Its own key (`initialCacheKey`, for noticing changes) and the one for what the chip
 * builds (which has to know how the lists lie in memory) stay as they are.
 *
 * On a three upgrade look again at `NodeManager.getForRenderCacheKey`, `RenderObject.getMaterialCacheKey` and `getAttributes`,
 * `Renderer._getShadowNodes` and `nodes/accessors/Instance.js`. Without them nothing is shared and all still works.
 */
import { InstancedInterleavedBuffer, InterleavedBufferAttribute, type BufferGeometry, type InstancedBufferAttribute, type Material, type Object3D, type WebGPURenderer } from 'three/webgpu';

type List = { itemSize: number; normalized?: boolean; array?: ArrayLike<number>; data?: { array: ArrayLike<number> }; isFloat16BufferAttribute?: boolean; isInterleavedBufferAttribute?: boolean };
type Look = Material & Record<string, unknown> & { isShadowPassMaterial?: boolean };
type Thing = Object3D & { isInstancedMesh?: boolean; isBatchedMesh?: boolean; instanceMatrix?: InstancedBufferAttribute & { isStorageInstancedBufferAttribute?: boolean }; instanceColor?: unknown; skeleton?: { bones: unknown[] } | null; count?: number };
/** One thing with one material in one pass: three's `RenderObject`, as far as this looks at it. */
export type Drawn = {
  object: Thing; material: Look; geometry: BufferGeometry; context: { id: number }; clippingContextCacheKey?: string | null;
  /** In the shadow maps: the material it has everywhere else. */ _sourceMaterial?: Look | null;
  initialCacheKey: number; attributes: List[] | null; vertexBuffers: unknown[] | null;
  renderer?: { contextNode?: { id: number; version: number } }; getDynamicCacheKey(): number; getGeometryCacheKey(): string; getAttributes(): List[];
};

const isNode = (v: unknown): v is { getCacheKey(): number } => !!(v as { isNode?: boolean } | null)?.isNode;
const GETTERS = new Map<unknown, string[]>(), KNOWN = new WeakMap<object, { own: number; out: boolean; names: string[]; values: unknown[]; key: string }>();
/** Every property it has that can matter, with those its class works out (`alphaTest` is one). */
function properties(m: object): string[] {
  let more = GETTERS.get(m.constructor);
  if (!more) { more = []; for (let p = Object.getPrototypeOf(m); p; p = Object.getPrototypeOf(p)) for (const [k, d] of Object.entries(Object.getOwnPropertyDescriptors(p))) if (d.get) more.push(k); GETTERS.set(m.constructor, more); }
  return [...Object.keys(m), ...more].filter((k) => !/^(is[A-Z]|_)|^(visible|version|uuid|name|opacity|userData|type)$/.test(k)).sort();
}

/** What a material says to its shader. Three's own list, without what the shader does not ask: nothing set is the same as not there, and `MeshStandardNodeMaterial` without nodes is what three makes of a `MeshStandardMaterial`. */
export function lookKey(m: Look): string {
  const was = KNOWN.get(m), own = Object.keys(m).length, out = m.userData?.outdoors === true; // what is never in a room has a shader without the light of rooms (`world/indoors.ts`)
  if (was && was.own === own && was.out === out && was.names.every((k, i) => m[k] === was.values[i])) return was.key; // the same material on the next thing: thousands of times
  const kind = m.type.replace('Node', ''), said: string[] = [], names = properties(m);
  for (const k of names) {
    const v = m[k] as unknown;
    if (v === null || v === undefined || (k === 'lights' && v === true) || (k === 'metalness' && kind === 'MeshStandardMaterial')) continue;
    const t = v as { isTexture?: boolean; mapping: number; magFilter: number; minFilter: number; wrapS: number; wrapT: number; wrapR?: number };
    said.push(`${k}:${typeof v === 'number' ? (k === 'side' ? v : v ? 1 : 0) : typeof v !== 'object' ? String(v) : isNode(v) ? `n${v.getCacheKey()}` : t.isTexture ? `t${t.mapping}.${t.magFilter}.${t.minFilter}.${t.wrapS}.${t.wrapT}.${t.wrapR}` : '{}'}`);
  }
  const key = `${kind}(${said.join()})${out ? 'outdoors' : ''}`;
  KNOWN.set(m, { own, out, names, values: names.map((k) => m[k]), key });
  return key;
}

/** What the shader sees of a shape: which lists it has and what kind of numbers are in them. `only`: these alone. */
export function shapeKey(g: BufferGeometry, only?: readonly string[]): string {
  return Object.keys(g.attributes).filter((n) => !only || only.includes(n)).sort().map((n) => {
    const a = g.attributes[n] as unknown as List, all = Object.prototype.toString.call(a.data ? a.data.array : a.array);
    return `${n}${a.itemSize}${a.normalized ? 'n' : a.isFloat16BufferAttribute ? 'h' : /Uint/.test(all) ? 'u' : /Int/.test(all) ? 'i' : 'f'}`;
  }).join();
}

/** Nothing can be seen through it, so its shadow does not depend on its picture. */
export const solid = (m: Look): boolean => !m.transparent && !m.alphaTest && !m.alphaMap && !m.alphaHash && !(m as { transmission?: number }).transmission
  && ![m.alphaTestNode, m.maskNode, m.maskShadowNode, m.castShadowNode, m.depthNode, m.transmissionNode, m.backdropNode].some(isNode);

/** Copies whose places can be handed to a shader that was written for others. */
const sharing = (o: Thing) => !!o.isInstancedMesh && !!o.instanceMatrix && !o.instanceMatrix.isStorageInstancedBufferAttribute && !o.instanceColor;

/** Two things with the same key get the same shader, with only the numbers and pictures in it their own. */
export function writtenKey(o: Drawn): string {
  const { object, material, geometry } = o, from = o._sourceMaterial, morphs = Object.keys(geometry.morphAttributes).length ? o.getGeometryCacheKey() : '', moved = sharing(object) || !!object.skeleton;
  const how = `${o.context.id}|${o.clippingContextCacheKey ?? ''}|${object.skeleton ? `bones ${object.skeleton.bones.length}` : ''}|${sharing(object) ? 'copies' : object.isInstancedMesh || object.isBatchedMesh || (object.count ?? 1) > 1 ? object.uuid : ''}|${morphs}`;
  if (!material.isShadowPassMaterial) return `${lookKey(material)}|${shapeKey(geometry)}|${how}|${o.getDynamicCacheKey()}`;
  const node = o.renderer?.contextNode, pass = `${how}|${node?.id}.${node?.version}`; // no light falls in a shadow map, so it does not matter what is lit
  if (!from || !solid(from) || isNode(material.positionNode) || material.displacementMap) return `${lookKey(material)}|${shapeKey(geometry)}|${pass}`;
  return `shadow|${shapeKey(geometry, moved ? ['position', 'normal', 'tangent', 'skinIndex', 'skinWeight'] : ['position'])}|${pass}`;
}

const COLUMNS = new WeakMap<object, InterleavedBufferAttribute[]>(), PLACES = new WeakSet<object>();
/** Whether this list holds the places of a group of copies, of whichever group the shader was written for. */
export const isPlaces = (list: unknown): boolean => PLACES.has(list as object);
/** The places of a group of copies as the four lists a shader reads, new for the chip when `instanceMatrix.needsUpdate` was set. */
export function columnsOf(of: InstancedBufferAttribute): InterleavedBufferAttribute[] {
  let four = COLUMNS.get(of);
  if (!four) {
    const all = new InstancedInterleavedBuffer(of.array as Float32Array, 16, 1);
    Object.defineProperty(all, 'version', { get: () => of.version, set: () => {} });
    COLUMNS.set(of, (four = [0, 4, 8, 12].map((at) => new InterleavedBufferAttribute(all, 4, at)))); PLACES.add(of.array);
  }
  return four;
}
/** A shader that was written for one group of copies reads the places of this one instead. */
export function ownPlaces(o: Drawn): void {
  const ask = o.getAttributes, four = columnsOf(o.object.instanceMatrix!);
  o.getAttributes = function () {
    if (this.attributes) return this.attributes;
    const lists = ask.call(this);
    lists.forEach((a, i) => { const b = a as unknown as InterleavedBufferAttribute; if (b.isInterleavedBufferAttribute && PLACES.has(b.data.array)) lists[i] = four[b.offset / 4] as unknown as List; });
    this.vertexBuffers = [...new Set(lists.map((a) => (a.isInterleavedBufferAttribute ? a.data : a)))];
    return lists;
  };
}

type Inside = {
  _nodes?: { getForRenderCacheKey(o: Drawn): unknown; getForRenderAsync(o: Drawn): Promise<unknown> };
  _objects?: { createRenderObject(...all: unknown[]): Drawn };
  _getShadowNodes?(m: Look): { colorNode: unknown };
};
/** Call it once `renderer.init()` is done. */
export function writeOnce(renderer: WebGPURenderer): void {
  const inside = renderer as unknown as Inside, { _nodes: nodes, _objects: things } = inside, keys = new WeakMap<Drawn, string>(), busy = new Map<unknown, Promise<unknown>>();
  if (!nodes?.getForRenderCacheKey || !nodes.getForRenderAsync || !things?.createRenderObject || !inside._getShadowNodes) return;
  const make = things.createRenderObject, write = nodes.getForRenderAsync, shadow = inside._getShadowNodes;
  things.createRenderObject = function (...all) { const o = make.apply(this, all); keys.set(o, writtenKey(o)); if (sharing(o.object)) ownPlaces(o); return o; };
  nodes.getForRenderCacheKey = (o) => keys.get(o) ?? o.initialCacheKey;
  nodes.getForRenderAsync = function (o) { // while somebody writes the same one: wait, and use that
    const key = this.getForRenderCacheKey(o), first = busy.get(key);
    if (first) return first.then(() => write.call(this, o), () => write.call(this, o));
    const mine = write.call(this, o), over = () => { busy.delete(key); };
    busy.set(key, mine); mine.then(over, over); return mine;
  };
  inside._getShadowNodes = function (m) { const all = shadow.call(this, m); if (solid(m)) all.colorNode = null; return all; };
}
