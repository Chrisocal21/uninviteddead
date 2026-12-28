import { BufferAttribute, BufferGeometry, DoubleSide, Mesh } from 'three/webgpu';
import { cameraPosition, color, float, mix, mx_noise_float, normalWorldGeometry, positionWorld, smoothstep, vec3 } from 'three/tsl';
import type { Tier } from '../render/quality';
import { createNoise2D, ridged } from '../valley/generate/noise';
import { sampleHeight, type HeightGrid } from '../valley/generate/shape';
import type { ValleyData } from '../valley/types';
import { GroundMaterial, snowNode } from './ground';
import type { Skyline } from './skyline';
import { FAR_REACH, type FarHills } from '../valley/real';

const FAR = 6000, SKIRT = 40;
/** Height (m) where snow starts on the far peaks, and where it covers them. */
const PEAK_SNOW: readonly [number, number] = [1330, 1620];
const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/**
 * The mountains around the square mile: a polar grid from the square's edge out to 6 km, wooded on the lower slopes, then
 * rock, then snow. The inner ring takes the square's border height (the lowest along its two neighbouring segments, so it
 * never pokes above the terrain's edge) with a short skirt below it. The range is highest to the north and west and lower to
 * the south, where the sun comes from. `seed` is the layout's. Casts no shadows. Where a `skyline` stands (to the north) the range
 * drops away to low foothills in front of it and is gone behind.
 */
