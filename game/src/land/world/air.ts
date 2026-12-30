/**
 * The sky's light and the haze for what is drawn many layers deep: trees, ferns, grass. Both change slowly over a branch, so there they are worked out at the
 * corners and not at every pixel. The sky's own picture cannot be read at a corner (three r186 asks for it with a gradient, which only a pixel has),
 * so each time the sky changes, what is needed of it is drawn into one row of pixels: the horizon all the way round, the same at its most blurred, and the
 * even light that comes from each of six sides.
 */
import { Color, HalfFloatType, LinearFilter, NodeMaterial, QuadMesh, RenderTarget, type HemisphereLight, type Node, type Texture, type WebGPURenderer } from 'three/webgpu';
import { Fn, atan, clamp, cos, float, floor, fract, int, mix, mod, pmremTexture, screenCoordinate, select, sin, step, texture, uniform, vec2, vec3, vec4 } from 'three/tsl';

/** Steps round the horizon (and the first once more, so that the last runs over into it), and the pixels of the row. */
const ROUND = 64, WIDE = 2 * (ROUND + 1) + 6;

/** The open air at a place, for a material that asks at its corners. */
export type OpenAir = {
  /** The sky's light on something that faces `n`, ready to be multiplied by its color. */ light(n: Node<'vec3'>): Node<'vec3'>;
  /** The haze in front of what is at `at` (world): its color, and in the fourth how much of what is behind it it hides. */ haze(at: Node<'vec3'>): Node<'vec4'>;
};
/** What the haze asks of the sky: its color just over the horizon that way, a little blurred, and much blurred. */
export type Horizon = { horizon(dir: Node<'vec3'>): Node<'vec3'>; blurred(dir: Node<'vec3'>): Node<'vec3'> };

export type SkyRow = Horizon & {
  light: OpenAir['light'];
  /** The sky's picture has changed. */ refresh(): void;
  /** How strong the sky's light is now. */ set(hemi: HemisphereLight, env: number): void;
};

/** `env`: the sky's picture (`PMREMGenerator`). */
export function createSkyRow(renderer: WebGPURenderer, env: Texture): SkyRow {
  const row = new RenderTarget(WIDE, 1, { type: HalfFloatType, depthBuffer: false, minFilter: LinearFilter, magFilter: LinearFilter }), mat = new NodeMaterial(); row.texture.name = 'sky row';
  const up = uniform(new Color()), down = uniform(new Color()), share = uniform(0);
  mat.name = 'sky row'; mat.fog = false; mat.depthTest = mat.depthWrite = false;
  mat.fragmentNode = Fn(() => {
    const x = floor(screenCoordinate.x), a = mod(x, ROUND + 1).mul((2 * Math.PI) / ROUND), first = x.lessThan(ROUND + 1), round = x.lessThan(2 * (ROUND + 1)), k = x.sub(2 * (ROUND + 1)), axis = floor(k.mul(0.5)), s = float(1).sub(mod(k, 2).mul(2));
    const side = vec3(select(axis.equal(0), s, 0), select(axis.equal(1), s, 0), select(axis.equal(2), s, 0));
    const dir = select(round, vec3(cos(a), select(first, 0.03, 0.05), sin(a)), side).normalize();
    return vec4(pmremTexture(env, dir, select(first, 0.4, 1)) as Node<'vec3'>, 1);
  })();
  const quad = new QuadMesh(mat), at = (x: Node<'float'>) => texture(row.texture, vec2(x.add(0.5).div(WIDE), 0.5)).level(int(0)).rgb as Node<'vec3'>;
  const facing = (dir: Node<'vec3'>, from: number) => at(fract(atan(dir.z, dir.x).div(2 * Math.PI)).mul(ROUND).add(from) as Node<'float'>);
  const refresh = () => { const was = renderer.getRenderTarget(); renderer.setRenderTarget(row); quad.render(renderer); renderer.setRenderTarget(was); };
  return {
    horizon: (dir) => facing(dir, 0), blurred: (dir) => facing(dir, ROUND + 1), refresh,
    light(n) {
      const from = (v: Node<'float'>, axis: number) => at(step(v, 0).add(2 * (ROUND + 1) + 2 * axis) as Node<'float'>), w = n.mul(n), all = w.x.add(w.y).add(w.z);
      const even = from(n.x, 0).mul(w.x).add(from(n.y, 1).mul(w.y)).add(from(n.z, 2).mul(w.z)).div(all.max(1e-4));
      return even.mul(share).add(mix(down as unknown as Node<'vec3'>, up as unknown as Node<'vec3'>, clamp(n.y.mul(0.5).add(0.5), 0, 1))) as Node<'vec3'>;
    },
    set(hemi, e) { up.value.copy(hemi.color).multiplyScalar(hemi.intensity / Math.PI); down.value.copy(hemi.groundColor).multiplyScalar(hemi.intensity / Math.PI); share.value = e; },
  };
}
