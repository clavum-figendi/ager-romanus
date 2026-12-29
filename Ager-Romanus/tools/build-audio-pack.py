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
    ('juno', 'music/Juno_Protect_You.ogg', 'Juno Protect You', 'music'),
    ('helen', 'music/Helen_Leaves_Sparta.ogg', 'Helen Leaves Sparta', 'music'),
    ('celtica', 'music/Celtica.ogg', 'Celtica', 'music'),
    ('hellespont', 'music/The_Hellespont.ogg', 'The Hellespont', 'music'),
    ('atlas', 'music/Peaks_of_Atlas.ogg', 'Peaks of Atlas', 'music'),
    ('honor', 'music/Honor_Bound.ogg', 'Honor Bound', 'music'),
    ('mediterranean', 'music/Mediterranean_Waves.ogg', 'Mediterranean Waves', 'music'),
    ('elysian', 'music/Elysian_Fields.ogg', 'Elysian Fields', 'music'),
    ('waters-edge', 'music/Waters_Edge.ogg', 'Water’s Edge', 'music'),
    ('sunrise', 'music/Sunrise.ogg', 'Sunrise', 'music'),
    ('cisalpine', 'music/Cisalpine_Gaul.ogg', 'Cisalpine Gaul', 'music'),
    ('pillars', 'music/The_Pillars_of_Hercules.ogg', 'The Pillars of Hercules', 'music'),
    ('harsh-lands', 'music/Harsh_Lands_Rugged_People.ogg', 'Harsh Lands, Rugged People', 'music'),
    ('city-state', 'music/Forging_a_City-State.ogg', 'Forging a City-State', 'music'),
    ('warhorse', 'music/An_old_Warhorse_goes_to_Pasture.ogg', 'An Old Warhorse Goes to Pasture', 'music'),
    ('every-corner', 'music/From_Every_Corner.ogg', 'From Every Corner', 'music'),
    ('harvest-moon', 'music/Harvest_Moon.ogg', 'Harvest Moon', 'music'),
    ('expedition', 'music/Expedition.ogg', 'Expedition', 'music'),
    ('northern-frontier', 'music/Northern_Frontier.ogg', 'Northern Frontier', 'music'),
    ('waves', 'ambient/water/wave_21.ogg', 'Waves on a beach', 'ambience'),
    ('river', 'ambient/water/river_slow_21.ogg', 'Slow river', 'ambience'),
    ('farmyard', 'ambient/building/amb_farm_10.ogg', 'Farmyard ambience', 'ambience'),
    ('trade', 'ambient/building/amb_trade_10.ogg', 'Trading ambience', 'ambience'),
    ('birds', 'ambient/dayscape/day_temperate_11.ogg', 'Daytime birdsong', 'ambience'),
    ('leaves', 'ambient/weather/windleaves_10.ogg', 'Wind in leaves', 'ambience'),
    ('thunderclap', 'ambient/weather/thunder_10.ogg', 'Thunder', 'ambience'),
    ('collapse', 'attack/destruction/building_collapse_large_01.ogg', 'Building collapse', 'effects'),
    ('gate', 'actor/gate/stonegate_open_21.ogg', 'Stone gate', 'effects'),
    ('ship', 'actor/ship/ship_move.ogg', 'Ship under way', 'effects'),
]

def main():
    intake = json.loads((SOURCE / 'intake.json').read_text())
    records = {r['path']: r for r in intake['files']}
    assets = {}
    for key, path, title, bus in ITEMS:
        data = (SOURCE / path).read_bytes()
        if not data.startswith(b'OggS') or hashlib.sha256(data).hexdigest() != records[path]['sha256']:
            raise ValueError(f'Asset bytes do not match the intake record: {path}')
        assets[key] = {'title': title, 'bus': bus, 'path': path, 'sha256': records[path]['sha256'],
                       'url': 'data:audio/ogg;base64,' + base64.b64encode(data).decode('ascii')}
    notice = '// Audio DATA: Copyright (C) 2009 Wildfire Games, CC BY-SA 3.0.\n// https://www.wildfiregames.com/ https://creativecommons.org/licenses/by-sa/3.0/\n// Music encoded again as Opus (tools/build-score.py); every other recording is the original Ogg file. Base64 embedded for the offline game.\n'
    output = ROOT / 'src/audio-pack-data.js'
    output.write_text(notice + 'export const AUDIO_PACK=' + json.dumps(assets, separators=(',', ':')) + ';\n')
    print(json.dumps({'assets': len(assets), 'bytes': output.stat().st_size, 'output': str(output),
                      'sha256': hashlib.sha256(output.read_bytes()).hexdigest()}))

if __name__ == '__main__':
    main()
