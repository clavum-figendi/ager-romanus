#!/usr/bin/env python3
"""Fetch the pinned 0 A.D. music, encode it as Opus and record both files in assets/audio-0ad/intake.json.
Run tools/build-audio-pack.py afterwards. Requires ffmpeg and, for pieces not yet in the folder given, network access.

    python3 tools/build-score.py [folder with the original .ogg files]
"""
import hashlib
import json
import re
import subprocess
import sys
import tempfile
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PACK = ROOT / 'assets/audio-0ad'
MIRROR = 'https://raw.githubusercontent.com/0ad/0ad/{commit}/binaries/data/mods/public/audio/music/{name}.ogg'
ORIGIN = 'https://gitea.wildfiregames.com/0ad/0ad/media/commit/{commit}/binaries/data/mods/public/audio/music/{name}.ogg'
# The first eight are inside the single-file game; the others lie beside it (tools/lean-media.mjs).
PIECES = {**dict.fromkeys(['The_Governor', 'Roman_Ingenuity', 'Harvest_Festival', 'Juno_Protect_You', 'Helen_Leaves_Sparta', 'Celtica', 'The_Hellespont', 'Peaks_of_Atlas'], 60),
          **dict.fromkeys(['Honor_Bound', 'Mediterranean_Waves', 'Elysian_Fields', "Water's_Edge", 'Sunrise', 'Cisalpine_Gaul', 'The_Pillars_of_Hercules', 'Harsh_Lands_Rugged_People',
                           'Forging_a_City-State', 'An_old_Warhorse_goes_to_Pasture', 'From_Every_Corner', 'Harvest_Moon', 'Expedition', 'Northern_Frontier', 'Dried_Tears'], 48)}


def loudness(path):
    """Integrated loudness in LUFS (EBU R 128)."""
    told = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', str(path), '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True).stderr
    return float(re.findall(r'I:\s+(-?[\d.]+) LUFS', told)[-1])


def intake(name, rate, commit, originals):
    source = originals / f'{name}.ogg'
    if not source.is_file():
        with urllib.request.urlopen(MIRROR.format(commit=commit, name=urllib.parse.quote(name))) as answer:
            source.write_bytes(answer.read())
    raw, target = source.read_bytes(), PACK / 'music' / f"{name.replace(chr(39), '')}.ogg"
    if not raw.startswith(b'OggS'):
        raise ValueError(f'Not an Ogg file: {name}')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(source), '-vn', '-c:a', 'libopus', '-b:a', f'{rate}k', '-map_metadata', '0', '-fflags', '+bitexact', '-flags:a', '+bitexact', str(target)], check=True)
    made = target.read_bytes()
    return {'path': f'music/{target.name}', 'url': ORIGIN.format(commit=commit, name=urllib.parse.quote(name)), 'bytes': len(made), 'sha256': hashlib.sha256(made).hexdigest(),
            'original': {'bytes': len(raw), 'sha256': hashlib.sha256(raw).hexdigest()}, 'encoding': f'Opus {rate} kbit/s', 'lufs': loudness(target)}


def main():
    record = json.loads((PACK / 'intake.json').read_text())
    with tempfile.TemporaryDirectory() as spare:
        originals = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(spare)
        with ThreadPoolExecutor(2) as pool:
            made = list(pool.map(lambda piece: intake(*piece, record['commit'], originals), PIECES.items()))
    record['files'] = [f for f in record['files'] if not f['path'].startswith('music/')] + made
    (PACK / 'intake.json').write_text(json.dumps(record, indent=2) + '\n')
    print(json.dumps({'pieces': len(made), 'bytes': sum(f['bytes'] for f in made)}))


if __name__ == '__main__':
    main()
