/**
 * Long grass from afar. The blades of `plants/grass.ts` end some forty metres away, and past that the ground is only a photo of a lawn: it looked as if somebody still mowed there.
 * So where nobody does, the ground from there on is coarser, yellower and rough: the same photo of grass at two larger sizes says where a tuft stands and where it is dark between them, and tips the light.
 */
import type { Node } from 'three/webgpu';
import { If, clamp, dot, float, mix, normalize, smoothstep, vec3 } from 'three/tsl';

/** How many metres across the photo lies there: tufts, and the swathes they stand in. */
export const TUFTS = [8.7, 29] as const;
/** From here on (m) it takes over from the blades, and here it has faded into the plain color of far land. */
const FROM: [number, number] = [22, 40], TO: [number, number] = [320, 560];
/** How long the grass is by the cover map (0 mown, 1 as nobody has touched it). */
export const longNode = (cover: Node<'float'>): Node<'float'> => smoothstep(0.43, 0.53, cover);

type Dot = { dist: Node<'float'>; near: Node<'vec4'>; /** How much of the ground here is meadow, and the cover map. */ meadow: Node<'float'>; cover: Node<'float'>; colour: Node<'vec3'>; normal: Node<'vec3'> };
/** `photo` and `bumps`: the meadow's color and its normal map, laid this many metres across. `mean`: how light the photo is on average. */
export function layLong(o: Dot, old: number, mean: number, photo: (across: number) => Node<'vec4'>, bumps: ((across: number) => Node<'vec4'>) | null) {
  const long = longNode(o.cover).mul(o.meadow).mul(smoothstep(...FROM, o.dist)).mul(smoothstep(TO[1], TO[0], o.dist)).mul(old).toVar();
  If(long.greaterThan(0.02), () => {
    const lum = (across: number) => dot(photo(across).rgb, vec3(0.2126, 0.7152, 0.0722)).div(mean).sub(1), tuft = lum(TUFTS[0]).toVar(), swathe = lum(TUFTS[1]).toVar();
    const high = clamp(tuft.mul(1.15).add(swathe.mul(1.25)).add(o.near.a.mul(0.3)).add(o.near.r.mul(0.16)), -1, 1).toVar();
    // dry heads on top, dark green and shade between
    const dry = smoothstep(-0.35, 0.6, o.near.g.mul(0.55).add(swathe.mul(0.9)).add(o.cover.sub(0.5).mul(1.6))), c = o.colour.mul(mix(vec3(0.97, 1, 0.94), vec3(1.2, 1.09, 0.98), dry));
    o.colour.assign(mix(o.colour, c.mul(mix(float(0.5), float(1.4), smoothstep(-0.55, 0.6, high))), long));
    if (bumps) { const n = bumps(TUFTS[0]).xy.mul(2).sub(1).mul(1.5).add(bumps(TUFTS[1]).xy.mul(2).sub(1).mul(1.1)).mul(long); o.normal.assign(normalize(vec3(o.normal.x.add(n.x), o.normal.y, o.normal.z.add(n.y)))); }
  });
}
