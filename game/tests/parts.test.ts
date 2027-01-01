import { BoxGeometry, BufferGeometry, Mesh } from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { describe, expect, it } from 'vitest';
import { inPieces, stretch } from '../src/land/render/parts';
import { inPiecesOf } from '../src/land/plants/impostor';
import { GPU_STRIDE } from '../src/land/world/tiles';

const corners = (g: BufferGeometry, from = g.drawRange.start, n = g.drawRange.count) => Array.from({ length: Math.min(n, g.index!.count - from) }, (_, i) => { const c = g.index!.getX(from + i), p = g.getAttribute('position'); return [p.getX(c), p.getY(c), p.getZ(c)].join(); });

describe('a big shape in pieces of land', () => {
  const far = () => mergeGeometries([0, 700, 20, 1900].map((x) => new BoxGeometry(4, 4, 4).translate(x, 0, 0)))!;
  it('draws every corner exactly once, and keeps one copy of the numbers', () => {
    const g = far(), before = corners(g, 0, Infinity).sort(), mesh = inPieces(new Mesh(g), 500), all = [mesh, ...(mesh.children as Mesh[])];
    expect(all.length).toBeGreaterThan(2); expect(all.flatMap((m) => corners(m.geometry)).sort()).toEqual(before);
    for (const m of all) expect(m.geometry.getAttribute('position')).toBe(g.getAttribute('position'));
  });
  it('knows how big each piece is', () => { const g = far(), s = stretch(g, 36, 36).boundingSphere!; expect(s.center.x).toBeCloseTo(700); expect(s.radius).toBeCloseTo(Math.sqrt(12)); });
  it('loses no far tree', () => {
    const inst = new Float32Array(50 * GPU_STRIDE); for (let i = 0; i < 50; i++) { inst[i * GPU_STRIDE] = i * 130 - 3000; inst[i * GPU_STRIDE + 2] = i * 70; }
    const got = inPiecesOf(inst, 900); expect(got.length).toBeGreaterThan(3); expect(got.flatMap((p) => Array.from({ length: p.length / GPU_STRIDE }, (_, i) => p[i * GPU_STRIDE])).sort((a, b) => a - b)).toEqual(Array.from({ length: 50 }, (_, i) => i * 130 - 3000));
  });
});
