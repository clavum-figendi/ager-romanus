"""From the project directory run python3 tools/colony-relief.py (numpy, Pillow, curl).
Mapzen Terrain Tiles. See docs/licenses/regional-geography.txt.
"""
from pathlib import Path
import base64, json, subprocess, zlib
import numpy as np
from PIL import Image

cache = Path('artifacts/terrarium')
cache.mkdir(parents=True, exist_ok=True)
places = json.loads(subprocess.check_output(['node','--input-type=module','-e',"""
import {FRONTIER_REGIONS as R} from './src/frontier-region.js';
import {atlasPlace} from './src/atlas-data.js';
console.log(JSON.stringify(Object.fromEntries([...Object.keys(R),'ostia'].map(id=>
 [id,[atlasPlace(id).lon,atlasPlace(id).lat,R[id]?.bounds]]))))
"""]))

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
    h = np.rint((1-b)*((1-a)*raw[j,i]+a*raw[j,i+1])+b*((1-a)*raw[j+1,i]+a*raw[j+1,i+1])).astype(int)
    delta = np.diff(h.flatten(),prepend=0).astype('<i2')
    return [bounds,width,height,base64.b64encode(zlib.compress(delta.tobytes(),9)).decode()]

tables = {}
for key,(lon,lat,region) in places.items():
    dx = 4520/(111320*np.cos(np.radians(lat)))
    dy = 3420/111320
    tables[key] = [grid(11,[lon-dx,lat-dy,lon+dx,lat+dy],161,121)]
    if region:
        w,s,e,n = region
        dx,dy = (e-w)/2,(n-s)/2
        tables[key].append(grid(8,[w-dx,s-dy,e+dx,n+dy],321,257))
Path('content/geography/colony-relief.js').write_text('// Mapzen Terrain Tiles · tools/colony-relief.py\nexport default '+json.dumps(tables,indent=1)+';\n')
