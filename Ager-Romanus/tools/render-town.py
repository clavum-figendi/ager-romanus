"""Render the original sound bank. Requires NumPy, SciPy and FFmpeg with libvorbis.
All excitations, instrument responses, phrases and spaces are made here.
The two spoken calls retain their Latin words from the game's eSpeak recordings.
"""
from pathlib import Path
import base64, json, subprocess
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve

ROOT = Path(__file__).resolve().parents[1]
RATE = 32000
rng = np.random.default_rng(731)
bank = {}
preview = []
tau = 2*np.pi

def clock(seconds):
    return np.arange(round(seconds*RATE))/RATE

def colour(t, low, high):
    filt = butter(2, [low, high], fs=RATE, btype='bandpass', output='sos')
    n = sosfilt(filt, rng.normal(size=t.size))
    return n/(n.std()+1e-8)

def edge(t, rise=.003, fall=.025):
    return np.minimum(1,t/rise)*np.minimum(1,(t[-1]-t)/fall)

def room(seconds, seed):
    local = np.random.default_rng(seed)
    t = clock(seconds)
    impulse = local.normal(size=t.size)*np.exp(-7*t/seconds)*.007
    impulse[:400] = 0
    for ms, amount in [(19,.13),(37,-.09),(57,.075),(89,.045)]:
        impulse[int(ms*RATE/1000)] += amount
    impulse[0] = 1
    return impulse

def mix(track, when, sound, level=1, pan=0):
    start = round(when*RATE)
    dst = track[start:start+len(sound)]
    dst += sound[:len(dst),None]*level*np.sqrt([1-pan,1+pan])

def save(key, track, music=False):
    for channel in range(2):
        impulse = room(1.48 if music else .52, channel+21)
        track[:,channel] = fftconvolve(track[:,channel],impulse)[:len(track)]
    track *= edge(clock(len(track)/RATE),.002,.18 if music else .04)[:,None]
    track = np.tanh(track*.8/np.max(np.abs(track)))*(.95 if music else .76)
    raw = subprocess.run(['ffmpeg','-loglevel','error','-f','f32le','-ar',str(RATE),'-ac','2',
        '-i','pipe:0','-map_metadata','-1','-fflags','+bitexact','-flags','+bitexact',
        '-c:a','libvorbis','-q:a','3','-f','ogg','pipe:1'],input=track.astype('<f4').tobytes(),capture_output=True,check=True).stdout
    bank[key] = 'data:audio/ogg;base64,'+base64.b64encode(raw).decode()
    if key in ('stylus','mallet','coins','pottery','fountain','loom','cartwheel','feast-drum','sanctuary','salt-road','olive-courts','lamps-on-the-tiber','etruscan-hills'):
        part = track[:RATE*(9 if music else 3)].copy()
        part *= edge(clock(len(part)/RATE),.001,.3)[:,None]
        preview.extend([part,np.zeros((6400,2))])

# Inharmonic resonances of hollow and solid materials, and the felt noise of contact.
modes = {
    'wood': ([1,1.49,2.83,4.31,6.8],.047,1800),
    'tile': ([1,1.68,2.45,3.71],.126,4100),
    'bronze': ([1,1.36,2.12,2.97,4.8],.44,6300),
    'skin': ([1,1.58,2.14,2.68,3.1],.15,740),
    'drop': ([1,1.93],.026,3900),
}
def strike(kind,f):
    ratios,decay,cutoff = modes[kind]
    t = clock(decay*6)
    out = .38*colour(t,170,cutoff)*np.exp(-t/.009)
    for i,r in enumerate(ratios):
        if f*r>14000: continue
        pitch = t+(.4*t*t if kind=='drop' else .0018*(1-np.exp(-130*t)) if kind=='skin' else 0)
        out += np.sin(tau*f*r*pitch)*np.exp(-t*(1+.39*i)/decay)/(1+i*.6)
    return out*edge(t,.0008,.007)