export function createBackdrop(d: ValleyData, seed: number, tier: Tier = 'high', skyline: Pick<Skyline, 'half' | 'near'> | null = null, real: FarHills | null = null): Mesh {
  const AROUND = tier === 'low' ? 420 : 720, OUT = real ? (tier === 'low' ? 110 : 170) : tier === 'low' ? 60 : 96, far = real ? FAR_REACH - 100 : FAR;
  const hills: HeightGrid | null = real && { grid: real.grid, size: FAR_REACH * 2, cell: (FAR_REACH * 2) / (real.grid - 1), h: real.h };
  const half = d.size / 2, g: HeightGrid = { grid: d.grid, size: d.size, cell: d.size / (d.grid - 1), h: d.height };
  const noise = createNoise2D(seed ^ 0x6d6f756e);
  const edge = (a: number) => {
    const c = Math.cos(a), s = Math.sin(a), r = half / Math.max(Math.abs(c), Math.abs(s));
    return { x: c * r, z: s * r, r };
  };
  // the border height under each inner vertex: the lowest along the edge to both neighbours, sampled every metre or so
  const border = new Float32Array(AROUND);
  const step = (2 * Math.PI) / AROUND;
  for (let i = 0; i < AROUND; i++) {
    let lo = Infinity;
    for (let t = -1; t <= 1; t += 1 / 16) {
      const p = edge((i + t) * step);
      lo = Math.min(lo, sampleHeight(g, p.x, p.z));
    }
    border[i] = lo - 0.3;
  }

  // a hill at the square's edge must not run on outward as a wall: past the edge, the border evens out sideways
  const WIDE = Math.round(AROUND / 28);
  const even = border.map((_, i) => {
    let sum = 0, n = 0;
    for (let k = -WIDE; k <= WIDE; k++) { const w = 1 - Math.abs(k) / (WIDE + 1); sum += w * border[(i + k + AROUND) % AROUND]; n += w; }
    return sum / n;
  });

  const rings = OUT + 2, pos = new Float32Array(AROUND * rings * 3); // ring 0 is the skirt
  for (let i = 0; i < AROUND; i++) {
    const a = i * step, e = edge(a), c = Math.cos(a), s = Math.sin(a);
    const north = Math.abs(Math.atan2(c, -s)), open = skyline ? 1 - smooth(skyline.half * 0.62, skyline.half * 1.08, north) : 0;
    const tall = 0.78 + 0.27 * (-0.45 * c - 0.89 * s); // the north (−z) and west (−x) sides
    for (let j = 0; j < rings; j++) {
      const o = (j * AROUND + i) * 3;
      if (j === 0) { pos.set([e.x, border[i] - SKIRT, e.z], o); continue; }
      const t = (j - 1) / OUT, r = e.r + (far - e.r) * t ** (real ? 2.1 : 1.6), x = c * r, z = s * r;
      if (hills) { pos.set([x, border[i] + (sampleHeight(hills, x, z) - border[i]) * smooth(0, 90, r - e.r), z], o); continue; } // the real hills, meeting the square's own edge
      const peak = tall * (190 + 1050 * ridged(noise, x / 2100, z / 2100, 6) ** 1.25);
      const foot = border[i] + (even[i] - border[i]) * smooth(0, 0.16, t) + 46 * ridged(noise, x / 420 + 40, z / 420, 4) * smooth(0, 0.08, t);
      const y = foot + (peak - foot) * smooth(0.03, 0.5, t) * (1 - open);
      pos.set([x, open ? y - (y + 80) * open * smooth(skyline!.near * 1.08, skyline!.near * 1.6, r) : y, z], o);
    }
  }
  const idx: number[] = [];
  for (let j = 0; j < rings - 1; j++) for (let i = 0; i < AROUND; i++) {
    const i1 = (i + 1) % AROUND, a = j * AROUND + i, b = j * AROUND + i1, c = a + AROUND, dd = b + AROUND;
    idx.push(a, b, c, b, dd, c);
  }
  const geo = new BufferGeometry();
  geo.setAttribute('position', new BufferAttribute(pos, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();

  const mat = new GroundMaterial({ roughness: 1, metalness: 0, side: DoubleSide });
  const p = positionWorld, up = normalWorldGeometry.y.abs(), dist = p.sub(cameraPosition).length();
  // the woods: clumps of darker and lighter trees, with a meadow here and there low down
  const clumps = mx_noise_float(p.xz.div(34)).mul(0.5).add(mx_noise_float(p.xz.div(150)).mul(0.5));
  // each tree a lit crown and a shadow, until they are too small to see
  const px = dist.div(900), crowns = smoothstep(-0.35, 0.35, mx_noise_float(p.div(5.5))).sub(0.5).mul(0.9).add(mx_noise_float(p.div(16)).mul(0.6));
  const trees = mix(crowns, float(0), smoothstep(3.5, 9, px)).toVar();
  const woods = mix(color('#26351f'), color('#4a5a33'), smoothstep(-0.4, 0.5, clumps)).mul(trees.mul(1.15).add(1).max(0.25));
  const open = smoothstep(0.12, 0.3, mx_noise_float(p.xz.div(260).add(9.1))).mul(float(1).sub(smoothstep(60, 130, p.y))).mul(smoothstep(0.86, 0.95, up));
  const crags = mx_noise_float(vec3(p.x, p.y.mul(2.2), p.z).div(38)).add(mx_noise_float(vec3(p.x, p.y.mul(2.5), p.z).div(13)).mul(0.6));
  const rock = mix(color('#4a4d4a'), color('#6b6a63'), smoothstep(-0.4, 0.5, mx_noise_float(p.div(70)))).mul(crags.mul(0.55).add(1));
  const ragged = mx_noise_float(p.xz.div(120)).mul(60).add(trees.mul(26));
  const bare = smoothstep(1180, 1420, p.y.add(ragged)).max(smoothstep(0.56, 0.44, up)); // above the trees, and on cliffs
  const land = mix(mix(woods, color('#76803f'), open), rock, bare);
  const snow = snowNode(p, up.sub(crags.mul(0.13)), PEAK_SNOW, 80); // rock shows through where it is steep and rough
  mat.groundColorNode = mix(mix(land, color('#6f7c80'), smoothstep(1200, 5500, dist).mul(0.4)), color('#e3e9f0'), snow); // greyer with distance; fog does the rest
  const mesh = new Mesh(geo, mat);
  mesh.name = 'backdrop';
  mesh.castShadow = mesh.receiveShadow = false;
  return mesh;
}
