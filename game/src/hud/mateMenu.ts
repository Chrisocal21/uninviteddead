/** The small menu over the game when you talk to your companion: columns of switches, nothing to read. The game goes on behind it. What is in it, and what a press does, comes from outside (`friend/menu.ts`). */
import { at, first, jump, keep, step, type At, type Column, type Pick } from '../friend/menu';
import { iconOf } from './icons';

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, into: HTMLElement, cls = '', text = '') => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; into.append(e); return e; };
/** The columns, for the menu and for the page about them. Gives back every button, column by column. */
export function drawColumns(into: HTMLElement, cols: readonly Column[], does: (p: Pick) => void): HTMLButtonElement[][] {
  const box = el('div', into, 'cols');
  return cols.map((c, i) => {
    const col = el('div', box, `col ${c.id}`); col.setAttribute('role', 'group'); const h = el('h4', col, '', c.title); h.id = `${into.id || 'mate'}-${c.id}`; h.dataset.n = String(i + 1); col.setAttribute('aria-labelledby', h.id);
    return c.picks.map((p) => {
      const b = el('button', col, `pick${p.on ? ' on' : ''}${p.no ? ' off' : ''}`); b.type = 'button'; b.append(iconOf(p.icon)); el('span', b, '', p.label); if (p.tip) { const t = el('i', b); t.append(iconOf('idea')); b.setAttribute('aria-label', `${p.label}. Their idea`); }
      if (p.on !== undefined) b.setAttribute('aria-pressed', String(p.on)); if (p.no) { b.title = p.no; b.setAttribute('aria-disabled', 'true'); }
      b.addEventListener('click', () => does(p)); return b;
    });
  });
}

/** `health`: out of 100. `doing`: what they do now, in a few words. */
export type MenuNow = { name: string; doing: string; health: number; cols: Column[] };
/** `look`: how it is now. `act`: does it, and gives back what to say about it, or null when the menu is to go away. `keys`: what to press, for the line at the bottom. */
export function createMateMenu(root: HTMLElement, look: () => MenuNow, act: (p: Pick) => string | null, keys: () => string) {
  let on = false, now: MenuNow | null = null, where: At = { col: 0, row: 0 }, buttons: HTMLButtonElement[][] = [], said = '', was = '', line: HTMLElement | null = null;
  const lit = () => { buttons.forEach((c, i) => c.forEach((b, j) => b.classList.toggle('lit', i === where.col && j === where.row))); const p = now && at(now.cols, where), text = p?.no ?? (said || keys()); if (line) { line.textContent = text; line.classList.toggle('no', !!p?.no); line.classList.toggle('dim', !p?.no && !said); } };
  const draw = () => {
    now = look(); root.classList.toggle('pad', !!keys()); const is = JSON.stringify(now); if (is === was) return lit(); was = is; where = keep(now.cols, where); root.replaceChildren();
    const top = el('div', root, 'top'); el('strong', top, '', now.name); const life = el('div', top, `life${now.health < 40 ? ' low' : ''}`); life.setAttribute('role', 'img'); life.setAttribute('aria-label', `Health ${now.health}%`); el('b', life).style.width = `${now.health}%`; el('span', top, '', now.doing);
    buttons = drawColumns(root, now.cols, take); buttons.forEach((c, i) => c.forEach((b, j) => b.addEventListener('pointermove', () => { if (where.col === i && where.row === j) return; where = { col: i, row: j }; said = ''; lit(); })));
    line = el('p', root, 'line'); line.setAttribute('role', 'status'); lit();
  };
  const take = (p: Pick) => { if (p.no) { said = p.no; return lit(); } const got = act(p); if (got === null || !on) return; said = got; draw(); };
  return {
    get on() { return on; },
    show() { on = true; was = said = ''; now = look(); where = first(now.cols); root.hidden = false; draw(); },
    hide() { on = false; root.hidden = true; root.replaceChildren(); buttons = []; line = null; },
    /** Again if something changed: they are done with it, or got hurt. */
    update() { if (on) draw(); },
    /** An arrow, or a number for a column. */
    go(way: 'Up' | 'Down' | 'Left' | 'Right' | number) { if (!now) return; where = typeof way === 'number' ? jump(now.cols, where, way) : step(now.cols, where, way); said = ''; lit(); },
    /** Does what you are on. */
    take() { const p = now && at(now.cols, where); if (p) take(p); },
  };
}
export type MateMenu = ReturnType<typeof createMateMenu>;
