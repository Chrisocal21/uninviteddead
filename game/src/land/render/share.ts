/**
 * Lets objects that look the same use the same shader, so the graphics chip builds each one once while the game loads.
 *
 * Why: for up to 1,024 copies of a thing, three r186 writes the list's own serial number and length into the shader
 * (`NodeBuffer_286553`, `array< mat4x4<f32>, 60 >`), so every pile, tray and rack needed its own. On the laptop that was
 * 560 vertex shaders where 106 were different, and most of a minute of loading. Told that no list fits, three feeds the
 * places in as vertex data instead, which has neither. Lists that stay (the bones of people and animals) are numbered from 0 in each shader.
 *
 * What it asks of the game: after moving a copy, set `instanceMatrix.needsUpdate = true`. Nothing else tells the chip.
 * Check `getUniformBufferLimit` and `getUniformFromNode` are still there on a three upgrade.
 */
export type Builder = { getUniformBufferLimit(): number; getUniformFromNode(node: unknown, type: string, stage: string, name?: string | null): { name: string } };

export function shareShaders(builder: Builder, of: { object?: { isInstancedMesh?: boolean } | null }): void {
  if (of.object?.isInstancedMesh) builder.getUniformBufferLimit = () => 0;
  const make = builder.getUniformFromNode, named = new Map<unknown, string>();
  if (!make) return;
  builder.getUniformFromNode = function (node, type, stage, name = null) {
    const made = make.call(this, node, type, stage, name);
    if (type !== 'buffer' || name) return made;
    if (!named.has(node)) named.set(node, `NodeBuffer_${named.size}`);
    made.name = named.get(node)!;
    return made;
  };
}
