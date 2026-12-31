/** Dust, spray and tire smoke behind the wheels. From Chris's Project Baja (`dust.js`): soft puffs that grow, drift and fade, all in one drawing. */
import { Color, DynamicDrawUsage, InstancedBufferAttribute, Sprite, SpriteNodeMaterial, type Object3D } from 'three/webgpu';
import { float, instancedDynamicBufferAttribute, uv, vec4 } from 'three/tsl';
import { SIZE } from './car';
import type { Driven } from './aboard';
import { looseness } from './spin';

const N = 260, GRAVEL = new Color('#a79b84'), GRASS = new Color('#8b8163'), SMOKE = new Color('#b9b8b4'), SPRAY = new Color('#c3d2d6'), HUBS = [[SIZE.wheelX, SIZE.frontAxle], [-SIZE.wheelX, SIZE.frontAxle], [SIZE.wheelX, SIZE.rearAxle], [-SIZE.wheelX, SIZE.rearAxle]];
export function createDust() {
  const spots = new Float32Array(N * 4), looks = new Float32Array(N * 4), v = new Float32Array(N * 3), age = new Float32Array(N).fill(1e9), life = new Float32Array(N).fill(1), from = new Float32Array(N), to = new Float32Array(N), thick = new Float32Array(N), owed = [0, 0, 0, 0], was = [true, true, true, true];
  const a = new InstancedBufferAttribute(spots, 4).setUsage(DynamicDrawUsage), b = new InstancedBufferAttribute(looks, 4).setUsage(DynamicDrawUsage), where = instancedDynamicBufferAttribute<'vec4'>(a, 'vec4'), look = instancedDynamicBufferAttribute<'vec4'>(b, 'vec4');
  const m = new SpriteNodeMaterial({ transparent: true, depthWrite: false }), round = float(1).sub(uv().sub(0.5).length().mul(2)).clamp(0, 1);
  m.positionNode = where.xyz; m.scaleNode = where.w; m.colorNode = vec4(look.rgb, look.a.mul(round.pow(1.7)));
  const object = new Sprite(m); object.count = N; object.frustumCulled = false; object.renderOrder = 5; object.name = 'dust'; object.visible = false;
  let next = 0, busy = false; const r = () => Math.random() - 0.5;
  const emit = (x: number, y: number, z: number, vx: number, vy: number, vz: number, c: Color, light: number, small: number, big: number, solid: number, long: number) => {
    const i = next; next = (next + 1) % N; busy = true;
    spots.set([x, y, z, small], i * 4); v.set([vx, vy, vz], i * 3); looks.set([c.r * light, c.g * light, c.b * light, 0], i * 4); age[i] = 0; life[i] = long; from[i] = small; to[i] = big; thick[i] = solid;
  };
  return {
    object: object as Object3D,
    /** Let it settle: every frame, whether you drive or not. */
    update(dt: number) {
      if (!busy) return;
      let any = false;
      for (let i = 0; i < N; i++) {
        if (age[i] >= life[i]) { looks[i * 4 + 3] = 0; spots[i * 4 + 3] = 0; continue; }
        any = true; age[i] += dt; const t = Math.min(1, age[i] / life[i]), drag = Math.max(0, 1 - 1.6 * dt);
        v[i * 3] *= drag; v[i * 3 + 1] = v[i * 3 + 1] * drag + 0.15 * dt; v[i * 3 + 2] *= drag; for (let k = 0; k < 3; k++) spots[i * 4 + k] += v[i * 3 + k] * dt;
        spots[i * 4 + 3] = from[i] + (to[i] - from[i]) * Math.sqrt(t); looks[i * 4 + 3] = thick[i] * (1 - t) * Math.min(1, t * 12 + 0.25);
      }
      a.needsUpdate = b.needsUpdate = true; object.visible = busy = any;
    },
    /** From under each wheel of a truck being driven. `light`: how bright it is out, 0 to 1. `wet`: how deep the water is (m). */
    drive(dt: number, d: Driven, light: number, wet: number) {
      const { at, wheels } = d, s = Math.sin(at.yaw), c = Math.cos(at.yaw), vx = d.speed * s + d.slide * c, vz = d.speed * c - d.slide * s, fast = Math.hypot(vx, vz);
      wheels.forEach((w, i) => {
        const [l, f] = HUBS[i], x = at.x + l * c + f * s, z = at.z - l * s + f * c, y = d.y + f * Math.sin(d.pitch) + l * Math.sin(d.lean) + 0.08, loose = looseness(w), u = d.unders[i], landed = w.down && !was[i]; was[i] = w.down;
        if (!w.down) { owed[i] = 0; return; }
        const spray = wet > 0.05, road = u.loose === 0, dusty = road ? 0 : u.loose < 0.65 ? 0.85 : 0.25, tint = spray ? SPRAY : road ? SMOKE : u.loose < 0.65 ? GRAVEL : GRASS;
        const rate = spray ? (fast > 1 ? 6 + fast * 2.2 : loose * 14) : road ? (loose > 0.35 ? loose * 16 : 0) : dusty * ((fast > 2 ? Math.min(1, fast / 22) * 16 + d.slip * 24 : 0) + loose * 45);
        if (landed && !spray && !road) for (let k = 0; k < 5; k++) emit(x, y, z, vx * 0.2 + r() * 3, 0.6 + Math.random() * 1.2, vz * 0.2 + r() * 3, tint, light, 0.6, 2.6, 0.24 * dusty, 1.4);
        owed[i] = Math.min(3, owed[i] + rate * dt);
        while (owed[i] >= 1) {
          owed[i]--;
          if (spray) emit(x + r() * 0.5, y + 0.1, z + r() * 0.5, vx * 0.35 + r() * 2.4, 1.2 + Math.random() * 2, vz * 0.35 + r() * 2.4, tint, light, 0.3, 1.3, 0.35, 0.8);
          else { const kick = (w.u - w.over) * 0.3; emit(x + r() * 0.3, y, z + r() * 0.3, vx * 0.25 - s * kick + r(), 0.35 + Math.random() * 0.8, vz * 0.25 - c * kick + r(), tint, light, 0.45, 2 + Math.min(1.4, fast / 12), road ? 0.16 : 0.12 + 0.16 * Math.max(loose, dusty), road ? 1.1 : 1.7); }
        }
      });
    },
    /** One in view while its shader is made. */
    ready(on: boolean) { object.visible = on; },
  };
}
