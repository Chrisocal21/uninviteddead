import { describe, expect, it } from 'vitest';
import { BoxGeometry, InstancedMesh, Mesh, MeshStandardNodeMaterial, RenderObjectRefreshType, Scene, Texture, type NodeBuilder } from 'three/webgpu';
import { materialColor, materialReference, modelNormalMatrix, modelWorldMatrix, objectGroup, reference, renderGroup, texture, uniform, uniformArray } from 'three/tsl';
import { columnsOf } from '../src/land/render/same';
import { Watch, once, told, type Bit, type Drawn, type GroupBuilder } from '../src/land/render/refresh';

const bit = (n: unknown) => n as Bit;
const { FULL, SHARED, NONE } = RenderObjectRefreshType;

describe('numbers that are the same for everything', () => {
  /** A builder that only remembers what it is asked. */
  const build = (object: object | null, ...nodes: Bit[]) => {
    const seen: unknown[] = [], b: GroupBuilder = { addNode: (n) => { seen.push(n); }, getUniformFromNode: (n) => n };
    once(b, { object } as Parameters<typeof once>[1]);
    for (const n of nodes) b.addNode(n);
    return { seen, ask: (n: Bit) => b.getUniformFromNode(n, 'float', 'vertex') };
  };
  it('are kept once a pass', () => {
    const wind = bit(uniform(1)), list = bit(uniformArray([1, 2, 3])), b = build({});
    b.ask(wind); b.ask(list);
    expect(wind.groupNode).toBe(renderGroup); expect(list.groupNode).toBe(renderGroup);
    expect(b.seen).toContain(renderGroup); // or nothing would count the passes
  });
  it('but not what belongs to one thing: its material, its place, its pictures', () => {
    const rough = bit(materialReference('roughness', 'float')), number = bit(uniform(1)), place = bit(modelWorldMatrix), picture = bit(texture(new Texture())), turned = bit(uniform(1)), own = bit((uniform(1) as unknown as { onObjectUpdate(f: () => number): unknown }).onObjectUpdate(() => 2));
    rough.node = number; picture._matrixUniform = turned;
    const b = build({}, rough, place, picture);
    for (const n of [number, place.uniformNode!, picture, turned, own]) { b.ask(n); expect(n.groupNode).toBe(objectGroup); }
  });
  it('and what a node reads from one fixed place is the same for everything', () => {
    const night = bit(reference('dark', 'float', { dark: 1 } as never)), number = bit(uniform(1)); night.node = number;
    build({}, night).ask(number);
    expect(number.groupNode).toBe(renderGroup);
  });
  it('shapes that bend into others and calculations are left alone', () => {
    for (const object of [{ morphTargetInfluences: [0] }, null]) { const n = bit(uniform(1)); build(object).ask(n); expect(n.groupNode).toBe(objectGroup); }
  });
});

it('knows which nodes can only bring news that is watched', () => {
  const watched = ['color', 'roughness'];
  expect(told(bit(uniform(1)), watched)).toBe(true);
  expect(told(bit(modelWorldMatrix), watched)).toBe(true); expect(told(bit(modelNormalMatrix), watched)).toBe(true);
  expect(told(bit(materialReference('roughness', 'float')), watched)).toBe(true);
  expect(told(bit(materialReference('userNumber', 'float')), watched)).toBe(false);
  expect(told(bit(reference('dark', 'float', { dark: 1 } as never)), watched)).toBe(true);
  expect(told(bit(reference('dark', 'float', null as never)), watched)).toBe(false); // read from each thing: three does not watch it
  expect(told(bit((uniform(1) as unknown as { onObjectUpdate(f: () => number): unknown }).onObjectUpdate(() => 2)), watched)).toBe(false);
});

