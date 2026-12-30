/** Small jobs on a picture's bytes, 4 to a dot. Pure. */

/** The rows the other way up, in place. WebGL hands pictures back with the bottom row first. */
export function turnOver<T extends Uint8ClampedArray | Uint8Array>(px: T, w: number, h: number): T {
  const row = w * 4, keep = new Uint8Array(row);
  for (let a = 0, b = h - 1; a < b; a++, b--) { keep.set(px.subarray(a * row, (a + 1) * row)); px.copyWithin(a * row, b * row, (b + 1) * row); px.set(keep, b * row); }
  return px;
}

/** Duller and darker, in place: a map of a gray day. `keep`: how much of its color stays. `bright`: how much of its light. */
export function dull<T extends Uint8ClampedArray | Uint8Array>(px: T, keep: number, bright: number): T {
  for (let i = 0; i < px.length; i += 4) {
    const gray = (px[i] * 0.2126 + px[i + 1] * 0.7152 + px[i + 2] * 0.0722) * (1 - keep);
    for (let c = i; c < i + 3; c++) px[c] = (gray + px[c] * keep) * bright;
  }
  return px;
}
