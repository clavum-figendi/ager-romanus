"""The relief of places that tools/colony-relief.py has not measured, made out of what the game already carries.
From the project directory: python3 tools/neighbour-relief.py [place …] (numpy, scipy)

tools/colony-relief.py measures every region from the Mapzen Terrain Tiles; once it has run again this file is not needed. Until then a
place takes the sheets of its neighbours, seven to nine hundred metres to a sample, as far as they reach. Beyond them the ground is drawn
from known heights: the chief summits and passes along each crest and the floors of the valleys between, in metres above the sea. Between
a crest and a valley the slope is even. Beyond those lines there is only the sheet of the world map. A hill too small for the
neighbour's sheet is put in by hand, and `soften` is over how many kilometres the drawn ground is smoothed.
"""
import base64, json, re, subprocess, sys, zlib
from pathlib import Path
import numpy as np
from scipy.interpolate import RectBivariateSpline
from scipy.ndimage import gaussian_filter

SHEETS, WORLD, COASTS = Path('content/geography/colony-relief.js'), Path('content/geography/world-relief.js'), Path('src/ancient-coast.js')
PLACES = {
    # The sheet of Lugdunum reaches over Nyon to 6.55° E and 46.85° N, with the whole Jura, Geneva and half the lake, which stands at 370 metres as the
    # tiles have it. The town has a flat top some thirty metres over the water, three hundred paces from it.
    'equestris': dict(home=(6.2397, 46.3822), region=(5.3, 45.8, 7.5, 47.35), km=(76.9, 111.2), sheets=('lugdunum',), lake=('Lacus Lemannus', 370),
        hill=((6.2388, 46.3828), lambda x, y: 402 - 30 * np.clip((x / .46) ** 4 + (y / .34) ** 4 - 1, 0, 3)),
        crests=[
            [(6.70, 45.70, 2480), (6.80, 45.82, 3673), (6.865, 45.833, 4806), (6.95, 45.86, 4013), (6.99, 45.87, 4208), (7.045, 45.922, 3820), (7.018, 45.958, 3901), (7.0, 45.99, 3540), (7.02, 46.06, 2690)],  # Mont Blanc
            [(6.80, 45.92, 2525), (6.853, 46.025, 3096), (6.83, 46.10, 2750), (6.89, 46.13, 3220), (6.923, 46.161, 3257), (6.965, 46.19, 1950)],  # Buet, Dents du Midi
            [(6.66, 46.37, 1700), (6.728, 46.353, 2221), (6.786, 46.334, 2432), (6.82, 46.36, 2172)], [(6.58, 46.30, 1600), (6.607, 46.187, 2244), (6.65, 46.13, 1950)], [(6.72, 46.24, 2140), (6.80, 46.17, 2466), (6.83, 46.10, 2750)],  # Oche, Enfer, Hautforts
            [(6.556, 45.956, 2750), (6.47, 45.83, 2600), (6.40, 45.74, 2300)], [(6.55, 45.55, 2400), (6.67, 45.65, 2890), (6.76, 45.70, 2690), (6.884, 45.68, 2188), (6.95, 45.60, 3200)],
            [(7.05, 46.17, 1800), (7.075, 46.20, 2969), (7.126, 46.237, 3051), (7.189, 46.304, 3210), (7.36, 46.36, 3248), (7.53, 46.40, 3244), (7.69, 46.425, 3697), (7.85, 46.39, 3934), (7.96, 46.537, 4158)],  # Diablerets to the Jungfrau
            [(7.16, 46.07, 2100), (7.251, 45.891, 3727), (7.299, 45.938, 4314), (7.42, 45.99, 3870), (7.605, 45.97, 4171), (7.658, 45.976, 4478), (7.867, 45.937, 4634)], [(7.045, 45.922, 3820), (7.10, 45.88, 2890), (7.17, 45.869, 2469), (7.251, 45.891, 3727)],  # Combin to Monte Rosa; the Poenine pass
            [(7.605, 45.97, 4171), (7.61, 46.034, 4357), (7.716, 46.10, 4505), (7.72, 46.20, 3200)], [(7.867, 45.937, 4634), (7.859, 46.094, 4545), (7.90, 46.22, 3100)], [(7.42, 45.99, 3870), (7.39, 46.12, 2900)],
            [(6.96, 46.41, 1600), (6.976, 46.432, 2042), (7.02, 46.47, 1890), (7.148, 46.528, 2389), (7.25, 46.60, 2100), (7.45, 46.66, 2190)], [(6.96, 46.47, 1200), (7.018, 46.549, 2002)], [(6.98, 46.36, 1900), (7.0, 46.38, 2331), (7.10, 46.42, 2360)],  # above Montreux
            [(6.62, 46.55, 700), (6.70, 46.57, 900), (6.75, 46.62, 860)], [(6.41, 46.78, 1480), (6.538, 46.85, 1607), (6.73, 46.93, 1460), (6.83, 47.03, 1420), (7.06, 47.13, 1607), (7.35, 47.22, 1290), (7.55, 47.28, 1240)],  # Jorat; the Jura beyond Eburodunum
        ],
        valleys=[
            [(6.90, 46.395, 372), (6.95, 46.28, 390), (7.00, 46.21, 420), (7.07, 46.11, 465), (7.20, 46.17, 478), (7.36, 46.23, 490), (7.53, 46.29, 540), (7.88, 46.29, 650), (7.99, 46.32, 680)],  # the Rhône
            [(7.07, 46.11, 465), (7.145, 46.03, 900), (7.21, 45.95, 1630)], [(6.97, 45.79, 1224), (7.18, 45.70, 700), (7.32, 45.737, 583), (7.62, 45.75, 530), (7.87, 45.47, 250)], [(7.30, 45.80, 1100), (7.32, 45.737, 583)],
            [(6.40, 46.12, 450), (6.58, 46.06, 485), (6.63, 45.94, 550), (6.71, 45.92, 580), (6.79, 45.89, 990), (6.87, 45.92, 1035), (6.93, 46.03, 1260)], [(6.58, 46.06, 485), (6.66, 46.10, 650), (6.775, 46.055, 760)],  # Arve and Giffre
            [(6.955, 46.25, 424), (6.87, 46.175, 1050)], [(6.50, 46.39, 380), (6.57, 46.33, 540), (6.72, 46.28, 930), (6.84, 46.265, 1200)], [(6.57, 46.33, 540), (6.655, 46.235, 800), (6.71, 46.18, 1000)],
            [(6.97, 46.32, 417), (7.05, 46.36, 980), (7.16, 46.35, 1150)], [(7.29, 46.475, 1050), (7.13, 46.475, 960), (7.05, 46.52, 860), (7.08, 46.62, 700), (7.15, 46.80, 560), (7.20, 46.95, 480)], [(6.80, 46.50, 640), (6.80, 46.67, 510), (6.94, 46.82, 450), (7.05, 46.95, 432)],
            [(6.60, 46.52, 380), (6.57, 46.62, 480), (6.60, 46.74, 440), (6.66, 46.79, 432), (6.85, 46.90, 429), (7.05, 47.03, 429), (7.30, 47.15, 430), (7.55, 47.22, 430)], [(6.39, 45.675, 345), (6.53, 45.485, 480), (6.77, 45.62, 810)],
            [(6.50, 46.98, 760), (6.75, 47.05, 900), (6.95, 47.20, 800), (7.10, 47.30, 500)],
        ]
),
    # The sheet of Paestum ends at 16.4° E and 39.6° N, a day's walk east and south of the village; that of Brundisium begins at 16.5° E. The valley of the
    # Crathis, the coast range and the Sila are drawn. The rock of the village is 694 metres high and stands free, which a grid of 700 metres cannot
    # show: the ground at its `foot` is brought down round it.
    'muranum': dict(home=(16.137, 39.8425), region=(15.35, 39.2, 16.95, 40.45), km=(85.5, 111.2), sheets=('paestum', 'brundisium'), soften=1.3,
        hill=((16.137, 39.8425), lambda x, y: 694 - 26 * np.minimum(1, np.hypot(x, y) / .38) ** 1.6 - 340 * np.maximum(0, np.hypot(x, y) - .38)), foot=lambda x, y: 562 + 170 * np.maximum(0, np.hypot(x, y) - .8),
        crests=[
            [(15.93, 39.63, 740), (15.98, 39.57, 1183), (16.02, 39.50, 1150), (16.06, 39.43, 1130), (16.105, 39.34, 979), (16.12, 39.28, 1250), (16.135, 39.223, 1541), (16.19, 39.13, 1000), (16.31, 39.04, 1417), (16.42, 38.98, 700)],  # the coast range, Cocuzzo, Reventino
            [(16.42, 39.52, 750), (16.53, 39.50, 1100), (16.62, 39.47, 1481), (16.75, 39.45, 1000), (16.87, 39.44, 600)], [(16.62, 39.47, 1481), (16.55, 39.43, 1600), (16.46, 39.38, 1450), (16.42, 39.31, 1768)],  # the northern Sila
            [(16.34, 39.31, 900), (16.42, 39.31, 1768), (16.45, 39.283, 1928), (16.50, 39.23, 1750), (16.59, 39.22, 1881), (16.63, 39.27, 1723), (16.75, 39.31, 1200), (16.88, 39.33, 700)], [(16.50, 39.23, 1750), (16.55, 39.14, 1700), (16.66, 39.14, 1765), (16.78, 39.09, 1000)],  # Botte Donato, Montenero, Gariglione
            [(16.36, 39.83, 1439), (16.42, 39.92, 1000), (16.45, 39.98, 850), (16.52, 40.02, 600)], [(16.38, 40.08, 900), (16.48, 40.10, 865), (16.50, 40.20, 890), (16.57, 40.24, 350)], [(16.36, 40.42, 750), (16.46, 40.49, 480), (16.56, 40.39, 364)],  # Sellaro; the hills between Sybaris and the Casuentus
        ],
        valleys=[
            [(16.25, 39.29, 230), (16.24, 39.40, 150), (16.25, 39.50, 90), (16.27, 39.60, 60), (16.35, 39.66, 40), (16.45, 39.70, 12), (16.54, 39.712, 0)], [(16.33, 39.73, 45), (16.45, 39.735, 15), (16.53, 39.735, 2)], [(16.38, 39.77, 60), (16.50, 39.78, 8)],  # Crathis and Sybaris
            [(16.25, 39.47, 100), (16.33, 39.45, 320), (16.42, 39.42, 900), (16.52, 39.39, 1130)], [(16.76, 39.62, 3), (16.72, 39.55, 150), (16.65, 39.50, 450), (16.60, 39.43, 1050)], [(17.13, 39.21, 3), (17.00, 39.22, 60), (16.88, 39.25, 200), (16.77, 39.27, 600), (16.69, 39.23, 1150)], [(16.12, 39.03, 5), (16.25, 39.10, 200), (16.35, 39.15, 550), (16.44, 39.19, 1150)],  # Mucone, Trionto, Neto, Savuto
            [(16.30, 40.13, 180), (16.45, 40.14, 80), (16.58, 40.16, 30), (16.69, 40.15, 0)], [(16.30, 40.25, 200), (16.45, 40.24, 90), (16.60, 40.23, 30), (16.73, 40.22, 0)], [(16.38, 40.52, 130), (16.55, 40.42, 60), (16.70, 40.36, 20), (16.82, 40.34, 0)], [(16.48, 40.68, 110), (16.70, 40.50, 40), (16.86, 40.38, 0)],  # Siris, Aciris, Casuentus, Bradanus
            [(15.87, 39.66, 0), (15.90, 39.56, 0), (15.96, 39.47, 0), (16.03, 39.36, 0), (16.07, 39.22, 0), (16.10, 39.10, 0), (16.17, 38.97, 0)], [(16.70, 40.12, 0), (16.62, 40.00, 0), (16.55, 39.90, 0), (16.53, 39.76, 0), (16.56, 39.70, 0), (16.63, 39.63, 0), (16.76, 39.62, 0), (16.86, 39.55, 0), (16.98, 39.49, 0), (17.14, 39.41, 0)],  # the two shores
        ]),
}

