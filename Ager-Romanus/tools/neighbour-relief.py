"""The relief of Equestris, made out of what the game already carries. From the project directory: python3 tools/neighbour-relief.py (numpy, scipy)

tools/colony-relief.py measures every region from the Mapzen Terrain Tiles; once it has run again this file is not needed. Until then the
sheet of Lugdunum, about 900 metres to a sample, reaches over Nyon to 6.55° E and 46.85° N, with the whole Jura, Geneva and half the lake.
East of that the ground is drawn from known heights: the chief summits and passes along each crest and the floors of the valleys between,
in metres above the sea. Between a crest and a valley the slope is even. Beyond those lines there is only the sheet of the world map.
"""
import base64, json, re, zlib
from pathlib import Path
import numpy as np
from scipy.interpolate import RectBivariateSpline

SHEETS, WORLD, COASTS = Path('content/geography/colony-relief.js'), Path('content/geography/world-relief.js'), Path('src/ancient-coast.js')
PLACE, NEIGHBOUR, HOME, REGION = 'equestris', 'lugdunum', (6.2397, 46.3822), (5.3, 45.8, 7.5, 47.35)
LAKE = 370  # as the tiles have it
KM = np.array([76.9, 111.2])  # to a degree, at 46.4° N
CRESTS = [
    [(6.70, 45.70, 2480), (6.80, 45.82, 3673), (6.865, 45.833, 4806), (6.95, 45.86, 4013), (6.99, 45.87, 4208), (7.045, 45.922, 3820), (7.018, 45.958, 3901), (7.0, 45.99, 3540), (7.02, 46.06, 2690)],  # Mont Blanc
    [(6.80, 45.92, 2525), (6.853, 46.025, 3096), (6.83, 46.10, 2750), (6.89, 46.13, 3220), (6.923, 46.161, 3257), (6.965, 46.19, 1950)],  # Buet, Dents du Midi
    [(6.66, 46.37, 1700), (6.728, 46.353, 2221), (6.786, 46.334, 2432), (6.82, 46.36, 2172)], [(6.58, 46.30, 1600), (6.607, 46.187, 2244), (6.65, 46.13, 1950)], [(6.72, 46.24, 2140), (6.80, 46.17, 2466), (6.83, 46.10, 2750)],  # Oche, Enfer, Hautforts
    [(6.556, 45.956, 2750), (6.47, 45.83, 2600), (6.40, 45.74, 2300)], [(6.55, 45.55, 2400), (6.67, 45.65, 2890), (6.76, 45.70, 2690), (6.884, 45.68, 2188), (6.95, 45.60, 3200)],
    [(7.05, 46.17, 1800), (7.075, 46.20, 2969), (7.126, 46.237, 3051), (7.189, 46.304, 3210), (7.36, 46.36, 3248), (7.53, 46.40, 3244), (7.69, 46.425, 3697), (7.85, 46.39, 3934), (7.96, 46.537, 4158)],  # Diablerets to the Jungfrau
    [(7.16, 46.07, 2100), (7.251, 45.891, 3727), (7.299, 45.938, 4314), (7.42, 45.99, 3870), (7.605, 45.97, 4171), (7.658, 45.976, 4478), (7.867, 45.937, 4634)], [(7.045, 45.922, 3820), (7.10, 45.88, 2890), (7.17, 45.869, 2469), (7.251, 45.891, 3727)],  # Combin to Monte Rosa; the Poenine pass
    [(7.605, 45.97, 4171), (7.61, 46.034, 4357), (7.716, 46.10, 4505), (7.72, 46.20, 3200)], [(7.867, 45.937, 4634), (7.859, 46.094, 4545), (7.90, 46.22, 3100)], [(7.42, 45.99, 3870), (7.39, 46.12, 2900)],
    [(6.96, 46.41, 1600), (6.976, 46.432, 2042), (7.02, 46.47, 1890), (7.148, 46.528, 2389), (7.25, 46.60, 2100), (7.45, 46.66, 2190)], [(6.96, 46.47, 1200), (7.018, 46.549, 2002)], [(6.98, 46.36, 1900), (7.0, 46.38, 2331), (7.10, 46.42, 2360)],  # above Montreux
    [(6.62, 46.55, 700), (6.70, 46.57, 900), (6.75, 46.62, 860)], [(6.41, 46.78, 1480), (6.538, 46.85, 1607), (6.73, 46.93, 1460), (6.83, 47.03, 1420), (7.06, 47.13, 1607), (7.35, 47.22, 1290), (7.55, 47.28, 1240)],  # Jorat; the Jura beyond Eburodunum
]
VALLEYS = [
    [(6.90, 46.395, 372), (6.95, 46.28, 390), (7.00, 46.21, 420), (7.07, 46.11, 465), (7.20, 46.17, 478), (7.36, 46.23, 490), (7.53, 46.29, 540), (7.88, 46.29, 650), (7.99, 46.32, 680)],  # the Rhône
    [(7.07, 46.11, 465), (7.145, 46.03, 900), (7.21, 45.95, 1630)], [(6.97, 45.79, 1224), (7.18, 45.70, 700), (7.32, 45.737, 583), (7.62, 45.75, 530), (7.87, 45.47, 250)], [(7.30, 45.80, 1100), (7.32, 45.737, 583)],
    [(6.40, 46.12, 450), (6.58, 46.06, 485), (6.63, 45.94, 550), (6.71, 45.92, 580), (6.79, 45.89, 990), (6.87, 45.92, 1035), (6.93, 46.03, 1260)], [(6.58, 46.06, 485), (6.66, 46.10, 650), (6.775, 46.055, 760)],  # Arve and Giffre
    [(6.955, 46.25, 424), (6.87, 46.175, 1050)], [(6.50, 46.39, 380), (6.57, 46.33, 540), (6.72, 46.28, 930), (6.84, 46.265, 1200)], [(6.57, 46.33, 540), (6.655, 46.235, 800), (6.71, 46.18, 1000)],
    [(6.97, 46.32, 417), (7.05, 46.36, 980), (7.16, 46.35, 1150)], [(7.29, 46.475, 1050), (7.13, 46.475, 960), (7.05, 46.52, 860), (7.08, 46.62, 700), (7.15, 46.80, 560), (7.20, 46.95, 480)], [(6.80, 46.50, 640), (6.80, 46.67, 510), (6.94, 46.82, 450), (7.05, 46.95, 432)],
    [(6.60, 46.52, 380), (6.57, 46.62, 480), (6.60, 46.74, 440), (6.66, 46.79, 432), (6.85, 46.90, 429), (7.05, 47.03, 429), (7.30, 47.15, 430), (7.55, 47.22, 430)], [(6.39, 45.675, 345), (6.53, 45.485, 480), (6.77, 45.62, 810)],
    [(6.50, 46.98, 760), (6.75, 47.05, 900), (6.95, 47.20, 800), (7.10, 47.30, 500)],
]


