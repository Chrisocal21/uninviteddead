/** Puts sounds at their spot in the world: left, right, behind you, dull behind a wall, and with the echo of the room you are in. How that is worked out is in `rules.ts`. */
import { mulberry32 } from '../land/util/rng';
import { ANSWERS, HIGHS, LEAN, ROUND, behind, clap, darker, exact, levelOf, shares, side, type Room, type Spot } from './rules';

/** What the stage has to know about the world, once there is one. */
export type Knows = { /** 0 to 1: `dullness`. */ dull(at: Spot): number; room(): Room };
/** The ears: where they are, where they look, and which way is up. */
export type Ears = { at: Spot; ahead: Spot; up: Spot };
export type Voice = {
  /** Play into this. */ in: AudioNode;
  /** It is somewhere else now. `round`: how much of it is all round you (0 to 1). */ move(at: Spot, round?: number): void;
  /** It is over at this time (the device's clock), and can go. */ until(t: number): void;
  end(): void;
};
type Live = { at: Spot; round: number; tone: BiquadFilterNode; level: GainNode; there: GainNode; both: GainNode; lean: StereoPannerNode; even: BiquadFilterNode; pan: PannerNode; ends: number; exact: boolean; bare: boolean; dull: number; dark: number; leans: number; x: number; y: number; z: number };

/** The exact kind makes the low notes louder by itself, most of all here (Hz): measured in Chrome on Dec 31, 2026, 4 dB at 200 Hz straight ahead. This takes it back out, so nothing is louder than it was. */
const BOOM = 165, BOOM_OFF = -6;
/** How often it is looked at what is in the way (s), how fast that changes, and how fast one room turns into another (s). */
const LOOKS = 0.2, SLIDE = 0.09, DOORWAY = 0.18;
/** A sound rings on for a moment after its last note (s). */
const TAIL = 0.15;

