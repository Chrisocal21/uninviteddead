/** The recipe book, the other half of the Crafting tab: what you know how to cook, what goes in, where to find the rest, and what it does for you. The rules are in `camp/recipes.ts`. */
import { mixOf, type Extra } from '../camp/mix';
import { PARTS, PART_NAMES, RECIPES, RECIPE_IDS, WITH, gather, goodsOf, goodsText, mayHave, needsWith, portions, type Recipe, type RecipeId } from '../camp/recipes';
import type { Thumbs } from '../hud/thumbs';
import { item, type ItemId, type Pack } from '../loot/loot';
import { keepsText } from '../loot/spoil';
import { again, make, press } from './pages';

export type CookNow = { pack: Pack; known: ReadonlySet<RecipeId>; /** The fire you stand at, in words, or null. */ fire: string | null; /** Is it a stove? */ stove: boolean; /** How many portions of this still find a place on it. */ room(id: RecipeId): number; /** What it takes besides and you do not have: a pan, a pot, a grate. Or ''. */ lacks(id: RecipeId): string; /** Back to the game, and it goes over the fire. Why not, or ''. */ cook(id: RecipeId, portions: number, extras: readonly Extra[]): string };
/** What of that you have for at least one portion. */
const onHand = (id: RecipeId, pack: Pack): Extra[] => mayHave(id).filter((e) => !gather(id, pack, 1, [e]).short[WITH[e]!.part]);
/** What goes in by itself. */
const byItself = (id: RecipeId, pack: Pack): Extra[] => onHand(id, pack).filter((e) => WITH[e]!.auto);
/** "70 food and 25 water". */
export const worth = (id: ItemId): string => { const { feeds, wets } = item(id); return [feeds && `${feeds} food`, wets && `${wets} water`].filter(Boolean).join(' and '); };

