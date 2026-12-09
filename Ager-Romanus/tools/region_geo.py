"""Small offline geography conversion primitives (no GIS runtime dependency).

Itiner-e's pinned GeoPackage uses EPSG:3395, NOT spherical EPSG:3857.
Mixing these projections displaces Latium's roads by over twenty kilometres.
"""
import math
import struct
import hashlib
from pathlib import Path

RADIUS = 6378137.0
ECCENTRICITY = math.sqrt(1 - (1 - 1 / 298.257223563) ** 2)


def tile_coordinates(lon, lat, zoom):
    scale = 2 ** zoom
    return ((lon + 180) / 360 * scale,
            (1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * scale)


def terrarium_height(rgb):
    return rgb[0] * 256 + rgb[1] + rgb[2] / 256 - 32768


def resample_terrain(manifest, folder, size=257):
    """Bilinearly resample verified Terrarium pixel centers to a lon/lat grid.

    Rows run north to south; values are rounded metres, including bathymetry.
    No noise or invented relief is introduced. Pillow is authoring-only.
    """
    from PIL import Image
    if not isinstance(size, int) or not 2 <= size <= 1025:
        raise ValueError('Unsupported terrain grid size')
    folder = Path(folder).resolve()
    tiles = {}
    zooms = set()
    for tile in manifest['tiles']:
        path = (folder / tile['file']).resolve()
        if not path.is_relative_to(folder):
            raise ValueError('Tile path outside intake directory')
        if hashlib.sha256(path.read_bytes()).hexdigest() != tile['sha256']:
            raise ValueError('Terrain tile checksum mismatch')
        with Image.open(path) as image:
            if image.size != (256, 256) or image.mode != 'RGB':
                raise ValueError('Unsupported terrain tile format')
            tiles[tile['x'], tile['y']] = image.copy()
        zooms.add(tile['z'])
    if len(zooms) != 1:
        raise ValueError('Terrain tile zoom levels differ')
    zoom = next(iter(zooms))
    west, south, east, north = manifest['bounds']
    if not (-180 <= west < east <= 180 and -85 < south < north < 85):
        raise ValueError('Invalid terrain bounds')

    def pixel(x, y):
        key = (x // 256, y // 256)
        if key not in tiles:
            raise ValueError('Terrain intake does not cover sample')
        return terrarium_height(tiles[key].getpixel((x % 256, y % 256)))

    heights = []
    for row in range(size):
        lat = north - (north - south) * row / (size - 1)
        for col in range(size):
            lon = west + (east - west) * col / (size - 1)
            tx, ty = tile_coordinates(lon, lat, zoom)
            px, py = tx * 256 - .5, ty * 256 - .5
            ix, iy = math.floor(px), math.floor(py)
            fx, fy = px - ix, py - iy
            a = pixel(ix, iy) * (1 - fx) + pixel(ix + 1, iy) * fx
            b = pixel(ix, iy + 1) * (1 - fx) + pixel(ix + 1, iy + 1) * fx
            heights.append(round(a * (1 - fy) + b * fy))
    return {'bounds': list(manifest['bounds']), 'width': size, 'height': size,
            'rowOrder': 'north-to-south', 'units': 'metres', 'heights': heights}


def mercator3395(lon, lat):
    phi = math.radians(lat)
    e_sin = ECCENTRICITY * math.sin(phi)
    return (RADIUS * math.radians(lon),
            RADIUS * math.log(math.tan(math.pi / 4 + phi / 2)
                              * ((1 - e_sin) / (1 + e_sin)) ** (ECCENTRICITY / 2)))


def lonlat3395(x, y):
    t = math.exp(y / RADIUS)
    phi = 2 * math.atan(t) - math.pi / 2
    for _ in range(16):
        e_sin = ECCENTRICITY * math.sin(phi)
        next_phi = 2 * math.atan(t * ((1 + e_sin) / (1 - e_sin))
                                 ** (ECCENTRICITY / 2)) - math.pi / 2
        if abs(next_phi - phi) < 1e-14:
            phi = next_phi
            break
        phi = next_phi
    return math.degrees(x / RADIUS), math.degrees(phi)


def read_gpkg_lines(blob):
    """Read bounded standard LineString/MultiLineString ISO WKB, discarding Z/M.

    This deliberately rejects other geometry and projection types. The original
    WKB is retained in the intake subset; no precision or heights are invented.
    """
    if len(blob) < 8 or blob[:3] != b'GP\x00' or blob[3] & 0xf0:
        raise ValueError('Unsupported GeoPackage geometry header')
    envelope = {0: 0, 1: 4, 2: 6, 3: 6, 4: 8}.get((blob[3] >> 1) & 7)
    if envelope is None:
        raise ValueError('Invalid GeoPackage envelope')
    header_order = '<' if blob[3] & 1 else '>'
    if struct.unpack_from(header_order + 'i', blob, 4)[0] != 3395:
        raise ValueError('Expected EPSG:3395 road geometry')
    pos = 8 + envelope * 8

    def read(fmt):
        nonlocal pos
        size = struct.calcsize(fmt)
        if pos + size > len(blob):
            raise ValueError('Truncated road geometry')
        values = struct.unpack_from(fmt, blob, pos)
        pos += size
        return values

    def geometry(depth=0):
        if depth > 1:
            raise ValueError('Nested road geometry')
        byte_order, = read('B')
        if byte_order not in (0, 1):
            raise ValueError('Invalid WKB byte order')
        order = '<' if byte_order else '>'
        kind, count = read(order + 'II')
        dimensions = {0: 2, 1: 3, 2: 3, 3: 4}.get(kind // 1000)
        if dimensions is None or count > len(blob):
            raise ValueError('Unsupported or excessive road geometry')
        if kind % 1000 == 5 and depth == 0:
            return [line for _ in range(count) for line in geometry(depth + 1)]
        if kind % 1000 != 2 or count < 2:
            raise ValueError('Expected road LineString')
        line = []
        for _ in range(count):
            values = read(order + 'd' * dimensions)
            if not all(math.isfinite(x) for x in values[:2]):
                raise ValueError('Nonfinite road coordinate')
            line.append(values[:2])
        return [line]

    lines = geometry()
    if pos != len(blob):
        raise ValueError('Trailing road geometry bytes')
    return lines