describe('a thing is gone over again', () => {
  const setup = (updateNodes: Bit[] = [], attributes: { node?: { attribute?: { array: unknown } } }[] = [], before: object[] = [{ updateBeforeType: 'render' }], groups: object[] = [], make = (m: MeshStandardNodeMaterial): Mesh => new Mesh(new BoxGeometry(), m)) => {
    const material = new MeshStandardNodeMaterial(), picture = new Texture(), node = bit(texture(picture)), scene = new Scene(), frame = { renderId: 1, renderer: { getMRT: () => null } };
    const watch = new Watch({ material, context: { getAO: () => null }, object: {} } as unknown as NodeBuilder);
    const thing = () => {
      const object = make(material), shown = { isSampledTexture: true, textureNode: node, texture: picture, version: picture.version };
      return { object, geometry: object.geometry, material, scene, bundle: null, context: { width: 1, height: 1 }, lightsNode: { getBuiltinLights: () => [] }, shown,
        getNodeBuilderState: () => ({ updateNodes, updateBeforeNodes: before, updateAfterNodes: [], nodeAttributes: attributes }), getBindings: () => [...groups, { bindings: [Object.assign(shown, { groupNode: { shared: false } })] }] };
    };
    const ask = (t: ReturnType<typeof thing>, pass: number) => { frame.renderId = pass; return watch.needsRefresh(t as unknown as Drawn, frame); };
    return { material, picture, node, thing, ask };
  };
  it('the first time, then only once a pass for all of them', () => {
    const { thing, ask } = setup(), a = thing(), b = thing();
    expect([ask(a, 1), ask(b, 1)]).toEqual([FULL, FULL]);
    expect([ask(a, 2), ask(b, 2)]).toEqual([SHARED, NONE]);
    expect([ask(b, 3), ask(a, 3)]).toEqual([SHARED, NONE]);
  });
  it('what a pass needs once is done by the first of all shaders that need the same', () => {
    const shadows = { updateBeforeType: 'render' }, lit = { bindings: [{ groupNode: { shared: true } }] }, mirror = { updateBeforeType: 'render' };
    const a = setup([], [], [shadows], [lit]), b = setup([], [], [shadows], [lit]), c = setup([], [], [shadows, mirror], [lit]), [x, y, z] = [a.thing(), b.thing(), c.thing()];
    expect([a.ask(x, 11), b.ask(y, 11), c.ask(z, 11)]).toEqual([FULL, FULL, FULL]);
    for (const pass of [12, 13]) expect([a.ask(x, pass), b.ask(y, pass), c.ask(z, pass)]).toEqual([SHARED, NONE, SHARED]);
  });
  it('when it moved, or its material changed', () => {
    const { thing, ask, material } = setup(), a = thing(), b = thing(); ask(a, 1); ask(b, 1);
    b.object.position.x = 1; b.object.updateMatrixWorld();
    expect([ask(a, 2), ask(b, 2)]).toEqual([SHARED, FULL]);
    expect(ask(b, 3)).toBe(SHARED);
    material.roughness = 0.1;
    expect([ask(a, 4), ask(b, 4)]).toEqual([FULL, FULL]);
  });
  it('when a picture was painted over, swapped or moved', () => {
    const { thing, ask, picture, node } = setup(), a = thing(), b = thing(); for (const pass of [1, 2]) { ask(a, pass); ask(b, pass); }
    picture.needsUpdate = true;
    expect([ask(a, 3), ask(b, 3)]).toEqual([FULL, FULL]);
    a.shown.version = b.shown.version = picture.version; // what three does then
    expect([ask(a, 4), ask(b, 4)]).toEqual([SHARED, NONE]);
    picture.offset.x = 0.5;
    expect([ask(a, 5), ask(b, 5)]).toEqual([FULL, FULL]);
    expect([ask(a, 6), ask(b, 6)]).toEqual([SHARED, NONE]);
    node.value = new Texture();
    expect([ask(a, 7), ask(b, 7)]).toEqual([FULL, FULL]);
  });
  it('when the copies in it moved, also with a shader that was written for another group', () => {
    const copies = (m: MeshStandardNodeMaterial) => new InstancedMesh(new BoxGeometry(), m, 2), first = copies(new MeshStandardNodeMaterial()), [column] = columnsOf(first.instanceMatrix), reads = [{ node: { attribute: { array: column.data.array } } }];
    const { thing, ask } = setup([], reads, undefined, [], copies), a = thing(), b = thing(); ask(a, 1); ask(b, 1);
    expect([ask(a, 2), ask(b, 2)]).toEqual([SHARED, NONE]);
    (b.object as InstancedMesh).instanceMatrix.needsUpdate = true;
    expect([ask(a, 3), ask(b, 3)]).toEqual([SHARED, FULL]);
    expect([ask(a, 4), ask(b, 4)]).toEqual([SHARED, NONE]);
    const one = setup([], reads), c = one.thing(); // no copies: nobody watches that list
    expect([1, 2].map((p) => one.ask(c, p))).toEqual([FULL, FULL]);
  });
  it('always, when its shader has something in it that nobody watches', () => {
    const odd = setup([bit((uniform(1) as unknown as { onObjectUpdate(f: () => number): unknown }).onObjectUpdate(() => 2))]), a = odd.thing();
    expect([1, 2, 3].map((p) => odd.ask(a, p))).toEqual([FULL, FULL, FULL]);
    const dust = setup([], [{ node: { attribute: { array: new Float32Array(4) } } }]), d = dust.thing();
    expect([1, 2, 3].map((p) => dust.ask(d, p))).toEqual([FULL, FULL, FULL]);
    const plain = setup([bit(materialColor)]), p = plain.thing();
    expect([1, 2].map((n) => plain.ask(p, n))).toEqual([FULL, SHARED]);
  });
});
