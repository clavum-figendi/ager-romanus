"""Render the original score and foley. Requires NumPy, SciPy and ffmpeg."""
from pathlib import Path
import subprocess
import numpy as np
from scipy import signal

OUT = Path(__file__).resolve().parents[2] / 'assets/city/audio'
SR = 32000
rng = np.random.default_rng(240)


def seconds(duration):
    return np.arange(round(duration * SR)) / SR


def noise(t, lo, hi):
    sos = signal.butter(2, [lo, hi], btype='bandpass', fs=SR, output='sos')
    return signal.sosfilt(sos, rng.normal(0, 1, len(t)))


def env(t, attack, decay):
    return (1 - np.exp(-t / attack)) * np.exp(-t / decay)


def mix(buf, wave, at, amp, pan=0):
    start = round(at * SR)
    n = min(len(wave), len(buf) - start)
    if n <= 0: return
    angle = (pan + 1) * np.pi / 4
    buf[start:start+n, 0] += amp * np.cos(angle) * wave[:n]
    buf[start:start+n, 1] += amp * np.sin(angle) * wave[:n]


def pitch(midi):
    return 440 * 2 ** ((midi - 69) / 12)


def string(note, length, bass=False):
    """Damped, mildly inharmonic plucked courses and a short pick transient."""
    f = pitch(note)
    t = seconds(length)
    hit = rng.uniform(.16, .26)
    wave = np.zeros(len(t))
    for h in range(1, 11):
        a = np.sin(np.pi * h * hit) / (h ** 1.45)
        phase = 2*np.pi*f*h*(1 + .000035*h*h)*t
        # Higher courses die faster, so no note is left ringing as a bare fundamental.
        wave += a * (np.sin(phase) + .32*np.sin(phase*1.0015)) * np.exp(-t*(.8 if bass else 1.4)*(1+.38*h)*max(1,f/150)**1.6)
    return wave * (1-np.exp(-t/.003)) + .055*noise(t, 750, 4200)*np.exp(-t/.022)


def drum(low):
    t=seconds(.48)
    return np.sin(2*np.pi*((66 if low else 112)*t+1.7*(1-np.exp(-t/.018))))*env(t,.002,.104)+.42*noise(t,190,2300)*env(t,.001,.045)


