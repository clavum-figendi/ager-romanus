import test from'node:test';import{execFileSync}from'node:child_process';import{mkdtempSync,rmSync}from'node:fs';import{tmpdir}from'node:os';import{join}from'node:path';import{fileURLToPath}from'node:url';
test('source archive includes playable mod examples and offline dependency, excludes private data',()=>{const dir=mkdtempSync(join(process.env.TMPDIR||tmpdir(),'ager-package-'));try{execFileSync(process.platform==='win32'?'python':'python3',['-c',`import importlib.util, pathlib, sys, zipfile
spec=importlib.util.spec_from_file_location('game_package',sys.argv[1]); m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
m.DIST=pathlib.Path(sys.argv[2]);(m.DIST/'Ager Romanus.html').write_text('<html>Isolated packaging fixture</html>');(m.DIST/'Ager Romanus sounds.js').write_text('// Isolated packaging fixture');(m.DIST/'Ager-Romanus-server.mjs').write_text('// Isolated packaging fixture');m.package()
import hashlib, json
assert (m.DIST/'web/index.html').is_file(), 'The hosted build belongs under the selected output directory'
version=json.loads((m.DIST/'web/play/version.json').read_text())
assert (m.DIST/'web/play'/(version['build']+'.js')).is_file()
checks={name:digest for digest,name in (line.split('  ',1) for line in (m.DIST/'SHA256SUMS.txt').read_text().splitlines())}
assert set(checks)=={p.name for p in m.DIST.iterdir() if p.is_file() and p.name!='SHA256SUMS.txt'}
for name,digest in checks.items():
 assert hashlib.sha256((m.DIST/name).read_bytes()).hexdigest()==digest,name
with zipfile.ZipFile(m.DIST/'Ager-Romanus-server.zip') as z:
 assert 'Ager-Romanus-server/server.mjs' in z.namelist()
 assert 'Ager-Romanus-server/client/index.html' in z.namelist()
with zipfile.ZipFile(m.DIST/'Ager-Romanus-source.zip') as z:
 names=z.namelist()
 clips=json.loads(z.read('Ager-Romanus/assets/situations/intake.json'))['clips']
 for clip in clips.values():
  mp3='Ager-Romanus/assets/situations/mp3/'+clip['file'].replace('.ogg','.mp3')
  assert mp3 in names, 'Missing hosted audio fallback: '+mp3
 for name in ['rust/Cargo.toml','rust/src/street.rs','rust/src/street/atelier.rs','rust/src/street/clay.rs','src/stage/tailor.js','src/engine.js','src/street-core.js','src/wasm/street.js','src/street-visibility.js','src/stage/shape-worker.js','src/stage/street-shapes.js','src/stage/shape-queue.js','src/street-media.js','assets/street/portraits.webp','assets/street/emblems.webp','assets/street/cart.mp3','assets/street/doves.mp3','assets/street/ceramic.mp3','content/examples/clayworks.rmod','content/examples/efficient-clayworks.rmod','content/ui/Civic-ledger.rpanel','vendor/fflate.js','docs/licenses/fflate.txt','tests/fixtures/calibration-v3.json']:
  assert 'Ager-Romanus/'+name in names, 'Missing distributable: '+name
 assert not any(n.startswith(('Ager-Romanus/artifacts/','Ager-Romanus/scratch/')) for n in names), 'Test output and working files stay out of the archive'
 guides={'CONTENT-PACKS.md','DEVELOPING.md','EXTENSIONS.md','NETWORK.md','SERVER-PACKAGE.md','RUST.md','RENDERING.md','TRANSLATIONS.md'}
 campaigns={'FOURTH-CENTURY.md','FOURTH-CENTURY-CIVIC.md','TARRACINA.md','LIRIS.md'}
 reviews={'FIGURES-REVIEW.md','HISTORICAL-REVIEW.md','MEDIA-REVIEW.md','WORLD-REVIEW.md'}
 assert {n.split('/')[2] for n in names if n.startswith('Ager-Romanus/docs/')} == guides | campaigns | reviews | {'licenses'}, 'docs holds the guides, reviews and licence texts only'
 for path in ['PERIOD-AUDIT.md','assets/app/icon-192.png','assets/app/icon-512.png','assets/app/icon-maskable-512.png','assets/stage-music/intake.json','assets/stage-music/comedy.ogg','assets/stage-music/tragedy.ogg','assets/city/audio/lyre-at-dusk.ogg','assets/city/audio/foley-clay.ogg','assets/city/audio/colonnade.ogg','assets/city/art/scene-cosa-197.webp','assets/city/art/scene-muranum-132.webp','assets/city/art/scene-equestris-45.webp']:
  assert 'Ager-Romanus/'+path in names, 'Missing source asset or reference: '+path
 assert not any('/userdata/' in n or '/node_modules/' in n or n.endswith(('.rsave','.rregion')) for n in names)
`,fileURLToPath(new URL('../tools/package.py',import.meta.url)),dir],{stdio:'pipe'});}finally{rmSync(dir,{recursive:true,force:true});}});
