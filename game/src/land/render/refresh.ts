/**
 * Two ways to send the graphics chip less. Both are about three r186 going over everything on every draw, 870 times a frame, in the four shadow maps too.
 *  - `once`: a number that is the same for everything (wind, fog, sunlight, the light in rooms) is sent once a pass. three keeps a plain number in the
 *    buffer of the thing it is drawn with, and sent the same wind and fog about 2,300 times a frame while walking.
 *    A number that some node sets for each thing (its place, its material, where its picture lies) stays with the thing.
 *  - `Watch`: a thing is gone over when it moved, or when its material, its shape or one of its pictures changed, and otherwise just drawn.
 *    three can tell, but only tries for materials without nodes, and the light in rooms (`world/indoors.ts`) is a node in every material.
 *
 * What it asks of the game: after changing a picture or a list of numbers in place, set its `needsUpdate = true`. Nothing else tells the chip.
 * A shader with something in it that is not on the lists below is gone over on every draw, as before: slower, never wrong.
 * On a three upgrade: look at `NodeBuilder.getUniformFromNode`, `Bindings.updateSharedForRender` and `NodeMaterialObserver` again.
 */
import { NodeMaterial, NodeMaterialObserver, RenderObjectRefreshType, type NodeBuilder, type Texture } from 'three/webgpu';
import { isPlaces } from './same';
import { materialEnvIntensity, materialEnvRotation, modelNormalMatrix, modelWorldMatrixInverse, objectGroup, renderGroup } from 'three/tsl';

