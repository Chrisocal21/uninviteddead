/**
 * A number that is the same for everything (wind, fog, sunlight, the light in rooms) is sent to the graphics chip once a pass, not once for each thing.
 *
 * Why: three keeps a plain number in the buffer of the thing it is drawn with. So each of the 870 draws of a frame sent the same wind and fog
 * again, in the four shadow maps too: about 2,300 small uploads a frame while walking.
 * A number that some node sets for each thing (its place, its material, where its picture lies) stays with the thing.
 * On a three upgrade: look at `NodeBuilder.getUniformFromNode` and `Bindings.updateSharedForRender` again.
 */
import { objectGroup, renderGroup } from 'three/tsl';

/** The parts of three's nodes this looks at. */
export type Bit = {
  updateType?: string; groupNode?: unknown; setGroup?(group: unknown): unknown;
  /** A reference: what it reads from (nothing: from the thing drawn, or its material). */ uniformType?: string | null; object?: unknown; node?: Bit | null;
  /** Something about the place of the thing drawn. */ uniformNode?: Bit;
  isTextureNode?: boolean; _matrixUniform?: Bit | null; _flipYUniform?: Bit | null;
};
export type GroupBuilder = { addNode(node: unknown): void; getUniformFromNode(node: Bit, type: string, stage: string, name?: string | null): unknown };

/** Whether `of` sets `value` again for each thing that is drawn. */
const setsPerThing = (of: Bit, value: Bit) => of.uniformNode === value || of._matrixUniform === value || of._flipYUniform === value || (of.node === value && !of.object);

/** Keeps the numbers that do not depend on the thing drawn in the group that is updated once a pass. */
export function once(builder: GroupBuilder, of: { object?: { morphTargetInfluences?: unknown } | null }): void {
  if (!of.object || of.object.morphTargetInfluences) return; // a calculation, or a shape whose own numbers are set where this cannot see it
  const owners: Bit[] = [], add = builder.addNode, make = builder.getUniformFromNode;
  builder.addNode = function (node) { const n = node as Bit; if (n.uniformNode || 'uniformType' in n || n.isTextureNode) owners.push(n); add.call(this, node); };
  builder.getUniformFromNode = function (node, type, stage, name = null) {
    if (node.groupNode === objectGroup && !node.isTextureNode && node.updateType !== 'object' && !owners.some((o) => setsPerThing(o, node))) { node.setGroup!(renderGroup); this.addNode(renderGroup); }
    return make.call(this, node, type, stage, name);
  };
}
