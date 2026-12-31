/**
 * The streets: eighteen-year-old asphalt with its cracks, patches, holes and worn lines, edges that break off into gravel, gravel roads and lots, and the sidewalks' concrete.
 * Worked out for each dot near a road from the maps in textures.ts (how far from its edge and middle, how far along, which way it runs) and a few pictures (made by tools/assets/streets.py).
 */
import { DataTexture, LinearFilter, LinearMipmapLinearFilter, RGBAFormat, RepeatWrapping, UnsignedByteType, type DataArrayTexture, type Node } from 'three/webgpu';
import { If, abs, atan, clamp, dot, exp, float, floor, fract, int, max, min, mix, normalize, sin, smoothstep, texture, vec2, vec3, vec4 } from 'three/tsl';
import { HIGHWAY_LANE, type Layout } from '../valley/types';
import { crackMap } from './cracks';
import { fillNoise, type NoiseIn } from './noise';
import { arrayTexture, download, pixels } from './photos';
import { WAY, WEAR, type ValleyTextures } from './textures';

/** The pictures that repeat, in layer order, and how many metres each is across. Red is how light (the root of half), green and blue the relief, alpha how high (or stained). */
const LAYERS = { grain: 2, crackle: 2.4, pebbles: 2 };
type LayerName = keyof typeof LAYERS;
const NAMES = Object.keys(LAYERS) as LayerName[], SIZE = 1024;
/** The picture of stones: how many metres across, and its layer. */
export const PEBBLES = [LAYERS.pebbles, NAMES.indexOf('pebbles')] as const;
/** The worn street: `WEAR` metres along, this many across. Alpha is what lies loose in it: dirt in a crack (half), gravel in a hole (1). */
export const ACROSS = 12.8; const WORN: [number, number] = [2048, 1024];
/** After those layers comes the noise, `noise` times along each side. */
export type StreetPictures = { layers: DataArrayTexture; wear: DataTexture; noise: number; /** Where the cracks in the wear are (`cracks.ts`). */ cracks: DataTexture };
export const noiseIn = (p: StreetPictures): NoiseIn => ({ map: p.layers, layer: NAMES.length, times: p.noise });

/** Load the street pictures. One that fails comes out plain, and says so. */
export async function loadStreets(base = `${import.meta.env.BASE_URL}assets/textures/street`): Promise<StreetPictures> {
  const files = [...NAMES, 'wear'].map((n) => [download(`${base}/${n}.jpg`), download(`${base}/${n}_m.jpg`)] as const), px = SIZE * SIZE * 4;
  for (const f of files.flat()) f.catch(() => {}); // a failure is handled at its turn
  const all = new Uint8Array(px * (NAMES.length + 1)), wear = new Uint8Array(WORN[0] * WORN[1] * 4), c = new OffscreenCanvas(SIZE, SIZE), g = c.getContext('2d', { willReadFrequently: true })!;
  for (const [i, [light, high]] of files.entries()) {
    const worn = i === NAMES.length, to = worn ? wear : all.subarray(i * px, (i + 1) * px);
    try {
      const a = await light, b = await high;
      if (worn) [c.width, c.height] = WORN;
      to.set(await pixels(a, g));
      const m = await pixels(b, g);
      for (let p = 3; p < to.length; p += 4) to[p] = m[p - 3];
    } catch (e) {
      console.warn(`street picture "${NAMES[i] ?? 'wear'}" failed to load; using a plain one`, e);
      for (let p = 0; p < to.length; p += 4) { to[p] = 180; to[p + 1] = to[p + 2] = 128; to[p + 3] = worn ? 0 : 128; }
    }
  }
  c.width = c.height = 0;
  const cracks = crackMap(wear, ...WORN);
  const t = new DataTexture(wear, ...WORN, RGBAFormat, UnsignedByteType);
  t.wrapS = RepeatWrapping; t.magFilter = LinearFilter; t.minFilter = LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true;
  t.onUpdate = () => ((t.image as { data: Uint8Array | null }).data = null);
  const noise = fillNoise(all.subarray(px * NAMES.length), SIZE);
  return { layers: arrayTexture(all, SIZE, NAMES.length + 1, false), wear: t, noise, cracks };
}

