/**
 * The first time a page shows, the browser stops for up to half a second: it has to work out how to paint each kind of shadow, letter and picture on it. So each is shown once
 * while the game loads, too faint to see (`body.glimpse` in `style.css`).
 */
export type Page = { show(): void; hide(): void };
/** The next `n` frames, or a moment if the browser draws none, as in a tab behind another. */
const frames = (n: number) => new Promise<void>((done) => {
  const late = setTimeout(done, 700); let k = 0;
  const next = () => { if (k++ < n) requestAnimationFrame(next); else { clearTimeout(late); done(); } }; next();
});
export async function glimpse(pages: Page[]) {
  document.body.classList.add('glimpse');
  for (const p of pages) try { p.show(); await frames(3); } catch (e) { console.warn('a page could not be shown ahead of time', e); } finally { p.hide(); }
  document.body.classList.remove('glimpse');
}
