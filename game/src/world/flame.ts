/** Fire and embers in one draw, with a second draw for smoke over an open fire. */
import { BufferAttribute, BufferGeometry, Mesh, MeshBasicNodeMaterial, Sphere, Vector3, type Node } from 'three/webgpu';
import { attribute, cameraPosition, mix, modelWorldMatrixInverse, mx_noise_float, positionGeometry, smoothstep, time, uniform, vec2, vec3, vec4 } from 'three/tsl';
import { mulberry32 } from '../land/util/rng';

/** Uneven, short drops in the firelight, with a mean of one. */
export function fireFlicker(seconds: number): number {
  const sample = (step: number, salt: number) => {
    let n = Math.imul(step ^ salt, 0x45d9f3b);
    n = Math.imul(n ^ (n >>> 16), 0x45d9f3b);
    return ((n ^ (n >>> 16)) >>> 0) / 0x100000000;
  };
  const flutter = (rate: number, salt: number) => {
    const at = seconds * rate, step = Math.floor(at), k = at - step;
    return sample(step, salt) * (1 - k) + sample(step + 1, salt) * k - 0.5;
  };
  const at = seconds * 8.3, step = Math.floor(at), k = at - step;
  const dip = sample(step, 14741) < 0.25 ? 0.22 * Math.sin(Math.PI * k) ** 2 : 0;
  return 1 + 0.0275 + 0.24 * flutter(17, 1837) + 0.14 * flutter(5.6, 3911) - dip;
}

/** x, z, half width and height in meters. The narrow sheets overlap at the coals. */
const TONGUES = [[0, 0, 0.14, 0.72], [0.1, 0.04, 0.11, 0.53], [-0.12, 0.04, 0.1, 0.59], [0.04, -0.1, 0.1, 0.46], [-0.06, -0.07, 0.1, 0.65]] as const;

function sheets(smoke: boolean): BufferGeometry {
  const rnd = mulberry32(41), at: number[] = [], corners: number[] = [], parts: number[] = [], indices: number[] = [];
  const sheet = (x: number, y: number, z: number, wide: number, high: number, spark: number) => {
    const n = at.length / 3, seed = rnd();
    for (const [u, v] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) {
      at.push(x, y, z); corners.push(u, v); parts.push(wide, high, seed, spark);
    }
    indices.push(n, n + 1, n + 2, n, n + 2, n + 3);
  };
  if (smoke) sheet(0, 0.23, 0, 0.36, 1.47, 0);
  else {
    for (const [x, z, wide, high] of TONGUES) sheet(x, 0.06, z, wide, high, 0);
    for (let i = 0; i < 5; i++) sheet((rnd() - 0.5) * 0.2, 0.2, (rnd() - 0.5) * 0.2, 0.006, 0.021, 1);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(at), 3));
  g.setAttribute('corner', new BufferAttribute(new Float32Array(corners), 2));
  g.setAttribute('part', new BufferAttribute(new Float32Array(parts), 4));
  g.setIndex(indices);
  g.boundingSphere = new Sphere(new Vector3(0, 0.8, 0), 1.25);
  return g;
}

const corner = attribute<'vec2'>('corner', 'vec2'), part = attribute<'vec4'>('part', 'vec4');
const u = corner.x, v = corner.y, seed = part.z, spark = part.w;
const to = modelWorldMatrixInverse.mul(vec4(cameraPosition, 1)).xyz.sub(positionGeometry).normalize();
const right = vec3(to.z.add(1e-4), 0, to.x.negate()).normalize();
const up = vec3(0, 1, 0).add(to.mul(to.y.mul(-0.36))).normalize();

function material() {
  return new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: 2, forceSinglePass: true });
}