/** The parts of three's nodes this looks at. */
export type Bit = {
  updateType?: string; groupNode?: unknown; setGroup?(group: unknown): unknown;
  /** A reference: what it reads, and from what (nothing: from the thing drawn, or its material). */ uniformType?: string | null; property?: string; object?: unknown; node?: Bit | null;
  /** Something about the place of the thing drawn. */ scope?: string; uniformNode?: Bit;
  isTextureNode?: boolean; value?: unknown; _matrixUniform?: Bit | null; _flipYUniform?: Bit | null;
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

/** Set for each thing, but only from its place, or from what three's own check watches. */
const FROM_PLACE = new Set<unknown>([objectGroup, modelNormalMatrix, modelWorldMatrixInverse, materialEnvIntensity, materialEnvRotation]);
/** Whether `node` can only give a thing something new when `watched` (what three watches of a material), its place or a picture changed. */
export const told = (node: Bit, watched: readonly string[]): boolean => node.updateType !== 'object' || FROM_PLACE.has(node) || node.groupNode === renderGroup || node.isTextureNode === true
  || (node.uniformNode !== undefined && (node.constructor as { type?: string }).type === 'ModelNode' && node.scope !== 'viewPosition')
  || ('uniformType' in node && (!!node.object || watched.includes(node.property!)));

type Shown = { isSampledTexture?: boolean; textureNode: Bit; texture: Texture | null; version: number };
type Buffer = { array: unknown; data?: { array: unknown } };
type Group = { bindings: (Shown & { groupNode: { shared: boolean } })[] };
/** One thing in one pass, as three keeps it. */
export type Drawn = {
  object: { isInstancedMesh?: boolean; instanceMatrix?: { array: unknown }; instanceColor?: { array: unknown } | null };
  getNodeBuilderState(): { updateNodes: Bit[]; updateBeforeNodes: { updateBeforeType: string }[]; updateAfterNodes: { updateAfterType: string }[]; nodeAttributes: { node?: { attribute?: Buffer } | null }[] };
  getBindings(): Group[];
};
type Look = { shown: Shown; /** The picture it should show, or nothing when three watches that: its material says which. */ now: (() => unknown) | null; at: number };
/** Where a picture lies on the surface, as one number: three does not watch that. */
const lies = (t: Texture) => t.offset.x + 31 * t.offset.y + 961 * t.repeat.x + 29791 * t.repeat.y + 7 * t.rotation;

/** What a pass has to do once for a shader: the numbers all things share, and what is drawn before it (shadows). Shaders with the same of both have the same `Once`. */
type Once = { /** The pass it was last done for. */ pass: number };
const names = new WeakMap<object, number>(), onces = new Map<string, Once>();
let named = 0;
const nameOf = (o: object) => { let n = names.get(o); if (n === undefined) names.set(o, n = named++); return n; };
const onceOf = (parts: object[]): Once => { const key = parts.map(nameOf).join(), had = onces.get(key); if (had) return had; const made = { pass: -1 }; onces.set(key, made); return made; };

const { FULL, SHARED, NONE } = RenderObjectRefreshType;
type Asks = { needsRefresh(thing: Drawn, frame: { renderId: number }): number };

export class Watch extends NodeMaterialObserver {
  private once: Once | null = null;
  /** What gives a picture its value, if that is not its own node. */
  private from = new Map<unknown, Bit>();
  private looks = new WeakMap<Drawn, Look[]>();

  needsRefresh(thing: Drawn, frame: { renderId: number }): number {
    if (!this.once) this.meet(thing);
    let how = (NodeMaterialObserver.prototype as unknown as Asks).needsRefresh.call(this, thing, frame);
    if (how !== FULL && this.repainted(thing)) how = FULL;
    if (how === NONE) return NONE;
    const once = this.once!, done = once.pass === frame.renderId;
    once.pass = frame.renderId;
    return how === SHARED && done ? NONE : how;
  }

  /** Looks through its shader, once: can every way its things change be told? */
  private meet(thing: Drawn): void {
    const { updateNodes, updateBeforeNodes, updateAfterNodes, nodeAttributes } = thing.getNodeBuilderState(), { instanceMatrix, instanceColor, isInstancedMesh } = thing.object;
    for (const n of updateNodes) if ('uniformType' in n && n.node) this.from.set(n.node, n);
    this.hasNode = !(updateNodes.every((n) => told(n, this.refreshUniforms)) && !updateBeforeNodes.some((n) => n.updateBeforeType === 'object') && !updateAfterNodes.some((n) => n.updateAfterType === 'object')
      // places of copies: three watches an InstancedMesh's own. The shader may have been written for another group (`same.ts`)
      && nodeAttributes.every(({ node }) => { const list = node?.attribute; const from = list && (list.data ?? list).array; return !list || (!!isInstancedMesh && (from === instanceMatrix?.array || from === instanceColor?.array || isPlaces(from))); }));
    this.once = onceOf([...thing.getBindings().filter((g) => g.bindings[0]?.groupNode.shared), ...updateBeforeNodes]);
  }

  private look(thing: Drawn): Look[] {
    const looks = thing.getBindings().flatMap((g) => (g.bindings[0]?.groupNode.shared ? [] : g.bindings.filter((b) => b.isSampledTexture))).map((shown): Look => {
      const node = shown.textureNode, from = this.from.get(node), of = from?.object as Record<string, unknown> | undefined;
      return { shown, now: !from ? () => node.value : of ? () => of[from.property!] : null, at: shown.texture ? lies(shown.texture) : 0 };
    });
    this.looks.set(thing, looks);
    return looks;
  }
  /** Whether one of its pictures was painted over, swapped or moved since it was last gone over. three only watches the ones a plain material has. */
  private repainted(thing: Drawn): boolean {
    let changed = false;
    for (const l of this.looks.get(thing) ?? this.look(thing)) {
      const { texture, version } = l.shown;
      if (!texture) continue;
      if (version !== texture.version || (l.now && l.now() !== texture)) changed = true;
      const at = lies(texture);
      if (at !== l.at) { l.at = at; changed = true; }
    }
    return changed;
  }
}

/** From here on every material is watched this way. */
export function watchThings(): void {
  NodeMaterial.prototype.setupObserver = function (builder: NodeBuilder) { return new Watch(builder); };
}
