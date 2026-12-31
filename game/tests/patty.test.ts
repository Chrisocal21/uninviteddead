/** What lies on the grate. The graphics card gets a program ready for each kind of it, and that takes seconds: once while loading, never in play. */
import type { Mesh, MeshStandardNodeMaterial, Node } from 'three/webgpu';
import { describe, expect, it } from 'vitest';
import { soup, swimming, type Bit } from '../src/camp/broth';
import { flatbread, onStick, patty } from '../src/camp/patty';

/** Every fixed number in the program of a material. Two with the same numbers in the same places share one program. */
const fixed = (m: MeshStandardNodeMaterial) => { const out: string[] = []; for (const n of [m.colorNode, m.normalNode, m.roughnessNode]) n?.traverse((q) => { const c = q as Node & { isConstNode?: boolean; value: unknown }; out.push(c.isConstNode ? JSON.stringify(c.value) : c.type); }); return out; };
describe('one program for all of a kind', () => {
  for (const [name, make] of [['patties', (n: number) => patty(0, 0, n)], ['skewers', (n: number) => onStick(0, 0, n)], ['flatbreads', (n: number) => flatbread(0, 0, n)]] as const) {
    it(`${name} on every place of the fire`, () => { const first = make(0).materials.map(fixed); expect(first[0].length).toBeGreaterThan(100); for (const n of [1, 5, 11]) expect(make(n).materials.map(fixed), `number ${n}`).toEqual(first); });
  }
  it('a patty in a pan shares it too, only without the marks of a grate', () => { expect(patty(0, 0, 0, false).materials.map(fixed)).toEqual(patty(0, 0, 0, true).materials.map(fixed)); });
  it('every soup, thick or clear, whatever its color', () => { const first = fixed(soup('#7a4a22').material); expect(first.length).toBeGreaterThan(100); expect(fixed(soup('#a8321c').material)).toEqual(first); expect(fixed(soup('#8c2f4a', true).material)).toEqual(first); });
  it('everything that swims in one, whatever its color', () => {
    const of = (color: string, is: Bit['is']) => fixed((swimming([{ n: 3, color, size: 0.012, is }], 4).children[0] as Mesh).material as MeshStandardNodeMaterial), first = of('#c9762a', 'cut');
    expect(first.length).toBeGreaterThan(10); for (const [color, is] of [['#4f6b2a', 'cut'], ['#d8c9a0', 'round'], ['#7a3a1e', 'slice']] as const) expect(of(color, is), color).toEqual(first);
  });
});