def module(path): text = path.read_text(); return text, json.loads(text[text.index('{'):text.rindex('}') + 1])
def cubic(bounds, heights): return RectBivariateSpline(np.linspace(bounds[1], bounds[3], heights.shape[0]), np.linspace(bounds[0], bounds[2], heights.shape[1]), heights[::-1], kx=3, ky=3)
def pack(bounds, heights): h = np.rint(heights).astype(int); return [bounds, h.shape[1], h.shape[0], base64.b64encode(zlib.compress(np.diff(h.flatten(), prepend=0).astype('<i2').tobytes(), 9)).decode()]
def nearest(p, lines):
    """Kilometres from each point to the nearest of the lines, and the height of that line there."""
    best, metres = np.full(p.shape[:-1], np.inf), np.zeros(p.shape[:-1])
    for line in lines:
        for a, b in zip(line, line[1:]):
            q, u, v = p * KM, np.array(a[:2]) * KM, np.array(b[:2]) * KM; t = np.clip((q - u) @ (v - u) / max(1e-9, (v - u) @ (v - u)), 0, 1); d = np.linalg.norm(q - u - t[..., None] * (v - u), axis=-1)
            closer = d < best; best[closer], metres[closer] = d[closer], (a[2] + (b[2] - a[2]) * t)[closer]
    return best, metres
