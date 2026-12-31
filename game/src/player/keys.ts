/** Which key does what, and changing it. Pure rules, no page. A key is its `KeyboardEvent.code`, or Mouse0 to Mouse4, WheelUp, WheelDown. */
export const ACTIONS = {
  forward: ['Walk forward', 'KeyW', 'ArrowUp'], back: ['Walk back', 'KeyS', 'ArrowDown'], left: ['Step left', 'KeyA', 'ArrowLeft'], right: ['Step right', 'KeyD', 'ArrowRight'],
  run: ['Run', 'ShiftLeft', 'ShiftRight'], jump: ['Jump, climb, hand brake', 'Space', ''], crouch: ['Crouch, see the truck from outside', 'KeyC', ''], crawl: ['Crawl', 'KeyZ', ''],
  call: ['Call your companion or have them wait. Hold for orders', 'KeyJ', ''],
  light: ['Flashlight, headlights', 'KeyF', ''],
  leanLeft: ['Lean left', 'KeyQ', ''], leanRight: ['Lean right, get out of the truck', 'KeyE', ''],
  fire: ['Fire, swing', 'Mouse0', ''], aim: ['Aim, block with a blade', 'Mouse2', ''], bash: ['Shove, kick while blocking, hit with a gun', 'KeyV', 'Mouse1'], reload: ['Reload, choose what to build', 'KeyR', ''],
  swap: ['Next weapon, turn what you build', 'WheelDown', 'WheelUp'], pistol: ['Pistol', 'Digit1', ''], shotgun: ['Shotgun or rifle', 'Digit2', ''], melee: ['Knife or axe', 'Digit3', ''], eat: ['Eat or drink', 'Digit4', ''], medicine: ['Use medicine', 'Digit5', ''],
  search: ['Search, gather, cook, drink, save, sleep, get in the truck', 'KeyG', ''], heal: ['Whatever you need most', 'KeyH', ''], pack: ['Open and close your pack', 'Tab', ''], drop: ['Drop what is in your hand, or what you point at in your pack', 'KeyL', ''], craft: ['Open and close crafting', 'KeyK', ''], make: ['Make, lay out, roll up a bedroll', 'KeyX', ''], build: ['Build with your hammer', 'KeyB', ''], double: ['Show your double', '', ''],
  behind: ['Look behind while you drive', '', ''], map: ['Open and close the map', 'KeyM', ''], phone: ['Take out your phone, put it away', 'KeyP', ''],
  travel: ['Go to the next place', 'KeyN', ''], later: ['Three hours later', 'KeyT', ''], speed: ['Speed test', 'F9', ''],
} as const;
export type Action = keyof typeof ACTIONS;
export type Binds = Record<Action, [string, string]>;
export const ALL = Object.keys(ACTIONS) as Action[];
/** Only for whoever has the mod menu: they do nothing for anybody else, and are not in the list of keys. */
export const MODS: readonly Action[] = ['travel', 'later'];
export const standard = () => Object.fromEntries(ALL.map((a) => [a, [ACTIONS[a][1], ACTIONS[a][2]]])) as Binds;

/** Why a key cannot be used, or null. */
export function refused(code: string): string | null {
  if (/^Control/.test(code)) return 'Ctrl with W closes the browser tab, so Ctrl cannot be used.';
  if (/^(Meta|OS)/.test(code)) return 'The Windows key belongs to Windows.';
  return code === 'Escape' || code === '' ? 'Esc opens the menu.' : null;
}
/** Put `code` on an action. Whatever had it before loses it, and is named. An empty code clears the slot. */
export function rebind<B extends Partial<Binds>>(binds: B, action: Action, slot: 0 | 1, code: string): { binds: B; taken: Action | null } {
  const next = structuredClone(binds) as Binds; let taken: Action | null = null;
  if (code) for (const a of Object.keys(next) as Action[]) for (const s of [0, 1] as const) if (next[a][s] === code) { next[a][s] = ''; if (a !== action) taken = a; }
  next[action][slot] = code;
  return { binds: next as unknown as B, taken };
}
export const actionOf = (binds: Binds, code: string) => ALL.find((a) => binds[a].includes(code)) ?? null;

/** What was saved, as far as it still makes sense, over how it comes. */
export function restore<B extends Partial<Binds> = Binds>(saved: unknown, from?: B, no: (code: string) => string | null = refused): B {
  const usual = from ?? standard(), binds = usual as Binds, ALL = Object.keys(usual) as Action[];
  let got = (saved && typeof saved === 'object' ? saved : null) as Record<string, unknown> | null; const seen = new Set<string>();
  if (!got) return usual as B;
  if (!got.build && String(got.double) === 'KeyB,') got = { ...got, double: null }; // B was for your double until you could build
  // the saved keys first, so a newer action's usual key cannot push one of them off
  for (const a of ALL) { const v = got[a]; if (Array.isArray(v)) binds[a] = [0, 1].map((s) => { const c = v[s]; if (typeof c !== 'string' || !c || no(c) || seen.has(c)) return ''; seen.add(c); return c; }) as [string, string]; }
  for (const a of ALL) if (!Array.isArray(got[a])) binds[a] = binds[a].map((c) => (seen.has(c) ? '' : c)) as [string, string];
  return usual as B;
}

const NAMES: Record<string, string> = {
  Mouse0: 'Click', Mouse1: 'Middle click', Mouse2: 'Right click', Mouse3: 'Mouse back', Mouse4: 'Mouse forward', WheelUp: 'Wheel up', WheelDown: 'Wheel down', ShiftLeft: 'Shift', ShiftRight: 'Right Shift', AltLeft: 'Alt', AltRight: 'Right Alt',
  ArrowUp: 'Up', ArrowDown: 'Down', ArrowLeft: 'Left', ArrowRight: 'Right', Backquote: '`', Minus: '-', Equal: '=', BracketLeft: '[', BracketRight: ']', Backslash: '\\', Semicolon: ';', Quote: "'", Comma: ',', Period: '.', Slash: '/', CapsLock: 'Caps Lock',
};
export const nameOf = (code: string) => NAMES[code] ?? code.replace(/^(Key|Digit)/, '').replace(/^Numpad/, 'Numpad ');