export function createFlames() {
  const dim = uniform(1), m = material(), g = sheets(false);
  const phase = time.mul(seed.mul(0.75).add(0.48)).add(seed.mul(31)).fract();
  const drift = vec3(seed.mul(34).sin(), 0, seed.mul(73).cos()).mul(phase.mul(0.31)).add(vec3(0, phase.mul(1.7).sub(phase.mul(phase).mul(0.42)), 0));
  const stretch = time.mul(seed.mul(11).add(17)).add(seed.mul(35)).sin().mul(0.19).add(0.81);
  m.positionNode = positionGeometry.add(right.mul(u.mul(part.x))).add(up.mul(v.mul(part.y).mul(mix(stretch, 1, spark)))).add(drift.mul(spark));

  // Fold the sides as they rise. The fast detail breaks the narrow tips into separate wisps.
  const bend = v.mul(8.5).sub(time.mul(14)).add(seed.mul(61)).sin();
  const detail = mx_noise_float(vec2(u.mul(2.9).add(seed.mul(39)), v.mul(5.2).sub(time.mul(9)))).toVar();
  const edge = u.add(bend.mul(v).mul(0.27)).add(detail.mul(0.28)).abs();
  const width = v.oneMinus().mul(0.79).add(0.035);
  const cut = width.sub(edge).add(detail.mul(v.mul(0.32))).toVar();
  const body = smoothstep(-0.027, 0.078, cut);
  const tips = smoothstep(-0.37, 0.04, detail.add(v.oneMinus().mul(1.26))).mul(smoothstep(0, 0.085, v.oneMinus()));
  const flameAlpha = body.mul(tips).mul(smoothstep(0, 0.11, v)).mul(0.94);
  const heat = smoothstep(0, 0.57, cut).mul(v.oneMinus());
  const red = mix(vec3(0.24, 0.011, 0.002), vec3(1, 0.21, 0.014), smoothstep(0.02, 0.34, v.oneMinus()));
  const fire = mix(red, vec3(1, 0.87, 0.46), smoothstep(0.08, 0.67, heat));
  const ember = smoothstep(0.06, 0.68, u.abs().add(v.sub(0.5).abs().mul(2)).oneMinus())
    .mul(smoothstep(0, 0.035, phase)).mul(smoothstep(0.08, 0.77, phase.oneMinus()));
  m.colorNode = mix(fire, mix(vec3(0.53, 0.035, 0.004), vec3(1, 0.56, 0.14), phase.oneMinus()), spark).mul(dim) as unknown as Node<'vec3'>;
  m.opacityNode = mix(flameAlpha, ember, spark);

  const all: Mesh[] = [], at = new Vector3();
  return { one: () => { const f = new Mesh(g, m); f.name = 'flames'; all.push(f); return f; },
    /** Under something that cooks they stay low, and under nothing they stand up again. */
    low(under: readonly { x: number; z: number; tall: number }[]) { for (const f of all) { if (!f.parent) continue; f.getWorldPosition(at); const d = under.find((u) => Math.hypot(u.x - at.x, u.z - at.z) < 0.6); f.scale.y = f.scale.x * (d ? d.tall : 1); } },
    /** Fire keeps its color, however far your eyes have opened for the dark. */
    see(exposure: number) { dim.value = Math.min(1.25, 3 / exposure); } };
}

let plume: { geometry: BufferGeometry; material: MeshBasicNodeMaterial } | undefined;

/** The grey plume is its own mesh so a fire can burn without it. */
export function fireSmoke(): Mesh {
  if (!plume) {
    const m = material();
    m.positionNode = positionGeometry.add(right.mul(u.mul(part.x))).add(up.mul(v.mul(part.y))).add(vec3(0.29, 0, -0.15).mul(v.mul(v)));
    const wind = v.mul(8).sub(time.mul(1.7)).sin().mul(v).mul(0.24);
    const noise = mx_noise_float(vec2(u.mul(2.7).add(wind), v.mul(4.1).sub(time.mul(1.6)))).toVar();
    const width = v.mul(0.41).add(0.11);
    const edge = width.sub(u.add(wind).abs()).add(noise.mul(0.31));
    const fade = smoothstep(0.03, 0.22, v).mul(smoothstep(0, 0.56, v.oneMinus()));
    m.opacityNode = smoothstep(-0.04, 0.18, edge).mul(smoothstep(-0.42, 0.36, noise)).mul(fade).mul(0.34);
    m.colorNode = mix(vec3(0.078, 0.075, 0.072), vec3(0.24, 0.237, 0.23), smoothstep(-0.4, 0.5, noise)) as unknown as Node<'vec3'>;
    plume = { geometry: sheets(true), material: m };
  }
  const mesh = new Mesh(plume.geometry, plume.material);
  mesh.name = 'flames smoke';
  return mesh;
}
