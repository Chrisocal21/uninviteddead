/// <reference lib="webworker" />
import { lightOf, type Bare, type Lit } from './daylight';

export type Ask = { id: number; room: Bare };
export type Answer = { id: number; lit: Lit };

const scope = self as unknown as DedicatedWorkerGlobalScope;
scope.onmessage = ({ data: { id, room } }: MessageEvent<Ask>) => {
  const lit = lightOf(room);
  scope.postMessage({ id, lit } satisfies Answer, [...lit.much, ...lit.fromX, ...lit.fromD, lit.shade, lit.takes.from, lit.takes.part].map((a) => a.buffer as ArrayBuffer));
};
