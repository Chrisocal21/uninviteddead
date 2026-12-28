/** Draws the loading bar. It glides by a CSS transition, which keeps moving while the page is too busy to run anything else. */
import { remember, stored } from './land';
import { AGAIN, FIRST, Progress, STEPS, readTimes, type Step, type Times } from './loading';

export function createLoadingBar(bar: HTMLElement, say: HTMLElement, tier: string) {
  const key = `uninvited-dead:load-times:${tier}`, before = stored<unknown>(key, null), known = readTimes(before), progress = new Progress(known ?? (before ? AGAIN : FIRST));
  const fill = bar.firstElementChild as HTMLElement, spent = Object.fromEntries(Object.keys(STEPS).map((s) => [s, 0])) as Times;
  let now: Step | null = null, since = 0, shown = -1;
  const clock = () => { const t = performance.now() / 1000; if (now) spent[now] += t - since; since = t; };
  return {
    /** A step begins, or this much of it is done. */
    at(step: Step, frac = 0) {
      const go = progress.at(step, frac);
      if (!go) return;
      const percent = Math.floor(go.from * 100);
      if (step === now && percent === shown) return;
      if (step !== now) { clock(); now = step; performance.mark(`load ${step}`); say.textContent = `${STEPS[step]}...`; }
      shown = percent;
      bar.setAttribute('aria-valuenow', String(percent));
      fill.style.transition = `transform ${go.seconds.toFixed(2)}s linear`;
      fill.style.transform = `scaleX(${go.to.toFixed(4)})`;
    },
    done() {
      clock(); now = null; say.textContent = '';
      bar.setAttribute('aria-valuenow', '100');
      fill.style.transition = 'transform 0.2s linear';
      fill.style.transform = 'scaleX(1)';
      bar.classList.add('done');
      // a visit that made the land says nothing about the next, which will not
      remember(key, spent.shape + spent.erode + spent.scatter > 0 ? 'made' : spent);
      return spent;
    },
  };
}
