#!/usr/bin/env python3
"""Embed the recorded bytes of the 0 A.D. audio and of the game's own music for the stage. No codec/tool dependency."""
import base64
import hashlib
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / 'assets/audio-0ad'
STAGE = ROOT / 'assets/stage-music'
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
# What is heard once, or as the strokes of somebody at work: family, folder, takes.
CALLS = [
    ('cattle', 'actor/fauna/animal/cattle_', ('01', '02', '04', '05', '07')),
    ('hens', 'actor/fauna/animal/chicken_', ('11', '12', '13')),
    ('pig', 'actor/fauna/animal/pig_', ('10',)),
    ('sheep', 'actor/fauna/animal/sheep_', ('10', '11')),
    ('horse', 'actor/fauna/animal/horse_idle', ('1', '2', '3')),
    ('saw', 'resource/construction/con_saw_', ('01', '03', '05', '08')),
    ('chisel', 'resource/construction/con_stone_', ('01', '02', '03', '04')),
    ('mallet', 'resource/construction/con_wood_', ('01', '03', '05', '09', '12', '14')),
    ('axe', 'resource/lumbering/lumber_tree_', ('01', '05', '09', '14', '21')),
    ('pick', 'resource/mining/mine_stone_', ('02', '09', '16', '23')),
    ('sickle', 'resource/gathering/gather_field_', ('01', '05', '08', '15', '22')),
    ('fruit', 'resource/gathering/gather_fruit_', ('05', '08', '12')),
    ('latin-m', 'voice/latin/civ/civ_male_', ('hello_1', 'what_is_it_1')),
    ('latin-f', 'voice/latin/civ/civ_female_', ('hello_1', 'what_is_it_1')),
    ('greek-m', 'voice/greek/civ/civ_male_', ('yes_1', 'Asyouwish_1')),
    ('greek-f', 'voice/greek/civ/civ_female_', ('what_is_it_1', 'what_is_it_2', 'what_is_it_3')),
]
STREET = [(f'call-{family}-{i + 1}', f'{stem}{take}.ogg') for family, stem, takes in CALLS for i, take in enumerate(takes)]
NOTICE = '// Audio DATA: Copyright (C) 2009 Wildfire Games, CC BY-SA 3.0.\n// https://www.wildfiregames.com/ https://creativecommons.org/licenses/by-sa/3.0/\n// Music encoded again as Opus (tools/build-score.py); every other recording is the original Ogg file. Base64 embedded for the offline game.\n'


def recorded(root, path, digest):
    data = (root / path).read_bytes()
    if not data.startswith(b'OggS') or hashlib.sha256(data).hexdigest() != digest:
        raise ValueError(f'Asset bytes do not match the intake record: {path}')
    return 'data:audio/ogg;base64,' + base64.b64encode(data).decode('ascii')


def write(name, notice, export, value):
    output = ROOT / 'src' / name
    output.write_text(f'{notice}export const {export}={json.dumps(value, separators=(",", ":"))};\n')
    print(json.dumps({'assets': len(value), 'bytes': output.stat().st_size, 'output': str(output), 'sha256': hashlib.sha256(output.read_bytes()).hexdigest()}))


def main():
    digests = {r['path']: r['sha256'] for r in json.loads((SOURCE / 'intake.json').read_text())['files']}
    recording = lambda path: recorded(SOURCE, path, digests[path])
    write('audio-pack-data.js', NOTICE, 'AUDIO_PACK', {key: {'title': title, 'bus': bus, 'path': path, 'sha256': digests[path], 'url': recording(path)} for key, path, title, bus in ITEMS})
    write('street-pack-data.js', NOTICE, 'STREET_CALLS', {key: recording(path) for key, path in STREET})
    clips = json.loads((STAGE / 'intake.json').read_text())['clips']
    write('stage-music.js', NOTICE + "// ar-score-comedy and ar-score-tragedy are this game's own: tools/render-stage-music.py.\n", 'STAGE_MUSIC',
          {'ar-score-mourning': recording('music/Dried_Tears.ogg'), **{key: recorded(STAGE, clip['file'], clip['sha256']) for key, clip in clips.items()}})


if __name__ == '__main__':
    main()
