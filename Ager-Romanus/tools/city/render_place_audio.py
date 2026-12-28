"""Render the seven original pieces that belong to a kind of place: house, street, forum, temple, tavern, country, sea.
They use the instrument models of render_audio.py: plucked lyre and kithara, the double reed pipe (tibia), frame drum, small bronzes and
the horn. Melodies are written in scale degrees over a drone or a walking bass, as nothing is known of Roman harmony.
Requires NumPy, SciPy and ffmpeg."""
import sys

import numpy as np

import render_audio as f

DORIAN, PHRYGIAN, LYDIAN, MIXO, AEOLIAN = [0, 2, 3, 5, 7, 9, 10], [0, 1, 3, 5, 7, 8, 10], [0, 2, 4, 5, 7, 9, 11], [0, 2, 4, 5, 7, 9, 10], [0, 2, 3, 5, 7, 8, 10]
R = None  # a rest


def lyre(note, length): return f.string(note, min(2.6, length + .9))
def bass(note, length): return f.string(note, min(3.4, length + 1.4), True)
def pipe(note, length): return f.reed(f.pitch(note), max(.12, length * .94))
def bronze(freq, tail=.5): return f.impact([freq, 2.73 * freq, 4.22 * freq], tail * 3, tail)
def clap(): return f.impact([1180, 1930, 2870], .16, .018)
def rattle(length=.12): return f.noise(f.seconds(length), 2600, 8200) * f.env(f.seconds(length), .004, length * .3)


