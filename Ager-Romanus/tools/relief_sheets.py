"""What the two relief tools share: the windows of every town, and the file in which its heights are kept."""
import base64, json, subprocess, zlib
from pathlib import Path
import numpy as np

SHEETS = Path('content/geography/colony-relief.js')
NEAR, FAR = (161, 121), (321, 257)   # samples across and down: the ground round a town, and twice the region that its map shows


def windows():
    """{town: (window round it, window of its region or None)}, each west, south, east, north."""
    places = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', """
import {FRONTIER_REGIONS as R} from './src/frontier-region.js';
import {atlasPlace} from './src/atlas-data.js';
console.log(JSON.stringify(Object.fromEntries([...Object.keys(R),'ostia'].map(id=>
 [id,[atlasPlace(id).lon,atlasPlace(id).lat,R[id]?.bounds]]))))
"""]))
    out = {}
    for town, (lon, lat, region) in places.items():
        dx, dy = 4520 / (111320 * np.cos(np.radians(lat))), 3420 / 111320
        far = None
        if region:
            w, s, e, n = region; far = [w - (e - w) / 2, s - (n - s) / 2, e + (e - w) / 2, n + (n - s) / 2]
        out[town] = ([lon - dx, lat - dy, lon + dx, lat + dy], far)
    return out


def pack(bounds, heights):
    """A grid of metres, north first, as the game reads it: differences of whole metres, compressed."""
    h = np.rint(heights).astype(int)
    return [bounds, h.shape[1], h.shape[0], base64.b64encode(zlib.compress(np.diff(h.flatten(), prepend=0).astype('<i2').tobytes(), 9)).decode()]


def unpack(grid):
    bounds, width, height, packed = grid
    return bounds, np.frombuffer(zlib.decompress(base64.b64decode(packed)), '<i2').cumsum().reshape(height, width).astype(float)


def load(): text = SHEETS.read_text(); return json.loads(text[text.index('{'):text.rindex('}') + 1])
def save(tables): SHEETS.write_text('// Mapzen Terrain Tiles, and GeoNames for seven towns · tools/colony-relief.py, tools/gazetteer-relief.py\nexport default ' + json.dumps(tables, indent=1) + ';\n')
