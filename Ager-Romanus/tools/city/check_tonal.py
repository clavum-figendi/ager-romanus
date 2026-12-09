"""Fails if any shipped sound holds a near-pure tone in the whistle register. Requires NumPy and ffmpeg.

A frame counts when one spectral peak between 600 Hz and 6 kHz carries most of that band and the band carries a
good part of the whole signal. A run of such frames longer than LIMIT seconds is a whistle. Recorded music may hold a
flute note for MUSIC_LIMIT seconds; pieces with longer ones are not shipped."""
import subprocess, sys
from pathlib import Path
import numpy as np

ROOT = Path(__file__).resolve().parents[2]
RATE, FRAME, HOP, LIMIT, MUSIC_LIMIT = 16000, 512, 128, .15, .6


def runs(path):
    raw = subprocess.run(['ffmpeg', '-v', 'quiet', '-i', str(path), '-ac', '1', '-ar', str(RATE), '-f', 's16le', '-'], capture_output=True, check=True).stdout
    x = np.frombuffer(raw, dtype=np.int16).astype(np.float32) / 32768
    frames = np.lib.stride_tricks.sliding_window_view(x, FRAME)[::HOP] * np.hanning(FRAME)
    power = np.abs(np.fft.rfft(frames, axis=1)) ** 2
    freq = np.fft.rfftfreq(FRAME, 1 / RATE)
    band = power[:, (freq >= 600) & (freq <= 6000)]
    total, inside = power.sum(1) + 1e-12, band.sum(1) + 1e-12
    peak, rows = band.argmax(1), np.arange(len(band))
    near = sum(band[rows, np.clip(peak + d, 0, band.shape[1] - 1)] for d in (-1, 0, 1))
    tonal = (near / inside > .5) & (inside / total > .4) & (total > np.percentile(total, 95) * .02)
    longest = count = 0
    for hit in tonal:
        count = count + 1 if hit else 0
        longest = max(longest, count)
    return longest * HOP / RATE


if __name__ == '__main__':
    failed = False
    for path in sorted((ROOT / 'assets/city/audio').glob('*.ogg')) + sorted((ROOT / 'assets/audio-0ad').rglob('*.ogg')):
        longest = runs(path)
        verdict = 'ok' if longest <= (MUSIC_LIMIT if 'music' in path.parts else LIMIT) else 'WHISTLE'
        failed |= verdict == 'WHISTLE'
        print(f'{path.relative_to(ROOT)!s:60s} longest pure tone {longest:.2f}s  {verdict}')
    sys.exit(1 if failed else 0)