export function createCookPage(root: HTMLElement, thumbs: Thumbs, look: () => CookNow) {
  let at: RecipeId | null = null, many = 1, said = '', /** What you put in on top, once you have been asked. */ chosen: { id: RecipeId; all: Extra[] } | null = null;
  const picture = (into: HTMLElement, of: ItemId | null, cls = '') => { const i = make('i', into, '', cls), css = of && thumbs.css(of); if (css) i.style.background = css; };
  const show = () => again(root, () => {
    const now = look(), { pack, known, fire, stove } = now, can = new Map(RECIPE_IDS.map((r) => [r, known.has(r) ? portions(r, pack, Math.max(1, now.room(r)), chosen?.id === r ? chosen.all : byItself(r, pack)) : 0])), ready = RECIPE_IDS.filter((r) => can.get(r));
    at ??= ready.at(-1) ?? RECIPE_IDS[0]; const id = at, r: Recipe = RECIPES[id], knows = known.has(id), could = onHand(id, pack), extras = chosen?.id === id ? chosen.all : byItself(id, pack), most = Math.max(1, can.get(id)!); many = Math.min(many, most);
    const page = make('div', root, '', 'handbook cook'), left = make('div', page, '', 'known'), right = make('div', page, '', 'one');
    const head = make('header', left); make('h2', head, 'Cooking'); make('p', head, `${ready.length} of ${known.size} you can cook with what you have`);
    for (const [title, where] of [['On the grate', 'grate'], ['In a pan', 'fire'], ['In a pot', 'pot']] as const) {
      const part = make('section', left), row = (make('h3', part, title), make('div', part, '', 'row'));
      for (const q of RECIPE_IDS) if (RECIPES[q].where === where) {
        const n = can.get(q)!, b = press(row, '', () => { at = q; many = 1; said = ''; show(); }); b.className = `tile${n ? ' ready' : ''}${known.has(q) ? '' : ' unknown'}${q === id ? ' on' : ''}`; b.setAttribute('aria-pressed', String(q === id));
        picture(b, RECIPES[q].makes); make('span', b, known.has(q) ? RECIPES[q].name : 'Not found yet'); if (n) make('em', b, `Enough for ${n}`);
      }
    }
    picture(right, r.makes, `big${knows ? '' : ' unknown'}`); make('h2', right, knows ? r.name : 'A recipe you do not know');
    if (!knows) { make('p', right, 'People here wrote their recipes on cards: look in kitchens, in the cupboards and the fridge. The diner, the tavern, the bakery and the bookstore each have a book lying on the counter.'); return; }
    make('p', right, r.about);
    make('h3', right, 'It does'); const does = make('ul', right, '', 'good'); make('li', does, worth(r.makes) ? `Gives back ${worth(r.makes)}` : 'To cook with'); if (keepsText(r.makes)) make('li', does, keepsText(r.makes)); for (const good of goodsOf(r.makes, mixOf(extras))) make('li', does, goodsText([good]));
    const { short } = gather(id, pack, many, extras), list = (make('h3', right, many > 1 ? `It takes, for ${many}` : 'It takes'), make('ul', right));
    for (const [part, n] of needsWith(id, extras)) {
      const of = PARTS[part] as readonly ItemId[], need = n * many, miss = short[part] ?? 0, li = make('li', list, '', miss ? 'short' : 'ok'); picture(li, of.find((i) => pack.count(i)) ?? of[0]);
      const what = make('span', li, PART_NAMES[part].name); if (miss) make('small', what, PART_NAMES[part].from); make('b', li, `${need - miss} of ${need}`);
    }
    if (could.length || extras.length) { const row = make('div', right, '', 'many'); for (const e of mayHave(id)) if (could.includes(e) || extras.includes(e)) { const on = extras.includes(e), b = press(row, `${on ? 'With' : 'Without'} ${WITH[e]!.say}`, () => { chosen = { id, all: on ? extras.filter((x) => x !== e) : [...extras, e] }; many = 1; show(); }); b.setAttribute('aria-pressed', String(on)); b.classList.toggle('on', on); } }
    if (most > 1) { const row = make('div', right, '', 'many'); const less = press(row, 'Less', () => { many--; show(); }); less.disabled = many < 2; make('b', row, many === 1 ? 'One portion' : `${many} portions`); const more = press(row, 'More', () => { many++; show(); }); more.disabled = many >= most; }
    const why = !can.get(id) ? 'Something is missing' : !fire ? 'Stand at a fire to cook' : now.lacks(id) ? now.lacks(id) : !now.room(id) ? `There is no place left on the ${fire}` : null;
    const go = press(right, why ?? `Put it on the ${fire}`, () => { said = now.cook(id, many, extras); if (said) show(); }); go.className = 'go'; go.disabled = !!why;
    make('p', right, said || r.where === 'pot' ? (stove ? 'On a stove it only simmers, however long you are away.' : 'Over an open fire even a pot burns in the end.') : r.where === 'grate' ? 'Red is raw. Take it off when it is brown all over, and before it turns black.' : 'Over an open fire it burns if you leave it.', 'said').setAttribute('role', 'status');
  });
  return { show: () => { said = ''; many = 1; at = null; chosen = null; show(); } };
}

/** Two pages on one tab, with a button for each. */
export function createHalves(root: HTMLElement, all: { id: string; name: string; fill(into: HTMLElement): { show(): void } }[]) {
  const nav = make('nav', root, '', 'halves'), pages = all.map((a) => { const into = make('div', root), b = press(nav, a.name, () => turn(a.id)); return { ...a, into, b, page: a.fill(into) }; }); let at = all[0].id;
  const turn = (id: string) => { at = id; for (const p of pages) { const on = p.id === at; p.into.hidden = !on; p.b.classList.toggle('on', on); p.b.setAttribute('aria-pressed', String(on)); if (on) p.page.show(); } };
  return { /** Which of them the tab opens with. */ want(id: string) { at = id; }, show: () => turn(at) };
}
