/** Gun sounds, made from noise and tones while you play: there are no sound files. From Zombie Siege (`src/client/audio.ts`). */
export type GunSounds = { /** Call on a click: browsers allow no sound before one. */ wake(): void; /** Whatever `play` plays comes from this spot in the world, not from you. `fine`: for what you must be able to place (`sound/stage.ts`). */ at(spot: Spot, play: () => void, fine?: boolean): void; shot(): void; /** A shot through scrap and cloth. */ muffled(): void; shotgun(): void; /** The same shell from a long barrel: harder, and less of a boom. */ pump(): void; /** One long round: a crack that runs off through the hills. */ rifle(): void; /** Somebody else's shot. `gain` 0 to 1 by how near it is. */ far(gun: GunId, gain: number): void; /** A bolt up and back, and forward and down. `half`: 1 only opens it, 2 only shuts it. */ bolt(half?: 1 | 2): void; /** A round pressed down into it. */ round(): void; /** The pump going back and forward. */ rack(): void; /** A shell pushed up into the tube. */ shell(): void; reloadOut(): void; reloadIn(): void; dryClick(): void; /** `gain` 0 to 1 by how near it is. */ groan(gain: number): void; nail(gain?: number): void; /** A wrench on metal that has not moved in years. */ clank(gain: number): void; pound(gain: number): void; crack(gain: number): void; glass(gain: number): void; /** A switch. */ click(): void; /** Cans on a string. */ rattle(gain: number): void; /** One snap of a fire. */ crackle(gain: number): void; /** Something in a hot pan. */ sizzle(gain: number): void; thump(): void; swing(): void; /** A blade going in. */ cut(): void; knock(): void; scuff(): void; /** A mouthful. */ bite(crisp: boolean): void; gulp(): void; /** Being sick. */ retch(): void; /** A can opens. */ fizz(): void; latch(open: boolean): void; /** A wooden lid on dry hinges. */ lid(): void };

import { speakers } from '../land/audio/device';
import { mulberry32 } from '../land/util/rng';
import { HILLS, LOUD, echoes, type Spot } from '../sound/rules';
import type { Stage, Voice } from '../sound/stage';
import type { GunId } from './rules';

