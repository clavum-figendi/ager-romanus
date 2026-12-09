"""Tessellated pavement, painted entablature, basalt setts and fired-clay imbrices."""
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy.ndimage import gaussian_filter
from scipy.spatial import Voronoi

OUT=Path(__file__).resolve().parents[1]/'assets/art'
N=1024
rng=np.random.default_rng(217)
yy,xx=np.mgrid[:N,:N]
x=(xx+.5)/N
y=(yy+.5)/N


def finish(name,image,grain=2.6):
    a=np.asarray(image,dtype=float)
    raw=rng.normal(0,1,a.shape[:2])
    low=gaussian_filter(raw,18,mode='wrap')
    grainmap=raw*grain+low*135+gaussian_filter(raw,2,mode='wrap')*11
    out=np.clip(a+grainmap[:,:,None],0,255).astype('uint8')
    Image.fromarray(out).save(OUT/(name+'.webp'),quality=93,method=6)


def mosaic():
    base=np.zeros((N,N,3))+[206,190,151]
    indigo=[51,72,72]; red=[153,76,52]; gold=[197,151,84]
    border=np.minimum.reduce([x,y,1-x,1-y])
    for lo,hi,color in [(.018,.027,indigo),(.032,.039,red),(.044,.095,indigo),(.101,.11,red),(.116,.123,indigo)]:
        base[(border>lo)&(border<hi)]=color
    along=np.where((y<x)&(y<1-x)|(y>1-x)&(y>x),x,y)
    braid=np.cos(along*np.pi*32)
    base[(border>.045)&(border<.094)&(abs(border-.07-.014*braid)<.007)]=gold
    base[(border>.045)&(border<.094)&(abs(border-.07+.014*braid)<.006)]=[224,213,177]
    cx=x-.5; cy=y-.5; ang=np.arctan2(cy,cx); dist=np.hypot(cx,cy)
    base[(dist>.318)&(dist<.335)]=red
    base[(dist>.292)&(dist<.31)]=indigo
    base[dist<.278]=[65,84,79]
    for k in range(8):
        a=k*np.pi/4
        u=cx*np.cos(a)+cy*np.sin(a)
        v=-cx*np.sin(a)+cy*np.cos(a)
        petal=(u>0)&(u<.267)&(np.abs(v)<.07*np.sin(np.pi*np.clip(u/.267,0,1))**.78)
        base[petal]=[216,188,127] if k%2 else [179,103,70]
        base[petal&(np.abs(v)<.007)]=[238,217,171]
    base[dist<.044]=gold
    base[dist<.026]=red
    # Individual stone chips follow the circular medallion and the floor border.
    side=9
    row=(yy//side)
    cartx=(xx+(row%2)*side//2)//side
    radial=(dist*N/side).astype(int)
    tangent=np.floor((ang+np.pi)/(2*np.pi)*np.maximum(7,radial*6)).astype(int)
    edge=np.minimum((xx+(row%2)*side//2)%side, yy%side)
    polarEdge=np.minimum((dist*N)%side,((ang+np.pi)/(2*np.pi)*np.maximum(7,radial*6)%1)*side)
    noise=rng.normal(0,6,(160,1100))
    shade=np.where(dist<.35,noise[radial,tangent],noise[row,cartx])
    edge=np.where(dist<.35,polarEdge,edge)
    base+=shade[:,:,None]
    base=base*np.where(edge<.9,.70,np.where(edge<1.7,1.06,1))[:,:,None]
    finish('forum-mosaic',base)


def frieze():
    w,h=1024,192
    im=Image.new('RGB',(w,h),'#8d4234'); d=ImageDraw.Draw(im)
    for y,c,a in [(4,'#dfc997',6),(16,'#263e48',10),(36,'#d4aa68',4),(154,'#d9b67b',5),(169,'#263e48',13),(185,'#dec698',4)]:
        d.rectangle((0,y,w,y+a),fill=c)
    for cx in range(0,w+1,128):
        for j in range(-3,4):
            angle=j*.33
            pts=[]
            for t in np.linspace(0,2*np.pi,53):
                length=(1-np.cos(t))*.5
                side=np.sin(t)*6*(.5+length)
                u=length*(74-abs(j)*5)
                pts.append((cx+np.sin(angle)*u+np.cos(angle)*side,144-np.cos(angle)*u+np.sin(angle)*side))
            d.polygon(pts,fill='#e5c787')
        d.ellipse((cx-7,136,cx+7,150),fill='#304e54')
        for flip in (-1,1):
            pts=[(cx+flip*(10+t*50),125+15*np.sin(t*6)-t*31) for t in np.linspace(0,1,45)]
            d.line(pts,fill='#dfc998',width=4)
        d.polygon([(cx+64,63),(cx+76,85),(cx+64,106),(cx+52,85)],fill='#708b8a')
    finish('painted-palmettes',im,3.1)


def paving():
    # Periodic Voronoi cells give the fitted polygonal faces of a basalt road.
    k=10
    centers=np.array([((i+rng.uniform(.15,.85))*N/k,(j+rng.uniform(.15,.85))*N/k) for i in range(k) for j in range(k)])
    copies=np.vstack([centers+[i*N,j*N] for i,j in [(0,0),(-1,-1),(-1,0),(-1,1),(0,-1),(0,1),(1,-1),(1,0),(1,1)]])
    cells=Voronoi(copies)
    im=Image.new('RGB',(N,N),'#736c57');d=ImageDraw.Draw(im)
    tones=rng.integers(-24,25,len(centers))
    for i,center in enumerate(copies):
        ix=cells.regions[cells.point_region[i]]
        if not ix or -1 in ix:continue
        verts=cells.vertices[ix]
        if any(np.max(verts,axis=0)<0) or any(np.min(verts,axis=0)>N):continue
        tone=tones[i%len(centers)]
        rgb=np.array([148,143,124])+tone
        pts=lambda frac:[tuple(p) for p in center+(verts-center)*frac]
        d.polygon(pts(.985),fill=tuple(rgb-32))
        d.polygon(pts(.946),fill=tuple(rgb+8))
        d.polygon(pts(.89),fill=tuple(rgb))
    finish('basalt-setts',im,6)


def roof():
    row=(y*10).astype(int); u=(x*20)%1; v=(y*10)%1
    which=(x*20).astype(int)
    offsets=rng.normal(0,10,(10,20))[row,which]
    shoulder=.22+.09*v
    arch=np.sqrt(np.maximum(0,1-((u-.45)/shoulder)**2))
    shade=offsets+arch*26-24*np.exp(-((u-.45-shoulder)/.047)**2)
    shade+=6*np.cos(v*3)-21*np.exp(-v/.034)+11*np.exp(-(1-v)/.033)
    color=np.array([171,105,78])+shade[:,:,None]*[1,.88,.73]
    finish('imbrex-roof',color,3.3)


if __name__=='__main__':
    mosaic();frieze();paving();roof()
