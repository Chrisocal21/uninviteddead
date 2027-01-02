/** Draws the trail of a hurt deer: a few small dark drops to each spot, no pools. The one you are to find next has a wet glint on it and nothing else. */
import { AdditiveBlending, BufferAttribute, BufferGeometry, CircleGeometry, Color, DoubleSide, InstancedMesh, Group, Matrix4, Mesh, MeshBasicNodeMaterial, MeshStandardNodeMaterial, Quaternion, SphereGeometry, Vector3, type Camera } from 'three/webgpu';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { DROPS, type Trail } from './trail';

/** Further off than this nobody could make one out (m), and after so many steps of yours it is looked up again (m). */
const SEEN = 45, AGAIN = 8, UP = new Vector3(0, 1, 0);
/** Where each drop of a spot lies, and how big it is (m). */
const SPOT: readonly [number, number, number][] = [[0, 0, 0.045], [0.06, 0.035, 0.022], [-0.055, 0.05, 0.027], [0.02, -0.075, 0.018], [-0.1, -0.03, 0.013], [0.12, -0.02, 0.011]];
/** Two thin rays across each other: how light sits on something wet. */
const star = () => { const g = new BufferGeometry(), a = 0.5, b = 0.035; g.setAttribute('position', new BufferAttribute(new Float32Array([-a, 0, 0, 0, -b, 0, 0, b, 0, a, 0, 0, 0, b, 0, 0, -b, 0, 0, a, 0, -b, 0, 0, b, 0, 0, 0, -a, 0, b, 0, 0, -b, 0, 0]), 3)); return g; };

export function createTrailView(trail: Trail, heightAt: (x: number, z: number) => number) {
  const object = new Group(), drop = mergeGeometries(SPOT.map(([x, z, r], i) => (i < 3 ? new SphereGeometry(r, 9, 5).scale(1, 0.1, 0.8).translate(x, 0.003, z) : new CircleGeometry(r, 8).rotateX(-Math.PI / 2).translate(x, 0.004, z))))!;
  const all = new InstancedMesh(drop, new MeshStandardNodeMaterial({ color: new Color('#3d0b09'), roughness: 0.34, metalness: 0, side: DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), DROPS); all.count = 0; all.frustumCulled = false; all.receiveShadow = true;
  const ray = new MeshBasicNodeMaterial({ color: new Color('#ffe2d6'), transparent: true, opacity: 0, blending: AdditiveBlending, depthWrite: false, side: DoubleSide, fog: false }), glint = new Mesh(star(), ray); glint.visible = false; glint.frustumCulled = false; object.add(all, glint); object.name = 'trail';
  const m = new Matrix4(), q = new Quaternion(), turn = new Quaternion(), n = new Vector3(), at = new Vector3(), size = new Vector3(); let drawn = -1, clock = 0; const from = { x: Infinity, z: Infinity };
  return {
    object,
    update(dt: number, camera: Camera) {
      const p = camera.position; clock += dt;
      if (trail.turns !== drawn || (trail.size && Math.hypot(p.x - from.x, p.z - from.z) > AGAIN)) {
        drawn = trail.turns; from.x = p.x; from.z = p.z; let k = 0;
        for (const d of trail.drops) { if (Math.hypot(d.x - p.x, d.z - p.z) > SEEN) continue; const e = 0.25, y = heightAt(d.x, d.z); n.set(heightAt(d.x - e, d.z) - heightAt(d.x + e, d.z), 2 * e, heightAt(d.x, d.z - e) - heightAt(d.x, d.z + e)).normalize(); q.setFromUnitVectors(UP, n).multiply(turn.setFromAxisAngle(UP, d.n * 2.4)); all.setMatrixAt(k++, m.compose(at.set(d.x, y + 0.012, d.z), q, size.setScalar(0.85 + ((d.n * 7) % 5) * 0.09))); }
        all.count = k; all.instanceMatrix.needsUpdate = true;
      }
      const next = trail.next; glint.visible = !!next; if (!next) return;
      const off = Math.hypot(next.x - p.x, next.z - p.z); glint.position.set(next.x, heightAt(next.x, next.z) + 0.05 + Math.min(0.12, off * 0.02), next.z); glint.quaternion.copy(camera.quaternion);
      glint.scale.setScalar((0.1 + off * 0.03) * (0.75 + 0.25 * Math.sin(clock * 3.1))); ray.opacity = trail.shine * (0.55 + 0.35 * Math.sin(clock * 3.1 + 0.6));
    },
  };
}