/** `stage`: puts what happens elsewhere in its place, and lets the room you are in answer. */
export function createGunSounds(stage?: Stage, device: () => BaseAudioContext | null = speakers): GunSounds {
  let context: BaseAudioContext | null = null, there: Voice | null = null, last = 0;
  let master: GainNode;
  let noise: AudioBuffer;

  const open = (): void => {
    if (!context) {
      context = device(); if (!context) return;
      master = context.createGain();
      master.gain.value = 0.7;
      const compressor = context.createDynamicsCompressor();
      master.connect(compressor);
      compressor.connect(context.destination);
      noise = context.createBuffer(1, context.sampleRate * 2, context.sampleRate);
      const data = noise.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      shotBuffer(1); shotBuffer(1.16); shotBuffer(1.32); shotBuffer(1.6); hills(); stage?.answer(master, compressor); stage?.warm();
    }
  };
  const wake = (): void => { open(); if (context?.state === 'suspended') void (context as AudioContext).resume(); };
  // before the first press the device stands still: what is played then would all come at once later
  const at = (spot: Spot, play: () => void, fine = false): void => { if (!context || (context.state === 'suspended' && context === speakers())) return; if (!stage) return play(); there = stage.voice(spot, master, { fine }); last = context.currentTime; try { play(); } finally { there.until(last); there = null; } };

  function output(gain: number): AudioNode {
    const out = context!.createGain();
    out.gain.value = gain;
    out.connect(there?.in ?? master);
    return out;
  }

  function burst(out: AudioNode, start: number, length: number, type: BiquadFilterType, from: number, to: number, peak: number, q = 0.7): void {
    const ctx = context!;
    const source = ctx.createBufferSource();
    source.buffer = noise;
    source.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.Q.value = q;
    filter.frequency.setValueAtTime(from, start);
    filter.frequency.exponentialRampToValueAtTime(Math.max(20, to), start + length);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(peak, start + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(out);
    source.start(start, Math.random());
    source.stop(start + length + 0.05); last = Math.max(last, start + length + 0.05);
  }

  function tone(out: AudioNode, start: number, length: number, type: OscillatorType, from: number, to: number, peak: number, attack = 0.005): void {
    const ctx = context!;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(from, start);
    osc.frequency.exponentialRampToValueAtTime(Math.max(10, to), start + length);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(peak, start + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
    osc.connect(gain);
    gain.connect(out);
    osc.start(start);
    osc.stop(start + length + 0.05); last = Math.max(last, start + length + 0.05);
  }

  /** Out in the open nothing rings: the shot is over at once, and a moment later a little of it comes back from the hills. Under a roof the room answers instead (`stage.answer`). */
  let far_: ConvolverNode | null = null;
  function hills(): AudioNode {
    const ctx = context!;
    if (!far_) {
      const [l, r] = echoes(ctx.sampleRate, mulberry32(0x1111)), b = ctx.createBuffer(2, l.length, ctx.sampleRate), wet = ctx.createGain();
      b.copyToChannel(l, 0); b.copyToChannel(r, 1); far_ = ctx.createConvolver(); far_.normalize = false; far_.buffer = b;
      wet.gain.value = HILLS; far_.connect(wet).connect(master);
    }
    return far_;
  }

  // A gunshot is rendered sample by sample, because what makes it read as a gun is a transient
  // that starts at full strength in the first millisecond, which a ramped envelope cannot give.
  const shotBuffers = new Map<number, AudioBuffer>();
  function shotBuffer(size: number): AudioBuffer {
    const ctx = context!;
    const cached = shotBuffers.get(size);
    if (cached) return cached;
    const rate = ctx.sampleRate;
    const buffer = ctx.createBuffer(1, Math.floor(rate * 0.9 * size), rate);
    const data = buffer.getChannelData(0);
    let mid = 0;
    let rumble = 0;
    let phase = 0;
    let peak = 0;
    for (let i = 0; i < data.length; i++) {
      const t = i / rate;
      const white = Math.random() * 2 - 1;
      // The crack: raw noise, gone in a few milliseconds.
      const crack = white * Math.exp(-t / (0.005 * size)) * 1.3;
      // The blast: noise with the top rolled off, lasting a few tens of milliseconds.
      mid += (white - mid) * 0.35;
      const blast = mid * Math.exp(-t / (0.03 * size)) * 1.5;
      // The boom: a low note that falls away, and a rumble under it.
      phase += (2 * Math.PI * (45 / size + 110 * Math.exp(-t / 0.03)) ) / rate;
      const boom = Math.sin(phase) * Math.exp(-t / (0.07 * size)) * 1.1;
      rumble += (white - rumble) * 0.04;
      const low = rumble * Math.exp(-t / (0.09 * size)) * 2; // short: a long rumble is what a room does
      const x = Math.tanh((crack + blast + boom + low) * 1.8);
      data[i] = x;
      peak = Math.max(peak, Math.abs(x));
    }
    for (let i = 0; i < data.length; i++) data[i] = (data[i] / peak) * 0.95;
    shotBuffers.set(size, buffer);
    return buffer;
  }

  /** `loud`: 1 is as loud as anything gets. */
  function bang(loud: number, t: number, size: number): void {
    const ctx = context!;
    const source = ctx.createBufferSource();
    source.buffer = shotBuffer(size);
    // Every shot a touch different, so a run of them does not machine-gun.
    source.playbackRate.value = 0.95 + Math.random() * 0.1;
    source.connect(output(loud));
    if (!stage || stage.room === 'open') { const send = ctx.createGain(); send.gain.value = loud; source.connect(send).connect(hills()); }
    source.start(t); last = Math.max(last, t + size);
  }

  function reloadOut(): void {
    const t = context!.currentTime;
    const out = output(0.6);
    burst(out, t, 0.03, 'bandpass', 3200, 2200, 0.8, 4);
    tone(out, t, 0.04, 'square', 900, 400, 0.15);
    burst(out, t + 0.05, 0.12, 'bandpass', 700, 300, 0.4, 2);
  }

  /** A cough, and the slide going back and forth. */
  function muffled(): void { const t = context!.currentTime, out = output(0.6); burst(out, t, 0.05, 'bandpass', 1400, 480, 0.9, 0.8); burst(out, t + 0.004, 0.17, 'lowpass', 720, 110, 0.9); tone(out, t, 0.1, 'sine', 132, 54, 0.7); burst(out, t + 0.05, 0.03, 'bandpass', 3000, 1900, 0.4, 3); burst(out, t + 0.085, 0.03, 'bandpass', 2300, 1500, 0.35, 3); }

  function dryClick(): void {
    const t = context!.currentTime;
    const out = output(0.5);
    burst(out, t, 0.03, 'bandpass', 3200, 2200, 0.8, 4);
    tone(out, t, 0.04, 'square', 700, 300, 0.15);
  }

  function reloadIn(): void {
    const t = context!.currentTime;
    const out = output(0.6);
    burst(out, t, 0.06, 'bandpass', 1400, 900, 0.8, 3);
    tone(out, t, 0.06, 'square', 500, 220, 0.2);
    burst(out, t + 0.16, 0.05, 'bandpass', 2600, 1800, 0.7, 4);
    tone(out, t + 0.16, 0.05, 'square', 1100, 500, 0.15);
  }

  /** Back: wood, a bolt letting go. Forward: heavier, and it locks. */
  function rack(): void {
    const t = context!.currentTime, out = output(0.75);
    burst(out, t, 0.05, 'bandpass', 1500, 850, 0.8, 1.6); tone(out, t, 0.05, 'square', 330, 170, 0.16); burst(out, t + 0.02, 0.13, 'bandpass', 2300, 1300, 0.35, 1.4); burst(out, t + 0.14, 0.035, 'bandpass', 2700, 1700, 0.85, 2.4); tone(out, t + 0.14, 0.05, 'triangle', 720, 420, 0.2);
    burst(out, t + 0.25, 0.1, 'bandpass', 1700, 2500, 0.32, 1.4); burst(out, t + 0.345, 0.045, 'bandpass', 2100, 1000, 1, 1.8); tone(out, t + 0.345, 0.07, 'square', 420, 170, 0.22); tone(out, t + 0.345, 0.09, 'sine', 170, 80, 0.5);
  }
  /** A harder edge on it than a shotgun, and the hills answer twice. */
  function rifle(): void { const t = context!.currentTime, out = output(1); burst(out, t, 0.02, 'highpass', 5200, 2600, 1, 0.8); burst(out, t + 0.003, 0.05, 'bandpass', 2500, 900, 0.9, 1); bang(LOUD.rifle, t, 1.16); burst(out, t + 0.42, 0.5, 'lowpass', 760, 190, 0.2); burst(out, t + 0.86, 0.7, 'lowpass', 520, 130, 0.12); }
  /** The handle up, the bolt back against its stop; then forward over a round, and down. */
  function bolt(half?: 1 | 2): void {
    const t = context!.currentTime - (half === 2 ? 0.42 : 0), out = output(0.7);
    if (half !== 2) { burst(out, t + 0.17, 0.035, 'bandpass', 2700, 1700, 0.8, 3); tone(out, t + 0.17, 0.05, 'triangle', 860, 520, 0.2); burst(out, t + 0.28, 0.13, 'bandpass', 2900, 2000, 0.3, 2); burst(out, t + 0.42, 0.04, 'bandpass', 2000, 1100, 0.95, 2); tone(out, t + 0.42, 0.06, 'square', 380, 190, 0.16); }
    if (half !== 1) { burst(out, t + 0.5, 0.15, 'bandpass', 2000, 3000, 0.32, 2); burst(out, t + 0.66, 0.04, 'bandpass', 2300, 1300, 0.9, 2); tone(out, t + 0.66, 0.06, 'square', 460, 230, 0.16); burst(out, t + 0.76, 0.035, 'bandpass', 1800, 1000, 0.8, 2.6); tone(out, t + 0.76, 0.08, 'sine', 190, 90, 0.45); }
  }
  function round(): void { const t = context!.currentTime, out = output(0.5); burst(out, t, 0.05, 'bandpass', 2400, 3400, 0.35, 3); burst(out, t + 0.045, 0.025, 'bandpass', 3700, 2500, 0.9, 4); tone(out, t + 0.045, 0.05, 'triangle', 1250, 820, 0.16); }
  /** It clicks past the catch, and the spring gives. */
  function shell(): void { const t = context!.currentTime, out = output(0.55); burst(out, t, 0.06, 'bandpass', 1100, 1900, 0.45, 2); burst(out, t + 0.05, 0.025, 'bandpass', 3300, 2300, 0.9, 3.5); tone(out, t + 0.05, 0.04, 'square', 980, 520, 0.13); burst(out, t + 0.07, 0.05, 'bandpass', 800, 500, 0.35, 3); }

  function groan(gain: number): void {
    const t = context!.currentTime, out = output(gain), low = 62 + Math.random() * 26, long = 0.9 + Math.random() * 0.8;
    const soft = context!.createBiquadFilter();
    soft.type = 'lowpass'; soft.frequency.value = 480; soft.Q.value = 3; soft.connect(out);
    tone(soft, t, long, 'sawtooth', low * 1.25, low * 0.8, 0.5, 0.25);
    tone(soft, t + 0.03, long * 0.9, 'sawtooth', low * 1.31, low * 0.78, 0.35, 0.3);
    burst(soft, t + 0.1, long * 0.7, 'bandpass', 520, 300, 0.35, 2);
  }

  function thump(): void {
    const t = context!.currentTime, out = output(0.9);
    burst(out, t, 0.12, 'lowpass', 900, 160, 0.8);
    tone(out, t, 0.14, 'sine', 110, 42, 0.8);
  }

  function rattle(gain: number): void { const t = context!.currentTime, out = output(gain); for (let i = 0; i < 9; i++) { const at = t + i * 0.075 + Math.random() * 0.05, f = 1700 + Math.random() * 1900, soft = 0.3 * (1 - i / 11); tone(out, at, 0.09, 'triangle', f, f * 0.94, soft); tone(out, at, 0.05, 'square', f * 1.52, f * 1.45, soft * 0.25); burst(out, at, 0.03, 'bandpass', 4200, 3000, soft, 5); } }
  function sizzle(gain: number): void { const t = context!.currentTime, out = output(gain); burst(out, t, 0.18 + Math.random() * 0.25, 'bandpass', 5200 + Math.random() * 1800, 4300, 0.16, 0.8); if (Math.random() < 0.3) burst(out, t + Math.random() * 0.1, 0.02, 'highpass', 6500, 5200, 0.3, 1); }
  function crackle(gain: number): void { const t = context!.currentTime, out = output(gain); burst(out, t, 0.012 + Math.random() * 0.03, 'bandpass', 1500 + Math.random() * 2600, 700, 0.8, 2.5); burst(out, t, 0.5, 'lowpass', 260, 180, 0.12); }

  function click(): void { const t = context!.currentTime, out = output(0.35); burst(out, t, 0.012, 'bandpass', 3400, 2600, 0.8, 3); burst(out, t + 0.045, 0.01, 'bandpass', 2300, 1900, 0.5, 3); }
  function swing(): void { const t = context!.currentTime; burst(output(0.35), t, 0.2, 'bandpass', 500, 1500, 0.6, 1.2); }
  function cut(): void { const t = context!.currentTime, out = output(0.7); burst(out, t, 0.05, 'bandpass', 2600, 900, 0.6, 1.5); burst(out, t + 0.015, 0.14, 'lowpass', 700, 180, 0.8); tone(out, t, 0.09, 'sine', 150, 60, 0.5); }
  function knock(): void { const t = context!.currentTime, out = output(0.6); burst(out, t, 0.06, 'bandpass', 1900, 700, 0.7, 2); tone(out, t, 0.08, 'sine', 190, 90, 0.6); }
  function scuff(): void { const t = context!.currentTime, out = output(0.3); burst(out, t, 0.16, 'lowpass', 1200, 400, 0.6); burst(out, t + 0.2, 0.18, 'lowpass', 900, 300, 0.5); }

  function bite(crisp: boolean): void { const t = context!.currentTime, out = output(crisp ? 0.3 : 0.2), n = crisp ? 5 : 2; for (let i = 0; i < n; i++) burst(out, t + i * 0.035 + Math.random() * 0.02, 0.035, 'bandpass', (crisp ? 2300 : 900) + Math.random() * 700, crisp ? 1200 : 420, 0.8 - i * 0.1, 1.6); for (const at of [0.24, 0.42]) burst(out, t + at, 0.07, 'bandpass', crisp ? 1300 : 700, 380, 0.4, 1.2); }
  /** Being sick, twice. */
  function retch(): void { const t = context!.currentTime, out = output(0.5); for (const [at, k] of [[0, 1], [0.62, 0.75]] as const) { tone(out, t + at, 0.32 * k, 'sawtooth', 150, 82, 0.16, 0.04); burst(out, t + at, 0.34 * k, 'bandpass', 480, 260, 0.5, 2.2); burst(out, t + at + 0.24, 0.3 * k, 'bandpass', 900, 380, 0.4, 1.1); } }
  function gulp(): void { const t = context!.currentTime, out = output(0.35); tone(out, t, 0.09, 'sine', 210, 420, 0.5, 0.02); tone(out, t + 0.1, 0.08, 'sine', 330, 150, 0.4, 0.015); burst(out, t, 0.12, 'bandpass', 620, 380, 0.3, 3); }
  function fizz(): void { const t = context!.currentTime, out = output(0.3); burst(out, t, 0.025, 'bandpass', 3000, 1700, 0.9, 2.5); burst(out, t + 0.03, 0.4, 'highpass', 5200, 6800, 0.35); }

  /** The hasp lets go, the hinges creak, and the lid comes to rest against them. */
  function lid(): void { const t = context!.currentTime, out = output(0.5); burst(out, t, 0.03, 'bandpass', 2100, 1300, 0.5, 4); for (let i = 0; i < 9; i++) { const at = t + 0.09 + i * 0.052 - i * i * 0.0012; tone(out, at, 0.04, 'sawtooth', 250 + i * 19 + (i % 2) * 24, 225 + i * 19, 0.05); burst(out, at, 0.03, 'bandpass', 900 + i * 60, 700, 0.09, 6); } burst(out, t + 0.6, 0.1, 'lowpass', 600, 160, 0.4); }
  /** A door, hood or tailgate: the latch lets go, or it slams. */
  function latch(open: boolean): void { const t = context!.currentTime, out = output(open ? 0.45 : 0.8); burst(out, t, 0.03, 'bandpass', 2400, 1500, 0.7, 4); tone(out, t, 0.04, 'square', 420, 210, 0.12); if (open) burst(out, t + 0.06, 0.3, 'bandpass', 480, 760, 0.16, 5); else { burst(out, t + 0.02, 0.16, 'lowpass', 850, 150, 0.9); tone(out, t + 0.02, 0.17, 'sine', 96, 46, 0.8); } }

  /** Fists on wood, a hammer on a nail, a door or a board giving way, and a window going. */
  function pound(gain: number): void { const t = context!.currentTime, out = output(gain); burst(out, t, 0.1, 'lowpass', 620, 130, 0.9); tone(out, t, 0.13, 'sine', 128 + Math.random() * 22, 58, 0.8); burst(out, t + 0.05, 0.08, 'bandpass', 1500, 700, 0.14, 4); }
  function nail(gain = 1): void { const t = context!.currentTime, out = output(0.6 * gain), at = 1500 + Math.random() * 350; burst(out, t, 0.03, 'bandpass', 3400, 2100, 0.7, 2); tone(out, t, 0.07, 'triangle', at, at * 0.86, 0.22); tone(out, t, 0.08, 'sine', 230, 120, 0.6); }
  function clank(gain: number): void { const t = context!.currentTime, out = output(gain), f = 520 + Math.random() * 260; burst(out, t, 0.02, 'bandpass', 3600, 2200, 0.6, 2); for (const [k, long, much] of [[1, 0.22, 0.3], [2.76, 0.16, 0.2], [5.4, 0.09, 0.12]]) tone(out, t, long, 'triangle', f * k, f * k * 0.985, much, 0.002); burst(out, t + 0.06, 0.09, 'bandpass', 900, 520, 0.25, 6); }
  function crack(gain: number): void { const t = context!.currentTime, out = output(gain); burst(out, t, 0.05, 'bandpass', 2300, 1100, 0.9, 1.4); burst(out, t + 0.04, 0.3, 'lowpass', 900, 160, 0.9); burst(out, t + 0.12, 0.07, 'bandpass', 1700, 800, 0.5, 2); tone(out, t, 0.2, 'sine', 120, 46, 0.7); }
  function glass(gain: number): void { const t = context!.currentTime, out = output(gain); burst(out, t, 0.06, 'highpass', 3200, 2400, 0.8); burst(out, t + 0.02, 0.4, 'highpass', 5200, 4200, 0.3); for (let i = 0; i < 9; i++) { const f = 2400 + Math.random() * 3800; tone(out, t + 0.02 + Math.random() * 0.45, 0.09 + Math.random() * 0.12, 'sine', f, f * 0.97, 0.1); } }

  const ready = (play: () => void) => () => { if (context) play(); };
  open(); // now, while the game loads: later it would stop the picture
  return { wake, at, far: (gun: GunId, gain: number) => { if (context) bang(gain * LOUD[gun], context.currentTime, { pistol: 1, shotgun: 1.6, pump: 1.32, rifle: 1.45 }[gun]); }, shot: ready(() => bang(LOUD.pistol, context!.currentTime, 1)), muffled: ready(muffled), shotgun: ready(() => bang(LOUD.shotgun, context!.currentTime, 1.6)), pump: ready(() => bang(LOUD.pump, context!.currentTime, 1.32)), rifle: ready(rifle), bolt: (half?: 1 | 2) => { if (context) bolt(half); }, round: ready(round), rack: ready(rack), shell: ready(shell), reloadOut: ready(reloadOut), reloadIn: ready(reloadIn), dryClick: ready(dryClick), thump: ready(thump), swing: ready(swing), cut: ready(cut), knock: ready(knock), scuff: ready(scuff), gulp: ready(gulp), retch: ready(retch), fizz: ready(fizz), bite: (crisp: boolean) => { if (context) bite(crisp); }, nail: ready(nail), clank: (gain: number) => { if (context) clank(gain); }, click: ready(click), pound: (gain: number) => { if (context) pound(gain); }, crack: (gain: number) => { if (context) crack(gain); }, glass: (gain: number) => { if (context) glass(gain); }, rattle: (gain: number) => { if (context) rattle(gain); }, crackle: (gain: number) => { if (context) crackle(gain); }, sizzle: (gain: number) => { if (context) sizzle(gain); }, lid: ready(lid), latch: (open: boolean) => { if (context) latch(open); }, groan: (gain) => { if (context) groan(gain); } };
}
