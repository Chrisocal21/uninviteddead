import { describe, expect, it } from 'vitest';
import { Texture } from 'three/webgpu';
import { materialReference, modelWorldMatrix, objectGroup, reference, renderGroup, texture, uniform, uniformArray } from 'three/tsl';
import { once, type Bit, type GroupBuilder } from '../src/land/render/refresh';

const bit = (n: unknown) => n as Bit;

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
