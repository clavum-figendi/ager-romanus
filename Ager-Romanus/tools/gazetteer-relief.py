"""The relief of the towns that tools/colony-relief.py has not measured, drawn between the measured heights of a gazetteer.
From the project directory: python3 tools/gazetteer-relief.py DUMP… [town …] | DUMP… --check (numpy, scipy)

DUMP is a file of GeoNames (download.geonames.org/export/dump, CC BY 4.0; used here: the dump of 2 October 2014). Column 17 of an entry is
the height of the ground there, the mean of ninety metres square of the Shuttle Radar Topography Mission. Round these towns there is an
entry for every two to five square kilometres of land: farms and chapels in the valleys, summits, streams.

The ground between the points follows the sheet of the world map, and what the points say otherwise is spread between them (a linear radial
basis over the forty-eight nearest). The coast is nought. Where the measured sheet of a neighbour reaches, that sheet is taken. `--check`
builds the measured sheets again in this way and says how far they come out from the measured ones (root mean square): 40 metres in Apulia,
70 in Etruria, 80 round Placentia, 120 in the high Apennines, 195 round Narbo. Once tools/colony-relief.py has run for all towns this file
is not needed.
"""
import csv, json, re, subprocess, sys
from pathlib import Path
import numpy as np
from scipy.interpolate import RBFInterpolator, RectBivariateSpline
from relief_sheets import FAR, NEAR, load, pack, save, unpack, windows

WORLD, COASTS = Path('content/geography/world-relief.js'), Path('src/ancient-coast.js')
SPREAD, FADE, SHORE = 48, .1, .8     # points that decide a height; degrees over which a neighbour's sheet gives way; kilometres between points on a coast
csv.field_size_limit(1 << 24)
# What no point shows: a lake that stands at a height of its own, and hills too small for the grid. `hill` and `foot` give metres by kilometres east and north
# of the middle of the hill: the ground is at least the one and at most the other.
TOWNS = {
    'luna': {}, 'copia': {}, 'turris': {},
    # A flat height some forty-five metres over the river, a kilometre and a half long and half as broad; the town stood at its northern end.
    'aleria': dict(hill=((9.5105, 42.0985), lambda x, y: 46 - 60 * np.clip((x / .34) ** 4 + (y / .72) ** 4 - 1, 0, 1))),
    # The acropolis, 42 metres high and four hundred paces long, in a bend of the channel.
    'buthrotum': dict(hill=((20.0205, 39.7455), lambda x, y: 42 - 42 * np.minimum(1, np.hypot(x / .42, y / .22)) ** 1.7)),
    # The town has a flat top some thirty metres over the water, three hundred paces from it. The lake stands at 370 metres as the tiles have it.
    'equestris': dict(lake=('Lacus Lemannus', 370), hill=((6.2388, 46.3828), lambda x, y: 402 - 30 * np.clip((x / .46) ** 4 + (y / .34) ** 4 - 1, 0, 3))),
    # The rock of the village is 694 metres high and stands free: the ground at its foot is brought down round it.
    'muranum': dict(hill=((16.137, 39.8425), lambda x, y: 694 - 26 * np.minimum(1, np.hypot(x, y) / .38) ** 1.6 - 340 * np.maximum(0, np.hypot(x, y) - .38)), foot=lambda x, y: 562 + 170 * np.maximum(0, np.hypot(x, y) - .8)),
}


def spline(bounds, heights, k=3): return RectBivariateSpline(np.linspace(bounds[1], bounds[3], heights.shape[0]), np.linspace(bounds[0], bounds[2], heights.shape[1]), heights[::-1], kx=k, ky=k)
def inside(p, ring):
    odd = np.zeros(p.shape[:-1], bool)
    for (xi, yi), (xj, yj) in zip(ring, ring[1:] + ring[:1]):
        if yi != yj: odd ^= ((yi > p[..., 1]) != (yj > p[..., 1])) & (p[..., 0] < (xj - xi) * (p[..., 1] - yi) / (yj - yi) + xi)
    return odd
def within(p, b, by=0): return (p[..., 0] > b[0] - by) & (p[..., 0] < b[2] + by) & (p[..., 1] > b[1] - by) & (p[..., 1] < b[3] + by)
def along(ring, box, km):
    """Points on a shore, no further apart than SHORE."""
    out = []
    for a, b in zip(ring, ring[1:] + ring[:1]):
        a, b = np.array(a), np.array(b); n = int(np.ceil(np.linalg.norm((b - a) * km) / SHORE)); line = a + np.linspace(0, 1, max(1, n), endpoint=False)[:, None] * (b - a); out.append(line[within(line, box)])
    return np.concatenate(out)


def points(dumps, boxes):
    """Longitude, latitude and height of every entry in one of the boxes that has a height, one for each fifty metres."""
    rows = [(float(r[5]), float(r[4]), int(r[16])) for d in dumps for r in csv.reader(open(d, encoding='utf-8'), delimiter='\t', quoting=csv.QUOTE_NONE) if len(r) > 16 and re.fullmatch(r'-?\d+', r[16]) and int(r[16]) > -100]
    p = np.array(rows); p = p[np.any([within(p, b, .2) for b in boxes], axis=0)]; p[:, 2] = np.maximum(0, p[:, 2])
    return p[np.unique(np.round(p[:, :2] * 2000).astype(int), axis=0, return_index=True)[1]]