def voice(f,length,kind):
    t = clock(length)
    wind = kind in ('pipe','horn','call','crowd','creak')
    phase = tau*f*(t+.00015*np.sin(30*t)+.00009*np.sin(13*t))
    if kind=='call': phase += tau*f*.023*np.sin(t*6)
    if kind=='creak': phase += tau*f*.007*np.sin(t*21)
    if kind=='crowd': phase += tau*f*.013*np.sin(t*9)
    y = np.zeros_like(t)
    for n in range(1, min(16,int(13000/f))):
        if wind:
            gain = {'pipe':.29,'horn':.79,'call':.71,'crowd':.66,'creak':.68}[kind]**(n-1)
            if kind=='crowd': gain *= .15+np.sin(t*11+n)**4
            y += gain*np.sin(n*phase+.1*n)
        else:
            # Pluck position suppresses individual harmonics. The doubled
            # course beats slowly, and the higher partials damp first.
            angle = phase*n*(1+.000033*n*n)
            y += (np.sin(angle)+.42*np.sin(angle*1.0022))*np.sin(.71*n)/n*np.exp(-t*(1.55+n*.56))
    y += colour(t,480,4900)*(.048 if wind else .13*np.exp(-150*t))
    return y*edge(t,min(length*.24,.084) if wind else .003,min(.22,length*.35))

def new(seconds):
    return np.zeros((len(clock(seconds)),2))

# Each tuple places a gesture in time. Repeated blows use small changes
# in the contact point and the pitch of the resonator.
gestures = {
 'stylus':[('wood',706,[.012,.086])], 'latch':[('wood',355,[.02,.11]),('tile',873,[.13])],
 'shut':[('wood',218,[.02,.079]),('skin',88,[.083])],
 'tablet':[('wood',510,[.02,.18]),('tile',695,[.23])],
 'ratchet':[('wood',572,[.01,.069,.12,.16])],
 'mallet':[('wood',200,[.02,.21]),('skin',103,[.017])],
 'coins':[('bronze',1803,[.012,.098]),('tile',2210,[.04,.178,.227])],
 'pottery':[('tile',683,[.04,.48]),('tile',915,[.55,.67,1.31])],
 'carpenter':[('wood',265,[.04,.38,.72,1.37,1.65,1.98])],
 'loom':[('wood',424,[.04,.23,.74,.92,1.49,1.67,2.24,2.42]),('wood',182,[.32,1.03,1.8,2.53])],
 'street-watch':[('skin',114,[.11,.56,1,1.45,1.9]),('bronze',1170,[.56,1.45])],
 'cartwheel':[('wood',124,[.02,.22,.5,.73,1,1.22,1.49,1.74,2.01,2.23])],
 'tympanum':[('skin',93,[.01,.33,.49,.81])],
 'feast-drum':[('skin',113,[.03,.53,.78,1.03,1.77,2.02,2.52,2.77,3.01]),('tile',620,[.28,1.27,2.27])],
 'clay-cutting':[('wood',178,[.12,.85,1.71])],
 'salting-fish':[('wood',275,[.12,.31,1.14,1.39,1.71])],
 'care-house':[('tile',598,[.22,.93,1.02]),('drop',1286,[1.38,1.56])],
 'press-beam':[('wood',103,[.06,1.34,1.8])],
 'courtyard':[('tile',725,[.11,.45,1.96]),('drop',1274,[.72,1.18,2.24])],
 'sanctuary':[('bronze',436,[.04]),('bronze',653,[.85])],
 'alarm':[('bronze',318,[.02,.56,1.1,1.64])],
 'vote-crier':[('wood',246,[.03,.26])], 'census-herald':[('bronze',610,[.03])]
}
for key,events in gestures.items():
    short = key in ('latch','shut','tablet','ratchet','mallet','stylus')
    a = new(.66 if short else 1.25 if key=='coins' else 4)
    for kind,f,times in events:
        for i,at in enumerate(times):
            mix(a,at,strike(kind,f*rng.uniform(.95,1.05)),(.88 if i==0 else rng.uniform(.45,.84)),rng.uniform(-.26,.26))
    if key in ('press-beam','cartwheel'):
        for i in range(3):
            mix(a,.2+i*.69,voice(340+i*35,.45,'creak'),.15,i*.2-.2)
    if key in ('stylus','loom','clay-cutting','salting-fish','cartwheel','carpenter','street-watch'):
        for at in events[0][2]:
            t = clock(.068 if short else .22)
            mix(a,at,colour(t,460,3300)*edge(t,.018,.12),.145)
    if key in ('census-herald','vote-crier'):
        words = subprocess.check_output(['ffmpeg','-loglevel','error','-i',str(ROOT/'assets/city/audio'/(key+'.ogg')),'-ar',str(RATE),'-ac','1','-f','f32le','pipe:1'])
        speech = np.frombuffer(words,dtype='<f4')
        a = np.pad(a,((0,len(speech)),(0,0)))
        mix(a,.55,speech/np.max(abs(speech)),2)
    save(key,a)

