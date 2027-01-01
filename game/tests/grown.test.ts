import { readFileSync, writeFileSync } from 'node:fs';
import { it } from 'vitest';
import { hash } from '../src/land/util/hash';
import { generateValley } from '../src/land/valley/generate';
import { loadReal } from '../src/land/valley/real';
import { tileDice, tilesOf } from '../src/land/valley/types';
import * as concrete from '../src/world/concrete';
globalThis.fetch = (async (u: string) => new Response(readFileSync(`public${u}`))) as unknown as typeof fetch;
const bytes = (a: ArrayBufferView) => { const b = new Uint8Array(a.buffer, a.byteOffset, a.byteLength); let h = 0x811c9dc5; for (let i = 0; i < b.length; i++) { h ^= b[i]; h = Math.imul(h, 0x01000193); } return (h >>> 0).toString(16).padStart(8, '0'); };
// For whoever changes the land: OUT=<file.json> (and RAW=<folder>) writes down every tile, plot and street, to lay beside the same list from before the change. Does nothing in an ordinary run.
it.skipIf(!process.env.OUT)('writes down what the land is made of', async () => {
  const a = concrete.AREA, l = a.layout, t0 = performance.now(), real = await loadReal(l.real!.base, l.real!.river, l.size, l.real!.inner), t1 = performance.now(), ms: Record<string, number> = { load: Math.round(t1 - t0) }; let s = t1;
  const d = generateValley(l, { real, onProgress: (st, f) => { if (f) ms[st] = Math.round(performance.now() - s); else s = performance.now(); } });
  const G = d.grid, M = d.water.mapGrid, cut = <T extends Float32Array | Uint8Array>(v: T, n: number, k: number, inset = 0): T => { const m = n === G ? 2049 : 1025, o = (n - m) / 2, w = m - 2 * inset, out = new (v.constructor as Float32ArrayConstructor)(w * w * k) as T; for (let j = 0; j < w; j++) out.set(v.subarray(((j + o + inset) * n + o + inset) * k, ((j + o + inset) * n + o + inset + w) * k), j * w * k); return out; };
  if (process.env.RAW) for (const [n, v, g, k] of [['height', d.height, G, 1], ['normals', d.normals, G, 4], ['biomes', d.biomes, M, 6], ['cover', d.cover, M, 1], ['firs', d.firs!, M, 1], ['level', d.water.level, M, 1], ['kind', d.water.kind, M, 1]] as const) { const c = cut(v as Float32Array, g, k); writeFileSync(`${process.env.RAW}/${n}.bin`, new Uint8Array(c.buffer)); }
  if (process.env.RAW) { const list = d.tiles.map((t) => [tileDice(l.size, t.tx), tileDice(l.size, t.tz), t.plants.kind.length, t.plants] as const).filter(([a, b]) => a >= 0 && b >= 0 && a < 25 && b < 25); writeFileSync(`${process.env.RAW}/tiles.bin`, new Uint8Array(Float32Array.from(list.flatMap(([a, b, n, p]) => [a, b, n, ...p.kind, ...p.data])).buffer)); }
  writeFileSync(process.env.OUT!, JSON.stringify({ ms, height: bytes(cut(d.height, G, 1)), plants: d.tiles.reduce((q, t) => q + t.plants.kind.length, 0), most: Math.max(...d.tiles.map((t) => t.plants.kind.length)), n: tilesOf(l.size),
    tiles: Object.fromEntries(d.tiles.map((t) => [`${tileDice(l.size, t.tx)},${tileDice(l.size, t.tz)}`, `${t.plants.kind.length} ${bytes(t.plants.kind)} ${bytes(t.plants.variant)} ${bytes(t.plants.data)}`])),
    layout: Object.fromEntries(Object.entries(l).map(([k, v]) => [k, hash(v)])), plots: hash(a.plots), plotCount: a.plots.length, bridges: hash(a.bridges), open: hash(a.open), kit: hash(a.kit), years: hash(a.years), trades: hash([...a.trades]),
    clutter: Object.fromEntries(Object.entries(a.clutter).map(([k, v]) => [k, hash(v instanceof Map ? [...v] : v instanceof Set ? [...v] : v)])) }, null, 1));
}, 600_000);
