import { Euler, Mesh, MeshBasicMaterial, Vector3, type BufferAttribute } from 'three/webgpu';
import { describe, expect, it } from 'vitest';
import { boarded } from '../src/world/doorsView';
import { look } from '../src/world/fronts';
import { Kit } from '../src/world/kit';
import { createLeaves } from '../src/world/leaves';

const paint = look('door', 0.95), one = boarded(1.3, 2.1, 1, paint), glazed = (k: Kit) => { one(k); return [0.1, 1.2, 0.27, 1.9] as const; };
const made = () => { const l = createLeaves(new MeshBasicMaterial()); l.fill([one, glazed, one]); const [wood, glass] = l.object.children as Mesh[]; return { ...l, wood, glass }; };
const spots = (m: Mesh) => (m.geometry.getAttribute('position') as BufferAttribute).array as Float32Array, size = (() => { const k = new Kit(); one(k); return k.points; })();

describe('all doors in one drawing', () => {
  it('holds every door, and shows none before it is hung', () => {
    const { wood, glass } = made(); expect(wood.geometry.getAttribute('position').count).toBe(size * 3); expect(glass.geometry.getAttribute('position').count).toBe(4);
    for (let i = 1; i < size * 9; i += 3) expect(spots(wood)[i]).toBe(-500);
  });
  it('hangs one just as a door of its own would hang', () => {
    const { wood, put } = made(), k = new Kit(); one(k); const own = k.geometry().getAttribute('position'), nor = k.geometry().getAttribute('normal'), turn = new Euler(0, 0.7, -0.02, 'YXZ'), v = new Vector3(), got = wood.geometry.getAttribute('normal');
    put(1, 12, 26.5, -40, 0.7, -0.02);
    for (let i = 0; i < size; i++) {
      v.fromBufferAttribute(own, i).applyEuler(turn).add(new Vector3(12, 26.5, -40)); const p = (size + i) * 3; expect(spots(wood)[p]).toBeCloseTo(v.x, 4); expect(spots(wood)[p + 1]).toBeCloseTo(v.y, 4); expect(spots(wood)[p + 2]).toBeCloseTo(v.z, 4);
      v.fromBufferAttribute(nor, i).applyEuler(turn); expect(got.getX(size + i)).toBeCloseTo(v.x, 1); expect(got.getY(size + i)).toBeCloseTo(v.y, 1); expect(got.getZ(size + i)).toBeCloseTo(v.z, 1);
    }
  });
  it('writes only the one that moves, and its glass goes with it', () => {
    const { wood, glass, put, hide } = made(), a = wood.geometry.getAttribute('position') as BufferAttribute, g = glass.geometry.getAttribute('position') as BufferAttribute; a.clearUpdateRanges(); g.clearUpdateRanges();
    put(1, 5, 0, 5, 0); expect(a.updateRanges).toEqual([{ start: size * 3, count: size * 3 }]); expect(g.updateRanges.length).toBe(1); expect(spots(glass)[0]).toBeCloseTo(5.1); expect(spots(wood)[1]).toBe(-500);
    hide(1); expect(spots(glass)[1]).toBe(-500); expect(spots(wood)[size * 3 + 1]).toBe(-500);
  });
  it('can be told of other doors later', () => { const l = made(); l.fill([]); expect(l.wood.visible).toBe(false); l.fill([one]); expect(l.wood.visible).toBe(true); expect(l.glass.visible).toBe(false); l.put(0, 1, 2, 3, 0); expect(spots(l.wood)[1]).toBeGreaterThan(1); });
});
