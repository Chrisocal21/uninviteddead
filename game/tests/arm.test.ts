import { existsSync, statSync } from 'node:fs';
import { MeshStandardMaterial, SkinnedMesh, Vector3 } from 'three/webgpu';
import { describe, expect, it } from 'vitest';
import { FORE, OPENING, UPPER, createArm } from '../src/gun/arm';

const arm = () => createArm('test arm', 1, new MeshStandardMaterial(), new MeshStandardMaterial());
const sleeveOf = (a: ReturnType<typeof arm>) => a.object.children.find((o): o is SkinnedMesh => o instanceof SkinnedMesh)!;
/** The middle of the ring of cloth nearest this far along the sleeve, once the arm is posed. */
function middle(mesh: SkinnedMesh, z: number) {
  const p = mesh.geometry.getAttribute('position'), near = [...Array(p.count).keys()].map((i) => Math.abs(p.getZ(i) - z)), best = Math.min(...near), out = new Vector3(), v = new Vector3(); let n = 0;
  near.forEach((d, i) => { if (d < best + 1e-6) { mesh.getVertexPosition(i, v); out.add(v); n++; } }); return out.divideScalar(n);
}

describe('the arm in your own view', () => {
  it('is one piece, every bit of it held by its bones', () => {
    const w = sleeveOf(arm()).geometry.getAttribute('skinWeight');
    for (let i = 0; i < w.count; i++) expect(w.getX(i) + w.getY(i) + w.getZ(i) + w.getW(i)).toBeCloseTo(1, 4);
  });
  it('runs from the wrist over the elbow to the shoulder, however far it is bent', () => {
    const a = arm(), wrist = new Vector3(0.1, -0.15, -0.4), way = new Vector3(0.3, -0.5, 0.8).normalize();
    for (const up of [new Vector3(0, 0.2, 1), new Vector3(0, 1, 0.2)]) {
      const elbow = wrist.clone().addScaledVector(way, FORE), shoulder = elbow.clone().addScaledVector(up.normalize(), UPPER);
      a.pose(wrist, elbow, shoulder, new Vector3(-0.7, 0.7, 0)); a.object.updateMatrixWorld(true); const mesh = sleeveOf(a); mesh.skeleton.update();
      expect(middle(mesh, OPENING).distanceTo(wrist.clone().addScaledVector(way, OPENING))).toBeLessThan(0.006);
      expect(middle(mesh, FORE).distanceTo(elbow)).toBeLessThan(0.012);
      expect(middle(mesh, FORE + UPPER).distanceTo(shoulder)).toBeLessThan(0.012);
    }
  });
  it('has its glove pictures, and they stay small', () => {
    const files = ['color', 'bumps', 'shine'].map((n) => `public/assets/hands/glove_${n}.webp`); for (const f of files) expect(existsSync(f)).toBe(true);
    expect(files.reduce((s, f) => s + statSync(f).size, 0)).toBeLessThan(400_000);
  });
});
