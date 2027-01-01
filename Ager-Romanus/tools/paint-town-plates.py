#!/usr/bin/env python3
"""Paint a town plate from a capture of the game's own 3D town (tools/render-town-plates.mjs), or a feast or an event of its streets (tools/render-street-plates.mjs).

The town in the picture is the town as the game builds it. Above it this script paints what the flat view cannot show:
a sky and the far country each place is known for (the horned mountain across the gulf from Carthage, the Rock above
Carteia, Acrocorinth, the snow of the Alps beyond Lugdunum), then works the whole into brushwork.
Requires NumPy and OpenCV with the contrib modules (cv2.xphoto). Usage: paint-town-plates.py <captures dir> [place | feast-name | event-name ...]
"""
import sys
from pathlib import Path
import cv2
import numpy as np

ASSETS = Path(__file__).resolve().parents[1] / 'assets'
OUT = ASSETS / 'plates'
WIDE = (720, 400)  # the size of a scene
SIZE, HORIZON = 627, 288  # plate edge, and the row where the far country meets the near

# Far country by place: sky (zenith, horizon), sea beyond the town or none, and ridges from far to near as
# (base tone, height, roughness, snow line or 0, landmark or None). A landmark is (centre, width, height, shape).
PLACES = {
    'carthage': dict(capture='carthage-122', sky=((92, 148, 204), (238, 222, 190)), sea=(58, 128, 150),
                     ridges=[((150, 150, 164), 44, .5, 0, (.66, .34, 84, 'horns')), ((176, 156, 122), 16, .4, 0, None)]),
    'carteia': dict(capture='carteia-171', sky=((84, 142, 206), (236, 226, 200)), sea=(48, 112, 150),
                    ridges=[((158, 166, 182), 40, .6, 0, None), ((128, 132, 136), 10, .3, 0, (.3, .34, 100, 'rock')), ((150, 146, 110), 14, .4, 0, None)]),
    'narbo': dict(capture='narbo-118', sky=((104, 152, 200), (232, 226, 206)), sea=(96, 148, 156),
                  ridges=[((164, 172, 190), 66, .7, 46, None), ((150, 150, 124), 30, .6, 0, None), ((158, 160, 112), 12, .4, 0, None)]),
    'corinth': dict(capture='corinth-44', sky=((78, 138, 208), (240, 228, 198)), sea=(44, 106, 160),
                    ridges=[((152, 160, 182), 52, .7, 0, None), ((146, 132, 108), 14, .4, 0, (.36, .4, 112, 'mesa')), ((168, 156, 110), 12, .4, 0, None)]),
    'palma': dict(capture='palma-123', sky=((80, 146, 210), (240, 230, 204)), sea=(50, 136, 168),
                  ridges=[((142, 154, 176), 84, .8, 0, None), ((132, 146, 118), 40, .7, 0, None), ((170, 164, 118), 12, .4, 0, None)]),
    'sinope': dict(capture='sinope-45', sky=((98, 136, 178), (214, 218, 214)), sea=(42, 92, 122),
                   ridges=[((112, 132, 142), 70, .7, 0, None), ((70, 104, 88), 42, .7, 0, None), ((92, 122, 84), 16, .5, 0, None)]),
    'lugdunum': dict(capture='lugdunum-43', sky=((102, 146, 196), (226, 226, 214)), sea=None,
                     ridges=[((150, 164, 190), 96, .9, 52, (.62, .42, 128, 'peak')), ((118, 142, 148), 44, .7, 0, None), ((98, 132, 92), 22, .5, 0, None)]),
}


def smooth_noise(rng, n, octaves, roughness):
    """A band-limited profile of n samples in 0..1."""
    out = np.zeros(n)
    for o in range(octaves):
        knots = rng.random(4 * 2 ** o + 2)
        out += np.interp(np.linspace(0, len(knots) - 1, n), np.arange(len(knots)), knots) * roughness ** o
    return (out - out.min()) / max(1e-6, np.ptp(out))


