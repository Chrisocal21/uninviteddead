/** A short red mark on the side a hit came from. It stays on whoever did it while you turn. */
type At = { x: number; z: number };
/** How long one is there (s), and how many at once. */
const LASTS = 1.2, MOST = 4;
/** Where that is from where you look: 0 ahead, a quarter turn to the right, half a turn behind you, less than 0 to the left (radians). */
export function sideOf(you: At & { yaw: number }, from: At): number { const a = Math.atan2(from.x - you.x, you.z - from.z) + you.yaw; return Math.atan2(Math.sin(a), Math.cos(a)); }
/** `root`: the layer over the picture that they are drawn on. */
export function createHitMarks(root: HTMLElement) {
  const all = Array.from({ length: MOST }, () => { const e = document.createElement('i'); e.hidden = true; root.append(e); return { e, x: 0, z: 0, left: 0 }; });
  return {
    /** Something hit you from here. A second one from the same side only makes the first one last. */
    from(at: At) { const old = all.find((m) => m.left > 0 && Math.hypot(m.x - at.x, m.z - at.z) < 0.8) ?? all.reduce((a, b) => (b.left < a.left ? b : a)); Object.assign(old, { x: at.x, z: at.z, left: LASTS }); },
    clear() { for (const m of all) { m.left = 0; m.e.hidden = true; } },
    step(dt: number, you: At & { yaw: number }) { for (const m of all) { if (m.left <= 0) continue; m.left -= dt; m.e.hidden = m.left <= 0; if (m.left > 0) { m.e.style.transform = `rotate(${sideOf(you, m).toFixed(3)}rad)`; m.e.style.opacity = Math.min(1, (m.left / LASTS) * 1.8).toFixed(2); } } },
  };
}
