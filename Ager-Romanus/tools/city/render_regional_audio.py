"""Render the MIDI arrangements, Etrurian score and district foley. Requires mido, NumPy, SciPy and ffmpeg."""
import numpy as np
import mido

import render_audio as f

source = f.OUT / 'sources'
specs=[('seikilos-midi',.6,.95),('delphic-hymn',.78,.78)]
for key,peak,tempo_factor in specs:
    midi=mido.MidiFile(source/(key+'.mid'))
    duration=midi.length*tempo_factor
    buf=np.zeros((round((duration+2)*f.SR),2),dtype=np.float32)
    active={}
    now=.1
    for msg in midi:
        now += msg.time*tempo_factor
        if msg.type not in ('note_on','note_off'):
            continue
        index=msg.channel,msg.note
        if msg.type=='note_on' and msg.velocity:
            active[index]=now,msg.velocity
            continue
        if index not in active:
            continue
        start,velocity=active.pop(index)
        length=max(.1,now-start)
        level=.18+.32*velocity/127
        f.mix(buf,f.string(msg.note,length+.75),start,level,-.25)
        if key=='delphic-hymn':
            f.mix(buf,f.string(msg.note-12,length+.35,True),start+.018,level*.3,.36)
    roomy=buf.copy()
    for lag,gain in [(0.074,.15),(.126,.105),(.214,.072)]:
        n=int(f.SR*lag)
        roomy[n:]+=gain*buf[:-n,::-1]
    f.encode(key,roomy,peak)

f.score('etruscan-hills',76,53,[0,2,3,5,7,8,10],3,[0,5,2,0,3,1,4,0],
 [[(0,.5),(2,.5),(4,1),(3,1)],[(2,1.5),(4,.5),(5,1)],[(4,1),(2,1),(1,1)],[(2,1),(1,1),(0,1)]],
 [[(5,1),(6,.5),(5,.5),(4,1)],[(3,1),(4,.5),(6,.5),(5,1)],[(2,1),(3,1),(4,1)],[(3,.5),(2,.5),(1,1),(0,1)]])

def footstep(t):
    return f.noise(t,150,1050)*f.env(t,.008,.065)

def wood(t):
    return (f.noise(t,230,3500)+.4*np.sin(2*np.pi*155*t))*f.env(t,.005,.16)

def water(t):
    return f.noise(t,490,4250)*f.env(t,.02,.21)

def ceramic(t):
    return (np.sin(2*np.pi*470*t)+.52*np.sin(2*np.pi*851*t))*f.env(t,.001,.066)

def cloth(t):
    return f.noise(t,660,3400)*f.env(t,.022,.085)

def soil(t):
    return f.noise(t,210,2350)*f.env(t,.026,.19)

t=f.seconds(.55)
patterns={
 'care-house':[(0.25,footstep),(0.7,footstep),(2.1,ceramic),(2.45,cloth),(2.7,cloth),(3.5,ceramic)],
 'street-watch':[(0.4,footstep),(.87,footstep),(1.24,footstep),(2.15,wood),(2.42,wood),(3.14,footstep)],
 'clay-cutting':[(.3,soil),(.75,soil),(1.45,soil),(2.6,soil),(3.15,soil)],
 'press-beam':[(.25,wood),(.55,wood),(1.25,wood),(2.1,water),(2.5,water),(3.15,wood)],
 'loom':[(.33,wood),(.51,cloth),(.78,wood),(1.11,wood),(1.29,cloth),(1.68,wood),(2.18,wood),(2.36,cloth),(2.77,wood),(3.25,wood)],
 'soaking-vats':[(.1,footstep),(.62,water),(1.2,water),(1.85,cloth),(2.38,water),(3.04,water),(3.57,footstep)],
 'salting-fish':[(.2,ceramic),(.6,water),(1.28,cloth),(1.93,wood),(2.13,wood),(2.9,water),(3.55,ceramic)],
}
for key,events in patterns.items():
    buf=np.zeros((5*f.SR,2),dtype=np.float32)
    for i,(start,fn) in enumerate(events):
        f.mix(buf,fn(t),start,.42+.1*(i%3),-.27+i%4*.15)
    n=int(.048*f.SR)
    buf[n:]+=.16*buf[:-n,::-1].copy()
    f.encode(key,buf,.45)
