#!/usr/bin/env python3
"""MIT converter; output derived 0 A.D. textures CC BY-SA 3.0; Pillow required."""
from PIL import Image, ImageChops
import pathlib
root=pathlib.Path(__file__).resolve().parents[1]/'assets/0ad'
art=root/'originals/binaries/data/mods/public/art'
out=root/'converted';out.mkdir(parents=True,exist_ok=True)
# Actor USE_PLAYERCOLOR consumes alpha as a tint mask, NOT cutout opacity.
# Offline, fixed civic ochre replaces faction colour; roofs/walls remain opaque.
im=Image.open(art/'textures/skins/structural/rome_struct_2.png').convert('RGBA')
rgb=im.convert('RGB');tinted=ImageChops.multiply(rgb,Image.new('RGB',im.size,(180,137,98)))
Image.composite(rgb,tinted,im.getchannel('A')).save(out/'atlas.png',optimize=True)
for n in ['rome_house_a','rome_house_b','rome_house_c','rome_house_d','rome_fc','rome_workshop','rome_storehouse']:
    Image.open(art/f'textures/skins/structural/ao/{n}.png').convert('L').save(out/f'{n}.png',optimize=True)
for name,file in {'dirt':'medit_dirt.dds','grass':'medit_grass_field_dry.dds','farmland':'medit_farmland.png','road':'medit_road_broken.png'}.items():
    im=Image.open(art/f'textures/terrain/types/{file}').convert('RGB')
    im.thumbnail((512,512),Image.Resampling.LANCZOS);im.save(out/f'{name}.png',optimize=True)
print('Converted atlas, seven independent AO maps, four terrain textures')
