"""Offline geography conversion checks; reference coordinates from PROJ cs2cs."""
import importlib.util
import math
import struct
import hashlib
import tempfile
from pathlib import Path
import unittest

MODULE = Path(__file__).resolve().parents[1] / 'tools' / 'region_geo.py'


class RegionGeographyTests(unittest.TestCase):
    def test_terrain_resampling_verifies_bytes_and_pixel_centers(self):
        from PIL import Image
        geo = self.module()
        scratch = MODULE.parents[1] / 'artifacts'
        scratch.mkdir(exist_ok=True)
        with tempfile.TemporaryDirectory(dir=scratch) as folder:
            path = Path(folder) / 'tile.png'
            image = Image.new('RGB', (256, 256))
            image.putdata([(128 + (2 * x) // 256, (2 * x) % 256, 0) for y in range(256) for x in range(256)])
            image.save(path)
            manifest = {'bounds': [-90, -60, 90, 60], 'tiles': [{
                'x': 0, 'y': 0, 'z': 0, 'file': 'tile.png',
                'sha256': hashlib.sha256(path.read_bytes()).hexdigest(),
            }]}
            data = geo.resample_terrain(manifest, folder, size=3)
            self.assertEqual(data['width'], 3)
            self.assertEqual(data['height'], 3)
            self.assertEqual(data['heights'], [127, 255, 383] * 3)
            manifest['tiles'][0]['sha256'] = '0' * 64
            with self.assertRaises(ValueError):
                geo.resample_terrain(manifest, folder, size=3)

    def test_terrarium_tiles_use_web_mercator_and_signed_fractional_heights(self):
        geo = self.module()
        self.assertEqual(geo.tile_coordinates(0, 0, 0), (0.5, 0.5))
        self.assertEqual(geo.terrarium_height((128, 0, 0)), 0)
        self.assertEqual(geo.terrarium_height((127, 255, 0)), -1)
        self.assertEqual(geo.terrarium_height((128, 1, 128)), 1.5)
        x, y = geo.tile_coordinates(12.4912582, 41.889977, 9)
        self.assertGreater(x, 273)
        self.assertLess(x, 274)
        self.assertGreater(y, 190)
        self.assertLess(y, 191)

    def test_geopackage_multiline_z_keeps_original_xy(self):
        geo = self.module()
        for order, flag in [('<', 1), ('>', 0)]:
            # Real GPKG layout: XY envelope + ISO MultiLineStringZ/LineStringZ.
            header = b'GP\x00' + bytes([flag | 2]) + struct.pack(order + 'i4d', 3395, 1, 3, 2, 4)
            line = bytes([flag]) + struct.pack(order + 'II6d', 1002, 2, 1, 2, math.nan, 3, 4, 0)
            blob = header + bytes([flag]) + struct.pack(order + 'II', 1005, 1) + line
            self.assertEqual(geo.read_gpkg_lines(blob), [[(1., 2.), (3., 4.)]])
            with self.assertRaises(ValueError):
                geo.read_gpkg_lines(blob[:-3])
            with self.assertRaises(ValueError):
                geo.read_gpkg_lines(blob + b'extra')

    def module(self):
        self.assertTrue(MODULE.is_file(), 'regional geography converter is missing')
        spec = importlib.util.spec_from_file_location('region_geo', MODULE)
        module = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(module)
        return module

    def test_itinere_uses_ellipsoidal_not_web_mercator(self):
        geo = self.module()
        # Independent PROJ: longlat WGS84 -> merc WGS84, metre output.
        for lon, lat, x, y in [
            (12.4912582, 41.889977, 1390520.502191303, 5115975.004385196),
            (11.6, 41.2, 1291306.093201973, 5013734.742384578),
            (13.3, 42.45, 1480549.227550538, 5199779.440040590),
        ]:
            actual = geo.mercator3395(lon, lat)
            self.assertAlmostEqual(actual[0], x, places=5)
            self.assertAlmostEqual(actual[1], y, places=5)
            restored = geo.lonlat3395(x, y)
            self.assertAlmostEqual(restored[0], lon, places=9)
            self.assertAlmostEqual(restored[1], lat, places=9)
            spherical_y = 6378137 * math.log(math.tan(math.pi / 4 + math.radians(lat) / 2))
            self.assertGreater(abs(actual[1] - spherical_y), 20000)


if __name__ == '__main__':
    unittest.main()