def inside(p, ring):
    odd = np.zeros(p.shape[:-1], bool)
    for (xi, yi), (xj, yj) in zip(ring, ring[1:] + ring[:1]):
        if yi != yj: odd ^= ((yi > p[..., 1]) != (yj > p[..., 1])) & (p[..., 0] < (xj - xi) * (p[..., 1] - yi) / (yj - yi) + xi)
    return odd


text, sheets = module(SHEETS)
bounds, width, height, packed = sheets[NEIGHBOUR][1]
fine = cubic(bounds, np.frombuffer(zlib.decompress(base64.b64decode(packed)), '<i2').cumsum().reshape(height, width).astype(float))
world = WORLD.read_text(); field = lambda name: re.search(rf'{name}:"?([^",}}]+)', world)[1]
w, h, top = (int(field(k)) for k in ('width', 'height', 'top')); edges = json.loads(re.search(r'bounds:Object\.freeze\((\[[^\]]+\])\)', world)[1])
coarse = cubic(edges, (np.cumsum(np.frombuffer(zlib.decompress(base64.b64decode(field('heights'))), 'u1').astype(int)) % 256).reshape(h, w) ** 2 / 255 ** 2 * top)
shore, offshore = (json.loads(part) for part in re.search(r"name: 'Lacus Lemannus', shore: (\[\[.*?\]\]), offshore: (\[\[.*?\]\])", COASTS.read_text()).groups()); lake = shore + offshore


def heights(box, columns, rows):
    x, y = np.linspace(box[0], box[2], columns), np.linspace(box[3], box[1], rows); p = np.stack(np.meshgrid(x, y), -1); near = lambda v, low, high, soft: np.clip(np.minimum(v - low, high - v) / soft, 0, 1)
    up, crest = nearest(p, CRESTS); down, floor = nearest(p, VALLEYS); bank, _ = nearest(p, [[(*q, LAKE) for q in lake + lake[:1]]])
    floor, down = np.where(bank < down, LAKE, floor), np.minimum(bank, np.maximum(0, down - .7))
    drawn = floor + (crest - floor) * (down / np.maximum(.01, down + up)) ** 1.15; reach = np.clip((34 - up) / 14, 0, 1) * np.clip((34 - down) / 14, 0, 1)
    far = coarse(y[::-1], x)[::-1]; far = far + (drawn - far) * reach
    share = near(p[..., 0], bounds[0], 6.55, .1) * near(p[..., 1], bounds[1], 46.85, .1); out = fine(np.clip(y, bounds[1], bounds[3])[::-1], np.clip(x, bounds[0], bounds[2]))[::-1] * share + far * (1 - share)
    # The hill of the town: a flat top some thirty metres over the water, three hundred paces from it.
    hill = np.sum(((p - [6.2388, 46.3828]) * KM / [.46, .34]) ** 4, axis=-1); out = np.maximum(out, 402 - 30 * np.clip(hill - 1, 0, 3))
    return np.where(inside(p, lake), LAKE, np.maximum(out, LAKE + 1 + np.minimum(8, 60 * bank)))


if __name__ == '__main__':
    (lon, lat), (west, south, east, north) = HOME, REGION; dx, dy, ex, ey = 4520 / (111320 * np.cos(np.radians(lat))), 3420 / 111320, (east - west) / 2, (north - south) / 2
    near, far = [lon - dx, lat - dy, lon + dx, lat + dy], [west - ex, south - ey, east + ex, north + ey]
    sheets[PLACE] = [pack(near, heights(near, 161, 121)), pack(far, heights(far, 321, 257))]
    SHEETS.write_text(text[:text.index('{')] + json.dumps(sheets, indent=1) + text[text.rindex('}') + 1:])
