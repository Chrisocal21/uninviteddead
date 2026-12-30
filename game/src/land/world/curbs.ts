import { BufferAttribute, BufferGeometry, Mesh, MeshStandardNodeMaterial } from 'three/webgpu';
import { sampleHeight, type HeightGrid } from '../valley/generate/shape';
import type { Layout, Pt } from '../valley/types';
import { curbRise, sideAt, walkSections } from '../valley/walkway';

/** One static mesh for the formed concrete curb faces, independent of the terrain mesh resolution. */
export function createCurbs(g: HeightGrid, layout: Layout): Mesh {
  const positions: number[] = [], colors: number[] = [];
  type V = [number, number, number];
  const face = (a: V, b: V, c: V, d: V, tone: number, reverse: boolean) => {
    const quad = reverse ? [d, c, b, a] : [a, b, c, d];
    for (const k of [0, 1, 2, 0, 2, 3]) {
      positions.push(...quad[k]);
      colors.push(tone, tone * 0.98, tone * 0.94);
    }
  };
  const at = (p: Pt) => sampleHeight(g, p.x, p.z);
  for (const walk of layout.walks ?? []) {
    if (!walk.sidewalk || !walk.curbSide) continue;
    const sections = walkSections(walk.points);
    if (sections.length < 2) continue;
    const sign = walk.curbSide, edge = walk.half * sign, length = sections[sections.length - 1].s;
    const lots = (layout.lots ?? []).filter((o) => o.some((q) => sections.some(({ p }) => Math.abs(p.x - q.x) < 24 && Math.abs(p.z - q.z) < 24)));
    const crossSection = sections.map((section) => {
      const gutter = sideAt(section, edge), back = sideAt(section, edge - sign * 0.18);
      const street = at(sideAt(section, edge + sign * 0.45));
      const rise = curbRise(gutter, section.s, length, lots);
      const top = Math.max(at(gutter) + 0.016, at(back) + 0.016, street + rise);
      return { lower: [gutter.x, Math.min(at(gutter), street) - 0.04, gutter.z] as V,
        upper: [gutter.x, top, gutter.z] as V, inner: [back.x, top, back.z] as V };
    });
    for (let i = 1; i < crossSection.length; i++) {
      const a = crossSection[i - 1], b = crossSection[i];
      face(a.lower, b.lower, b.upper, a.upper, 0.20, sign === -1);
      face(a.upper, b.upper, b.inner, a.inner, 0.29, sign === -1);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3));
  geometry.setAttribute('color', new BufferAttribute(new Float32Array(colors), 3));
  geometry.computeVertexNormals();
  const mesh = new Mesh(geometry, new MeshStandardNodeMaterial({ vertexColors: true, roughness: 0.94 }));
  mesh.receiveShadow = true;
  mesh.name = 'concrete-curbs';
  return mesh;
}
