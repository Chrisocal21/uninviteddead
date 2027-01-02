import { execSync } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import { readFile, rename, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';

const version = () => {
  try { return execSync('git rev-parse --short HEAD', { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch { return 'unsaved'; }
};

/** The models that are in public/assets/food now. The pieces of meat (`camp/joints.ts`) are plain shapes until theirs is among them. */
const FOOD = fileURLToPath(new URL('./public/assets/food/', import.meta.url)), food = existsSync(FOOD) ? readdirSync(FOOD).filter((f) => f.endsWith('.glb')).map((f) => `food/${f.slice(0, -4)}`) : [];

/** For the tracing page (`trace.html`), while working on the game only: its aerial photo, and the one file it reads and writes. None of this is in the built game. */
const tracing = (): Plugin => {
  const files = {
    concrete: fileURLToPath(new URL('./src/world/traced.json', import.meta.url)),
    rockport: fileURLToPath(new URL('./src/world/rockport-traced.json', import.meta.url)),
  };
  const PHOTO = fileURLToPath(new URL('../tools/trace/photo/', import.meta.url));
  // saving must not reload the tracing page, or a game somebody is in the middle of: the game reads it the next time it loads
  return { name: 'tracing', apply: 'serve', handleHotUpdate: ({ file }) => (/\/src\/world\/(rockport-)?traced\.json$/.test(file) ? [] : undefined), configureServer(server) {
    server.middlewares.use('/trace-data', async (req, res) => {
      const end = (code: number, body: string | Buffer, type = 'text/plain') => { res.statusCode = code; res.setHeader('content-type', type); res.setHeader('cache-control', type === 'image/jpeg' ? 'max-age=3600' : 'no-store'); res.end(body); };
      try {
        const photo = /^\/photo\/(rockport\/)?([0-3]_[0-3]\.jpg)$/.exec(req.url ?? '');
        if (photo) {
          const data = await readFile(PHOTO + (photo[1] ?? '') + photo[2]).catch(() => null);
          return data ? end(200, data, 'image/jpeg') : end(404, 'Photo unavailable');
        }
        const town = req.url === '/file/rockport' ? 'rockport' : 'concrete', FILE = files[town];
        if (req.url !== '/file' && req.url !== '/file/rockport') return end(404, 'Not here');
        if (req.method === 'GET') return end(200, await readFile(FILE, 'utf8'), 'application/json');
        // only this page may write it, not some other site that is open in the browser
        if (req.method !== 'POST' || req.headers['content-type'] !== 'application/json' || req.headers.origin !== `http://${req.headers.host}` || !/^(localhost|127\.0\.0\.1):\d+$/.test(req.headers.host ?? '')) return end(403, 'Not allowed');
        let body = ''; for await (const c of req) { body += c; if (body.length > 4e6) return end(413, 'Too much'); }
        const { readTraced } = await server.ssrLoadModule('/src/world/traced.ts') as typeof import('./src/world/traced'), file = readTraced(JSON.parse(body)); if (!file) return end(400, 'That file does not make sense');
        await writeFile(`${FILE}.new`, `{"v":1,"buildings":[${file.buildings.map((b) => `\n${JSON.stringify(b)}`).join(',')}${file.buildings.length ? '\n' : ''}]}\n`); await rename(`${FILE}.new`, FILE); end(200, 'ok');
      } catch (e) { end(500, (e as Error).message); }
    });
  } };
};

export default defineConfig({
  plugins: [tracing()],
  server: { port: 3000, strictPort: true },
  preview: { port: 3000, strictPort: true },
  define: { __VERSION__: JSON.stringify(version()), __BUILT__: JSON.stringify(new Date().toISOString()), __FOOD__: JSON.stringify(food) },
  worker: { format: 'es' },
  build: { target: 'es2023', chunkSizeWarningLimit: 1500, rollupOptions: { input: { game: fileURLToPath(new URL('./index.html', import.meta.url)), /* the page at /gamewiki */ wiki: fileURLToPath(new URL('./gamewiki/index.html', import.meta.url)), /* the page at /gamewiki/roadmap */ roadmap: fileURLToPath(new URL('./gamewiki/roadmap/index.html', import.meta.url)) } } },
  test: { environment: 'node', include: ['tests/**/*.test.ts'], testTimeout: 60_000 },
});
