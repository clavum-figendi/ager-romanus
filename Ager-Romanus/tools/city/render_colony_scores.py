"""Three regional pieces for the colonies of 5.1, made with the instruments of render_audio.py: Paean in Fives, Three Pipes and Two Horns.

They are kept out of render_regional_audio.py because every piece there draws on one row of chance numbers, and a new one would change its neighbours.
"""
import numpy as np
import render_audio as f


def reed(midi, length, attack=.02):
    """A cane pipe with a single reed: odd harmonics from the narrow straight bore, a buzz that is never quite steady, and breath."""
    t, hz = f.seconds(length), f.pitch(midi)
    phase = 2 * np.pi * hz * t + .0035 * np.sin(2 * np.pi * 5.3 * t) + np.cumsum(f.noise(t, 2, 14)) * 2e-4
    wave = sum(np.sin(h * phase) / h ** (.95 if h % 2 else 1.75) for h in range(1, min(18, int(11000 / hz))))
    return (wave * (1 + .07 * f.noise(t, 18, 60)) + .035 * f.noise(t, 900, 5200)) * np.minimum(1, t / attack) * np.minimum(1, (t[-1] - t) / .03)


def ox_horn(midi, length):
    """The game's blown horn, roughened: an ox horn with its tip sawn off has as much breath in it as brightness."""
    t = f.seconds(length)
    return f.brass(f.pitch(midi), length) * (1 + .12 * f.noise(t, 20, 70)) + .08 * f.noise(t, 350, 2400) * np.minimum(1, t / .05) * np.minimum(1, (length - t) / .12)


