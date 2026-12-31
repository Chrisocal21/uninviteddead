/** Plays what is switched on in "Try things out", through the same volume as the rest of the game. A recording is fetched when it is first pressed. */
import { createWeatherSound, type WeatherSound } from '../vendor/allweather/sound';
import { dull, loudness, type Here } from './mix';
import { choiceOf, rowOf, type Choice, type RowId } from './rows';

/** How loud at full: all recordings are levelled to -20 dBFS, so these are the only differences. */
const TRIM: Partial<Record<RowId, number>> = { wind: 0.16, woods: 0.16, river: 0.22, crickets: 0.1, rainSound: 0.34 };
/** What is made by code is quieter by itself: this brings it to the same -20 dBFS (measured Dec 31, 2026: steady rain -26.4, wind in gusts -26.6 at volume 0.7). */
const MADE = 2.05 * 0.7;
type Bed = { way: string; gain: GainNode; tone: BiquadFilterNode; source?: AudioBufferSourceNode; made?: WeatherSound; what?: 'rain' | 'wind'; dead: boolean; said: string };

/** `river`: where the river's sound goes in, so that it comes from the river. */
export function createBeds(ctx: AudioContext, out: AudioNode, base = `${import.meta.env.BASE_URL}assets/audio/`, river: AudioNode = out) {
  const beds = new Map<RowId, Bed>(), files = new Map<string, Promise<AudioBuffer>>();
  const load = (f: string) => { let p = files.get(f); if (!p) { p = fetch(`${base}${f}.ogg`).then((r) => { if (!r.ok) throw new Error(`${f}.ogg: ${r.status}`); return r.arrayBuffer(); }).then((b) => ctx.decodeAudioData(b)); p.catch(() => files.delete(f)); files.set(f, p); } return p; };
  const end = (id: RowId) => { const b = beds.get(id); if (!b) return; beds.delete(id); b.dead = true; b.gain.gain.setTargetAtTime(0, ctx.currentTime, 0.08); setTimeout(() => { try { b.source?.stop(); } catch { /* it never started */ } b.made?.dispose(); b.gain.disconnect(); b.tone.disconnect(); }, 600); };
  const begin = async (id: RowId, way: string, c: Choice, failed: (why: string) => void) => {
    const gain = ctx.createGain(), tone = ctx.createBiquadFilter(), b: Bed = { way, gain, tone, dead: false, said: '' }; gain.gain.value = 0; tone.type = 'lowpass'; tone.frequency.value = 18000; tone.connect(gain).connect(id === 'river' ? river : out); beds.set(id, b);
    try {
      if (c.file) { const data = await load(c.file); if (b.dead) return; const s = ctx.createBufferSource(); s.buffer = data; s.loop = true; s.connect(tone); s.start(0, Math.random() * data.duration); b.source = s; }
      else if (c.made) { const up = ctx.createGain(); up.gain.value = MADE; up.connect(tone); b.what = c.made; b.made = createWeatherSound(ctx, { seed: 1231, volume: 1, destination: up }); await b.made.play({ season: 'summer', ...(c.made === 'rain' ? { rain: 0.7 } : { wind: 0.5 }) }); if (b.dead) b.made.dispose(); }
    } catch (e) { console.warn('try out: no sound', e); if (!b.dead) { end(id); failed('That one would not play'); } }
  };
  return {
    /** Which way a row is on. Only what has a sound of its own is played here. */
    set(id: RowId, way: string, failed: (why: string) => void = () => {}) { const c = choiceOf(rowOf(id), way), had = beds.get(id); if (had?.way === way) return; end(id); if (c && (c.file || c.made)) void begin(id, way, c, failed); },
    /** `solo`: the one you just pressed in the menu. It plays as if you stood in the middle of it, and the rest steps back. `rain`: how hard it rains, or null when there is no rain to see. */
    update(here: Here, loud: (id: RowId) => number, solo: RowId | null, rain: number | null) {
      const at = loudness(here), t = ctx.currentTime;
      for (const [id, b] of beds) {
        const near = solo === id ? 1 : (at as Partial<Record<RowId, number>>)[id] ?? 0, k = id === 'rainSound' && rain !== null && solo !== id ? near * Math.sqrt(rain) : near, inside = here.inside && solo !== id;
        b.gain.gain.setTargetAtTime(k * (TRIM[id] ?? 0.15) * loud(id) * (solo && solo !== id ? 0.12 : 1), t, 0.25); b.tone.frequency.setTargetAtTime(b.what === 'rain' ? 18000 : dull(inside, id), t, 0.15); // the one made by code knows roofs by itself
        if (b.made?.playing) {
          const r2 = (v: number) => Math.round(v * 20) / 20, now = b.what === 'rain' ? { rain: r2(solo === id ? 0.7 : 0.35 + 0.65 * (rain ?? 0.6)), shelter: inside ? 1 : 0 } : { wind: r2(0.3 + 0.5 * here.gust), gust: r2(here.gust) }, said = JSON.stringify(now);
          if (said !== b.said) { b.said = said; b.made.update(now); }
        }
      }
    },
    playing: () => [...beds].map(([id, b]) => `${id}:${b.way}`), stop: () => { for (const id of [...beds.keys()]) end(id); },
  };
}
export type Beds = ReturnType<typeof createBeds>;
