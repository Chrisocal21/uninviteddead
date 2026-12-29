/** Draws the wires hanging under the steering column, over the view from the seat. What they do is in `wires.ts`. */
import { ENDS, PAIRS, WIRES, type Wire, type Wiring } from './wires';

const LEFT = 168, RIGHT = 312, W = 480, H = 236, leftY = (i: number) => 58 + i * 60, rightY = (i: number) => 30 + i * 44;
const wire = (d: string, { color, stripe }: Wire, dim: boolean) => `<g opacity="${dim ? 0.72 : 1}"><path d="${d}" stroke="#0009" stroke-width="13"/><path d="${d}" stroke="${color}" stroke-width="10"/>${stripe ? `<path d="${d}" stroke="${stripe}" stroke-width="3" stroke-dasharray="11 8"/>` : ''}</g>`;
/** The bare copper at an end. */
const bare = (x: number, y: number, way: number) => `<path d="M${x} ${y}h${way * 15}" stroke="#c98b52" stroke-width="5"/>`;
export function createWiresView(root: HTMLElement) {
  root.innerHTML = `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true"></svg><p class="which"></p><i><b></b></i><p class="how"></p>`;
  const [svg, which, , how] = [...root.children] as HTMLElement[], bar = root.querySelector('b')!; let drawn = '';
  return {
    /** Null: put away. */
    show(w: Wiring | null, words: string) {
      const now = w ? `${w.pick}|${w.joined}|${words}` : ''; if (root.hidden === !!w) root.hidden = !w;
      if (!w) { drawn = ''; return; }
      bar.style.transform = `scaleX(${w.k})`;
      if (now === drawn) return;
      drawn = now; how.textContent = words;
      const next = w.joined.length, bits: string[] = [];
      for (let i = 0; i < w.right.length; i++) if (!w.joined.includes(w.right[i])) { const on = i === w.pick && !w.cranking, x = on ? 238 : RIGHT, y = on ? leftY(next) : rightY(i); bits.push(wire(`M${W + 10} ${118 + (i - 2) * 12}C${W - 70} ${118 + (i - 2) * 12} ${x + 70} ${y} ${x} ${y}`, WIRES[w.right[i]], !on) + bare(x, y, -1)); }
      for (let i = 0; i < w.left.length; i++) {
        const y = leftY(i), from = `M-10 ${118 + (i - 1) * 12}C60 ${118 + (i - 1) * 12} 90 ${y} ${LEFT} ${y}`, done = i < next;
        bits.push(wire(done ? `${from}h60C${LEFT + 160} ${y} ${W - 80} ${118 + (i - 1) * 12} ${W + 10} ${118 + (i - 1) * 12}` : from, WIRES[w.left[i]], !done && i !== next));
        bits.push(done ? `<path d="M${LEFT} ${y}h34" stroke="#c98b52" stroke-width="12" stroke-dasharray="4 2"/>` : bare(LEFT, y, 1));
      }
      svg.innerHTML = bits.join('');
      which.textContent = !w.left.length ? 'Wired already' : w.cranking ? 'Touch the starter wires' : `${WIRES[w.left[next]].name} to ${WIRES[w.right[w.pick]].name.toLowerCase()}`;
      root.setAttribute('aria-label', `Hot-wiring, ${next} of ${PAIRS} joined, ${ENDS} loose ends`);
      svg.style.display = w.left.length ? '' : 'none';
    },
  };
}
