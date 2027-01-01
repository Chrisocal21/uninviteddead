/// <reference lib="webworker" />
import type { Layout, ValleyData } from './types';
import { generateValley, type GenStage } from './generate';
import { loadReal } from './real';
import { transferables } from './transfer';

export type GenerateRequest = { id: number; layout: Layout; grid: number };
export type GenerateResponse = { id: number; progress?: { stage: GenStage; frac: number }; data?: ValleyData; error?: string };

const scope = self as unknown as DedicatedWorkerGlobalScope;

scope.onmessage = async ({ data: req }: MessageEvent<GenerateRequest>) => {
  try {
    const real = req.layout.real && (await loadReal(req.layout.real.base, req.layout.real.river, req.layout.size, req.layout.real.inner));
    const data = generateValley(req.layout, {
      grid: req.grid, real,
      onProgress: (stage, frac) => scope.postMessage({ id: req.id, progress: { stage, frac } } satisfies GenerateResponse),
    });
    scope.postMessage({ id: req.id, data } satisfies GenerateResponse, transferables(data));
  } catch (e) {
    scope.postMessage({ id: req.id, error: e instanceof Error ? e.message : String(e) } satisfies GenerateResponse);
  }
};
