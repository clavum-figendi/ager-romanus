#!/usr/bin/env python3
"""Render the music of the plays: two tibiae and the foot-clapper that kept their time. Requires NumPy, SciPy and FFmpeg with libvorbis.

What is known of it: one man played two reed pipes at once, equal or unequal, and the notices of Terence's plays name him, Flaccus, a slave of
Claudius. The scabellum, a hinged clapper under his foot, marked the beat (Cicero, For Caelius 65). Pipes of a cylindrical bore with a double reed
sound the odd partials more than the even ones. Not a note of the music is left. The rhythms here are those of the verse: the trochaic septenarius of
comic song, with a long now and then broken into two shorts, and the marching anapaests of tragedy. The tunes are made up.
"""
from pathlib import Path
import hashlib, json, subprocess
import numpy as np
from scipy.signal import butter, fftconvolve, sosfilt

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'assets/stage-music'
RATE = 44100
rng = np.random.default_rng(240)
TAU = 2 * np.pi


def band(n, low, high):
    noise = sosfilt(butter(2, [low, high], fs=RATE, btype='bandpass', output='sos'), rng.normal(size=n))
    return noise / (noise.std() + 1e-9)


def slow(n, hz):
    """Unsteadiness of a breath: noise below a few hertz, one unit loud."""
    noise = sosfilt(butter(2, hz, fs=RATE, output='sos'), rng.normal(size=n + RATE))[RATE:]
    return noise / (noise.std() + 1e-9)


def tibia(hz, seconds, breath=1.0):
    n = round(seconds * RATE)
    t = np.arange(n) / RATE
    vibrato = .0042 * np.clip((t - .22) / .3, 0, 1) * np.sin(TAU * 5.1 * t + rng.uniform(0, TAU))
    bend = -.021 * np.exp(-t / .028) + vibrato + .0011 * slow(n, 6)
    phase = TAU * hz * np.cumsum(1 + bend) / RATE
    y = np.zeros(n)
    for k in range(1, min(22, int(11000 / hz)) + 1):
        f = k * hz
        reed = (1 if k % 2 else .46) / k ** .82
        bore = .35 + np.exp(-((f - 980) / 520) ** 2) + .55 * np.exp(-((f - 2350) / 640) ** 2) + .16 * np.exp(-((f - 3900) / 900) ** 2)
        y += reed * bore * np.sin(k * phase + rng.uniform(0, .5)) * (1 + .04 * slow(n, 24))
    y /= np.sqrt((y ** 2).mean()) + 1e-9
    y += .055 * band(n, 1500, 6800) * (1 + 2.6 * np.exp(-t / .02))
    swell = np.clip(t / .032, 0, 1) ** 1.4 * (1 + .28 * np.exp(-t / .07)) * (1 - .16 * t / seconds)
    return y * swell * np.clip((seconds - t) / .055, 0, 1) * breath


def clapper(level=1.0):
    n = round(.34 * RATE)
    t = np.arange(n) / RATE
    y = np.zeros(n)
    for f, a, d in [(214, 1, .034), (331, .7, .026), (612, .5, .018), (1180, .26, .011), (2710, .14, .05), (4030, .08, .042)]:
        y += a * np.sin(TAU * f * rng.uniform(.985, 1.015) * t) * np.exp(-t / d)
    return level * (y + .5 * band(n, 300, 5200) * np.exp(-t / .006)) * np.clip(t / .0008, 0, 1)


def drum(level=1.0):
    n = round(.9 * RATE)
    t = np.arange(n) / RATE
    y = sum(a * np.sin(TAU * f * (t + .012 * (1 - np.exp(-t / .03)))) * np.exp(-t / d) for f, a, d in [(82, 1, .2), (131, .5, .13), (176, .3, .08)])
    return level * (y + .16 * band(n, 90, 900) * np.exp(-t / .02)) * np.clip(t / .003, 0, 1)


class Piece:
    def __init__(self, seconds):
        self.track = np.zeros((round(seconds * RATE), 2))

    def put(self, at, sound, level, pan=0.0):
        i = max(0, round(at * RATE))
        room = self.track[i:i + len(sound)]
        room += (sound[:len(room), None] * level) * np.sqrt([(1 - pan) / 2, (1 + pan) / 2])

    def save(self, name, level):
        """A wooden front behind the players and houses across the square."""
        n = round(1.1 * RATE)
        t = np.arange(n) / RATE
        wet = []
        for side in range(2):
            local = np.random.default_rng(side + 5)
            tail = local.normal(size=n) * np.exp(-t / .21) * .011
            tail[:300] = 0
            for ms, a in [(11, .24), (23, -.15), (41, .12), (87, .08), (131, .05)]:
                tail[round((ms + side * 1.7) * RATE / 1000)] += a
            tail[0] = 1
            wet.append(fftconvolve(self.track[:, side], tail)[:len(self.track)])
        y = np.stack(wet, 1)
        y *= .8 / np.abs(y).max()
        y = np.tanh(1.5 * y) / np.tanh(1.5) * level
        m = round(1.6 * RATE)
        y[-m:] *= np.linspace(1, 0, m)[:, None] ** 1.3
        path = OUT / f'{name}.ogg'
        subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-f', 'f32le', '-ar', str(RATE), '-ac', '2', '-i', 'pipe:0', '-map_metadata', '-1', '-fflags', '+bitexact', '-flags', '+bitexact',
                        '-c:a', 'libvorbis', '-q:a', '4', str(path)], input=y.astype('<f4').tobytes(), check=True)
        data = path.read_bytes()
        return {'file': path.name, 'seconds': round(len(y) / RATE, 1), 'bytes': len(data), 'sha256': hashlib.sha256(data).hexdigest()}