def ladder(tonic, scale):
    """The note at a degree of a scale of any length."""
    return lambda i: tonic + 12 * (i // len(scale)) + scale[i % len(scale)]


def echoes(buf, *taps):
    """Early echoes, each crossed to the other ear."""
    dry = buf.copy()
    for delay, amount in taps:
        n = round(f.SR * delay); buf[n:] += dry[:-n, ::-1] * amount


def triple_pipe(key, tempo, tonic, scale, low, tune, answer, rounds=3):
    """One breath from end to end: a drone, a low pipe that goes round its few notes, and a high pipe that has the tune. Pairs are (degree, beats)."""
    beat, phrases, degree = 60 / tempo, [tune, tune, answer, tune] * rounds, ladder(tonic, scale)
    span = sum(b for p in phrases for bar in p for _, b in bar) * beat
    buf = np.zeros((round((span + 5) * f.SR), 2), dtype=np.float32)
    f.mix(buf, reed(tonic - 12, span + 3.4, .7), .1, .20, -.05)
    high = [n for p in phrases for bar in p for n in bar]
    for up, notes, level, pan in ((0, low * (int(span / beat / sum(b for _, b in low)) + 1), .15, -.4), (12, high, .17, .4)):
        at = 1.6
        for i, (d, beats) in enumerate(notes):
            if at >= span + 1.6: break
            # The breath never stops: each note runs into the next, and a repeated one is parted by a flick of the finger.
            f.mix(buf, reed(degree(d) + up, beats * beat + .03, .008), at, level * (1.12 if i % 4 == 0 else 1), pan)
            at += beats * beat
    echoes(buf, (.041, .12), (.073, .09), (.131, .06), (.21, .035))
    for side in range(2): buf[:, side] = f.signal.sosfilt(f.signal.butter(1, 2600, fs=f.SR, output='sos'), buf[:, side])  # heard across a square, not at the player's elbow
    f.encode(key, buf, .3)


def two_horns(key, tempo, tonic, scale, harmony, theme, answer, calls, bars=32):
    """Two herdsmen, each with a call of his own, and one flock of dull bells that drifts to whichever called last. Four beats to the bar."""
    beat, degree = 60 / tempo, ladder(tonic, scale)
    buf = np.zeros((round((bars * 4 * beat + 5) * f.SR), 2), dtype=np.float32)
    end = .12 + bars * 4 * beat
    for bar in range(bars):
        at, section, step = .12 + bar * 4 * beat, bar // 8, bar % 4
        side = -1 if bar // 4 % 2 == 0 else 1
        f.mix(buf, f.string(degree(harmony[bar % 8]) - 12, 2.6, True), at, .34, -.1)
        for k, i in enumerate((0, 2, 4, 2, 3, 2, 4, 1)):
            if section or k % 2 == 0: f.mix(buf, f.string(degree(harmony[bar % 8] + i), 1.7), at + k * beat / 2 + f.rng.uniform(.002, .02), f.rng.uniform(.12, .19), .3)
        if bar >= 4:
            f.mix(buf, f.drum(True), at, .22); f.mix(buf, f.drum(False), at + 2.5 * beat, .08, .15)
        if step == 0:
            pos = 0
            for up, beats in calls[bar // 4 % 2]: f.mix(buf, ox_horn(tonic + up, beats * beat * .94), at + pos * beat, .30 if side < 0 else .20, .78 * side); pos += beats
        elif bar > 4:
            pos = 0
            for d, beats in (answer if section % 2 else theme)[step - 1]:
                for up, tail, most, level in ((0, .9, 2.2, .32), (12, .3, 1.1, .1)): f.mix(buf, f.string(degree(d) + up, min(most, beats * beat + tail)), at + pos * beat + .03, level, -.25)
                pos += beats
        for _ in range(5 if section else 3):
            f.mix(buf, f.impact([f.rng.choice([386, 431, 477]) * k for k in (1, 1.83, 2.71, 3.9)], .34, .075), at + f.rng.uniform(0, 4 * beat), f.rng.uniform(.015, .04), np.clip(.7 * side * min(1, step / 2.5) + f.rng.uniform(-.3, .3), -1, 1))
    f.mix(buf, f.string(tonic, 3.2), end, .33); f.mix(buf, ox_horn(tonic, 1.6 * beat), end + beat, .12, -.8)
    echoes(buf, (.047, .09), (.089, .08), (.171, .07), (.31, .05), (.52, .03))
    f.encode(key, buf)


if __name__ == '__main__':
    # Buthrotum and Copia: the five-beat step of the Greek paean, long, short, long, as it is cut in stone at Delphi. The tune is new.
    f.score('five-beat-paean', 104, 50, [0, 2, 3, 5, 7, 9, 10], 5, [0, 3, 4, 0, 5, 3, 1, 0],
            [[(4, 2), (3, 1), (4, 2)], [(5, 2), (4, 1), (2, 2)], [(3, 2), (2, 1), (1, 1), (2, 1)], [(0, 2), (1, 1), (0, 2)]],
            [[(7, 2), (6, 1), (7, 2)], [(5, 2), (4, 1), (3, 1), (4, 1)], [(2, 2), (3, 1), (4, 2)], [(1, 2), (2, 1), (0, 2)]])
    # Turris: three pipes and one player, as a Sardinian bronze of the first Iron Age shows him. The notes are invented.
    triple_pipe('three-pipes', 112, 55, [0, 2, 4, 5, 7], [(0, 1.5), (2, .5), (1, 1), (2, 1), (0, 1), (3, .5), (2, .5)],
                [[(0, .5), (2, .5), (4, 1), (3, .5), (2, .5), (3, 1)], [(4, .5), (3, .5), (2, 1), (1, 1), (2, 1)], [(0, .5), (2, .5), (4, .5), (3, .5), (2, .5), (1, .5), (2, 1)], [(1, .5), (2, .5), (1, 1), (0, 2)]],
                [[(4, 1), (3, .5), (4, .5), (2, 1), (3, 1)], [(4, .5), (3, .5), (4, .5), (2, .5), (3, 2)], [(2, 1), (1, .5), (2, .5), (0, 1), (1, 1)], [(2, .5), (1, .5), (0, .5), (1, .5), (0, 2)]])
    # Aleria: in Corsica every herd ran to the sound of its own horn (Polybius 12.4). One calls long, short, long; the other short, short, long. The notes are invented.
    two_horns('two-horns', 86, 50, [0, 3, 5, 7, 10], [0, 0, 3, 0, 2, 0, 4, 0],
              [[(4, 1), (5, .5), (4, .5), (3, 2)], [(2, 1), (3, .5), (2, .5), (1, 2)], [(1, .5), (2, .5), (3, 1), (0, 2)]],
              [[(7, 1), (6, .5), (5, .5), (6, 2)], [(5, 1), (4, 1), (5, 2)], [(3, .5), (4, .5), (2, 1), (0, 2)]],
              [[(0, 2), (7, .5), (7, 1.5)], [(7, .5), (7, .5), (5, 2)]])
