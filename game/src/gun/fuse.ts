/** Joins a gun's many small pieces into one mesh for each material, so a street full of players stays cheap to draw. */
import * as THREE from 'three/webgpu';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export function fuse(gun: THREE.Object3D): THREE.Group {
  const seen = (o: THREE.Object3D | null): boolean => !o || o === gun || (o.visible && seen(o.parent)); // a shell that is not there yet stays out of it
  const parts = new Map<THREE.Material, THREE.BufferGeometry[]>(), out = new THREE.Group(), home = new THREE.Matrix4();
  gun.updateMatrixWorld(true); home.copy(gun.matrixWorld).invert();
  gun.traverse((o) => {
    if (o.name.startsWith('mount ')) { const m = new THREE.Object3D(); m.name = o.name; m.applyMatrix4(new THREE.Matrix4().multiplyMatrices(home, o.matrixWorld)); out.add(m); return; } // parts still find their place on it
    if (!(o instanceof THREE.Mesh) || Array.isArray(o.material) || !seen(o)) return;
    const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); // one kind only, or they do not join
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    if (!g.attributes.normal) g.computeVertexNormals();
    g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(home, o.matrixWorld)); g.clearGroups();
    (parts.get(o.material) ?? parts.set(o.material, []).get(o.material)!).push(g);
  });
  for (const [material, all] of parts) { const g = mergeGeometries(all); if (g) out.add(new THREE.Mesh(g, material)); }
  return out;
}
