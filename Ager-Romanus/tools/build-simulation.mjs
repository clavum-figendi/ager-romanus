// Build independent Rust engines for browser, workers and server.
import {execFileSync} from 'node:child_process';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url));
mkdirSync(root+'rust/target',{recursive:true});
for(const name of ['combat','households','routing','checkpoint','labor','landscape','region','economy','panel','client','picking','street']){
  if(process.argv.includes('--street-only')&&name!=='street')continue;
  const file=root+'rust/target/'+name+'.wasm', source='rust/ager-core/src/'+name+'.rs';
  execFileSync('rustc',['--edition','2024','--target','wasm32-unknown-unknown','--crate-type=cdylib',
    '-Copt-level=3','-Cpanic=abort','-Cstrip=symbols','-Clto=fat','-Clink-arg=-zstack-size='+(['households','routing','labor','checkpoint','economy','region','client','picking'].includes(name)?32768:65536),
    source,'-o',file],{cwd:root,stdio:'inherit'});
  const data=readFileSync(file);
  for(const i of WebAssembly.Module.imports(new WebAssembly.Module(data))){
    if(name==='region'&&i.module==='region')continue;
    if(name==='routing'&&i.module==='map'&&i.name==='parcel')continue;
    if(name==='economy'&&i.module==='timeline'&&['read_key','copy_event'].includes(i.name))continue;
    throw Error(name+' unexpected import '+i.module+'.'+i.name);
  }
  writeFileSync(root+'src/wasm/'+name+'.js',`// Generated from ${source} by tools/build-simulation.mjs.\nexport default '${data.toString('base64')}';\n`);
  console.log(name,'built:',data.length,'bytes');
}
