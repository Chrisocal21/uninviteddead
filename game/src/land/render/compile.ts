import type { BufferGeometry, Camera, Material, Object3D } from 'three/webgpu';

/** The part of the renderer `compileTogether` uses. */
export type Compiler = { compileAsync(object: Object3D, camera: Camera, scene?: Object3D | null): Promise<void> };

type Drawable = Object3D & { material?: Material | Material[]; geometry?: BufferGeometry };

/** What makes a pipeline differ, roughly: the material, the kind of object and the geometry's attributes. */
const pipelineKey = (o: Drawable, m: Material) =>
  `${m.uuid}|${o.type}|${o.geometry ? Object.keys(o.geometry.attributes).sort().join() + (o.geometry.index ? '|i' : '') : ''}`;

/**
 * Compile everything in `root` that `camera` can see now, with the GPU compiling the pipelines side by side.
 *
 * Why: three's `compileAsync` (r186) builds and compiles one pipeline at a time, waiting for each, and on D3D12 one
 * pipeline takes 0.05 to 2.3 s (measured in the Valley: the ground, water and plant pipelines took 9 s one after another).
 * Here one `compileAsync` per distinct pipeline (one object per material, object type and geometry layout) runs at once, so
 * their node builds and GPU compiles overlap, plus one over the whole of `root` as a safety net (almost all cache hits).
 *
 * Every call gathers what it will compile before its first `await` (three r186), so this has gathered everything by the
 * time it returns its promise: a caller may undo temporary visibility at once (see `VegetationTiles.compile`). Check both
 * on a three upgrade.
 *
 * The valley draws through the post pipeline's scene pass (post.ts), whose target matches the renderer's own
 * frame buffer target (half float, 4 samples, linear working colour space, depth24plus), so the pipelines compiled here
 * (with no render target set) are the ones the pass uses: GPU pipelines are keyed on those (checked in the valley).
 */
export function compileTogether(renderer: Compiler, root: Object3D, camera: Camera, scene: Object3D = root): Promise<void> {
  const calls = distinct(root, camera).map((o) => renderer.compileAsync(o, camera, scene));
  calls.push(renderer.compileAsync(root, camera, scene));
  return Promise.all(calls).then(() => {});
}

/** One object for each distinct pipeline in what `camera` can see. */
function distinct(root: Object3D, camera: Camera): Object3D[] {
  const firsts = new Map<string, Object3D>();
  root.traverseVisible((o: Drawable) => {
    if (!o.material || !o.layers.test(camera.layers)) return;
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
      const k = pipelineKey(o, m);
      if (!firsts.has(k)) firsts.set(k, o);
    }
  });
  return [...new Set(firsts.values())];
}

/**
 * The same, some at a time, for a scene that stays as it is until this is done (the loading screen).
 *
 * Why: started all at once, the calls take turns writing their shaders, so none is finished until nearly all are, and the
 * graphics chip waits about 11 s for its first one (measured on the laptop). Some at a time, the first is ready at once and
 * the chip builds while the rest are written.
 */
export async function compileInTurn(renderer: Compiler, root: Object3D, camera: Camera, tell: (frac: number) => void = () => {}, scene: Object3D = root, atOnce = 40): Promise<void> {
  const waiting = distinct(root, camera), all = waiting.length, building: Promise<void>[] = [];
  let built = 0;
  const write = async () => { for (let o = waiting.shift(); o; o = waiting.shift()) { await renderer.compileAsync(o, camera, scene); tell(++built / all); } };
  for (let i = 0; i < atOnce; i++) building.push(write());
  await Promise.all(building);
  await renderer.compileAsync(root, camera, scene);
}
