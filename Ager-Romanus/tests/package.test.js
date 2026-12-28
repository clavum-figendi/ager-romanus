import test from'node:test';import{execFileSync}from'node:child_process';import{mkdtempSync,rmSync}from'node:fs';import{tmpdir}from'node:os';import{join}from'node:path';import{fileURLToPath}from'node:url';
test('source archive includes playable mod examples and offline dependency, excludes private data',()=>{const dir=mkdtempSync(join(process.env.TMPDIR||tmpdir(),'ager-package-'));try{execFileSync(process.platform==='win32'?'python':'python3',['-c',`import importlib.util, pathlib, sys, zipfile
spec=importlib.util.spec_from_file_location('game_package',sys.argv[1]); m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
m.DIST=pathlib.Path(sys.argv[2]);(m.DIST/'Ager Romanus.html').write_text('<html>Isolated packaging fixture</html>');(m.DIST/'Ager Romanus sounds.js').write_text('// Isolated packaging fixture');(m.DIST/'Ager-Romanus-server.mjs').write_text('// Isolated packaging fixture');m.package()
with zipfile.ZipFile(m.DIST/'Ager-Romanus-server.zip') as z:
 assert 'Ager-Romanus-server/server.mjs' in z.namelist()
 assert 'Ager-Romanus-server/client/index.html' in z.namelist()
with zipfile.ZipFile(m.DIST/'Ager-Romanus-source.zip') as z:
 names=z.namelist()
 for name in ['rust/ager-core/src/street.rs','rust/ager-core/src/street/atelier.rs','src/stage/tailor.js','src/street-core.js','src/wasm/street.js','src/street-visibility.js','src/stage/shape-worker.js','src/stage/street-shapes.js','src/stage/shape-queue.js','src/street-media.js','assets/street/portraits.webp','assets/street/emblems.webp','assets/street/cart.mp3','assets/street/doves.mp3','assets/street/ceramic.mp3','content/examples/clayworks.rmod','content/examples/efficient-clayworks.rmod','content/ui/Civic-ledger.rpanel','vendor/fflate.js','docs/licenses/fflate.txt','tests/fixtures/calibration-v3.json']:
  assert 'Ager-Romanus/'+name in names, 'Missing distributable: '+name
 assert not any(n.startswith(('Ager-Romanus/artifacts/','Ager-Romanus/scratch/')) for n in names), 'Test output and working files stay out of the archive'
 assert {n.split('/')[2] for n in names if n.startswith('Ager-Romanus/docs/')} == {'licenses','CONTENT-PACKS.md','EXTENSIONS.md','NETWORK.md','SERVER-PACKAGE.md','CIVIC-WASM.md','RENDERING-PERFORMANCE.md'}, 'docs holds the guides and the licence texts only'
 assert not any('/userdata/' in n or '/node_modules/' in n or n.endswith(('.rsave','.rregion')) for n in names)
`,fileURLToPath(new URL('../tools/package.py',import.meta.url)),dir],{stdio:'pipe'});}finally{rmSync(dir,{recursive:true,force:true});}});
