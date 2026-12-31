/**
 * The Valley's ambient sound, kept low and few on purpose (Chris, Dec 28): birds by day and crickets by night, each through its own gain into a
 * master gain, eased towards `mixAt` for the camera. Each layer plays `assets/audio/<layer>.ogg`, or, when that file is missing
 * or will not decode, nothing: real recordings only. An owl calls now and then in the early morning (`owl.ogg`).
 */
import { remember, stored } from '../shared/settings';
import { between, mulberry32 } from '../util/rng';
import { LAYERS, OWLS, mixAt, type Layer, type Listener } from './mix';

/** Seconds: the gains' easing time constant. */
export const EASE = 0.8;
/** Each layer's loudness at full mix (the recordings are levelled to about -20 dBFS RMS), and the owl's. They sit in the background. */
const TRIM: Record<Layer, number> = { birds: 0.14, night: 0.1 };
const OWL = 0.1;
/** Seconds between owl calls. */
const OWL_GAP = [35, 90] as const;
/** While a voice speaks over them (`duck`) the layers sit this far down (-6 dB), reached within 0.4 s (time constant DUCK_TAU). */
export const DUCK_GAIN = 0.501, DUCK_TAU = 0.13;
const VOLUME_KEY = 'valley.volume', MUTED_KEY = 'valley.muted';

/** Move `g` towards `target` over `dt` seconds with time constant `tau`. */
export const ease = (g: number, target: number, dt: number, tau = EASE) => target + (g - target) * Math.exp(-dt / tau);
/** A remembered volume, made safe: a finite number clamped to 0..1, anything else the default 0.8. */
export const toVolume = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : 0.8);
/** A remembered mute, made safe: only `true` mutes. */
export const toMuted = (v: unknown) => v === true;

/** `off`: the file would not play (the layer stays silent). */
export type Source = 'loading' | 'file' | 'off';
export type Soundscape = {
  /** Resolves once every layer is playing, or known to be silent. */
  readonly ready: Promise<void>;
  /** Mix for the listener and ease the gains (once a frame). */
  update(l: Listener, dt: number): void;
  /** The layers' current (eased) gains, 0..1, before the layer trims and the master volume. */
  gains(): Record<Layer, number>;
  /** What each layer (and the owl) plays. */
  sources(): Record<Layer | 'owl', Source>;
  readonly volume: number;
  readonly muted: boolean;
  /** Master volume 0..1 (remembered). */
  setVolume(v: number): void;
  /** Silence everything, or bring it back (remembered). */
  mute(on: boolean): void;
  /** Lower the layers by 6 dB for a voice-over (`true`), or let them back up. */
  duck(on: boolean): void;
  /** Louder or quieter than usual, or out (0): one layer, the owl, or all of it. Only for trying things out (`src/tryout`). */
  level(what: Layer | 'owl' | 'all', k: number): void;
  /** The owl calls all night instead of only before sunrise. */
  owls(allNight: boolean): void;
  /** One call of the owl, now. */
  hoot(): void;
  /** Who was listening last, and what was round them. */
  readonly heard: Listener | null;
  /** Where other sounds join the mix under the master volume (silent when muted), or null when there is no sound at all. */
  readonly output: AudioNode | null;
};

