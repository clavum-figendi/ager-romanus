import test from 'node:test';import{execFileSync}from'node:child_process';import{mkdtempSync,rmSync}from'node:fs';import{tmpdir}from'node:os';import{join}from'node:path';import{fileURLToPath}from'node:url';
test('source and operator archives carry local 3D dependencies and geographic rights',()=>{const dir=mkdtempSync(join(process.env.TMPDIR||tmpdir(),'ager-archive-'));try{execFileSync(process.platform==='win32'?'python':'python3',['-c',`import importlib.util,pathlib,sys,zipfile
spec=importlib.util.spec_from_file_location('pack',sys.argv[1]);m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m);m.DIST=pathlib.Path(sys.argv[2]);(m.DIST/'Ager Romanus.html').write_text('<html>fixture</html>');(m.DIST/'Ager Romanus sounds.js').write_text('// fixture');(m.DIST/'Ager-Romanus-server.mjs').write_text('// fixture');m.package()
with zipfile.ZipFile(m.DIST/'Ager-Romanus-source.zip') as z:
 for p in ['vendor/three.module.js','vendor/three.core.js','docs/licenses/three.txt','docs/licenses/geography.txt','content/geography/places.js','content/geography/offline-geometry.js']:
  assert 'Ager-Romanus/'+p in z.namelist(),p
with zipfile.ZipFile(m.DIST/'Ager-Romanus-server.zip') as z:
 for p in ['three-LICENSE.txt','geography-LICENSE.txt','data/offline-geometry.js','data/places.js']:
  assert 'Ager-Romanus-server/'+p in z.namelist(),p
`,fileURLToPath(new URL('../tools/package.py',import.meta.url)),dir],{stdio:'pipe'});}finally{rmSync(dir,{recursive:true,force:true});}});