world = WORLD.read_text(); field = lambda name: re.search(rf'{name}:"?([^",}}]+)', world)[1]
def world_sheet():
    import base64, zlib
    w, h, top = (int(field(k)) for k in ('width', 'height', 'top')); edges = json.loads(re.search(r'bounds:Object\.freeze\((\[[^\]]+\])\)', world)[1])
    return spline(edges, (np.cumsum(np.frombuffer(zlib.decompress(base64.b64decode(field('heights'))), 'u1').astype(int)) % 256).reshape(h, w) ** 2 / 255 ** 2 * top)
coarse = world_sheet()
coast = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', "import { ATLAS_GEOGRAPHY as A } from './src/atlas-data.js'; console.log(JSON.stringify(A.world.land.features.flatMap(f => f.geometry.coordinates.map(rings => rings[0]))))"]))


def heights(found, box, shape, sheets, close, lake=None, hill=None, foot=None):
    """The ground of a window. `close` is the window round a town, where the points add to a neighbour's sheet what is too small for it."""
    columns, rows = shape; km = np.array([111.32 * np.cos(np.radians((box[1] + box[3]) / 2)), 111.2]); g = np.stack(np.meshgrid(np.linspace(box[0], box[2], columns), np.linspace(box[3], box[1], rows)), -1).reshape(-1, 2)
    rings = [r for r in coast if min(q[0] for q in r) < box[2] and max(q[0] for q in r) > box[0] and min(q[1] for q in r) < box[3] and max(q[1] for q in r) > box[1]]
    land = np.any([inside(g, r) for r in rings], axis=0) if rings else np.zeros(len(g), bool)
    shore = [np.column_stack([line, np.zeros(len(line))]) for line in (along(r, [box[0] - .2, box[1] - .2, box[2] + .2, box[3] + .2], km) for r in rings)]
    if lake:
        name, level = lake; water = sum((json.loads(part) for part in re.search(rf"name: '{name}', shore: (\[\[.*?\]\]), offshore: (\[\[.*?\]\])", COASTS.read_text()).groups()), []); line = along(water, box, km); shore.append(np.column_stack([line, np.full(len(line), level)]))
    q = np.concatenate([found[within(found, box, .2)], *shore])
    def ground(p):
        """What is known without the points: the world's sheet, and a neighbour's where it reaches. And how far it reaches."""
        out, held = coarse.ev(p[:, 1], p[:, 0]), np.zeros(len(p))
        for bounds, sheet in sheets:
            share = np.clip(np.minimum.reduce([p[:, 0] - bounds[0], bounds[2] - p[:, 0], p[:, 1] - bounds[1], bounds[3] - p[:, 1]]) / FADE, 0, 1); on = share > 0; out[on] += (sheet.ev(p[on, 1], p[on, 0]) - out[on]) * share[on]; held = np.maximum(held, share)
        return out, held
    base, held = ground(g); known, _ = ground(q)
    out = base + RBFInterpolator(q[:, :2] * km, q[:, 2] - known, neighbors=SPREAD, kernel='linear', smoothing=.02)(g * km) * (1 if close else 1 - held)
    if foot: out = np.minimum(out, foot(*((g - hill[0]) * km).T))
    if hill: out = np.maximum(out, hill[1](*((g - hill[0]) * km).T))
    if lake: out = np.where(inside(g, water), level, np.maximum(out, level + 1))
    return np.where(land, np.maximum(1, out), 0).reshape(rows, columns)


if __name__ == '__main__':
    dumps, named = [a for a in sys.argv[1:] if Path(a).is_file()], [a for a in sys.argv[1:] if not Path(a).is_file()]; tables, places = load(), windows()
    measured = {town: (grids[1][0], spline(*unpack(grids[1]))) for town, grids in tables.items() if town not in TOWNS and len(grids) > 1}
    if named == ['--check']:
        found = points(dumps, [b for b, _ in measured.values()])
        for town, grids in tables.items():
            if town not in measured or within(found, measured[town][0]).sum() < 1500: continue
            bounds, true = unpack(grids[1]); off = (heights(found, bounds, FAR, [], False) - true)[true > 0]; print(f'{town:12} {within(found, bounds).sum():6} points, root mean square {np.sqrt((off ** 2).mean()):4.0f} m, mean {off.mean():4.0f} m, of heights that vary by {true[true > 0].std():.0f} m')
        sys.exit()
    names = named or list(TOWNS); found = points(dumps, [places[n][1] for n in names])
    for name in names:
        near, far = places[name]; reach = [s for s in measured.values() if s[0][0] < far[2] and s[0][2] > far[0] and s[0][1] < far[3] and s[0][3] > far[1]]
        tables[name] = [pack(near, heights(found, near, NEAR, reach, True, **TOWNS[name])), pack(far, heights(found, far, FAR, reach, False, **TOWNS[name]))]; print(name, within(found, far).sum(), 'points')
    save(tables)
