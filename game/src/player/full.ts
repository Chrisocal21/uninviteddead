/** The game takes the whole screen on your first click, and Esc is only a key in the game. A browser never lets a page do it without a click, and Esc held down always leaves. */
type Locks = Navigator & { keyboard?: { lock?(keys: string[]): Promise<void>; unlock?(): void } };
/** `wanted`: the setting. However you got out of it (a click on another screen, the button at the top, Esc held down), the next click that goes into the game brings it back (Chris, Dec 30, 2026). In the menus you are left alone. */
export function createFull(wanted: () => boolean, page: HTMLElement = document.documentElement) {
  let mine = false, going = false, out = false;
  const go = async () => {
    if (going || document.fullscreenElement || !page.requestFullscreen) return; going = true;
    try { await page.requestFullscreen({ navigationUI: 'hide' }); mine = true; await (navigator as Locks).keyboard?.lock?.(['Escape']); } catch { /* not this time: the next click tries again */ } finally { going = false; }
  };
  document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && mine) { mine = false; (navigator as Locks).keyboard?.unlock?.(); out = true; } });
  // after the button's own work: that may take the mouse, which has to be asked for first
  window.addEventListener('click', (e) => { if (e.isTrusted && wanted() && !out) void go(); });
  return {
    /** The setting was changed, by a click. */
    set() { out = false; if (wanted()) void go(); else if (document.fullscreenElement) void document.exitFullscreen().catch(() => {}); },
    /** You are on your way into the game: the click for it may take the whole screen again. */
    again() { out = false; },
  };
}
