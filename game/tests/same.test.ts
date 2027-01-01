import { BufferAttribute, BufferGeometry, InstancedMesh, InterleavedBuffer, InterleavedBufferAttribute, Material, Matrix4, Mesh, MeshStandardMaterial, MeshStandardNodeMaterial, NodeMaterial, Texture, type Object3D } from 'three/webgpu';
import { vec3, vec4 } from 'three/tsl';
import { describe, expect, it } from 'vitest';
import { columnsOf, lookKey, ownPlaces, shapeKey, solid, writtenKey, type Drawn } from '../src/land/render/same';

const box = (more: string[] = [], index = true) => {
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(9), 3)); g.setAttribute('normal', new BufferAttribute(new Float32Array(9), 3));
  for (const n of more) g.setAttribute(n, new BufferAttribute(new Float32Array(6), 2)); if (index) g.setIndex([0, 1, 2]); return g;
};
/** What three makes of one thing in one pass. */
const drawn = (object: Object3D, material: Material, more: Partial<Drawn> = {}): Drawn => ({
  object: object as Drawn['object'], material: material as Drawn['material'], geometry: (object as Mesh).geometry, context: { id: 5 }, clippingContextCacheKey: null, _sourceMaterial: null, initialCacheKey: 1, attributes: null, vertexBuffers: null,
  getDynamicCacheKey: () => (object.receiveShadow ? 1 : 0), getGeometryCacheKey: () => 'three', getAttributes() { return this.attributes!; }, ...more,
});
const look = (m: Material) => lookKey(m as Drawn['material']);

describe('what counts as the same look', () => {
  it('is not how metal or how rough it is, nor its color or name', () => { const a = new MeshStandardMaterial({ metalness: 0, color: 'red', name: 'a' }), b = new MeshStandardMaterial({ metalness: 1, roughness: 0.3, color: 'blue', name: 'b' }); expect(look(a)).toBe(look(b)); });
  it('is not whether three has to make a node material of it first', () => { expect(look(new MeshStandardMaterial())).toBe(look(new MeshStandardNodeMaterial())); });
  it('is a picture, a cut edge, both sides, colors in the shape', () => { const all = [{}, { map: new Texture() }, { normalMap: new Texture() }, { alphaTest: 0.5 }, { side: 2 as const }, { vertexColors: true }, { flatShading: true }].map((o) => look(new MeshStandardMaterial(o))); expect(new Set(all).size).toBe(all.length); });
  it('is any node of its own', () => { const a = new MeshStandardNodeMaterial(), b = new MeshStandardNodeMaterial(), c = new MeshStandardNodeMaterial(), red = vec3(1, 0, 0); a.colorNode = b.colorNode = red; c.colorNode = vec3(0, 1, 0); expect(look(a)).toBe(look(b)); expect(look(a)).not.toBe(look(c)); expect(look(a)).not.toBe(look(new MeshStandardNodeMaterial())); });
  it('is being part of the open land: that shader knows no rooms, and the propane tank in the fire hall got it', () => { const land = new MeshStandardNodeMaterial(), tank = new MeshStandardNodeMaterial(); expect(look(land)).toBe(look(tank)); land.userData.outdoors = true; expect(look(land)).not.toBe(look(tank)); });
  it('is no light on it', () => { const m = new MeshStandardNodeMaterial(); m.lights = false; expect(look(m)).not.toBe(look(new MeshStandardNodeMaterial())); });
});

describe('what counts as the same shape', () => {
  it('is not where its numbers lie in memory, nor an index', () => { const g = box([], false), a = new InterleavedBuffer(new Float32Array(24), 8); g.setAttribute('position', new InterleavedBufferAttribute(a, 3, 0)); g.setAttribute('normal', new InterleavedBufferAttribute(a, 3, 4)); expect(shapeKey(g)).toBe(shapeKey(box())); });
  it('is every list, and the kind of numbers in it', () => {
    const whole = box(), small = box(); whole.setAttribute('n', new BufferAttribute(new Uint8Array(4), 4)); small.setAttribute('n', new BufferAttribute(new Uint8Array(4), 4, true));
    expect(new Set([box(), box(['uv']), whole, small].map((g) => shapeKey(g))).size).toBe(4);
  });
});

describe('shadows', () => {
  const pass = Object.assign(new NodeMaterial(), { isShadowPassMaterial: true }), shadow = (m: Material, g = box(['uv']), object: Mesh = new Mesh(g, m)) => writtenKey(drawn(object, pass, { _sourceMaterial: m as Drawn['material'] }));
  it('of solid things are all the same, whatever is painted on them', () => { const lit = new Mesh(box(['uv', 'color']), new MeshStandardMaterial({ map: new Texture(), side: 2 })); lit.receiveShadow = true; expect(shadow(lit.material as Material, undefined, lit)).toBe(shadow(new MeshStandardNodeMaterial(), box())); });
  it('of leaves depend on the picture', () => { expect(solid(new MeshStandardMaterial({ alphaTest: 0.5 }) as never)).toBe(false); expect(solid(new MeshStandardMaterial({ transparent: true }) as never)).toBe(false); expect(solid(Object.assign(new MeshStandardNodeMaterial(), { maskNode: vec4(1) }) as never)).toBe(false); });
  it('of copies are not those of one thing', () => { const m = new MeshStandardMaterial(); expect(shadow(m, undefined, new InstancedMesh(box(), m, 3))).not.toBe(shadow(m)); });
});

describe('copies', () => {
  const m = new MeshStandardMaterial(), few = new InstancedMesh(box(), m, 2), many = new InstancedMesh(box(), m, 900);
  it('use one shader, however many there are', () => { expect(writtenKey(drawn(few, m))).toBe(writtenKey(drawn(many, m))); });
  it('with colors of their own do not', () => { const a = new InstancedMesh(box(), m, 2); a.setColorAt(0, new MeshStandardMaterial().color); expect(writtenKey(drawn(a, m))).not.toBe(writtenKey(drawn(few, m))); });
  it('stand in their own places, also with a shader written for others', () => {
    many.setMatrixAt(7, new Matrix4().setPosition(1, 2, 3)); columnsOf(few.instanceMatrix);
    const position = many.geometry.getAttribute('position'), written = [position, ...columnsOf(few.instanceMatrix)] as unknown as NonNullable<Drawn['attributes']>;
    const o = drawn(many, m, { getAttributes() { this.attributes = [...written]; return this.attributes; } }); ownPlaces(o);
    const lists = o.getAttributes() as unknown as InterleavedBufferAttribute[];
    expect(lists[0]).toBe(position); expect(lists.slice(1)).toEqual(columnsOf(many.instanceMatrix)); expect([lists[4].getX(7), lists[4].getY(7), lists[4].getZ(7)]).toEqual([1, 2, 3]);
    expect(o.vertexBuffers).toHaveLength(2); expect(o.getAttributes()).toBe(lists);
  });
  it('are sent again when one has moved', () => { const { data } = columnsOf(many.instanceMatrix)[0], was = data.version; many.instanceMatrix.needsUpdate = true; expect(data.version).toBe(was + 1); });
});
