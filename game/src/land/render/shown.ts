import type { Object3D, SkinnedMesh } from 'three/webgpu';

/**
 * Work out where everything that shows is, once a frame. three does this for every object in the scene, hidden or not, and
 * again for each shadow pass: with herds, tools and people mostly out of sight that was about 6 ms of a frame on the laptop.
 * A hidden object is skipped with all it holds, and is right again the first frame it shows, as nothing here is remembered.
 */
export function placeShown(o: Object3D) {
  if (!o.visible) return;
  if (o.matrixAutoUpdate) o.updateMatrix();
  if (o.matrixWorldAutoUpdate) {
    if (o.parent) o.matrixWorld.multiplyMatrices(o.parent.matrixWorld, o.matrix); else o.matrixWorld.copy(o.matrix);
    const skin = o as SkinnedMesh; // what three's own SkinnedMesh.updateMatrixWorld adds
    if (skin.isSkinnedMesh) skin.bindMatrixInverse.copy(skin.bindMode === 'attached' ? skin.matrixWorld : skin.bindMatrix).invert();
  }
  for (const c of o.children) placeShown(c);
}
