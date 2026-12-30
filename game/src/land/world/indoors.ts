/**
 * The light in rooms (Uninvited Dead). Out in the open everything gets the whole sky. In a room the sky is only what comes in at the windows and doors, so each room has a
 * box with a grid of how bright it is there and where the light comes from (`src/world/daylight.ts` works that out). Whatever is drawn in one of the boxes, the walls, the
 * furniture, the dead and your own hands, takes its sky light from the grid. Nothing is added to or taken from the scene while playing, so no shader is made again.
 */
import { ClampToEdgeWrapping, Color, Data3DTexture, HemisphereLight, HemisphereLightNode, LinearFilter, Node, RGBAFormat, UnsignedByteType, Vector4, type Material, type NodeBuilder, type Object3D, type WebGPURenderer } from 'three/webgpu';
import { Break, Fn, If, Loop, clamp, context, dot, float, int, max, min, mix, normalWorld, normalWorldGeometry, positionWorld, property, select, texture3D, uniform, uniformArray, vec2, vec3, vec4 } from 'three/tsl';

/** The most rooms with light of their own at once, and the squares of a grid: across, in, and up. */
export const SLOTS = 12, GRID: readonly [number, number, number] = [96, 96, 3];
export type RoomBox = { /** Its front left corner, and the way along its front. */ a: { x: number; z: number }; ux: number; uz: number; W: number; D: number; floor: number; ceiling: number };
/** Walls this thick are left out of the grid (m), and how far off a surface the light is read. */
const THICK = 0.22, LIFT = 0.12;

/** `bright` (0 to 1), where the light comes from along x and z, and the sun's share of it. */
const room = property('vec4', 'roomLight') as unknown as Node<'vec4'> & { assign(v: unknown): void }, within = property('float', 'indoors') as unknown as Node<'float'> & { assign(v: unknown): void };
/** Land, trees and water are never in a room: their shaders leave all this out. */
const never = (m: Material | null) => !m || m.userData.outdoors === true || (m as { lights?: boolean }).lights === false;
/** Marks everything in here as such. */
export function outdoors(o: Object3D) { o.traverse((c) => { const m = (c as { material?: Material | Material[] }).material; for (const k of Array.isArray(m) ? m : m ? [m] : []) k.userData.outdoors = true; }); }

const sky = uniform(new Color(0.7, 0.85, 1)), sun = uniform(new Color(1, 0.9, 0.7));
/** The sky's light on something that looks out at it, for whoever paints a room that is not there. */
export const skyLight = sky as unknown as Node<'vec3'>;

/** The most lamps of your own that light up what is round them at once. They throw no shadow, and cost nothing while none is lit. */
export const LAMPS = 8;
/** `far`: how far it reaches (m). `color`: how bright in red, green and blue. */
export type LampLight = { x: number; y: number; z: number; far: number; color: readonly [number, number, number] };
const lampSpots = Array.from({ length: LAMPS }, () => new Vector4(0, 0, 0, 1)), lampLooks = Array.from({ length: LAMPS }, () => new Vector4()), lampAt = uniformArray(lampSpots, 'vec4'), lampLook = uniformArray(lampLooks, 'vec4'), lampsLit = uniform(0, 'int');
/** How much the other lamps can add to the brightest one on a surface: eight in a room are bright, not white. */
const MORE = 1.6;
/** What the lamps near by throw on a surface. A little of it gets round to what faces half away, as it does in a room with light walls. */
const lamplight = Fn(() => {
  const sum = vec3(0).toVar(), most = vec3(0).toVar();
  Loop({ start: int(0), end: lampsLit as unknown as Node<'int'>, type: 'int', condition: '<' }, ({ i }: { i: Node<'int'> }) => {
    const l = lampAt.element(i) as unknown as Node<'vec4'>, to = l.xyz.sub(positionWorld).toVar(), d2 = dot(to, to).toVar(), near = float(1).sub(d2.div(l.w.mul(l.w))).toVar();
    If(near.greaterThan(0), () => { const got = (lampLook.element(i) as unknown as Node<'vec4'>).xyz.mul(clamp(dot(normalWorld, to).div(d2.sqrt().add(0.02)).mul(0.84).add(0.16), 0, 1)).mul(near.mul(near)).div(d2.add(0.4)).toVar(); sum.addAssign(got); most.assign(max(most, got)); });
  });
  const rest = sum.sub(most).toVar();
  return most.add(rest.div(max(max(rest.x, rest.y), rest.z).div(MORE).add(1)));
});