def module(path): text = path.read_text(); return text, json.loads(text[text.index('{'):text.rindex('}') + 1])
def cubic(bounds, heights): return RectBivariateSpline(np.linspace(bounds[1], bounds[3], heights.shape[0]), np.linspace(bounds[0], bounds[2], heights.shape[1]), heights[::-1], kx=3, ky=3)
def pack(bounds, heights): h = np.rint(heights).astype(int); return [bounds, h.shape[1], h.shape[0], base64.b64encode(zlib.compress(np.diff(h.flatten(), prepend=0).astype('<i2').tobytes(), 9)).decode()]
def nearest(p, lines, km):
    """Kilometres from each point to the nearest of the lines, and the height of that line there."""
    best, metres = np.full(p.shape[:-1], np.inf), np.zeros(p.shape[:-1])
    for line in lines:
        for a, b in zip(line, line[1:]):
            q, u, v = p * km, np.array(a[:2]) * km, np.array(b[:2]) * km; t = np.clip((q - u) @ (v - u) / max(1e-9, (v - u) @ (v - u)), 0, 1); d = np.linalg.norm(q - u - t[..., None] * (v - u), axis=-1)
            closer = d < best; best[closer], metres[closer] = d[closer], (a[2] + (b[2] - a[2]) * t)[closer]
    return best, metres
