/**
 * Shapes that the graphics chip has got and nobody here looks at again: the page does not keep them a second time. The town, its cars and the little model behind the map were 300 MB of them (Jan 1, 2027).
 * three r186 has a place to say so (`onUpload`), but its new renderer never calls it, so this does.
 */
import type { BufferAttribute, BufferGeometry, WebGPURenderer } from 'three/webgpu';

/** Everything in this shape may go once it is sent, but not what is in `keep`. The list of its corners stays as well, unless `all`: things are taken out of a mesh by it (`blank` in `kit.ts`). Do not use it on a shape that somebody reads, copies or changes later. */
export function letGo<G extends BufferGeometry>(g: G, { keep = [], all = false }: { keep?: string[]; all?: boolean } = {}): G {
  if (!g.boundingSphere) g.computeBoundingSphere(); // afterwards nobody could
  const go = (a: BufferAttribute) => { const drop = () => { a.array = new (a.array.constructor as new (n: number) => typeof a.array)(0); }; if (sent.has(a)) drop(); else a.onUpload(drop); };
  for (const [name, a] of Object.entries(g.attributes)) if (!keep.includes(name)) go(a as BufferAttribute);
  if (all && g.index) go(g.index);
  return g;
}

/** What the chip has already. */
const sent = new WeakSet<object>();
type Sends = { createAttribute(a: BufferAttribute): void; createIndexAttribute(a: BufferAttribute): void };
/** Call it once `renderer.init()` is done. */
export function tellWhenSent(renderer: WebGPURenderer): void {
  const to = (renderer as unknown as { backend?: Partial<Sends> }).backend;
  for (const how of ['createAttribute', 'createIndexAttribute'] as const) { const send = to?.[how]; if (to && send) to[how] = function (a) { send.call(this, a); sent.add(a); a.onUploadCallback?.(); }; }
}
