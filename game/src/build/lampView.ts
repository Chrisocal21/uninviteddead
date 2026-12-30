/** What shines in the lamps you put up: a bright bulb or flame with a soft ring round it, all of them in one drawing. The light they throw is in `land/world/indoors.ts`. */
import { AdditiveBlending, DynamicDrawUsage, InstancedBufferAttribute, Sprite, SpriteNodeMaterial, type Object3D } from 'three/webgpu';
import { float, instancedDynamicBufferAttribute, smoothstep, uniform, uv, vec4 } from 'three/tsl';
import type { Vec } from '../gun/cast';

/** The most of them drawn at once, how wide the ring is (times the bulb), and the color of a flame and of a bulb. */
const N = 24, RING = 7;
export const GLOW = { flame: [1, 0.56, 0.2], bulb: [1, 0.79, 0.5] } as const;
export type Shine = Vec & { size: number; tint: keyof typeof GLOW; /** 0 to 1. */ power: number };
export function createLampView() {
  const spots = new Float32Array(N * 4), looks = new Float32Array(N * 4), a = new InstancedBufferAttribute(spots, 4).setUsage(DynamicDrawUsage), b = new InstancedBufferAttribute(looks, 4).setUsage(DynamicDrawUsage), where = instancedDynamicBufferAttribute<'vec4'>(a, 'vec4'), look = instancedDynamicBufferAttribute<'vec4'>(b, 'vec4'), dim = uniform(1);
  const m = new SpriteNodeMaterial({ transparent: true, depthWrite: false, blending: AdditiveBlending, fog: false }), near = float(1).sub(uv().sub(0.5).length().mul(2)).clamp(0, 1), core = smoothstep(1 - 2.5 / RING, 1 - 1.5 / RING, near);
  m.positionNode = where.xyz; m.scaleNode = where.w; m.colorNode = vec4(look.rgb.mul(core.mul(0.5).add(near.pow(2.6).mul(0.5))).mul(dim).mul(look.a), 1);
  const object = new Sprite(m); object.count = N; object.frustumCulled = false; object.renderOrder = 6; object.name = 'lamps lit'; object.visible = false;
  return {
    object: object as Object3D,
    /** `eye`: they come this much out of the glass towards you, or the glass would hide them. `exposure`: how far your eyes have opened for the dark. */
    show(list: Shine[], eye: Vec, exposure: number) {
      const n = Math.min(N, list.length); object.visible = n > 0; if (!n) return; dim.value = Math.min(0.62, 3.4 / exposure);
      for (let i = 0; i < N; i++) {
        const s = list[i]; if (i >= n) { spots[i * 4 + 3] = 0; looks[i * 4 + 3] = 0; continue; }
        const x = eye.x - s.x, y = eye.y - s.y, z = eye.z - s.z, k = (s.size * 1.4 + 0.04) / Math.max(0.3, Math.hypot(x, y, z)); spots.set([s.x + x * k, s.y + y * k, s.z + z * k, s.size * RING], i * 4); looks.set([...GLOW[s.tint], s.power], i * 4);
      }
      a.needsUpdate = b.needsUpdate = true;
    },
  };
}