def inside(p, ring):
    odd = np.zeros(p.shape[:-1], bool)
    for (xi, yi), (xj, yj) in zip(ring, ring[1:] + ring[:1]):
        if yi != yj: odd ^= ((yi > p[..., 1]) != (yj > p[..., 1])) & (p[..., 0] < (xj - xi) * (p[..., 1] - yi) / (yj - yi) + xi)
    return odd


text, sheets = module(SHEETS)
def fine(neighbour):
    """The regional sheet of a neighbour, and where it holds."""
    bounds, width, height, packed = sheets[neighbour][1]; return bounds, cubic(bounds, np.frombuffer(zlib.decompress(base64.b64decode(packed)), '<i2').cumsum().reshape(height, width).astype(float))
world = WORLD.read_text(); field = lambda name: re.search(rf'{name}:"?([^",}}]+)', world)[1]
w, h, top = (int(field(k)) for k in ('width', 'height', 'top')); edges = json.loads(re.search(r'bounds:Object\.freeze\((\[[^\]]+\])\)', world)[1])
coast = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', "import { ATLAS_GEOGRAPHY as A } from './src/atlas-data.js'; console.log(JSON.stringify(A.world.land.features.flatMap(f => f.geometry.coordinates.map(rings => rings[0]))))"]))
def land(p, box): return np.any([inside(p, ring) for ring in coast if min(q[0] for q in ring) < box[2] and max(q[0] for q in ring) > box[0] and min(q[1] for q in ring) < box[3] and max(q[1] for q in ring) > box[1]], axis=0)
coarse = cubic(edges, (np.cumsum(np.frombuffer(zlib.decompress(base64.b64decode(field('heights'))), 'u1').astype(int)) % 256).reshape(h, w) ** 2 / 255 ** 2 * top)