def encode(key, samples, peak=.77, codec=('libvorbis', '-q:a', '3')):
    for channel in range(2):
        samples[:,channel]=signal.sosfilt(signal.butter(2,35,btype='highpass',fs=SR,output='sos'),samples[:,channel])
    samples *= peak/max(.001,np.max(np.abs(samples)))
    n=min(SR//30,len(samples)//3)
    samples[:n]*=np.linspace(0,1,n)[:,None]
    samples[-n:]*=np.linspace(1,0,n)[:,None]
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','2','-i','pipe:0','-map_metadata','-1','-c:a',*codec,str(OUT/(key+'.ogg'))],input=samples.astype('<f4').tobytes(),check=True)


# Written in scale degrees. A negative degree is a rest. Each pair is (degree, beats).
SCORES = [
    ('salt-road', 74, 50, [0,2,3,5,7,9,10], 4,
     [0,3,5,4,0,5,2,4],
     [[(4,1.5),(5,.5),(4,1),(2,1)],[(3,2),(1,1),(-1,1)],[(0,1),(2,.5),(3,.5),(4,2)],[(2,1),(1,1),(0,2)]],
     [[(7,2),(6,.5),(5,.5),(4,1)],[(5,1),(3,1),(2,2)],[(4,.5),(5,.5),(7,1),(6,1),(4,1)],[(3,2),(1,1),(-1,1)]]),
    ('olive-courts', 84, 55, [0,2,4,5,7,9,11], 3,
     [0,4,5,3,0,1,4,0],
     [[(2,1),(4,1.5),(3,.5)],[(1,2),(-1,1)],[(2,.5),(3,.5),(4,1),(7,1)],[(5,1),(4,1),(2,1)]],
     [[(5,1),(7,.5),(8,.5),(7,1)],[(4,1),(6,1),(5,1)],[(3,.5),(4,.5),(5,2)],[(1,1),(2,1),(0,1)]]),
    ('lamps-on-the-tiber', 66, 52, [0,1,3,5,7,8,10], 4,
     [0,1,3,0,5,3,1,0],
     [[(0,2),(1,1),(2,1)],[(4,2.5),(3,.5),(2,1)],[(1,1.5),(0,.5),(-1,2)],[(2,1),(1,1),(0,2)]],
     [[(4,1),(7,2),(6,1)],[(5,1.5),(4,.5),(3,2)],[(1,1),(3,1),(4,1),(2,1)],[(1,2),(0,2)]])
]


def score(key, tempo, tonic, scale, meter, harmony, theme, answer):
    beat=60/tempo
    bars=32
    buf=np.zeros((round((bars*meter*beat+3.5)*SR),2),dtype=np.float32)
    def degree(i): return tonic+12*(i//7)+scale[i%7]
    for bar in range(bars):
        start=bar*meter*beat+.12
        root=harmony[bar%8]
        section=bar//8
        mix(buf,string(degree(root)-12,2.5,True),start,.33,-.13)
        arp=([0,4,2,4,0,2,4,2] if key=='salt-road' else [0,2,4,7,4,2] if meter==3 else [0,4,7,4,2,0,4,2])
        for step in range(meter*2):
            if (bar+step)%9==0 or (section==0 and step%2):continue
            delta=rng.uniform(.002,.022)
            mix(buf,string(degree(root+arp[(step+section*2)%len(arp)]),1.9),start+step*beat/2+delta,rng.uniform(.14,.23),-.34)
        if bar>=2 and bar%8!=7:
            phrase=(answer if section in (1,2) else theme)[bar%4]
            pos=0
            for d,beats in phrase:
                if d>=0:
                    note=degree(d)+12
                    # The tune is plucked, never blown: a sustained near-pure tone reads as whistling.
                    mix(buf,string(note-12,min(2.4,beats*beat+1)),start+pos*beat+.035,.34,.28)
                    mix(buf,string(note,min(1.2,beats*beat+.4)),start+pos*beat+.035,.12,.34)
                    if section==2 and beats>=1:
                        mix(buf,string(degree(d+2),1.6),start+(pos+.5)*beat,.17,-.02)
                pos+=beats
        if key!='lamps-on-the-tiber' and section in (1,2):
            mix(buf,drum(True),start,.25,-.05)
            mix(buf,drum(False),start+(meter-1)*beat,.105,.2)
            if bar%2:mix(buf,noise(seconds(.21),3200,9000)*env(seconds(.21),.022,.056),start+(meter-.5)*beat,.065,.38)
    # A distinct closing tonic and a diffuse stereo stone-room response.
    mix(buf,string(tonic,3.1),bars*meter*beat,.35,-.1)
    dry=buf.copy()
    for delay,amount in [(.033,.085),(.061,.10),(.12,.067),(.183,.049),(.287,.033),(.41,.022),(.531,.017)]:
        n=round(SR*delay)
        buf[n:]+=dry[:-n,::-1]*amount
    encode(key,buf)


def impact(freqs,length=.45,tail=.12):
    t=seconds(length)
    w=sum(np.sin(2*np.pi*f*t)*np.exp(-t/(tail/(1+i*.15)))/(i+1) for i,f in enumerate(freqs))
    return w*(1-np.exp(-t/.0016))+.15*noise(t,1000,6000)*env(t,.0008,.008)


def water():
    """A splash: filtered noise only, with no pitched drip."""
    t=seconds(.29)
    f=rng.uniform(900,2400)
    return noise(t,f*.6,f*1.9)*env(t,.006,.06)


def voice():
    # Short nonlexical utterances with vowel transitions, never identifiable words.
    base=rng.uniform(99,220)
    duration=rng.uniform(.48,1.12)
    t=seconds(duration)
    src=signal.sawtooth(2*np.pi*np.cumsum(base*(1+.095*np.sin(t*6.5)+.045*np.sin(t*12.3)))/SR,.69)
    vowels=[(690,1450,2500),(440,1940,2700),(360,920,2240),(570,1150,2490)]
    out=np.zeros(len(t))
    for i in range(3):
        vowel=vowels[rng.integers(len(vowels))]
        window=np.exp(-((t/duration-(.18+i*.3))/.165)**2)
        for formant,gain in zip(vowel,[1,.55,.23]):
            b,a=signal.iirpeak(formant,formant/110,fs=SR)
            out+=window*gain*signal.lfilter(b,a,src)
    return out


def clip(key,length,events):
    buf=np.zeros((round(length*SR),2))
    for w,at,amp,pan in events:mix(buf,w,at,amp,pan)
    encode(key,buf,.72)


def effects():
    bell=lambda f:impact([f,2.73*f,4.22*f],1.9,.52)
    wood=lambda f:impact([f,1.71*f,2.8*f],.22,.03)
    coin=lambda f:impact([f,2.47*f,3.89*f],.38,.075)
    paper=lambda n:noise(seconds(n),600,6800)*env(seconds(n),.025,n*.24)*(1+.3*np.sin(seconds(n)*115))
    clip('tablet',.38,[(paper(.21),0,.62,0),(wood(360),.07,.62,.1)])
    clip('shut',.25,[(paper(.16),0,.25,.1),(wood(173),.09,.85,0)])
    clip('stylus',.23,[(paper(.14),0,.3,-.15),(wood(810),.075,.59,.06)])
    clip('coins',.77,[(coin(f),at,amp,pan) for f,at,amp,pan in [(1380,.01,.8,-.2),(1630,.09,.7,.13),(1190,.21,.55,.2),(1830,.31,.36,0)]])
    clip('mallet',.88,[(wood(115),.01,1,0),(wood(187),.21,.78,-.2),(impact([380,770,1230],.4,.055),.52,.5,.15)])
    clip('latch',.27,[(wood(225),.01,.85,0),(coin(690),.068,.28,.11)])
    clip('ratchet',.31,[(wood(410+i*70),i*.065,.75-i*.13,0) for i in range(3)])
    clip('sanctuary',4.8,[(bell(291),.05,.8,-.2),(bell(388),1.18,.38,.3),(bell(291),2.86,.3,-.25)])
    clip('fountain',5.2,[(water(),i*.105+rng.uniform(0,.085),rng.uniform(.13,.5),rng.uniform(-.6,.6)) for i in range(46)])
    clip('market',6.4,[(voice(),rng.uniform(.05,5.25),rng.uniform(.4,1),rng.uniform(-.8,.8)) for _ in range(42)]+[(wood(225),1.5,.058,.25),(coin(1150),3.2,.045,-.22)])
    clip('courtyard',4.4,[(voice(),i*.42,rng.uniform(.6,1),(-1)**i*.22) for i in range(8)]+[(wood(330),2.55,.048,.21)])
    clip('cartwheel',4.1,[(wood(rng.uniform(100,220)),i*.18+rng.uniform(0,.035),.27+.09*np.sin(i),.1*np.sin(i)) for i in range(20)]+[(paper(.33),i*.53,.14,-.2) for i in range(6)])
    clip('carpenter',3.8,[(wood(f),at,.9,-.1) for f,at in [(140,.15),(220,.4),(125,.86),(140,2.32),(180,2.65)]]+[(paper(.48),1.35,.44,.25),(paper(.36),1.79,.37,.2)])
    clip('pottery',3.5,[(impact([f,1.61*f,2.71*f],.5,.086),at,.6,.14*np.sin(at)) for at,f in [(.1,306),(.46,366),(1.8,255),(2.06,462),(2.9,330)]])
    clip('millstone',4.4,[(noise(seconds(.62),120,1900)*np.sin(np.linspace(0,np.pi,round(.62*SR)))**1.6,i*.61,.7,0) for i in range(6)])
    bleats=[]
    for start,f in [(.24,206),(2.23,175),(4.1,255)]:
        t=seconds(.78)
        phase=2*np.pi*np.cumsum(f*(1+.055*np.sin(2*np.pi*9*t)+.08*np.sin(t*5)))/SR
        w=(np.sin(phase)+.46*np.sin(3*phase)+.27*np.sin(5*phase))*np.sin(np.pi*t/.78)**1.4
        bleats.append((w,start,.37,.25*np.sin(start)))
    clip('flock',5.2,bleats)
    t=seconds(5)
    crackle=[(noise(t,120,1700)*np.sin(np.pi*t/5)**1.4,0,.027,0)]
    for _ in range(28):
        tt=seconds(.09)
        crackle.append((noise(tt,600,6400)*env(tt,.001,.015),rng.uniform(.15,4.75),rng.uniform(.09,.28),rng.uniform(-.6,.6)))
    clip('hearth',5,crackle)


def brass(freq, length):
    """A blown bronze horn: a full harmonic series under a breath of noise, low and never a bare tone."""
    t = seconds(length)
    swell = np.minimum(1, t / .09) * np.minimum(1, (length - t) / .16)
    phase = 2 * np.pi * np.cumsum(freq * (1 - .03 * np.exp(-t / .05) + .004 * np.sin(2 * np.pi * 5.1 * t))) / SR
    # The louder the note, the more of its upper harmonics sound.
    wave = sum(np.sin(h * phase + .7 * h) * swell ** (1 + .22 * h) / (h * (1 + (freq * h / 950) ** 2)) for h in range(1, 19) if freq * h < 3200)
    return wave * swell + .05 * noise(t, 300, 2600) * swell


def occasions():
    """Sounds for the town's occasions and its weather. Seeded apart, so the older clips keep their bytes."""
    global rng
    rng = np.random.default_rng(2401)
    bronze = lambda f: impact([f, 2.73*f, 4.22*f, 5.4*f], 1.1, .26)
    wood = lambda f: impact([f, 1.71*f, 2.8*f], .22, .03)
    rattle = lambda n: noise(seconds(n), 2600, 9000) * env(seconds(n), .004, n * .3)
    # A feast: frame drum in a rocking six, rattles on the off beats.
    beat, feast = .21, []
    for bar in range(3):
        for step, (low, amp) in enumerate([(True, 1), (False, .0), (False, .42), (True, .7), (False, .38), (False, .5)]):
            at = .05 + (bar * 6 + step) * beat
            if amp: feast.append((drum(low), at + rng.uniform(0, .008), amp * .8, -.12 if low else .16))
            if step in (2, 4, 5): feast.append((rattle(.11), at, .2 + .08 * (step == 5), .38))
    feast.append((drum(True), .05 + 18 * beat, 1, -.1)); feast.append((rattle(.3), .05 + 18 * beat, .3, .3))
    clip('tympanum', 4.6, feast)
    # The assembly: a murmur that gathers into a shout of many voices.
    crowd = []
    for _ in range(90):
        at = float(np.clip(rng.normal(2.9, 1.05), .05, 4.3))
        crowd.append((voice(), at, rng.uniform(.3, .7) * (.45 + .55 * np.exp(-((at - 3.1) / .8) ** 2)), rng.uniform(-.9, .9)))
    clip('assembly', 5.6, crowd + [(wood(rng.uniform(150, 260)), 3 + i * .09, .05, rng.uniform(-.5, .5)) for i in range(9)])
    # The alarm: bronze beaten fast and faster from the wall.
    at, strokes = .04, []
    for i in range(9):
        strokes.append((bronze(233 if i % 2 == 0 else 247), at, .9 - .03 * i, -.25 if i % 2 else .25)); strokes.append((drum(True), at, .3, 0))
        at += max(.2, .44 - .035 * i)
    clip('alarm', at + 1.1, strokes)
    # The horn of the levy: two calls, the second rising.
    clip('cornu', 4.3, [(brass(116.5, 1.25), .05, .9, -.1), (brass(116.5, .5), 1.5, .8, -.1), (brass(174.6, 1.7), 2.1, 1, .1)])
    # A death or a pestilence: three slow blows on a slack drum.
    clip('dirge', 4.4, [(drum(True), .05 + i * 1.25, .95 - .2 * i, 0) for i in range(3)] + [(noise(seconds(.9), 60, 420) * env(seconds(.9), .01, .3), .05 + i * 1.25, .3, 0) for i in range(3)])
    # Rain: a steady hiss that loops without a seam, and single drops on tile.
    t = seconds(6)
    drops = [(noise(seconds(.03), 1800, 7000) * env(seconds(.03), .0006, .006), rng.uniform(0, 5.9), rng.uniform(.05, .2), rng.uniform(-.9, .9)) for _ in range(260)]
    clip('rain', 6, [(noise(t, 700, 6500) * (1 + .12 * np.sin(2 * np.pi * t / 3)), 0, .11, -.3), (noise(t, 900, 7500) * (1 + .12 * np.cos(2 * np.pi * t / 2)), 0, .11, .3)] + drops)
    # Thunder a long way off: a low roll with no crack.
    t = seconds(5.5)
    clip('thunder', 5.5, [(noise(t, 28, 170) * env(t, .12, 1.3) * (1 + .5 * np.sin(2 * np.pi * 2.3 * t) * np.exp(-t / 2)), 0, 1, -.2), (noise(t, 60, 420) * env(t, .05, .5), .2, .35, .3)])


def reed(freq, length):
    """A double reed pipe: odd harmonics strongest, a slow waver, breath at the edges."""
    t = seconds(length)
    swell = np.minimum(1, t / .07) * np.minimum(1, (length - t) / .12)
    phase = 2 * np.pi * np.cumsum(freq * (1 + .003 * np.sin(2 * np.pi * 4.6 * t))) / SR
    wave = sum(np.sin(h * phase + .4 * h) / (h ** (1.1 if h % 2 else 1.7) * (1 + (freq * h / 2600) ** 2)) for h in range(1, 15) if freq * h < 6000)
    return (wave + .04 * noise(t, 900, 5200)) * swell


def ancient():
    """The song cut on the Seikilos stele (Tralles, first or second century AD), the oldest complete melody that survives.
    Pitches as they are read from the stone's notation; note lengths follow its long and short marks in a rocking six. Seeded apart."""
    global rng
    rng = np.random.default_rng(2402)
    A, B, Cs, D, E, G, Fs, Elow = 69, 71, 73, 74, 76, 67, 66, 64
    # Four lines of twelve short beats: (note, beats).
    song = [(A,1),(E,2),(E,3),(Cs,1),(D,1),(E,1),(D,3),
            (Cs,2),(D,1),(E,1),(D,1),(Cs,.5),(B,.5),(A,1),(B,2),(G,3),
            (A,2),(Cs,1),(E,2),(D,1),(Cs,1),(D,1),(Cs,.5),(A,.5),(B,1),(G,2),
            (A,1),(Cs,2),(B,1),(D,1),(E,1),(Cs,1),(A,1),(A,2),(A,.5),(Fs,.5),(Elow,1)]
    beat, verse = .36, 48 * .36 + 1.4
    buf = np.zeros((round((3 * verse + 2.5) * SR), 2))
    for turn in range(3):
        at = .3 + turn * verse
        # A lyre keeps the tonic and fifth under the second and third verses.
        if turn:
            for bar in range(8): mix(buf, string(45 if bar % 2 == 0 else 52, 3.2, True), at + bar * 6 * beat, .34, -.25)
        for note, beats in song:
            length = beats * beat
            mix(buf, string(note - 12, max(1.6, length + 1.1)), at + rng.uniform(0, .012), .8, .12)
            if turn == 1: mix(buf, reed(pitch(note), length * .96), at, .13, -.3)
            if turn == 2: mix(buf, string(note, max(1.2, length + .8)), at + .018, .38, .3)
            at += length
    encode('seikilos', buf)


if __name__=='__main__':
    OUT.mkdir(parents=True,exist_ok=True)
    import sys
    only=sys.argv[1] if len(sys.argv)>1 else None
    if only is None:
        for composition in SCORES:score(*composition)
        effects()
    if only in (None,'occasions'):occasions()
    if only in (None,'ancient'):ancient()
