/** The truck's sounds, made while you play: there are no sound files. The engine and tires are from Chris's Project Baja (`audio.js`), with the lumpy beat of a V8. */
export type Running = { rpm: number; /** 0 to 1. */ gas: number; speed: number; /** 0 to 1. */ slip: number; loose: number; wade: number };
import { speakers } from '../land/audio/device';

export function createCarSounds() {
  let c: AudioContext | null = null, master: GainNode, noise: AudioBuffer, engine: { low: OscillatorNode; high: OscillatorNode; beat: OscillatorNode; soft: BiquadFilterNode; out: GainNode }, tires: { f: BiquadFilterNode; g: GainNode }, water: { f: BiquadFilterNode; g: GainNode }, crank: { g: GainNode; turn: OscillatorNode; pulse: OscillatorNode };
  const hum = (type: BiquadFilterType, f: number, q: number) => { const s = c!.createBufferSource(), fl = c!.createBiquadFilter(), g = c!.createGain(); s.buffer = noise; s.loop = true; fl.type = type; fl.frequency.value = f; fl.Q.value = q; g.gain.value = 0; s.connect(fl).connect(g).connect(master); s.start(); return { f: fl, g }; };
  const osc = (type: OscillatorType, f: number) => { const o = c!.createOscillator(); o.type = type; o.frequency.value = f; o.start(); return o; };
  const open = () => {
    if (!c) {
      c = speakers(); if (!c) return; master = c.createGain(); master.gain.value = 0.6; master.connect(c.destination);
      noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const low = osc('sawtooth', 40), high = osc('square', 20), beat = osc('sine', 10), soft = c.createBiquadFilter(), shake = c.createGain(), depth = c.createGain(), out = c.createGain(); // every other bang is a little louder
      soft.type = 'lowpass'; soft.Q.value = 1.6; out.gain.value = 0; shake.gain.value = 0.75; depth.gain.value = 0.25; low.connect(soft); high.connect(soft); soft.connect(shake); beat.connect(depth).connect(shake.gain); shake.connect(out).connect(master);
      engine = { low, high, beat, soft, out }; tires = hum('bandpass', 700, 0.7); water = hum('highpass', 1800, 0.4);
      const g = c.createGain(), turn = osc('sawtooth', 95), pulse = osc('sine', 5.5), deep = c.createGain(), mid = c.createGain(), f = c.createBiquadFilter(); // the starter, laboring round
      f.type = 'bandpass'; f.frequency.value = 520; f.Q.value = 1; g.gain.value = 0; mid.gain.value = 0.5; deep.gain.value = 0.45; turn.connect(f).connect(mid).connect(g).connect(master); pulse.connect(deep).connect(mid.gain); crank = { g, turn, pulse };
    }
  };
  const wake = () => { open(); if (c?.state === 'suspended') void c.resume(); };
  const ease = (p: AudioParam, v: number, k = 0.06) => p.setTargetAtTime(v, c!.currentTime, k);
  const burst = (type: BiquadFilterType, f: number, to: number, long: number, gain: number, wait = 0) => { const t = c!.currentTime + wait, s = c!.createBufferSource(), fl = c!.createBiquadFilter(), g = c!.createGain(); s.buffer = noise; fl.type = type; fl.frequency.setValueAtTime(f, t); fl.frequency.exponentialRampToValueAtTime(to, t + long); g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0008, t + long); s.connect(fl).connect(g).connect(master); s.start(t, Math.random()); s.stop(t + long + 0.05); };
  open(); // now, while the game loads: later it would stop the picture
  return {
    wake,
    /** Every frame while you are in it. Null: silence. */
    run(s: Running | null) {
      if (!c) return;
      const f = ((s?.rpm ?? 0) / 60) * 4, v = Math.abs(s?.speed ?? 0); // a V8 fires four times a turn
      if (s && s.rpm > 100) { ease(engine.low.frequency, f); ease(engine.high.frequency, f / 2); ease(engine.beat.frequency, f / 4); ease(engine.soft.frequency, 170 + f * 1.5 + s.gas * 700); }
      ease(engine.out.gain, s && s.rpm > 100 ? 0.13 + 0.13 * s.gas + Math.min(0.06, f / 5000) : 0, 0.08);
      ease(tires.g.gain, s ? Math.min(1, v / 28) * (0.25 + 0.9 * s.slip + 0.6 * s.loose) * 0.22 : 0, 0.08); ease(tires.f.frequency, 500 + v * 22 + (s?.slip ?? 0) * 500, 0.1);
      ease(water.g.gain, s && s.wade > 0.05 && v > 0.5 ? Math.min(0.25, 0.05 + v / 60) : 0, 0.1);
    },
    /** `k`: 0 to 1, how near it is to running: it turns quicker and quicker. */
    crank(on: boolean, k = 0) { if (!c) return; ease(crank.g.gain, on ? 0.5 : 0, 0.04); ease(crank.turn.frequency, 74 + 60 * k, 0.05); ease(crank.pulse.frequency, 4 + 10 * k, 0.05); },
    spark() { if (!c) return; for (const w of [0, 0.05, 0.13]) burst('highpass', 3500, 1800, 0.05, 0.5, w); },
    /** Into something, this fast (m/s). */
    thud(speed: number) { if (!c) return; const k = Math.min(1, speed / 14); burst('lowpass', 700 + 900 * k, 90, 0.25 + 0.3 * k, 0.35 + 0.65 * k); if (k > 0.35) burst('bandpass', 2600, 700, 0.35, 0.4 * k, 0.02); },
  };
}