class Piece:
    """A sheet of so many beats at a tempo, on which the voices write."""

    def __init__(self, tempo, tonic, scale, beats, seed):
        f.rng = np.random.default_rng(seed)
        self.beat, self.tonic, self.scale = 60 / tempo, tonic, scale
        self.buf = np.zeros((round((beats * self.beat + 4.2) * f.SR), 2), dtype=np.float32)

    def note(self, degree): return self.tonic + 12 * (degree // 7) + self.scale[degree % 7]

    def put(self, wave, at, amp, pan=0.): f.mix(self.buf, wave, .15 + at * self.beat + f.rng.uniform(0, .012), amp, pan)

    def line(self, voice, at, notes, amp, pan=0., up=0, grace=False):
        """Notes as (degree, beats); `grace` leans on long notes from the step above. Returns the beat after the line."""
        for degree, beats in notes:
            if degree is not R:
                note, seconds = self.note(degree) + up, beats * self.beat
                if grace and beats >= 2:
                    self.put(voice(self.note(degree + 1) + up, .1), at, amp * .6, pan)
                    self.put(voice(note, seconds - .1), at + .1 / self.beat, amp, pan)
                else:
                    self.put(voice(note, seconds), at, amp * f.rng.uniform(.9, 1), pan)
            at += beats
        return at

    def close(self, key, room=1.):
        dry = self.buf.copy()
        for delay, amount in [(.033, .085), (.061, .10), (.12, .067), (.183, .049), (.287, .033), (.41, .022), (.531, .017)]:
            n = round(f.SR * delay)
            self.buf[n:] += dry[:-n, ::-1] * amount * room
        f.encode(key, self.buf, codec=('libopus', '-b:a', '40k', '-ar', '48000', '-fflags', '+bitexact', '-flags:a', '+bitexact'))


def house():
    """The open court: a lyre alone, much silence, a pipe far off for one verse."""
    p = Piece(58, 50, DORIAN, 88, 3101)
    a = [(4, 1.5), (5, .5), (4, 1), (2, 1), (3, 2), (1, 1), (R, 1), (2, 1), (3, .5), (2, .5), (1, 1), (-1, 1), (0, 3), (R, 1)]
    b = [(7, 2), (6, 1), (5, 1), (4, 1.5), (3, .5), (4, 2), (5, 1), (4, .5), (3, .5), (2, 1), (1, 1), (2, 3), (R, 1)]
    c = [(2, 1), (4, 1), (5, 1), (4, 1), (3, 1.5), (2, .5), (1, 2), (0, 1), (1, .5), (2, .5), (-1, 2), (0, 4)]
    roots = [0, -3, -2, 0, 0, 3, 1, 0]
    for bar in range(21):
        at, root = 2 + bar * 4, roots[bar % 8]
        p.put(bass(p.note(root), 3), at, .3, -.16)
        for step, d in enumerate([4, 7, 9, 7]):
            if (bar + step) % 4 != 3: p.put(lyre(p.note(root + d), 1.2), at + 1 + step * .75, .13, -.38)
    for verse, at in [(a, 6), (b, 22), (a, 38), (c, 54), (a, 70)]: p.line(lyre, at, verse, .33, .24, 12)
    p.line(pipe, 54, c, .05, -.45)
    p.close('atrium', 1.25)


def street():
    """Stepping stones: a rocking six with frame drum and rattle, and a tune passed between lyre and pipe."""
    p = Piece(212, 55, MIXO, 300, 3102)
    a = [(0, 2), (1, 1), (2, 2), (4, 1), (3, 1), (2, 1), (1, 1), (2, 3)]
    b = [(4, 2), (5, 1), (4, 1), (3, 1), (2, 1), (3, 2), (1, 1), (0, 3)]
    c = [(7, 2), (6, 1), (5, 2), (4, 1), (5, 1), (4, 1), (3, 1), (4, 3)]
    d = [(4, 1), (3, 1), (2, 1), (3, 2), (1, 1), (2, 1), (1, 1), (-1, 1), (0, 3)]
    song = [a, b, a, d, c, b, c, d]
    for bar in range(48):
        at, phase = 6 + bar * 6, bar // 8
        root = [0, 0, 3, 0, 4, 3, -1, 0][bar % 8]
        p.put(bass(p.note(root) - 12, 1), at, .3, -.1); p.put(lyre(p.note(root + 4), .5), at + 3, .15, -.35)
        for step in (1, 2, 4, 5): p.put(lyre(p.note(root + [0, 2, 4, 0, 2, 4][step]), .3), at + step, .1, -.42)
        if phase:
            p.put(f.drum(True), at, .24, -.06); p.put(f.drum(False), at + 3, .13, .2); p.put(f.drum(False), at + 5, .08, .2)
            if phase % 2: p.put(rattle(), at + 2, .06, .42); p.put(rattle(), at + 5, .07, .42)
    for turn in range(24):
        voice, amp, pan, up = (pipe, .085, -.2, 0) if turn // 4 in (2, 4) else (lyre, .32, .26, 12)
        p.line(voice, 6 + turn * 12, song[turn % 8], amp, pan, up)
        if turn // 4 == 5: p.line(pipe, 6 + turn * 12, song[turn % 8], .055, -.3)
    p.put(bass(43, 3), 294, .34)
    p.close('via')


def forum():
    """The speaker's step: two pipes, one holding the drone, over a slow tread; a horn opens each part."""
    p = Piece(70, 45, AEOLIAN, 104, 3103)
    a = [(4, 2), (5, 1), (4, 1), (3, 1.5), (2, .5), (3, 2), (4, 1), (3, 1), (2, 1), (1, 1), (0, 3), (R, 1)]
    b = [(7, 2), (6, 1), (5, 1), (4, 1), (5, 1), (4, 2), (3, 1), (4, .5), (3, .5), (2, 1), (1, 1), (0, 3), (R, 1)]
    for part, at in enumerate([0, 32, 64]):
        p.put(f.brass(f.pitch(45), 1.5), at, .2, -.3); p.put(f.brass(f.pitch(52), 2.1), at + 2, .2, .3)
    for bar in range(25):
        at = 4 + bar * 4; root = [0, 0, -2, 0, 3, 3, -3, 0][bar % 8]
        p.put(bass(p.note(root), 2), at, .34, -.12); p.put(bass(p.note(root + 4), 1), at + 2, .2, -.2)
        p.put(f.drum(True), at, .22, 0)
        if bar >= 8: p.put(f.drum(True), at + 2, .13, 0); p.put(f.drum(False), at + 3, .07, .2)
        for step in range(4): p.put(lyre(p.note(root + 7 + [0, 2, 4, 2][step]), .6), at + step + .5, .11, .4)
    for verse, at in [(a, 8), (b, 24), (a, 40), (b, 56), (b, 72), (a, 88)]:
        p.line(pipe, at, verse, .085, .12, 12, True)
        for held in range(4): p.put(pipe(p.note(0) + 12, 3.8 * p.beat), at + held * 4, .036, -.3)
        if at >= 56: p.line(lyre, at, verse, .24, .3, 12)
    p.close('rostra', 1.3)


def temple():
    """Incense: a pipe by itself, a bronze struck now and then, one low string."""
    p = Piece(48, 48, PHRYGIAN, 72, 3104)
    lines = [[(0, 3), (1, 1), (2, 2), (1, 1), (0, 3), (R, 2)], [(2, 2), (3, 1), (4, 3), (3, 1), (2, 1), (1, 2), (R, 2)],
             [(4, 2), (5, 1), (4, 1), (3, 1), (2, 1), (3, 2), (1, 1), (0, 3)], [(2, 1), (1, 1), (0, 2), (-1, 1), (0, 5), (R, 2)]]
    for i in range(7): p.put(bronze([291, 388, 291, 327][i % 4], .8), i * 10, .16, (-1) ** i * .35)
    for i in range(18): p.put(bass(p.note(0 if i % 3 else -3), 4), 2 + i * 4, .28, -.1)
    for i, at in enumerate([4, 18, 32, 44, 56]):
        p.line(pipe, at, lines[i % 4], .09, (-1) ** i * .16, 0, True)
        p.line(lyre, at + 1, lines[(i + 1) % 4][::3], .15, .34, 12)
    p.close('ara', 1.7)


def tavern():
    """Dice and must: a quick two with foot-clapper and drum, the pipe cheeky above the lyre."""
    p = Piece(132, 52, DORIAN, 200, 3105)
    a = [(0, 1), (2, .5), (3, .5), (4, 1), (4, 1), (5, .5), (4, .5), (3, .5), (2, .5), (3, 2)]
    b = [(4, 1), (3, .5), (2, .5), (1, 1), (3, 1), (2, .5), (1, .5), (0, .5), (-1, .5), (0, 2)]
    c = [(7, .5), (7, .5), (6, .5), (5, .5), (6, 1), (4, 1), (5, .5), (5, .5), (4, .5), (3, .5), (4, 2)]
    song = [a, b, a, b, c, a, c, b]
    for bar in range(98):
        at, root, phase = 2 + bar * 2, [0, 0, 3, 0, -1, -1, 0, 0][bar % 8], bar // 16
        p.put(bass(p.note(root), .6), at, .28, -.12); p.put(lyre(p.note(root + 4), .3), at + 1, .16, -.3); p.put(lyre(p.note(root + 7), .3), at + 1, .1, -.4)
        if phase: p.put(f.drum(True), at, .2, 0); p.put(clap(), at + 1, .075, .36)
        if phase % 2: p.put(f.drum(False), at + 1.5, .09, .2)
    for turn in range(24):
        voice, amp, pan, up = (pipe, .08, .1, 0) if turn // 4 in (1, 3, 5) else (lyre, .3, .24, 12)
        p.line(voice, 2 + turn * 8, song[turn % 8], amp, pan, up)
        if turn // 4 in (3, 5): p.line(lyre, 2 + turn * 8, song[turn % 8], .2, .32, 12)
    p.put(bass(40, 2), 196, .34)
    p.close('caupona', .8)


def country():
    """Furrow and fallow: a slow three; lyre and pipe call to each other across a field."""
    p = Piece(84, 53, LYDIAN, 132, 3106)
    a = [(4, 1.5), (3, .5), (2, 1), (4, 2), (R, 1), (5, 1), (4, 1), (2, 1), (3, 3)]
    b = [(2, 1.5), (3, .5), (4, 1), (2, 1), (1, 1), (-2, 1), (0, 3), (R, 3)]
    c = [(7, 1.5), (6, .5), (5, 1), (4, 3), (5, 1), (4, .5), (3, .5), (2, 1), (1, 3)]
    for bar in range(42):
        at, root = 2 + bar * 3, [0, 0, 3, 0, 4, 1, 0, 0][bar % 8]
        p.put(bass(p.note(root) - 12, 2), at, .3, -.14)
        for step, d in enumerate([4, 7, 9, 7, 4]):
            if (bar * 2 + step) % 5: p.put(lyre(p.note(root + d) - 12, .8), at + .5 + step * .5, .13, -.36)
    for turn, (verse, voice) in enumerate([(a, lyre), (b, lyre), (a, pipe), (b, lyre), (c, lyre), (b, pipe), (c, lyre), (a, pipe), (b, lyre)]):
        p.line(voice, 8 + turn * 12, verse, .3 if voice is lyre else .07, .24 if voice is lyre else -.34, 0, voice is pipe)
    p.close('ager', 1.1)


def sea():
    """The coasting ship: rolling low strings in six, an oar beat, a long tune."""
    p = Piece(150, 47, AEOLIAN, 264, 3107)
    a = [(4, 5), (3, 1), (2, 3), (4, 3), (5, 5), (4, 1), (3, 6)]
    b = [(7, 5), (6, 1), (5, 3), (4, 3), (3, 4), (2, 2), (4, 6)]
    c = [(4, 3), (3, 3), (2, 4), (1, 2), (2, 3), (1, 3), (0, 6)]
    for bar in range(43):
        at, root = 2 + bar * 6, [0, 0, -2, -2, 3, 3, -3, 0][bar % 8]
        for step, d in enumerate([0, 4, 7, 9, 7, 4]): p.put((bass if step == 0 else lyre)(p.note(root + d), .9), at + step, .3 if step == 0 else .14, -.3 + step * .1)
        if 8 <= bar < 40: p.put(f.drum(True), at, .17, 0); p.put(f.noise(f.seconds(.9), 180, 1500) * f.env(f.seconds(.9), .18, .24), at + 2.4, .05, .3)
    for verse, at in [(a, 14), (c, 38), (a, 62), (b, 86), (c, 110), (b, 134), (a, 158), (c, 182), (a, 206), (c, 230)]:
        p.line(lyre, at, verse, .32, .22, 12)
        if at in (86, 134, 206): p.line(pipe, at, verse, .06, -.24, 0, True)
    p.close('mare', 1.2)


PIECES = {'atrium': house, 'via': street, 'rostra': forum, 'ara': temple, 'caupona': tavern, 'ager': country, 'mare': sea}
if __name__ == '__main__':
    f.OUT.mkdir(parents=True, exist_ok=True)
    for name in sys.argv[1:] or PIECES: PIECES[name]()
