/// <reference lib="webworker" />
/** A helper of the land's own helper: plants a share of it, so the planting takes a third of the time. */
import { plantShare, type Share } from './generate';
import type { TileData } from './types';

export type Planted = { tiles?: TileData[]; error?: string };
const scope = self as unknown as DedicatedWorkerGlobalScope;
scope.onmessage = ({ data }: MessageEvent<Share>) => {
  try {
    const tiles = plantShare(data);
    scope.postMessage({ tiles } satisfies Planted, tiles.flatMap((t) => [t.plants.kind.buffer, t.plants.variant.buffer, t.plants.data.buffer, t.trunks.buffer] as ArrayBuffer[]));
  } catch (e) { scope.postMessage({ error: e instanceof Error ? e.message : String(e) } satisfies Planted); }
};
