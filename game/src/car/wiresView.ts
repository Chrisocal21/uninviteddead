/** Round your hands at the wires: two half circles that fill as you tap, each with its button. */
import type { Wiring } from './wires';
export function createWiresView(root: HTMLElement) {
  const half = (side: string, sweep: number) => `<path class="track" d="M50 95A45 45 0 0 ${sweep} 50 5" pathLength="100"/><path class="${side}" d="M50 95A45 45 0 0 ${sweep} 50 5" pathLength="100"/>`;
  root.innerHTML = `<kbd></kbd><svg viewBox="0 0 100 100" aria-hidden="true">${half('left', 1)}${half('right', 0)}</svg><kbd></kbd>`;
  const keys = [...root.querySelectorAll('kbd')], arcs = [...root.querySelectorAll<SVGPathElement>('.left, .right')]; let at = '';
  return { /** Null: put away. */ show(w: Wiring | null, left = '', right = '') {
    root.hidden = !w || w.wired; if (!w || w.wired) return;
    for (const a of arcs) a.style.strokeDashoffset = String(100 - w.fill * 100);
    const now = `${left}|${right}|${w.last}`; if (now === at) return; at = now; keys[0].textContent = left; keys[1].textContent = right; root.setAttribute('aria-label', `Tap ${left} and ${right} in turn, fast`);
    keys[0].classList.toggle('next', w.last !== 'left'); keys[1].classList.toggle('next', w.last === 'left');
  } };
}