export function createSoundscape(ctx: BaseAudioContext, opts: { base?: string; seed?: number } = {}): Soundscape {
  const base = opts.base ?? `${import.meta.env.BASE_URL}assets/audio/`;
  const rng = mulberry32(opts.seed ?? 0x5017d);
  let volume = toVolume(stored<unknown>(VOLUME_KEY, 0.8)), muted = toMuted(stored<unknown>(MUTED_KEY, false));
  const master = ctx.createGain();
  master.gain.value = muted ? 0 : volume;
  master.connect(ctx.destination);
  const setMaster = () => master.gain.setTargetAtTime(muted ? 0 : volume, ctx.currentTime, 0.05);

  const ducker = ctx.createGain(); // the layers meet here on their way to the master
  ducker.connect(master);
  const out = {} as Record<Layer, GainNode>, gain = {} as Record<Layer, number>, source = {} as Record<Layer | 'owl', Source>;
  for (const k of LAYERS) {
    out[k] = ctx.createGain();
    out[k].gain.value = 0;
    out[k].connect(ducker);
    gain[k] = 0;
    source[k] = 'loading';
  }
  source.owl = 'loading';

  // ---------- building blocks ----------
  const loop = (b: AudioBuffer, to: AudioNode) => {
    const s = ctx.createBufferSource();
    s.buffer = b;
    s.loop = true;
    s.connect(to);
    s.start(0, rng() * b.duration);
    return s;
  };
  // ---------- the owl ----------
  let owlBuffer: AudioBuffer | null = null;
  const owl = (t: number, loud: number) => {
    if (!owlBuffer) return;
    const g = ctx.createGain(), s = ctx.createBufferSource();
    g.gain.value = loud;
    g.connect(master);
    s.buffer = owlBuffer;
    s.connect(g);
    s.start(t);
  };

  // ---------- the files ----------
  const load = async (name: string): Promise<AudioBuffer> => {
    const r = await fetch(`${base}${name}.ogg`);
    if (!r.ok) throw new Error(`${name}.ogg: ${r.status}`);
    return ctx.decodeAudioData(await r.arrayBuffer()); // a dev server's HTML fallback fails here too
  };
  const missing = (name: Layer | 'owl', e: unknown) => {
    source[name] = 'off';
    console.warn(`sound: ${name}.ogg did not load (${e instanceof Error ? e.message : e}); it stays silent`);
  };
  const ready = Promise.all([
    ...LAYERS.map(async (k) => {
      try {
        loop(await load(k), out[k]);
        source[k] = 'file';
      } catch (e) {
        missing(k, e);
      }
    }),
    (async () => {
      try {
        owlBuffer = await load('owl');
        source.owl = 'file';
      } catch (e) {
        missing('owl', e);
      }
    })(),
  ]).then(() => {}, (e) => console.warn('sound: a layer failed to start', e)); // never rejects

  let nextOwl = between(rng, 5, OWL_GAP[1]), heard: Listener | null = null, allNight = false;
  const levels: Record<Layer | 'owl' | 'all', number> = { birds: 1, night: 1, owl: 1, all: 1 };
  return {
    ready,
    update(l, dt) {
      heard = l; const target = mixAt(l), now = ctx.currentTime;
      for (const k of LAYERS) {
        gain[k] = ease(gain[k], target[k] * levels[k] * levels.all, dt);
        out[k].gain.setTargetAtTime(gain[k] * TRIM[k], now, 0.05);
      }
      if (now >= nextOwl) {
        if (((l.hour >= OWLS[0] && l.hour < OWLS[1]) || (allNight && l.sunElevation < -4)) && source.owl === 'file' && levels.owl) owl(now + 0.05, OWL * levels.owl);
        nextOwl = now + between(rng, OWL_GAP[0], OWL_GAP[1]);
      }
    },
    level(what, k) { levels[what] = k; },
    owls(on) { allNight = on; },
    hoot() { if (source.owl === 'file') owl(ctx.currentTime + 0.05, OWL * 2); },
    get heard() { return heard; },
    gains: () => ({ ...gain }),
    sources: () => ({ ...source }),
    get volume() {
      return volume;
    },
    get muted() {
      return muted;
    },
    setVolume(v) {
      volume = toVolume(v);
      remember(VOLUME_KEY, volume);
      setMaster();
    },
    mute(on) {
      muted = on;
      remember(MUTED_KEY, muted);
      setMaster();
    },
    duck: (on) => ducker.gain.setTargetAtTime(on ? DUCK_GAIN : 1, ctx.currentTime, DUCK_TAU),
    output: master,
  };
}

/** A soundscape that does nothing: what the valley uses when the browser cannot make sound at all. */
export function silentSoundscape(): Soundscape {
  const zero = () => Object.fromEntries(LAYERS.map((k) => [k, 0])) as Record<Layer, number>;
  let volume = toVolume(stored<unknown>(VOLUME_KEY, 0.8)), muted = toMuted(stored<unknown>(MUTED_KEY, false));
  return {
    ready: Promise.resolve(),
    update() {}, level() {}, owls() {}, hoot() {}, heard: null,
    gains: zero,
    sources: () => Object.fromEntries([...LAYERS, 'owl'].map((k) => [k, 'off'])) as Record<Layer | 'owl', Source>,
    get volume() {
      return volume;
    },
    get muted() {
      return muted;
    },
    setVolume(v) {
      volume = toVolume(v);
      remember(VOLUME_KEY, volume);
    },
    mute(on) {
      muted = on;
      remember(MUTED_KEY, muted);
    },
    duck() {},
    output: null,
  };
}