def heights(place, box, columns, rows):
    km = np.array(place['km']); x, y = np.linspace(box[0], box[2], columns), np.linspace(box[3], box[1], rows); p = np.stack(np.meshgrid(x, y), -1); near = lambda v, low, high, soft: np.clip(np.minimum(v - low, high - v) / soft, 0, 1)
    up, crest = nearest(p, place['crests'], km); down, floor = nearest(p, place['valleys'], km); name, level = place.get('lake', (None, None))
    if name: lake = sum((json.loads(part) for part in re.search(rf"name: '{name}', shore: (\[\[.*?\]\]), offshore: (\[\[.*?\]\])", COASTS.read_text()).groups()), []); bank, _ = nearest(p, [[(*q, level) for q in lake + lake[:1]]], km)
    down = np.maximum(0, down - .7)
    if name: floor, down = np.where(bank < down + .7, level, floor), np.minimum(bank, down)
    drawn = floor + (crest - floor) * (down / np.maximum(.01, down + up)) ** 1.15; reach = np.clip((34 - up) / 14, 0, 1) * np.clip((34 - down) / 14, 0, 1)
    out = coarse(y[::-1], x)[::-1]; out = np.where(land(p, box), out + (gaussian_filter(drawn, place.get('soften', 0) / (np.array([y[0] - y[1], x[1] - x[0]]) * km[::-1])) - out) * reach, 0)
    for bounds, sheet in map(fine, place['sheets']):
        share = near(p[..., 0], bounds[0], bounds[2], .1) * near(p[..., 1], bounds[1], bounds[3], .1); out = sheet(np.clip(y, bounds[1], bounds[3])[::-1], np.clip(x, bounds[0], bounds[2]))[::-1] * share + out * (1 - share)
    middle, hill = place['hill']; round_it = np.moveaxis((p - middle) * km, -1, 0)
    if 'foot' in place: out = np.minimum(out, place['foot'](*round_it))
    out = np.maximum(out, hill(*round_it))
    return np.where(inside(p, lake), level, np.maximum(out, level + 1 + np.minimum(8, 60 * bank))) if name else np.maximum(0, out)


if __name__ == '__main__':
    for name in sys.argv[1:] or PLACES:
        place = PLACES[name]; (lon, lat), (west, south, east, north) = place['home'], place['region']; dx, dy, ex, ey = 4520 / (111320 * np.cos(np.radians(lat))), 3420 / 111320, (east - west) / 2, (north - south) / 2
        near, far = [lon - dx, lat - dy, lon + dx, lat + dy], [west - ex, south - ey, east + ex, north + ey]
        sheets[name] = [pack(near, heights(place, near, 161, 121)), pack(far, heights(place, far, 321, 257))]
    SHEETS.write_text(text[:text.index('{')] + json.dumps(sheets, indent=1) + text[text.rindex('}') + 1:])
