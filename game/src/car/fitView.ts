/** The vehicle menu: its slots down the side, and what the part you are trying does. What fits where is in `parts.ts`. */
import { ITEMS, pounds } from '../loot/loot';
import { PARTS, SLOTS, SLOT_NAMES, type Fitting } from './parts';

export function createFitView(root: HTMLElement) {
  root.innerHTML = '<h2>Vehicle parts</h2><ul></ul><p class="does"></p><p class="how"></p>';
  const [, list, does, how] = [...root.children] as HTMLElement[]; let drawn = '';
  const row = (label: string, name: string, on: boolean) => { const li = document.createElement('li'), a = document.createElement('span'), b = document.createElement('b'); a.textContent = label; b.textContent = name; if (on) li.className = 'on'; li.append(a, b); return li; };
  return {
    /** Null: put away. */
    show(m: Fitting | null, words: string) {
      if (root.hidden === !!m) root.hidden = !m;
      const now = m ? JSON.stringify([m.at, m.trying, m.rig.parts, words]) : ''; if (now === drawn) return;
      drawn = now; if (!m) return;
      list.replaceChildren(...SLOTS.map((s, i) => { const id = i === m.at ? m.trying : m.rig.parts[s]; return row(SLOT_NAMES[s], `${id ? ITEMS[id].name : 'Empty'}${i === m.at && m.changed ? ' (not fitted yet)' : ''}`, i === m.at); }));
      does.textContent = m.trying ? `${PARTS[m.trying].does} ${Math.round(pounds([{ id: m.trying, n: 1 }]))} lb.` : 'Nothing here.'; how.textContent = words;
    },
  };
}
