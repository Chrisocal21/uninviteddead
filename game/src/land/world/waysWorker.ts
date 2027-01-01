/// <reference lib="webworker" />
/** Paints the pictures of streets and paths beside the page (`waysPixels.ts`). */
import type { Layout } from '../valley/types';
import { roadPixels, walkPixels } from './waysPixels';

export type WaysPixels = { roads: Uint8Array<ArrayBuffer> | null; walks: Uint8Array<ArrayBuffer> | null };
const scope = self as unknown as DedicatedWorkerGlobalScope;
scope.onmessage = ({ data }: MessageEvent<Layout>) => {
  try { const p: WaysPixels = { roads: roadPixels(data), walks: walkPixels(data) }; scope.postMessage(p, [p.roads, p.walks].flatMap((a) => (a ? [a.buffer] : []))); } catch (e) { scope.postMessage(e instanceof Error ? e.message : String(e)); }
};