/** What the ground shader has worked out for a dot, and the three things a road changes. */
export type Spot = {
  xz: Node<'vec2'>; dist: Node<'float'>; /** How far one dot of the screen reaches, and its two sides. */ footprint: Node<'float'>; gx: Node<'vec2'>; gy: Node<'vec2'>;
  /** Noise, close by and over the whole land (noise.ts). */ near: Node<'vec4'>; wide: Node<'vec4'>;
  /** The road map, and the metres to the nearest concrete. */ road: Node<'vec4'>; walk: Node<'float'> | null;
  /** How wooded it is here: needles gather. */ woods: Node<'float'>;
  colour: Node<'vec3'>; rough: Node<'float'>; normal: Node<'vec3'>;
};
/** From here inwards (m from the edge) asphalt hides whatever ground is under it. */
export const COVERED = -1.2;
/** Sidewalks are poured in slabs: this many to one round of `WEAR` metres (a metre and a half each). */
export const SLABS = 17;
/** Metres: the pictures of stones end here, and the picture of the wear here. */
const FINE = 90, FAR = 260;
const TURN = Math.PI * 2;
const flat = () => vec4(Math.SQRT1_2, 0.5, 0.5, 0.5);
/** How light a picture's red says it is, and its relief (x to the right, y up). */
const light = (t: Node<'vec4'>) => t.r.mul(t.r).mul(2), relief = (t: Node<'vec4'>) => t.gb.mul(2).sub(1);