def landmark(x, centre, width, height, shape):
    d = (x - centre) / width
    if shape == 'horns':  # Two peaks side by side with a saddle between.
        return height * np.maximum(np.clip(1 - np.abs(d + .28) * 3.2, 0, 1), .92 * np.clip(1 - np.abs(d - .26) * 3.4, 0, 1)) + height * .35 * np.clip(1 - np.abs(d) * 1.6, 0, 1)
    if shape == 'rock':  # A long back that ends in a cliff.
        return height * np.clip(1 - np.maximum(-d * 2.2, d * 9), 0, 1) ** .7
    if shape == 'mesa':  # A steep mass with a broken, nearly level top and long skirts.
        return height * (.78 * np.clip(1.5 - np.abs(d) * 4.2, 0, 1) ** .5 + .22 * np.clip(1 - np.abs(d) * 1.5, 0, 1)) * (1 - .07 * np.sin(d * 23) - .05 * np.sin(d * 61))
    return height * np.clip(1 - np.abs(d) * 2.4, 0, 1) ** 1.4  # peak


def backdrop(place, rng):
    """Sky, far ridges and (on a coast) a band of sea, down to the horizon row and a little past it."""
    spec, rows, x = PLACES[place], HORIZON + 40, np.linspace(0, 1, SIZE)
    zenith, low = (np.array(c[::-1], np.float32) for c in spec['sky'])
    t = (np.linspace(0, 1, rows) ** .8)[:, None, None]
    sky = (zenith * (1 - t) + low * t) * np.ones((1, SIZE, 1), np.float32)
    # Clouds: blurred noise, flattened toward the horizon.
    cloud = cv2.resize(rng.random((9, 14)).astype(np.float32), (SIZE, rows), interpolation=cv2.INTER_CUBIC)
    cloud += .5 * cv2.resize(rng.random((22, 40)).astype(np.float32), (SIZE, rows), interpolation=cv2.INTER_CUBIC)
    cover = np.clip((cloud - .92) * 2.4, 0, 1) * np.linspace(1, .25, rows, dtype=np.float32)[:, None]
    sky += (np.array([250, 248, 244], np.float32) - sky) * cv2.GaussianBlur(cover, (0, 0), 5)[..., None] * .8
    canvas, base = sky.copy(), HORIZON - (22 if spec['sea'] else 0)
    for i, (tone, height, rough, snow, mark) in enumerate(spec['ridges']):
        near = (i + 1) / len(spec['ridges'])
        crest = base - height * (.35 + .65 * smooth_noise(rng, SIZE, 4, rough * .6))
        if mark: crest = np.minimum(crest, base - landmark(x, *mark))
        crest = cv2.GaussianBlur(crest.astype(np.float32)[None, :], (0, 0), 2.5)[0]
        rows_at = np.arange(rows)[:, None]
        inside = np.clip(rows_at - crest[None, :] + .5, 0, 1).astype(np.float32)[..., None]
        colour = np.array(tone[::-1], np.float32) * (.75 + .25 * near) + low * (.25 - .25 * near)
        # Light from the left on every spur: slopes that fall to the right stand in shadow.
        fall = cv2.GaussianBlur(np.gradient(crest).astype(np.float32)[None, :], (0, 0), 6)
        relief = cv2.resize(rng.random((rows // 7 + 2, SIZE // 9 + 2)).astype(np.float32), (SIZE, rows), interpolation=cv2.INTER_CUBIC)
        shade = colour * (1 - .2 * np.clip(fall, -1, 1) - .12 * (relief - .5))[..., None]
        if snow: shade = np.where((rows_at < base - snow - 14 * relief)[..., None], np.array([246, 244, 240], np.float32) * (1 - .22 * np.clip(fall, 0, 1))[..., None], shade)
        canvas = canvas * (1 - inside) + shade * inside
    if spec['sea']:
        sea = np.array(spec['sea'][::-1], np.float32)
        band = np.clip((np.arange(rows) - base + 1) / 2, 0, 1).astype(np.float32)[:, None, None]
        depth = np.clip((np.arange(rows) - base) / 30, 0, 1).astype(np.float32)[:, None, None]
        water = (low * .45 + sea * .55) * (1 - depth) + sea * depth
        glint = cv2.GaussianBlur((rng.random((rows, SIZE)) > .93).astype(np.float32), (0, 0), sigmaX=5, sigmaY=.6)[..., None]
        canvas = canvas * (1 - band) + (water + 70 * glint) * band
    return np.clip(canvas, 0, 255).astype(np.uint8)


def brushwork(plate, rng):
    """Strokes, then a warmer and fuller palette, a low sun from the left and a darkened edge."""
    plate = cv2.xphoto.oilPainting(plate, 2, 1)
    plate = cv2.detailEnhance(plate, sigma_s=6, sigma_r=.1)
    hsv = cv2.cvtColor(plate, cv2.COLOR_BGR2HSV)
    hsv[..., 1] = cv2.LUT(hsv[..., 1], np.clip(np.arange(256) * 1.16, 0, 255).astype(np.uint8))
    plate = cv2.cvtColor(hsv, cv2.COLOR_HSV2BGR).astype(np.float32)
    h, w = plate.shape[:2]
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32) / np.array([h, w], np.float32)[:, None, None]
    plate *= (1.08 - .16 * xx - .06 * yy)[..., None] * np.array([.96, 1, 1.05], np.float32)
    plate *= (1 - .42 * np.clip(np.hypot(xx - .5, yy - .5) * 1.45 - .42, 0, 1) ** 1.6)[..., None]
    grain = cv2.GaussianBlur(rng.normal(0, 5, (h, w)).astype(np.float32), (0, 0), .7)[..., None]
    return np.clip(plate + grain, 0, 255).astype(np.uint8)


def street(name, captures):
    """What was to be seen in the street is painted as it was, evened in its light so that nothing is lost in the shade."""
    shot = cv2.imread(str(captures / f'{name}.png'))
    if shot is None: raise SystemExit(f'No capture for {name} in {captures}')
    lab = cv2.cvtColor(cv2.resize(shot, WIDE, interpolation=cv2.INTER_AREA), cv2.COLOR_BGR2LAB)
    level = lab[..., 0].mean()
    lab[..., 0] = cv2.LUT(lab[..., 0], (255 * (np.arange(256) / 255) ** np.clip(np.log(.5) / np.log(level / 255), .55, 1.1)).astype(np.uint8))
    # Keep these comparisons beside the captures. The shipping illustrations are independent paintings.
    cv2.imwrite(str(captures / f'scene-{name}.webp'), brushwork(cv2.cvtColor(lab, cv2.COLOR_LAB2BGR), np.random.default_rng(sum(map(ord, name)))), [cv2.IMWRITE_WEBP_QUALITY, 74])
    print('painted', name)


def paint(place, captures):
    rng = np.random.default_rng(sum(map(ord, place)))
    shot = cv2.imread(str(captures / f"{PLACES[place]['capture']}.png"))
    if shot is None: raise SystemExit(f'No capture for {place} in {captures}')
    h, w = shot.shape[:2]
    side = min(h, w)
    town = cv2.resize(shot[(h - side) // 2:(h + side) // 2, (w - side) // 2:(w + side) // 2], (SIZE, SIZE), interpolation=cv2.INTER_AREA)
    far = backdrop(place, rng)
    # The town begins under the horizon: it is pushed down, and its far edge is lost in haze.
    rise = HORIZON - 26
    plate = np.empty((SIZE, SIZE, 3), np.uint8)
    plate[:far.shape[0]] = far
    near = cv2.resize(town, (SIZE, SIZE - rise), interpolation=cv2.INTER_AREA)
    haze = np.array(PLACES[place]['sky'][1][::-1], np.float32)
    ramp = np.clip((np.arange(SIZE - rise, dtype=np.float32) - 10) / 34, 0, 1)[:, None, None]
    veil = np.clip(.3 - np.arange(SIZE - rise, dtype=np.float32) / 420, 0, .3)[:, None, None]
    lower = near.astype(np.float32) * (1 - veil) + haze * veil
    under = np.empty_like(lower)
    under[:] = lower
    under[:far.shape[0] - rise] = far[rise:].astype(np.float32)
    under[far.shape[0] - rise:] = lower[far.shape[0] - rise:]
    plate[rise:] = np.clip(under * (1 - ramp) + lower * ramp, 0, 255).astype(np.uint8)
    plate = brushwork(plate, rng)
    OUT.mkdir(parents=True, exist_ok=True)
    cv2.imwrite(str(OUT / f'{place}.webp'), plate, [cv2.IMWRITE_WEBP_QUALITY, 84])
    print('painted', place)


if __name__ == '__main__':
    if len(sys.argv) < 2: raise SystemExit(__doc__)
    folder = Path(sys.argv[1])
    for name in sys.argv[2:] or [*PLACES]: (street if name.startswith(('feast-', 'event-')) else paint)(name, folder)