export function createStage(ctx: BaseAudioContext | null) {
  const live = new Set<Live>(); let knows: Knows | null = null, ears = { at: { x: 0, y: 0, z: 0 } as Spot, ahead: { x: 0, y: 0, z: -1 } as Spot, up: { x: 0, y: 1, z: 0 } as Spot }, looked = 0, room: Room = 'open', warmed = false;
  const far = (p: Spot) => Math.hypot(p.x - ears.at.x, p.y - ears.at.y, p.z - ears.at.z);
  const place = (v: Live) => {
    const { x, y, z } = v.at; if (x === v.x && y === v.y && z === v.z) return; v.x = x; v.y = y; v.z = z;
    if (v.pan.positionX) { v.pan.positionX.value = x; v.pan.positionY.value = y; v.pan.positionZ.value = z; } else v.pan.setPosition(x, y, z);
  };
  const share = (v: Live, now: boolean) => { const s = shares(v.round, v.exact), t = ctx!.currentTime; if (now) { v.there.gain.value = s.there; v.both.gain.value = s.both; } else { v.there.gain.setTargetAtTime(s.there, t, SLIDE); v.both.gain.setTargetAtTime(s.both, t, SLIDE); } };
  /** How dull it is by now, and how far it leans: that changes as you turn your head. */
  const tint = (v: Live, now: boolean) => {
    const dark = darker(v.dull, behind(ears, v.at) * Math.min(1, (1 - v.round) / (1 - ROUND)), v.exact); if (now) v.tone.gain.value = dark; else if (Math.abs(dark - v.dark) > 0.25) v.tone.gain.setTargetAtTime(dark, ctx!.currentTime, 0.04); if (now || Math.abs(dark - v.dark) > 0.25) v.dark = dark;
    const to = v.exact ? LEAN * side(ears, v.at) : 0; if (now) v.lean.pan.value = to; else if (Math.abs(to - v.leans) > 0.01) v.lean.pan.setTargetAtTime(to, ctx!.currentTime, 0.03); else return; v.leans = to;
  };
  const cover = (v: Live, now: boolean) => { const dull = v.bare ? 0 : knows?.dull(v.at) ?? 0; if (!now && dull === v.dull) return; v.dull = dull; if (now) v.level.gain.value = levelOf(dull); else v.level.gain.setTargetAtTime(levelOf(dull), ctx!.currentTime, SLIDE); tint(v, now); };
  const drop = (v: Live) => { if (!live.delete(v)) return; v.tone.disconnect(); v.level.disconnect(); v.there.disconnect(); v.both.disconnect(); v.lean.disconnect(); v.even.disconnect(); v.pan.disconnect(); };
  const kind = (v: Live, fine: boolean) => { v.exact = fine; v.pan.panningModel = fine ? 'HRTF' : 'equalpower'; v.even.gain.value = fine ? BOOM_OFF : 0; };

  /** `to`: what it joins. `fine`: the slow, exact kind of direction, for what matters. The spot may be something that moves: it is followed. `bare`: whoever plays it knows about walls already. */
  const voice = (at: Spot, to: AudioNode, { fine = false, round = ROUND, bare = false }: { fine?: boolean; round?: number; bare?: boolean } = {}): Voice => {
    const c = ctx!, v: Live = { at, round, bare, tone: c.createBiquadFilter(), level: c.createGain(), there: c.createGain(), both: c.createGain(), lean: c.createStereoPanner(), even: c.createBiquadFilter(), pan: c.createPanner(), ends: Infinity, exact: false, dull: 0, dark: 0, leans: 0, x: NaN, y: NaN, z: NaN };
    v.tone.type = 'highshelf'; v.tone.frequency.value = HIGHS; v.even.type = 'peaking'; v.even.frequency.value = BOOM; v.even.Q.value = 0.6; v.pan.rolloffFactor = 0; // how loud it is by how far off it is, is for whoever plays it to say
    if (fine) { const all = [...live].filter((o) => o.exact), out = exact(all.map((o) => far(o.at)), far(at)); if (out !== null) { if (out >= 0) { kind(all[out], false); share(all[out], false); } } else fine = false; }
    kind(v, fine); place(v); cover(v, true); share(v, true);
    v.tone.connect(v.level); v.level.connect(v.there).connect(v.even).connect(v.pan).connect(v.lean).connect(to); v.level.connect(v.both).connect(to); live.add(v);
    return { in: v.tone, move(p, r = v.round) { v.at = p; if (Math.abs(r - v.round) > 0.01) { v.round = r; share(v, false); } }, until(t) { v.ends = t + TAIL; }, end: () => drop(v) };
  };

  // ---------- the room you are in ----------
  const rooms = new Map<Room, { send: GainNode; quiet: number }>();
  /** Lets a room answer to everything that goes through `from`. The answer joins at `to`. Made while the game loads. */
  const answer = (from: AudioNode, to: AudioNode) => {
    if (!ctx) return; const rnd = mulberry32(0xec40);
    for (const [name, a] of Object.entries(ANSWERS) as [Exclude<Room, 'open'>, (typeof ANSWERS)['wood']][]) {
      const [l, r] = clap(a, ctx.sampleRate, rnd), b = ctx.createBuffer(2, l.length, ctx.sampleRate), send = ctx.createGain(), wet = ctx.createGain(), hall = ctx.createConvolver(); hall.normalize = false;
      b.copyToChannel(l, 0); b.copyToChannel(r, 1); hall.buffer = b; send.gain.value = 0; wet.gain.value = a.loud; from.connect(send); send.connect(hall).connect(wet).connect(to); rooms.set(name, { send, quiet: 0 });
    }
  };
  const enter = (to: Room) => { const t = ctx!.currentTime; for (const [name, r] of rooms) { if (name === to) { r.quiet = 0; r.send.gain.setTargetAtTime(1, t, DOORWAY); } else if (name === room) { r.send.gain.setTargetAtTime(0, t, DOORWAY); r.quiet = t + 8 * DOORWAY; } } room = to; };

  return {
    voice, answer,
    /** The room you are in, or 'open'. */
    get room() { return room; },
    /** The exact kind needs its tables, which take a moment to come: fetched while the game loads. */
    warm() { if (!ctx || warmed) return; warmed = true; const p = ctx.createPanner(); p.panningModel = 'HRTF'; p.connect(ctx.destination); setTimeout(() => p.disconnect(), 4000); },
    knows(k: Knows) { knows = k; },
    /** Every frame, with the camera where it is now. */
    update({ at, ahead, up }: Ears, dt: number) {
      if (!ctx) return; const { listener: l, currentTime: t } = ctx; ears.at = at; ears.ahead = ahead; ears.up = up;
      if (l.positionX) { l.positionX.value = at.x; l.positionY.value = at.y; l.positionZ.value = at.z; l.forwardX.value = ahead.x; l.forwardY.value = ahead.y; l.forwardZ.value = ahead.z; l.upX.value = up.x; l.upY.value = up.y; l.upZ.value = up.z; }
      else { l.setPosition(at.x, at.y, at.z); l.setOrientation(ahead.x, ahead.y, ahead.z, up.x, up.y, up.z); }
      for (const v of live) if (v.ends < t) drop(v); else { place(v); tint(v, false); }
      for (const r of rooms.values()) if (r.quiet && r.quiet < t) { r.quiet = 0; r.send.gain.cancelScheduledValues(t); r.send.gain.value = 0; } // all the way, or the device goes on working it out
      if ((looked -= dt) > 0) return; looked = LOOKS;
      for (const v of live) cover(v, false);
      const now = knows?.room() ?? 'open'; if (now !== room) enter(now);
    },
    /** For looking at it from outside. */
    get state() { return { room, live: live.size, exact: [...live].filter((v) => v.exact).length, dull: [...live].map((v) => v.dull) }; },
  };
}
export type Stage = ReturnType<typeof createStage>;
