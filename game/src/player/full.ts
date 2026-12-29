/** The game takes the whole screen on your first click, and Esc is only a key in the game. A browser never lets a page do it without a click, and Esc held down always leaves. */
type Locks = Navigator & { keyboard?: { lock?(keys: string[]): Promise<void>; unlock?(): void } };
const LEFT = 'uninvited-dead:windowed';
/** `wanted`: the setting. Leaving by the button at the top of the screen counts until this tab is closed, or the setting is picked again. */
export function createFull(wanted: () => boolean, page: HTMLElement = document.documentElement) {
  const note = (yes: boolean) => { try { if (yes) sessionStorage.setItem(LEFT, '1'); else sessionStorage.removeItem(LEFT); } catch { /* private window */ } }, left = () => { try { return sessionStorage.getItem(LEFT) === '1'; } catch { return false; } };
  let mine = false, going = false;
  const go = async () => {
    if (going || document.fullscreenElement || !page.requestFullscreen) return; going = true;
    try { await page.requestFullscreen({ navigationUI: 'hide' }); mine = true; await (navigator as Locks).keyboard?.lock?.(['Escape']); } catch { /* not this time: the next click tries again */ } finally { going = false; }
  };
  document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && mine) { mine = false; (navigator as Locks).keyboard?.unlock?.(); if (wanted()) note(true); } });
  // after the button's own work: that may take the mouse, which has to be asked for first
  window.addEventListener('click', (e) => { if (e.isTrusted && wanted() && !left()) void go(); });
  return {
    /** The setting was changed, by a click. */
    set() { note(false); if (wanted()) void go(); else if (document.fullscreenElement) void document.exitFullscreen().catch(() => {}); },
  };
}