/** The hemisphere light, with rooms. */
export class RoomyLight extends HemisphereLight {}
class RoomyLightNode extends HemisphereLightNode {
  setup(builder: NodeBuilder): undefined {
    if (never(builder.material as Material)) { super.setup(builder); return; }
    const self = this as unknown as { colorNode: Node<'vec3'>; groundColorNode: Node<'vec3'>; lightDirectionNode: Node<'vec3'> }, n = normalWorld;
    const open = mix(self.groundColorNode, self.colorNode, n.dot(self.lightDirectionNode).mul(0.5).add(0.5));
    const from = room.yz, side = max(float(1).add(n.xz.dot(from).mul(1.15)).sub(from.length().mul(0.12)), 0.3), color = mix(sky as unknown as Node<'vec3'>, sun as unknown as Node<'vec3'>, room.w);
    (builder.context as { irradiance: { addAssign(v: unknown): void } }).irradiance.addAssign(mix(open, color.mul(room.x).mul(side).mul(n.y.mul(0.13).add(0.9)), within).add(lamplight()));
  }
}
/** What of the sky's picture reaches a surface. In a room: its glints, as bright as the room and with hardly any blue, for there it is the walls that shine on the floor; and none of its even light, which `RoomyLightNode` gives instead. */
class RoomSkyNode extends Node {
  constructor(private picture: Node<'vec3'>) { super('vec3'); }
  setup(builder: NodeBuilder): Node {
    const c = this.picture; if (never(builder.material as Material)) return c as unknown as Node;
    const level = (builder.context as { getTextureLevel?: (n: Node) => { isConstNode?: boolean } }).getTextureLevel?.(this);
    return (level?.isConstNode ? c.mul(float(1).sub(within)) : mix(c, mix(c, vec3(1.06, 1, 0.85).mul(dot(c, vec3(0.2126, 0.7152, 0.0722))), 0.88).mul(room.x.mul(0.85)), within)) as unknown as Node;
  }
}

