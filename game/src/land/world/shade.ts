/**
 * Things that only throw a shadow. The camera does not see their layers, the sun's shadow does: many small things can throw one shadow together that way, instead of
 * one drawing each for every layer of shadow. Layer `SHADE` counts from the nearest layer of shadow on, the next one from the second on, and so on.
 */
import { Mesh, MeshBasicNodeMaterial, type BufferGeometry } from 'three/webgpu';

export const SHADE = 6;
/** What each layer of shadow draws of them: bits, as three keeps layers. `c`: 0 is the nearest. */
export const shadesOf = (c: number) => { let m = 0; for (let i = 0; i <= c; i++) m |= 1 << (SHADE + i); return m; };

/** How far toward the sun of what it covers a layer of shadow still sees (m): the `lightMargin` in `sky.ts`. */
export const MARGIN = 200;
/** Where layer of shadow `c` of `n` ends (m from you) when all of them together reach `far`: half evenly spread and half ever longer, as three splits them. */
export const endOf = (c: number, n: number, far: number, near = 0.1) => (c >= n - 1 ? far : 0.5 * (near + (far - near) * ((c + 1) / n) + near * (far / near) ** ((c + 1) / n)));
/** The first layer of shadow that something at least `from` away can throw a shadow in, or null when none can. The corners of what you see are twice as far as its middle. */
export function firstFor(from: number, n: number, far: number): number | null { for (let c = 0; c < n; c++) if (from < endOf(c, n, far) * 2 + MARGIN) return c; return null; }

let dark: MeshBasicNodeMaterial | null = null;
/** A shadow with this shape. Only `position` and the index of it are read. */
export function shade(g: BufferGeometry, name: string): Mesh {
  if (!dark) { dark = new MeshBasicNodeMaterial(); dark.name = 'only a shadow'; }
  const m = new Mesh(g, dark); m.name = name; m.castShadow = true; m.layers.set(SHADE); return m;
}
