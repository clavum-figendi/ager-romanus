"""Period street surface: compacted gravel (glarea strata) for towns before the censors of 174 BCE
contracted the first silex paving (Livy 41.27). Tileable 1024 px WebP, regenerated deterministically."""
from pathlib import Path
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter

OUT = Path(__file__).resolve().parents[2] / 'assets/city/art'
N = 1024
rng = np.random.default_rng(174)


def tile_noise(sigma, amp=1.0):
    return gaussian_filter(rng.normal(0, 1, (N, N)), sigma, mode='wrap') * amp


def glarea():
    # Sandy lime binder, warm grey-ochre, broken by broad damp and dry patches and fine grit.
    patches = tile_noise(70)
    patches = (patches - patches.min()) / np.ptp(patches)
    base = np.stack([156 + 20 * patches, 143 + 18 * patches, 117 + 14 * patches], -1)
    base += (tile_noise(.7, 26) + tile_noise(3, 10))[..., None]
    # Small pebbles: blobs of band-passed noise, coloured from river gravel and crushed tufa and
    # lit from the upper left so they read as raised.
    blob = tile_noise(1.3)
    blob = (blob - blob.mean()) / blob.std()
    mask = np.clip((blob - 1.15) * 2.2, 0, 1)
    pick = tile_noise(2.2)
    pick = ((pick - pick.min()) / np.ptp(pick) * 5.999).astype(int)
    palette = np.array([[170, 160, 140], [128, 120, 108], [184, 158, 118], [112, 106, 100], [192, 184, 166], [152, 120, 92]], float)
    stone = palette[pick]
    relief = np.roll(blob, (1, 1), (0, 1)) - np.roll(blob, (-1, -1), (0, 1))
    stone *= (1 + .07 * relief)[..., None]
    out = base * (1 - mask[..., None]) + stone * mask[..., None]
    # Faint ruts and trampled bands: broad, low-contrast streaks.
    out *= (1 - .05 * np.clip(tile_noise(40) * 3, -1, 1))[..., None]
    Image.fromarray(np.clip(out, 0, 255).astype('uint8')).save(OUT / 'glarea.webp', quality=86, method=6)


if __name__ == '__main__':
    glarea()