export type Indoors = {
  /** Put this room's grid in a slot: `cells` are 4 bytes a square, all of one height after another. */ put(slot: number, box: RoomBox, cells: Uint8Array): void;
  /** Nothing in this slot. */ clear(slot: number): void;
  /** How much further your eyes have opened, 1 out in the open. */ eyes: number;
  /** The sky's light as it reaches a room, and the sun's. */ light(from: { sky: Color; hemi: number; env: number; sun: Color; stars: number }): void;
  /** Your lamps that are lit, the nearest first. */ lamps(list: readonly LampLight[]): void;
  /** The sky's picture, with less of it in a room. */ sky(picture: Node<'vec3'>): Node<'vec3'>;
};
/** `grid`: squares across, in and up. */
export function createIndoors(renderer: WebGPURenderer, grid = GRID): Indoors {
  const [nx, nd, ny] = grid, size = nx * nd * ny * 4, data = new Uint8Array(size * SLOTS), map = new Data3DTexture(data, nx, nd, ny * SLOTS), boxes = Array.from({ length: SLOTS * 2 }, () => new Vector4(0, 0, 1, 0)), all = uniformArray(boxes, 'vec4');
  map.format = RGBAFormat; map.type = UnsignedByteType; map.minFilter = map.magFilter = LinearFilter; map.wrapS = map.wrapT = map.wrapR = ClampToEdgeWrapping; map.unpackAlignment = 1; map.needsUpdate = true;
  const boxAt = (i: Node<'int'>) => [all.element(i.mul(2)) as unknown as Node<'vec4'>, all.element(i.mul(2).add(1)) as unknown as Node<'vec4'>] as const;
  /** Along its front, into it, and over its floor. */
  const placed = (p: Node<'vec3'>, a: Node<'vec4'>, b: Node<'vec4'>) => { const q = p.xz.sub(a.xy); return vec3(q.x.mul(a.z).add(q.y.mul(a.w)), q.x.mul(a.w).sub(q.y.mul(a.z)), p.y.sub(b.z)); };
  // which box it is in first, with nothing else in the loop: that is quick to compile, and quick
  const read = Fn(() => {
    const p = positionWorld.add(normalWorldGeometry.mul(LIFT)).toVar(), out = vec4(0, 0, 0, 0).toVar(), slot = int(-1).toVar(); within.assign(0);
    Loop({ start: int(0), end: int(SLOTS), type: 'int', condition: '<' }, ({ i }: { i: Node<'int'> }) => {
      const [a, b] = boxAt(i), at = placed(p as unknown as Node<'vec3'>, a, b).toVar();
      If(min(min(at.x, at.y), at.z.add(0.24)).greaterThan(-0.01).and(max(max(at.x.sub(b.x), at.y.sub(b.y)), at.z.sub(b.w)).lessThan(0.015)), () => { slot.assign(i); Break(); });
    });
    If(slot.greaterThanEqual(0), () => {
      const [a, b] = boxAt(slot as unknown as Node<'int'>), at = placed(p as unknown as Node<'vec3'>, a, b).toVar(), h = at.z, n = normalWorldGeometry;
      const up = clamp(select(h.lessThan(1.25), h.sub(0.12).div(1.13), float(1).add(h.sub(1.25).div(max(b.w.sub(1.45), float(0.2))))) as unknown as Node<'float'>, 0, ny - 1);
      // a wall reads the light a square and a half before it, clear of the wall's own squares, or the next room would shine through it
      const wide = b.x.sub(2 * THICK), deep = b.y.sub(2 * THICK), ax = at.x.sub(THICK).div(wide).add(n.x.mul(a.z).add(n.z.mul(a.w)).mul(1.4 / nx)), ad = at.y.sub(THICK).div(deep).add(n.x.mul(a.w).sub(n.z.mul(a.z)).mul(1.4 / nd));
      const t = texture3D(map, vec3(clamp(ax, 0.5 / nx, 1 - 0.5 / nx), clamp(ad, 0.5 / nd, 1 - 0.5 / nd), float(slot).mul(ny).add(0.5).add(up).div(ny * SLOTS))).level(int(0)) as unknown as Node<'vec4'>, f = t.yz.mul(2).sub(1);
      out.assign(vec4(t.x.mul(t.x), vec2(f.x.mul(a.z).add(f.y.mul(a.w)), f.x.mul(a.w).sub(f.y.mul(a.z))), t.w)); within.assign(1);
    });
    return out;
  });
  for (let i = 0; i < SLOTS; i++) boxes[i * 2 + 1].set(-9, -9, 0, 0);
  // worked out once for a surface, before any light asks for it
  renderer.contextNode = context({ getAO: (ao: Node | null, builder: NodeBuilder) => { if (!never(builder.material as Material)) room.assign(read()); return ao; } }) as unknown as typeof renderer.contextNode;
  (renderer.library as unknown as { addLight(node: unknown, light: unknown): void }).addLight(RoomyLightNode, RoomyLight);
  const tint = new Color();
  return {
    eyes: 1, sky: (picture) => new RoomSkyNode(picture) as unknown as Node<'vec3'>,
    put(slot, { a, ux, uz, W, D, floor, ceiling }, cells) { data.set(cells, slot * size); boxes[slot * 2].set(a.x, a.z, ux, uz); boxes[slot * 2 + 1].set(W, D, floor, ceiling); map.needsUpdate = true; },
    clear(slot) { boxes[slot * 2 + 1].set(-9, -9, 0, 0); },
    lamps(list) { const n = Math.min(LAMPS, list.length); lampsLit.value = n; for (let i = 0; i < n; i++) { const l = list[i]; lampSpots[i].set(l.x, l.y, l.z, l.far); lampLooks[i].set(l.color[0], l.color[1], l.color[2], 0); } },
    light({ sky: s, hemi, env, sun: k, stars }) {
      const lum = (c: Color) => 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b; tint.copy(s).multiplyScalar(hemi + env * 2.2); const l = lum(tint), plain = 0.86 - 0.46 * stars;
      // walls and floors have taken most of the blue out of it by the time it is all over the room
      sky.value.setRGB(tint.r + (l * 1.09 - tint.r) * plain, tint.g + (l - tint.g) * plain, tint.b + (l * 0.8 - tint.b) * plain);
      const w = lum(k) || 1; sun.value.setRGB((k.r / w) * l * 1.12, (k.g / w) * l * 0.98, (k.b / w) * l * 0.7);
    },
  };
}
