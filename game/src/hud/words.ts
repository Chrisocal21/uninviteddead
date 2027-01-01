/** The line at the bottom of the screen: what your key does first, and what else there is to know smaller under it. Pure rules, and the one place that writes it. */

/** The first sentence, and what comes after it. */
export function rows(text: string): { first: string; more: string } { const i = text.indexOf('. '); return i < 0 ? { first: text, more: '' } : { first: text.slice(0, i), more: text.slice(i + 2) }; }
/** Something else you can do there, but never a third thing in one line: then you find it when you look at that alone. */
export const also = (text: string, extra: string) => (!text || text.includes('. ') ? text : `${text}. ${extra}`);
/** When you wake up again: what you died of, and where your things are. */
export const wake = (end: string, bag: boolean) => [end, bag && 'Your bag is where you fell'].filter(Boolean).join('. ');

/** Is it something a key does here? All else only tells you something, and is written smaller. */
export const does = (text: string) => /^(hold )?(?!(you|too|it|nothing|nobody|there|something|somebody|this|that|one) )(\S+|(left|right|middle) \S+|d-pad \S+) to [a-z]/i.test(text);
/** Writes it. What it says stays readable as one text (`textContent`), also for a screen reader. */
export function put(e: HTMLElement, text: string) {
  if (e.textContent === text) return; if (e.id === 'hint') e.classList.toggle('told', !does(text)); const { first, more } = rows(text); if (!more) { e.textContent = text; return; }
  const bit = (tag: string, t: string) => { const b = document.createElement(tag); b.textContent = t; return b; }; e.replaceChildren(first, bit('i', '. '), bit('span', more));
}
