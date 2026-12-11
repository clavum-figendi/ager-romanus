#!/usr/bin/env python3
"""Bounded pinned art intake. MIT tooling; downloaded data remains CC BY-SA 3.0.
Run python3 tools/import-0ad-art.py, then node tools/convert-0ad-art.mjs.
Uses actual Gitea media objects, never a Git LFS pointer as artwork.
"""
import concurrent.futures, hashlib, json, os, pathlib, shutil, urllib.request
ROOT=pathlib.Path(__file__).resolve().parents[1]
PACK=ROOT/'assets/0ad'
COMMIT='14b258b1026030c3c44e49e092a2771f3bff5245'
BASE=f'https://gitea.wildfiregames.com/0ad/0ad/media/commit/{COMMIT}/'
ART='binaries/data/mods/public/art/'
# An optional local copy of the pinned 0 A.D. tree, used before the network.
CACHE=pathlib.Path(os.environ.get('AGER_0AD_CACHE',ROOT/'.cache/0ad'))
meshes=['roman_house_'+x for x in 'abcd']+['rome_fc','rome_workshop','rome_storehouse']
files=['LICENSE.md',ART+'LICENSE.txt']
files += [ART+f'meshes/structural/{m}.dae' for m in meshes]
files += [ART+f'textures/skins/structural/ao/{m.replace("roman_","rome_")}.png' for m in meshes]
files += [ART+f'textures/skins/structural/rome_struct_2{s}.png' for s in ['', '_norm','_spec']]
files += [ART+'textures/terrain/types/'+n for n in ['medit_dirt.dds','medit_farmland.png','medit_road_broken.png','medit_grass_shrubs.dds','medit_grass_field_dry.dds']]
files += [ART+f'actors/structures/romans/{a}.xml' for a in ['house','farmstead','workshop','storehouse']]
files += [ART+f'terrains/biome-mediterranean/{a}.xml' for a in ['medit_dirt','medit_farmland','medit_road_broken','medit_grass_field_dry']]
files += [ART+'materials/player_trans_ao_parallax_spec.xml']
regional=json.loads((PACK/'regional-art.json').read_text())
for name, model in regional['models'].items():
    files += [ART+f'meshes/structural/{name}.dae',
              ART+'actors/structures/'+model['actor'],
              ART+'textures/skins/structural/'+model['atlas'],
              ART+'textures/skins/structural/ao/'+model['ao']]
files += [ART+'textures/terrain/types/'+name for name in regional['terrain'].values()]
files=list(dict.fromkeys(files))

cache={}
def fetch(path):
    dest=PACK/'originals'/path;dest.parent.mkdir(parents=True,exist_ok=True)
    if not dest.exists():
        local=CACHE/path
        if local.exists() and not local.read_bytes().startswith(b'version https://git-lfs'):cache[path]=local
        if path in cache and cache[path].exists():shutil.copyfile(cache[path],dest)
        else:
            url=(BASE.replace('/media/','/raw/') if path.endswith(('.xml','.txt','.md')) else BASE)+path
            req=urllib.request.Request(url,headers={'User-Agent':'Ager-Romanus-Art-Intake/1.3'})
            with urllib.request.urlopen(req,timeout=45) as r: data=r.read()
            if data.startswith(b'version https://git-lfs.github.com/spec/v1'):raise ValueError('LFS pointer '+path)
            dest.write_bytes(data)
    data=dest.read_bytes()
    if data.startswith(b'version https://git-lfs.github.com/spec/v1'):raise ValueError('Cached pointer '+path)
    if path.endswith('.dae') and b'<COLLADA' not in data[:1000]:raise ValueError('Not COLLADA '+path)
    print(path,len(data),flush=True)
    source_url=(BASE.replace('/media/','/raw/') if path.endswith(('.xml','.txt','.md')) else BASE)+path
    return {'path':path,'local':str(dest.relative_to(ROOT)),'url':source_url,'bytes':len(data),'sha256':hashlib.sha256(data).hexdigest()}
if __name__=='__main__':
    with concurrent.futures.ThreadPoolExecutor(max_workers=6) as pool: records=list(pool.map(fetch,files))
    (PACK/'source-manifest.json').write_text(json.dumps({'commit':COMMIT,'author':'Wildfire Games and contributors','website':'https://wildfiregames.com/','license':'CC-BY-SA-3.0 (art); root license retained only as evidence','files':records},indent=2)+'\n')
