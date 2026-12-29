/** Asks the browser about the computer, starts the game on the right graphics, and measures while you walk. What it decides is worked out in `rules.ts`. */
import { remember, stored, type Tier } from '../land';
import type { Pacing } from '../land';
import { Trial, browserOf, judge, nextTime, refusal, sameChip, start, twoChips } from './rules';

const PICKED = 'uninvited-dead:graphics', AUTO = 'uninvited-dead:auto';
/** The graphics chip's name, or ''. */
function chipName(): string {
  try {
    const gl = document.createElement('canvas').getContext('webgl2'), ext = gl?.getExtension('WEBGL_debug_renderer_info'), name = gl ? String(gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER) ?? '') : '';
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
    return name;
  } catch { return ''; }
}

/** `asked`: a setting from the address, which beats everything and is not kept. */
export async function createTuner(asked: string | null) {
  const ua = navigator.userAgent, points = navigator.maxTouchPoints; let no = refusal(ua, points, !!navigator.gpu);
  const adapter = no ? null : await navigator.gpu.requestAdapter({ powerPreference: 'high-performance' }).catch(() => null);
  if (!no && !adapter) no = refusal(ua, points, true, false);
  const gpu = no ? '' : sameChip(chipName(), adapter?.info.vendor ?? ''), { cores, memory } = { cores: navigator.hardwareConcurrency, memory: (navigator as { deviceMemory?: number }).deviceMemory };
  const from = asked === 'low' || asked === 'medium' || asked === 'high' ? asked : null, on = start(from ?? stored<unknown>(PICKED, null), stored<unknown>(AUTO, null), { gpu, cores, memory, browser: browserOf(ua).name }), { tier } = on;
  let { auto } = on, trial = on.measure && !no ? new Trial() : null, pace: Pacing | null = null, choice: Tier | 'auto' = on.choice;
  const keep = (a: typeof auto) => { auto = a; remember(AUTO, a); };
  return {
    /** Why it cannot run here, or null. */
    no, tier, tip: twoChips(gpu, ua),
    chip: gpu || (adapter && [adapter.info.vendor, adapter.info.architecture, adapter.info.description].filter(Boolean).join(' ')) || 'unknown',
    get choice() { return choice; }, get auto() { return auto; }, get measuring() { return trial !== null; },
    /** The player picked one. The setting it would load with now. */
    pick(to: Tier | 'auto'): Tier { choice = to; remember(PICKED, to); if (to !== 'auto') { trial = null; pace?.measure(null); } return to === 'auto' ? auto.tier : to; },
    paced(p: Pacing) { pace = p; },
    /** Each frame. `walking`: on foot outdoors, with nothing in the way. */
    frame(dt: number, walking: boolean) {
      if (!trial || !pace) return;
      const t = trial;
      pace.measure(t.step(dt, walking && !document.hidden) ? (s, work) => { const fps = t.cost(s, work); if (fps !== null && trial === t) { trial = null; pace!.measure(null); keep(judge(auto, fps)); } } : null);
    },
    /** For the pause menu: what changes next time, if anything. */
    note: () => (choice === 'auto' ? nextTime(tier, auto.tier) : ''),
    /** The chip gave up: too much for it. */
    lost() { if (choice === 'auto' && auto.tier === tier) keep(judge(auto, 0)); },
  };
}
