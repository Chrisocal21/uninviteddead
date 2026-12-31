"""Recordings Chris can listen to in "Try things out" (docs/TRY_OUT.md): cut to a seamless loop, high-passed at 40 Hz and levelled to -20 dBFS RMS like the others, so no choice wins by being louder.
From the sounds of Blanket (github.com/rafaelmardojai/blanket, SOUNDS_LICENSING.md). The license of each was read on its own page on Dec 31, 2026.
python3 tools/assets/try_sounds.py <blanket>/data/resources/sounds"""
import subprocess, sys
from pathlib import Path
import numpy as np

OUT = Path(__file__).parents[2] / 'game/public/assets/audio/try'
RATE, FADE = 44100, 3
# name: file, from (s), length of the loop (s)
SOUNDS = {'rain_rec': ('rain', 20, 45), 'wind_field': ('wind', 0, 11.5), 'stream': ('stream', 30, 45), 'crickets': ('summer-night', 0, 45)}

def read(p: Path, start: float, long: float) -> np.ndarray:
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-ss', str(start), '-t', str(long), '-i', str(p), '-af', 'highpass=f=40', '-f', 'f32le', '-ac', '2', '-ar', str(RATE), '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, 2).copy()

for name, (src, start, long) in SOUNDS.items():
    a = read(Path(sys.argv[1]) / f'{src}.ogg', start, long + FADE); n = min(len(a) - FADE * RATE, int(long * RATE)); f = FADE * RATE
    t = np.linspace(0, np.pi / 2, f, dtype=np.float32)[:, None]
    loop = a[:n].copy(); loop[:f] = a[:f] * np.sin(t) + a[n:n + f] * np.cos(t)  # its end runs into its start
    loop *= 10 ** (-20 / 20) / np.sqrt(np.mean(loop ** 2))
    peak = 10 ** (-1 / 20); loud = np.abs(loop) > peak * 0.7; k = peak * 0.7
    loop[loud] = np.sign(loop[loud]) * (k + (peak - k) * np.tanh((np.abs(loop[loud]) - k) / (peak - k)))  # the few loudest drops, rounded off
    OUT.mkdir(parents=True, exist_ok=True)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ac', '2', '-ar', str(RATE), '-i', '-', '-c:a', 'libvorbis', '-q:a', '3', str(OUT / f'{name}.ogg')], input=loop.astype(np.float32).tobytes(), check=True)
    print(name, round(n / RATE, 1), 's', round(20 * np.log10(np.sqrt(np.mean(loop ** 2))), 1), 'dB RMS', round(float(np.abs(loop).max()), 2), 'peak', (OUT / f'{name}.ogg').stat().st_size // 1024, 'KB')