def pitch(root, scale, degree):
    octave, step = divmod(degree, 7)
    return root * 2 ** (octave + scale[step] / 12)


def comedy():
    """Trochaic septenarii: long short long long, three times and a half, with a breath in the middle of the line."""
    scale, root, short = [0, 2, 4, 5, 7, 9, 10], 196.0, .148
    feet = [2, 1, 2, 2, 2, 1, 2, 2, 2, 1, 2, 2, 2, 1, 2]
    a = [4, 3, 4, 5, 4, 3, 2, 4, 5, 4, 3, 2, 1, 2, 0]
    b = [0, 1, 2, 4, 3, 2, 1, 2, 4, 3, 2, 1, 0, 1, 0]
    c = [7, 6, 5, 4, 5, 4, 3, 5, 4, 3, 2, 1, 2, 3, 4]
    d = [2, 2, 3, 4, 5, 5, 4, 2, 3, 2, 1, 0, 1, 2, 0]
    e = [4, 5, 7, 9, 8, 7, 5, 7, 6, 5, 4, 2, 3, 1, 0]
    song = [(a, 0), (b, 0), (a, 0), (d, 0), (c, 0), (c, 0), (e, 0), (b, 0), (a, 7), (d, 0), (e, 0), (b, 0), (d, 0)]
    line = (sum(feet) + 1) * short
    p = Piece(line * len(song) + 2.6)
    for verse, (tune, lift) in enumerate(song):
        at = .06 + verse * line
        for i, (beats, degree) in enumerate(zip(feet, tune)):
            seconds, hz = beats * short, pitch(root, scale, degree + lift)
            start = at + rng.uniform(-.008, .008)
            if beats == 2 and i % 4 == 2 and verse % 3 == 1:
                p.put(start, tibia(hz, short * .94), .3, .3)
                p.put(start + short, tibia(pitch(root, scale, degree + lift + 1), short * .94), .27, .3)
            else:
                p.put(start, tibia(hz, seconds * (.9 if beats == 2 else .84), 1.06 if i % 4 == 0 else .92), .3, .3)
            if i % 4 == 0:
                under = pitch(root, scale, [0, 0, 4, 0][(i // 4 + verse) % 4]) / 2
                p.put(start, tibia(under, min(short * 6.6, line - (start - at) - .02), .8), .2, -.34)
                p.put(start, clapper(), .42 if verse else .3, -.05)
            elif i % 4 == 2 and verse > 1:
                p.put(start, clapper(.55), .3, .05)
            if verse in (4, 5, 8, 10) and beats == 1:
                p.put(start, clapper(.3), .3, .2)
            at += seconds
    p.put(.06 + len(song) * line, tibia(root, 1.5), .3, .3)
    p.put(.06 + len(song) * line, tibia(root / 2, 1.6, .9), .22, -.34)
    p.put(.06 + len(song) * line, clapper(), .44)
    return p.save('comedy', .49)


def tragedy():
    """Anapaestic dimeters, short short long four times, over a pipe that holds its note."""
    scale, root, short = [0, 1, 3, 5, 7, 8, 10], 146.83, .335
    march = [1, 1, 2] * 4
    lines = [
        ([4, 4, 4, 5, 4, 3, 4, 3, 2, 3, 2, 1], 0), ([2, 3, 4, 3, 2, 1, 2, 1, 0, 1, 1, 0], 0),
        ([4, 5, 7, 6, 5, 4, 5, 4, 3, 2, 3, 4], 3), ([7, 7, 8, 7, 6, 5, 6, 5, 4, 3, 2, 1], 0),
        ([0, 1, 2, 4, 3, 2, 1, 2, 1, 0, 1, 0], 4), ([4, 4, 5, 7, 6, 5, 6, 5, 4, 5, 4, 3], 3),
        ([2, 3, 4, 5, 4, 3, 4, 3, 2, 3, 2, 1], 0), ([4, 3, 2, 3, 2, 1, 2, 1, 0, -1, 0, 0], 0)]
    line = sum(march) * short + short
    p = Piece(line * len(lines) + 3.4)
    for verse, (tune, ground) in enumerate(lines):
        at = .1 + verse * line
        hold = pitch(root, scale, ground) / 2
        p.put(at - .03, tibia(hold, line * .97, .82), .24, -.36)
        p.put(at, drum(), .5, -.1)
        p.put(at + 8 * short, drum(.7), .5, -.1)
        for i, (beats, degree) in enumerate(zip(march, tune)):
            seconds, last = beats * short, i == len(march) - 1
            start = at + rng.uniform(-.012, .012)
            hz = pitch(root, scale, degree)
            if beats == 2 and i % 6 == 5 and not last:
                p.put(start, tibia(pitch(root, scale, degree + 1), .11, .8), .26, .28)
                p.put(start + .1, tibia(hz, seconds - .13), .31, .28)
            else:
                p.put(start, tibia(hz, seconds * (1.4 if last else .96), 1.05 if beats == 2 else .88), .31, .28)
            at += seconds
    end = .1 + len(lines) * line
    p.put(end, tibia(root, 2.4, .8), .28, .28)
    p.put(end, tibia(root / 2, 2.6, .8), .24, -.36)
    p.put(end, drum(.8), .5)
    return p.save('tragedy', .45)


if __name__ == '__main__':
    OUT.mkdir(parents=True, exist_ok=True)
    pieces = {'ar-score-comedy': {'title': 'Septenarii', **comedy()}, 'ar-score-tragedy': {'title': 'Anapaests', **tragedy()}}
    (OUT / 'intake.json').write_text(json.dumps({'origin': 'Rendered by tools/render-stage-music.py for this game', 'clips': pieces}, indent=2) + '\n')
    print(json.dumps(pieces, indent=1))
