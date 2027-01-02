/** The settings and controls in the menu: every key and controller button, how a few of them work, and how fast the mouse and sticks turn you. Kept in this browser. */
import { remember, stored } from '../land';
import { ACTIONS, ALL, MODS, nameOf, rebind, refused, restore, standard, type Action, type Binds } from './keys';
import { DRIVING, ON_FOOT, padName, refusedPad, usualPad, type Pads_, type Set_ } from './pad';
import { WIDE, across, wideOf } from './wide';

const KEYS = 'uninvited-dead:keys', WAYS = 'uninvited-dead:controls', PAD = 'uninvited-dead:pad';
export type Ways = { /** How wide you see, from top to bottom (degrees, `wide.ts`). */ wide: number; mouse: number; aimMouse: number; crouch: 'press' | 'hold'; aim: 'press' | 'hold'; lean: 'press' | 'hold'; /** The sticks: how fast, and how much of the middle does nothing. */ stick: number; aimStick: number; dead: number; flip: 'on' | 'off'; help: 'on' | 'off'; shake: 'on' | 'off'; /** The game takes the whole screen. */ full: 'on' | 'off'; /** A bar that says how far the food on the fire is. Without it you watch the food. */ bar: 'on' | 'off'; /** Following a hurt animal: crouch by a spot, and the next one catches the light. */ blood: 'on' | 'off' };
const USUAL: Ways = { wide: WIDE.usual, mouse: 1, aimMouse: 0.7, crouch: 'press', aim: 'hold', lean: 'hold', stick: 1, aimStick: 1, dead: 0.14, flip: 'off', help: 'on', shake: 'on', full: 'on', bar: 'off', blood: 'on' };