for key in ('hearth','millstone','fountain','rain','thunder','soaking-vats','market','assembly','flock','cornu','dirge'):
    a = new(5)
    t = clock(5)
    if key in ('hearth','millstone','fountain','rain','thunder','soaking-vats'):
        lo,hi={'hearth':(110,760),'millstone':(67,490),'fountain':(780,6900),'rain':(420,8300),
               'thunder':(34,142),'soaking-vats':(270,1540)}[key]
        for side in [-.85,.85]:
            swell = .55+.23*np.sin(t*5+side)+.16*np.sin(t*8)
            if key=='thunder': swell = np.exp(-t*.75)*(.55+.45*np.cos(8*t)**4)
            if key=='rain': swell = .8+.06*np.sin(t*2)
            mix(a,0,colour(t,lo,hi)*edge(t,.23,.7)*swell,.33,side)
        if key in ('hearth','fountain','soaking-vats','rain'):
            for j in range(90 if key!='rain' else 320):
                mix(a,rng.uniform(.06,4.65),strike('wood' if key=='hearth' else 'drop',rng.uniform(640,2940)),rng.uniform(.02,.22),rng.uniform(-1,1))
    elif key in ('assembly','market'):
        for i in range(82):
            mix(a,rng.uniform(0,4.2),voice(rng.uniform(98,242),rng.uniform(.26,.81),'crowd'),.12,rng.uniform(-1,1))
        for j in range(8):
            mix(a,rng.uniform(.1,4.8),strike('tile' if key=='market' else 'wood',rng.uniform(301,752)),.3)
    elif key=='flock':
        for i in range(5):
            mix(a,i*.82,voice(rng.uniform(264,418),.66,'call'),.44,rng.uniform(-.8,.8))
            mix(a,i*.79,strike('bronze',1067),.12)
    else:
        for i,f in enumerate([147,220,293,220] if key=='cornu' else [293,261,220,196,147]):
            mix(a,.06+i*.83,voice(f,1.02,'horn' if key=='cornu' else 'pipe'),.55)
    save(key,a)

# Four original modal pieces. Each stanza answers the previous one over
# a changing drone. Pitches are offsets from D, independently of game time.
scores={
 'salt-road':(.37,[0,7,10,12,7,3,5,7, 5,2,3,7,5,3,2,0],[0,-5,-2,-7]),
 'olive-courts':(.46,[7,9,12,14,12,9,7,4, 2,5,9,7,4,2,4,0],[0,-3,-5,0]),
 'lamps-on-the-tiber':(.57,[12,10,7,3,5,7,5,2, 3,5,3,0,-2,0,2,0],[0,-2,-5,-7]),
 'etruscan-hills':(.41,[0,1,5,7,8,7,5,1, 0,5,8,12,8,5,1,0],[0,-4,-7,0])
}
for key,(beat,phrase,bass) in scores.items():
    a = new(beat*128+4)
    hz = lambda n:146.832*2**(n/12)
    for i in range(128):
        bar,step = divmod(i,16)
        at = .04+i*beat+rng.uniform(-.014,.014)
        note = phrase[(15-step if bar in (2,5) else step)]
        if step%4==0:
            mix(a,at,voice(hz(bass[(step//4+bar)%4]-12),2.6,'string'),.81,-.15)
            if 1<=bar<=5 and key!='lamps-on-the-tiber':
                mix(a,at,strike('skin',97),.26)
        if step%4!=3 or bar in (1,4,6):
            mix(a,at,voice(hz(note+(12 if bar in (3,6) else 0)),1.85,'string'),.62 if step%2 else .84,-.38)
        if bar in (1,2,4,5,6) and step in (0,3,6,10,12):
            mix(a,at+.045,voice(hz(note+12),beat*(2.9 if step!=12 else 3.8),'pipe'),.31,.38)
        if bar in (2,3,5,6) and step%2==0:
            mix(a,at+beat*.52,voice(hz(phrase[(step+4)%16]+12),1.4,'string'),.26,.56)
    mix(a,beat*128,voice(hz(0),3,'string'),.84)
    save(key,a,True)

out = ROOT/'src/town-recordings.js'
out.write_text('// Original sound bank. Rebuild with python3 tools/render-town.py.\nexport const TOWN_RECORDINGS='+json.dumps(bank,separators=(',',':'))+';\n')
print(len(bank),'clips and pieces',out.stat().st_size)
if __name__=='__main__':
    (ROOT/'dist').mkdir(exist_ok=True)
    subprocess.run(['ffmpeg','-loglevel','error','-y','-f','f32le','-ar',str(RATE),'-ac','2','-i','pipe:0','-b:a','160k',str(ROOT/'dist/town-audition.mp3')],input=np.concatenate(preview).astype('<f4').tobytes(),check=True)
