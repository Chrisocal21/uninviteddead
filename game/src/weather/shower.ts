/**
 * Most of the rain: thousands of short drops round you that the graphics chip moves by itself. The processor only says how hard it rains and which way the wind drives it, so many drops cost it as much as few.
 * A drop is a soft little smear, as long as it falls in a hundredth of a second or so: no lines. The splashes and the rings come from the library (`rainView.ts`).
 */
import { BufferAttribute, type Camera, Color, DataTexture, DataUtils, DoubleSide, HalfFloatType, InstancedBufferGeometry, Mesh, MeshBasicNodeMaterial, NearestFilter, type Node, type PerspectiveCamera, RedFormat, Vector2, Vector3 } from 'three/webgpu';
import { cross, exp, float, floor, hash, instanceIndex, length, max, min, mix, mod, normalize, positionGeometry, pow, sin, smoothstep, step, texture, uniform, uv, varying, vec2, vec3 } from 'three/tsl';
import type { Look } from './rain';
import { CELLS, OPEN, Roofs, WIDE } from './roofs';

/** The box of air that has drops in it, how much of it is under your eyes, and how far it is ahead of you: behind you nobody sees them (m). The map of the roofs is as wide as it can ever get. */
const ACROSS = 21, HIGH = 10, UNDER = 3, AHEAD = (WIDE - ACROSS) / 2 - 1;
/** Drops for the hardest rain. */
export const MOST = 12000;
/** Nearer than this there are none (m): right in front of your eyes a drop would be a line across the picture. */
const CLEAR = 0.7;
/** Chris (Dec 31, 2026): "so it's not like a long streak". No drop is ever longer than this against how far away it is: about a twentieth of the picture. */
export const SHORT = 0.055;
/** How many pixels wide a far one is at least, so it does not flicker. */
const THIN = 2;
/** How fast a drop this thick falls (m/s): Atlas, 1973, the same as in the library. */
export const speedOf = (thick: number) => 9.65 - 10.3 * Math.exp(-600 * thick);

export function createShower(roofAt: (x: number, z: number) => number | null) {
  const roofs = new Roofs(roofAt), half = new Uint16Array(CELLS * CELLS).fill(DataUtils.toHalfFloat(OPEN)), map = new DataTexture(half, CELLS, CELLS, RedFormat, HalfFloatType); map.minFilter = map.magFilter = NearestFilter; map.needsUpdate = true;
  const eye = uniform(new Vector3()), mid = uniform(new Vector2()), t = uniform(0), blown = uniform(new Vector2()), wind = uniform(new Vector2()), thick = uniform(new Vector2()), pace = uniform(new Vector2()), long = uniform(0.012), pixel = uniform(0.002), corner = uniform(new Vector2()), base = uniform(0), color = uniform(new Color()), strong = uniform(0.5), clear = uniform(CLEAR);
  const rnd = (k: number) => hash(instanceIndex.add(k * 20011)), mass = pow(rnd(1), 1.6), fall = mix(pace.x, pace.y, mass), fat = mix(thick.x, thick.y, mass);
  const down = rnd(2).mul(HIGH).sub(fall.mul(t)).sub(eye.y.sub(UNDER)), turn = floor(down.div(HIGH)), y = eye.y.sub(UNDER).add(down.sub(turn.mul(HIGH)));
  const wrap = (v: Node<'float'>, c: Node<'float'>) => mod(v.sub(c).add(ACROSS / 2), ACROSS).sub(ACROSS / 2).add(c), x = wrap(rnd(3).mul(ACROSS).add(blown.x).add(turn.mul(7.31)), mid.x), z = wrap(rnd(4).mul(ACROSS).add(blown.y).add(turn.mul(4.77)), mid.y);
  const at = vec3(x, y, z), up = normalize(vec3(wind.x.negate(), fall, wind.y.negate())), sight = eye.sub(at), far = length(sight), aside = normalize(cross(up, sight));
  const roof = (texture(map, vec2(x, z).sub(corner).div(WIDE)).level(float(0)) as unknown as Node<'vec4'>).x.add(base), open = step(roof, y).mul(step(clear, far));
  const wide = max(fat, far.mul(pixel).mul(THIN)), tall = fall.mul(long).mul(mix(0.55, 1.35, rnd(5))).min(far.mul(SHORT)), side = max(x.sub(mid.x).abs(), z.sub(mid.y).abs());
  const mesh = new Mesh(new InstancedBufferGeometry(), new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: DoubleSide, forceSinglePass: true })), { geometry: g, material: m } = mesh;
  g.setAttribute('position', new BufferAttribute(new Float32Array([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0]), 3)); g.setAttribute('uv', new BufferAttribute(new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]), 2)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = 0;
  m.positionNode = at.add(aside.mul(positionGeometry.x.mul(wide).mul(open))).add(up.mul(positionGeometry.y.mul(tall).mul(open)));
  // thinner than two pixels: drawn as wide as that, and a little fainter
  const seen = varying(pow(min(fat.div(wide), 1), 0.22).mul(smoothstep(clear, clear.add(1.6), far)).mul(smoothstep(ACROSS / 2, ACROSS / 2 - 3, side)).mul(smoothstep(HIGH - UNDER, HIGH - UNDER - 2, y.sub(eye.y))).mul(mix(0.45, 1, rnd(6))));
  const edge = uv().x.mul(2).sub(1); m.colorNode = color; m.opacityNode = seen.mul(strong).mul(exp(edge.mul(edge).mul(-2))).mul(sin(uv().y.mul(Math.PI)));
  mesh.name = 'rain'; mesh.frustumCulled = false; mesh.renderOrder = 3; mesh.visible = false; mesh.raycast = () => {};
  const to = new Vector3(); let made: Look | null = null;
  return {
    object: mesh, get drops() { return mesh.visible ? g.instanceCount : 0; },
    /** `falls`: how hard it rains now, 0 to 1. `blow`: metres a second. `light`: the color of a drop. */
    update(camera: Camera, look: Look | null, falls: number, dt: number, blow: { x: number; z: number }, light: Color, tall: number) {
      if (look) made = look; g.instanceCount = made ? Math.round(Math.min(MOST, 4200 * made.many) * falls) : 0; mesh.visible = g.instanceCount > 0; if (!mesh.visible || !made) return;
      const { x, y, z } = camera.getWorldPosition(eye.value), [a, b] = made.fine; camera.getWorldDirection(to); mid.value.set(x + to.x * AHEAD, z + to.z * AHEAD);
      if (roofs.update(x, y, z, roofs.made ? undefined : CELLS)) { for (let i = 0; i < half.length; i++) half[i] = DataUtils.toHalfFloat(roofs.map[i]); map.needsUpdate = true; corner.value.set(roofs.x, roofs.z); base.value = roofs.base; }
      t.value += dt; wind.value.set(blow.x, blow.z); blown.value.x = (blown.value.x + blow.x * dt) % ACROSS; blown.value.y = (blown.value.y + blow.z * dt) % ACROSS; thick.value.set(a, b); pace.value.set(speedOf(a), speedOf(b)); long.value = made.long; strong.value = made.strong; color.value.copy(light); pixel.value = 2 / (tall * Math.abs((camera as PerspectiveCamera).projectionMatrix.elements[5]));
    },
    dispose() { mesh.removeFromParent(); g.dispose(); m.dispose(); map.dispose(); },
  };
}
