#!/usr/bin/env python3
"""MIT. Audit pinned source bytes / conversion hashes and actor dependency scope."""
import pathlib,json,hashlib,xml.etree.ElementTree as ET
ROOT=pathlib.Path(__file__).resolve().parents[1];PACK=ROOT/'assets/0ad';ART='binaries/data/mods/public/art/'
manifest=json.loads((PACK/'source-manifest.json').read_text());files={x['path']:x for x in manifest['files']}
for item in files.values():
    data=(ROOT/item['local']).read_bytes()
    assert not data.startswith(b'version https://git-lfs.github.com/spec/v1'),item['path']
    assert hashlib.sha256(data).hexdigest()==item['sha256'],item['path']
conversion=json.loads((PACK/'conversion.json').read_text())
for name,item in conversion['converted'].items():assert hashlib.sha256((PACK/'converted'/name).read_bytes()).hexdigest()==item['sha256'],name
records=[]
for path,item in files.items():
    if not path.endswith('.xml'):continue
    # Only locally pinned, hash-verified art XML is parsed; reject DTD/entity
    # declarations too, so no external entities or expansion enter this audit.
    xml=(ROOT/item['local']).read_bytes();assert b'<!DOCTYPE' not in xml.upper() and b'<!ENTITY' not in xml.upper()
    tree=ET.ElementTree(ET.fromstring(xml));dependencies=[]
    for el in tree.iter():
        target=None;role=None
        if el.tag=='mesh' and el.text:target=ART+'meshes/'+el.text.strip();role='mesh'
        elif el.tag=='texture' and el.get('file'):target=ART+'textures/skins/'+el.get('file');role=el.get('name')
        elif el.tag=='prop' and el.get('actor'):target=ART+'actors/'+el.get('actor');role='prop'
        elif el.tag=='variant' and el.get('file'):target=ART+'variants/'+el.get('file');role='variant'
        elif el.tag=='material' and el.text:target=ART+'materials/'+el.text.strip();role='material'
        elif el.tag=='alternative' and el.get('material'):target=ART+'materials/'+el.get('material');role='alternative-material'
        elif el.tag=='textures':
            for key,value in el.attrib.items():
                target=ART+'textures/'+value;dependencies.append({'path':target,'role':key,'retainedOriginal':target in files,'rendered':key=='diffuse','adaptation':'Diffuse-only terrain. Upstream normal/specular not imported to runtime.'})
        if target and el.tag!='textures':
            retained=target in files;rendered=retained and role not in ['normTex','specTex','material','alternative-material']
            reason='Imported shell / independent atlas UV0 and AO UV1.' if rendered else 'Original retained as material evidence only; no normal/parallax/specular approximation.' if retained else 'Omitted from bounded alive civilian shell adaptation: faction flags, destruction particles, external plants/wood props and upstream renderer material alternatives are not loaded.'
            dependencies.append({'path':target,'role':role,'retainedOriginal':retained,'rendered':rendered,'adaptation':reason})
    if dependencies:records.append({'source':path,'dependencies':dependencies})
(PACK/'dependencies.json').write_text(json.dumps({'commit':manifest['commit'],'scope':'Bounded adapted alive civilian shells, not a complete upstream actor engine or prop closure. No garrison/faction banner, fire/destruction or Imperial monument assets. Own original procedural vegetation/pots retained. Ground decal behavior independently reimplemented. Specular never interpreted as roughness.','actorsAndTerrains':records},indent=2)+'\n')
print(f"PASS {len(files)} pinned source hashes, {len(conversion['converted'])} converted hashes, {len(records)} XML dependency records")