/** `testing`: whoever plays has the mod menu, and its keys. */
export function createSettings(root: HTMLElement, controls: HTMLElement, testing = false) {
  const saved = stored<Partial<Ways>>(WAYS, {}), num = (v: unknown, usual: number) => (typeof v === 'number' && v >= 0.1 && v <= 3 ? v : usual), way = (v: unknown, usual: 'press' | 'hold') => (v === 'press' || v === 'hold' ? v : usual), yes = (v: unknown, usual: 'on' | 'off') => (v === 'on' || v === 'off' ? v : usual);
  const pads = stored<{ foot?: unknown; truck?: unknown } | null>(PAD, null), first = usualPad();
  const s = { binds: restore(stored<unknown>(KEYS, null)), ways: { wide: wideOf(saved.wide), mouse: num(saved.mouse, 1), aimMouse: num(saved.aimMouse, 0.7), crouch: way(saved.crouch, 'press'), aim: way(saved.aim, 'hold'), lean: way(saved.lean, 'hold'), stick: num(saved.stick, 1), aimStick: num(saved.aimStick, 1), dead: Math.min(0.4, num(saved.dead, 0.14)), flip: yes(saved.flip, 'off'), help: yes(saved.help, 'on'), shake: yes(saved.shake, 'on'), full: yes(saved.full, 'on'), bar: yes(saved.bar, 'off'), blood: yes(saved.blood, 'on') } as Ways,
    pad: { foot: restore<Set_>(pads?.foot, first.foot, refusedPad), truck: restore<Set_>(pads?.truck, first.truck, refusedPad) } as Pads_ };
  let sony = false, fullChanged = () => {}, toKeys = () => {};
  const make = <K extends keyof HTMLElementTagNameMap>(tag: K, text = '', into?: HTMLElement) => { const e = document.createElement(tag); e.textContent = text; into?.append(e); return e; };
  type Where = 'keys' | 'foot' | 'truck';
  let asking: { where: Where; action: Action; slot: 0 | 1; button: HTMLButtonElement } | null = null;
  const bindsOf = (w: Where): Set_ => (w === 'keys' ? s.binds : s.pad[w]), named = (w: Where, code: string) => (w === 'keys' ? nameOf(code) : padName(code, sony));

  const top = root.querySelector<HTMLElement>('.ways')!;
  const fields: (() => void)[] = [];
  const slider = (key: 'wide' | 'mouse' | 'aimMouse' | 'stick' | 'aimStick' | 'dead', label: string, least = 0.1, most = 3, by = 0.05, said = (v: number) => `${Math.round(v * 100)}%`) => {
    const l = make('label', label, top), i = make('input', '', l), out = make('output', '', l);
    i.type = 'range'; i.min = String(least); i.max = String(most); i.step = String(by);
    const show = () => { i.value = String(s.ways[key]); out.textContent = said(s.ways[key]); };
    i.addEventListener('input', () => { s.ways[key] = Number(i.value); show(); remember(WAYS, s.ways); });
    fields.push(show);
  };
  const choice = (key: 'crouch' | 'aim' | 'lean' | 'flip' | 'help' | 'shake' | 'full' | 'bar' | 'blood', label: string, ways = [['hold', 'Hold the key'], ['press', 'Press once']]) => {
    const l = make('label', label, top), pick = make('select', '', l);
    for (const [v, t] of ways) { const o = make('option', t, pick); o.value = v; }
    pick.addEventListener('change', () => { (s.ways as Record<string, unknown>)[key] = pick.value; remember(WAYS, s.ways); if (key === 'full') fullChanged(); });
    fields.push(() => { pick.value = s.ways[key]; });
  };
  choice('full', 'Full screen', [['on', 'On'], ['off', 'Off']]);
  { const l = make('label', 'Keys and buttons', top), b = make('button', 'Change them', l); b.type = 'button'; b.addEventListener('click', () => toKeys()); }
  slider('wide', 'How wide you see', WIDE.least, WIDE.most, 1, (v) => `${across(v)}°`);
  slider('mouse', 'Mouse speed'); slider('aimMouse', 'Mouse speed while aiming');
  choice('crouch', 'Crouch'); choice('aim', 'Aim'); choice('lean', 'Lean');
  make('h3', 'Controller', top);
  slider('stick', 'Stick speed'); slider('aimStick', 'Stick speed while aiming'); slider('dead', 'Dead zone', 0.1, 0.4, 0.02);
  choice('flip', 'Stick up looks', [['off', 'Up'], ['on', 'Down']]); choice('help', 'Aim help', [['on', 'On'], ['off', 'Off']]); choice('shake', 'Vibration', [['on', 'On'], ['off', 'Off']]); choice('bar', 'Cooking bar', [['off', 'Off: watch the food'], ['on', 'On']]); choice('blood', 'Help with trails', [['on', 'On: crouch by a spot to see the next'], ['off', 'Off']]);
  make('p', 'Pick a key or button to change it, then press the new one. Backspace clears it, Esc leaves it as it was. On a controller, hold a button to use it held.', controls);
  const note = make('p', '', controls), reset = make('button', 'Put the keys back', controls), calm = make('button', 'Put these back', root);
  note.className = 'note'; note.setAttribute('role', 'status'); reset.type = calm.type = 'button';
  const buttons = new Map<string, HTMLButtonElement>();
  const tables: { where: Where; rows: Action[]; labels: (a: Action) => string }[] = [];
  const list = (where: Where, title: string, rows: Action[], labels: (a: Action) => string) => {
    const part = make('section', '', controls); part.className = `of-${where}`; make('h3', title, part); const table = make('div', '', part); table.className = 'keys'; tables.push({ where, rows, labels });
    for (const a of rows) {
    make('span', labels(a), table);
    for (const slot of [0, 1] as const) {
      const b = make('button', '', table); b.type = 'button'; buttons.set(where + a + slot, b);
      b.addEventListener('click', () => { if (performance.now() - ended < 250) return; stop(); asking = { where, action: a, slot, button: b }; b.textContent = where === 'keys' ? 'Press a key' : 'Press a button'; b.classList.add('asking'); note.textContent = ''; });
    }
    }
  };
  list('keys', 'Keyboard and mouse', ALL.filter((a) => testing || !MODS.includes(a)), (a) => ACTIONS[a][0]);
  make('p', 'These stay as they are: Esc opens the menu, Q and E go through its tabs, the numbers and arrows pick from a list, and Y or N answers a question.', controls.lastElementChild as HTMLElement);
  list('foot', 'Controller, on foot', Object.keys(ON_FOOT) as Action[], (a) => (ON_FOOT as Partial<Record<Action, readonly string[]>>)[a]![0]);
  make('p', 'The left stick walks and the right one looks. While you aim, the two shoulder buttons lean.', controls.lastElementChild as HTMLElement);
  list('truck', 'Controller, driving', Object.keys(DRIVING) as Action[], (a) => (DRIVING as Partial<Record<Action, readonly string[]>>)[a]![0]);
  make('p', 'The right trigger is the gas, the left one brakes and backs up, and the left stick steers.', controls.lastElementChild as HTMLElement);
  controls.append(reset); reset.className = 'reset';
  let ended = -1e9; // the click that was just taken as a key must not ask again
  const show = () => {
    for (const { where, rows, labels } of tables) for (const a of rows) for (const slot of [0, 1] as const) { const b = buttons.get(where + a + slot)!, c = bindsOf(where)[a]![slot], name = c ? named(where, c) : 'None'; b.textContent = name; b.classList.remove('asking'); b.classList.toggle('none', !c); b.setAttribute('aria-label', `${labels(a)}, ${slot ? 'second' : 'first'} ${where === 'keys' ? 'key' : 'button'}: ${name}`); }
    for (const f of fields) f();
  };
  const stop = () => { asking = null; show(); };
  const take = (code: string) => {
    if (!asking) return;
    const { where, action, slot } = asking, no = code && (where === 'keys' ? refused : refusedPad)(code), labels = tables.find((t) => t.where === where)!.labels;
    if (code === 'Escape') { stop(); return; }
    if (no) { note.textContent = no; return; }
    const r = rebind(bindsOf(where), action, slot, code);
    if (where === 'keys') { s.binds = r.binds as Binds; remember(KEYS, s.binds); } else { s.pad[where] = r.binds; remember(PAD, s.pad); } stop(); ended = performance.now();
    note.textContent = r.taken && (testing || !MODS.includes(r.taken)) ? `${named(where, code)} was "${labels(r.taken)}". ${r.binds[r.taken]!.some(Boolean) ? 'That still has its other one.' : 'That has nothing now.'}` : '';
  };
  const eat = (e: Event) => { e.preventDefault(); e.stopImmediatePropagation(); };
  window.addEventListener('keydown', (e) => { if (asking) { eat(e); if (e.code === 'Backspace') take(''); else if (asking.where === 'keys' || e.code === 'Escape') take(e.code); } }, true);
  window.addEventListener('mousedown', (e) => { if (asking) { eat(e); if (asking.where === 'keys') take(`Mouse${e.button}`); else { stop(); ended = performance.now(); } } }, true);
  window.addEventListener('contextmenu', (e) => { if (asking || performance.now() - ended < 500) e.preventDefault(); }, true);
  window.addEventListener('wheel', (e) => { if (asking?.where === 'keys' && e.deltaY) { eat(e); take(e.deltaY > 0 ? 'WheelDown' : 'WheelUp'); } }, { capture: true, passive: false });
  reset.addEventListener('click', () => { s.binds = standard(); s.pad = usualPad(); remember(KEYS, s.binds); remember(PAD, s.pad); note.textContent = 'Every key and button is back to how it came.'; show(); controls.parentElement!.scrollTop = 0; });
  calm.addEventListener('click', () => { s.ways = { ...USUAL }; remember(WAYS, s.ways); show(); });
  show();
  return Object.assign(s, {
    /** Told when full screen is picked or turned off. */
    onFull(f: () => void) { fullChanged = f; }, /** Told when you want to see the keys. */ onKeys(f: () => void) { toKeys = f; },
    /** What it says on this controller's buttons. */
    maker(is: boolean) { if (is !== sony) { sony = is; if (!asking) show(); } },
    /** Waiting for a new controller button, or for a new key. */
    wants: () => asking && (asking.where === 'keys' ? 'key' as const : 'button' as const),
    give: (code: string) => { if (code.startsWith('Menu')) stop(); else take(code); }, stop,
  }) as { readonly binds: Binds; readonly ways: Ways; readonly pad: Pads_; maker(is: boolean): void; wants(): 'key' | 'button' | null; give(code: string): void; stop(): void; onFull(f: () => void): void; onKeys(f: () => void): void };
}
