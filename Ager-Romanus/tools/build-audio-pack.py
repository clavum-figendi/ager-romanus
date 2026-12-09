#!/usr/bin/env python3
"""Embed pinned, separately licensed 0 A.D. audio bytes. No codec/tool dependency."""
import base64
import hashlib
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / 'assets/audio-0ad'
ITEMS = [
    ('governor', 'music/The_Governor.ogg', 'The Governor', 'music'),
    ('ingenuity', 'music/Roman_Ingenuity.ogg', 'Roman Ingenuity', 'music'),
    ('harvest', 'music/Harvest_Festival.ogg', 'Harvest Festival', 'music'),
    ('port', 'ambient/building/amb_port_21.ogg', 'Port ambience', 'ambience'),
    ('forge', 'interface/select/building/sel_forge.ogg', 'Forge selection', 'effects'),
]

def main():
    intake = json.loads((SOURCE / 'intake.json').read_text())
    records = {r['path']: r for r in intake['files']}
    assets = {}
    for key, path, title, bus in ITEMS:
        data = (SOURCE / path).read_bytes()
        if not data.startswith(b'OggS') or hashlib.sha256(data).hexdigest() != records[path]['sha256']:
            raise ValueError(f'Original asset bytes do not match pinned intake: {path}')
        assets[key] = {'title': title, 'bus': bus, 'path': path, 'sha256': records[path]['sha256'],
                       'url': 'data:audio/ogg;base64,' + base64.b64encode(data).decode('ascii')}
    notice = '// Audio DATA: Copyright (C) 2009 Wildfire Games, CC BY-SA 3.0.\n// https://www.wildfiregames.com/ https://creativecommons.org/licenses/by-sa/3.0/\n// Unmodified Ogg bytes; base64 embedding only. See assets/audio-0ad/LICENSE.txt and intake.json.\n'
    output = ROOT / 'src/audio-pack-data.js'
    output.write_text(notice + 'export const AUDIO_PACK=' + json.dumps(assets, separators=(',', ':')) + ';\n')
    print(json.dumps({'assets': len(assets), 'bytes': output.stat().st_size, 'output': str(output),
                      'sha256': hashlib.sha256(output.read_bytes()).hexdigest()}))

if __name__ == '__main__':
    main()
