/** The page "Try things out" in the mod menu: every row with its choices, how loud, and what was picked. */
import { again, make, press } from '../menu/pages';
import { asText, loudOf, wayOf, type State } from './picks';
import { GROUPS, choiceOf, nameOf, waysOf, type Row, type RowId } from './rows';

export type Doing = { state: State; /** Switches it on, and plays it. */ play(id: RowId, way: string): void; loud(id: RowId, k: number): void; pin(id: RowId | null): void; pick(id: RowId, way: string | null, why?: string): void; clear(): void; /** What the rain costs, in words. */ cost(): string; said(): string };
export function createTryPage(root: HTMLElement, o: Doing) {
  let at = 0, copied = '', timer = 0;
  const row = (r: Row) => {
    const { state } = o, box = make('section', root, '', 'try'), way = wayOf(state, r.id), p = state.picked[r.id], c = choiceOf(r, way);
    make('h3', box, r.name); make('p', box, r.about, 'more');
    const ways = make('div', box, '', 'acts'); ways.setAttribute('role', 'group'); ways.setAttribute('aria-label', r.name);
    for (const w of waysOf(r)) { const b = press(ways, nameOf(r, w), () => { o.play(r.id, w); show(); }); b.classList.toggle('on', w === way); b.setAttribute('aria-pressed', String(w === way)); }
    make('p', box, c ? `${c.about}. ${c.by}.` : r.choices.length ? '' : 'Nothing else to choose from yet. Say so if it bothers you.', 'about');
    const last = make('div', box, '', 'do');
    if (!['rainLook', 'rainGround', 'owl', 'birds'].includes(r.id)) { const l = make('label', last, 'How loud '), i = make('input', l); i.type = 'range'; i.min = '0'; i.max = '2'; i.step = '0.1'; i.value = String(loudOf(state, r.id)); i.disabled = way === 'now' || way === 'off'; i.addEventListener('input', () => o.loud(r.id, Number(i.value))); }
    const on = state.pin === r.id; const pin = press(last, on ? 'Pinned: [ and ] go through it' : 'Pin it', () => { o.pin(on ? null : r.id); show(); }); pin.classList.toggle('on', on);
    const use = press(last, p && p.way !== 'none' ? `Picked: ${nameOf(r, p.way)}` : 'Use this one', () => { o.pick(r.id, p?.way === way ? null : way); show(); }); use.classList.toggle('on', !!p && p.way === way);
    const none = press(last, 'None of these', () => { o.pick(r.id, p?.way === 'none' ? null : 'none'); show(); }); none.classList.toggle('on', p?.way === 'none');
    if (p?.way === 'none') { const l = make('label', last, 'Why? '), i = make('input', l); i.type = 'text'; i.maxLength = 200; i.value = p.why ?? ''; i.addEventListener('input', () => o.pick(r.id, 'none', i.value)); }
  };
  const show = () => again(root, () => {
    clearInterval(timer); make('p', root, 'Press one to try it. Pin a row, close the menu and walk: [ and ] go to the last and the next choice. Only you hear and see this, and it is not in your save.');
    const tabs = make('div', root, '', 'sorts'); GROUPS.forEach((g, i) => { const b = press(tabs, g.name, () => { at = i; show(); }); b.classList.toggle('on', i === at); });
    const note = make('p', root, o.said(), 'note'); note.setAttribute('role', 'status'); make('p', root, GROUPS[at].about, 'more');
    if (GROUPS[at].id === 'rain') { const c = make('p', root, o.cost(), 'cost'); timer = window.setInterval(() => { if (!c.isConnected || !c.offsetParent) return clearInterval(timer); c.textContent = o.cost(); }, 500); }
    for (const r of GROUPS[at].rows) row(r);
    const text = asText(o.state), end = make('div', root, '', 'acts');
    press(end, 'Copy my picks', () => { const t = asText(o.state); if (!t) { copied = 'Nothing picked yet'; show(); return; } navigator.clipboard.writeText(t).then(() => { copied = 'Copied. Paste it into the chat'; show(); }, () => { copied = 'This browser would not copy it. Select the text below'; show(); }); });
    press(end, 'Everything back to how the game has it', () => { o.clear(); copied = ''; show(); });
    if (copied) make('p', root, copied, 'note').setAttribute('role', 'status'); if (text) make('pre', root, text, 'picks');
  });
  return { show };
}
