/**
 * Where one model of a plant gives way to the next: near to mid, mid to its impostor, or to nothing. Over the last metres of its band each model goes out pixel
 * by pixel as the next one comes in: a screen-space 4 × 4 Bayer threshold `b` gives the pixel to the model whose shares `in > b >= out`, so no pixel is drawn by both
 * nor by neither, and nothing pops. Trunks go over whole, at a random point of the change. CPU twins of the shader helpers are here for testing.
 */
import { Vector2, Vector3, type Node } from 'three/webgpu';
import { abs, clamp, float, floor, fract, int, mod, uniform, uniformArray, vec2 } from 'three/tsl';
import type { WorldQuality } from '../world/quality';

/** Metres over which a plant changes from one model to the next, ending at the band's edge. */
export const FADE = 4;
/** What a plant in a list of instances is drawn as (`i2.x`): which class, near or mid; `cast`: in the shadow maps, where nothing changes over. */
export const BAND = { nearTree: 0, midTree: 1, nearShrub: 2, midShrub: 3, nearProp: 4, midProp: 5, cast: 6 } as const;
type Edges = Pick<WorldQuality, 'nearTree' | 'midTree' | 'nearShrub' | 'shrubCull' | 'nearProp' | 'propCull'>;
const NONE = -1e4, FAR = 1e6;
/** From how far each band's model is whole, and at how far it is gone (m), in the order of `BAND`. */
export const bandEdges = (q: Edges): [number, number][] => [[NONE, q.nearTree], [q.nearTree, q.midTree], [NONE, q.nearShrub], [q.nearShrub, q.shrubCull], [NONE, q.nearProp], [q.nearProp, q.propCull], [NONE, FAR]];

/** How much (0..1) of what is `distance` metres off the model that ends at `edge` has given up: 0 before `edge − FADE`, 1 from `edge`. CPU twin of `gone` below: change them together. */
export const farFade = (distance: number, edge: number): number => Math.min(1, Math.max(0, (distance - (edge - FADE)) / FADE));

/** The 2 × 2 Bayer index of bits (a, b): 0, 2 / 3, 1. */
const m2 = (a: number, b: number) => 2 * Math.abs(a - b) + b;
/** The ordered-dither threshold (0..1) of the pixel at (x, y): one of 16 levels, repeating every 4 pixels. */
export function bayer4(x: number, y: number): number {
  const cx = Math.floor(x), cy = Math.floor(y);
  return (4 * m2(cx & 1, cy & 1) + m2((cx >> 1) & 1, (cy >> 1) & 1) + 0.5) / 16;
}
/** TSL twin of `bayer4`, for a pixel coordinate (e.g. `screenCoordinate`). */
export function bayer4Node(p: Node<'vec2'>): Node<'float'> {
  const c = floor(p), lo = mod(c, 2), hi = floor(mod(c, 4).mul(0.5));
  const n2 = (v: Node<'vec2'>) => abs(v.x.sub(v.y)).mul(2).add(v.y);
  return n2(lo).mul(4).add(n2(hi)).add(0.5).div(16) as Node<'float'>;
}

/** What the changes read: the main camera's place (set it each frame; the lake's mirror goes by it too, so it agrees with what is seen) and the bands' edges. */
export type Fades = { eye: Node<'vec3'> & { value: Vector3 }; edges: ReturnType<typeof uniformArray>; /** Where the impostors take over (m). */ far: number };
export const createFades = (q: Edges): Fades => ({ eye: uniform(new Vector3()) as Fades['eye'], edges: uniformArray(bandEdges(q).map(([a, b]) => new Vector2(a, b)), 'vec2'), far: q.midTree });

const gone = (d: Node<'float'>, edge: Node<'float'> | number): Node<'float'> => clamp(d.sub(float(edge as number).sub(FADE)).div(FADE), 0, 1) as Node<'float'>;
/** An impostor's share of a tree whose foot is at `base`. */
export const farFadeNode = (f: Fades, base: Node<'vec3'>): Node<'float'> => gone(base.sub(f.eye).length() as Node<'float'>, f.far);
/** For a plant at `base` in band `band`: the shares (in, out) between which a pixel is its own, and whether a trunk of it stands (`luck`: any number of its own). */
export function bandNodes(f: Fades, base: Node<'vec3'>, band: Node<'float'>, luck: Node<'float'>): { share: Node<'vec2'>; whole: Node<'bool'> } {
  const d = base.sub(f.eye).length() as Node<'float'>, e = f.edges.element(int(band.add(0.5))) as unknown as Node<'vec2'>, share = vec2(gone(d, e.x as Node<'float'>), gone(d, e.y as Node<'float'>)) as Node<'vec2'>, at = fract(luck.mul(7919.31).add(0.37)).mul(0.98).add(0.01);
  return { share, whole: share.x.greaterThan(at).and(share.y.lessThanEqual(at)) as Node<'bool'> };
}
