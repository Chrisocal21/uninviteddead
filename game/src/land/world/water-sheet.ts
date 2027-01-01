/** Uninvited Dead: real rivers and ponds as one sheet over the mapped water, since no two banks are the same distance apart. Shading is Valley Landscape's (MIT). */
import { BufferAttribute, BufferGeometry, Mesh, NodeMaterial, type Node, type Scene, type Texture } from 'three/webgpu';
import { inPieces } from '../render/parts';
import { abs, attribute, cameraPosition, float, fract, max, mix, mx_noise_float, positionWorld, smoothstep, vec2, vec3 } from 'three/tsl';
import type { ValleyData } from '../valley/types';
import type { LightState } from './lighting';
import type { ValleyTextures } from './textures';
import { rippleNormal, setWater, shadeWater, skyReflection, waterUniforms } from './water';

/** The sheet runs this many map cells in under the banks, where the ground hides its edge. */
const UNDER = 3, CYCLE = 3;

export function createWaterSheet(d: ValleyData, tex: ValleyTextures, scene: Scene): { object: Mesh; update(t: number, light: LightState): void } {
  const { mapGrid: m, level, flow, kind } = d.water, cell = d.size / (m - 1), half = d.size / 2;
  // grow the water outwards a few cells, each new one standing as high as its neighbour
  const y = Float32Array.from(level), way = Float32Array.from(flow);
  let edge: number[] = [];
  for (let c = 0; c < kind.length; c++) if (kind[c]) edge.push(c);
  for (let n = 0; n < UNDER; n++) {
    const next: number[] = [];
    for (const c of edge) {
      const i = c % m;
      for (const o of [i > 0 ? c - 1 : -1, i < m - 1 ? c + 1 : -1, c - m, c + m]) if (o >= 0 && o < y.length && y[o] !== y[o]) { y[o] = y[c]; way[2 * o] = way[2 * c]; way[2 * o + 1] = way[2 * c + 1]; next.push(o); }
    }
    edge = next;
  }
  const id = new Int32Array(m * m).fill(-1), pos: number[] = [], run: number[] = [], index: number[] = [];
  for (let c = 0; c < y.length; c++) if (y[c] === y[c]) {
    id[c] = pos.length / 3;
    pos.push((c % m) * cell - half, y[c] + 0.02, Math.floor(c / m) * cell - half);
    const vx = way[2 * c], vz = way[2 * c + 1], s = Math.hypot(vx, vz);
    run.push(s ? vx / s : 1, s ? vz / s : 0, s, Math.max(0, (s - 0.7) / 14));
  }
  for (let j = 0; j < m - 1; j++) for (let i = 0; i < m - 1; i++) {
    const a = id[j * m + i], b = id[j * m + i + 1], c = id[(j + 1) * m + i], e = id[(j + 1) * m + i + 1];
    if (a >= 0 && b >= 0 && c >= 0 && e >= 0) index.push(a, c, b, b, c, e);
  }
  const geo = new BufferGeometry();
  geo.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  geo.setAttribute('run', new BufferAttribute(new Float32Array(run), 4));
  geo.setIndex(new BufferAttribute(new Uint32Array(index), 1));
  geo.computeBoundingSphere();

  const u = waterUniforms(), r = attribute('run', 'vec4') as Node<'vec4'>, dir = r.xy, speed = r.z, slope = r.w;
  const depth = positionWorld.y.sub(0.02).sub(tex.heightAtNode(positionWorld.xz)), steep = smoothstep(0.03, 0.08, slope);
  // two layers of ripples, half a cycle apart, each carried downstream for a cycle and then starting over
  const layer = (offset: number) => {
    const ph = fract(u.time.div(CYCLE).add(offset)), cycle = u.time.div(CYCLE).add(offset).sub(ph);
    const p = positionWorld.xz.sub(dir.mul(ph.mul(CYCLE).mul(speed))).add(cycle.mul(vec2(13.7, 5.3)));
    const foam = mx_noise_float(vec3(p, u.time.mul(0.6))).add(mx_noise_float(p.mul(3)).mul(0.5));
    return { N: rippleNormal(p, u.time, float(1).add(steep.mul(2.5))), foam, w: float(1).sub(abs(ph.mul(2).sub(1))) };
  };
  const a = layer(0), b = layer(0.5), sum = max(a.w.add(b.w), 1e-3);
  const N = a.N.mul(a.w).add(b.N.mul(b.w)).div(sum).normalize(), churn = a.foam.mul(a.w).add(b.foam.mul(b.w)).div(sum);
  const streaks = smoothstep(mix(0.35, -0.45, steep), mix(0.75, 0.15, steep), churn);
  const white = steep.mul(mix(streaks, steep.mul(0.6), smoothstep(60, 200, positionWorld.sub(cameraPosition).length()))).mul(0.9).mul(smoothstep(0.15, 0.6, depth)); // not over the shallows: it drew a wide white rim there
  const env = scene.environment as Texture, mat = new NodeMaterial();
  mat.transparent = true;
  mat.depthWrite = false;
  mat.colorNode = shadeWater(u, depth, N, (R, lit) => skyReflection(env, R, lit, 0.1, 0.6), white);
  const object = new Mesh(geo, mat);
  object.name = 'water';
  object.renderOrder = 2;
  inPieces(object, 500);
  return { object, update: (t, light) => setWater(u, t, light) };
}
