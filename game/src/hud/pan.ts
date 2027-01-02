/** What is over the fire next to you: its name, how it is coming along, and when it will burn. */
import { RECIPES, burnsAt, stageAt, type Dish, type Stage } from '../camp/recipes';

const WORDS: Record<Stage, string> = { raw: 'Raw', nearly: 'Nearly done', done: 'Done. Take it off', charred: 'It is burning', burnt: 'Burnt' };
const WATER: Record<Stage, string> = { ...WORDS, raw: 'Heating up', nearly: 'Nearly boiling', done: 'It has boiled. Fill your bottles' };
export function createPan(root: HTMLElement) {
  root.innerHTML = '<b></b><span></span><i><u></u><s></s></i>'; const [name, word, bar] = [...root.children] as HTMLElement[], good = bar.children[0] as HTMLElement, at = bar.children[1] as HTMLElement; let key = '';
  return {
    /** `lit`: the fire under it burns. */
    show(d: Dish | null, lit: boolean) {
      if (root.hidden !== !d) root.hidden = !d; if (!d) return;
      const r = RECIPES[d.id], end = burnsAt(d.id), stage = stageAt(d.id, d.secs), now = `${d.id} ${d.n} ${stage} ${lit}`;
      if (now !== key) { key = now; name.textContent = d.n > 1 ? `${r.name} x${d.n}` : r.name; word.textContent = lit || stage === 'done' ? (d.id === 'boiled' ? WATER : WORDS)[stage] : 'The fire is out'; root.dataset.stage = stage; good.style.left = `${100 / end}%`; good.style.right = `${(100 * (end - 1)) / 2 / end}%`; }
      at.style.width = `${Math.min(100, (100 * d.secs) / r.secs / end).toFixed(1)}%`;
    },
  };
}
