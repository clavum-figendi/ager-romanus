"""From the project directory run python3 tools/colony-relief.py [town …] (numpy, Pillow, curl).
Mapzen Terrain Tiles. See docs/licenses/regional-geography.txt.
"""
from pathlib import Path
import subprocess, sys
import numpy as np
from PIL import Image
from relief_sheets import FAR, NEAR, load, pack, save, windows

cache = Path('artifacts/terrarium')

def grid(z, bounds, width, height):
    w,s,e,n = bounds
    scale = 256 * 2**z
    x = (np.linspace(w,e,width)+180)/360 * scale - .5
    y = (1-np.arcsinh(np.tan(np.radians(np.linspace(n,s,height))))/np.pi)*scale/2 - .5
    left, top = int(x.min()/256), int(y.min()/256)
    rows = []
    for j in range(top, int((y.max()+1)/256)+1):
        row = []
        for i in range(left, int((x.max()+1)/256)+1):
            path = cache/f'{z}-{i}-{j}.png'
            if not path.exists():
                subprocess.run(['curl','-fsSL','--retry','2',f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{i}/{j}.png','-o',str(path)],check=True)
            a,b,c = np.asarray(Image.open(path).convert('RGB'),dtype=float).transpose(2,0,1)
            row.append(np.maximum(0,a*256+b+c/256-32768))
        rows.append(np.hstack(row))
    raw = np.vstack(rows)
    x,y = np.meshgrid(x-left*256,y-top*256)
    i,j = x.astype(int),y.astype(int)
    a,b = x-i,y-j
    return pack(bounds,(1-b)*((1-a)*raw[j,i]+a*raw[j,i+1])+b*((1-a)*raw[j+1,i]+a*raw[j+1,i+1]))

if __name__ == '__main__':
    cache.mkdir(parents=True, exist_ok=True)
    tables, places = load(), windows()
    for town in sys.argv[1:] or places:
        near, far = places[town]
        tables[town] = [grid(11,near,*NEAR)] + ([grid(8,far,*FAR)] if far else [])
    save(tables)
