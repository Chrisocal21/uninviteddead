/** Asks the browser about the computer, starts the game on the right graphics, and measures while you walk. What it decides is worked out in `rules.ts`. */
import { remember, stored, type Tier } from '../land';
import type { Pacing } from '../land';
import { Trial, browserOf, chipTier, judge, nextTime, older, realChip, refusal, sameChip, start, twoChips, wayOf, type Way } from './rules';

const PICKED = 'uninvited-dead:graphics', AUTO = 'uninvited-dead:auto', SAFE = 'uninvited-dead:safe';
/** The graphics chip's name, or '', and whether WebGL 2 really draws with one. */
function glChip(): { name: string; ok: boolean } {
  try {
    const gl = document.createElement('canvas').getContext('webgl2', { failIfMajorPerformanceCaveat: true }), ext = gl?.getExtension('WEBGL_debug_renderer_info'), name = gl ? String(gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER) ?? '') : '';
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
    return { name, ok: gl !== null && realChip(name) };
  } catch { return { name: '', ok: false }; }
}

/** `asked`, `safely` and `newly`: a setting, the older and the newer way of drawing from the address, which beat everything and are not kept. */
export async function createTuner(asked: string | null, safely = false, newly = false) {
  const ua = navigator.userAgent, points = navigator.maxTouchPoints, gl = glChip();
  const adapter = await navigator.gpu?.requestAdapter({ powerPreference: 'high-performance' }).catch(() => null) ?? null;
  const can = { gpu: !!navigator.gpu, chip: !!adapter, gl: gl.ok }, no = refusal(ua, points, can), named = sameChip(gl.name, adapter?.info.vendor ?? ''), /** A chip we know to be small. */ small = !newly && named !== '' && chipTier(named) === 'low', /** Compatibility mode. */ safe = stored<unknown>(SAFE, false) === true, way: Way = wayOf(can, (safe && !newly) || safely, small) ?? 'webgpu';
  const gpu = no ? '' : sameChip(gl.name, way === 'webgpu' ? adapter?.info.vendor ?? '' : ''), { cores, memory } = { cores: navigator.hardwareConcurrency, memory: (navigator as { deviceMemory?: number }).deviceMemory };
  const from = asked === 'low' || asked === 'medium' || asked === 'high' ? asked : null, on = start(from ?? stored<unknown>(PICKED, null), stored<unknown>(AUTO, null), { gpu, cores, memory, browser: browserOf(ua).name + (way === 'webgl2' ? ', the older way' : '') }), { tier } = on;
  let { auto } = on, trial = on.measure && !no ? new Trial() : null, pace: Pacing | null = null, choice: Tier | 'auto' = on.choice;
  const keep = (a: typeof auto) => { auto = a; remember(AUTO, a); };
  return {
    /** Why it cannot run here, or null. */
    no, tier, way, tip: [wayOf(can) === 'webgl2' ? older(ua) : '', twoChips(gpu, ua)].filter(Boolean).join(' '),
    /** Whether there is an older way to fall back on, and whether the player has asked for it. */
    spare: wayOf(can, false, small) === 'webgpu' && can.gl, safe,
    /** Compatibility mode, from the next time the game loads. */
    safely(on: boolean) { remember(SAFE, on); },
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
    /** The chip gave up: too much for it. On the lightest graphics it tries the older way next time. */
    lost() { if (tier === 'low' && way === 'webgpu' && can.gl) remember(SAFE, true); if (choice === 'auto' && auto.tier === tier) keep(judge(auto, 0)); },
  };
}
