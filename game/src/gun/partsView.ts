/** The parts for your weapons, as things to look at. */
import { BoxGeometry, Group, Mesh, MeshStandardMaterial, type Object3D } from 'three/webgpu';
import type { ModId } from './parts';

export function loosePart(_id: ModId): Object3D { const g = new Group(); g.add(new Mesh(new BoxGeometry(0.05, 0.05, 0.05), new MeshStandardMaterial({ color: '#555' }))); return g; }
