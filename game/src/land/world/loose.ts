/**
 * What wind and rain left lying: dead leaves in the gutters, at the foot of the walls and beside the steps, and earth with gravel in it that came down a bank and right across the street.
 * Painted into the ground's own shader, so it can never flicker; the single leaves on top are a layer of `plants/grass.ts`, which asks the same `heaped` where they lie thick.
 */
import type { Node } from 'three/webgpu';
import { If, abs, clamp, dot, float, max, mix, normalize, sin, smoothstep, step, vec2, vec3 } from 'three/tsl';
import type { Layout } from '../valley/types';

/** -1 to 1, in patches some metres across: here the wind lets go of what it carries, there it sweeps clean. */
export const drift = (xz: Node<'vec2'>): Node<'float'> => sin(xz.x.mul(0.73).add(sin(xz.y.mul(0.41)).mul(1.7))).mul(sin(xz.y.mul(0.67).add(sin(xz.x.mul(0.37)).mul(1.9))));
/** Metres to the paving's edge, to the concrete and to the nearest wall or step (below 0: on it, in it). How thick the leaves lie, 0 to 1. */
export function heaped(xz: Node<'vec2'>, tar: Node<'float'>, walk: Node<'float'>, wall: Node<'float'>): Node<'float'> {
  const curbed = smoothstep(2.4, 1.2, walk), gutter = smoothstep(0.62, 0.1, abs(tar.add(0.22))).mul(curbed), corner = smoothstep(0.95, 0.1, wall).mul(step(-0.06, wall));
  return clamp(max(gutter, corner.mul(1.1)).mul(smoothstep(-0.42, 0.3, drift(xz))), 0, 1);
}
/** How much earth lies there, from 0 to over 1: a tongue from the foot of a bank, wider and thinner the further it got. */
export function washedAt(washed: NonNullable<Layout['washed']>, xz: Node<'vec2'>): Node<'float'> {
  let most: Node<'float'> = float(0);
  for (const { a, b, from, to } of washed) {
    const p = xz.sub(vec2(a.x, a.z)), way = vec2(b.x - a.x, b.z - a.z), t = clamp(dot(p, way).div((b.x - a.x) ** 2 + (b.z - a.z) ** 2), 0, 1), off = p.sub(way.mul(t)).length(), half = mix(from, to, t);
    most = max(most, smoothstep(1.15, 0.35, off.div(half)).mul(mix(1.15, 0.8, t)));
  }
  return most;
}

type Dot = { xz: Node<'vec2'>; dist: Node<'float'>; near: Node<'vec4'>; tar: Node<'float'>; walk: Node<'float'>; wall: Node<'float'>; colour: Node<'vec3'>; rough: Node<'float'>; normal: Node<'vec3'> };
/** Paint both over a dot of the ground. `litter`: the picture of dead leaves; `pebbles`: of stones (red how light, green and blue the relief, alpha how high). */
export function layLoose(o: Dot, old: number, washed: Layout['washed'], litter: () => Node<'vec4'>, pebbles: () => Node<'vec4'>) {
  const { xz, near } = o;
  if (washed?.length) {
    const lies = washedAt(washed, xz).add(near.r.mul(0.32)).add(near.a.mul(0.2)).toVar();
    If(lies.greaterThan(0.3), () => {
      const q = pebbles().toVar(), high = q.a.sub(0.5), cover = smoothstep(0.42, 0.62, lies.add(high.mul(0.5))).toVar(), stones = smoothstep(0.62, 0.8, q.a.add(near.g.mul(0.12))).toVar();
      const light = q.r.mul(q.r).mul(2), wet = smoothstep(0.55, 1, lies), c = mix(vec3(0.125, 0.097, 0.066), vec3(0.086, 0.066, 0.046), wet).mul(mix(0.75, 1.15, light)).toVar();
      c.assign(mix(c, vec3(0.2, 0.185, 0.165).mul(light), stones.mul(0.75)));
      // the water ran on and left stripes
      const ran = sin(near.b.mul(9).add(near.r.mul(7))).mul(0.5).add(0.5); c.mulAssign(mix(0.86, 1.08, ran));
      o.colour.assign(mix(o.colour, c, cover)); o.rough.assign(mix(o.rough, 0.97, cover));
      const n = q.gb.mul(2).sub(1); o.normal.assign(normalize(vec3(o.normal.x.add(n.x.mul(cover)), o.normal.y, o.normal.z.add(n.y.mul(cover)))));
    });
  }
  const thick = heaped(xz, o.tar, o.walk, o.wall).mul(old).add(near.a.mul(0.12)).toVar();
  If(thick.greaterThan(0.12).and(o.dist.lessThan(140)), () => {
    const q = litter().toVar(), l = dot(q.rgb, vec3(0.2126, 0.7152, 0.0722)).toVar(), cover = smoothstep(0.34, 0.6, thick.add(clamp(l.mul(2.6), 0, 0.5).sub(0.2))).mul(smoothstep(140, 90, o.dist)).toVar();
    o.colour.assign(mix(o.colour, mix(vec3(l), q.rgb, 0.5).mul(vec3(0.43, 0.36, 0.27)), cover.mul(0.95))); o.rough.assign(mix(o.rough, 0.92, cover));
  });
}
