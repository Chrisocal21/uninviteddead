import { bare, type Lit } from './daylight';
import type { Answer, Ask } from './daylightWorker';
import type { Inside } from './inside';

/** Works out the light of a building somewhere else. `done` gets null when that is not possible (any more). */
export type Helper = (s: Inside, done: (lit: Lit | null) => void) => void;

/** One that does it beside the game, so that it costs no frame anything. Null where a browser has no such thing. */
export function daylightHelper(): Helper | null {
  if (typeof Worker === 'undefined') return null;
  let worker: Worker | null, next = 1; const open = new Map<number, (lit: Lit | null) => void>();
  try { worker = new Worker(new URL('./daylightWorker.ts', import.meta.url), { type: 'module' }); } catch { return null; }
  const fail = () => { worker?.terminate(); worker = null; const all = [...open.values()]; open.clear(); for (const d of all) d(null); };
  worker.onmessage = ({ data }: MessageEvent<Answer>) => { const d = open.get(data.id); open.delete(data.id); d?.(data.lit); };
  worker.onerror = worker.onmessageerror = fail;
  return (s, done) => { if (!worker) return done(null); const id = next++; open.set(id, done); worker.postMessage({ id, room: bare(s) } satisfies Ask); };
}
