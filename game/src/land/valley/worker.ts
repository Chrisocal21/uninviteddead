/// <reference lib="webworker" />
import type { Layout, TileData, ValleyData } from './types';
import { generateTogether, plantShare, type GenStage, type Share } from './generate';
import type { Planted } from './planter';
import { loadReal } from './real';
import { transferables } from './transfer';

export type GenerateRequest = { id: number; layout: Layout; grid: number };
export type GenerateResponse = { id: number; progress?: { stage: GenStage; frac: number }; data?: ValleyData; error?: string };

const scope = self as unknown as DedicatedWorkerGlobalScope;

/** Somebody else does this share. If they cannot, it is done here after all. */
const help = (share: Share) => new Promise<TileData[]>((done) => {
  let w: Worker | null = null; const here = (why: unknown) => { w?.terminate(); console.warn('planting here instead', why); done(plantShare(share)); };
  try {
    w = new Worker(new URL('./planter.ts', import.meta.url), { type: 'module' });
    w.onmessage = ({ data }: MessageEvent<Planted>) => { if (!data.tiles) return here(data.error); w!.terminate(); done(data.tiles); };
    w.onerror = (e) => here(e.message); w.onmessageerror = () => here('unreadable');
    w.postMessage(share);
  } catch (e) { here(e); }
});

scope.onmessage = async ({ data: req }: MessageEvent<GenerateRequest>) => {
  try {
    const real = req.layout.real && (await loadReal(req.layout.real.base, req.layout.real.river, req.layout.size, req.layout.real.inner, req.layout.real.filled));
    const data = await generateTogether(req.layout, {
      grid: req.grid, real,
      onProgress: (stage, frac) => scope.postMessage({ id: req.id, progress: { stage, frac } } satisfies GenerateResponse),
    }, help);
    scope.postMessage({ id: req.id, data } satisfies GenerateResponse, transferables(data));
  } catch (e) {
    scope.postMessage({ id: req.id, error: e instanceof Error ? e.message : String(e) } satisfies GenerateResponse);
  }
};