/** Lay the streets over the ground at a dot. Call it inside a shader function. */
export function layStreets(o: Spot, tex: ValleyTextures, pictures: StreetPictures, layout: Layout) {
  const { xz, dist, footprint, gx, gy, near, wide } = o, at = xz.div(tex.size).add(0.5);
  const r = o.road.r.sub(0.5).mul(16).toVar(), g = o.road.g.sub(0.5).mul(16).toVar();
  const layer = (n: LayerName) => texture(pictures.layers, xz.div(LAYERS[n])).depth(int(NAMES.indexOf(n))).grad(gx.div(LAYERS[n]), gy.div(LAYERS[n])) as Node<'vec4'>;
  const kerb = (o.walk ? smoothstep(3.2, 1.2, o.walk) : float(0)).toVar(); // beside a sidewalk the asphalt runs up to the curb: no shoulder
  const fine = float(1).sub(smoothstep(FINE * 0.5, FINE, dist)).toVar(), pixel = clamp(footprint, 0.004, 1.5).toVar();
  const widest = Math.max(0, ...layout.roads!.map((q) => (q.paint === 2 ? q.half : 0)));
  // nobody swept for years: earth and moss come in from the edges, and past where the tufts of grass.ts end the green is painted
  const old = layout.overgrown?.age ?? 0, far = smoothstep(26, 44, dist).toVar();
  /** The same noise, small: from a hand to a step across. What has worn off or crept in ends in this, never in a line. */
  const TINY = 7, tinyAt = () => (texture(pictures.layers, xz.div(TINY * pictures.noise)).depth(int(NAMES.length)).grad(gx.div(TINY * pictures.noise), gy.div(TINY * pictures.noise)) as Node<'vec4'>).mul(2).sub(1);
  const EARTH = vec3(0.085, 0.07, 0.048), MOSS = vec3(0.05, 0.062, 0.019), GREEN = vec3(0.066, 0.079, 0.024);

  If(min(r, g).lessThan(3.4), () => {
    const way = texture(tex.roads!, at).depth(int(WAY)).level(float(0)).mul(2).sub(1).toVar(), T = normalize(way.zw.add(1e-4)).toVar(), D = vec2(T.y.negate(), T.x).toVar();
    const d = o.road.a.sub(0.5).mul(16 / 1.5).toVar(), side = abs(d).toVar();
    // ---- the picture of the wear, laid along the road ----
    const plain = vec4(Math.SQRT1_2, 0.5, 0.5, 0), w = plain.toVar();
    If(r.lessThan(0.6).and(dist.lessThan(FAR)), () => {
      const u = vec2(atan(way.y, way.x).div(TURN), d.div(ACROSS).add(0.5)), turn = (v: Node<'vec2'>) => vec2(dot(v, T).div(WEAR), dot(v, D).div(ACROSS));
      const known = smoothstep(0.72, 0.95, way.xy.length()).mul(float(1).sub(smoothstep(FAR * 0.6, FAR, dist))); // not where two roads' counts run into each other
      const much = clamp(near.b.mul(0.7).add(wide.r.mul(0.35)).add(0.62), 0.12, 1); // some stretches held up better than others
      w.assign(mix(plain, texture(pictures.wear, u).grad(turn(gx), turn(gy)), known.mul(much)));
    });
    const worn = light(w).toVar(), loose = w.a.toVar();

    // ---- where the asphalt still is ----
    const e = r.add(near.a.mul(0.1)).add(near.r.mul(0.16)).sub(kerb.mul(0.5)).toVar(); // the edge wanders
    const crack = flat().toVar();
    If(e.greaterThan(-2.2).and(dist.lessThan(FINE)).and(r.lessThan(0.8)), () => { crack.assign(mix(flat(), layer('crackle'), fine)); });
    const cracked = smoothstep(-2.1, -0.4, e).mul(smoothstep(-0.55, 0.25, near.g.add(e.mul(0.35)))).mul(float(1).sub(kerb.mul(0.7))).toVar(); // alligator cracks towards the edge, here and there
    const gone = e.add(0.42).div(0.6), soft = clamp(pixel.mul(1.6), 0.05, 0.6); // piece after piece has broken off: the lowest first
    const tar = smoothstep(gone.sub(soft), gone.add(soft), crack.a).toVar();
    const hole = smoothstep(0.6, 0.85, loose).mul(tar).toVar();

    // ---- gravel: the shoulder, the holes, gravel roads and lots ----
    const bank = near.r.mul(0.5).add(near.b.mul(0.35)).add(1.15), shoulder = float(1).sub(smoothstep(0, 1, r.sub(0.05).div(bank))).mul(float(1).sub(kerb));
    const lot = float(1).sub(smoothstep(-0.75, 0.85, g.add(near.a.mul(0.18)).add(near.r.mul(0.35))));
    const want = max(max(shoulder, lot), hole).toVar();
    If(want.greaterThan(0.02).and(tar.sub(hole).lessThan(0.99)), () => {
      const q = flat().toVar();
      If(dist.lessThan(FINE), () => { q.assign(mix(flat(), layer('pebbles'), fine)); });
      // on a gravel road: two tracks worn hard and bare, moss and weeds between them, loose stones to the sides
      const on = smoothstep(0.3, -0.3, g).mul(smoothstep(0.2, 0.8, r)), off = side.sub(0.85).div(0.3), track = exp(off.mul(off).negate()).mul(on), weeds = smoothstep(0.42, 0.12, side).mul(on).mul(smoothstep(-0.5, 0.3, near.g));
      const stone = mix(0.5, smoothstep(0.38, 0.8, q.a.add(near.g.mul(0.12))), fine).mul(float(1).sub(track.mul(0.55)));
      const c = mix(vec3(0.118, 0.096, 0.07), vec3(0.205, 0.193, 0.172), stone).mul(mix(1, light(q), 0.9)).mul(wide.r.mul(0.1).add(near.r.mul(0.12)).add(1)).toVar();
      c.assign(mix(c, c.mul(vec3(0.9, 0.86, 0.8)), track));
      c.assign(mix(c, vec3(0.062, 0.07, 0.028).mul(light(q)), weeds.mul(0.75)));
      const cover = smoothstep(0, 0.35, want.mul(1.2).add(q.a.mul(0.6)).sub(0.8));
      o.colour.assign(mix(o.colour, c, cover));
      o.rough.assign(mix(o.rough, 0.96, cover));
      const n = relief(q).mul(float(1).sub(track.mul(0.5))).mul(fine);
      o.normal.assign(normalize(mix(o.normal, vec3(o.normal.x.add(n.x), o.normal.y, o.normal.z.add(n.y)), cover)));
    });

    // ---- the asphalt over it ----
    If(tar.greaterThan(0.01).and(r.lessThan(0.8)), () => {
      const q = flat().toVar();
      If(dist.lessThan(FINE), () => { q.assign(mix(flat(), layer('grain'), fine)); });
      const seal = smoothstep(0.62, 0.45, worn).toVar(), tiny = old ? tinyAt().toVar() : null; // tar, smooth and black
      const c = vec3(0.135, 0.132, 0.126).mul(wide.r.mul(0.07).add(near.r.mul(0.05)).add(1)).mul(mix(1, light(q), float(0.85).sub(seal.mul(0.5)))).mul(worn).mul(mix(1, light(crack), cracked)).toVar();
      // the lines, worn off the high stones and gone where the street was patched or broke up
      const aa = clamp(pixel.mul(0.7), 0.008, 0.4), line = (x: Node<'float'>, mid: number, wide_: number) => smoothstep(aa.add(wide_ / 2), float(wide_ / 2).sub(aa), abs(x.sub(mid))).mul(clamp(float(wide_).div(aa.mul(2)), 0, 1));
      const left = smoothstep(0.32, 0.62, float(1.02).sub(q.a.mul(0.55)).add(near.a.mul(0.22)).add(near.g.mul(0.18)).sub(0.12)).mul(smoothstep(0.62, 0.8, worn)).mul(float(1).sub(smoothstep(0.15, 0.4, loose))).mul(0.82);
      // after eighteen years without a painter: whole stretches gone where wheels cut across, the rest in flakes, and what is left of it pale
      const flakes = tiny ? smoothstep(0.38, 0.78, float(0.98).sub(q.a.mul(0.6)).add(tiny.a.mul(0.42)).add(tiny.r.mul(0.3)).add(near.g.mul(0.28)).add(near.b.mul(0.38))).mul(0.56) : float(1);
      const inside = smoothstep(0.51, 0.49, o.road.b).mul(tiny ? left.mul(mix(1, flakes, old)) : left);
      c.assign(mix(c, mix(vec3(0.36, 0.235, 0.045), vec3(0.3, 0.225, 0.09), old).mul(mix(1, light(q), 0.35)), line(side, 0.14, 0.11).mul(inside)));
      if (widest) c.assign(mix(c, vec3(0.4, 0.4, 0.38).mul(mix(1, light(q), 0.35)), line(side, Math.min(widest - 0.4, HIGHWAY_LANE), 0.12).mul(inside).mul(smoothstep(0.27, 0.2, o.road.b))));
      // what eighteen years left on it: earth washed in from the edge, dirt and moss in the cracks, needles under the trees
      const grit = float(1).sub(q.a), edge = smoothstep(-1.5, 0.1, e).toVar(), dirt = vec3(0.118, 0.096, 0.068).mul(light(q));
      const film = clamp(edge.mul(near.g.mul(0.35).add(0.62)).add(kerb.mul(smoothstep(-0.7, -0.05, r)).mul(0.75)), 0, 1).mul(smoothstep(0.15, 0.75, grit.add(edge.mul(0.45))));
      c.assign(mix(c, dirt, film.mul(0.8)));
      const moss = smoothstep(0.05, 0.6, near.g.mul(0.6).add(near.r.mul(0.3)).add(edge.mul(0.5)));
      const filled = max(smoothstep(0.12, 0.5, loose), smoothstep(0.32, 0.05, crack.a).mul(cracked)).mul(float(1).sub(hole));
      c.assign(mix(c, mix(vec3(0.075, 0.06, 0.042), vec3(0.052, 0.062, 0.022), moss).mul(light(q)), filled.mul(0.85)));
      if (tiny) {
        const rag = near.r.mul(0.5).add(near.g.mul(0.45)).add(near.a.mul(0.25)).toVar(), curb = kerb.mul(smoothstep(-0.95, -0.05, r.add(rag.mul(0.55)))), rim = smoothstep(-1.5, 0.15, e.add(rag.mul(0.8)));
        const lies = clamp(max(curb, rim.mul(0.85)).mul(rag.mul(0.6).add(0.95)), 0, 1).mul(old).toVar(), green_ = smoothstep(-0.25, 0.5, rag.add(near.b.mul(0.3)));
        c.assign(mix(c, mix(EARTH, mix(MOSS, GREEN, far), green_).mul(mix(1, light(q), 0.8)), smoothstep(0.3, 0.72, lies.add(grit.sub(0.5).mul(0.75)).add(near.a.mul(0.12)).add(tiny.a.mul(0.2)).add(tiny.g.mul(0.14))).mul(0.92)));
        // every crack is a green line, and moss spreads out from them where the road is shaded or lies low
        const line_ = smoothstep(0.06, 0.34, loose).mul(float(1).sub(hole)), mat = smoothstep(0.34, 0.95, near.g.mul(0.55).add(wide.g.mul(0.5)).add(near.a.mul(0.3)).add(grit.mul(0.35)).add(tiny.r.mul(0.16))).mul(0.62).toVar();
        c.mulAssign(mix(vec3(1), vec3(0.72, 0.74, 0.62), smoothstep(0.02, 0.4, mat).mul(old))); // a stain first, the moss itself further in
        c.assign(mix(c, mix(MOSS, GREEN, far.mul(0.8)).mul(mix(1, light(q), 0.7)), max(line_.mul(0.85), smoothstep(0.24, 0.62, mat.add(grit.sub(0.5).mul(0.4)).add(tiny.a.mul(0.24))).mul(0.7)).mul(old)));
      }
      const over = tar.mul(float(1).sub(hole));
      o.colour.assign(mix(o.colour.mul(float(1).sub(tar.mul(float(1).sub(tar)).mul(1.6))), c, over)); // a dark line where a broken piece ends
      o.rough.assign(mix(o.rough, float(0.93).sub(seal.mul(0.3)), over));
      const n = relief(q).mul(fine.mul(0.8)).add(relief(crack).mul(cracked).mul(fine)), v = relief(w), wn = T.mul(v.x).add(D.mul(v.y));
      o.normal.assign(normalize(vec3(o.normal.x.add(n.x.mul(over)).add(wn.x.mul(tar)), o.normal.y, o.normal.z.add(n.y.mul(over)).add(wn.y.mul(tar)))));
    });
  });

  // ---- the sidewalks: concrete slabs, stained and settled, with moss in the joints and earth creeping in from the back ----
  if (o.walk) If(o.walk.lessThan(0.3).and(dist.lessThan(FAR * 2)), () => {
    const tiny = old ? tinyAt().toVar() : null, ragged = tiny ? tiny.a.mul(0.1).add(tiny.g.mul(0.12)).add(near.g.mul(0.1)).add(0.09).mul(smoothstep(0.7, 1.2, r)).mul(old) : float(0); // earth and grass came in over the back of it
    const inner = o.walk!.add(near.a.mul(0.05)).add(near.r.mul(0.05)).add(ragged).toVar(), soft = clamp(pixel, 0.015, 0.4);
    const cover = smoothstep(soft, soft.negate(), inner).mul(smoothstep(-0.2, 0.05, r)).toVar(); // the asphalt of a crossing street goes through
    If(cover.greaterThan(0.01), () => {
      const way = texture(tex.roads!, at).depth(int(WAY)).level(float(0)).mul(2).sub(1).toVar(), s = atan(way.y, way.x).div(TURN).add(1).mul(SLABS).toVar(), which = floor(s);
      const known = smoothstep(0.6, 0.85, way.xy.length()), to = float(0.5).sub(abs(fract(s).sub(0.5))).mul(WEAR / SLABS).toVar(); // metres to the nearest joint
      const seam = pixel.mul(0.7).add(0.011).toVar(), joint = smoothstep(seam.mul(1.5), seam.mul(0.5), to).mul(clamp(float(0.022).div(seam), 0, 1)).mul(known).toVar();
      const dice = fract(sin(vec2(which.mul(12.99), which.mul(78.23).add(3.1))).mul(4375.85)).toVar(), broken = smoothstep(0.74, 0.8, dice.y).mul(known).mul(smoothstep(-0.35, 0.35, near.b));
      const q = flat().toVar(), split = flat().toVar();
      If(dist.lessThan(FINE), () => { q.assign(mix(flat(), layer('grain'), fine)); split.assign(mix(flat(), layer('crackle'), fine)); });
      const gap = max(joint, smoothstep(0.24, 0.06, split.a).mul(broken).mul(0.55)).toVar(), moss = smoothstep(-0.1, 0.45, near.g.mul(0.7).add(near.r.mul(0.4)));
      const back = smoothstep(-0.5, 0, inner.add(near.g.mul(0.18))), grime = clamp(back.mul(0.55).add(smoothstep(0.16, 0.02, to).mul(known).mul(0.35)).add(smoothstep(0.1, 0.7, near.r.add(near.a.mul(0.4))).mul(0.3)), 0, 1).mul(smoothstep(0.75, 0.2, q.a));
      const c = vec3(0.262, 0.254, 0.235).mul(mix(0.88, 1.08, mix(0.5, dice.x, known))).mul(mix(1, light(q), 0.4)).mul(wide.r.mul(0.08).add(near.r.mul(0.1)).add(near.a.mul(0.05)).add(1)).toVar();
      c.assign(mix(c, vec3(0.12, 0.1, 0.072).mul(light(q)), grime));
      c.assign(mix(c, mix(vec3(0.06, 0.05, 0.036), vec3(0.058, 0.074, 0.022), moss), gap.mul(0.9)));
      if (tiny) {
        // the lawn has crept over the back edge, and every joint is a green seam as wide as two fingers
        const rag = near.r.mul(0.4).add(near.g.mul(0.35)).add(near.a.mul(0.22)).toVar(), crept = smoothstep(-0.85, 0.12, inner.add(rag.mul(0.7))).mul(smoothstep(1.2, 0, rag.negate().add(0.2)));
        const wide_ = smoothstep(float(0.05).add(rag.mul(0.05)).add(pixel), float(0.012), to).mul(known).mul(clamp(float(0.05).div(pixel), 0, 1)), spots = smoothstep(0.25, 0.95, near.g.mul(0.6).add(near.b.mul(0.35)).add(near.a.mul(0.35))).mul(0.62);
        const grows = max(crept, spots).toVar(), ends = grows.add(float(0.5).sub(q.a).mul(0.7)).add(tiny.a.mul(0.3)).add(tiny.r.mul(0.2)).add(tiny.g.mul(0.12)).toVar();
        c.mulAssign(mix(vec3(1), vec3(0.6, 0.62, 0.5), smoothstep(0.12, 0.6, ends).mul(0.8).mul(old))); // a stain first, the moss itself further in
        c.assign(mix(c, mix(EARTH, mix(MOSS, GREEN, far.mul(0.8)), moss.mul(0.6).add(0.4)).mul(mix(1, light(q), 0.7)), max(wide_.mul(0.85), smoothstep(0.44, 0.9, ends).mul(0.92)).mul(old).mul(0.9)));
      }
      o.colour.assign(mix(o.colour, c, cover));
      o.rough.assign(mix(o.rough, 0.92, cover));
      const n = relief(q).mul(0.3).add(relief(split).mul(broken)).mul(fine);
      o.normal.assign(normalize(mix(o.normal, vec3(o.normal.x.add(n.x), o.normal.y, o.normal.z.add(n.y)), cover)));
    });
  });
}
