/**
 * The growl of the dead, worked out sample by sample: a throat that rattles far too low, and the mouth it comes out of. Pure. The one before it was two notes close together and a sweep of hiss:
 * they beat against each other and sounded like a jump rope going round (Chris, Jan 1).
 */
export function growlOf(rate: number, rnd: () => number = Math.random): Float32Array<ArrayBuffer> {
  const long = 0.9 + 0.9 * rnd(), n = Math.floor(rate * long), out = new Float32Array(n), low = 48 + 20 * rnd(), lift = 1 + 0.35 * rnd();
  // the mouth: three places where it rings (Hz), how sharp, and how loud. It closes a little as the breath runs out
  const rings = [[330 + 90 * rnd(), 5, 1], [780 + 220 * rnd(), 7, 0.55], [2100 + 400 * rnd(), 8, 0.12]].map(([f, q, much]) => ({ f, q, much, a: 0, b: 0 }));
  let phase = 0, next = 1, hit = 1, air = 0, peak = 1e-6;
  for (let i = 0; i < n; i++) {
    const t = i / rate, k = t / long, rise = Math.min(1, t / 0.09), env = rise * rise * (3 - 2 * rise) * (1 - k) ** 0.8 * (0.8 + 0.2 * Math.sin(Math.PI * k));
    // each time the cords clap shut: never quite on time, never quite as hard
    phase += (low * (1 + (lift - 1) * Math.sin(Math.PI * Math.min(1, k * 1.6))) * (1 - 0.25 * k)) / rate; if (phase >= next) { phase -= next; next = 0.86 + 0.28 * rnd(); hit = 0.55 + 0.45 * rnd(); }
    const clap = hit * Math.exp(-phase * 7), breath = (rnd() * 2 - 1) * clap * 0.5; air += (clap - air) * 0.02; const from = clap - air + breath; let s = (clap - air) * 0.35;
    for (const r of rings) { const w = (2 * Math.PI * r.f * (1 - 0.18 * k)) / rate, band = (r.a += w * (from - r.a / r.q - r.b)); r.b += w * r.a; s += band * r.much; }
    out[i] = Math.tanh(s * 1.6) * env; peak = Math.max(peak, Math.abs(out[i]));
  }
  for (let i = 0; i < n; i++) out[i] = (out[i] / peak) * 0.9; return out;
}
