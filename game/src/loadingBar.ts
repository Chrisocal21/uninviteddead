/** Draws the loading bar and its number. Both move as animations of the browser's own, which go on while the page is too busy to run anything else. */
import { remember, stored } from './land';
import { AGAIN, FIRST, LONG, Progress, STEPS, nextTimes, pace, readTimes, ticks, type Step, type Times } from './loading';

export function createLoadingBar(bar: HTMLElement, say: HTMLElement, tier: string, count: HTMLElement) {
  const key = `uninvited-dead:load-times:${tier}`, before = stored<unknown>(key, null), known = readTimes(before), progress = new Progress(known ?? (before ? AGAIN : FIRST));
  const fill = bar.firstElementChild as HTMLElement, spent = Object.fromEntries(Object.keys(STEPS).map((s) => [s, 0])) as Times, tape = document.createElement('i');
  tape.textContent = Array.from({ length: 101 }, (_, n) => `${n}%`).join('\n'); count.replaceChildren(tape);
  let now: Step | null = null, since = 0, /** The way it is on, and since when (s). */ way = { from: 0, to: 0, seconds: 1, at: 0 }, slow = 0;
  const time = () => performance.now() / 1000, clock = () => { const t = time(); if (now) spent[now] += t - since; since = t; };
  const here = () => way.from + (way.to - way.from) * pace(time() - way.at, way.seconds);
  const row = (n: number) => `translateY(${-n * (100 / 101)}%)`;
  /** On to there, from where it is. */
  const glide = (to: number, seconds: number) => {
    const from = Math.min(to, here()), end = seconds * 6, steps = 24; way = { from, to, seconds, at: time() };
    fill.animate(Array.from({ length: steps + 1 }, (_, i) => { const k = (i / steps) ** 2; return { offset: k, transform: `scaleX(${(from + (to - from) * pace(end * k, seconds)).toFixed(4)})` }; }), { duration: end * 1000, fill: 'forwards' });
    const all = ticks(from, to, seconds); tape.animate([...all.map((k) => ({ offset: Math.min(1, k.t / end), transform: row(k.n), easing: 'steps(1, end)' })), { offset: 1, transform: row(all[all.length - 1].n) }], { duration: end * 1000, fill: 'forwards' });
    bar.setAttribute('aria-valuenow', String(all[0].n));
  };
  return {
    /** A step begins, or this much of it is done. */
    at(step: Step, frac = 0) {
      const go = progress.at(step, frac); if (!go) return;
      if (step !== now) {
        clock(); now = step; performance.mark(`load ${step}`); say.textContent = `${STEPS[step]}...`;
        clearTimeout(slow); slow = window.setTimeout(() => { if (now === step) say.textContent = `${STEPS[step]}... This part takes a while the first time.`; }, LONG * 1000);
      } else if (frac < 1 && time() - way.at < 0.2) return; // often enough
      way = { ...way, from: Math.max(go.from, here()), to: Math.max(go.from, here()), at: time() }; // what is done is done: it is never behind that
      glide(Math.max(go.to, way.from), go.seconds);
    },
    done() {
      clock(); now = null; clearTimeout(slow); say.textContent = '';
      bar.setAttribute('aria-valuenow', '100'); fill.animate([{ transform: 'scaleX(1)' }], { duration: 1, fill: 'forwards' }); tape.animate([{ transform: row(100) }], { duration: 1, fill: 'forwards' });
      bar.classList.add('done'); remember(key, nextTimes(spent));
      return spent;
    },
  };
}
