/** The one sound device of the game. Opening one stops everything for up to a third of a second, so it is opened once, while the game loads, and whatever makes a sound shares it. It is silent until the first press. */
let device: AudioContext | null | undefined;
/** Null: this browser makes no sound. */
export function speakers(): AudioContext | null {
  if (device === undefined) try { device = new AudioContext(); } catch (e) { device = null; console.warn('sound: no audio in this browser; the game will be silent', e); }
  return device;
}
